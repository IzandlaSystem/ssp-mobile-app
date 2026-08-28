import type { ApiClient } from "../../lib/api";

import {
  toTelemetryEnvelope,
  type ParsedFirmwareSession,
} from "./protocol";
import { loadBackendSessionId, saveBackendSessionId } from "./session-cache";

/** Pushes a downloaded firmware session to SSP-API as an individual session
 * (no team_id) owned by the caller - the only backend session type an
 * athlete with no team/organisation-scoped role can create. Reuses the
 * backend session id from a prior push instead of creating a duplicate. */
export async function pushFirmwareSessionToApi(
  deviceId: string,
  firmwareSessionId: number,
  session: ParsedFirmwareSession,
  client: Pick<
    ApiClient,
    "createSession" | "createIngestUrl" | "uploadToSignedUrl" | "completeIngest"
  > | undefined = undefined,
): Promise<{ backendSessionId: string; pointCount: number }> {
  const resolvedClient = client ?? (await import("../../lib/api")).api;
  let backendSessionId = await loadBackendSessionId(deviceId, firmwareSessionId);
  if (!backendSessionId) {
    const created = await resolvedClient.createSession({
      title: `Session ${firmwareSessionId}`,
      planned_start_at: session.unixEpochSeconds
        ? new Date(session.unixEpochSeconds * 1000).toISOString()
        : new Date().toISOString(),
    });
    backendSessionId = created.id;
    await saveBackendSessionId(deviceId, firmwareSessionId, backendSessionId);
  }
  const pointCount = await uploadFirmwareSession(
    backendSessionId,
    firmwareSessionId,
    session,
    resolvedClient,
  );
  return { backendSessionId, pointCount };
}

export async function uploadFirmwareSession(
  backendSessionId: string,
  firmwareSessionId: number,
  session: ParsedFirmwareSession,
  client: Pick<
    ApiClient,
    "createIngestUrl" | "uploadToSignedUrl" | "completeIngest"
  > | undefined = undefined,
) {
  const resolvedClient = client ?? (await import("../../lib/api")).api;
  const envelope = toTelemetryEnvelope(session, {
    backendSessionId,
    firmwareSessionId,
  });
  if (envelope.points.length === 0) {
    throw new Error("The downloaded firmware session contains no uploadable points.");
  }
  const body = JSON.stringify(envelope);
  const ingest = await resolvedClient.createIngestUrl(backendSessionId, {
    format: "json",
    compression: "none",
  });
  await resolvedClient.uploadToSignedUrl(ingest.signed_url, body, "application/json");
  await resolvedClient.completeIngest(backendSessionId, {
    sync_id: ingest.sync_id,
    size_bytes: body.length,
    point_count: envelope.points.length,
  });
  return envelope.points.length;
}
