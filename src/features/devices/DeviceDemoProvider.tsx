import {
  createContext,
  useContext,
  useReducer,
  useRef,
  type ReactNode,
} from "react";

import {
  createInitialDeviceState,
  deviceReducer,
  selectSyncEligibleIds,
  selectUpdateEligibleIds,
  selectVisibleDevices,
} from "./device-state";
import type {
  DeviceOperation,
  DeviceRole,
  DiscoveredDevice,
  MockPlayerOption,
  RegisteredDevice,
} from "./types";

const DEMO_DELAY_MS = 650;

const wait = () =>
  new Promise<void>((resolve) => setTimeout(resolve, DEMO_DELAY_MS));

export type DeviceDemoContextValue = {
  role: DeviceRole;
  devices: RegisteredDevice[];
  discoveredDevices: DiscoveredDevice[];
  players: MockPlayerOption[];
  activeOperation?: DeviceOperation;
  getDevice: (deviceId: string) => RegisteredDevice | undefined;
  addDevice: (input: { discoveryId: string; name: string; playerId?: string }) => string;
  renameDevice: (deviceId: string, name: string) => void;
  assignDevice: (deviceId: string, playerId?: string) => void;
  unlinkDevice: (deviceId: string) => void;
  connectDevice: (deviceId: string) => Promise<void>;
  disconnectDevice: (deviceId: string) => Promise<void>;
  syncDevice: (deviceId: string) => Promise<void>;
  updateDevice: (deviceId: string) => Promise<void>;
  syncAll: () => Promise<void>;
  pushUpdates: () => Promise<void>;
};

const DeviceDemoContext = createContext<DeviceDemoContextValue | undefined>(undefined);

export function DeviceDemoProvider({
  role,
  children,
}: {
  role: DeviceRole;
  children: ReactNode;
}) {
  const [state, dispatch] = useReducer(deviceReducer, undefined, createInitialDeviceState);
  // ponytail: one Demo operation at a time; use per-device queues only for real hardware.
  const operationLocked = useRef(false);
  const devices = selectVisibleDevices(state, role);
  const getDevice = (deviceId: string) =>
    devices.find((device) => device.id === deviceId);

  const runOperation = async (
    kind: DeviceOperation["kind"],
    ids: string[],
    onSuccess: (at: string) => void,
  ) => {
    if (!ids.length || operationLocked.current) return;

    operationLocked.current = true;
    dispatch({
      type: "operationStarted",
      operation: {
        kind,
        deviceIds: ids,
        status: "running",
        message: "Demo operation in progress — no hardware was contacted.",
      },
    });
    await wait();
    const at = new Date().toISOString();
    onSuccess(at);
    dispatch({
      type: "operationFinished",
      operation: {
        kind,
        deviceIds: ids,
        status: "succeeded",
        message: "Demo complete — no hardware was contacted.",
      },
    });
    operationLocked.current = false;
  };

  const value: DeviceDemoContextValue = {
    role,
    devices,
    discoveredDevices: state.discoveredDevices,
    players: state.players,
    activeOperation: state.activeOperation,
    getDevice,
    addDevice: ({ discoveryId, name, playerId }) => {
      dispatch({ type: "deviceAdded", discoveryId, name, playerId, role });
      return `registered-${discoveryId}`;
    },
    renameDevice: (deviceId, name) => {
      if (getDevice(deviceId) && !operationLocked.current) {
        dispatch({ type: "deviceRenamed", deviceId, name });
      }
    },
    assignDevice: (deviceId, playerId) => {
      if (getDevice(deviceId) && !operationLocked.current) {
        dispatch({ type: "deviceAssigned", deviceId, playerId });
      }
    },
    unlinkDevice: (deviceId) => {
      if (getDevice(deviceId) && !operationLocked.current) {
        dispatch({ type: "deviceUnlinked", deviceId });
      }
    },
    connectDevice: async (deviceId) => {
      const device = getDevice(deviceId);
      await runOperation(
        "connect",
        device?.connectionStatus === "disconnected" ? [deviceId] : [],
        (at) =>
          dispatch({ type: "connectionChanged", deviceId, status: "connected", at }),
      );
    },
    disconnectDevice: async (deviceId) => {
      const device = getDevice(deviceId);
      await runOperation(
        "disconnect",
        device?.connectionStatus === "connected" ? [deviceId] : [],
        (at) =>
          dispatch({ type: "connectionChanged", deviceId, status: "disconnected", at }),
      );
    },
    syncDevice: async (deviceId) => {
      await runOperation(
        "sync",
        selectSyncEligibleIds(state, role).filter((id) => id === deviceId),
        (at) => dispatch({ type: "deviceSynced", deviceId, at }),
      );
    },
    updateDevice: async (deviceId) => {
      await runOperation(
        "update",
        selectUpdateEligibleIds(state, role).filter((id) => id === deviceId),
        (at) => dispatch({ type: "deviceUpdated", deviceId, at }),
      );
    },
    syncAll: async () => {
      const ids = selectSyncEligibleIds(state, role);
      await runOperation("sync-all", ids, (at) => {
        ids.forEach((deviceId) => dispatch({ type: "deviceSynced", deviceId, at }));
      });
    },
    pushUpdates: async () => {
      const ids = selectUpdateEligibleIds(state, role);
      await runOperation("update-all", ids, (at) => {
        ids.forEach((deviceId) => dispatch({ type: "deviceUpdated", deviceId, at }));
      });
    },
  };

  return <DeviceDemoContext.Provider value={value}>{children}</DeviceDemoContext.Provider>;
}

export function useDeviceDemo(): DeviceDemoContextValue {
  const context = useContext(DeviceDemoContext);
  if (!context) throw new Error("useDeviceDemo must be used within DeviceDemoProvider");
  return context;
}
