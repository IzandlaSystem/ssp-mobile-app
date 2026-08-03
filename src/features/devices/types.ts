export type DeviceRole = "coach" | "player";
export type ConnectionStatus = "connected" | "disconnected" | "connecting";
export type OperationKind = "connect" | "disconnect" | "sync" | "update" | "sync-all" | "update-all";
export type WarrantyStatus = "active" | "expiring-soon" | "expired";

export type DeviceActivity = {
  id: string;
  kind: "registered" | "assigned" | "renamed" | "connected" | "synced" | "updated";
  label: string;
  occurredAt: string;
};

export type RegisteredDevice = {
  id: string;
  name: string;
  model: "SSP-S1";
  serialNumber: string;
  organisationId: string;
  ownerPlayerId?: string;
  assignedPlayerId?: string;
  connectionStatus: ConnectionStatus;
  batteryPercent: number;
  lifetimeSessionsRecorded: number;
  pendingSessionUploads: number;
  sessionSlotsUsed: number;
  sessionSlotsTotal: number;
  firmwareVersion: string;
  availableFirmwareVersion?: string;
  registeredAt: string;
  lastSyncedAt?: string;
  warrantyExpiresAt: string;
  activity: DeviceActivity[];
};

export type DiscoveredDevice = {
  id: string;
  model: "SSP-S1";
  serialNumber: string;
  signal: "strong" | "nearby" | "weak";
  registered: boolean;
};

export type MockPlayerOption = { id: string; name: string };

export type AddDeviceInput = {
  discoveryId: string;
  name: string;
  role: DeviceRole;
  playerId?: string;
};

export type AddDeviceResult =
  | { ok: true; deviceId: string }
  | {
      ok: false;
      reason: "already-registered" | "device-not-found" | "invalid-name";
    };

export type DeviceOperation = {
  kind: OperationKind;
  deviceIds: string[];
  status: "running" | "succeeded" | "failed";
  message: string;
};

export type DeviceState = {
  devices: RegisteredDevice[];
  discoveredDevices: DiscoveredDevice[];
  players: MockPlayerOption[];
  activeOperation?: DeviceOperation;
};

export type DeviceAction =
  | { type: "deviceAdded"; discoveryId: string; name: string; role: DeviceRole; playerId?: string }
  | { type: "discoveryAdded"; device: DiscoveredDevice }
  | { type: "deviceAssigned"; deviceId: string; playerId?: string; role: DeviceRole }
  | { type: "deviceRenamed"; deviceId: string; name: string }
  | { type: "connectionChanged"; deviceId: string; status: ConnectionStatus; at: string }
  | { type: "deviceSynced"; deviceId: string; at: string }
  | { type: "deviceUpdated"; deviceId: string; at: string }
  | { type: "deviceUnlinked"; deviceId: string }
  | { type: "operationStarted"; operation: DeviceOperation }
  | { type: "operationFinished"; operation: DeviceOperation };
