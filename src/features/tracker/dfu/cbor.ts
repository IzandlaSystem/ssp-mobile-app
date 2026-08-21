/**
 * Minimal CBOR (RFC 8949) codec covering exactly what MCUmgr's SMP protocol
 * uses: definite-length maps/arrays, unsigned/negative integers, text and
 * byte strings, booleans, and null. Not a general-purpose CBOR library -
 * e.g. floats, tags, and indefinite-length byte/text strings aren't needed
 * by any MCUmgr request or response and aren't implemented.
 *
 * MCUmgr's own encoder (zcbor) always emits definite-length maps/arrays, but
 * decoding tolerates indefinite-length ones (terminated by a 0xFF break)
 * since that's a normal, spec-legal encoding a future firmware could use.
 */

export type CborValue =
  | number
  | string
  | boolean
  | null
  | Uint8Array
  | CborValue[]
  | { [key: string]: CborValue };

const MAJOR_UINT = 0;
const MAJOR_NEGINT = 1;
const MAJOR_BYTES = 2;
const MAJOR_TEXT = 3;
const MAJOR_ARRAY = 4;
const MAJOR_MAP = 5;
const MAJOR_TAG = 6;
const MAJOR_SIMPLE = 7;

const SIMPLE_FALSE = 20;
const SIMPLE_TRUE = 21;
const SIMPLE_NULL = 22;
const BREAK = 0xff;

class ByteBuilder {
  private chunks: number[] = [];

  push(...bytes: number[]) {
    this.chunks.push(...bytes);
  }

  pushBytes(bytes: Uint8Array) {
    for (const b of bytes) this.chunks.push(b);
  }

  toUint8Array() {
    return new Uint8Array(this.chunks);
  }
}

function encodeHead(out: ByteBuilder, major: number, value: number) {
  const majorBits = major << 5;
  if (value < 24) {
    out.push(majorBits | value);
  } else if (value <= 0xff) {
    out.push(majorBits | 24, value);
  } else if (value <= 0xffff) {
    out.push(majorBits | 25, (value >> 8) & 0xff, value & 0xff);
  } else {
    out.push(
      majorBits | 26,
      (value >>> 24) & 0xff,
      (value >>> 16) & 0xff,
      (value >>> 8) & 0xff,
      value & 0xff,
    );
  }
}

function encodeValue(out: ByteBuilder, value: CborValue) {
  if (value === null) {
    out.push((MAJOR_SIMPLE << 5) | SIMPLE_NULL);
    return;
  }
  if (typeof value === "boolean") {
    out.push((MAJOR_SIMPLE << 5) | (value ? SIMPLE_TRUE : SIMPLE_FALSE));
    return;
  }
  if (typeof value === "number") {
    if (!Number.isInteger(value)) {
      throw new Error("CBOR encoder only supports integers, not floats.");
    }
    if (value >= 0) {
      encodeHead(out, MAJOR_UINT, value);
    } else {
      encodeHead(out, MAJOR_NEGINT, -value - 1);
    }
    return;
  }
  if (typeof value === "string") {
    const bytes = new TextEncoder().encode(value);
    encodeHead(out, MAJOR_TEXT, bytes.length);
    out.pushBytes(bytes);
    return;
  }
  if (value instanceof Uint8Array) {
    encodeHead(out, MAJOR_BYTES, value.length);
    out.pushBytes(value);
    return;
  }
  if (Array.isArray(value)) {
    encodeHead(out, MAJOR_ARRAY, value.length);
    for (const item of value) encodeValue(out, item);
    return;
  }
  const entries = Object.entries(value);
  encodeHead(out, MAJOR_MAP, entries.length);
  for (const [key, val] of entries) {
    encodeValue(out, key);
    encodeValue(out, val);
  }
}

/** Encodes a plain JS object as a definite-length CBOR map - every MCUmgr
 * request body is a top-level map, so this is the only entry point needed
 * for encoding. */
export function encodeCborMap(map: { [key: string]: CborValue }): Uint8Array {
  const out = new ByteBuilder();
  encodeValue(out, map);
  return out.toUint8Array();
}

type DecodeCursor = { view: DataView; offset: number };

function readHead(cursor: DecodeCursor): { major: number; value: number; indefinite: boolean } {
  const first = cursor.view.getUint8(cursor.offset);
  const major = first >> 5;
  const info = first & 0x1f;
  cursor.offset += 1;

  if (info < 24) return { major, value: info, indefinite: false };
  if (info === 24) {
    const value = cursor.view.getUint8(cursor.offset);
    cursor.offset += 1;
    return { major, value, indefinite: false };
  }
  if (info === 25) {
    const value = cursor.view.getUint16(cursor.offset, false);
    cursor.offset += 2;
    return { major, value, indefinite: false };
  }
  if (info === 26) {
    const value = cursor.view.getUint32(cursor.offset, false);
    cursor.offset += 4;
    return { major, value, indefinite: false };
  }
  if (info === 27) {
    const hi = cursor.view.getUint32(cursor.offset, false);
    const lo = cursor.view.getUint32(cursor.offset + 4, false);
    cursor.offset += 8;
    const value = hi * 0x1_0000_0000 + lo;
    if (!Number.isSafeInteger(value)) {
      throw new Error("CBOR integer exceeds JavaScript's safe integer range.");
    }
    return { major, value, indefinite: false };
  }
  if (info === 31) {
    return { major, value: 0, indefinite: true };
  }
  throw new Error(`Unsupported CBOR additional info ${info}.`);
}

function isBreak(cursor: DecodeCursor) {
  return cursor.view.getUint8(cursor.offset) === BREAK;
}

function decodeValue(cursor: DecodeCursor): CborValue {
  const { major, value, indefinite } = readHead(cursor);

  switch (major) {
    case MAJOR_UINT:
      return value;
    case MAJOR_NEGINT:
      return -1 - value;
    case MAJOR_BYTES: {
      if (indefinite) throw new Error("Indefinite-length byte strings are not supported.");
      const bytes = new Uint8Array(
        cursor.view.buffer,
        cursor.view.byteOffset + cursor.offset,
        value,
      ).slice();
      cursor.offset += value;
      return bytes;
    }
    case MAJOR_TEXT: {
      if (indefinite) throw new Error("Indefinite-length text strings are not supported.");
      const bytes = new Uint8Array(
        cursor.view.buffer,
        cursor.view.byteOffset + cursor.offset,
        value,
      );
      cursor.offset += value;
      return new TextDecoder().decode(bytes);
    }
    case MAJOR_ARRAY: {
      const items: CborValue[] = [];
      if (indefinite) {
        while (!isBreak(cursor)) items.push(decodeValue(cursor));
        cursor.offset += 1; // consume break
      } else {
        for (let i = 0; i < value; i++) items.push(decodeValue(cursor));
      }
      return items;
    }
    case MAJOR_MAP: {
      const map: { [key: string]: CborValue } = {};
      const readEntry = () => {
        const key = decodeValue(cursor);
        const val = decodeValue(cursor);
        if (typeof key !== "string") {
          throw new Error("CBOR map keys must be text strings for MCUmgr responses.");
        }
        map[key] = val;
      };
      if (indefinite) {
        while (!isBreak(cursor)) readEntry();
        cursor.offset += 1;
      } else {
        for (let i = 0; i < value; i++) readEntry();
      }
      return map;
    }
    case MAJOR_TAG:
      return decodeValue(cursor); // Tag content, semantic tag itself discarded.
    case MAJOR_SIMPLE:
      if (value === SIMPLE_FALSE) return false;
      if (value === SIMPLE_TRUE) return true;
      if (value === SIMPLE_NULL) return null;
      throw new Error(`Unsupported CBOR simple value ${value}.`);
    default:
      throw new Error(`Unsupported CBOR major type ${major}.`);
  }
}

/** Decodes a single top-level CBOR value (an MCUmgr response body is always
 * one map) starting at byte 0 of the given bytes. */
export function decodeCbor(bytes: Uint8Array): CborValue {
  const cursor: DecodeCursor = {
    view: new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    offset: 0,
  };
  return decodeValue(cursor);
}
