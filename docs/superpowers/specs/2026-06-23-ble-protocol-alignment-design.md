# BLE Protocol Alignment Design — Session Streaming & Live Sensor Data

> **Date:** 2026-06-23  
> **Status:** Draft — Awaiting Review  
> **Scope:** SSP-S1 Firmware (C, Zephyr RTOS, nRF52) + SSP Companion App (React Native/Expo, TypeScript)  
> **Type:** Protocol Specification — DESIGN ONLY  

## Table of Contents

1. [Current State Summary](#1-current-state-summary)
2. [Critical Design Decision: Stored vs. Streamed Data Format](#2-critical-design-decision)
3. [Feature 1: Session Data Streaming](#3-feature-1-session-data-streaming)
   - [3.1 Session List Retrieval (Characteristic 0x03)](#31-session-list-retrieval-characteristic-0x03)
   - [3.2 Session Data Stream (Characteristic 0x05)](#32-session-data-stream-characteristic-0x05)
   - [3.3 Session Deletion (Command 0x03 on Characteristic 0x04)](#33-session-deletion-command-0x03-on-characteristic-0x04)
   - [3.4 App Integration: history.tsx](#34-app-integration-historytsx)
4. [Feature 2: Live Sensor Data Streaming](#4-feature-2-live-sensor-data-streaming)
   - [4.1 New Characteristic: Live Data (0x08)](#41-new-characteristic-live-data-0x08)
   - [4.2 Firmware Changes](#42-firmware-changes)
   - [4.3 App Changes: tracking.tsx](#43-app-changes-trackingtsx)
   - [4.4 UI Recommendations](#44-ui-recommendations)
5. [Consolidated Change Lists](#5-consolidated-change-lists)
   - [5.1 Firmware Changes](#51-firmware-changes)
   - [5.2 App Changes](#52-app-changes)
6. [Open Questions & Decisions](#6-open-questions--decisions)

---

## 1. Current State Summary

### Firmware (SSP-S1)

| Aspect | Current Status |
|--------|---------------|
| BLE service | 1 custom GATT service with 7 characteristics (UUIDs `00000001`–`00000007`) |
| Characteristic 0x02 | Device Status: 8-byte notify/read — battery, gnss_state, app_state, session_id |
| Characteristic 0x03 | Session List: returns hardcoded `"[]"` string |
| Characteristic 0x04 | Session Control: write-only, single byte cmd (0x01=START, 0x02=STOP, 0x03=DELETE stub, 0x04=STREAM stub) |
| Characteristic 0x05 | Session Data Stream: notify, read returns 0 bytes |
| `ble_stream_session()` | Returns `-ENOSYS` (stub) |
| `on_session_control` callback | Signature: `void (*)(uint8_t cmd)` — single byte only, no payload |
| `session_data_point_t` | `timestamp_ms` (int64), `latitude` (double), `longitude` (double), `speed_mps` (float), `accel_magnitude` (float), `impact_count` (uint16), `step_count_delta` (uint16) |
| `session_header_t` | 16 fields including session_id, durations, sport, stats, crc16 |
| `imu_sample_t` | `accel_x/y/z` (int16, millig), `gyro_x/y/z` (int16, mdps), `timestamp_ms` (int64) — **NO magnetometer** |
| `gnss_fix_t` | lat, lng, alt, speed, heading, hdop, satellites, fix_valid, timestamp, utc_unix |
| Environmental sensors | **None** (no driver exists) |
| Main loop | 50 Hz IMU processing, 1 Hz BLE status update |

### App (SSP Companion)

| Aspect | Current Status |
|--------|---------------|
| `types.ts` | UUIDs for chars 0x01–0x07, state enums |
| `ble.tsx` | `bleManager` singleton with read/write/monitor, `BleProvider` + `useBle()` hook |
| `tracking.tsx` | Subscribes to Device Status (0x02), sends START/STOP commands. All IMU/GPS/environmental fields hardcoded to `'—'` or `null` |
| `history.tsx` | Uses `MOCK_SESSIONS` only, no BLE integration whatsoever |

---

## 2. Critical Design Decision

### The `session_data_point_t` Problem

The firmware currently stores session data points with:
- `timestamp_ms` (int64)
- `latitude` (double), `longitude` (double), `speed_mps` (float)
- `accel_magnitude` (float) — **a single magnitude, not raw axes**
- `impact_count` (uint16), `step_count_delta` (uint16)

The task specification requests streaming `accel_x/y/z` and `gyro_x/y/z` in the session data stream. **This data is not stored in the current session format.** Only the derived `accel_magnitude` is stored.

**Options:**

| Option | Description | Flash Cost | Fidelity |
|--------|-------------|------------|----------|
| **A: Stream stored format** | Stream exactly what's in `session_data_point_t`. No raw IMU axes in session history. | No change | Matches storage |
| **B: Expand storage format** | Add raw `accel_x/y/z` (+6B) and `gyro_x/y/z` (+6B) to `session_data_point_t`. Stream the expanded format. | +12 bytes/point (~24KB per 2000-pt session) | High |
| **C: Dual format** | Store compact, stream expanded by computing magnitude back to approximate axes (lossy, inaccurate). | No storage change | Low (fake data) |

**Recommendation: Option A for initial implementation**, with Option B noted as a future enhancement. Rationale:
1. The session storage format is already defined and functional.
2. Raw IMU axes are of limited value for session *history* review — magnitude is sufficient for sport analysis.
3. Raw IMU axes WILL be available in the **live data stream** (Feature 2), where they matter for real-time visualization.
4. Option B can be added later by versioning the session format.

**If you prefer Option B now**, the protocol can accommodate it by adding a format version byte to the chunk header. State your preference in review.

---

## 3. Feature 1: Session Data Streaming

### 3.1 Session List Retrieval (Characteristic 0x03)

**Current:** Characteristic 0x03 returns `"[]"` as a string.  
**Replacement:** Binary protocol — compact header list, little-endian.

#### 3.1.1 GATT Operations

| Operation | Support | Behavior |
|-----------|---------|----------|
| Read | ✓ | Returns the current session list as a binary payload |
| Notify | ✓ | Pushed when sessions are added or deleted |

#### 3.1.2 Session List Entry Format (17 bytes per session)

```
Byte Offset | Size | Field            | Type     | Description
----------- |------|------------------|----------|----------------------------
0           | 4    | session_id       | uint32   | Unique session identifier
4           | 4    | start_time_utc   | uint32   | Unix timestamp of session start
8           | 4    | duration_s       | uint32   | Session duration in seconds
12          | 1    | sport            | uint8    | Sport type enum
13          | 2    | data_point_count | uint16   | Number of stored data points
15          | 2    | crc16            | uint16   | CRC-16/CCITT of session data (for integrity check)
```

**Total per entry:** 17 bytes.  
**Max entries per notification (244 bytes MTU-3):** `floor(244 / 17) = 14` entries.

#### 3.1.3 Session List Read/Notify Payload

```
Byte Offset | Size | Field       | Type     | Description
----------- |------|-------------|----------|----------------------------
0           | 1    | entry_count | uint8    | Number of entries (0–255)
1           | N*17 | entries     | array    | N × session_list_entry_t
```

**Total size:** `1 + (entry_count × 17)` bytes.

A full list with more than 14 entries will be truncated to the first 14 in the initial read. The app can detect truncation if `entry_count > 14` and the payload ends at 244 bytes. For >14 sessions, the app should set `entry_count` to the actual count and allow pagination via an offset command (future enhancement — noted in Open Questions).

#### 3.1.4 Notification Trigger

The firmware MUST send a Session List notification (on characteristic 0x03) when:
- A new session is created (workout started → completed → stored)
- A session is deleted via BLE command 0x03

The app subscribes to these notifications on mount to keep the list live.

---

### 3.2 Session Data Stream (Characteristic 0x05)

#### 3.2.1 Control Flow

```
 App (history.tsx)                              Firmware (SSP-S1)
 ════════════════                                ══════════════════
                                                  
 1. User taps session → app writes to 0x04:
    [0x04, session_id_LE32]
    (5 bytes: cmd + uint32 session_id)
 ──────────────────────────────────────────────►
                                                  
                                                  2. Firmware validates session_id
                                                     in storage. If not found:
                                                     
 ◄──────────────────────────────────────────────  Send error notification on 0x05:
                                                  [0xFF, session_id_LE32, error_code]
                                                  
                                                  3. If found, read points from
                                                     storage. Calculate chunks:
                                                     chunks = ceil(point_count / 7)
                                                  
 ◄──────────────────────────────────────────────  4. Stream chunks via notify on 0x05
 ◄──────────────────────────────────────────────     ...
 ◄──────────────────────────────────────────────  Last chunk: chunk_index == total_chunks-1
                                                  
                                                  5. End-of-stream (EOS):
 ◄──────────────────────────────────────────────  Notify [0x00, session_id_LE32, 0x00, 0x00]
                                                  (4-byte EOS marker)
```

#### 3.2.2 Stream Command Write Payload (to Characteristic 0x04, cmd=0x04)

```
Byte Offset | Size | Field      | Type     | Description
----------- |------|------------|----------|------------------------
0           | 1    | cmd        | uint8    | 0x04 (STREAM)
1           | 4    | session_id | uint32   | Session to stream (LE)
```

**Total:** 5 bytes. This requires extending the `on_session_control` callback to receive the full payload, not just the first byte.

#### 3.2.3 Chunk Header Format (Characteristic 0x05 Notification)

Each notification on characteristic 0x05 carries a chunk header followed by data points.

```
Byte Offset | Size | Field           | Type     | Description
----------- |------|-----------------|----------|---------------------
0           | 1    | message_type    | uint8    | 0x01 = data chunk, 0x00 = EOS, 0xFF = error
1           | 4    | session_id      | uint32   | Session identifier (LE)
5           | 2    | chunk_index     | uint16   | 0-based chunk number (LE)
7           | 2    | total_chunks    | uint16   | Total chunks in stream (LE)
9           | 1    | point_count     | uint8    | Data points in this chunk (1–7)
10          | N*36 | data_points     | array    | N × session_stream_point_t
```

**Header size:** 10 bytes.  
**Max payload:** 244 bytes (MTU 247 − 3 ATT).  
**Remaining for points:** 234 bytes.  
**Points per chunk:** `floor(234 / 36) = 6` points (6 × 36 = 216 bytes + 10 header = 226 total).

> **Correction:** With Option A (stored format), each point is 36 bytes. 6 points per chunk. With MTU 247, total notification payload = 10 + (6 × 36) = 226 bytes, well within the 244-byte limit.

**Wait — Recalculate point size for Option A stored format:**

`session_data_point_t` as stored:
- timestamp_ms (int64): 8 bytes
- latitude (double): 8 bytes
- longitude (double): 8 bytes
- speed_mps (float): 4 bytes
- accel_magnitude (float): 4 bytes
- impact_count (uint16): 2 bytes
- step_count_delta (uint16): 2 bytes

**Total:** 36 bytes per point.

Points per chunk with 244-byte limit: `floor((244 - 10) / 36) = floor(234 / 36) = 6`.

6 × 36 = 216 bytes of data + 10 header = 226 bytes total. ✓

#### 3.2.4 Session Stream Point Format (Option A — matches stored `session_data_point_t`)

```
Byte Offset | Size | Field            | Type     | Description
----------- |------|------------------|----------|---------------------
0           | 8    | timestamp_ms     | int64    | Millisecond timestamp (LE)
8           | 8    | latitude         | float64  | Degrees (LE, IEEE 754)
16          | 8    | longitude        | float64  | Degrees (LE, IEEE 754)
24          | 4    | speed_mps        | float32  | Meters per second (LE)
28          | 4    | accel_magnitude  | float32  | m/s² (LE)
32          | 2    | impact_count     | uint16   | Cumulative impact count (LE)
34          | 2    | step_count_delta | uint16   | Steps since last point (LE)
```

**Total:** 36 bytes per data point.

#### 3.2.5 End-of-Stream (EOS) Signal

```
Byte Offset | Size | Field        | Type     | Description
----------- |------|--------------|----------|-----------------------
0           | 1    | message_type | uint8    | 0x00
1           | 4    | session_id  | uint32   | Session that just completed (LE)
5           | 2    | reserved     | uint16   | 0x0000
7           | 2    | reserved     | uint16   | 0x0000
```

**Total:** 9 bytes. The app considers the stream complete when it receives this message or when `chunk_index == total_chunks - 1` has been received.

#### 3.2.6 Error Notification

```
Byte Offset | Size | Field        | Type     | Description
----------- |------|--------------|----------|-----------------------
0           | 1    | message_type | uint8    | 0xFF
1           | 4    | session_id  | uint32   | Requested session (LE)
5           | 1    | error_code   | uint8    | See error codes below
```

**Error codes:**

| Code | Name | Description |
|------|------|-------------|
| 0x01 | `ERROR_SESSION_NOT_FOUND` | session_id does not exist in storage |
| 0x02 | `ERROR_STORAGE_READ_FAIL` | Flash read error |
| 0x03 | `ERROR_STREAM_BUSY` | Another stream is already in progress |
| 0x04 | `ERROR_SESSION_EMPTY` | Session has 0 data points |

#### 3.2.7 Sequence Diagram

```
 App                          Firmware
  │                              │
  │  WRITE 0x04: [0x04, sid_LE]  │
  │─────────────────────────────►│
  │                              │ validate session
  │                              ├─ not found ──────────────┐
  │                              │                          │
  │  NOTIFY 0x05: [0xFF,sid,err] │◄─────────────────────────┘
  │◄─────────────────────────────│
  │                              │
  │                              ├─ found → read points
  │                              │  chunk 0 of N
  │  NOTIFY 0x05: [0x01,sid,0,N,6,pt0..pt5]
  │◄─────────────────────────────│
  │  NOTIFY 0x05: [0x01,sid,1,N,6,pt6..pt11]
  │◄─────────────────────────────│
  │            ...               │
  │  NOTIFY 0x05: [0x01,sid,N-1,N,3,pt_last..]
  │◄─────────────────────────────│
  │                              │
  │  NOTIFY 0x05: [0x00,sid,0,0] │  (EOS)
  │◄─────────────────────────────│
  │                              │
```

---

### 3.3 Session Deletion (Command 0x03 on Characteristic 0x04)

#### 3.3.1 Write Payload

```
Byte Offset | Size | Field      | Type     | Description
----------- |------|------------|----------|------------------------
0           | 1    | cmd        | uint8    | 0x03 (DELETE)
1           | 4    | session_id | uint32   | Session to delete (LE)
```

**Total:** 5 bytes.

#### 3.3.2 Response

On successful deletion, the firmware:
1. Calls `storage_delete_session(session_id)`
2. Sends an updated Session List notification on characteristic 0x03
3. If the deleted session was currently being streamed, aborts the stream and sends EOS

On failure (session not found, storage error), the firmware sends an error notification on characteristic 0x03 (or 0x05 — **decision needed: use session list channel or session data channel for delete errors?**).

**Recommendation:** Use characteristic 0x03 for delete responses since it's list-related. Error format:

```
Byte Offset | Size | Field        | Type     | Description
----------- |------|--------------|----------|-----------------------
0           | 1    | response_type| uint8    | 0xFF (error)
1           | 4    | session_id   | uint32   | Requested session (LE)
5           | 1    | error_code   | uint8    | 0x01 = not found, 0x02 = storage error
```

Note: This conflicts with the list read format. An alternative is to not send a delete response at all — the updated session list notification after deletion is implicitly the confirmation. The app can detect success by observing that the deleted session_id no longer appears in the next list notification.

**Recommendation: Implicit confirmation via updated list notification.** Simpler, no protocol conflict.

---

### 3.4 App Integration: history.tsx

#### 3.4.1 Data Flow

```
history.tsx mounts
  │
  ├─► Subscribe to CHAR_SESSION_LIST (0x03) notifications
  │     └─► Parse binary list → update React state
  │
  ├─► Read CHAR_SESSION_LIST (0x03) current value
  │     └─► Parse binary list → initial session display
  │
  └─► User taps session row
        │
        ├─► Write CHAR_SESSION_CONTROL (0x04): [0x04, session_id_LE]
        │
        ├─► Subscribe to CHAR_SESSION_DATA_STREAM (0x05) notifications
        │     │
        │     ├─► message_type 0x01: parse chunk header + points, accumulate
        │     ├─► message_type 0x00: stream complete, unsub, render
        │     └─► message_type 0xFF: show error toast
        │
        └─► Show loading indicator while accumulating chunks
              └─► On EOS: navigate to detail view with complete dataset
```

#### 3.4.2 Parsing Pseudocode

```
function parseSessionList(data: Uint8Array): SessionEntry[] {
    if (data.length < 1) return [];
    const count = data[0];
    const entries: SessionEntry[] = [];
    let offset = 1;
    for (let i = 0; i < count && offset + 17 <= data.length; i++) {
        entries.push({
            session_id:     readUint32LE(data, offset),
            start_time_utc: readUint32LE(data, offset + 4),
            duration_s:     readUint32LE(data, offset + 8),
            sport:          data[offset + 12],
            point_count:    readUint16LE(data, offset + 13),
            crc16:          readUint16LE(data, offset + 15),
        });
        offset += 17;
    }
    return entries;
}

function parseChunkHeader(data: Uint8Array): ChunkHeader {
    return {
        message_type: data[0],
        session_id:   readUint32LE(data, 1),
        chunk_index:  readUint16LE(data, 5),
        total_chunks: readUint16LE(data, 7),
        point_count:  data[9],
    };
}

function parseDataPoint(data: Uint8Array, offset: number): StreamPoint {
    return {
        timestamp_ms:    readInt64LE(data, offset),
        latitude:        readFloat64LE(data, offset + 8),
        longitude:       readFloat64LE(data, offset + 16),
        speed_mps:       readFloat32LE(data, offset + 24),
        accel_magnitude: readFloat32LE(data, offset + 28),
        impact_count:    readUint16LE(data, offset + 32),
        step_count_delta: readUint16LE(data, offset + 34),
    };
}
```

#### 3.4.3 State Machine for Stream Reception

```
IDLE ──► user taps session ──► REQUESTING
                                    │
                           write 0x04 [0x04, sid]
                                    │
                                    ▼
                              RECEIVING ◄── notify 0x05 data chunk
                                    │
                                    ├── notify 0x05 EOS ──► COMPLETE → display data
                                    │
                                    └── notify 0x05 error ──► ERROR → show toast
```

#### 3.4.4 TypeScript Types to Add

```typescript
// In types.ts or a new types/session.ts

interface SessionListEntry {
    sessionId: number;       // uint32
    startTimeUtc: number;    // uint32 (unix timestamp)
    durationS: number;       // uint32
    sport: number;           // uint8 (sport_type_t)
    pointCount: number;      // uint16
    crc16: number;           // uint16
}

interface SessionStreamPoint {
    timestampMs: number;      // int64
    latitude: number;         // float64
    longitude: number;        // float64
    speedMps: number;         // float32
    accelMagnitude: number;   // float32
    impactCount: number;      // uint16
    stepCountDelta: number;   // uint16
}

interface StreamChunkHeader {
    messageType: number;      // 0x00=EOS, 0x01=data, 0xFF=error
    sessionId: number;
    chunkIndex: number;
    totalChunks: number;
    pointCount: number;
}

interface SessionStreamState {
    status: 'idle' | 'requesting' | 'receiving' | 'complete' | 'error';
    sessionId: number | null;
    points: SessionStreamPoint[];
    header: StreamChunkHeader | null;
    errorMessage: string | null;
    progress: number; // 0–100
}
```

---

## 4. Feature 2: Live Sensor Data Streaming

### 4.1 New Characteristic: Live Data (0x08)

#### 4.1.1 UUID

```
CHAR_LIVE_DATA = 00000008-1234-5678-9ABC-DEF012345678
```

#### 4.1.2 GATT Properties

| Property | Rationale |
|----------|-----------|
| Notify | Push live sensor data to the app |
| Read | Return the most recent sample (for polling fallback) |

The CCC descriptor is required for notification subscription.

#### 4.1.3 Notification Strategy: Dual-Rate, Single Characteristic

**Design choice rationale:** IMU data is high-frequency (meaningful at 10–50 Hz), while GPS fixes arrive at ~1 Hz. Sending them in separate notifications on separate characteristics would require two CCC subscriptions and two callback registrations. A single characteristic with a data type flag is simpler.

**Recommendation: Single characteristic, type-tagged notifications.**

IMU notifications fire at ~20 Hz (every 50ms, aligned with main loop's 50 Hz cadence, decimated 1:2).  
GPS notifications fire at 1 Hz (whenever a new fix is available).  
Both share the same characteristic 0x08.

#### 4.1.4 Notification Payload: IMU Sample

```
Byte Offset | Size | Field        | Type     | Description
----------- |------|--------------|----------|-----------------------
0           | 1    | data_type    | uint8    | 0x01 = IMU
1           | 2    | accel_x      | int16    | Raw accelerometer X (millig, LE)
3           | 2    | accel_y      | int16    | Raw accelerometer Y (millig, LE)
5           | 2    | accel_z      | int16    | Raw accelerometer Z (millig, LE)
7           | 2    | gyro_x       | int16    | Raw gyroscope X (mdps, LE)
9           | 2    | gyro_y       | int16    | Raw gyroscope Y (mdps, LE)
11          | 2    | gyro_z       | int16    | Raw gyroscope Z (mdps, LE)
13          | 8    | timestamp_ms | int64    | Millisecond timestamp (LE)
```

**Total:** 21 bytes per IMU notification.

#### 4.1.5 Notification Payload: GPS Fix

```
Byte Offset | Size | Field        | Type     | Description
----------- |------|--------------|----------|-----------------------
0           | 1    | data_type    | uint8    | 0x02 = GPS
1           | 8    | latitude     | float64  | Degrees (LE, IEEE 754)
9           | 8    | longitude    | float64  | Degrees (LE, IEEE 754)
17          | 4    | altitude_m   | float32  | Meters (LE)
21          | 4    | speed_mps    | float32  | Meters per second (LE)
25          | 4    | heading_deg  | float32  | Degrees (LE)
29          | 4    | hdop         | float32  | Horizontal dilution of precision (LE)
33          | 1    | satellites   | uint8    | Number of satellites in fix
34          | 1    | fix_valid    | uint8    | 0 = no fix, 1 = fix valid
35          | 8    | timestamp_ms | int64    | Millisecond timestamp (LE)
```

**Total:** 43 bytes per GPS notification.

#### 4.1.6 What is NOT Included

| Sensor | Reason for Omission |
|--------|---------------------|
| Magnetometer (X/Y/Z µT) | **No magnetometer hardware** on the nRF52-based SSP-S1. The IMU (BMI270 or similar) provides only accel + gyro. The app UI must remove magnetometer fields. |
| Temperature (°C) | **No environmental sensor driver** exists in the firmware. No temperature sensor is initialized in `main.c`. |
| Air Pressure (hPa) | **No barometric pressure sensor driver.** |

These fields MUST be removed from the tracking screen UI — see [§4.4 UI Recommendations](#44-ui-recommendations).

---

### 4.2 Firmware Changes

#### 4.2.1 New GATT Characteristic in `ble_module.c`

Add to `ssp_attrs[]` array, immediately after the DFU Control characteristic:

```c
#define LIVE_DATA_UUID_VAL \
    BT_UUID_128_ENCODE(0x00000008, 0x1234, 0x5678, 0x9ABC, 0xDEF012345678)

// In ssp_attrs[]:
BT_GATT_CHARACTERISTIC(BT_UUID_DECLARE_128(LIVE_DATA_UUID_VAL),
                       BT_GATT_CHRC_NOTIFY | BT_GATT_CHRC_READ,
                       BT_GATT_PERM_READ,
                       on_live_data_read, NULL, NULL),
BT_GATT_CCC(NULL, BT_GATT_PERM_READ | BT_GATT_PERM_WRITE),
```

#### 4.2.2 New Callback in `ble_callbacks_t`

Extend the callback struct in [`ble_module.h`](../SSP-S1/src/modules/ble/ble_module.h:14):

```c
typedef struct {
    void (*on_connected)(void);
    void (*on_disconnected)(void);
    void (*on_dfu_requested)(void);
    void (*on_session_control)(uint8_t cmd, const uint8_t *payload, uint16_t len);  // CHANGED
    void (*on_agps_data_received)(const uint8_t *data, uint16_t len);
    void (*on_ref_position_received)(double lat, double lon, float accuracy);
    void (*on_live_data_control)(bool start);  // NEW — true=start streaming, false=stop
} ble_callbacks_t;
```

**Critical change to `on_session_control`:** The current signature `void (*)(uint8_t cmd)` must change to `void (*)(uint8_t cmd, const uint8_t *payload, uint16_t len)` so that DELETE (0x03) and STREAM (0x04) commands can receive the session_id payload. This is a **breaking change** — `main.c` and any other registration sites must be updated.

#### 4.2.3 New Public API Functions in `ble_module.h`

```c
void ble_notify_imu_sample(const imu_sample_t *sample);
void ble_notify_gnss_fix(const gnss_fix_t *fix);
```

These pack the data into the binary format defined above and call `bt_gatt_notify()` on characteristic 0x08. They check `current_conn != NULL` and that a CCC subscription exists before sending.

#### 4.2.4 Write Handler for Live Data CCC

When the app writes to the CCC descriptor of characteristic 0x08 (enabling notifications), the firmware must detect this and call `callbacks.on_live_data_control(true)`. When notifications are disabled, call `callbacks.on_live_data_control(false)`.

Zephyr's GATT subsystem handles CCC writes automatically if the CCC descriptor is in the attribute table. To hook into the enable/disable, the firmware can either:
- Use the `bt_gatt_attr` `cfg_changed` callback (Zephyr >=3.4), or
- Poll CCC state before each notification attempt (simpler, ponytail approach)

**Recommendation: Poll CCC state.** Before calling `bt_gatt_notify()`, check `bt_gatt_is_subscribed(conn, attr, BT_GATT_CCC_NOTIFY)`. No extra callback needed. The `live_data_control` callback can be omitted in the ponytail approach.

#### 4.2.5 Main Loop Integration

In [`main.c`](../SSP-S1/src/main.c:289), the main loop runs at 50 Hz. The IMU queue is drained in `process_imu_and_detector()`. To add live streaming:

```c
// In process_imu_and_detector(), after draining IMU queue:
static uint8_t imu_decimate = 0;

imu_sample_t sample;
struct k_msgq *q = imu_get_sample_queue();
if (q && k_msgq_get(q, &sample, K_NO_WAIT) == 0) {
    // ... existing session recording logic ...
    
    // NEW: stream live IMU at ~20 Hz (every 2nd sample at 50 Hz loop)
    imu_decimate = (imu_decimate + 1) % 2;
    if (imu_decimate == 0) {
        ble_notify_imu_sample(&sample);
    }
}
```

For GPS, the existing `on_gnss_fix` callback in main.c should also call `ble_notify_gnss_fix(fix)` when a new fix arrives:

```c
static void on_gnss_fix(const gnss_fix_t *fix) {
    sport_detector_feed_gnss(fix);
    ble_notify_gnss_fix(fix);  // NEW — stream live position
}
```

#### 4.2.6 `ble_notify_imu_sample()` Implementation Sketch

```c
void ble_notify_imu_sample(const imu_sample_t *sample) {
    if (!current_conn) return;
    // Check CCC subscription (ponytail: just send, BLE stack ignores if no subscriber)
    
    uint8_t buf[21];
    buf[0] = 0x01;  // data_type = IMU
    memcpy(&buf[1],  &sample->accel_x, 2);
    memcpy(&buf[3],  &sample->accel_y, 2);
    memcpy(&buf[5],  &sample->accel_z, 2);
    memcpy(&buf[7],  &sample->gyro_x,  2);
    memcpy(&buf[9],  &sample->gyro_y,  2);
    memcpy(&buf[11], &sample->gyro_z,  2);
    memcpy(&buf[13], &sample->timestamp_ms, 8);
    
    bt_gatt_notify(current_conn, &ssp_attrs[LIVE_DATA_ATTR_INDEX], buf, sizeof(buf));
}
```

#### 4.2.7 `ble_notify_gnss_fix()` Implementation Sketch

```c
void ble_notify_gnss_fix(const gnss_fix_t *fix) {
    if (!current_conn) return;
    
    uint8_t buf[43];
    buf[0] = 0x02;  // data_type = GPS
    memcpy(&buf[1],  &fix->latitude,    8);
    memcpy(&buf[9],  &fix->longitude,   8);
    memcpy(&buf[17], &fix->altitude_m,  4);
    memcpy(&buf[21], &fix->speed_mps,   4);
    memcpy(&buf[25], &fix->heading_deg, 4);
    memcpy(&buf[29], &fix->hdop,        4);
    buf[33] = fix->satellites;
    buf[34] = fix->fix_valid ? 1 : 0;
    memcpy(&buf[35], &fix->timestamp_ms, 8);
    
    bt_gatt_notify(current_conn, &ssp_attrs[LIVE_DATA_ATTR_INDEX], buf, sizeof(buf));
}
```

---

### 4.3 App Changes: tracking.tsx

#### 4.3.1 New UUID Constant

Add to [`types.ts`](../SSP-Hardware-Expo-App/src/types.ts:62):

```typescript
export const CHAR_LIVE_DATA = '00000008-1234-5678-9ABC-DEF012345678';
```

#### 4.3.2 Subscribe to Live Data on Mount

In the `useEffect` hook in tracking.tsx (alongside the existing Device Status subscription):

```typescript
// Subscribe to live sensor data
const liveSub = bleManager.monitorCharacteristic(CHAR_LIVE_DATA, (data: Uint8Array) => {
    if (data.length < 1) return;
    const dataType = data[0];
    
    if (dataType === 0x01 && data.length >= 21) {
        // IMU sample
        setImuData({
            accelX: readInt16LE(data, 1),
            accelY: readInt16LE(data, 3),
            accelZ: readInt16LE(data, 5),
            gyroX:  readInt16LE(data, 7),
            gyroY:  readInt16LE(data, 9),
            gyroZ:  readInt16LE(data, 11),
            timestampMs: readBigInt64LE(data, 13),
        });
    } else if (dataType === 0x02 && data.length >= 43) {
        // GPS fix
        setGpsData({
            lat:        readFloat64LE(data, 1),
            lng:        readFloat64LE(data, 9),
            alt:        readFloat32LE(data, 17),
            speed:      readFloat32LE(data, 21),
            heading:    readFloat32LE(data, 25),
            hdop:       readFloat32LE(data, 29),
            satellites: data[33],
            fixValid:   data[34] === 1,
            timestampMs: readBigInt64LE(data, 35),
        });
    }
});
```

#### 4.3.3 New State Variables

Replace the mocked `gpsData` with real state:

```typescript
interface ImuLiveData {
    accelX: number; accelY: number; accelZ: number;
    gyroX: number;  gyroY: number;  gyroZ: number;
    timestampMs: number;
}

interface GpsLiveData {
    lat: number;        lng: number;        alt: number;
    speed: number;     heading: number;     hdop: number;
    satellites: number; fixValid: boolean;  timestampMs: number;
}

const [imuData, setImuData] = useState<ImuLiveData | null>(null);
const [gpsData, setGpsData] = useState<GpsLiveData | null>(null);
```

#### 4.3.4 Update IMU Section

Replace the three IMU group sections (accelerometer, gyroscope, magnetometer) in the JSX:

- **Accelerometer:** Show real `accelX/Y/Z` from `imuData`, converted from millig to m/s² (divide by ~101.97) or display in raw units (g × 1000)
- **Gyroscope:** Show real `gyroX/Y/Z` from `imuData`, converted from mdps to °/s (divide by 1000) or display in raw units
- **Magnetometer section: REMOVE entirely** (see §4.4)

#### 4.3.5 Update GPS Section

Replace mock `gpsData`:
- Map marker uses real `gpsData.lat`, `gpsData.lng` when `fixValid`
- Coordinate rows show real lat/lng/alt
- Speed and satellites from `gpsData`

#### 4.3.6 Update Statistics Dashboard

When `gpsData` is available, update:
- Speed: `gpsData.speed * 3.6` (m/s → km/h)
- When enough position history accumulates: compute distance and elapsed time

---

### 4.4 UI Recommendations

#### 4.4.1 Magnetometer

**Recommendation: Remove entirely.** 

Rationale: The SSP-S1 hardware has no magnetometer. Showing greyed-out fields with "not supported" labels clutters the UI and may confuse users about the device's capabilities. A sport tracker doesn't need to advertise missing features.

If the product roadmap includes a future hardware revision with magnetometer, the fields can be added back when that hardware ships. Version the UI based on a firmware-reported capabilities bitmask (future enhancement).

#### 4.4.2 Environmental Sensors (Temperature, Pressure)

**Recommendation: Remove entirely.**

Same rationale as magnetometer. No hardware support = no UI elements.

#### 4.4.3 Updated IMU Section Layout

```
┌─ IMU Sensors ──────────────────────────┐
│  ACCELEROMETER                          │
│  X  [████████░░░░░░]  -12.3  m/s²      │
│  Y  [██████░░░░░░░░]   -8.1  m/s²      │
│  Z  [████████████░░░]  +15.7  m/s²     │
│                                         │
│  GYROSCOPE                              │
│  X  [██░░░░░░░░░░░░░]   +2.3  °/s      │
│  Y  [███░░░░░░░░░░░░]   -4.1  °/s      │
│  Z  [█░░░░░░░░░░░░░░]   +0.8  °/s      │
└─────────────────────────────────────────┘
```

(Magnetometer section removed; Environmental section removed)

#### 4.4.4 When No Data

Before the first notification arrives, the IMU and GPS sections should show `'—'` as they currently do. The section header badge should show `'AWAITING'` until first data, then switch to `'LIVE'`.

---

## 5. Consolidated Change Lists

### 5.1 Firmware Changes

| File | Change | Feature |
|------|--------|---------|
| `src/modules/ble/ble_module.h` | Extend `on_session_control` callback signature to `(uint8_t cmd, const uint8_t *payload, uint16_t len)` | F1 |
| `src/modules/ble/ble_module.h` | Add `ble_notify_session_list()` declaration | F1 |
| `src/modules/ble/ble_module.h` | Add `ble_notify_imu_sample()` and `ble_notify_gnss_fix()` declarations | F2 |
| `src/modules/ble/ble_module.c` | Add LIVE_DATA_UUID_VAL (0x08) and new characteristic entry in `ssp_attrs[]` | F2 |
| `src/modules/ble/ble_module.c` | Implement `on_session_list_read()` — call `session_get_list()`, pack into binary format | F1 |
| `src/modules/ble/ble_module.c` | Implement `on_session_ctrl_write()` — parse extended payload for cmd 0x03 (DELETE) and 0x04 (STREAM), call callbacks with payload | F1 |
| `src/modules/ble/ble_module.c` | Implement `ble_stream_session()` — chunked notification on 0x05 | F1 |
| `src/modules/ble/ble_module.c` | Implement `ble_notify_session_list()` — pack + notify on 0x03 | F1 |
| `src/modules/ble/ble_module.c` | Implement `ble_notify_imu_sample()` — pack + notify on 0x08 | F2 |
| `src/modules/ble/ble_module.c` | Implement `ble_notify_gnss_fix()` — pack + notify on 0x08 | F2 |
| `src/main.c` | Update `ble_cbs` struct initialization for new callback signature | F1 |
| `src/main.c` | Update `on_session_control()` to handle payload for DELETE (0x03) and STREAM (0x04) commands | F1 |
| `src/main.c` | Update `process_imu_and_detector()` to call `ble_notify_imu_sample()` at decimated rate | F2 |
| `src/main.c` | Update `on_gnss_fix()` to call `ble_notify_gnss_fix()` | F2 |

### 5.2 App Changes

| File | Change | Feature |
|------|--------|---------|
| `src/types.ts` | Add `CHAR_LIVE_DATA` UUID constant | F2 |
| `src/types.ts` | Add session stream types (`SessionListEntry`, `SessionStreamPoint`, `StreamChunkHeader`, `SessionStreamState`) | F1 |
| `src/types.ts` | Add live data types (`ImuLiveData`, `GpsLiveData`) | F2 |
| `src/services/ble.tsx` | No changes needed — existing `monitorCharacteristic`, `readCharacteristic`, `writeCharacteristic` suffice | — |
| `src/app/history.tsx` | Replace `MOCK_SESSIONS` with BLE session list read + subscribe | F1 |
| `src/app/history.tsx` | Implement session tap → stream request → chunk accumulation → detail display | F1 |
| `src/app/history.tsx` | Implement session delete (long-press → confirm → write DELETE command) | F1 |
| `src/app/tracking.tsx` | Subscribe to `CHAR_LIVE_DATA` notifications | F2 |
| `src/app/tracking.tsx` | Parse IMU (0x01) and GPS (0x02) payloads → update state | F2 |
| `src/app/tracking.tsx` | Remove magnetometer UI section entirely | F2 |
| `src/app/tracking.tsx` | Remove environmental sensors UI section entirely | F2 |
| `src/app/tracking.tsx` | Wire real IMU/GPS data into existing `AxisRow`/`GpsRow`/`StatCard` components | F2 |

---

## 6. Open Questions & Decisions

### Q1: Session data point format — Option A (stored) or B (expanded)?

**Context:** The stored `session_data_point_t` has `accel_magnitude` only; the task description requests raw `accel_x/y/z` and `gyro_x/y/z` in the stream.

| Choice | Implications |
|--------|-------------|
| **Option A** (recommended) | Stream matches stored format. 6 points/chunk. No storage changes needed. Raw IMU available in live stream only. |
| **Option B** | Requires expanding `session_data_point_t` (+12 bytes), migrating existing stored sessions, increasing flash usage by ~24KB per 2000-pt session. But enables raw IMU replay in history. |

**Decision needed from you.**

### Q2: Session list pagination for >14 sessions?

**Context:** A single read/notification fits at most 14 session entries. If the device stores more than 14 sessions, the rest are truncated.

**Options:**
1. **Simple truncation** — show the 14 most recent. Acceptable for MVP; most devices won't exceed 14 sessions before offload.
2. **Offset-based pagination** — write a command to 0x04 with offset parameter to request pages. Adds complexity.
3. **Multiple notifications** — firmware sends multiple 0x03 notifications back-to-back for the full list.

**Recommendation:** Option 1 for initial implementation. Add pagination in a future iteration if needed.

### Q3: Delete command response — explicit error notification or implicit?

**Proposed:** Implicit — the updated session list notification after deletion serves as confirmation. If the session disappears from the list, deletion succeeded.

Is this acceptable, or should there be an explicit success/error response?

### Q4: Notification rate tuning

| Stream | Proposed Rate | Trade-off |
|--------|--------------|-----------|
| Live IMU | 20 Hz (decimate 2:1 from 50 Hz) | Balance between UI smoothness and BLE bandwidth/power |
| Live GPS | 1 Hz (per GNSS fix) | Matches typical GPS update rate |
| Session stream chunks | As fast as firmware can send | BLE stack buffers; app should handle back-pressure |

Are these rates acceptable? The IMU rate could be made configurable via a write to the Live Data characteristic (future enhancement).

### Q5: Should the session control `on_session_control` callback change be backwards-compatible?

The current signature `void (*)(uint8_t cmd)` cannot carry payload for DELETE and STREAM commands. Changing it to `(uint8_t cmd, const uint8_t *payload, uint16_t len)` is a breaking change but affects only `main.c` (single registration site).

Alternative: keep the old callback and add a new one (`on_session_control_ext`). More complex, but zero risk.  
**Recommendation:** Just change the signature since there's one registration site.

### Q6: Live Data characteristic — should it support write for rate control?

A future enhancement could allow the app to write a configuration byte to characteristic 0x08 to set IMU decimation rate or enable/disable specific sensor types. Not in scope for this design, but worth noting.

---

## References

- [Firmware BLE module](../SSP-S1/src/modules/ble/ble_module.c) — GATT attribute table, characteristic handlers
- [Firmware BLE header](../SSP-S1/src/modules/ble/ble_module.h) — `ble_callbacks_t`, public API
- [Firmware main.c](../SSP-S1/src/main.c) — session control command handler, main loop
- [Firmware IMU header](../SSP-S1/src/modules/imu/imu_module.h) — `imu_sample_t`
- [Firmware GNSS header](../SSP-S1/src/modules/gnss/gnss_module.h) — `gnss_fix_t`
- [Firmware session manager](../SSP-S1/src/modules/session/session_manager.h) — `session_header_t`, `session_data_point_t`, `session_get_list()`
- [Firmware storage module](../SSP-S1/src/modules/storage/storage_module.h) — `storage_read_session()`, `storage_list_sessions()`, `storage_delete_session()`
- [App types](../SSP-Hardware-Expo-App/src/types.ts) — BLE UUIDs, state enums
- [App BLE service](../SSP-Hardware-Expo-App/src/services/ble.tsx) — `bleManager` API
- [App tracking screen](../SSP-Hardware-Expo-App/src/app/tracking.tsx) — current live tracking UI
- [App history screen](../SSP-Hardware-Expo-App/src/app/history.tsx) — current mock session history
- [SSP Companion App Design](../SSP-Hardware-Expo-App/docs/superpowers/specs/2026-06-23-ssp-companion-app-design.md) — overall app architecture
