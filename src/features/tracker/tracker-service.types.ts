import type {
  LiveSample,
  ParsedFirmwareSession,
  PhoneReferenceLocation,
  StoredSessionInfo,
  TrackerStatus,
} from "./protocol";
import type { ImageSlot as DfuImageSlot } from "./dfu/smp";

export type { DfuImageSlot };

export type DiscoveredTracker = {
  id: string;
  name: string;
  rssi: number | null;
};

export type TrackerServiceEvents = {
  onConnectionChange: (connected: boolean, device?: DiscoveredTracker) => void;
  onStatus: (status: TrackerStatus) => void;
  onLiveSample: (sample: LiveSample) => void;
  onError: (error: Error) => void;
};

export interface TrackerService {
  startScan(onDevice: (device: DiscoveredTracker) => void): Promise<void>;
  stopScan(): void;
  connect(deviceId: string): Promise<TrackerStatus>;
  disconnect(): Promise<void>;
  startSession(): Promise<TrackerStatus>;
  stopSession(): Promise<TrackerStatus>;
  sendReferenceLocation(reference: PhoneReferenceLocation): Promise<void>;
  listSessions(): Promise<StoredSessionInfo[]>;
  downloadSession(sessionId: number): Promise<ParsedFirmwareSession>;
  /** MCUmgr image slots (image 0 = nRF5340 app core, image 1 = its network/
   * BLE-controller core). Reflects the tracker's actual boot state - which
   * slot is active/pending/confirmed - not anything the app has cached. */
  listFirmwareImages(): Promise<DfuImageSlot[]>;
  /** Uploads a raw signed image to the given MCUmgr image index, resuming
   * from whatever offset the device reports after each chunk. Returns the
   * image's SHA-256 hash, which setFirmwareImageState() needs next to mark
   * it as the pending "test" image. */
  uploadFirmwareImage(
    imageIndex: number,
    data: Uint8Array,
    onProgress?: (sent: number, total: number) => void,
  ): Promise<Uint8Array>;
  /** confirm=false + hash marks that image "test" (MCUboot swaps to it on
   * the next reset, auto-reverting if it's never confirmed). confirm=true
   * with no hash confirms whatever's currently pending/running, making the
   * swap permanent. */
  setFirmwareImageState(hash: Uint8Array | null, confirm: boolean): Promise<void>;
  /** Triggers the reboot that performs a pending swap. The BLE link drops
   * as part of this - callers should expect a disconnect right after this
   * resolves, not treat it as failure. */
  resetDevice(): Promise<void>;
  destroy(): void;
}

export type TrackerServiceFactory = (
  events: TrackerServiceEvents,
) => TrackerService;
