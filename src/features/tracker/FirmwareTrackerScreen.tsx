import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bluetooth,
  CircleAlert,
  CloudUpload,
  Download,
  LocateFixed,
  Play,
  RadioTower,
  RefreshCw,
  Square,
} from "lucide-react-native";

import { Alert, AlertIcon, AlertText } from "@/components/ui/alert";
import { Box } from "@/components/ui/box";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Pressable } from "@/components/ui/pressable";
import { Spinner } from "@/components/ui/spinner";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import {
  DashboardScreen,
  ScreenHeader,
  SectionHeader,
} from "@/components/dashboard";
import { api, type ApiSession } from "@/lib/api";

import { uploadFirmwareSession } from "./sync";
import { useTracker } from "./TrackerProvider";

function formatElapsed(startedAt: number | null, now: number) {
  if (startedAt === null) return "In progress";
  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours.toString().padStart(2, "0")}:${minutes
    .toString()
    .padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
}

function connectionQuality(rssi: number | null) {
  if (rssi === null) return "Unavailable";
  if (rssi >= -60) return "Strong";
  if (rssi >= -75) return "Fair";
  return "Weak";
}

export function FirmwareTrackerScreen({ onBack }: { onBack: () => void }) {
  const tracker = useTracker();
  const [apiSessions, setApiSessions] = useState<ApiSession[]>([]);
  const [selectedApiSessionId, setSelectedApiSessionId] = useState<string | null>(
    null,
  );
  const [apiBusy, setApiBusy] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [recordingStartedAt, setRecordingStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const loadApiSessions = useCallback(async () => {
    setApiError(null);
    try {
      const result = await api.listSessions({ limit: 100 });
      setApiSessions(
        result.sessions.filter((session) =>
          ["ready", "recording", "ended"].includes(session.status),
        ),
      );
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "Could not load API sessions.");
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void loadApiSessions(), 0);
    return () => clearTimeout(timer);
  }, [loadApiSessions]);

  useEffect(() => {
    if (!tracker.status?.isRecording || recordingStartedAt === null) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [recordingStartedAt, tracker.status?.isRecording]);

  useEffect(() => {
    if (tracker.connectedDevice && tracker.status?.isRecording) return;
    const timer = setTimeout(() => setRecordingStartedAt(null), 0);
    return () => clearTimeout(timer);
  }, [tracker.connectedDevice, tracker.status?.isRecording]);

  const selectedApiSession = useMemo(
    () => apiSessions.find((session) => session.id === selectedApiSessionId),
    [apiSessions, selectedApiSessionId],
  );

  const performApi = async (label: string, operation: () => Promise<void>) => {
    setApiBusy(label);
    setApiError(null);
    setNotice(null);
    try {
      await operation();
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "The API operation failed.");
    } finally {
      setApiBusy(null);
    }
  };

  const startRecording = () =>
    performApi("Starting", async () => {
      if (!selectedApiSession || selectedApiSession.status !== "ready") {
        throw new Error("Select a ready API session before recording.");
      }
      const status = await tracker.startSession();
      if (status.firmwareSessionId === null) {
        throw new Error("Firmware started without returning a session id.");
      }
      setRecordingStartedAt(Date.now());
      try {
        await api.startSession(selectedApiSession.id, {
          firmware_session_id: String(status.firmwareSessionId),
        });
        setNotice(`Recording firmware session ${status.firmwareSessionId}.`);
        await loadApiSessions();
      } catch (error) {
        throw new Error(
          `The tracker is recording session ${status.firmwareSessionId}, but the API could not be started: ${
            error instanceof Error ? error.message : "unknown API error"
          }`,
        );
      }
    });

  const stopRecording = () =>
    performApi("Stopping", async () => {
      const firmwareSessionId = tracker.status?.firmwareSessionId;
      await tracker.stopSession();
      setRecordingStartedAt(null);
      const mapped = apiSessions.find(
        (session) =>
          session.status === "recording" &&
          session.firmware_session_id === String(firmwareSessionId),
      );
      if (mapped) {
        try {
          await api.stopSession(mapped.id, { actual_end_at: new Date().toISOString() });
        } catch (error) {
          throw new Error(
            `The tracker stopped, but the API session could not be stopped: ${
              error instanceof Error ? error.message : "unknown API error"
            }`,
          );
        }
      }
      setNotice("Tracker recording stopped.");
      await loadApiSessions();
      await tracker.listSessions();
    });

  const upload = (firmwareSessionId: number, backendSessionId: string) =>
    performApi(`Uploading ${firmwareSessionId}`, async () => {
      const downloaded = tracker.downloads[firmwareSessionId];
      if (!downloaded) throw new Error("Download the firmware session first.");
      const count = await uploadFirmwareSession(
        backendSessionId,
        firmwareSessionId,
        downloaded,
      );
      setNotice(`Uploaded ${count.toLocaleString()} telemetry points.`);
      await loadApiSessions();
    });

  const blocked = tracker.busy !== null || apiBusy !== null;
  const stateLabel = tracker.busy === "Stopping recording" || apiBusy === "Stopping"
    ? "Stopping"
    : tracker.status?.isRecording
      ? "Recording live"
      : tracker.busy === "Connecting"
        ? "Connecting"
        : tracker.busy === "Assisting GPS"
          ? "Requesting phone location"
          : apiBusy?.startsWith("Uploading")
            ? "Uploading"
            : tracker.error || apiError
              ? "Needs attention"
              : tracker.connectedDevice
                ? "Ready"
                : "Offline";

  return (
    <DashboardScreen
      header={
        <ScreenHeader
          title="Current firmware"
          subtitle="Connect directly to an SSP-S1 tracker over Bluetooth."
          onBack={onBack}
        />
      }
    >
      <VStack space="xl" className="pt-2">
        <Alert>
          <AlertIcon as={Bluetooth} />
          <AlertText>
            Requires an iOS or Android development build. Expo Go and web cannot
            access this Bluetooth service.
          </AlertText>
        </Alert>

        {tracker.error || apiError ? (
          <Alert variant="destructive" accessibilityRole="alert">
            <AlertIcon as={CircleAlert} />
            <VStack space="sm" className="flex-1">
              <AlertText>{tracker.error ?? apiError}</AlertText>
              <Button
                variant="outline"
                className="min-h-12"
                onPress={() => {
                  tracker.clearError();
                  if (apiError) void loadApiSessions();
                  else setApiError(null);
                }}
              >
                <ButtonText>{apiError ? "Try again" : "Dismiss"}</ButtonText>
              </Button>
            </VStack>
          </Alert>
        ) : null}

        {notice ? (
          <Alert accessibilityLiveRegion="polite">
            <AlertText>{notice}</AlertText>
          </Alert>
        ) : null}

        {tracker.busy || apiBusy ? (
          <HStack className="items-center rounded-xl border border-border bg-card p-4" space="sm">
            <Spinner size="small" />
            <Text className="flex-1 text-foreground">{tracker.busy ?? apiBusy}</Text>
          </HStack>
        ) : null}

        <VStack space="sm">
          <SectionHeader title="Session control" />
          <VStack
            space="md"
            className="rounded-xl border border-border bg-card p-4"
            accessibilityLiveRegion="polite"
          >
            <HStack space="sm" className="items-center">
              {tracker.status?.isRecording ? (
                <>
                  <Box
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: "#FF0000" }}
                    accessible={false}
                  />
                  <Icon as={Square} size="sm" className="text-destructive" />
                </>
              ) : null}
              <Text bold className="flex-1 text-foreground">{stateLabel}</Text>
            </HStack>
            <HStack className="items-start justify-between" space="md">
              <VStack space="xs" className="min-w-0 flex-1">
                <Text size="xs" className="text-muted-foreground">Elapsed</Text>
                <Text bold className="text-foreground">
                  {tracker.status?.isRecording
                    ? formatElapsed(recordingStartedAt, now)
                    : "00:00:00"}
                </Text>
              </VStack>
              <VStack space="xs" className="min-w-0 flex-1">
                <Text size="xs" className="text-muted-foreground">Connection quality</Text>
                <Text bold className="text-foreground">
                  {tracker.connectedDevice
                    ? connectionQuality(tracker.connectedDevice.rssi)
                    : "Not connected"}
                </Text>
              </VStack>
            </HStack>

            {tracker.connectedDevice ? (
              <>
                {!tracker.status?.isRecording ? (
                  <>
                    <Text size="sm" className="text-muted-foreground">
                      Choose the ready API session to link with the next firmware session.
                    </Text>
                    {apiSessions.filter((session) => session.status === "ready").map((session) => (
                      <Pressable
                        key={session.id}
                        accessibilityRole="radio"
                        accessibilityState={{
                          selected: selectedApiSessionId === session.id,
                          disabled: blocked,
                        }}
                        disabled={blocked}
                        className={`min-h-12 rounded-xl border p-4 ${
                          selectedApiSessionId === session.id
                            ? "border-primary bg-primary/10"
                            : "border-border bg-background"
                        }`}
                        onPress={() => {
                          if (!blocked) setSelectedApiSessionId(session.id);
                        }}
                      >
                        <Text bold className="text-foreground">{session.title}</Text>
                        <Text size="xs" className="text-muted-foreground">Ready</Text>
                      </Pressable>
                    ))}
                  </>
                ) : null}
                {tracker.status?.isRecording ? (
                  <Button
                    variant="destructive"
                    className="min-h-12"
                    isDisabled={blocked}
                    onPress={() => void stopRecording()}
                  >
                    <ButtonIcon as={Square} />
                    <ButtonText>Stop recording</ButtonText>
                  </Button>
                ) : (
                  <Button
                    className="min-h-12"
                    isDisabled={
                      blocked ||
                      !selectedApiSession ||
                      selectedApiSession.status !== "ready"
                    }
                    onPress={() => void startRecording()}
                  >
                    <ButtonIcon as={Play} />
                    <ButtonText>Start mapped recording</ButtonText>
                  </Button>
                )}
              </>
            ) : null}
          </VStack>
        </VStack>

        <VStack space="sm">
          <SectionHeader title="Tracker connection" />
          {tracker.connectedDevice ? (
            <VStack space="md" className="rounded-xl border border-border bg-card p-4">
              <Text bold className="text-foreground">{tracker.connectedDevice.name}</Text>
              <Text size="sm" className="text-muted-foreground">
                Battery {tracker.status?.batteryPercent ?? "—"}% · GNSS state{" "}
                {tracker.status?.gnssState ?? "—"} ·{" "}
                {tracker.status?.isRecording ? "Recording" : "Idle"}
              </Text>
              <Button
                variant="outline"
                className="min-h-12"
                isDisabled={blocked}
                onPress={() => void tracker.disconnect()}
              >
                <ButtonText>Disconnect</ButtonText>
              </Button>
            </VStack>
          ) : (
            <VStack space="md">
              <Button
                className="min-h-12"
                isDisabled={blocked}
                onPress={() =>
                  tracker.scanning ? tracker.stopScan() : void tracker.scan()
                }
              >
                <ButtonIcon as={tracker.scanning ? Square : RadioTower} />
                <ButtonText>{tracker.scanning ? "Stop scan" : "Scan for tracker"}</ButtonText>
              </Button>
              {tracker.discoveredDevices.map((device) => (
                <Pressable
                  key={device.id}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: blocked }}
                  disabled={blocked}
                  className="min-h-12 rounded-xl border border-border bg-card p-4"
                  onPress={() => {
                    if (!blocked) void tracker.connect(device.id);
                  }}
                >
                  <HStack className="items-center justify-between">
                    <Text bold className="text-foreground">{device.name}</Text>
                    <Text size="sm" className="text-muted-foreground">
                      {device.rssi === null ? "Signal —" : `${device.rssi} dBm`}
                    </Text>
                  </HStack>
                </Pressable>
              ))}
            </VStack>
          )}
        </VStack>

        {tracker.connectedDevice ? (
          <>
            <VStack space="sm">
              <SectionHeader title="Live data" />
              <VStack className="rounded-xl border border-border bg-card p-4">
                {tracker.liveSample?.kind === "gnss" ? (
                  <Text className="text-foreground">
                    {tracker.liveSample.valid ? "GPS fix" : "No GPS fix"} ·{" "}
                    {tracker.liveSample.satellites} satellites ·{" "}
                    {tracker.liveSample.speedMps.toFixed(2)} m/s
                  </Text>
                ) : tracker.liveSample?.kind === "imu" ? (
                  <Text className="text-foreground">
                    Acceleration{" "}
                    {Math.hypot(
                      tracker.liveSample.accelerationMg.x,
                      tracker.liveSample.accelerationMg.y,
                      tracker.liveSample.accelerationMg.z,
                    ).toFixed(0)}{" "}
                    mg
                  </Text>
                ) : (
                  <Text className="text-muted-foreground">Waiting for live packets…</Text>
                )}
              </VStack>
              <Button
                variant="outline"
                className="min-h-12"
                isDisabled={blocked || tracker.status?.isRecording}
                onPress={() =>
                  void performApi("Assisting GPS", async () => {
                    await tracker.assistGps();
                    setNotice("Phone location and time accepted by the tracker.");
                  })
                }
              >
                <ButtonIcon as={LocateFixed} />
                <ButtonText>Assist GPS using phone</ButtonText>
              </Button>
            </VStack>

            <VStack space="sm">
              <SectionHeader title="Stored firmware sessions" />
              <Button
                variant="outline"
                className="min-h-12"
                isDisabled={blocked || tracker.status?.isRecording}
                onPress={() => void tracker.listSessions()}
              >
                <ButtonIcon as={RefreshCw} />
                <ButtonText>Refresh session list</ButtonText>
              </Button>
              {tracker.firmwareSessions.map((session) => {
                const downloaded = tracker.downloads[session.firmwareSessionId];
                const mapped = apiSessions.find(
                  (candidate) =>
                    candidate.firmware_session_id ===
                    String(session.firmwareSessionId),
                );
                return (
                  <VStack
                    key={session.firmwareSessionId}
                    space="sm"
                    className="rounded-xl border border-border bg-card p-4"
                  >
                    <Text bold className="text-foreground">
                      Firmware session {session.firmwareSessionId}
                    </Text>
                    <Text size="sm" className="text-muted-foreground">
                      {session.recordCount.toLocaleString()} records ·{" "}
                      {session.unixEpochSeconds
                        ? new Date(session.unixEpochSeconds * 1000).toLocaleString()
                        : "No GPS/UTC anchor"}
                    </Text>
                    <Button
                      variant="outline"
                      className="min-h-12"
                      isDisabled={blocked || tracker.status?.isRecording}
                      onPress={() =>
                        void tracker.downloadSession(session.firmwareSessionId)
                      }
                    >
                      <ButtonIcon as={Download} />
                      <ButtonText>{downloaded ? "Download again" : "Download"}</ButtonText>
                    </Button>
                    {downloaded ? (
                      <Button
                        className="min-h-12"
                        isDisabled={
                          blocked ||
                          !mapped ||
                          downloaded.unixEpochSeconds === 0
                        }
                        onPress={() =>
                          mapped
                            ? void upload(session.firmwareSessionId, mapped.id)
                            : undefined
                        }
                      >
                        <ButtonIcon as={CloudUpload} />
                        <ButtonText>
                          {!mapped
                            ? "No matching API session"
                            : downloaded.unixEpochSeconds === 0
                              ? "GPS/UTC time required"
                              : "Upload telemetry"}
                        </ButtonText>
                      </Button>
                    ) : null}
                  </VStack>
                );
              })}
            </VStack>
          </>
        ) : null}
      </VStack>
    </DashboardScreen>
  );
}
