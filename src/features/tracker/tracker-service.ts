import {
  BleError,
  BleManager,
  State,
  type Device,
  type Subscription,
} from "react-native-ble-plx";
import { NativeModules, PermissionsAndroid, Platform } from "react-native";

import {
  AGPS_CHARACTERISTIC_UUID,
  buildReferenceLocationRequest,
  LIVE_DATA_CHARACTERISTIC_UUID,
  parseFirmwareSession,
  parseLiveSample,
  parseReferenceLocationResult,
  parseSessionDownloadEvent,
  parseSessionListEntry,
  parseStatus,
  SESSION_COMMAND,
  SESSION_CONTROL_CHARACTERISTIC_UUID,
  SESSION_DATA_CHARACTERISTIC_UUID,
  SESSION_LIST_CHARACTERISTIC_UUID,
  STATUS_CHARACTERISTIC_UUID,
  TRACKER_NAME,
  TRACKER_SERVICE_UUID,
  type ParsedFirmwareSession,
  type PhoneReferenceLocation,
  type StoredSessionInfo,
  type TrackerStatus,
} from "./protocol";
import type {
  DiscoveredTracker,
  TrackerService,
  TrackerServiceEvents,
  TrackerServiceFactory,
} from "./tracker-service.types";
import { SmpClient } from "./dfu/smp-client";
import type { ImageSlot as DfuImageSlot } from "./dfu/smp";

function fromBase64(value: string) {
  const binary = globalThis.atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function toBase64(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return globalThis.btoa(binary);
}

function asError(error: unknown, fallback: string) {
  if (error instanceof BleError) {
    const detail = error.reason ?? error.message;
    if (/encrypt|insufficient|authentication/i.test(detail)) {
      return new Error(
        "The tracker requires a secure connection. Accept the system Bluetooth pairing prompt, then retry.",
      );
    }
    return new Error(detail || fallback);
  }
  return error instanceof Error ? error : new Error(fallback);
}

async function requestPermissions() {
  if (Platform.OS !== "android") return;
  // ponytail: location is required for scan results on every Android API because
  // the ble-plx plugin does not declare BLUETOOTH_SCAN neverForLocation; the OS
  // still gates scan callbacks on ACCESS_FINE_LOCATION. Upgrade path: drop it only
  // if the manifest sets neverForLocation and the app never derives location.
  const permissions = [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
  if (Number(Platform.Version) >= 31) {
    permissions.push(
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    );
  }
  const result = await PermissionsAndroid.requestMultiple(permissions);
  const granted = Object.values(result).every(
    (value) => value === PermissionsAndroid.RESULTS.GRANTED,
  );
  if (!granted) {
    throw new Error(
      "Bluetooth and location permissions are required to scan for SSP trackers.",
    );
  }
}

function concatenate(chunks: Uint8Array[]) {
  const total = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

class NativeTrackerService implements TrackerService {
  private _manager: BleManager | null = null;

  private get manager(): BleManager {
    if (!this._manager) {
      this._manager = new BleManager();
    }
    return this._manager;
  }
  private device: Device | null = null;
  private subscriptions: Subscription[] = [];
  /** Tracked separately from `subscriptions` so pauseLiveData()/resumeLiveData()
   * can drop and re-add just this one high-rate (IMU 50Hz + GNSS) stream -
   * see their doc comment for why. */
  private liveDataSubscription: Subscription | null = null;
  private disconnectSubscription: Subscription | null = null;
  private smpClient: SmpClient | null = null;
  private currentStatus: TrackerStatus | null = null;
  private statusWaiters = new Set<{
    predicate: (status: TrackerStatus) => boolean;
    resolve: (status: TrackerStatus) => void;
    reject: (error: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  }>();
  private listOperation:
    | {
        entries: StoredSessionInfo[];
        resolve: (sessions: StoredSessionInfo[]) => void;
        reject: (error: Error) => void;
        timer: ReturnType<typeof setTimeout>;
      }
    | undefined;
  private listPromise: Promise<StoredSessionInfo[]> | undefined;
  private downloadOperation:
    | {
        sessionId: number;
        chunks: Uint8Array[];
        resolve: (session: ParsedFirmwareSession) => void;
        reject: (error: Error) => void;
        timer: ReturnType<typeof setTimeout>;
      }
    | undefined;
  private referenceOperation:
    | {
        requestId: number;
        resolve: () => void;
        reject: (error: Error) => void;
        timer: ReturnType<typeof setTimeout>;
      }
    | undefined;
  private nextRequestId = 1;

  constructor(private readonly events: TrackerServiceEvents) {}

  async startScan(onDevice: (device: DiscoveredTracker) => void) {
    await requestPermissions();
    const state = await this.manager.state();
    if (state !== State.PoweredOn) {
      throw new Error("Turn Bluetooth on before scanning for an SSP tracker.");
    }
    this.manager.stopDeviceScan();
    this.manager.startDeviceScan(null, { allowDuplicates: false }, (error, device) => {
      if (error) {
        this.manager.stopDeviceScan();
        this.events.onError(asError(error, "Bluetooth scan failed."));
        return;
      }
      if (!device) return;
      // Android frequently leaves device.name null until a connection resolves the
      // GATT name, so accept the advertised local name OR the SSP service UUID
      // rather than hard-rejecting on a missing cached name.
      const advertisedName = device.name ?? device.localName;
      const advertisedServices = device.serviceUUIDs ?? [];
      const matchesName = advertisedName === TRACKER_NAME;
      const matchesService = advertisedServices.some(
        (uuid: string) => uuid?.toLowerCase() === TRACKER_SERVICE_UUID.toLowerCase(),
      );
      if (!matchesName && !matchesService) return;
      onDevice({
        id: device.id,
        name: advertisedName ?? TRACKER_NAME,
        rssi: device.rssi,
      });
    });
  }

  stopScan() {
    this.manager.stopDeviceScan();
  }

  async connect(deviceId: string): Promise<TrackerStatus> {
    this.stopScan();
    await this.disconnect();
    try {
      let device = await this.manager.connectToDevice(deviceId, { timeout: 15_000 });
      device = await device.discoverAllServicesAndCharacteristics();
      if (Platform.OS === "android") {
        /* Firmware negotiates up to ATT MTU 100 (CONFIG_BT_L2CAP_TX_MTU in
         * app/nrf5340/prj.conf) so a 91-byte session-data chunk (1-byte
         * subtype + 90-byte payload, SSP_MSG_SESSION_DATA_CHUNK_MAX) fits
         * in a single notification. Requesting only 65 here caps the
         * negotiated MTU below that, so the firmware's oversized notify
         * PDUs get silently dropped by the Android BLE stack mid-download. */
        device = await device.requestMTU(100);
      }
      this.device = device;
      this.subscribe(device);
      this.events.onConnectionChange(true, {
        id: device.id,
        name: device.name ?? device.localName ?? TRACKER_NAME,
        rssi: device.rssi,
      });
      const characteristic = await device.readCharacteristicForService(
        TRACKER_SERVICE_UUID,
        STATUS_CHARACTERISTIC_UUID,
      );
      if (!characteristic.value) {
        throw new Error("Tracker returned no Device Status.");
      }
      return this.receiveStatus(characteristic.value);
    } catch (error) {
      await this.disconnect();
      throw asError(error, "Could not connect to the tracker.");
    }
  }

  private monitorLiveData(device: Device): Subscription {
    return device.monitorCharacteristicForService(
      TRACKER_SERVICE_UUID,
      LIVE_DATA_CHARACTERISTIC_UUID,
      (error, characteristic) => {
        if (error) return this.events.onError(asError(error, "Live data stream failed."));
        if (!characteristic?.value) return;
        try {
          this.events.onLiveSample(parseLiveSample(fromBase64(characteristic.value)));
        } catch (parseError) {
          this.events.onError(asError(parseError, "Invalid live data packet."));
        }
      },
    );
  }

  /** IMU streams at 50Hz plus GNSS fixes share the tracker's single BLE
   * connection with DFU (SMP) traffic. Left running during a firmware
   * operation, the two compete for the same limited notification buffer
   * pool and DFU requests/responses can get silently dropped (observed as
   * ENOMEM on the device's GNSS/IMU notify calls, and the phone timing out
   * waiting for an SMP response that never arrived). Unsubscribing here
   * writes 0x0000 to the characteristic's CCCD, so the firmware's own
   * bt_gatt_notify() calls for it return immediately without touching the
   * TX queue - giving DFU the connection to itself. */
  private pauseLiveData() {
    this.liveDataSubscription?.remove();
    this.liveDataSubscription = null;
  }

  private resumeLiveData() {
    if (!this.device || this.liveDataSubscription) return;
    this.liveDataSubscription = this.monitorLiveData(this.device);
  }

  private async withLiveDataPaused<T>(operation: () => Promise<T>): Promise<T> {
    this.pauseLiveData();
    try {
      return await operation();
    } finally {
      this.resumeLiveData();
    }
  }

  private subscribe(device: Device) {
    this.liveDataSubscription = this.monitorLiveData(device);
    this.subscriptions = [
      device.monitorCharacteristicForService(
        TRACKER_SERVICE_UUID,
        STATUS_CHARACTERISTIC_UUID,
        (error, characteristic) => {
          if (error) return this.events.onError(asError(error, "Status stream failed."));
          if (!characteristic?.value) return;
          try {
            this.receiveStatus(characteristic.value);
          } catch (parseError) {
            this.events.onError(asError(parseError, "Invalid status packet."));
          }
        },
      ),
      device.monitorCharacteristicForService(
        TRACKER_SERVICE_UUID,
        SESSION_LIST_CHARACTERISTIC_UUID,
        (error, characteristic) => {
          if (error) return this.failList(asError(error, "Session list stream failed."));
          if (!characteristic?.value || !this.listOperation) return;
          try {
            const entry = parseSessionListEntry(fromBase64(characteristic.value));
            if (entry) this.listOperation.entries.push(entry);
            else {
              const operation = this.listOperation;
              this.listOperation = undefined;
              clearTimeout(operation.timer);
              operation.resolve(operation.entries);
            }
          } catch (parseError) {
            this.failList(asError(parseError, "Invalid session list packet."));
          }
        },
      ),
      device.monitorCharacteristicForService(
        TRACKER_SERVICE_UUID,
        SESSION_DATA_CHARACTERISTIC_UUID,
        (error, characteristic) => {
          if (error) {
            const streamError = asError(error, "Session data stream failed.");
            const hadReference = this.referenceOperation !== undefined;
            const hadDownload = this.downloadOperation !== undefined;
            if (hadReference) this.failReference(streamError);
            if (hadDownload) this.failDownload(streamError);
            if (!hadReference && !hadDownload) this.events.onError(streamError);
            return;
          }
          if (!characteristic?.value) return;
          let subtype = 0;
          try {
            const bytes = fromBase64(characteristic.value);
            subtype = bytes[0] ?? 0;
            if (bytes[0] === 0x20) {
              const result = parseReferenceLocationResult(bytes);
              const operation = this.referenceOperation;
              if (!operation || result.requestId !== operation.requestId) return;
              this.referenceOperation = undefined;
              clearTimeout(operation.timer);
              if (result.code === 0) operation.resolve();
              else operation.reject(
                new Error(`Firmware rejected the GPS reference (code ${result.code}).`),
              );
              return;
            }
            if (!this.downloadOperation) return;
            const event = parseSessionDownloadEvent(bytes);
            if (event.kind === "chunk") {
              this.downloadOperation.chunks.push(event.bytes);
            } else if (event.kind === "error") {
              this.failDownload(
                new Error(`Firmware rejected session ${event.firmwareSessionId} (code ${event.code}).`),
              );
            } else {
              const operation = this.downloadOperation;
              if (event.firmwareSessionId !== operation.sessionId) {
                throw new Error("Firmware completed a different session download.");
              }
              const bytes = concatenate(operation.chunks);
              if (bytes.byteLength !== event.totalBytes) {
                throw new Error(
                  `Incomplete session download: expected ${event.totalBytes} bytes, received ${bytes.byteLength}.`,
                );
              }
              const parsed = parseFirmwareSession(bytes);
              this.downloadOperation = undefined;
              clearTimeout(operation.timer);
              operation.resolve(parsed);
            }
          } catch (parseError) {
            const invalidPacket = asError(parseError, "Invalid session data packet.");
            if (subtype === 0x20) this.failReference(invalidPacket);
            else this.failDownload(invalidPacket);
          }
        },
      ),
    ];
    this.disconnectSubscription = this.manager.onDeviceDisconnected(
      device.id,
      (error) => {
        const reason = error
          ? asError(error, "Tracker disconnected.")
          : new Error("Tracker disconnected.");
        this.clearConnection(reason);
      },
    );
  }

  private receiveStatus(value: string): TrackerStatus {
    const status = parseStatus(fromBase64(value));
    this.currentStatus = status;
    this.events.onStatus(status);
    for (const waiter of this.statusWaiters) {
      if (!waiter.predicate(status)) continue;
      clearTimeout(waiter.timer);
      this.statusWaiters.delete(waiter);
      waiter.resolve(status);
    }
    return status;
  }

  private waitForStatus(predicate: (status: TrackerStatus) => boolean) {
    if (this.currentStatus && predicate(this.currentStatus)) {
      return Promise.resolve(this.currentStatus);
    }
    return new Promise<TrackerStatus>((resolve, reject) => {
      const waiter = {
        predicate,
        resolve,
        reject,
        timer: setTimeout(() => {
          this.statusWaiters.delete(waiter);
          reject(new Error("The firmware did not confirm the requested state change."));
        }, 10_000),
      };
      this.statusWaiters.add(waiter);
    });
  }

  private async writeControl(bytes: Uint8Array) {
    if (!this.device) throw new Error("Connect to the tracker first.");
    try {
      await this.device.writeCharacteristicWithResponseForService(
        TRACKER_SERVICE_UUID,
        SESSION_CONTROL_CHARACTERISTIC_UUID,
        toBase64(bytes),
      );
    } catch (error) {
      throw asError(error, "The tracker rejected the command.");
    }
  }

  async startSession() {
    if (this.currentStatus?.isRecording) {
      throw new Error("The tracker is already recording.");
    }
    await this.writeControl(SESSION_COMMAND.start);
    return this.waitForStatus(
      (status) => status.isRecording && status.firmwareSessionId !== null,
    );
  }

  async stopSession() {
    if (!this.currentStatus?.isRecording) {
      throw new Error("The tracker is not recording.");
    }
    await this.writeControl(SESSION_COMMAND.stop);
    return this.waitForStatus((status) => !status.isRecording);
  }

  async sendReferenceLocation(reference: PhoneReferenceLocation) {
    if (!this.device) throw new Error("Connect to the tracker first.");
    if (this.referenceOperation) {
      throw new Error("GPS assistance is already running.");
    }
    const requestId = this.nextRequestId;
    this.nextRequestId = requestId === 0xffff ? 1 : requestId + 1;
    const promise = new Promise<void>((resolve, reject) => {
      this.referenceOperation = {
        requestId,
        resolve,
        reject,
        timer: setTimeout(
          () => this.failReference(
            new Error("The firmware did not confirm the GPS reference."),
          ),
          10_000,
        ),
      };
    });
    try {
      await this.device.writeCharacteristicWithResponseForService(
        TRACKER_SERVICE_UUID,
        AGPS_CHARACTERISTIC_UUID,
        toBase64(buildReferenceLocationRequest(requestId, reference)),
      );
    } catch (error) {
      this.failReference(asError(error, "Could not send the GPS reference."));
    }
    return promise;
  }

  async listSessions() {
    if (this.listPromise) return this.listPromise;
    const promise = new Promise<StoredSessionInfo[]>((resolve, reject) => {
      this.listOperation = {
        entries: [],
        resolve,
        reject,
        timer: setTimeout(
          () => this.failList(new Error("Timed out while listing firmware sessions.")),
          30_000,
        ),
      };
    }).finally(() => {
      this.listPromise = undefined;
    });
    this.listPromise = promise;
    try {
      await this.writeControl(SESSION_COMMAND.list);
    } catch (error) {
      this.failList(asError(error, "Could not request firmware sessions."));
    }
    return promise;
  }

  /** Wrapped in withLiveDataPaused() - a full session (thousands of raw IMU
   * records) is proactively streamed as a burst of SESSION_DATA
   * notifications, and competes with the live IMU/GNSS notify stream for
   * the same connection's limited buffer pool exactly like DFU traffic
   * does (see withLiveDataPaused's doc comment) - pausing telemetry for
   * the duration meaningfully speeds this up rather than timing out. */
  async downloadSession(sessionId: number) {
    if (this.downloadOperation) throw new Error("A session download is already running.");
    return this.withLiveDataPaused(async () => {
      const promise = new Promise<ParsedFirmwareSession>((resolve, reject) => {
        this.downloadOperation = {
          sessionId,
          chunks: [],
          resolve,
          reject,
          timer: setTimeout(
            () => this.failDownload(new Error("Timed out while downloading the session.")),
            120_000,
          ),
        };
      });
      try {
        await this.writeControl(SESSION_COMMAND.download(sessionId));
      } catch (error) {
        this.failDownload(asError(error, "Could not request the session download."));
      }
      return promise;
    });
  }

  /** Lazily starts an SmpClient bound to the current connection the first
   * time any DFU method is called - most connections never touch DFU, so
   * there's no reason to subscribe to the SMP characteristic on every
   * connect. Torn down in clearConnection() alongside everything else. */
  private async getSmpClient(): Promise<SmpClient> {
    if (!this.device) throw new Error("Connect to the tracker first.");
    if (!this.smpClient) {
      const client = new SmpClient(this.device);
      await client.start();
      this.smpClient = client;
    }
    return this.smpClient;
  }

  async listFirmwareImages(): Promise<DfuImageSlot[]> {
    return this.withLiveDataPaused(async () => {
      try {
        const client = await this.getSmpClient();
        return await client.listImages();
      } catch (error) {
        throw asError(error, "Could not read the tracker's firmware image list.");
      }
    });
  }

  async uploadFirmwareImage(
    imageIndex: number,
    data: Uint8Array,
    onProgress?: (sent: number, total: number) => void,
  ): Promise<Uint8Array> {
    return this.withLiveDataPaused(async () => {
      try {
        const client = await this.getSmpClient();
        return await client.uploadImage(imageIndex, data, onProgress);
      } catch (error) {
        throw asError(error, "Firmware upload failed.");
      }
    });
  }

  async setFirmwareImageState(hash: Uint8Array | null, confirm: boolean): Promise<void> {
    return this.withLiveDataPaused(async () => {
      try {
        const client = await this.getSmpClient();
        await client.setImageState(hash, confirm);
      } catch (error) {
        throw asError(error, "Could not update the firmware image state.");
      }
    });
  }

  async resetDevice(): Promise<void> {
    return this.withLiveDataPaused(async () => {
      try {
        const client = await this.getSmpClient();
        await client.reset();
      } catch (error) {
        throw asError(error, "Could not reset the tracker.");
      }
    });
  }

  private failList(error: Error) {
    if (!this.listOperation) {
      this.events.onError(error);
      return;
    }
    const operation = this.listOperation;
    this.listOperation = undefined;
    clearTimeout(operation.timer);
    operation.reject(error);
  }

  private failDownload(error: Error) {
    if (!this.downloadOperation) {
      this.events.onError(error);
      return;
    }
    const operation = this.downloadOperation;
    this.downloadOperation = undefined;
    clearTimeout(operation.timer);
    operation.reject(error);
  }

  private failReference(error: Error) {
    if (!this.referenceOperation) return;
    const operation = this.referenceOperation;
    this.referenceOperation = undefined;
    clearTimeout(operation.timer);
    operation.reject(error);
  }

  async disconnect() {
    const device = this.device;
    this.clearConnection(new Error("Tracker disconnected."));
    if (device) {
      try {
        await this.manager.cancelDeviceConnection(device.id);
      } catch {
        // The device may already have disconnected.
      }
    }
  }

  private clearConnection(reason: Error) {
    this.device = null;
    this.currentStatus = null;
    this.subscriptions.forEach((subscription) => subscription.remove());
    this.subscriptions = [];
    this.liveDataSubscription?.remove();
    this.liveDataSubscription = null;
    this.disconnectSubscription?.remove();
    this.disconnectSubscription = null;
    this.smpClient?.stop();
    this.smpClient = null;
    if (this.listOperation) this.failList(reason);
    if (this.downloadOperation) this.failDownload(reason);
    if (this.referenceOperation) this.failReference(reason);
    for (const waiter of this.statusWaiters) {
      clearTimeout(waiter.timer);
      waiter.reject(reason);
    }
    this.statusWaiters.clear();
    this.events.onConnectionChange(false);
  }

  destroy() {
    this.stopScan();
    if (this._manager) {
      void this.disconnect().finally(() => this._manager?.destroy());
    }
  }
}

class FallbackTrackerService implements TrackerService {
  constructor(
    private readonly events: TrackerServiceEvents,
    private readonly reason: string,
  ) {}

  async startScan() {
    const error = new Error(this.reason);
    this.events.onError(error);
    throw error;
  }
  stopScan() {}
  async connect(): Promise<TrackerStatus> {
    const error = new Error(this.reason);
    this.events.onError(error);
    throw error;
  }
  async disconnect() {}
  async startSession(): Promise<never> {
    throw new Error(this.reason);
  }
  async stopSession(): Promise<never> {
    throw new Error(this.reason);
  }
  async sendReferenceLocation(): Promise<never> {
    throw new Error(this.reason);
  }
  async listSessions(): Promise<never> {
    throw new Error(this.reason);
  }
  async downloadSession(): Promise<never> {
    throw new Error(this.reason);
  }
  async listFirmwareImages(): Promise<never> {
    throw new Error(this.reason);
  }
  async uploadFirmwareImage(): Promise<never> {
    throw new Error(this.reason);
  }
  async setFirmwareImageState(): Promise<never> {
    throw new Error(this.reason);
  }
  async resetDevice(): Promise<never> {
    throw new Error(this.reason);
  }
  destroy() {}
}

export const createTrackerService: TrackerServiceFactory = (events) => {
  if (Platform.OS !== "web" && !NativeModules.BlePlx) {
    return new FallbackTrackerService(
      events,
      "Bluetooth tracker access is only available in a native development build (not Expo Go).",
    );
  }
  try {
    return new NativeTrackerService(events);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to initialize Bluetooth manager.";
    return new FallbackTrackerService(events, message);
  }
};
