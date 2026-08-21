import { describe, expect, it } from "vitest";

import {
  MGMT_GROUP,
  SMP_OP,
  buildImageListRequest,
  buildImageStateWriteRequest,
  buildImageUploadChunkRequest,
  buildResetRequest,
  decodeSmpFrame,
  encodeSmpFrame,
  parseImageListResponse,
  parseImageUploadResponse,
  peekSmpFrameLength,
} from "./smp";

describe("SMP framing", () => {
  it("encodes the 8-byte header in the documented big-endian layout", () => {
    const frame = encodeSmpFrame(SMP_OP.WRITE, MGMT_GROUP.IMAGE, 1, 7, { off: 0 });
    expect(frame[0]).toBe(SMP_OP.WRITE);
    expect(frame[1]).toBe(0); // flags
    // group = 1 (IMAGE), big-endian u16
    expect(frame[4]).toBe(0);
    expect(frame[5]).toBe(1);
    expect(frame[6]).toBe(7); // seq echoed back
    expect(frame[7]).toBe(1); // command id (upload)
    const declaredLen = (frame[2] << 8) | frame[3];
    expect(frame.byteLength).toBe(8 + declaredLen);
  });

  it("round-trips a frame through encode -> decode", () => {
    const frame = encodeSmpFrame(SMP_OP.READ_RSP, MGMT_GROUP.OS, 5, 42, {
      ok: true,
      count: 3,
    });
    const decoded = decodeSmpFrame(frame);
    expect(decoded).toEqual({
      op: SMP_OP.READ_RSP,
      group: MGMT_GROUP.OS,
      seq: 42,
      commandId: 5,
      body: { ok: true, count: 3 },
    });
  });

  it("rejects a frame with a payload shorter than the declared length", () => {
    const frame = encodeSmpFrame(SMP_OP.WRITE, MGMT_GROUP.IMAGE, 1, 0, { off: 0 });
    const truncated = frame.subarray(0, frame.byteLength - 1);
    expect(() => decodeSmpFrame(truncated)).toThrow(/payload is/);
  });

  it("peeks the total frame length from just the header prefix", () => {
    const frame = encodeSmpFrame(SMP_OP.WRITE, MGMT_GROUP.IMAGE, 1, 0, {
      data: new Uint8Array(100),
    });
    expect(peekSmpFrameLength(frame.subarray(0, 4))).toBe(frame.byteLength);
  });
});

describe("Image management requests/responses", () => {
  it("builds an empty-body image list request", () => {
    const frame = buildImageListRequest(1);
    const decoded = decodeSmpFrame(frame);
    expect(decoded.op).toBe(SMP_OP.READ);
    expect(decoded.group).toBe(MGMT_GROUP.IMAGE);
    expect(decoded.commandId).toBe(0);
    expect(decoded.body).toEqual({});
  });

  it("parses an image list response into typed slots", () => {
    const hash = new Uint8Array(32).fill(0x42);
    const frame = encodeSmpFrame(SMP_OP.READ_RSP, MGMT_GROUP.IMAGE, 0, 1, {
      images: [
        {
          image: 0,
          slot: 1,
          version: "2.0.0",
          hash,
          bootable: true,
          pending: true,
          confirmed: false,
          active: false,
          permanent: false,
        },
      ],
    });
    const slots = parseImageListResponse(decodeSmpFrame(frame));
    expect(slots).toHaveLength(1);
    expect(slots[0]).toMatchObject({
      image: 0,
      slot: 1,
      version: "2.0.0",
      pending: true,
      confirmed: false,
    });
    expect(slots[0].hash).toEqual(hash);
  });

  it("includes image/len/sha only on the first upload chunk", () => {
    const sha = new Uint8Array(32).fill(0x99);
    const first = decodeSmpFrame(
      buildImageUploadChunkRequest(0, 1, 0, new Uint8Array([1, 2, 3]), {
        totalLength: 5000,
        sha256: sha,
      }),
    );
    expect(first.body.image).toBe(1);
    expect(first.body.len).toBe(5000);
    expect(first.body.sha).toEqual(sha);
    expect(first.body.off).toBe(0);

    const later = decodeSmpFrame(
      buildImageUploadChunkRequest(1, 1, 512, new Uint8Array([4, 5, 6])),
    );
    expect(later.body.image).toBeUndefined();
    expect(later.body.len).toBeUndefined();
    expect(later.body.sha).toBeUndefined();
    expect(later.body.off).toBe(512);
  });

  it("parses an upload chunk response's next offset", () => {
    const frame = encodeSmpFrame(SMP_OP.WRITE_RSP, MGMT_GROUP.IMAGE, 1, 0, {
      off: 4096,
      rc: 0,
    });
    expect(parseImageUploadResponse(decodeSmpFrame(frame))).toEqual({
      nextOffset: 4096,
      rc: 0,
    });
  });

  it("builds a test-pending request with hash, and a confirm request without one", () => {
    const hash = new Uint8Array(32).fill(0x07);
    const test = decodeSmpFrame(buildImageStateWriteRequest(0, hash, false));
    expect(test.body).toEqual({ hash, confirm: false });

    const confirm = decodeSmpFrame(buildImageStateWriteRequest(1, null, true));
    expect(confirm.body).toEqual({ confirm: true });
  });
});

describe("OS management requests", () => {
  it("builds an empty-body reset request", () => {
    const decoded = decodeSmpFrame(buildResetRequest(9));
    expect(decoded.op).toBe(SMP_OP.WRITE);
    expect(decoded.group).toBe(MGMT_GROUP.OS);
    expect(decoded.commandId).toBe(5);
    expect(decoded.seq).toBe(9);
    expect(decoded.body).toEqual({});
  });
});
