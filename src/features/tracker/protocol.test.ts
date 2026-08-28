import { describe, expect, it } from "vitest";

import {
  buildReferenceLocationRequest,
  parseFirmwareSession,
  parseLiveSample,
  parseReferenceLocationResult,
  parseSessionDownloadEvent,
  parseSessionListEntry,
  parseStatus,
  toTelemetryEnvelope,
} from "./protocol";

describe("current SSP firmware protocol", () => {
  it("encodes phone GPS assistance and parses its terminal result", () => {
    const request = buildReferenceLocationRequest(0x1234, {
      latitude: -26.1234567,
      longitude: 28.1234567,
      altitudeMeters: 1751.4,
      horizontalAccuracyMeters: 12.2,
      unixEpochSeconds: 1_750_000_000,
      timeUncertaintyMs: 1000,
    });
    const data = new DataView(request.buffer);
    expect(request).toHaveLength(23);
    expect([...request.slice(0, 4)]).toEqual([1, 1, 0x34, 0x12]);
    expect(data.getInt32(4, true)).toBe(-261234567);
    expect(data.getInt32(8, true)).toBe(281234567);
    expect(data.getInt16(12, true)).toBe(1751);
    expect(data.getUint16(14, true)).toBe(13);
    expect(data.getUint32(17, true)).toBe(1_750_000_000);
    expect(parseReferenceLocationResult(
      new Uint8Array([0x20, 0x34, 0x12, 0]),
    )).toEqual({ requestId: 0x1234, code: 0 });
  });

  it("parses the firmware's boolean recording status and little-endian id", () => {
    expect(parseStatus(new Uint8Array([82, 3, 1, 0, 0x34, 0x12, 0, 0]))).toEqual({
      batteryPercent: 82,
      gnssState: 3,
      isRecording: true,
      firmwareSessionId: 0x1234,
    });
  });

  it("parses live IMU and GNSS packets", () => {
    const imu = new Uint8Array(21);
    const imuView = new DataView(imu.buffer);
    imu[0] = 1;
    imuView.setInt16(1, 1000, true);
    imuView.setInt16(3, -250, true);
    imuView.setUint32(13, 1234, true);
    expect(parseLiveSample(imu)).toMatchObject({
      kind: "imu",
      accelerationMg: { x: 1000, y: -250, z: 0 },
      timestampMs: 1234,
    });

    const gnss = new Uint8Array(43);
    const gnssView = new DataView(gnss.buffer);
    gnss[0] = 2;
    gnssView.setInt32(1, -261234567, true);
    gnssView.setInt32(5, 281234567, true);
    gnssView.setInt16(9, 175123, true);
    gnssView.setUint16(11, 742, true);
    gnssView.setUint32(13, 9001, true);
    gnss[21] = 11;
    gnss[22] = 1;
    expect(parseLiveSample(gnss)).toMatchObject({
      kind: "gnss",
      latitude: -26.1234567,
      longitude: 28.1234567,
      speedMps: 7.42,
      satellites: 11,
      valid: true,
    });
  });

  it("parses list and download framing", () => {
    const entry = new Uint8Array(15);
    const entryView = new DataView(entry.buffer);
    entryView.setUint16(0, 7, true);
    entryView.setUint32(2, 345, true);
    entryView.setUint32(6, 1_750_000_000, true);
    entryView.setUint16(10, 4096, true);
    entryView.setUint16(12, 210, true);
    expect(parseSessionListEntry(entry)).toEqual({
      firmwareSessionId: 7,
      recordCount: 345,
      unixEpochSeconds: 1_750_000_000,
      fileSizeBytes: 4096,
      totalSteps: 210,
    });
    expect(parseSessionListEntry(new Uint8Array([0]))).toBeNull();
    expect(parseSessionDownloadEvent(new Uint8Array([1, 4, 5]))).toEqual({
      kind: "chunk",
      bytes: new Uint8Array([4, 5]),
    });
    expect(
      parseSessionDownloadEvent(new Uint8Array([0, 7, 0, 0x10, 0, 0, 0])),
    ).toEqual({ kind: "complete", firmwareSessionId: 7, totalBytes: 16 });
  });

  it("parses v2 files and maps valid records to the API schema", () => {
    const file = new Uint8Array(32 + 17 * 2);
    const data = new DataView(file.buffer);
    data.setUint32(0, 0x53535031, true);
    file[4] = 2;
    data.setUint32(8, 1000, true);
    data.setUint32(12, 1_750_000_000, true);
    data.setUint32(16, 42, true);

    file[32] = 1;
    data.setInt16(33, 1000, true);
    data.setUint32(45, 1250, true);
    file[49] = 2;
    data.setInt32(50, -261234567, true);
    data.setInt32(54, 281234567, true);
    data.setUint16(60, 500, true);
    file[63] = 10;
    file[64] = 1;

    const parsed = parseFirmwareSession(file);
    const envelope = toTelemetryEnvelope(parsed, {
      backendSessionId: "backend-id",
      firmwareSessionId: 7,
    });
    expect(parsed.records).toHaveLength(2);
    expect(parsed.totalSteps).toBe(42);
    expect(envelope).toMatchObject({
      version: 1,
      session_id: "backend-id",
      firmware_session_id: "7",
      points: [
        {
          timestamp: "2025-06-15T15:06:40.250Z",
          accel_magnitude: 9.80665,
        },
        {
          timestamp: "2025-06-15T15:06:40.250Z",
          lat: -26.1234567,
          lng: 28.1234567,
          speed_mps: 5,
        },
      ],
    });
  });

  it("refuses API upload without a GPS/UTC anchor", () => {
    const file = new Uint8Array(32);
    const data = new DataView(file.buffer);
    data.setUint32(0, 0x53535031, true);
    file[4] = 2;
    expect(() => toTelemetryEnvelope(parseFirmwareSession(file))).toThrow(
      "no GPS/UTC time anchor",
    );
  });

  it("rejects truncated and unknown firmware data", () => {
    expect(() => parseStatus(new Uint8Array(7))).toThrow("8 bytes");
    expect(() => parseLiveSample(new Uint8Array([9]))).toThrow("Unknown");
    expect(() => parseFirmwareSession(new Uint8Array(31))).toThrow("shorter");
  });
});
