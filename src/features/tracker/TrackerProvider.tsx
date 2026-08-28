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
import { LiveStepDetector } from "./step-detector";
import { loadCachedSession, saveCachedSession } from "./session-cache";
import type {
  LiveGnssSample,
  LiveImuSample,
  LiveSample,
  ParsedFirmwareSession,
  StoredSessionInfo,
  TrackerStatus,
} from "./protocol";
import type { DfuImageSlot, DiscoveredTracker } from "./tracker-service.types";

type TrackerContextValue = {
  scanning: boolean;
  connectedDevice: DiscoveredTracker | null;
  discoveredDevices: DiscoveredTracker[];
  status: TrackerStatus | null;
  liveSample: LiveSample | null;
  /** Last IMU sample, held independently so a fast IMU stream doesn't drown out GNSS. */
  lastImuSample: LiveImuSample | null;
  /** Last GNSS fix, held independently of the IMU stream (see lastImuSample). */
  lastGnssSample: LiveGnssSample | null;
  /** Live step count from LiveStepDetector, run client-side against lastImuSample.
   * Resets to 0 whenever startSession() is called — an estimate for real-time
   * feedback, not the authoritative count (see StoredSessionInfo.totalSteps). */
  liveSteps: number;
  firmwareSessions: StoredSessionInfo[];
  downloads: Record<number, ParsedFirmwareSession>;
  /** MCUmgr image slots from the tracker's own boot state - not cached
   * client state - refreshed by calling listFirmwareImages(). */
  dfuImages: DfuImageSlot[];
  /** Set only while an upload is in flight; null the rest of the time. */
  dfuProgress: { sent: number; total: number } | null;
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
  listFirmwareImages: () => Promise<DfuImageSlot[]>;
  uploadFirmwareImage: (imageIndex: number, data: Uint8Array) => Promise<Uint8Array>;
  setFirmwareImageState: (hash: Uint8Array | null, confirm: boolean) => Promise<void>;
  resetDevice: () => Promise<void>;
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
  const [lastImuSample, setLastImuSample] = useState<LiveImuSample | null>(null);
  const [lastGnssSample, setLastGnssSample] = useState<LiveGnssSample | null>(null);
  const [liveSteps, setLiveSteps] = useState(0);
  const [firmwareSessions, setFirmwareSessions] = useState<StoredSessionInfo[]>([]);
  const [downloads, setDownloads] = useState<Record<number, ParsedFirmwareSession>>({});
  const [dfuImages, setDfuImages] = useState<DfuImageSlot[]>([]);
  const [dfuProgress, setDfuProgress] = useState<{ sent: number; total: number } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Not a ref: the detector's mutable state (baseline, armed, refractory
  // window) must survive across renders the same way `service` below does,
  // but it's read from inside callbacks constructed during render, which
  // the refs lint rule disallows for useRef.
  const stepDetector = useMemo(() => new LiveStepDetector(), []);

  const service = useMemo(
    () =>
      createTrackerService({
        onConnectionChange: (connected, device) => {
          setConnectedDevice(connected && device ? device : null);
          if (!connected) {
            setStatus(null);
            setLiveSample(null);
            setLastImuSample(null);
            setLastGnssSample(null);
            stepDetector.reset();
            setLiveSteps(0);
            setDfuImages([]);
            setDfuProgress(null);
          }
        },
        onStatus: setStatus,
        onLiveSample: (sample) => {
          setLiveSample(sample);
          if (sample.kind === "imu") {
            setLastImuSample(sample);
            const { x, y, z } = sample.accelerationMg;
            stepDetector.feed(x, y, z);
            setLiveSteps(stepDetector.total);
          } else {
            setLastGnssSample(sample);
          }
        },
        onError: (nextError) => {
          setScanning(false);
          setError(nextError.message);
        },
      }),
    [stepDetector],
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
    () =>
      run("Starting recording", () => {
        stepDetector.reset();
        setLiveSteps(0);
        return service.startSession();
      }),
    [run, service, stepDetector],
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
    async (sessionId: number) => {
      if (downloads[sessionId]) return downloads[sessionId];
      const deviceId = connectedDevice?.id;
      if (deviceId) {
        const cached = await loadCachedSession(deviceId, sessionId);
        if (cached) {
          setDownloads((current) => ({ ...current, [sessionId]: cached }));
          return cached;
        }
      }
      return run(`Downloading session ${sessionId}`, async () => {
        const session = await service.downloadSession(sessionId);
        setDownloads((current) => ({ ...current, [sessionId]: session }));
        if (deviceId) await saveCachedSession(deviceId, sessionId, session);
        return session;
      });
    },
    [run, service, connectedDevice, downloads],
  );

  const listFirmwareImages = useCallback(
    () =>
      run("Reading firmware images", async () => {
        const images = await service.listFirmwareImages();
        setDfuImages(images);
        return images;
      }),
    [run, service],
  );
  const uploadFirmwareImage = useCallback(
    (imageIndex: number, data: Uint8Array) =>
      run("Uploading firmware", async () => {
        setDfuProgress({ sent: 0, total: data.byteLength });
        try {
          return await service.uploadFirmwareImage(imageIndex, data, (sent, total) =>
            setDfuProgress({ sent, total }),
          );
        } finally {
          setDfuProgress(null);
        }
      }),
    [run, service],
  );
  const setFirmwareImageState = useCallback(
    (hash: Uint8Array | null, confirm: boolean) =>
      run(confirm ? "Confirming firmware" : "Marking firmware for test", () =>
        service.setFirmwareImageState(hash, confirm),
      ),
    [run, service],
  );
  const resetDevice = useCallback(
    () => run("Rebooting tracker", () => service.resetDevice()),
    [run, service],
  );

  const value = useMemo<TrackerContextValue>(
    () => ({
      scanning,
      connectedDevice,
      discoveredDevices,
      status,
      liveSample,
      lastImuSample,
      lastGnssSample,
      liveSteps,
      firmwareSessions,
      downloads,
      dfuImages,
      dfuProgress,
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
      listFirmwareImages,
      uploadFirmwareImage,
      setFirmwareImageState,
      resetDevice,
      clearError: () => setError(null),
    }),
    [
      scanning,
      connectedDevice,
      discoveredDevices,
      status,
      liveSample,
      lastImuSample,
      lastGnssSample,
      liveSteps,
      firmwareSessions,
      downloads,
      dfuImages,
      dfuProgress,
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
      listFirmwareImages,
      uploadFirmwareImage,
      setFirmwareImageState,
      resetDevice,
    ],
  );

  return <TrackerContext.Provider value={value}>{children}</TrackerContext.Provider>;
}

export function useTracker() {
  const value = useContext(TrackerContext);
  if (!value) throw new Error("useTracker must be used inside TrackerProvider.");
  return value;
}
