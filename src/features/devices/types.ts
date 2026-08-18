export type DeviceRole = "coach" | "player";
export type ConnectionStatus = "connected" | "disconnected" | "connecting";

export type RegisteredDevice = {
  id: string;
  name: string;
  model: "SSP-S1";
  inventoryId: string;
  organisationId: string;
  assignedPlayerId?: string;
  connectionStatus: ConnectionStatus;
  batteryPercent?: number;
  firmwareVersion?: string;
  lastSeenAt?: string;
  registeredAt?: string;
  isBoundOnThisPhone: boolean;
};

export type DiscoveredDevice = {
  id: string;
  name: string;
  model: "SSP-S1";
  signal: "strong" | "nearby" | "weak";
  bleIdentifierSuffix: string;
  registered: boolean;
};

export type DevicePlayerOption = { id: string; name: string };

export type DeviceOperation = {
  kind: "load" | "claim" | "connect" | "disconnect" | "rename" | "assign" | "unpair";
  deviceIds: string[];
  message: string;
};