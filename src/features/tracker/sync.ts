import type { ApiClient } from "../../lib/api";

import {
  toTelemetryEnvelope,
  type ParsedFirmwareSession,
} from "./protocol";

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
