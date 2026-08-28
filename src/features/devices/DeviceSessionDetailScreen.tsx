import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  Camera,
  GeoJSONSource,
  Layer,
  Map as MapLibreMap,
  Marker,
} from "@maplibre/maplibre-react-native";
import {
  Calendar,
  CloudUpload,
  Download,
  Footprints,
  MapPin,
} from "lucide-react-native";

import { Alert, AlertText } from "@/components/ui/alert";
import { Box } from "@/components/ui/box";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { HStack } from "@/components/ui/hstack";
import { Spinner } from "@/components/ui/spinner";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import {
  DashboardScreen,
  EmptyState,
  InfoRow,
  MetricStrip,
  ScreenHeader,
  SettingsGroup,
} from "../../components/dashboard";
import { useTracker } from "../tracker";
import { pushFirmwareSessionToApi } from "../tracker/sync";
import type {
  ParsedFirmwareSession,
  StoredGnssRecord,
  StoredImuRecord,
} from "../tracker/protocol";

const SESSION_DATE_FORMAT = new Intl.DateTimeFormat("en-ZA", {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatDuration(ms: number) {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

/** Aggregate, truthful stats derived only from the downloaded session's own
 * raw IMU/GNSS records - no fabricated metrics (heart rate, training load,
 * etc.) the firmware doesn't actually report. */
function computeSessionStats(session: ParsedFirmwareSession) {
  const records = session.records;
  const imuRecords = records.filter(
    (record): record is StoredImuRecord => record.kind === "imu",
  );
  const gnssRecords = records.filter(
    (record): record is StoredGnssRecord => record.kind === "gnss",
  );
  const validGnssRecords = gnssRecords.filter((record) => record.valid);

  const uptimes = records.map((record) =>
    record.kind === "imu" ? record.uptimeMs : record.approximateUptimeMs,
  );
  const durationMs =
    uptimes.length > 0 ? Math.max(...uptimes) - Math.min(...uptimes) : 0;

  const peakAccelMg = imuRecords.reduce((max, record) => {
    const { x, y, z } = record.accelerationMg;
    return Math.max(max, Math.hypot(x, y, z));
  }, 0);

  const maxSpeedMps = validGnssRecords.reduce(
    (max, record) => Math.max(max, record.speedMps),
    0,
  );
  const maxSatellites = gnssRecords.reduce(
    (max, record) => Math.max(max, record.satellites),
    0,
  );

  return {
    durationMs,
    imuRecordCount: imuRecords.length,
    gnssFixCount: validGnssRecords.length,
    peakAccelMg: Math.round(peakAccelMg),
    maxSpeedKmh: (maxSpeedMps * 3.6).toFixed(1),
    maxSatellites,
    /** [longitude, latitude] tuples, MapLibre's coordinate order. */
    track: validGnssRecords.map(
      (record): [number, number] => [record.longitude, record.latitude],
    ),
  };
}

function trackBounds(
  track: [number, number][],
): [west: number, south: number, east: number, north: number] {
  const lons = track.map(([lon]) => lon);
  const lats = track.map(([, lat]) => lat);
  return [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
}

export type DeviceSessionDetailScreenProps = {
  sessionId: number;
  onBack: () => void;
};

export function DeviceSessionDetailScreen({
  sessionId,
  onBack,
}: DeviceSessionDetailScreenProps) {
  const tracker = useTracker();
  const [downloadError, setDownloadError] = useState<string>();
  const [uploadState, setUploadState] = useState<
    "idle" | "uploading" | "uploaded" | "error"
  >("idle");
  const [uploadError, setUploadError] = useState<string>();

  useEffect(() => {
    if (tracker.downloads[sessionId]) return;
    setDownloadError(undefined);
    tracker.downloadSession(sessionId).catch((reason) => {
      const message =
        reason instanceof Error && reason.message
          ? reason.message
          : "Could not download this session.";
      setDownloadError(message);
    });
    // Only re-trigger when the target session changes - re-running on every
    // tracker identity change would re-request an already-downloaded session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  const summary = tracker.firmwareSessions.find(
    (session) => session.firmwareSessionId === sessionId,
  );
  const detail = tracker.downloads[sessionId];
  const stats = useMemo(
    () => (detail ? computeSessionStats(detail) : undefined),
    [detail],
  );
  const downloading = tracker.busy === `Downloading session ${sessionId}`;

  const uploadSession = async () => {
    if (!detail) return;
    const deviceId = tracker.connectedDevice?.id;
    if (!deviceId) {
      setUploadState("error");
      setUploadError("Reconnect to the tracker before uploading.");
      return;
    }
    setUploadState("uploading");
    setUploadError(undefined);
    try {
      await pushFirmwareSessionToApi(deviceId, sessionId, detail);
      setUploadState("uploaded");
    } catch (reason) {
      setUploadState("error");
      setUploadError(
        reason instanceof Error && reason.message
          ? reason.message
          : "Could not upload this session.",
      );
    }
  };

  const track = stats?.track ?? [];
  const bounds = track.length > 1 ? trackBounds(track) : undefined;
  const routeGeoJson = useMemo<GeoJSON.Feature<GeoJSON.LineString> | undefined>(
    () =>
      track.length > 1
        ? {
            type: "Feature",
            properties: {},
            geometry: { type: "LineString", coordinates: track },
          }
        : undefined,
    [track],
  );

  return (
    <DashboardScreen
      header={
        <ScreenHeader title={`Session ${sessionId}`} onBack={onBack} />
      }
    >
      <VStack space="xl" className="pt-2">
        {downloadError ? (
          <Alert variant="destructive" accessibilityRole="alert">
            <AlertText>{downloadError}</AlertText>
          </Alert>
        ) : null}

        {summary ? (
          <SettingsGroup title="Overview">
            <InfoRow
              icon={Calendar}
              label="Recorded"
              value={
                summary.unixEpochSeconds
                  ? SESSION_DATE_FORMAT.format(
                      new Date(summary.unixEpochSeconds * 1000),
                    )
                  : "No GPS/UTC anchor"
              }
            />
            <InfoRow
              icon={Footprints}
              label="Steps"
              value={summary.totalSteps.toLocaleString()}
            />
            <InfoRow
              icon={Download}
              label="Records"
              value={summary.recordCount.toLocaleString()}
            />
          </SettingsGroup>
        ) : null}

        {detail ? (
          <VStack space="sm">
            {uploadError ? (
              <Alert variant="destructive" accessibilityRole="alert">
                <AlertText>{uploadError}</AlertText>
              </Alert>
            ) : null}
            <Button
              variant={uploadState === "uploaded" ? "outline" : "default"}
              className="min-h-12 w-full"
              isDisabled={uploadState === "uploading" || uploadState === "uploaded"}
              onPress={() => void uploadSession()}
            >
              {uploadState === "uploading" ? (
                <ButtonSpinner />
              ) : (
                <ButtonIcon as={CloudUpload} />
              )}
              <ButtonText>
                {uploadState === "uploaded"
                  ? "Uploaded to SSP"
                  : uploadState === "uploading"
                    ? "Uploading…"
                    : "Upload to SSP"}
              </ButtonText>
            </Button>
          </VStack>
        ) : null}

        <VStack space="sm">
          <Text size="sm" bold className="text-foreground">
            Route
          </Text>
          {downloading ? (
            <HStack
              space="sm"
              className="min-h-40 items-center justify-center rounded-xl border border-border bg-card p-6"
            >
              <Spinner size="small" accessibilityLabel="Downloading session" />
              <Text className="text-muted-foreground">
                Downloading full session…
              </Text>
            </HStack>
          ) : track.length > 1 && bounds && routeGeoJson ? (
            <Box className="h-72 w-full overflow-hidden rounded-xl border border-border">
              <MapLibreMap
                style={styles.map}
                mapStyle="https://tiles.openfreemap.org/styles/liberty"
              >
                <Camera
                  initialViewState={{ bounds, padding: { top: 32, bottom: 32, left: 32, right: 32 } }}
                />
                <GeoJSONSource id="session-route" data={routeGeoJson}>
                  <Layer
                    id="session-route-line"
                    type="line"
                    paint={{ "line-color": "#22C55E", "line-width": 4 }}
                  />
                </GeoJSONSource>
                <Marker lngLat={track[0]}>
                  <View style={styles.startDot} />
                </Marker>
                <Marker lngLat={track[track.length - 1]}>
                  <View style={styles.endDot} />
                </Marker>
              </MapLibreMap>
            </Box>
          ) : detail && !downloadError ? (
            <EmptyState
              icon={MapPin}
              title="No GPS track"
              subtitle="This session doesn't have enough valid GNSS fixes to plot a route."
            />
          ) : !downloadError ? (
            <EmptyState
              icon={Download}
              title="Not downloaded"
              subtitle="Reopen this session to retry the download."
            />
          ) : null}
        </VStack>

        <VStack space="sm">
          <Text size="sm" bold className="text-foreground">
            Motion &amp; GNSS
          </Text>
          {stats ? (
            <MetricStrip
              items={[
                {
                  id: "duration",
                  label: "Duration",
                  value: formatDuration(stats.durationMs),
                },
                {
                  id: "peak-accel",
                  label: "Peak acceleration",
                  value: `${stats.peakAccelMg}`,
                  unit: "mg",
                },
                {
                  id: "imu-samples",
                  label: "IMU samples",
                  value: stats.imuRecordCount.toLocaleString(),
                },
                {
                  id: "gnss-fixes",
                  label: "GNSS fixes",
                  value: stats.gnssFixCount.toLocaleString(),
                },
                {
                  id: "max-speed",
                  label: "Max speed",
                  value: stats.maxSpeedKmh,
                  unit: "km/h",
                },
                {
                  id: "satellites",
                  label: "Max satellites",
                  value: `${stats.maxSatellites}`,
                },
              ]}
            />
          ) : null}
        </VStack>
      </VStack>
    </DashboardScreen>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
  startDot: {
    height: 14,
    width: 14,
    borderRadius: 7,
    backgroundColor: "#22C55E",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  endDot: {
    height: 14,
    width: 14,
    borderRadius: 7,
    backgroundColor: "#EF4444",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
});
