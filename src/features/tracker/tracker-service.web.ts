import type {
  TrackerService,
  TrackerServiceEvents,
  TrackerServiceFactory,
} from "./tracker-service.types";
import type { TrackerStatus } from "./protocol";

const unsupported = () =>
  new Error(
    "Bluetooth tracker access is only available in an iOS or Android development build.",
  );

class WebTrackerService implements TrackerService {
  constructor(private readonly events: TrackerServiceEvents) {}

  async startScan() {
    const error = unsupported();
    this.events.onError(error);
    throw error;
  }
  stopScan() {}
  async connect(): Promise<TrackerStatus> {
    throw unsupported();
  }
  async disconnect() {}
  async startSession(): Promise<never> {
    throw unsupported();
  }
  async stopSession(): Promise<never> {
    throw unsupported();
  }
  async sendReferenceLocation(): Promise<never> {
    throw unsupported();
  }
  async listSessions(): Promise<never> {
    throw unsupported();
  }
  async downloadSession(): Promise<never> {
    throw unsupported();
  }
  async listFirmwareImages(): Promise<never> {
    throw unsupported();
  }
  async uploadFirmwareImage(): Promise<never> {
    throw unsupported();
  }
  async setFirmwareImageState(): Promise<never> {
    throw unsupported();
  }
  async resetDevice(): Promise<never> {
    throw unsupported();
  }
  destroy() {}
}

export const createTrackerService: TrackerServiceFactory = (events) =>
  new WebTrackerService(events);
