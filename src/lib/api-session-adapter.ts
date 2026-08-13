import type {
  ApiSession,
  ApiSessionMetric,
  ApiTelemetryPoint,
} from "./api";
import type {
  GpsHeatPoint,
  MockTrainingSession,
  SessionIntensity,
  SessionMetrics,
} from "../components/dashboard/session-history";

const EMPTY_METRICS: SessionMetrics = {
  distanceKm: 0,
  trainingLoadAu: 0,
  averageSpeedKmh: 0,
  maxSpeedKmh: 0,
  sprints: 0,
  highSpeedRunningM: 0,
  accelerations: 0,
  decelerations: 0,
  averageHeartRateBpm: 0,
  maxHeartRateBpm: 0,
  workRestRatio: "—",
};

function metricView(metric?: ApiSessionMetric): SessionMetrics {
  if (!metric) return { ...EMPTY_METRICS };
  const durationHours = (metric.duration_seconds ?? 0) / 3600;
  const distanceKm = (metric.distance_meters ?? 0) / 1000;
  return {
    ...EMPTY_METRICS,
    distanceKm,
    trainingLoadAu: metric.workload_index ?? 0,
    averageSpeedKmh: durationHours > 0 ? distanceKm / durationHours : 0,
    maxSpeedKmh: (metric.max_speed_mps ?? 0) * 3.6,
    sprints: metric.sprint_count ?? 0,
    accelerations: metric.impact_count ?? 0,
  };
}

function totalMetrics(metrics: ApiSessionMetric[]): SessionMetrics {
  if (!metrics.length) return { ...EMPTY_METRICS };
  const values = metrics.map(metricView);
  return {
    ...EMPTY_METRICS,
    distanceKm: values.reduce((sum, row) => sum + row.distanceKm, 0),
    trainingLoadAu: Math.round(
      values.reduce((sum, row) => sum + row.trainingLoadAu, 0) /
        values.length,
    ),
    averageSpeedKmh:
      values.reduce((sum, row) => sum + row.averageSpeedKmh, 0) /
      values.length,
    maxSpeedKmh: Math.max(...values.map((row) => row.maxSpeedKmh)),
    sprints: values.reduce((sum, row) => sum + row.sprints, 0),
    accelerations: values.reduce((sum, row) => sum + row.accelerations, 0),
  };
}

function intensity(metrics: SessionMetrics): SessionIntensity {
  if (metrics.trainingLoadAu >= 85) return "Max";
  if (metrics.trainingLoadAu >= 65) return "High";
  if (metrics.trainingLoadAu >= 35) return "Moderate";
  return "Low";
}

export function telemetryToHeatPoints(
  telemetry: ApiTelemetryPoint[],
): GpsHeatPoint[] {
  const located = telemetry.filter(
    (point) => point.latitude !== null && point.longitude !== null,
  );
  if (!located.length) return [];
  const latitudes = located.map((point) => point.latitude as number);
  const longitudes = located.map((point) => point.longitude as number);
  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);
  const minLon = Math.min(...longitudes);
  const maxLon = Math.max(...longitudes);
  const latRange = maxLat - minLat || 1;
  const lonRange = maxLon - minLon || 1;
  const maxSpeed = Math.max(
    1,
    ...located.map((point) => point.speed_mps ?? 0),
  );
  return located.map((point) => ({
    x: ((point.longitude as number) - minLon) / lonRange,
    y: 1 - ((point.latitude as number) - minLat) / latRange,
    intensity: (point.speed_mps ?? 0) / maxSpeed,
  }));
}

export function apiSessionToTrainingSession(
  session: ApiSession,
  metrics: ApiSessionMetric[] = [],
  telemetry: ApiTelemetryPoint[] = [],
  athleteId?: string,
): MockTrainingSession {
  const startsAt =
    session.actual_start_at ??
    session.planned_start_at ??
    session.created_at ??
    new Date(0).toISOString();
  const durationSeconds = Math.max(
    60,
    metrics.find((row) => row.athlete_id === athleteId)?.duration_seconds ??
      metrics[0]?.duration_seconds ??
      3600,
  );
  const endsAt =
    session.actual_end_at ??
    session.planned_end_at ??
    new Date(Date.parse(startsAt) + durationSeconds * 1000).toISOString();
  const playerMetric = athleteId
    ? metrics.find((row) => row.athlete_id === athleteId)
    : metrics[0];
  const teamMetrics = totalMetrics(metrics);
  const playerMetrics = metricView(playerMetric);
  const participantCount = session.session_participants?.length ?? metrics.length;

  return {
    id: session.id,
    name: session.title,
    type: session.description || "Training",
    startsAt,
    endsAt,
    coach: "SSP coaching staff",
    venue: "Team venue",
    intensity: intensity(athleteId ? playerMetrics : teamMetrics),
    attendance: { present: participantCount, expected: participantCount },
    gpsPoints: telemetryToHeatPoints(telemetry),
    teamMetrics,
    playerMetrics,
  };
}
