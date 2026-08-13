import { useEffect, useState } from "react";

import { api, ApiError, type ApiSessionMetric } from "../lib/api";
import { apiSessionToTrainingSession } from "../lib/api-session-adapter";
import { supabase } from "../lib/supabase";
import type { MockTrainingSession } from "../components/dashboard/session-history";

type ApiState<T> = {
  data: T;
  loading: boolean;
  error: string | null;
};

export function useApiSessions() {
  const [state, setState] = useState<ApiState<MockTrainingSession[]>>({
    data: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          if (active) setState({ data: [], loading: false, error: null });
          return;
        }
        const response = await api.listSessions({ limit: 100 });
        if (active) {
          setState({
            data: response.sessions.map((session) =>
              apiSessionToTrainingSession(session),
            ),
            loading: false,
            error: null,
          });
        }
      } catch (error) {
        if (active) {
          setState({
            data: [],
            loading: false,
            error:
              error instanceof ApiError || error instanceof Error
                ? error.message
                : "Unable to load sessions.",
          });
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return state;
}

export function useApiSession(sessionId: string, athleteId?: string) {
  const [state, setState] = useState<ApiState<MockTrainingSession | null>>({
    data: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [session, metricsResponse, telemetryResponse] = await Promise.all([
          api.getSession(sessionId),
          api
            .getMetrics(sessionId)
            .catch(() => ({ metrics: [] as ApiSessionMetric[] })),
          api
            .getTelemetry(sessionId, { athleteId, limit: 5000 })
            .catch(() => ({
              points: [],
              next_after_index: -1,
              has_more: false,
            })),
        ]);
        if (active) {
          setState({
            data: apiSessionToTrainingSession(
              session,
              metricsResponse.metrics,
              telemetryResponse.points,
              athleteId,
            ),
            loading: false,
            error: null,
          });
        }
      } catch (error) {
        if (active) {
          setState({
            data: null,
            loading: false,
            error:
              error instanceof ApiError || error instanceof Error
                ? error.message
                : "Unable to load this session.",
          });
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [athleteId, sessionId]);

  return state;
}
