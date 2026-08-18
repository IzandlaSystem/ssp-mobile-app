import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import * as Location from "expo-location";

import {
  createTrackerService,
} from "./tracker-service";
import type {
  LiveSample,
  ParsedFirmwareSession,
  StoredSessionInfo,
  TrackerStatus,
} from "./protocol";
import type { DiscoveredTracker } from "./tracker-service.types";

type TrackerContextValue = {
  scanning: boolean;
  connectedDevice: DiscoveredTracker | null;
  discoveredDevices: DiscoveredTracker[];
  status: TrackerStatus | null;
  liveSample: LiveSample | null;
  firmwareSessions: StoredSessionInfo[];
  downloads: Record<number, ParsedFirmwareSession>;
  busy: string | null;
  error: string | null;
  scan: () => Promise<void>;
  stopScan: () => void;
  connect: (deviceId: string) => Promise<TrackerStatus>;
  disconnect: () => Promise<void>;
  startSession: () => Promise<TrackerStatus>;
  stopSession: () => Promise<TrackerStatus>;
  assistGps: () => Promise<void>;
  listSessions: () => Promise<StoredSessionInfo[]>;
  downloadSession: (sessionId: number) => Promise<ParsedFirmwareSession>;
  clearError: () => void;
};

const TrackerContext = createContext<TrackerContextValue | null>(null);

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "The tracker operation failed.";
}

export function TrackerProvider({ children }: { children: React.ReactNode }) {
  const [scanning, setScanning] = useState(false);
  const [connectedDevice, setConnectedDevice] =
    useState<DiscoveredTracker | null>(null);
  const [discoveredDevices, setDiscoveredDevices] = useState<DiscoveredTracker[]>([]);
  const [status, setStatus] = useState<TrackerStatus | null>(null);
  const [liveSample, setLiveSample] = useState<LiveSample | null>(null);
  const [firmwareSessions, setFirmwareSessions] = useState<StoredSessionInfo[]>([]);
  const [downloads, setDownloads] = useState<Record<number, ParsedFirmwareSession>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const service = useMemo(
    () =>
      createTrackerService({
        onConnectionChange: (connected, device) => {
          setConnectedDevice(connected && device ? device : null);
          if (!connected) {
            setStatus(null);
            setLiveSample(null);
          }
        },
        onStatus: setStatus,
        onLiveSample: setLiveSample,
        onError: (nextError) => {
          setScanning(false);
          setError(nextError.message);
        },
      }),
    [],
  );

  useEffect(() => () => service.destroy(), [service]);

  const run = useCallback(
    async <T,>(label: string, operation: () => Promise<T>) => {
      setBusy(label);
      setError(null);
      try {
        return await operation();
      } catch (operationError) {
        setError(errorMessage(operationError));
        throw operationError;
      } finally {
        setBusy(null);
      }
    },
    [],
  );

  const scan = useCallback(
    async () =>
      run("Scanning", async () => {
        setDiscoveredDevices([]);
        setScanning(true);
        try {
          await service.startScan((device) =>
            setDiscoveredDevices((current) => {
              const withoutDevice = current.filter((item) => item.id !== device.id);
              return [...withoutDevice, device].sort(
                (left, right) => (right.rssi ?? -999) - (left.rssi ?? -999),
              );
            }),
          );
        } catch (scanError) {
          setScanning(false);
          throw scanError;
        }
      }),
    [run, service],
  );

  const stopScan = useCallback(() => {
    service.stopScan();
    setScanning(false);
  }, [service]);

  const connect = useCallback(
    (deviceId: string) =>
      run("Connecting", async () => {
        stopScan();
        return service.connect(deviceId);
      }),
    [run, service, stopScan],
  );
  const disconnect = useCallback(
    () =>
      run("Disconnecting", async () => {
        await service.disconnect();
      }),
    [run, service],
  );
  const startSession = useCallback(
    () => run("Starting recording", () => service.startSession()),
    [run, service],
  );
  const stopSession = useCallback(
    () => run("Stopping recording", () => service.stopSession()),
    [run, service],
  );
  const assistGps = useCallback(
    () =>
      run("Assisting GPS", async () => {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!permission.granted) {
          throw new Error("Location permission is required to assist tracker GPS.");
        }
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        await service.sendReferenceLocation({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          altitudeMeters: location.coords.altitude ?? 0,
          horizontalAccuracyMeters: Math.max(location.coords.accuracy ?? 100, 1),
          unixEpochSeconds: Math.floor(location.timestamp / 1000),
          timeUncertaintyMs: 1000,
        });
      }),
    [run, service],
  );
  const listSessions = useCallback(
    () =>
      run("Loading sessions", async () => {
        const sessions = await service.listSessions();
        setFirmwareSessions(sessions);
        return sessions;
      }),
    [run, service],
  );
  const downloadSession = useCallback(
    (sessionId: number) =>
      run(`Downloading session ${sessionId}`, async () => {
        const session = await service.downloadSession(sessionId);
        setDownloads((current) => ({ ...current, [sessionId]: session }));
        return session;
      }),
    [run, service],
  );

  const value = useMemo<TrackerContextValue>(
    () => ({
      scanning,
      connectedDevice,
      discoveredDevices,
      status,
      liveSample,
      firmwareSessions,
      downloads,
      busy,
      error,
      scan,
      stopScan,
      connect,
      disconnect,
      startSession,
      stopSession,
      assistGps,
      listSessions,
      downloadSession,
      clearError: () => setError(null),
    }),
    [
      scanning,
      connectedDevice,
      discoveredDevices,
      status,
      liveSample,
      firmwareSessions,
      downloads,
      busy,
      error,
      scan,
      stopScan,
      connect,
      disconnect,
      startSession,
      stopSession,
      assistGps,
      listSessions,
      downloadSession,
    ],
  );

  return <TrackerContext.Provider value={value}>{children}</TrackerContext.Provider>;
}

export function useTracker() {
  const value = useContext(TrackerContext);
  if (!value) throw new Error("useTracker must be used inside TrackerProvider.");
  return value;
}
