import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { api, type ApiDevice } from "../../lib/api";
import { useTracker } from "../tracker";
import type { TrackerStatus } from "../tracker/protocol";
import {
  getOrCreateAppInstanceId,
  loadBleBindings,
  removeBleBinding,
  saveBleBinding,
  type BleBinding,
} from "./device-bindings";
import { mapApiDevice, mapDiscoveredTracker } from "./device-state";
import type {
  DeviceOperation,
  DevicePlayerOption,
  DeviceRole,
  DiscoveredDevice,
  RegisteredDevice,
} from "./types";

export type DeviceContextValue = {
  role: DeviceRole;
  loading: boolean;
  error: string | null;
  devices: RegisteredDevice[];
  discoveredDevices: DiscoveredDevice[];
  players: DevicePlayerOption[];
  activeOperation?: DeviceOperation;
  getDevice: (deviceId: string) => RegisteredDevice | undefined;
  refresh: () => Promise<void>;
  scan: () => Promise<void>;
  stopScan: () => void;
  verifyDiscoveredDevice: (bleDeviceId: string) => Promise<TrackerStatus>;
  claimDevice: (input: {
    bleDeviceId: string;
    name: string;
    playerId?: string;
  }) => Promise<string>;
  connectDevice: (deviceId: string) => Promise<void>;
  disconnectDevice: (deviceId: string) => Promise<void>;
  renameDevice: (deviceId: string, name: string) => Promise<void>;
  assignDevice: (deviceId: string, playerId?: string) => Promise<void>;
  unlinkDevice: (deviceId: string) => Promise<void>;
  clearDeviceSession: () => Promise<void>;
};

const DeviceContext = createContext<DeviceContextValue | null>(null);

function errorMessage(reason: unknown, fallback = "Device operation failed.") {
  return reason instanceof Error && reason.message ? reason.message : fallback;
}

export function DeviceProvider({
  role,
  children,
}: {
  role: DeviceRole;
  children: ReactNode;
}) {
  const tracker = useTracker();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [apiDevices, setApiDevices] = useState<ApiDevice[]>([]);
  const [bindings, setBindings] = useState<BleBinding[]>([]);
  const [players, setPlayers] = useState<DevicePlayerOption[]>([]);
  const [activeOperation, setActiveOperation] = useState<DeviceOperation>();

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const profile = await api.getMe();
      setUserId(profile.id);
      const [inventory, athleteResult, storedBindings] = await Promise.all([
        role === "player" ? api.listMyDevices() : api.listDevices(),
        role === "coach" ? api.listAthletes() : Promise.resolve({ athletes: [] }),
        loadBleBindings(profile.id),
      ]);
      setApiDevices(inventory.devices);
      setPlayers(
        athleteResult.athletes.map((athlete) => ({
          id: athlete.id,
          name:
            [athlete.first_name, athlete.last_name].filter(Boolean).join(" ") ||
            `Player ${athlete.squad_number ?? ""}`.trim(),
        })),
      );
      setBindings(storedBindings);
    } catch (reason) {
      setError(errorMessage(reason, "Unable to load devices."));
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    // Fetch-on-mount; refresh sets state, which the set-state-in-effect rule
    // flags, but this is the canonical load-when-mounted pattern.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  const devices = useMemo(
    () =>
      apiDevices.map((device) => {
        const binding = bindings.find((item) => item.deviceId === device.id);
        return mapApiDevice(device, {
          binding,
          connectedBleDeviceId: tracker.connectedDevice?.id,
          connectedStatus: tracker.status,
        });
      }),
    [apiDevices, bindings, tracker.connectedDevice, tracker.status],
  );

  const discoveredDevices = useMemo(
    () => tracker.discoveredDevices.map((device) => mapDiscoveredTracker(device, bindings)),
    [tracker.discoveredDevices, bindings],
  );

  const getDevice = useCallback(
    (deviceId: string) => devices.find((device) => device.id === deviceId),
    [devices],
  );

  const scan = useCallback(async () => {
    setError(null);
    await tracker.scan();
  }, [tracker.scan]);

  const stopScan = useCallback(() => tracker.stopScan(), [tracker.stopScan]);

  const verifyDiscoveredDevice = useCallback(
    async (bleDeviceId: string) => {
      setActiveOperation({ kind: "connect", deviceIds: [], message: "Verifying tracker" });
      try {
        return await tracker.connect(bleDeviceId);
      } finally {
        setActiveOperation(undefined);
      }
    },
    [tracker],
  );

  const claimDevice = useCallback(
    async ({ bleDeviceId, name, playerId }: {
      bleDeviceId: string;
      name: string;
      playerId?: string;
    }) => {
      if (!userId) throw new Error("You must sign in before pairing a tracker.");
      const appInstanceId = await getOrCreateAppInstanceId();
      setActiveOperation({ kind: "claim", deviceIds: [], message: "Saving tracker" });
      try {
        const result = await api.claimDevice({
          app_instance_id: appInstanceId,
          ble_device_id: bleDeviceId,
          display_name: name.trim(),
          ble_device_name: "SportTracker",
          assign_to_athlete_id: role === "coach" ? playerId : undefined,
        });
        await saveBleBinding(userId, {
          deviceId: result.device.id,
          bleDeviceId,
        });
        await refresh();
        return result.device.id;
      } finally {
        setActiveOperation(undefined);
      }
    },
    [refresh, role, userId],
  );

  const runDeviceOperation = useCallback(
    async (
      kind: DeviceOperation["kind"],
      deviceId: string,
      message: string,
      operation: () => Promise<void>,
    ) => {
      setError(null);
      setActiveOperation({ kind, deviceIds: [deviceId], message });
      try {
        await operation();
      } catch (reason) {
        setError(errorMessage(reason));
        throw reason;
      } finally {
        setActiveOperation(undefined);
      }
    },
    [],
  );

  const connectDevice = useCallback(
    async (deviceId: string) => {
      const binding = bindings.find((item) => item.deviceId === deviceId);
      if (!binding) throw new Error("Pair this tracker on this phone before connecting.");
      await runDeviceOperation("connect", deviceId, "Connecting tracker", async () => {
        await tracker.connect(binding.bleDeviceId);
      });
    },
    [bindings, runDeviceOperation, tracker],
  );

  const disconnectDevice = useCallback(
    async (deviceId: string) => {
      await runDeviceOperation("disconnect", deviceId, "Disconnecting tracker", () =>
        tracker.disconnect(),
      );
    },
    [runDeviceOperation, tracker],
  );

  const renameDevice = useCallback(
    async (deviceId: string, name: string) => {
      await runDeviceOperation("rename", deviceId, "Saving name", async () => {
        await api.renameDevice(deviceId, name.trim());
        await refresh();
      });
    },
    [refresh, runDeviceOperation],
  );

  const assignDevice = useCallback(
    async (deviceId: string, playerId?: string) => {
      if (role !== "coach") throw new Error("Only Coaches can assign trackers.");
      await runDeviceOperation("assign", deviceId, "Saving assignment", async () => {
        if (playerId) await api.assignDevice(deviceId, playerId);
        else await api.unassignDevice(deviceId);
        await refresh();
      });
    },
    [refresh, role, runDeviceOperation],
  );

  const unlinkDevice = useCallback(
    async (deviceId: string) => {
      if (!userId) throw new Error("You must sign in first.");
      await runDeviceOperation("unpair", deviceId, "Unpairing tracker", async () => {
        await api.unpairDevice(deviceId);
        const binding = bindings.find((item) => item.deviceId === deviceId);
        if (binding && tracker.connectedDevice?.id === binding.bleDeviceId) {
          await tracker.disconnect();
        }
        await removeBleBinding(userId, deviceId);
        await refresh();
      });
    },
    [bindings, refresh, runDeviceOperation, tracker, userId],
  );

  const clearDeviceSession = useCallback(async () => {
    tracker.stopScan();
    await tracker.disconnect().catch(() => undefined);
    setApiDevices([]);
    setPlayers([]);
    setError(null);
  }, [tracker]);

  const value = useMemo<DeviceContextValue>(
    () => ({
      role,
      loading,
      error: error ?? tracker.error,
      devices,
      discoveredDevices,
      players,
      activeOperation,
      getDevice,
      refresh,
      scan,
      stopScan,
      verifyDiscoveredDevice,
      claimDevice,
      connectDevice,
      disconnectDevice,
      renameDevice,
      assignDevice,
      unlinkDevice,
      clearDeviceSession,
    }),
    [
      role,
      loading,
      error,
      tracker.error,
      devices,
      discoveredDevices,
      players,
      activeOperation,
      getDevice,
      refresh,
      scan,
      stopScan,
      verifyDiscoveredDevice,
      claimDevice,
      connectDevice,
      disconnectDevice,
      renameDevice,
      assignDevice,
      unlinkDevice,
      clearDeviceSession,
    ],
  );

  return <DeviceContext.Provider value={value}>{children}</DeviceContext.Provider>;
}

export function useDevices(): DeviceContextValue {
  const context = useContext(DeviceContext);
  if (!context) throw new Error("useDevices must be used within DeviceProvider");
  return context;
}