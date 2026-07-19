export type SessionRole = "coach" | "player";
export type SessionIntensity = "Low" | "Moderate" | "High" | "Max";
export type GpsHeatPoint = { x: number; y: number; intensity: number };
export type SessionMetrics = {
  distanceKm: number;
  trainingLoadAu: number;
  averageSpeedKmh: number;
  maxSpeedKmh: number;
  sprints: number;
  highSpeedRunningM: number;
  accelerations: number;
  decelerations: number;
  averageHeartRateBpm: number;
  maxHeartRateBpm: number;
  workRestRatio: string;
};
export type MockTrainingSession = {
  id: string;
  name: string;
  type: string;
  startsAt: string;
  endsAt: string;
  coach: string;
  venue: string;
  intensity: SessionIntensity;
  attendance: { present: number; expected: number };
  gpsPoints: GpsHeatPoint[];
  teamMetrics: SessionMetrics;
  playerMetrics: SessionMetrics;
};

export function sortSessionsChronologically(sessions: MockTrainingSession[]) {
  return [...sessions].sort(
    (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
  );
}

export function getSessionById(sessions: MockTrainingSession[], id: string) {
  return sessions.find((session) => session.id === id);
}

export function getAdjacentSessionIds(
  sessions: MockTrainingSession[],
  id: string,
) {
  const ordered = sortSessionsChronologically(sessions);
  const index = ordered.findIndex((session) => session.id === id);
  if (index < 0) return { previousId: undefined, nextId: undefined };
  return {
    previousId: ordered[index - 1]?.id,
    nextId: ordered[index + 1]?.id,
  };
}

export function getSessionDurationMinutes(session: MockTrainingSession) {
  return Math.max(
    0,
    (Date.parse(session.endsAt) - Date.parse(session.startsAt)) / 60_000,
  );
}

export function getSessionMetrics(
  session: MockTrainingSession,
  role: SessionRole,
) {
  return role === "coach" ? session.teamMetrics : session.playerMetrics;
}

export function formatSessionDate(value: string) {
  return new Intl.DateTimeFormat("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function formatSessionTime(value: string) {
  return new Intl.DateTimeFormat("en-ZA", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
}

export function buildHeatmapAccessibilityLabel(session: MockTrainingSession) {
  const averageX =
    session.gpsPoints.reduce((sum, point) => sum + point.x * point.intensity, 0) /
    Math.max(1, session.gpsPoints.reduce((sum, point) => sum + point.intensity, 0));
  const area = averageX < 0.4 ? "left" : averageX > 0.6 ? "right" : "central";
  return `GPS activity heatmap for ${session.name}. Highest activity is concentrated in the ${area} area of the pitch.`;
}
