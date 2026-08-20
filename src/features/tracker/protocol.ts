export const TRACKER_NAME = "SportTracker";
export const TRACKER_SERVICE_UUID = "00000001-1234-5678-9ABC-DEF012345678";
export const STATUS_CHARACTERISTIC_UUID =
  "00000002-1234-5678-9ABC-DEF012345678";
export const SESSION_LIST_CHARACTERISTIC_UUID =
  "00000003-1234-5678-9ABC-DEF012345678";
export const SESSION_CONTROL_CHARACTERISTIC_UUID =
  "00000004-1234-5678-9ABC-DEF012345678";
export const SESSION_DATA_CHARACTERISTIC_UUID =
  "00000005-1234-5678-9ABC-DEF012345678";
export const AGPS_CHARACTERISTIC_UUID =
  "00000006-1234-5678-9ABC-DEF012345678";
export const LIVE_DATA_CHARACTERISTIC_UUID =
  "00000008-1234-5678-9ABC-DEF012345678";

export const SESSION_COMMAND = {
  start: new Uint8Array([0x01]),
  stop: new Uint8Array([0x02]),
  list: new Uint8Array([0x10]),
  download: (sessionId: number) =>
    new Uint8Array([0x11, sessionId & 0xff, (sessionId >>> 8) & 0xff]),
} as const;

export type TrackerStatus = {
  batteryPercent: number;
  gnssState: number;
  isRecording: boolean;
  firmwareSessionId: number | null;
};

export type PhoneReferenceLocation = {
  latitude: number;
  longitude: number;
  altitudeMeters: number;
  horizontalAccuracyMeters: number;
  unixEpochSeconds: number;
  timeUncertaintyMs: number;
};

export type ReferenceLocationResult = {
  requestId: number;
  code: number;
};

export type LiveImuSample = {
  kind: "imu";
  accelerationMg: { x: number; y: number; z: number };
  gyroscopeRaw: { x: number; y: number; z: number };
  timestampMs: number;
};

export type LiveGnssSample = {
  kind: "gnss";
  latitude: number;
  longitude: number;
  altitudeMeters: number;
  speedMps: number;
  timestampMs: number;
  satellites: number;
  valid: boolean;
};

export type LiveSample = LiveImuSample | LiveGnssSample;

export type StoredSessionInfo = {
  firmwareSessionId: number;
  recordCount: number;
  unixEpochSeconds: number;
  fileSizeBytes: number;
  /** Saturates at 0xFFFF; the downloaded session header carries the full count. */
  totalSteps: number;
};

export type SessionDownloadEvent =
  | { kind: "chunk"; bytes: Uint8Array }
  | { kind: "complete"; firmwareSessionId: number; totalBytes: number }
  | { kind: "error"; firmwareSessionId: number; code: number };

export type StoredImuRecord = {
  kind: "imu";
  accelerationMg: { x: number; y: number; z: number };
  gyroscopeRaw: { x: number; y: number; z: number };
  uptimeMs: number;
};

export type StoredGnssRecord = {
  kind: "gnss";
  latitude: number;
  longitude: number;
  altitudeMeters: number;
  speedMps: number;
  hdop: number;
  satellites: number;
  valid: boolean;
  /** The current firmware omits GNSS record time, so this is reconstructed. */
  approximateUptimeMs: number;
};

export type StoredRecord = StoredImuRecord | StoredGnssRecord;

export type ParsedFirmwareSession = {
  version: 2;
  startUptimeMs: number;
  unixEpochSeconds: number;
  totalSteps: number;
  records: StoredRecord[];
  byteLength: number;
};

export type TelemetryEnvelope = {
  version: 1;
  session_id?: string;
  firmware_session_id?: string;
  points: {
    timestamp: string;
    lat?: number;
    lng?: number;
    speed_mps?: number;
    accel_magnitude?: number;
  }[];
};

function view(bytes: Uint8Array) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

function requireLength(
  bytes: Uint8Array,
  expected: number,
  label: string,
) {
  if (bytes.byteLength !== expected) {
    throw new Error(`${label} must be ${expected} bytes; got ${bytes.byteLength}.`);
  }
}

function readUint64Le(data: DataView, offset: number) {
  const low = data.getUint32(offset, true);
  const high = data.getUint32(offset + 4, true);
  const value = low + high * 0x1_0000_0000;
  if (!Number.isSafeInteger(value)) {
    throw new Error("Firmware timestamp exceeds JavaScript's safe integer range.");
  }
  return value;
}

export function buildReferenceLocationRequest(
  requestId: number,
  reference: PhoneReferenceLocation,
) {
  if (!Number.isInteger(requestId) || requestId < 0 || requestId > 0xffff) {
    throw new Error("Reference location request ID must fit in 16 bits.");
  }
  if (!Number.isFinite(reference.latitude) ||
      reference.latitude < -90 ||
      reference.latitude > 90 ||
      !Number.isFinite(reference.longitude) ||
      reference.longitude < -180 ||
      reference.longitude > 180) {
    throw new Error("Reference location coordinates are invalid.");
  }

  const altitude = Math.round(reference.altitudeMeters);
  const accuracy = Math.ceil(reference.horizontalAccuracyMeters);
  const epoch = Math.floor(reference.unixEpochSeconds);
  const uncertainty = Math.ceil(reference.timeUncertaintyMs);
  if (!Number.isFinite(altitude) ||
      !Number.isFinite(accuracy) ||
      !Number.isFinite(epoch) ||
      !Number.isFinite(uncertainty) ||
      altitude < -0x8000 || altitude > 0x7fff ||
      accuracy < 1 || accuracy > 0xffff ||
      epoch < 1 || epoch > 0xffffffff ||
      uncertainty < 0 || uncertainty > 0xffff) {
    throw new Error("Reference location metadata is outside firmware limits.");
  }

  const bytes = new Uint8Array(23);
  const data = view(bytes);
  bytes[0] = 1;
  bytes[1] = 1;
  data.setUint16(2, requestId, true);
  data.setInt32(4, Math.round(reference.latitude * 1e7), true);
  data.setInt32(8, Math.round(reference.longitude * 1e7), true);
  data.setInt16(12, altitude, true);
  data.setUint16(14, accuracy, true);
  bytes[16] = 68;
  data.setUint32(17, epoch, true);
  data.setUint16(21, uncertainty, true);
  return bytes;
}

export function parseReferenceLocationResult(
  bytes: Uint8Array,
): ReferenceLocationResult {
  requireLength(bytes, 4, "Reference location result");
  if (bytes[0] !== 0x20) {
    throw new Error("Reference location result has an invalid subtype.");
  }
  return {
    requestId: view(bytes).getUint16(1, true),
    code: bytes[3],
  };
}

const GNSS_STATE_LABELS: Record<number, string> = {
  0: "Off",
  1: "Searching",
  2: "Fix",
  3: "Timeout",
};

export function gnssStateLabel(gnssState: number): string {
  return GNSS_STATE_LABELS[gnssState] ?? `Unknown (${gnssState})`;
}

export function parseStatus(bytes: Uint8Array): TrackerStatus {
  requireLength(bytes, 8, "Status");
  const data = view(bytes);
  const firmwareSessionId = data.getUint32(4, true);
  return {
    batteryPercent: bytes[0],
    gnssState: bytes[1],
    // Current firmware sends a boolean here even though older docs describe an enum.
    isRecording: bytes[2] !== 0,
    firmwareSessionId: firmwareSessionId === 0 ? null : firmwareSessionId,
  };
}

export function parseLiveSample(bytes: Uint8Array): LiveSample {
  const data = view(bytes);
  if (bytes[0] === 0x01) {
    requireLength(bytes, 21, "Live IMU sample");
    return {
      kind: "imu",
      accelerationMg: {
        x: data.getInt16(1, true),
        y: data.getInt16(3, true),
        z: data.getInt16(5, true),
      },
      gyroscopeRaw: {
        x: data.getInt16(7, true),
        y: data.getInt16(9, true),
        z: data.getInt16(11, true),
      },
      timestampMs: readUint64Le(data, 13),
    };
  }
  if (bytes[0] === 0x02) {
    // Firmware currently emits a 43-byte structure. Only the first 23 bytes
    // contain the documented GNSS fields, so tolerate future trailing fields.
    if (bytes.byteLength < 23) {
      throw new Error(`Live GNSS sample must be at least 23 bytes; got ${bytes.byteLength}.`);
    }
    return {
      kind: "gnss",
      latitude: data.getInt32(1, true) / 1e7,
      longitude: data.getInt32(5, true) / 1e7,
      altitudeMeters: data.getInt16(9, true) / 100,
      speedMps: data.getUint16(11, true) / 100,
      timestampMs: readUint64Le(data, 13),
      satellites: bytes[21],
      valid: bytes[22] !== 0,
    };
  }
  throw new Error(`Unknown live sample type 0x${(bytes[0] ?? 0).toString(16)}.`);
}

export function parseSessionListEntry(bytes: Uint8Array): StoredSessionInfo | null {
  if (bytes.byteLength === 1 && bytes[0] === 0x00) return null;
  requireLength(bytes, 15, "Session list entry");
  const data = view(bytes);
  return {
    firmwareSessionId: data.getUint16(0, true),
    recordCount: data.getUint32(2, true),
    unixEpochSeconds: data.getUint32(6, true),
    fileSizeBytes: data.getUint16(10, true),
    totalSteps: data.getUint16(12, true),
  };
}

export function parseSessionDownloadEvent(bytes: Uint8Array): SessionDownloadEvent {
  if (bytes[0] === 0x01) {
    if (bytes.byteLength < 2) throw new Error("Session data chunk is empty.");
    return { kind: "chunk", bytes: bytes.slice(1) };
  }
  if (bytes[0] === 0x00) {
    requireLength(bytes, 7, "Session download completion");
    const data = view(bytes);
    return {
      kind: "complete",
      firmwareSessionId: data.getUint16(1, true),
      totalBytes: data.getUint32(3, true),
    };
  }
  if (bytes[0] === 0xff) {
    requireLength(bytes, 4, "Session download error");
    const data = view(bytes);
    return {
      kind: "error",
      firmwareSessionId: data.getUint16(1, true),
      code: bytes[3],
    };
  }
  throw new Error(`Unknown session download event 0x${(bytes[0] ?? 0).toString(16)}.`);
}

export function parseFirmwareSession(bytes: Uint8Array): ParsedFirmwareSession {
  const headerSize = 32;
  const recordSize = 17;
  if (bytes.byteLength < headerSize) {
    throw new Error(`Session file is shorter than its ${headerSize}-byte header.`);
  }
  const data = view(bytes);
  if (data.getUint32(0, true) !== 0x53535031) {
    throw new Error("Session file has an invalid SSP magic value.");
  }
  if (bytes[4] !== 2) {
    throw new Error(`Unsupported firmware session version ${bytes[4]}.`);
  }
  if ((bytes.byteLength - headerSize) % recordSize !== 0) {
    throw new Error("Session file ends with a partial record.");
  }

  const startUptimeMs = data.getUint32(8, true);
  const records: StoredRecord[] = [];
  let lastUptimeMs = startUptimeMs;
  for (let offset = headerSize; offset < bytes.byteLength; offset += recordSize) {
    const type = bytes[offset];
    if (type === 0x01) {
      const record: StoredImuRecord = {
        kind: "imu",
        accelerationMg: {
          x: data.getInt16(offset + 1, true),
          y: data.getInt16(offset + 3, true),
          z: data.getInt16(offset + 5, true),
        },
        gyroscopeRaw: {
          x: data.getInt16(offset + 7, true),
          y: data.getInt16(offset + 9, true),
          z: data.getInt16(offset + 11, true),
        },
        uptimeMs: data.getUint32(offset + 13, true),
      };
      lastUptimeMs = record.uptimeMs;
      records.push(record);
    } else if (type === 0x02) {
      records.push({
        kind: "gnss",
        latitude: data.getInt32(offset + 1, true) / 1e7,
        longitude: data.getInt32(offset + 5, true) / 1e7,
        altitudeMeters: data.getInt16(offset + 9, true) / 100,
        speedMps: data.getUint16(offset + 11, true) / 100,
        hdop: bytes[offset + 13],
        satellites: bytes[offset + 14],
        valid: bytes[offset + 15] !== 0,
        approximateUptimeMs: lastUptimeMs,
      });
    } else {
      throw new Error(`Unknown stored record type 0x${type.toString(16)}.`);
    }
  }

  return {
    version: 2,
    startUptimeMs,
    unixEpochSeconds: data.getUint32(12, true),
    totalSteps: data.getUint32(16, true),
    records,
    byteLength: bytes.byteLength,
  };
}

function timestampForUptime(session: ParsedFirmwareSession, uptimeMs: number) {
  if (session.unixEpochSeconds === 0) {
    throw new Error(
      "This firmware session has no GPS/UTC time anchor and cannot be uploaded.",
    );
  }
  const elapsedMs = (uptimeMs - session.startUptimeMs) >>> 0;
  return new Date(session.unixEpochSeconds * 1000 + elapsedMs).toISOString();
}

export function toTelemetryEnvelope(
  session: ParsedFirmwareSession,
  options: { backendSessionId?: string; firmwareSessionId?: number } = {},
): TelemetryEnvelope {
  if (session.records.length > 100_000) {
    throw new Error("This session exceeds the API limit of 100,000 telemetry points.");
  }
  // Check this even for an empty session so an invalid file cannot be marked synced.
  if (session.unixEpochSeconds === 0) {
    throw new Error(
      "This firmware session has no GPS/UTC time anchor and cannot be uploaded.",
    );
  }
  const points: TelemetryEnvelope["points"] = [];
  for (const record of session.records) {
    if (record.kind === "imu") {
      const { x, y, z } = record.accelerationMg;
      points.push({
        timestamp: timestampForUptime(session, record.uptimeMs),
        accel_magnitude: Math.hypot(x, y, z) * 0.00980665,
      });
      continue;
    }
    if (record.valid) {
      points.push({
        timestamp: timestampForUptime(session, record.approximateUptimeMs),
        lat: record.latitude,
        lng: record.longitude,
        speed_mps: record.speedMps,
      });
    }
  }
  return {
    version: 1,
    ...(options.backendSessionId ? { session_id: options.backendSessionId } : {}),
    ...(options.firmwareSessionId !== undefined
      ? { firmware_session_id: String(options.firmwareSessionId) }
      : {}),
    points,
  };
}
