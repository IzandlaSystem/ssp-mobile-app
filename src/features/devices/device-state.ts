import type { ApiDevice } from "../../lib/api";
import type { TrackerStatus } from "../tracker/protocol";
import type { DiscoveredTracker } from "../tracker/tracker-service.types";
import type { BleBinding } from "./device-bindings";
import type {
  DevicePlayerOption,
  DiscoveredDevice,
  RegisteredDevice,
} from "./types";

export function mapDiscoveredTracker(
  tracker: DiscoveredTracker,
  bindings: readonly BleBinding[],
): DiscoveredDevice {
  const normalized = tracker.id.replace(/[^a-zA-Z0-9:]/g, "");
  return {
    id: tracker.id,
    name: tracker.name,
    model: "SSP-S1",
    signal:
      tracker.rssi !== null && tracker.rssi >= -60
        ? "strong"
        : tracker.rssi !== null && tracker.rssi >= -80
          ? "nearby"
          : "weak",
    bleIdentifierSuffix: normalized.slice(-8) || "unknown",
    registered: bindings.some((binding) => binding.bleDeviceId === tracker.id),
  };
}

export function mapApiDevice(
  device: ApiDevice,
  live: {
    binding?: BleBinding;
    connectedBleDeviceId?: string;
    connectedStatus?: TrackerStatus | null;
  } = {},
): RegisteredDevice {
  const assignment = device.device_assignments?.find(
    (item) => !item.unassigned_at,
  );
  const connected = Boolean(
    live.binding && live.connectedBleDeviceId === live.binding.bleDeviceId,
  );
  return {
    id: device.id,
    name: device.display_name?.trim() || "SSP tracker",
    model: "SSP-S1",
    inventoryId: device.serial_number,
    organisationId: device.organisation_id,
    assignedPlayerId: assignment?.athlete_id,
    connectionStatus: connected ? "connected" : "disconnected",
    batteryPercent: connected
      ? live.connectedStatus?.batteryPercent
      : device.last_battery_pct ?? undefined,
    firmwareVersion: device.firmware_version ?? undefined,
    lastSeenAt: device.last_seen_at ?? undefined,
    registeredAt: device.created_at ?? undefined,
    isBoundOnThisPhone: Boolean(live.binding),
  };
}

export function getAssignmentLabel(
  device: RegisteredDevice,
  players: readonly DevicePlayerOption[],
): string {
  if (!device.assignedPlayerId) return "Unassigned";
  return (
    players.find((player) => player.id === device.assignedPlayerId)?.name ??
    "Player unavailable"
  );
}

export type DeviceReadiness = {
  state: "ready" | "disconnected" | "attention" | "empty";
  label: string;
  detail: string;
  batteryPercent?: number;
  pendingUploads?: number;
};

export function selectDeviceReadiness(
  devices: readonly RegisteredDevice[],
): DeviceReadiness {
  if (devices.length === 0) {
    return {
      state: "empty",
      label: "No trackers registered",
      detail: "Add a tracker in Device Hub to see readiness.",
    };
  }
  const connected = devices.filter(
    (device) => device.connectionStatus === "connected",
  ).length;
  const knownBattery = devices
    .map((device) => device.batteryPercent)
    .filter((value): value is number => value !== undefined);
  const batteryPercent = knownBattery.length
    ? Math.min(...knownBattery)
    : undefined;
  if (batteryPercent !== undefined && batteryPercent <= 20) {
    return {
      state: "attention",
      label: `${connected} of ${devices.length} connected`,
      detail: `Low battery (${batteryPercent}%).`,
      batteryPercent,
    };
  }
  if (connected !== devices.length) {
    const missing = devices.length - connected;
    return {
      state: "disconnected",
      label: `${connected} of ${devices.length} connected`,
      detail: `${missing} ${missing === 1 ? "tracker" : "trackers"} disconnected.`,
      batteryPercent,
    };
  }
  return {
    state: "ready",
    label: `${connected} of ${devices.length} connected`,
    detail: "Connected tracker is ready.",
    batteryPercent,
  };
}

export function validateDeviceName(value: string): string | undefined {
  if (!value.trim()) return "Enter a device name";
  return value.trim().length > 100 ? "Use 100 characters or fewer" : undefined;
}