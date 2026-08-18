import type {
  LiveSample,
  ParsedFirmwareSession,
  PhoneReferenceLocation,
  StoredSessionInfo,
  TrackerStatus,
} from "./protocol";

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
  destroy(): void;
}

export type TrackerServiceFactory = (
  events: TrackerServiceEvents,
) => TrackerService;
