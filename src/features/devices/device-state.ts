// @ts-expect-error -- Node's native TypeScript test runner requires the explicit extension.
import { ACTIVE_ORGANISATION_ID, ACTIVE_PLAYER_ID, MOCK_DEVICE_PLAYERS, MOCK_DISCOVERED_DEVICES, MOCK_REGISTERED_DEVICES, PERSONAL_ACCOUNT_ID } from "./mock-devices.ts";
import type {
  AddDeviceInput,
  AddDeviceResult,
  DeviceAction,
  DeviceActivity,
  DeviceOperation,
  DeviceRole,
  DeviceState,
  DiscoveredDevice,
  MockPlayerOption,
  RegisteredDevice,
  WarrantyStatus,
} from "./types";

const DEMO_TIMESTAMP = "2026-07-19T09:00:00.000Z";

const updateDevice = (
  state: DeviceState,
  deviceId: string,
  update: (device: RegisteredDevice) => RegisteredDevice,
): DeviceState => ({
  ...state,
  devices: state.devices.map((device) =>
    device.id === deviceId ? update(device) : device,
  ),
});

const addActivity = (
  device: RegisteredDevice,
  activity: DeviceActivity,
): RegisteredDevice => ({
  ...device,
  activity: [activity, ...device.activity],
});

const activity = (
  id: string,
  kind: DeviceActivity["kind"],
  label: string,
  occurredAt = DEMO_TIMESTAMP,
): DeviceActivity => ({ id, kind, label, occurredAt });

export function createInitialDeviceState(
  initialDevices: RegisteredDevice[] = MOCK_REGISTERED_DEVICES,
): DeviceState {
  return {
    devices: initialDevices.map((device) => ({
      ...device,
      activity: device.activity.map((entry) => ({ ...entry })),
    })),
    discoveredDevices: MOCK_DISCOVERED_DEVICES.map((device) => ({ ...device })),
    players: MOCK_DEVICE_PLAYERS.map((player) => ({ ...player })),
  };
}

export function selectVisibleDevices(
  state: DeviceState,
  role: DeviceRole,
): RegisteredDevice[] {
  return state.devices.filter((device) =>
    role === "coach"
      ? device.organisationId === ACTIVE_ORGANISATION_ID
      : device.ownerPlayerId === ACTIVE_PLAYER_ID,
  );
}

export const selectDiscoveredDevices = (
  state: DeviceState,
): DiscoveredDevice[] =>
  state.discoveredDevices.map((discovered) => ({
    ...discovered,
    registered: state.devices.some(
      (device) => device.serialNumber === discovered.serialNumber,
    ),
  }));

export const selectRolePlayers = (state: DeviceState, role: DeviceRole) =>
  role === "coach" ? state.players : [];

export const getAssignmentLabel = (
  device: RegisteredDevice,
  players: MockPlayerOption[],
) => {
  if (!device.assignedPlayerId) return "Unassigned";
  return (
    players.find((player) => player.id === device.assignedPlayerId)?.name ??
    "Player unavailable"
  );
};

export const selectSyncEligibleIds = (state: DeviceState, role: DeviceRole) =>
  selectVisibleDevices(state, role)
    .filter((device) => device.connectionStatus === "connected")
    .map((device) => device.id);

export const selectUpdateEligibleIds = (state: DeviceState, role: DeviceRole) =>
  selectVisibleDevices(state, role)
    .filter(
      (device) =>
        device.connectionStatus === "connected" &&
        device.availableFirmwareVersion !== undefined &&
        device.availableFirmwareVersion !== device.firmwareVersion,
    )
    .map((device) => device.id);

export type DeviceHubPriority = {
  kind: "add" | "sync" | "update" | "review" | "busy";
  label: string;
  deviceCount: number;
};

export function selectDeviceHubPriority(
  state: DeviceState,
  role: DeviceRole,
): DeviceHubPriority {
  const visible = selectVisibleDevices(state, role);
  if (!visible.length) return { kind: "add", label: "Add device", deviceCount: 0 };

  if (state.activeOperation?.status === "running") {
    return {
      kind: "busy",
      label: state.activeOperation.kind.includes("update")
        ? "Updating Demo devices"
        : "Syncing Demo devices",
      deviceCount: state.activeOperation.deviceIds.length,
    };
  }

  const updates = selectUpdateEligibleIds(state, role).length;
  if (updates) {
    return {
      kind: "update",
      label: `Update ${updates} ${updates === 1 ? "tracker" : "trackers"}`,
      deviceCount: updates,
    };
  }

  const syncs = selectSyncEligibleIds(state, role).length;
  return syncs
    ? {
        kind: "sync",
        label: `Sync ${syncs} ${syncs === 1 ? "tracker" : "trackers"}`,
        deviceCount: syncs,
      }
    : {
        kind: "review",
        label: visible.length === 1 ? "Review tracker status" : "Review tracker statuses",
        deviceCount: visible.length,
      };
}

export function getWarrantyStatus(expiresAt: string, now: Date): WarrantyStatus {
  const remaining = new Date(expiresAt).getTime() - now.getTime();
  if (remaining <= 0) return "expired";
  return remaining <= 30 * 24 * 60 * 60 * 1000 ? "expiring-soon" : "active";
}

export function getRemainingSessionSlots(device: RegisteredDevice): number {
  const total = Math.max(0, device.sessionSlotsTotal);
  return Math.max(0, Math.min(total, total - device.sessionSlotsUsed));
}

export const clampBatteryPercent = (percent: number) =>
  Math.max(0, Math.min(100, percent));

export type BatteryLevel = "healthy" | "warning" | "critical";

export const getBatteryLevel = (percent: number): BatteryLevel =>
  percent <= 10 ? "critical" : percent <= 20 ? "warning" : "healthy";

export const getDeviceOperationLabel = (
  deviceId: string,
  operation?: DeviceOperation,
): "Syncing" | "Updating" | undefined => {
  if (
    operation?.status !== "running" ||
    !operation.deviceIds.includes(deviceId)
  ) {
    return undefined;
  }
  if (operation.kind === "sync" || operation.kind === "sync-all") {
    return "Syncing";
  }
  if (operation.kind === "update" || operation.kind === "update-all") {
    return "Updating";
  }
  return undefined;
};

export const getDeviceAttentionReason = (
  device: RegisteredDevice,
): "Critical battery" | "Storage full" | undefined => {
  if (getBatteryLevel(clampBatteryPercent(device.batteryPercent)) === "critical") {
    return "Critical battery";
  }
  return getRemainingSessionSlots(device) === 0 ? "Storage full" : undefined;
};

export type DeviceReadiness = {
  state: "ready" | "syncing" | "disconnected" | "attention" | "empty";
  label: string;
  detail: string;
  batteryPercent?: number;
  pendingUploads: number;
};

export function selectDeviceReadiness(
  devices: readonly RegisteredDevice[],
): DeviceReadiness {
  if (devices.length === 0) {
    return {
      state: "empty",
      label: "No trackers registered",
      detail: "Add a tracker in Device Hub to see readiness.",
      pendingUploads: 0,
    };
  }

  const connected = devices.filter(
    ({ connectionStatus }) => connectionStatus === "connected",
  ).length;
  const pendingUploads = devices.reduce(
    (total, { pendingSessionUploads }) =>
      total + Math.max(0, pendingSessionUploads),
    0,
  );
  const batteryPercent = Math.round(
    Math.min(...devices.map(({ batteryPercent: percent }) => clampBatteryPercent(percent))),
  );
  const trackerLabel = devices.length === 1 ? "tracker" : "trackers";
  const label = `${connected} of ${devices.length} ${trackerLabel} connected`;
  const firmwareDevice = devices.find(
    ({ availableFirmwareVersion, firmwareVersion }) =>
      availableFirmwareVersion !== undefined &&
      availableFirmwareVersion !== firmwareVersion,
  );

  if (firmwareDevice) {
    return {
      state: "attention",
      label,
      detail: `Firmware update available for ${firmwareDevice.name}.`,
      batteryPercent,
      pendingUploads,
    };
  }

  const lowBatteryDevice = devices.find(
    ({ batteryPercent: percent }) =>
      getBatteryLevel(clampBatteryPercent(percent)) !== "healthy",
  );
  if (lowBatteryDevice) {
    return {
      state: "attention",
      label,
      detail: `Low battery on ${lowBatteryDevice.name} (${Math.round(clampBatteryPercent(lowBatteryDevice.batteryPercent))}%).`,
      batteryPercent,
      pendingUploads,
    };
  }

  if (pendingUploads > 0) {
    return {
      state: "attention",
      label,
      detail: `${pendingUploads} session ${pendingUploads === 1 ? "upload" : "uploads"} pending.`,
      batteryPercent,
      pendingUploads,
    };
  }

  if (connected !== devices.length) {
    const disconnected = devices.length - connected;
    return {
      state: "disconnected",
      label,
      detail: `${disconnected} ${disconnected === 1 ? "tracker" : "trackers"} disconnected.`,
      batteryPercent,
      pendingUploads,
    };
  }

  return {
    state: "ready",
    label,
    detail: "All trackers are ready with no pending uploads.",
    batteryPercent,
    pendingUploads,
  };
}

export function validateDeviceName(value: string): string | undefined {
  if (!value.trim()) return "Enter a device name";
  return value.trim().length > 40 ? "Use 40 characters or fewer" : undefined;
}

export function getDeviceAddResult(
  state: DeviceState,
  input: AddDeviceInput,
): AddDeviceResult {
  const discovered = state.discoveredDevices.find(
    (device) => device.id === input.discoveryId,
  );
  if (!discovered) return { ok: false, reason: "device-not-found" };
  if (
    state.devices.some(
      (device) => device.serialNumber === discovered.serialNumber,
    )
  ) {
    return { ok: false, reason: "already-registered" };
  }
  if (validateDeviceName(input.name)) {
    return { ok: false, reason: "invalid-name" };
  }
  return { ok: true, deviceId: `registered-${input.discoveryId}` };
}

export function deviceReducer(state: DeviceState, action: DeviceAction): DeviceState {
  switch (action.type) {
    case "sessionCleared":
      return { devices: [], discoveredDevices: [], players: [] };
    case "deviceAdded": {
      const discovered = state.discoveredDevices.find(
        (device) => device.id === action.discoveryId,
      );
      const result = getDeviceAddResult(state, action);
      if (!discovered || !result.ok) {
        return state;
      }

      const isPlayer = action.role === "player";
      const deviceId = result.deviceId;

      const name = action.name.trim();
      const assignedPlayerId = isPlayer ? ACTIVE_PLAYER_ID : action.playerId;
      const device: RegisteredDevice = {
        id: deviceId,
        name,
        model: discovered.model,
        serialNumber: discovered.serialNumber,
        organisationId: isPlayer
          ? PERSONAL_ACCOUNT_ID
          : ACTIVE_ORGANISATION_ID,
        ...(isPlayer ? { ownerPlayerId: ACTIVE_PLAYER_ID } : {}),
        ...(assignedPlayerId ? { assignedPlayerId } : {}),
        connectionStatus: "disconnected",
        batteryPercent: 100,
        lifetimeSessionsRecorded: 0,
        pendingSessionUploads: 0,
        sessionSlotsUsed: 0,
        sessionSlotsTotal: 20,
        firmwareVersion: "v1.4.2",
        availableFirmwareVersion: "v1.5.0",
        registeredAt: DEMO_TIMESTAMP,
        warrantyExpiresAt: "2027-07-19T00:00:00.000Z",
        activity: [activity(`${deviceId}-registered`, "registered", `Registered ${name}`)],
      };

      return { ...state, devices: [...state.devices, device] };
    }
    case "deviceAssigned":
      if (action.role !== "coach") return state;
      return updateDevice(state, action.deviceId, (device) =>
        addActivity(
          { ...device, assignedPlayerId: action.playerId },
          activity(
            `${device.id}-assigned-${device.activity.length}`,
            "assigned",
            "Player assignment updated",
          ),
        ),
      );
    case "deviceRenamed": {
      if (validateDeviceName(action.name)) return state;
      const name = action.name.trim();
      return updateDevice(state, action.deviceId, (device) =>
        addActivity(
          { ...device, name },
          activity(
            `${device.id}-renamed-${device.activity.length}`,
            "renamed",
            `Renamed to ${name}`,
          ),
        ),
      );
    }
    case "connectionChanged":
      return updateDevice(state, action.deviceId, (device) =>
        addActivity(
          { ...device, connectionStatus: action.status },
          activity(
            `${device.id}-connected-${action.at}`,
            "connected",
            `Demo connection ${action.status} — no hardware contacted`,
            action.at,
          ),
        ),
      );
    case "deviceSynced":
      return updateDevice(state, action.deviceId, (device) =>
        addActivity(
          {
            ...device,
            lastSyncedAt: action.at,
            pendingSessionUploads: 0,
            sessionSlotsUsed: 0,
          },
          activity(
            `${device.id}-synced-${action.at}`,
            "synced",
            "Demo sync completed — no hardware contacted",
            action.at,
          ),
        ),
      );
    case "deviceUpdated":
      return updateDevice(state, action.deviceId, (device) =>
        addActivity(
          { ...device, firmwareVersion: device.availableFirmwareVersion ?? device.firmwareVersion },
          activity(
            `${device.id}-updated-${action.at}`,
            "updated",
            "Demo firmware update completed — no hardware contacted",
            action.at,
          ),
        ),
      );
    case "deviceUnlinked":
      if (!state.devices.some((device) => device.id === action.deviceId)) {
        return state;
      }
      return {
        ...state,
        devices: state.devices.filter((device) => device.id !== action.deviceId),
      };
    case "operationStarted":
    case "operationFinished":
      return { ...state, activeOperation: action.operation };
  }
}
