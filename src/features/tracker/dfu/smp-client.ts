import * as Crypto from "expo-crypto";
import type { Device, Subscription } from "react-native-ble-plx";

import {
  SMP_CHARACTERISTIC_UUID,
  SMP_SERVICE_UUID,
  buildImageListRequest,
  buildImageStateWriteRequest,
  buildImageUploadChunkRequest,
  buildResetRequest,
  decodeSmpFrame,
  parseImageListResponse,
  parseImageUploadResponse,
  peekSmpFrameLength,
  type ImageSlot,
  type SmpResponse,
} from "./smp";

function fromBase64(value: string) {
  const binary = globalThis.atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function toBase64(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return globalThis.btoa(binary);
}

function concatenate(chunks: Uint8Array[]) {
  const total = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

/** Bytes of firmware `data` per SMP upload request. Conservative relative to
 * the default 384-byte CONFIG_MCUMGR_TRANSPORT_NETBUF_SIZE reassembly
 * buffer on the device (this value plus CBOR/header overhead must fit
 * inside it) rather than tuned for throughput - the 65-byte ATT MTU this
 * rides over (unchanged from the existing SSP characteristics, to avoid
 * touching buffer sizing they depend on) is the real bottleneck regardless.
 * A full ~150 KB image at this chunk size is a first-cut "prove the
 * plumbing works" trade, not a production-ready transfer rate; a larger
 * ATT MTU dedicated to DFU is the natural next optimization. */
const UPLOAD_CHUNK_BYTES = 200;

/** Small delay between successive write-without-response fragments of the
 * same SMP frame. Android's BLE stack can silently drop writes queued
 * back-to-back with no pacing; mcumgr reference clients use the same kind
 * of defensive delay for this reason. */
const INTER_FRAGMENT_DELAY_MS = 15;

const DEFAULT_RESPONSE_TIMEOUT_MS = 15_000;
const UPLOAD_RESPONSE_TIMEOUT_MS = 30_000;

type PendingResponse = {
  chunks: Uint8Array[];
  receivedLength: number;
  expectedLength: number | null;
  resolve: (response: SmpResponse) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

/**
 * Drives MCUmgr's SMP protocol over the fixed, spec-defined GATT
 * service/characteristic every Zephyr/MCUmgr device exposes once
 * CONFIG_MCUMGR_TRANSPORT_BT is enabled - not SSP-specific. One request is
 * in flight at a time, matching this app's existing sequential-BLE-ops
 * convention; a second call while one is pending rejects immediately
 * rather than queueing, so callers see the mistake instead of silent
 * reordering.
 */
export class SmpClient {
  private subscription: Subscription | null = null;
  private pending: PendingResponse | null = null;
  private seq = 0;

  constructor(private readonly device: Device) {}

  async start(): Promise<void> {
    this.subscription = this.device.monitorCharacteristicForService(
      SMP_SERVICE_UUID,
      SMP_CHARACTERISTIC_UUID,
      (error, characteristic) => {
        if (error) {
          this.failPending(new Error(error.message || "SMP notification stream failed."));
          return;
        }
        if (!characteristic?.value) return;
        this.onFragment(fromBase64(characteristic.value));
      },
    );
  }

  stop(): void {
    this.subscription?.remove();
    this.subscription = null;
    this.failPending(new Error("SMP client stopped."));
  }

  private onFragment(fragment: Uint8Array) {
    if (!this.pending) return; // Stray/late notification - nothing awaiting it.

    this.pending.chunks.push(fragment);
    this.pending.receivedLength += fragment.byteLength;

    if (this.pending.expectedLength === null && this.pending.receivedLength >= 4) {
      this.pending.expectedLength = peekSmpFrameLength(concatenate(this.pending.chunks));
    }

    if (
      this.pending.expectedLength !== null &&
      this.pending.receivedLength >= this.pending.expectedLength
    ) {
      const operation = this.pending;
      this.pending = null;
      clearTimeout(operation.timer);
      try {
        operation.resolve(decodeSmpFrame(concatenate(operation.chunks)));
      } catch (error) {
        operation.reject(error instanceof Error ? error : new Error("Failed to decode SMP frame."));
      }
    }
  }

  private failPending(error: Error) {
    if (!this.pending) return;
    const operation = this.pending;
    this.pending = null;
    clearTimeout(operation.timer);
    operation.reject(error);
  }

  private get writeChunkBytes(): number {
    // ATT write payload is MTU minus 3 bytes of ATT opcode+handle overhead.
    // device.mtu is 0/undefined before negotiation - 23 is the un-negotiated
    // BLE default, so this always yields a safe, positive chunk size.
    const mtu = this.device.mtu || 23;
    return Math.max(1, mtu - 3);
  }

  private async sendFrame(
    frame: Uint8Array,
    timeoutMs = DEFAULT_RESPONSE_TIMEOUT_MS,
  ): Promise<SmpResponse> {
    if (this.pending) {
      throw new Error("Another SMP request is already in flight.");
    }
    if (!this.subscription) {
      throw new Error("SmpClient.start() must be called before sending requests.");
    }

    const responsePromise = new Promise<SmpResponse>((resolve, reject) => {
      this.pending = {
        chunks: [],
        receivedLength: 0,
        expectedLength: null,
        resolve,
        reject,
        timer: setTimeout(() => {
          this.pending = null;
          reject(new Error("Timed out waiting for a response from the tracker."));
        }, timeoutMs),
      };
    });

    const chunkSize = this.writeChunkBytes;
    for (let offset = 0; offset < frame.byteLength; offset += chunkSize) {
      const fragment = frame.subarray(offset, offset + chunkSize);
      await this.device.writeCharacteristicWithoutResponseForService(
        SMP_SERVICE_UUID,
        SMP_CHARACTERISTIC_UUID,
        toBase64(fragment),
      );
      if (offset + chunkSize < frame.byteLength) {
        await new Promise((resolve) => setTimeout(resolve, INTER_FRAGMENT_DELAY_MS));
      }
    }

    return responsePromise;
  }

  async listImages(): Promise<ImageSlot[]> {
    const response = await this.sendFrame(buildImageListRequest(this.seq++));
    return parseImageListResponse(response);
  }

  /** Uploads a full image, resuming from whatever offset the device reports
   * after each chunk (the standard MCUmgr flow - it tolerates a chunk being
   * re-sent or the device already having partial data from a prior attempt,
   * rather than the client blindly assuming its own offset bookkeeping is
   * in sync with the device's). Returns the image's SHA-256 hash, which
   * setImageState() needs to mark it as the pending "test" image. */
  async uploadImage(
    imageIndex: number,
    image: Uint8Array,
    onProgress?: (sent: number, total: number) => void,
  ): Promise<Uint8Array> {
    const hash = new Uint8Array(
      await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, image.slice()),
    );

    let offset = 0;
    while (offset < image.byteLength) {
      const chunk = image.subarray(offset, offset + UPLOAD_CHUNK_BYTES);
      const frame = buildImageUploadChunkRequest(
        this.seq++,
        imageIndex,
        offset,
        chunk,
        offset === 0 ? { totalLength: image.byteLength, sha256: hash } : undefined,
      );
      const response = await this.sendFrame(frame, UPLOAD_RESPONSE_TIMEOUT_MS);
      const { nextOffset, rc } = parseImageUploadResponse(response);
      if (rc !== 0) {
        throw new Error(`Tracker rejected the firmware upload (code ${rc}).`);
      }
      if (nextOffset <= offset && nextOffset !== 0) {
        throw new Error("Tracker's reported upload offset did not advance.");
      }
      offset = nextOffset;
      onProgress?.(Math.min(offset, image.byteLength), image.byteLength);
    }

    return hash;
  }

  /** confirm=false marks the given hash "test" - MCUboot swaps to it on the
   * next reset but automatically reverts if it's never confirmed (e.g. the
   * new image crashes before getting the chance). confirm=true with no hash
   * confirms whatever's currently pending, making the swap permanent. */
  async setImageState(hash: Uint8Array | null, confirm: boolean): Promise<void> {
    const response = await this.sendFrame(
      buildImageStateWriteRequest(this.seq++, hash, confirm),
    );
    const rc = response.body.rc;
    if (typeof rc === "number" && rc !== 0) {
      throw new Error(`Tracker rejected the image state change (code ${rc}).`);
    }
  }

  /** Triggers the reboot that actually performs the swap into a "test"
   * image. The BLE link drops as part of this - callers should expect a
   * disconnect right after this resolves, not treat it as failure. */
  async reset(): Promise<void> {
    await this.sendFrame(buildResetRequest(this.seq++));
  }
}
