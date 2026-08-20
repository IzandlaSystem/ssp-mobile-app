import { describe, expect, it, vi } from "vitest";

import type { ParsedFirmwareSession } from "./protocol";
import { uploadFirmwareSession } from "./sync";

describe("firmware session API upload", () => {
  it("uses the signed upload flow and completes the sync", async () => {
    const session: ParsedFirmwareSession = {
      version: 2,
      startUptimeMs: 100,
      unixEpochSeconds: 1_750_000_000,
      totalSteps: 0,
      byteLength: 49,
      records: [
        {
          kind: "imu",
          accelerationMg: { x: 0, y: 0, z: 1000 },
          gyroscopeRaw: { x: 0, y: 0, z: 0 },
          uptimeMs: 200,
        },
      ],
    };
    const client = {
      createIngestUrl: vi.fn().mockResolvedValue({
        signed_url: "https://upload.test",
        sync_id: "sync-1",
      }),
      uploadToSignedUrl: vi.fn().mockResolvedValue(undefined),
      completeIngest: vi.fn().mockResolvedValue({ ok: true }),
    };

    await expect(uploadFirmwareSession("api-1", 7, session, client as never)).resolves.toBe(1);
    expect(client.uploadToSignedUrl).toHaveBeenCalledWith(
      "https://upload.test",
      expect.stringContaining('"firmware_session_id":"7"'),
      "application/json",
    );
    expect(client.completeIngest).toHaveBeenCalledWith(
      "api-1",
      expect.objectContaining({ sync_id: "sync-1", point_count: 1 }),
    );
  });
});
