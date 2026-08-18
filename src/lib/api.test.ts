/* eslint-disable import/first */
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./supabase", () => ({
  supabase: {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: null }, error: null })),
    },
  },
}));

import { ApiError, createApiClient } from "./api";

describe("SSP API client", () => {
  const fetchImpl = vi.fn<
    (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
  >();

  beforeEach(() => {
    fetchImpl.mockReset();
  });

  it("adds the Supabase bearer token and serializes list filters", async () => {
    fetchImpl.mockResolvedValue(
      new Response(JSON.stringify({ sessions: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const client = createApiClient({
      baseUrl: "https://api.example.test/",
      getAccessToken: async () => "jwt-token",
      fetchImpl,
    });

    await client.listSessions({ teamId: "team-1", limit: 10, offset: 20 });

    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(
      "https://api.example.test/sessions?team_id=team-1&limit=10&offset=20",
    );
    expect(new Headers(init?.headers).get("Authorization")).toBe(
      "Bearer jwt-token",
    );
  });

  it("fails locally when no authenticated session is available", async () => {
    const client = createApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => null,
      fetchImpl,
    });

    await expect(client.getMe()).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("surfaces the API error envelope and status", async () => {
    fetchImpl.mockResolvedValue(
      new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { "content-type": "application/json" },
      }),
    );
    const client = createApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => "jwt-token",
      fetchImpl,
    });

    const error = await client.getMe().catch((reason) => reason);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ message: "Forbidden", status: 403 });
  });

  it("uploads telemetry directly without leaking the API bearer token", async () => {
    fetchImpl.mockResolvedValue(new Response(null, { status: 200 }));
    const client = createApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => "jwt-token",
      fetchImpl,
    });

    await client.uploadToSignedUrl(
      "https://storage.example.test/signed",
      JSON.stringify({ version: 1 }),
    );

    const [, init] = fetchImpl.mock.calls[0];
    const headers = new Headers(init?.headers);
    expect(headers.get("Authorization")).toBeNull();
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(init?.method).toBe("PUT");
  });

  it("maps every mobile API function to its gateway method and path", async () => {
    fetchImpl.mockImplementation(
      async () =>
        new Response(JSON.stringify({}), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    const client = createApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => "jwt-token",
      fetchImpl,
    });
    const createSession = {
      title: "Training",
      team_id: "team",
      sport_id: "sport",
      classification_id: "class",
      planned_start_at: "2026-07-24T10:00:00.000Z",
    };
    const calls: [() => Promise<unknown>, string, string][] = [
      [client.getMe, "GET", "/me"],
      [() => client.updateMe({ full_name: "Athlete" }), "PATCH", "/me"],
      [() => client.listSessions(), "GET", "/sessions"],
      [() => client.getSession("s1"), "GET", "/sessions/s1"],
      [() => client.createSession(createSession), "POST", "/sessions"],
      [() => client.updateSession("s1", { title: "Updated" }), "PATCH", "/sessions/s1"],
      [() => client.startSession("s1", { firmware_session_id: "fw1" }), "POST", "/sessions/s1/start"],
      [() => client.pauseSession("s1"), "POST", "/sessions/s1/pause"],
      [() => client.stopSession("s1", { actual_end_at: "2026-07-24T11:00:00.000Z" }), "POST", "/sessions/s1/stop"],
      [() => client.addParticipant("s1", { athlete_id: "a1" }), "POST", "/sessions/s1/participants"],
      [() => client.removeParticipant("s1", "a1"), "DELETE", "/sessions/s1/participants/a1"],
      [() => client.deleteSession("s1"), "DELETE", "/sessions/s1"],
      [() => client.getMetrics("s1"), "GET", "/sessions/s1/metrics"],
      [() => client.getAthleteMetrics("s1", "a1"), "GET", "/sessions/s1/metrics/a1"],
      [() => client.getSummary("s1"), "GET", "/sessions/s1/summary"],
      [() => client.getTargets("s1"), "GET", "/sessions/s1/targets"],
      [() => client.createTarget("s1", { target_scope: "squad" }), "POST", "/sessions/s1/targets"],
      [() => client.updateTarget("s1", "t1", { target_sprint_count: 8 }), "PATCH", "/sessions/s1/targets/t1"],
      [() => client.createIngestUrl("s1"), "POST", "/sessions/s1/ingest-url"],
      [() => client.completeIngest("s1", {}), "POST", "/sessions/s1/complete"],
      [() => client.getSyncRecords("s1"), "GET", "/sessions/s1/sync"],
      [() => client.getTelemetry("s1"), "GET", "/sessions/s1/telemetry"],
      [client.listDevices, "GET", "/devices"],
      [client.listMyDevices, "GET", "/devices/mine"],
      [() => client.getDevice("d1"), "GET", "/devices/d1"],
      [
        () =>
          client.claimDevice({
            app_instance_id: "app1",
            ble_device_id: "ble1",
            display_name: "Match Tracker",
            ble_device_name: "SportTracker",
          }),
        "POST",
        "/devices/claim",
      ],
      [() => client.renameDevice("d1", "New Name"), "PATCH", "/devices/d1/name"],
      [() => client.pairDevice("d1", { app_instance_id: "app1" }), "POST", "/devices/d1/pair"],
      [() => client.unpairDevice("d1"), "POST", "/devices/d1/unpair"],
      [() => client.assignDevice("d1", "a1"), "POST", "/devices/d1/assign"],
      [() => client.unassignDevice("d1"), "DELETE", "/devices/d1/assign"],
      [client.listAthletes, "GET", "/athletes"],
    ];

    for (const [invoke, method, path] of calls) {
      fetchImpl.mockClear();
      await invoke();
      const [url, init] = fetchImpl.mock.calls[0];
      expect(url).toBe(`https://api.example.test${path}`);
      expect(init?.method ?? "GET").toBe(method);
    }
  });

  it("sends the app-scoped claim without an organisation or hardware serial", async () => {
    fetchImpl.mockResolvedValue(
      new Response(JSON.stringify({ device: { id: "d1" } }), {
        status: 201,
        headers: { "content-type": "application/json" },
      }),
    );
    const client = createApiClient({
      baseUrl: "https://api.example.test",
      getAccessToken: async () => "jwt-token",
      fetchImpl,
    });

    await client.claimDevice({
      app_instance_id: "app-1",
      ble_device_id: "phone-ble-id",
      display_name: "Match tracker",
      ble_device_name: "SportTracker",
    });

    const [, init] = fetchImpl.mock.calls[0];
    expect(JSON.parse(String(init?.body))).toEqual({
      app_instance_id: "app-1",
      ble_device_id: "phone-ble-id",
      display_name: "Match tracker",
      ble_device_name: "SportTracker",
    });
    expect(String(init?.body)).not.toContain("organisation_id");
    expect(String(init?.body)).not.toContain("serial_number");
  });
});
