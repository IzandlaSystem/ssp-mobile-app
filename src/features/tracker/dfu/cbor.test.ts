import { describe, expect, it } from "vitest";

import { decodeCbor, encodeCborMap } from "./cbor";

describe("CBOR codec", () => {
  it("decodes RFC 8949 Appendix A scalar test vectors", () => {
    expect(decodeCbor(new Uint8Array([0x00]))).toBe(0);
    expect(decodeCbor(new Uint8Array([0x0a]))).toBe(10);
    expect(decodeCbor(new Uint8Array([0x17]))).toBe(23);
    expect(decodeCbor(new Uint8Array([0x18, 0x18]))).toBe(24);
    expect(decodeCbor(new Uint8Array([0x18, 0x64]))).toBe(100);
    expect(decodeCbor(new Uint8Array([0x19, 0x03, 0xe8]))).toBe(1000);
    expect(decodeCbor(new Uint8Array([0x1a, 0x00, 0x0f, 0x42, 0x40]))).toBe(1_000_000);
    expect(decodeCbor(new Uint8Array([0x20]))).toBe(-1);
    expect(decodeCbor(new Uint8Array([0x29]))).toBe(-10);
    expect(decodeCbor(new Uint8Array([0x38, 0x63]))).toBe(-100);
    expect(decodeCbor(new Uint8Array([0x39, 0x03, 0xe7]))).toBe(-1000);
    expect(decodeCbor(new Uint8Array([0xf4]))).toBe(false);
    expect(decodeCbor(new Uint8Array([0xf5]))).toBe(true);
    expect(decodeCbor(new Uint8Array([0xf6]))).toBeNull();
    expect(decodeCbor(new Uint8Array([0x60]))).toBe("");
    expect(decodeCbor(new Uint8Array([0x61, 0x61]))).toBe("a");
    expect(decodeCbor(new Uint8Array([0x64, 0x49, 0x45, 0x54, 0x46]))).toBe("IETF");
    expect(decodeCbor(new Uint8Array([0x40]))).toEqual(new Uint8Array(0));
    expect(decodeCbor(new Uint8Array([0x44, 0x01, 0x02, 0x03, 0x04]))).toEqual(
      new Uint8Array([1, 2, 3, 4]),
    );
    expect(decodeCbor(new Uint8Array([0x80]))).toEqual([]);
    expect(decodeCbor(new Uint8Array([0x83, 0x01, 0x02, 0x03]))).toEqual([1, 2, 3]);
  });

  it("decodes an indefinite-length array terminated by a break byte", () => {
    // [_ 1, 2, 3] per RFC 8949 §3.2.3
    expect(decodeCbor(new Uint8Array([0x9f, 0x01, 0x02, 0x03, 0xff]))).toEqual([1, 2, 3]);
  });

  it("round-trips a map shaped like an MCUmgr image-list response", () => {
    const hash = new Uint8Array(32).fill(0xab);
    const value = encodeCborMap({
      images: [
        {
          image: 0,
          slot: 0,
          version: "1.2.3",
          hash,
          bootable: true,
          pending: false,
          confirmed: true,
          active: true,
          permanent: false,
        },
      ],
      splitStatus: 0,
    });
    const decoded = decodeCbor(value);
    expect(decoded).toMatchObject({
      images: [
        {
          image: 0,
          slot: 0,
          version: "1.2.3",
          bootable: true,
          confirmed: true,
        },
      ],
      splitStatus: 0,
    });
    const decodedHash = (decoded as { images: [{ hash: Uint8Array }] }).images[0].hash;
    expect(decodedHash).toEqual(hash);
  });

  it("round-trips a map shaped like an MCUmgr upload chunk request", () => {
    const data = new Uint8Array([10, 20, 30, 40, 50]);
    const sha = new Uint8Array(32).fill(0x11);
    const value = encodeCborMap({
      image: 1,
      len: 160_000,
      off: 0,
      sha,
      data,
    });
    const decoded = decodeCbor(value) as {
      image: number;
      len: number;
      off: number;
      sha: Uint8Array;
      data: Uint8Array;
    };
    expect(decoded.image).toBe(1);
    expect(decoded.len).toBe(160_000);
    expect(decoded.off).toBe(0);
    expect(decoded.sha).toEqual(sha);
    expect(decoded.data).toEqual(data);
  });

  it("round-trips negative integers and large unsigned integers via a map", () => {
    const decoded = decodeCbor(
      encodeCborMap({ neg: -1000, small: -1, big: 4_000_000_000, rc: 0 }),
    );
    expect(decoded).toEqual({ neg: -1000, small: -1, big: 4_000_000_000, rc: 0 });
  });

  it("rejects a non-integer number", () => {
    expect(() => encodeCborMap({ x: 1.5 })).toThrow("integers");
  });
});
