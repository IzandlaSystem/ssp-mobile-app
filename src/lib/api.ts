import { supabase } from "./supabase";

export type ApiRole =
  | "athlete"
  | "coach"
  | "sub_coach"
  | "organisation_admin"
  | "ssp_super_admin";

export type ApiMe = {
  id: string;
  email: string | null;
  phone: string | null;
  full_name: string | null;
  avatar_url: string | null;
  primary_organisation_id: string | null;
  is_active: boolean;
  roles: ApiRole[];
};

export type ApiSession = {
  id: string;
  title: string;
  description: string | null;
  team_id: string | null;
  sport_id: string | null;
  classification_id: string | null;
  source_device_id: string | null;
  created_by_user_id: string | null;
  created_at: string | null;
  updated_at: string | null;
  planned_start_at: string | null;
  planned_end_at: string | null;
  actual_start_at: string | null;
  actual_end_at: string | null;
  scheduled_date: string | null;
  status: "ready" | "recording" | "paused" | "ended" | string;
  sync_status: string | null;
  firmware_session_id: string | null;
  firmware_sport_code: string | null;
  data_point_count: number | null;
  session_participants?: ApiSessionParticipant[];
  session_summaries?: ApiSessionSummary[];
};

export type ApiSessionParticipant = {
  athlete_id: string;
  status: string;
  device_assignment_id?: string | null;
};

export type ApiSessionMetric = {
  id: string;
  session_id: string;
  athlete_id: string;
  distance_meters: number | null;
  duration_seconds: number | null;
  max_speed_mps: number | null;
  sprint_count: number | null;
  workload_index: number | null;
  step_count_delta: number | null;
  impact_count: number | null;
  acceleration_magnitude_summary: number | null;
  load_balance_score: number | null;
  data_quality_status: string | null;
  recorded_at: string | null;
};

export type ApiSessionSummary = {
  id: string;
  session_id: string;
  total_distance_meters: number | null;
  duration_seconds: number | null;
  max_speed_mps: number | null;
  total_sprint_count: number | null;
  athlete_count: number | null;
  completed_at: string | null;
  data_quality_status?: string | null;
};

export type ApiTelemetryPoint = {
  point_index: number;
  athlete_id: string | null;
  timestamp: string;
  latitude: number | null;
  longitude: number | null;
  speed_mps: number | null;
  step_count_delta: number | null;
};

export type ApiSyncRecord = {
  id: string;
  session_id: string;
  sync_status: string;
  error_message: string | null;
  payload_size_bytes: number | null;
  point_count: number | null;
  payload_format: "json" | "ndjson" | "msgpack";
  compression: "none" | "gzip";
  created_at: string;
  updated_at: string;
};

export type ApiDeviceAssignment = {
  id: string;
  athlete_id: string;
  unassigned_at: string | null;
};

export type ApiPairingState = {
  id: string;
  paired_user_id: string;
  app_instance_id: string | null;
  revoked_at: string | null;
};

export type ApiDevice = {
  id: string;
  organisation_id: string;
  serial_number: string;
  display_name: string | null;
  hardware_model: string;
  ble_device_name: string | null;
  status: string | null;
  firmware_version: string | null;
  last_battery_pct: number | null;
  last_seen_at: string | null;
  created_at: string | null;
  device_assignments?: ApiDeviceAssignment[];
  pairing_states?: ApiPairingState[];
};

export type ApiAthlete = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  squad_number: number | null;
};

export type ApiDeviceClaim = {
  device: ApiDevice;
  pairing: ApiPairingState;
  assignment: ApiDeviceAssignment | null;
  reused: boolean;
};

export type ApiErrorPayload = {
  error?: string;
  issues?: unknown;
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly payload?: ApiErrorPayload,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Fetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;
type TokenProvider = () => Promise<string | null>;

export type ApiClientOptions = {
  baseUrl: string;
  getAccessToken: TokenProvider;
  fetchImpl?: Fetch;
};

function queryString(values: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) search.set(key, String(value));
  }
  const result = search.toString();
  return result ? `?${result}` : "";
}

export function createApiClient({
  baseUrl,
  getAccessToken,
  fetchImpl = fetch,
}: ApiClientOptions) {
  const root = baseUrl.replace(/\/+$/, "");

  async function request<T>(
    path: string,
    init: RequestInit = {},
  ): Promise<T> {
    const token = await getAccessToken();
    if (!token) throw new ApiError("You must sign in first.", 401);

    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${token}`);
    headers.set("Accept", "application/json");
    if (init.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetchImpl(`${root}${path}`, { ...init, headers });
    const contentType = response.headers.get("content-type") ?? "";
    const payload = contentType.includes("application/json")
      ? await response.json()
      : undefined;

    if (!response.ok) {
      const errorPayload = payload as ApiErrorPayload | undefined;
      throw new ApiError(
        errorPayload?.error ?? `API request failed (${response.status})`,
        response.status,
        errorPayload,
      );
    }
    return payload as T;
  }

  return {
    getMe: () => request<ApiMe>("/me"),
    updateMe: (
      body: Partial<Pick<ApiMe, "full_name" | "phone" | "avatar_url">>,
    ) =>
      request<ApiMe>("/me", { method: "PATCH", body: JSON.stringify(body) }),

    listSessions: (params: {
      teamId?: string;
      status?: string;
      limit?: number;
      offset?: number;
    } = {}) =>
      request<{ sessions: ApiSession[] }>(
        `/sessions${queryString({
          team_id: params.teamId,
          status: params.status,
          limit: params.limit,
          offset: params.offset,
        })}`,
      ),
    getSession: (id: string) => request<ApiSession>(`/sessions/${id}`),
    /** team_id/sport_id/classification_id are nullable at the DB level and
     * optional here: omitting team_id creates an individual session,
     * visible only to its creator (see filterVisibleSessions in the SSP-API
     * sessions route). */
    createSession: (body: {
      title: string;
      team_id?: string;
      sport_id?: string;
      classification_id?: string;
      planned_start_at: string;
      source_device_id?: string;
      description?: string;
      scheduled_date?: string;
    }) =>
      request<ApiSession>("/sessions", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    updateSession: (
      id: string,
      body: {
        title?: string;
        description?: string;
        planned_start_at?: string;
        planned_end_at?: string;
      },
    ) =>
      request<ApiSession>(`/sessions/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    startSession: (
      id: string,
      body: { firmware_session_id: string; firmware_sport_code?: string },
    ) =>
      request<ApiSession>(`/sessions/${id}/start`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    pauseSession: (id: string) =>
      request<ApiSession>(`/sessions/${id}/pause`, { method: "POST" }),
    stopSession: (
      id: string,
      body: { actual_end_at: string; data_point_count?: number },
    ) =>
      request<ApiSession>(`/sessions/${id}/stop`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    addParticipant: (
      id: string,
      body: { athlete_id: string; device_assignment_id?: string },
    ) =>
      request<ApiSessionParticipant>(`/sessions/${id}/participants`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    removeParticipant: (id: string, athleteId: string) =>
      request<{ ok: true }>(
        `/sessions/${id}/participants/${athleteId}`,
        { method: "DELETE" },
      ),
    deleteSession: (id: string) =>
      request<{ ok: true }>(`/sessions/${id}`, { method: "DELETE" }),

    getMetrics: (id: string) =>
      request<{ metrics: ApiSessionMetric[] }>(`/sessions/${id}/metrics`),
    getAthleteMetrics: (id: string, athleteId: string) =>
      request<ApiSessionMetric>(`/sessions/${id}/metrics/${athleteId}`),
    getSummary: (id: string) =>
      request<ApiSessionSummary>(`/sessions/${id}/summary`),
    getTargets: (id: string) =>
      request<{ targets: Record<string, unknown>[] }>(
        `/sessions/${id}/targets`,
      ),
    createTarget: (id: string, body: Record<string, unknown>) =>
      request<Record<string, unknown>>(`/sessions/${id}/targets`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    updateTarget: (
      id: string,
      targetId: string,
      body: Record<string, unknown>,
    ) =>
      request<Record<string, unknown>>(
        `/sessions/${id}/targets/${targetId}`,
        { method: "PATCH", body: JSON.stringify(body) },
      ),

    createIngestUrl: (
      id: string,
      body: {
        format?: "json" | "ndjson" | "msgpack";
        compression?: "none" | "gzip";
      } = {},
    ) =>
      request<{
        sync_id: string;
        bucket: string;
        path: string;
        signed_url: string;
        token: string;
        expires_in: number;
        format: string;
        compression: string;
      }>(`/sessions/${id}/ingest-url`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    completeIngest: (
      id: string,
      body: { sync_id?: string; size_bytes?: number; point_count?: number },
    ) =>
      request<{ ok: true; sync: ApiSyncRecord }>(`/sessions/${id}/complete`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    getSyncRecords: (id: string) =>
      request<{
        session_id: string;
        sync_status: string;
        records: ApiSyncRecord[];
      }>(`/sessions/${id}/sync`),
    getTelemetry: (
      id: string,
      params: { athleteId?: string; afterIndex?: number; limit?: number } = {},
    ) =>
      request<{
        points: ApiTelemetryPoint[];
        next_after_index: number;
        has_more: boolean;
      }>(
        `/sessions/${id}/telemetry${queryString({
          athlete_id: params.athleteId,
          after_index: params.afterIndex,
          limit: params.limit,
        })}`,
      ),

    listDevices: () => request<{ devices: ApiDevice[] }>("/devices"),
    listMyDevices: () => request<{ devices: ApiDevice[] }>("/devices/mine"),
    getDevice: (id: string) => request<ApiDevice>(`/devices/${id}`),
    claimDevice: (body: {
      app_instance_id: string;
      ble_device_id: string;
      display_name: string;
      ble_device_name: "SportTracker";
      assign_to_athlete_id?: string;
    }) =>
      request<ApiDeviceClaim>("/devices/claim", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    renameDevice: (id: string, displayName: string) =>
      request<ApiDevice>(`/devices/${id}/name`, {
        method: "PATCH",
        body: JSON.stringify({ display_name: displayName }),
      }),
    listAthletes: () => request<{ athletes: ApiAthlete[] }>("/athletes"),
    pairDevice: (
      id: string,
      body: {
        app_instance_id: string;
        mobile_device_label?: string;
        encryption_required?: boolean;
      },
    ) =>
      request<Record<string, unknown>>(`/devices/${id}/pair`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    unpairDevice: (id: string) =>
      request<{ ok: true }>(`/devices/${id}/unpair`, { method: "POST" }),
    assignDevice: (id: string, athleteId: string) =>
      request<Record<string, unknown>>(`/devices/${id}/assign`, {
        method: "POST",
        body: JSON.stringify({ athlete_id: athleteId }),
      }),
    unassignDevice: (id: string) =>
      request<{ ok: true }>(`/devices/${id}/assign`, { method: "DELETE" }),

    uploadToSignedUrl: async (
      signedUrl: string,
      body: BodyInit,
      contentType = "application/json",
    ) => {
      const response = await fetchImpl(signedUrl, {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body,
      });
      if (!response.ok) {
        throw new ApiError(
          `Telemetry upload failed (${response.status})`,
          response.status,
        );
      }
    },
  };
}

const apiUrl =
  process.env.EXPO_PUBLIC_API_URL ?? "https://ssp-api-rosy.vercel.app";

export const api = createApiClient({
  baseUrl: apiUrl,
  getAccessToken: async () => {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session?.access_token ?? null;
  },
});

export type ApiClient = ReturnType<typeof createApiClient>;
