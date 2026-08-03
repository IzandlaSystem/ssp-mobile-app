import { BleManager, State, type Device, type Subscription } from 'react-native-ble-plx';
import { Platform, PermissionsAndroid } from 'react-native';

export const SERVICE_UUID       = '00000001-1234-5678-9abc-def012345678';
export const CHAR_DEVICE_STATUS = '00000002-1234-5678-9abc-def012345678';
export const CHAR_LIVE_DATA     = '00000008-1234-5678-9abc-def012345678';
export const DEVICE_NAME        = 'SportTracker';

export interface DeviceStatus {
  batteryPct: number;
  gnssState:  number; // 0=off 1=searching 2=fix
  appState:   number;
  sessionId:  number;
}

export interface ImuSample {
  accelX: number; // millig (divide by 1000 for g)
  accelY: number;
  accelZ: number;
  gyroX:  number; // mdps (divide by 1000 for °/s)
  gyroY:  number;
  gyroZ:  number;
}

export interface GpsFix {
  latitude:   number; // degrees
  longitude:  number; // degrees
  altitudeM:  number; // metres
  speedMps:   number; // m/s
  satellites: number;
  fixValid:   boolean;
}

type CB<T> = (value: T) => void;
type Unsubscribe = () => void;

function b64ToDataView(b64: string): DataView {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new DataView(bytes.buffer);
}

class BleService {
  private _manager: BleManager | null = null;
  private _device: Device | null = null;
  private _statusSub: Subscription | null = null;
  private _liveSub: Subscription | null = null;

  private _connected = false;
  private _lastStatus: DeviceStatus | null = null;
  private _lastImu: ImuSample | null = null;
  private _lastGps: GpsFix | null = null;

  private connectionCbs: Set<CB<boolean>>      = new Set();
  private statusCbs:     Set<CB<DeviceStatus>> = new Set();
  private imuCbs:        Set<CB<ImuSample>>    = new Set();
  private gpsCbs:        Set<CB<GpsFix>>       = new Set();

  private get manager(): BleManager {
    if (!this._manager) this._manager = new BleManager();
    return this._manager;
  }

  isConnected()   { return this._connected; }
  getLastStatus() { return this._lastStatus; }
  getLastImu()    { return this._lastImu; }
  getLastGps()    { return this._lastGps; }

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS !== 'android') return true;
    if (Platform.Version >= 31) {
      const results = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ]);
      return Object.values(results).every(r => r === PermissionsAndroid.RESULTS.GRANTED);
    }
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  }

  startScan(onFound: (device: Device) => void, onError?: (err: Error) => void): void {
    // Wait for BLE adapter to be ready before scanning
    const stateSub = this.manager.onStateChange((state) => {
      if (state !== State.PoweredOn) return;
      stateSub.remove();
      this.manager.startDeviceScan(null, { allowDuplicates: false }, (error, device) => {
        if (error) { onError?.(error); return; }
        if (!device) return;
        const n = device.name ?? device.localName ?? '';
        if (n === DEVICE_NAME) onFound(device);
      });
    }, true); // true = emit current state immediately
  }

  stopScan(): void {
    this._manager?.stopDeviceScan();
  }

  async connectToDevice(deviceId: string): Promise<void> {
    const device = await this.manager.connectToDevice(deviceId);
    await device.discoverAllServicesAndCharacteristics();
    this._device = device;

    device.onDisconnected((_err, _dev) => {
      this._connected = false;
      this._device = null;
      this._emit(this.connectionCbs, false);
    });

    // Char 0x02 — device status (battery, GNSS state, session ID)
    this._statusSub = device.monitorCharacteristicForService(
      SERVICE_UUID, CHAR_DEVICE_STATUS,
      (err, char) => {
        if (!err && char?.value) this._handleStatus(b64ToDataView(char.value));
      },
    );

    // Char 0x08 — live IMU + GPS data
    this._liveSub = device.monitorCharacteristicForService(
      SERVICE_UUID, CHAR_LIVE_DATA,
      (err, char) => {
        if (!err && char?.value) this._handleLive(b64ToDataView(char.value));
      },
    );

    // Read initial status immediately
    try {
      const char = await device.readCharacteristicForService(SERVICE_UUID, CHAR_DEVICE_STATUS);
      if (char.value) this._handleStatus(b64ToDataView(char.value));
    } catch { /* not critical if initial read fails */ }

    this._connected = true;
    this._emit(this.connectionCbs, true);
  }

  disconnect(): void {
    this._statusSub?.remove();
    this._liveSub?.remove();
    this._device?.cancelConnection();
    this._device = null;
    this._connected = false;
    this._emit(this.connectionCbs, false);
  }

  // ── Parsers (byte layout matches firmware ble_module.c) ───────────────────

  private _handleStatus(dv: DataView): void {
    if (dv.byteLength < 8) return;
    const s: DeviceStatus = {
      batteryPct: dv.getUint8(0),
      gnssState:  dv.getUint8(1),
      appState:   dv.getUint8(2),
      sessionId:  dv.getUint32(4, true),
    };
    this._lastStatus = s;
    this._emit(this.statusCbs, s);
  }

  private _handleLive(dv: DataView): void {
    if (dv.byteLength < 1) return;
    const type = dv.getUint8(0);

    if (type === 0x01 && dv.byteLength >= 13) {
      // IMU: accel millig, gyro mdps (firmware puts int16 values)
      const imu: ImuSample = {
        accelX: dv.getInt16(1,  true),
        accelY: dv.getInt16(3,  true),
        accelZ: dv.getInt16(5,  true),
        gyroX:  dv.getInt16(7,  true),
        gyroY:  dv.getInt16(9,  true),
        gyroZ:  dv.getInt16(11, true),
      };
      this._lastImu = imu;
      this._emit(this.imuCbs, imu);
    } else if (type === 0x02 && dv.byteLength >= 23) {
      // GPS compact int32 format (NOT float64 spec — firmware uses int32 * 1e-7)
      const fix: GpsFix = {
        latitude:   dv.getInt32(1,  true) / 1e7,
        longitude:  dv.getInt32(5,  true) / 1e7,
        altitudeM:  dv.getInt16(9,  true) / 100,
        speedMps:   dv.getInt16(11, true) / 100,
        satellites: dv.getUint8(21),
        fixValid:   dv.getUint8(22) === 1,
      };
      this._lastGps = fix;
      this._emit(this.gpsCbs, fix);
    }
  }

  // ── Subscriptions ─────────────────────────────────────────────────────────

  onConnectionChange(cb: CB<boolean>): Unsubscribe {
    this.connectionCbs.add(cb);
    return () => this.connectionCbs.delete(cb);
  }
  onDeviceStatus(cb: CB<DeviceStatus>): Unsubscribe {
    this.statusCbs.add(cb);
    return () => this.statusCbs.delete(cb);
  }
  onImuSample(cb: CB<ImuSample>): Unsubscribe {
    this.imuCbs.add(cb);
    return () => this.imuCbs.delete(cb);
  }
  onGpsFix(cb: CB<GpsFix>): Unsubscribe {
    this.gpsCbs.add(cb);
    return () => this.gpsCbs.delete(cb);
  }

  private _emit<T>(set: Set<CB<T>>, value: T): void {
    set.forEach(cb => cb(value));
  }
}

// Module-level singleton — one BleManager for the whole app lifetime
export const bleService = new BleService();
