/**
 * MCUmgr SMP protocol - pure encode/decode, no BLE. Fixed, spec-defined
 * UUIDs (identical on every Zephyr/MCUmgr device, not SSP-specific):
 * https://docs.zephyrproject.org/latest/services/device_mgmt/mcumgr.html
 *
 * SMP header (8 bytes, all multi-byte fields big-endian):
 *   [0]   op      uint8   0=read 1=read-rsp 2=write 3=write-rsp
 *   [1]   flags   uint8   reserved, always 0 here
 *   [2-3] len     uint16  CBOR payload length
 *   [4-5] group   uint16  MGMT_GROUP_ID_*
 *   [6]   seq     uint8   echoed back by the device, lets a client match
 *                         responses to requests
 *   [7]   id      uint8   command id within the group
 */
import { decodeCbor, encodeCborMap, type CborValue } from "./cbor";

export const SMP_SERVICE_UUID = "8D53DC1D-1DB7-4CD3-868B-8A527460AA84";
export const SMP_CHARACTERISTIC_UUID = "DA2E7828-FBCE-4E01-AE9E-261174997C48";

export const SMP_OP = {
  READ: 0,
  READ_RSP: 1,
  WRITE: 2,
  WRITE_RSP: 3,
} as const;

export const MGMT_GROUP = {
  OS: 0,
  IMAGE: 1,
} as const;

const OS_ID_RESET = 5;
const IMAGE_ID_STATE = 0;
const IMAGE_ID_UPLOAD = 1;

const SMP_HEADER_LEN = 8;

export function encodeSmpFrame(
  op: number,
  group: number,
  commandId: number,
  seq: number,
  body: { [key: string]: CborValue },
): Uint8Array {
  const payload = encodeCborMap(body);
  const frame = new Uint8Array(SMP_HEADER_LEN + payload.length);
  const view = new DataView(frame.buffer);

  frame[0] = op;
  frame[1] = 0; // flags
  view.setUint16(2, payload.length, false);
  view.setUint16(4, group, false);
  frame[6] = seq;
  frame[7] = commandId;
  frame.set(payload, SMP_HEADER_LEN);
  return frame;
}

export type SmpResponse = {
  op: number;
  group: number;
  seq: number;
  commandId: number;
  body: { [key: string]: CborValue };
};

/** Decodes one complete, already-reassembled SMP frame (header + full CBOR
 * payload). The BLE reassembly itself - buffering notification fragments
 * until `header.len` payload bytes have arrived - is the transport's job,
 * not this pure codec's; see smp-client.ts. */
export function decodeSmpFrame(frame: Uint8Array): SmpResponse {
  if (frame.byteLength < SMP_HEADER_LEN) {
    throw new Error(`SMP frame shorter than the ${SMP_HEADER_LEN}-byte header.`);
  }
  const view = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
  const op = frame[0];
  const len = view.getUint16(2, false);
  const group = view.getUint16(4, false);
  const seq = frame[6];
  const commandId = frame[7];
  const payload = frame.subarray(SMP_HEADER_LEN, SMP_HEADER_LEN + len);
  if (payload.byteLength !== len) {
    throw new Error(
      `SMP frame payload is ${payload.byteLength} bytes, header declared ${len}.`,
    );
  }
  const body = decodeCbor(payload);
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new Error("SMP response body must be a CBOR map.");
  }
  return { op, group, seq, commandId, body: body as { [key: string]: CborValue } };
}

/** Header-only peek so the BLE transport can learn the declared payload
 * length before the full frame has arrived (reassembly), without decoding
 * CBOR it doesn't have yet. */
export function peekSmpFrameLength(headerBytes: Uint8Array): number {
  if (headerBytes.byteLength < 4) {
    throw new Error("Need at least 4 bytes of an SMP frame to read its declared length.");
  }
  const view = new DataView(headerBytes.buffer, headerBytes.byteOffset, headerBytes.byteLength);
  return SMP_HEADER_LEN + view.getUint16(2, false);
}

// ---------------------------------------------------------------------------
// Image management (MGMT_GROUP_ID_IMAGE = 1)
// ---------------------------------------------------------------------------

export type ImageSlot = {
  image: number;
  slot: number;
  version: string;
  hash: Uint8Array;
  bootable: boolean;
  pending: boolean;
  confirmed: boolean;
  active: boolean;
  permanent: boolean;
};

export function buildImageListRequest(seq: number): Uint8Array {
  return encodeSmpFrame(SMP_OP.READ, MGMT_GROUP.IMAGE, IMAGE_ID_STATE, seq, {});
}

function asString(v: CborValue | undefined, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}
function asBool(v: CborValue | undefined): boolean {
  return v === true;
}
function asNumber(v: CborValue | undefined, fallback = 0): number {
  return typeof v === "number" ? v : fallback;
}
function asBytes(v: CborValue | undefined): Uint8Array {
  return v instanceof Uint8Array ? v : new Uint8Array(0);
}

export function parseImageListResponse(response: SmpResponse): ImageSlot[] {
  const images = response.body.images;
  if (!Array.isArray(images)) return [];
  return images.map((entry) => {
    const e = (typeof entry === "object" && entry !== null && !Array.isArray(entry)
      ? entry
      : {}) as { [key: string]: CborValue };
    return {
      image: asNumber(e.image, 0),
      slot: asNumber(e.slot, 0),
      version: asString(e.version),
      hash: asBytes(e.hash),
      bootable: asBool(e.bootable),
      pending: asBool(e.pending),
      confirmed: asBool(e.confirmed),
      active: asBool(e.active),
      permanent: asBool(e.permanent),
    };
  });
}

/** First chunk of an upload must carry image/len/sha; later chunks only
 * need off/data - the device tracks the rest of the upload's context
 * itself. Passing image/len/sha on every chunk is harmless but wasteful;
 * this mirrors what real MCUmgr clients (mcumgr-cli, nRF Connect) do. */
export function buildImageUploadChunkRequest(
  seq: number,
  imageIndex: number,
  offset: number,
  chunk: Uint8Array,
  options?: { totalLength: number; sha256: Uint8Array },
): Uint8Array {
  const body: { [key: string]: CborValue } = {
    off: offset,
    data: chunk,
  };
  if (options) {
    body.image = imageIndex;
    body.len = options.totalLength;
    body.sha = options.sha256;
  }
  return encodeSmpFrame(SMP_OP.WRITE, MGMT_GROUP.IMAGE, IMAGE_ID_UPLOAD, seq, body);
}

export function parseImageUploadResponse(response: SmpResponse): { nextOffset: number; rc: number } {
  return {
    nextOffset: asNumber(response.body.off, -1),
    rc: asNumber(response.body.rc, 0),
  };
}

/** confirm=false + hash marks the just-uploaded image "test" (pending -
 * MCUboot swaps to it on next reset but reverts automatically if it's never
 * confirmed). confirm=true with no hash confirms whatever's currently
 * running/pending, making the swap permanent. */
export function buildImageStateWriteRequest(
  seq: number,
  hash: Uint8Array | null,
  confirm: boolean,
): Uint8Array {
  const body: { [key: string]: CborValue } = { confirm };
  if (hash) body.hash = hash;
  return encodeSmpFrame(SMP_OP.WRITE, MGMT_GROUP.IMAGE, IMAGE_ID_STATE, seq, body);
}

// ---------------------------------------------------------------------------
// OS management (MGMT_GROUP_ID_OS = 0)
// ---------------------------------------------------------------------------

export function buildResetRequest(seq: number): Uint8Array {
  return encodeSmpFrame(SMP_OP.WRITE, MGMT_GROUP.OS, OS_ID_RESET, seq, {});
}
