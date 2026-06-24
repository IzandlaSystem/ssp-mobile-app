// src/types.ts

// ── Test Types ──────────────────────────────────────────────

export type TestStatus = 'idle' | 'running' | 'passed' | 'failed' | 'skipped';

export type TestCategory =
    | 'connection'
    | 'device-status'
    | 'session-control'
    | 'agps-inject'
    | 'dfu-control';

export interface TestResult {
    testId: string;
    name: string;
    category: TestCategory;
    status: TestStatus;
    durationMs: number;
    message: string;
    rawHex?: string;
    expectedValue?: string;
    actualValue?: string;
    errorDetails?: string;
}

export interface TestCase {
    id: string;
    name: string;
    category: TestCategory;
    description: string;
    requiresConnection: boolean;
    timeoutMs: number;
    dependsOn?: string[];
    run: (bleManager: any) => Promise<Omit<TestResult, 'testId' | 'name' | 'category' | 'durationMs'>>;
}

export const CATEGORY_LABELS: Record<TestCategory, string> = {
    connection: 'Connection',
    'device-status': 'Device Status',
    'session-control': 'Session Control',
    'agps-inject': 'A-GPS Inject',
    'dfu-control': 'DFU Control',
};

export const CATEGORY_ORDER: TestCategory[] = [
    'connection',
    'device-status',
    'session-control',
    'agps-inject',
    'dfu-control',
];

// ── BLE UUIDs ───────────────────────────────────────────────

export const SERVICE_UUID = '00000001-1234-5678-9ABC-DEF012345678';
export const CHAR_DEVICE_STATUS = '00000002-1234-5678-9ABC-DEF012345678';
export const CHAR_SESSION_LIST = '00000003-1234-5678-9ABC-DEF012345678';
export const CHAR_SESSION_CONTROL = '00000004-1234-5678-9ABC-DEF012345678';
export const CHAR_SESSION_DATA_STREAM = '00000005-1234-5678-9ABC-DEF012345678';
export const CHAR_AGPS_INJECT = '00000006-1234-5678-9ABC-DEF012345678';
export const CHAR_DFU_CONTROL = '00000007-1234-5678-9ABC-DEF012345678';
export const CHAR_LIVE_DATA = '00000008-1234-5678-9ABC-DEF012345678';

export const DEVICE_NAME = 'SportTracker';
export const TARGET_MTU = 247;

// ── State Enums ─────────────────────────────────────────────

export const APP_STATE_INIT = 0;
export const APP_STATE_IDLE = 1;
export const APP_STATE_DETECTING = 2;
export const APP_STATE_WORKOUT_ACTIVE = 3;
export const APP_STATE_LOW_BATTERY = 4;
export const APP_STATE_DFU = 5;
export const APP_STATE_ERROR = 6;

export const GNSS_STATE_OFF = 0;
export const GNSS_STATE_SEARCHING = 1;
export const GNSS_STATE_FIX = 2;
export const GNSS_STATE_TIMEOUT = 3;

export const APP_STATE_NAMES: Record<number, string> = {
    0: 'INIT', 1: 'IDLE', 2: 'DETECTING', 3: 'WORKOUT_ACTIVE', 4: 'LOW_BATTERY', 5: 'DFU', 6: 'ERROR',
};

export const GNSS_STATE_NAMES: Record<number, string> = {
    0: 'OFF', 1: 'SEARCHING', 2: 'FIX', 3: 'TIMEOUT',
};

// ── BLE Types ───────────────────────────────────────────────

export interface DiscoveredDevice {
    id: string;
    name: string | null;
    rssi: number;
    serviceUUIDs?: string[];
}

// ── Session Stream Types ────────────────────────────────────

export interface SessionListEntry {
    sessionId: number;       // uint32
    startTimeUtc: number;    // uint32 (unix timestamp)
    durationS: number;       // uint32
    sport: number;           // uint8 (sport_type_t)
    pointCount: number;      // uint16
    crc16: number;           // uint16
}

export interface SessionDataPoint {
    timestampMs: number;      // int64
    accelMagnitude: number;   // float32
    lat: number;              // float64
    lng: number;              // float64
    alt: number;              // float32
    speed: number;            // float32
    impactCount: number;      // uint16
    stepCountDelta: number;   // uint16
}

export interface StreamChunkHeader {
    messageType: number;      // 0x00=EOS, 0x01=data, 0xFF=error
    sessionId: number;
    chunkIndex: number;
    totalChunks: number;
    pointCount: number;
}

export type SessionStreamStatus = 'idle' | 'requesting' | 'receiving' | 'complete' | 'error';

export interface SessionStreamState {
    status: SessionStreamStatus;
    sessionId: number | null;
    points: SessionDataPoint[];
    header: StreamChunkHeader | null;
    errorMessage: string | null;
    progress: number; // 0–100
}

// ── Live Data Types ─────────────────────────────────────────

export interface LiveImuSample {
    accelX: number;  // int16 millig
    accelY: number;
    accelZ: number;
    gyroX: number;   // int16 mdps
    gyroY: number;
    gyroZ: number;
    timestampMs: number; // int64
}

export interface LiveGpsFix {
    lat: number;        // float64 degrees
    lng: number;        // float64 degrees
    alt: number;        // float32 meters
    speed: number;      // float32 m/s
    heading: number;    // float32 degrees
    hdop: number;       // float32
    satellites: number; // uint8
    fixValid: boolean;  // uint8 0/1
    timestampMs: number; // int64
}

// ── Session Control Commands ──────────────────────────────────

export const SESSION_CMD_DELETE = 0x03;
export const SESSION_CMD_STREAM = 0x04;
export const SESSION_CMD_LIST = 0x05;

// ── Live Data Commands ──────────────────────────────────────

export const LIVE_DATA_START = 0x01;
export const LIVE_DATA_STOP = 0x00;

export type DFUState =
    | 'idle'
    | 'picking_file'
    | 'triggering_dfu'
    | 'waiting_for_reconnect'
    | 'uploading'
    | 'complete'
    | 'error';

export type ChipTarget = 'nrf5340' | 'nrf9151';

export type Nrf91DfuState =
    | 'idle'
    | 'nrf9151_picking_file'
    | 'nrf9151_init_sent'
    | 'nrf9151_transferring'
    | 'nrf9151_waiting_reboot'
    | 'nrf9151_complete'
    | 'nrf9151_error';

export interface SelectedFile {
    name: string;
    size: number;
    uri: string;
}

export interface BleState {
    isScanning: boolean;
    devices: DiscoveredDevice[];
    connectedDevice: any | null;
    isConnected: boolean;
    rssi: number | null;
    dfuState: DFUState;
    dfuProgress: number;
    dfuStatusText: string;
    dfuError: string | null;
    selectedFile: SelectedFile | null;
    selectedChip: ChipTarget;
    nrf91DfuState: Nrf91DfuState;
    nrf91DfuProgress: number;
    nrf91DfuStatusText: string;
    nrf91DfuError: string | null;
    nrf91SelectedFile: SelectedFile | null;
}