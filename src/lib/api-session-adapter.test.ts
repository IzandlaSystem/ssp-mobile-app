import { describe, expect, it } from "vitest";

import {
  apiSessionToTrainingSession,
  telemetryToHeatPoints,
} from "./api-session-adapter";
import type { ApiSession, ApiSessionMetric } from "./api";

const session: ApiSession = {
  id: "session-1",
  title: "Speed session",
  description: null,
  team_id: "team-1",
  sport_id: "sport-1",
  classification_id: "class-1",
  source_device_id: null,
  created_by_user_id: "coach-1",
  created_at: "2026-07-24T10:00:00.000Z",
  updated_at: "2026-07-24T10:00:00.000Z",
  planned_start_at: "2026-07-24T10:00:00.000Z",
  planned_end_at: null,
  actual_start_at: null,
  actual_end_at: null,
  scheduled_date: "2026-07-24",
  status: "ended",
  sync_status: "completed",
  firmware_session_id: "firmware-42",
  firmware_sport_code: "football",
  data_point_count: 2,
};

const metric: ApiSessionMetric = {
  id: "metric-1",
  session_id: session.id,
  athlete_id: "athlete-1",
  distance_meters: 5000,
  duration_seconds: 3600,
  max_speed_mps: 8,
  sprint_count: 12,
  workload_index: 70,
  step_count_delta: 5000,
  impact_count: 18,
  acceleration_magnitude_summary: null,
  load_balance_score: null,
  data_quality_status: "good",
  recorded_at: session.created_at,
};

describe("API session adapter", () => {
  it("converts backend metric units into dashboard values", () => {
    const view = apiSessionToTrainingSession(
      session,
      [metric],
      [],
      "athlete-1",
    );

    expect(view.playerMetrics.distanceKm).toBe(5);
    expect(view.playerMetrics.averageSpeedKmh).toBe(5);
    expect(view.playerMetrics.maxSpeedKmh).toBe(28.8);
    expect(view.playerMetrics.sprints).toBe(12);
    expect(view.intensity).toBe("High");
  });

  it("normalizes telemetry coordinates and speed intensity", () => {
    const points = telemetryToHeatPoints([
      {
        point_index: 0,
        athlete_id: "athlete-1",
        timestamp: session.created_at!,
        latitude: -26.2,
        longitude: 28,
        speed_mps: 2,
        step_count_delta: 1,
      },
      {
        point_index: 1,
        athlete_id: "athlete-1",
        timestamp: session.created_at!,
        latitude: -26.1,
        longitude: 28.1,
        speed_mps: 8,
        step_count_delta: 1,
      },
    ]);

    expect(points).toHaveLength(2);
    expect(points[0]).toMatchObject({ x: 0, y: 1, intensity: 0.25 });
    expect(points[1]).toMatchObject({ x: 1, y: 0, intensity: 1 });
  });
});
