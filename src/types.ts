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

export interface BleState {
    isScanning: boolean;
    devices: DiscoveredDevice[];
    connectedDevice: any | null;
    isConnected: boolean;
    rssi: number | null;
}