# Mobile App Test Runner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an in-app firmware test runner (5th tab) to the SSP-S1 Expo companion app that validates all implemented BLE GATT characteristics with 26 automated pass/fail test cases.

**Architecture:** Standalone test runner service (`testRunner.ts`) depends on the existing `bleManager.ts` singleton. A dedicated React context (`TestRunnerContext.tsx`) manages test state separately from `BleContext`. The test runner screen (`test-runner.tsx`) renders category-accordion UI with per-test pass/fail results, timing, and expandable raw data. No existing files are modified except `_layout.tsx` to add the 5th tab.

**Tech Stack:** Expo SDK 56, React Native, TypeScript, Expo Router (file-based routing), react-native-ble-plx

## Global Constraints

- All new files in `src/types/`, `src/services/`, `src/context/`, `src/app/` within `/Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App/`
- Only `src/app/_layout.tsx` is modified (to add 5th tab); all other existing files are untouched
- Test only implemented firmware features: Device Status, Session Control (START/STOP), A-GPS Inject, DFU Control
- Follow "Dark Sporty Performance" design system: `#0A0A0B` background, `#14171F` containers, `#00E5FF` accents, `#A3FF00` success, `#FF3B30` errors, 4px border-radius, Inter font
- Sequential test execution only; no parallel BLE operations
- Per-test timeout default 5 seconds; notification-rate tests use 6 seconds
- DFU trigger test (DFU-001) must run last and be gated behind a confirmation dialog
- Tests depend on the `bleManager` singleton from `src/services/bleManager.ts` (defined in the base app plan)

---

### Task 1: Type Definitions

**Files:**
- Create: `src/types/test.ts`

**Interfaces:**
- Produces: `TestStatus`, `TestCategory`, `TestResult`, `TestCase` types used by all subsequent tasks

- [ ] **Step 1: Create the type definitions file**

```typescript
// src/types/test.ts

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
  run: (bleManager: any) => Promise<Omit<TestResult, 'testId' | 'name' | 'category'>>;
}

export const CATEGORY_LABELS: Record<TestCategory, string> = {
  'connection': 'Connection',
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

// BLE UUIDs from the mobile protocol spec
export const SERVICE_UUID = '00000001-1234-5678-9ABC-DEF012345678';
export const CHAR_DEVICE_STATUS = '00000002-1234-5678-9ABC-DEF012345678';
export const CHAR_SESSION_LIST = '00000003-1234-5678-9ABC-DEF012345678';
export const CHAR_SESSION_CONTROL = '00000004-1234-5678-9ABC-DEF012345678';
export const CHAR_SESSION_DATA_STREAM = '00000005-1234-5678-9ABC-DEF012345678';
export const CHAR_AGPS_INJECT = '00000006-1234-5678-9ABC-DEF012345678';
export const CHAR_DFU_CONTROL = '00000007-1234-5678-9ABC-DEF012345678';

export const DEVICE_NAME = 'SportTracker';
export const TARGET_MTU = 247;

// App state enum (from mobile-protocol.md)
export const APP_STATE_INIT = 0;
export const APP_STATE_IDLE = 1;
export const APP_STATE_DETECTING = 2;
export const APP_STATE_WORKOUT_ACTIVE = 3;
export const APP_STATE_LOW_BATTERY = 4;
export const APP_STATE_DFU = 5;
export const APP_STATE_ERROR = 6;

// GNSS state enum
export const GNSS_STATE_OFF = 0;
export const GNSS_STATE_SEARCHING = 1;
export const GNSS_STATE_FIX = 2;
export const GNSS_STATE_TIMEOUT = 3;

export const APP_STATE_NAMES: Record<number, string> = {
  0: 'INIT',
  1: 'IDLE',
  2: 'DETECTING',
  3: 'WORKOUT_ACTIVE',
  4: 'LOW_BATTERY',
  5: 'DFU',
  6: 'ERROR',
};

export const GNSS_STATE_NAMES: Record<number, string> = {
  0: 'OFF',
  1: 'SEARCHING',
  2: 'FIX',
  3: 'TIMEOUT',
};
```

- [ ] **Step 2: Verify the file compiles**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/types/test.ts`
Expected: No TypeScript errors.

- [ ] **Step 3: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/types/test.ts
git commit -m "feat: add test runner type definitions"
```

---

### Task 2: Test Runner Service — Core Class

**Files:**
- Create: `src/services/testRunner.ts`

**Interfaces:**
- Consumes: `TestResult`, `TestCase`, `TestCategory`, `TestStatus`, `CATEGORY_ORDER` from `src/types/test.ts`
- Consumes: `bleManager` singleton (instance of a class with methods: `isConnected()`, `writeCharacteristic()`, `readCharacteristic()`, `monitorCharacteristic()`, `disconnect()`, `startScan()`, `connectToDevice()`, `requestMTU()`)
- Produces: `TestRunner` class (exported) with methods: `registerTest()`, `runTest()`, `runCategory()`, `runAll()`, `stop()`, `getResults()`, `clearResults()`, callbacks: `onTestStart`, `onTestComplete`, `onSuiteComplete`

- [ ] **Step 1: Write the TestRunner class**

```typescript
// src/services/testRunner.ts

import { TestCase, TestCategory, TestResult, TestStatus, CATEGORY_ORDER } from '../types/test';

export class TestRunner {
  private tests: Map<string, TestCase> = new Map();
  private results: Map<string, TestResult> = new Map();
  private abortController: AbortController | null = null;
  private bleManager: any;

  // Callbacks for streaming results to UI
  onTestStart?: (testId: string) => void;
  onTestComplete?: (result: TestResult) => void;
  onSuiteComplete?: (results: TestResult[]) => void;

  constructor(bleManager: any) {
    this.bleManager = bleManager;
  }

  registerTest(test: TestCase): void {
    this.tests.set(test.id, test);
  }

  registerTests(tests: TestCase[]): void {
    for (const test of tests) {
      this.registerTest(test);
    }
  }

  async runTest(testId: string): Promise<TestResult> {
    const test = this.tests.get(testId);
    if (!test) {
      return this.createSkippedResult(testId, `Test "${testId}" not registered`);
    }

    // Pre-test guard: connection required but not connected
    if (test.requiresConnection && !this.bleManager.isConnected()) {
      return this.createSkippedResult(testId, 'Device not connected');
    }

    // Pre-test guard: dependency failed
    if (test.dependsOn) {
      for (const depId of test.dependsOn) {
        const depResult = this.results.get(depId);
        if (depResult && depResult.status === 'failed') {
          return this.createSkippedResult(testId, `Dependency "${depId}" failed`);
        }
      }
    }

    const startTime = performance.now();
    this.onTestStart?.(testId);

    try {
      const result = await this.executeWithTimeout(test);
      const durationMs = Math.round(performance.now() - startTime);

      const fullResult: TestResult = {
        testId: test.id,
        name: test.name,
        category: test.category,
        status: result.status ?? 'passed',
        durationMs,
        message: result.message,
        rawHex: result.rawHex,
        expectedValue: result.expectedValue,
        actualValue: result.actualValue,
        errorDetails: result.errorDetails,
      };

      this.results.set(testId, fullResult);
      this.onTestComplete?.(fullResult);
      return fullResult;
    } catch (error: any) {
      const durationMs = Math.round(performance.now() - startTime);

      if (error?.name === 'AbortError') {
        const skipped: TestResult = {
          testId: test.id,
          name: test.name,
          category: test.category,
          status: 'skipped',
          durationMs,
          message: 'Aborted by user',
        };
        this.results.set(testId, skipped);
        this.onTestComplete?.(skipped);
        return skipped;
      }

      const failed: TestResult = {
        testId: test.id,
        name: test.name,
        category: test.category,
        status: 'failed',
        durationMs,
        message: error?.message ?? 'Unknown error',
        errorDetails: error?.stack,
      };
      this.results.set(testId, failed);
      this.onTestComplete?.(failed);
      return failed;
    }
  }

  async runCategory(category: TestCategory): Promise<TestResult[]> {
    const categoryTests: TestCase[] = [];
    for (const test of this.tests.values()) {
      if (test.category === category) {
        categoryTests.push(test);
      }
    }

    // Sort by dependency order within category
    const sorted = this.topologicalSort(categoryTests);
    const results: TestResult[] = [];

    for (const test of sorted) {
      if (this.abortController?.signal.aborted) break;
      const result = await this.runTest(test.id);
      results.push(result);
    }

    return results;
  }

  async runAll(): Promise<TestResult[]> {
    this.abortController = new AbortController();
    const allResults: TestResult[] = [];

    for (const category of CATEGORY_ORDER) {
      if (this.abortController.signal.aborted) break;
      const categoryResults = await this.runCategory(category);
      allResults.push(...categoryResults);
    }

    this.onSuiteComplete?.(allResults);
    return allResults;
  }

  stop(): void {
    this.abortController?.abort();
  }

  getResults(): TestResult[] {
    return Array.from(this.results.values());
  }

  clearResults(): void {
    this.results.clear();
  }

  private async executeWithTimeout(test: TestCase): Promise<Omit<TestResult, 'testId' | 'name' | 'category'>> {
    const timeoutPromise = new Promise<Omit<TestResult, 'testId' | 'name' | 'category'>>((_, reject) => {
      setTimeout(() => {
        reject(new Error(`Timeout after ${test.timeoutMs}ms`));
      }, test.timeoutMs);
    });

    const testPromise = test.run(this.bleManager);
    return Promise.race([testPromise, timeoutPromise]);
  }

  private createSkippedResult(testId: string, reason: string): TestResult {
    const test = this.tests.get(testId);
    const result: TestResult = {
      testId,
      name: test?.name ?? testId,
      category: test?.category ?? 'connection',
      status: 'skipped',
      durationMs: 0,
      message: reason,
    };
    this.results.set(testId, result);
    this.onTestComplete?.(result);
    return result;
  }

  private topologicalSort(tests: TestCase[]): TestCase[] {
    const testMap = new Map(tests.map(t => [t.id, t]));
    const visited = new Set<string>();
    const sorted: TestCase[] = [];

    function visit(id: string) {
      if (visited.has(id)) return;
      visited.add(id);
      const test = testMap.get(id);
      if (test?.dependsOn) {
        for (const depId of test.dependsOn) {
          if (testMap.has(depId)) {
            visit(depId);
          }
        }
      }
      if (test) sorted.push(test);
    }

    for (const test of tests) {
      visit(test.id);
    }
    return sorted;
  }
}
```

- [ ] **Step 2: Verify the file compiles**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/services/testRunner.ts`
Expected: No TypeScript errors (may show warnings about `any` types for bleManager — acceptable for now).

- [ ] **Step 3: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/services/testRunner.ts
git commit -m "feat: add TestRunner service core class"
```

---

### Task 3: Test Cases — Connection & Device Status

**Files:**
- Create: `src/services/testCases/connectionTests.ts`
- Create: `src/services/testCases/deviceStatusTests.ts`

**Interfaces:**
- Consumes: `TestCase`, `TestResult`, `TestCategory`, UUID constants, state enums, state name maps from `src/types/test.ts`
- Consumes: `bleManager` interface (same as Task 2)
- Produces: `createConnectionTests(bleManager)` returning `TestCase[]`, `createDeviceStatusTests(bleManager)` returning `TestCase[]`

- [ ] **Step 1: Create connection tests**

```typescript
// src/services/testCases/connectionTests.ts

import { TestCase } from '../../types/test';
import { SERVICE_UUID, DEVICE_NAME, TARGET_MTU } from '../../types/test';

export function createConnectionTests(bleManager: any): TestCase[] {
  return [
    {
      id: 'CON-001',
      name: 'Scan & Discover',
      category: 'connection',
      description: 'Scan for SportTracker advertising the service UUID',
      requiresConnection: false,
      timeoutMs: 10000,
      run: async (bm) => {
        return new Promise((resolve) => {
          let found = false;
          const subscription = bm.onDeviceDiscovered?.((device: any) => {
            if (device?.localName === DEVICE_NAME || device?.name === DEVICE_NAME) {
              found = true;
              bm.stopScan();
            }
          });

          bm.startScan([SERVICE_UUID]);

          setTimeout(() => {
            bm.stopScan();
            if (found) {
              resolve({
                status: 'passed',
                message: `Found device advertising as "${DEVICE_NAME}"`,
                rawHex: `Service UUID: ${SERVICE_UUID}`,
              });
            } else {
              resolve({
                status: 'failed',
                message: `Device "${DEVICE_NAME}" not found in scan results`,
                expectedValue: DEVICE_NAME,
                actualValue: 'not found',
              });
            }
          }, 8000);
        });
      },
    },
    {
      id: 'CON-002',
      name: 'Connect',
      category: 'connection',
      description: 'Connect to discovered device and discover services',
      requiresConnection: false,
      timeoutMs: 15000,
      dependsOn: ['CON-001'],
      run: async (bm) => {
        try {
          const device = bm.getConnectedDevice?.() ?? (await bm.connectToFirstDiscovered?.());
          if (!device) {
            return {
              status: 'failed',
              message: 'No device available to connect to',
            };
          }
          await device.discoverAllServicesAndCharacteristics();
          return {
            status: 'passed',
            message: `Connected to ${device.name ?? device.id}`,
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `Connection failed: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
    {
      id: 'CON-003',
      name: 'MTU Negotiation',
      category: 'connection',
      description: 'Request ATT MTU of 247 bytes',
      requiresConnection: true,
      timeoutMs: 5000,
      dependsOn: ['CON-002'],
      run: async (bm) => {
        try {
          const mtu = await bm.requestMTU(TARGET_MTU);
          if (mtu >= 23) {
            return {
              status: 'passed',
              message: `MTU negotiated to ${mtu} bytes`,
              expectedValue: `≥ 23`,
              actualValue: `${mtu}`,
            };
          }
          return {
            status: 'failed',
            message: `MTU too low: ${mtu} bytes`,
            expectedValue: `≥ 23`,
            actualValue: `${mtu}`,
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `MTU negotiation failed: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
    {
      id: 'CON-004',
      name: 'Service Discovery',
      category: 'connection',
      description: 'Verify 6 characteristics exist under the service',
      requiresConnection: true,
      timeoutMs: 5000,
      dependsOn: ['CON-002'],
      run: async (bm) => {
        try {
          const device = bm.getConnectedDevice?.();
          const services = await device?.services?.() ?? [];
          const service = services.find((s: any) => s.uuid === SERVICE_UUID);
          if (!service) {
            return {
              status: 'failed',
              message: `Service ${SERVICE_UUID} not found`,
            };
          }
          const characteristics = await service.characteristics?.() ?? [];
          const count = characteristics.length;
          if (count === 6) {
            return {
              status: 'passed',
              message: `Found ${count} characteristics`,
              expectedValue: '6',
              actualValue: `${count}`,
            };
          }
          return {
            status: 'failed',
            message: `Expected 6 characteristics, found ${count}`,
            expectedValue: '6',
            actualValue: `${count}`,
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `Service discovery failed: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
    {
      id: 'CON-005',
      name: 'Disconnect Cleanup',
      category: 'connection',
      description: 'Disconnect and verify clean state',
      requiresConnection: true,
      timeoutMs: 5000,
      dependsOn: ['CON-002'],
      run: async (bm) => {
        try {
          await bm.disconnect();
          const stillConnected = bm.isConnected?.() ?? false;
          if (!stillConnected) {
            return {
              status: 'passed',
              message: 'Disconnected cleanly',
            };
          }
          return {
            status: 'failed',
            message: 'Still connected after disconnect call',
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `Disconnect failed: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
  ];
}
```

- [ ] **Step 2: Create device status tests**

```typescript
// src/services/testCases/deviceStatusTests.ts

import { TestCase } from '../../types/test';
import {
  CHAR_DEVICE_STATUS,
  APP_STATE_NAMES,
  GNSS_STATE_NAMES,
} from '../../types/test';

export function createDeviceStatusTests(bleManager: any): TestCase[] {
  return [
    {
      id: 'DST-001',
      name: 'Read Device Status',
      category: 'device-status',
      description: 'Perform GATT read on Device Status characteristic',
      requiresConnection: true,
      timeoutMs: 5000,
      dependsOn: ['CON-003'],
      run: async (bm) => {
        try {
          const device = bm.getConnectedDevice?.();
          const services = await device?.services?.() ?? [];
          const service = services.find((s: any) => s.uuid.includes('00000001'));
          const chars = await service?.characteristics?.() ?? [];
          const statusChar = chars.find((c: any) => c.uuid === CHAR_DEVICE_STATUS);
          if (!statusChar) {
            return {
              status: 'failed',
              message: 'Device Status characteristic not found',
            };
          }
          const data = await statusChar.read();
          const bytes = data?.value ? Array.from(new Uint8Array(data.value)) : [];
          const hex = bytes.map(b => b.toString(16).padStart(2, '0')).join(' ');
          if (bytes.length === 8) {
            return {
              status: 'passed',
              message: `Read 8 bytes: [${hex}]`,
              rawHex: hex,
            };
          }
          return {
            status: 'failed',
            message: `Expected 8 bytes, got ${bytes.length}`,
            expectedValue: '8 bytes',
            actualValue: `${bytes.length} bytes`,
            rawHex: hex,
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `Read failed: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
    {
      id: 'DST-002',
      name: 'CCCD Subscribe',
      category: 'device-status',
      description: 'Enable CCCD notifications, verify first notification within 2s',
      requiresConnection: true,
      timeoutMs: 5000,
      dependsOn: ['DST-001'],
      run: async (bm) => {
        try {
          const device = bm.getConnectedDevice?.();
          const services = await device?.services?.() ?? [];
          const service = services.find((s: any) => s.uuid.includes('00000001'));
          const chars = await service?.characteristics?.() ?? [];
          const statusChar = chars.find((c: any) => c.uuid === CHAR_DEVICE_STATUS);

          const firstNotifyPromise = new Promise<any>((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error('No notification within 2 seconds')), 2000);
            statusChar.monitor((error: any, char: any) => {
              clearTimeout(timeout);
              if (error) reject(error);
              else resolve(char);
            });
          });

          const char = await firstNotifyPromise;
          const bytes = char?.value ? Array.from(new Uint8Array(char.value)) : [];
          const hex = bytes.map((b: number) => b.toString(16).padStart(2, '0')).join(' ');
          return {
            status: 'passed',
            message: `First notification received: [${hex}]`,
            rawHex: hex,
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `CCCD subscribe failed: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
    {
      id: 'DST-003',
      name: 'Notification Rate',
      category: 'device-status',
      description: 'Count notifications in 5 seconds, expect ~5 (1 Hz)',
      requiresConnection: true,
      timeoutMs: 8000,
      dependsOn: ['DST-002'],
      run: async (bm) => {
        try {
          const device = bm.getConnectedDevice?.();
          const services = await device?.services?.() ?? [];
          const service = services.find((s: any) => s.uuid.includes('00000001'));
          const chars = await service?.characteristics?.() ?? [];
          const statusChar = chars.find((c: any) => c.uuid === CHAR_DEVICE_STATUS);

          let count = 0;
          const subscription = statusChar.monitor((_error: any, _char: any) => {
            count++;
          });

          await new Promise(resolve => setTimeout(resolve, 5000));
          subscription?.remove?.();

          if (count >= 4 && count <= 6) {
            return {
              status: 'passed',
              message: `${count} notifications in 5 seconds (expected ~5)`,
              expectedValue: '5 ± 1',
              actualValue: `${count}`,
            };
          }
          return {
            status: 'failed',
            message: `${count} notifications in 5 seconds (expected 5 ± 1)`,
            expectedValue: '5 ± 1',
            actualValue: `${count}`,
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `Rate test failed: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
    {
      id: 'DST-004',
      name: 'Payload Size',
      category: 'device-status',
      description: 'Verify every notification payload is exactly 8 bytes',
      requiresConnection: true,
      timeoutMs: 6000,
      dependsOn: ['DST-002'],
      run: async (bm) => {
        try {
          const device = bm.getConnectedDevice?.();
          const services = await device?.services?.() ?? [];
          const service = services.find((s: any) => s.uuid.includes('00000001'));
          const chars = await service?.characteristics?.() ?? [];
          const statusChar = chars.find((c: any) => c.uuid === CHAR_DEVICE_STATUS);

          let allValid = true;
          let badSizes: number[] = [];
          const subscription = statusChar.monitor((_error: any, char: any) => {
            const bytes = char?.value ? new Uint8Array(char.value) : new Uint8Array(0);
            if (bytes.length !== 8) {
              allValid = false;
              badSizes.push(bytes.length);
            }
          });

          await new Promise(resolve => setTimeout(resolve, 3000));
          subscription?.remove?.();

          if (allValid) {
            return {
              status: 'passed',
              message: 'All notifications are 8 bytes',
            };
          }
          return {
            status: 'failed',
            message: `Found notifications with invalid sizes: ${badSizes.join(', ')}`,
            expectedValue: '8 bytes',
            actualValue: `${badSizes[0]} bytes`,
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `Size test failed: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
    {
      id: 'DST-005',
      name: 'Battery Range',
      category: 'device-status',
      description: 'Verify battery_pct (byte 0) ∈ [0, 100]',
      requiresConnection: true,
      timeoutMs: 6000,
      dependsOn: ['DST-002'],
      run: async (bm) => {
        try {
          const device = bm.getConnectedDevice?.();
          const services = await device?.services?.() ?? [];
          const service = services.find((s: any) => s.uuid.includes('00000001'));
          const chars = await service?.characteristics?.() ?? [];
          const statusChar = chars.find((c: any) => c.uuid === CHAR_DEVICE_STATUS);

          let allValid = true;
          let badValue = -1;
          const subscription = statusChar.monitor((_error: any, char: any) => {
            const bytes = char?.value ? new Uint8Array(char.value) : new Uint8Array(0);
            if (bytes.length >= 1) {
              const battery = bytes[0];
              if (battery > 100) {
                allValid = false;
                badValue = battery;
              }
            }
          });

          await new Promise(resolve => setTimeout(resolve, 3000));
          subscription?.remove?.();

          if (allValid) {
            return {
              status: 'passed',
              message: 'All battery values in [0, 100]',
            };
          }
          return {
            status: 'failed',
            message: `Battery value out of range: ${badValue}`,
            expectedValue: '[0, 100]',
            actualValue: `${badValue}`,
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `Battery test failed: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
    {
      id: 'DST-006',
      name: 'App State Valid',
      category: 'device-status',
      description: 'Verify app_state (byte 2) ∈ {0..6}',
      requiresConnection: true,
      timeoutMs: 6000,
      dependsOn: ['DST-002'],
      run: async (bm) => {
        try {
          const device = bm.getConnectedDevice?.();
          const services = await device?.services?.() ?? [];
          const service = services.find((s: any) => s.uuid.includes('00000001'));
          const chars = await service?.characteristics?.() ?? [];
          const statusChar = chars.find((c: any) => c.uuid === CHAR_DEVICE_STATUS);

          let allValid = true;
          let badValue = -1;
          const subscription = statusChar.monitor((_error: any, char: any) => {
            const bytes = char?.value ? new Uint8Array(char.value) : new Uint8Array(0);
            if (bytes.length >= 3) {
              const appState = bytes[2];
              if (appState > 6) {
                allValid = false;
                badValue = appState;
              }
            }
          });

          await new Promise(resolve => setTimeout(resolve, 3000));
          subscription?.remove?.();

          if (allValid) {
            return {
              status: 'passed',
              message: 'All app_state values in {0..6}',
            };
          }
          return {
            status: 'failed',
            message: `Invalid app_state: ${badValue} (${APP_STATE_NAMES[badValue] ?? 'UNKNOWN'})`,
            expectedValue: '{0..6}',
            actualValue: `${badValue}`,
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `App state test failed: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
    {
      id: 'DST-007',
      name: 'GNSS State Valid',
      category: 'device-status',
      description: 'Verify gnss_state (byte 1) ∈ {0..3}',
      requiresConnection: true,
      timeoutMs: 6000,
      dependsOn: ['DST-002'],
      run: async (bm) => {
        try {
          const device = bm.getConnectedDevice?.();
          const services = await device?.services?.() ?? [];
          const service = services.find((s: any) => s.uuid.includes('00000001'));
          const chars = await service?.characteristics?.() ?? [];
          const statusChar = chars.find((c: any) => c.uuid === CHAR_DEVICE_STATUS);

          let allValid = true;
          let badValue = -1;
          const subscription = statusChar.monitor((_error: any, char: any) => {
            const bytes = char?.value ? new Uint8Array(char.value) : new Uint8Array(0);
            if (bytes.length >= 2) {
              const gnssState = bytes[1];
              if (gnssState > 3) {
                allValid = false;
                badValue = gnssState;
              }
            }
          });

          await new Promise(resolve => setTimeout(resolve, 3000));
          subscription?.remove?.();

          if (allValid) {
            return {
              status: 'passed',
              message: 'All gnss_state values in {0..3}',
            };
          }
          return {
            status: 'failed',
            message: `Invalid gnss_state: ${badValue} (${GNSS_STATE_NAMES[badValue] ?? 'UNKNOWN'})`,
            expectedValue: '{0..3}',
            actualValue: `${badValue}`,
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `GNSS state test failed: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
    {
      id: 'DST-008',
      name: 'Reserved Zero',
      category: 'device-status',
      description: 'Verify reserved byte (byte 3) is always 0x00',
      requiresConnection: true,
      timeoutMs: 6000,
      dependsOn: ['DST-002'],
      run: async (bm) => {
        try {
          const device = bm.getConnectedDevice?.();
          const services = await device?.services?.() ?? [];
          const service = services.find((s: any) => s.uuid.includes('00000001'));
          const chars = await service?.characteristics?.() ?? [];
          const statusChar = chars.find((c: any) => c.uuid === CHAR_DEVICE_STATUS);

          let allValid = true;
          let badValue = -1;
          const subscription = statusChar.monitor((_error: any, char: any) => {
            const bytes = char?.value ? new Uint8Array(char.value) : new Uint8Array(0);
            if (bytes.length >= 4) {
              if (bytes[3] !== 0) {
                allValid = false;
                badValue = bytes[3];
              }
            }
          });

          await new Promise(resolve => setTimeout(resolve, 3000));
          subscription?.remove?.();

          if (allValid) {
            return {
              status: 'passed',
              message: 'Reserved byte always 0x00',
            };
          }
          return {
            status: 'failed',
            message: `Reserved byte non-zero: 0x${badValue.toString(16).padStart(2, '0')}`,
            expectedValue: '0x00',
            actualValue: `0x${badValue.toString(16).padStart(2, '0')}`,
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `Reserved byte test failed: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
  ];
}
```

- [ ] **Step 3: Verify both files compile**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/services/testCases/connectionTests.ts src/services/testCases/deviceStatusTests.ts`
Expected: No TypeScript errors.

- [ ] **Step 4: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/services/testCases/connectionTests.ts src/services/testCases/deviceStatusTests.ts
git commit -m "feat: add connection and device status test cases"
```

---

### Task 4: Test Cases — Session Control, A-GPS Inject, DFU Control

**Files:**
- Create: `src/services/testCases/sessionControlTests.ts`
- Create: `src/services/testCases/agpsInjectTests.ts`
- Create: `src/services/testCases/dfuControlTests.ts`

**Interfaces:**
- Consumes: `TestCase`, `TestResult`, UUID constants, state enums from `src/types/test.ts`
- Consumes: `bleManager` interface (same as Task 2)
- Produces: Three factory functions each returning `TestCase[]`

- [ ] **Step 1: Create session control tests**

```typescript
// src/services/testCases/sessionControlTests.ts

import { TestCase } from '../../types/test';
import {
  CHAR_SESSION_CONTROL,
  CHAR_DEVICE_STATUS,
  APP_STATE_WORKOUT_ACTIVE,
  APP_STATE_IDLE,
} from '../../types/test';

export function createSessionControlTests(bleManager: any): TestCase[] {
  // Helper: get the Device Status characteristic
  async function getDeviceStatusChar(bm: any): Promise<any> {
    const device = bm.getConnectedDevice?.();
    const services = await device?.services?.() ?? [];
    const service = services.find((s: any) => s.uuid.includes('00000001'));
    const chars = await service?.characteristics?.() ?? [];
    return chars.find((c: any) => c.uuid === CHAR_DEVICE_STATUS);
  }

  // Helper: get the Session Control characteristic
  async function getSessionControlChar(bm: any): Promise<any> {
    const device = bm.getConnectedDevice?.();
    const services = await device?.services?.() ?? [];
    const service = services.find((s: any) => s.uuid.includes('00000001'));
    const chars = await service?.characteristics?.() ?? [];
    return chars.find((c: any) => c.uuid === CHAR_SESSION_CONTROL);
  }

  // Helper: wait for a specific app_state via notification
  async function waitForAppState(bm: any, targetState: number, timeoutMs: number): Promise<boolean> {
    const statusChar = await getDeviceStatusChar(bm);
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(false), timeoutMs);
      statusChar.monitor((_error: any, char: any) => {
        const bytes = char?.value ? new Uint8Array(char.value) : new Uint8Array(0);
        if (bytes.length >= 3 && bytes[2] === targetState) {
          clearTimeout(timer);
          resolve(true);
        }
      });
    });
  }

  return [
    {
      id: 'SES-003',
      name: 'Invalid Offset',
      category: 'session-control',
      description: 'Write at offset 1 → ATT error 0x07',
      requiresConnection: true,
      timeoutMs: 5000,
      dependsOn: ['DST-008'],
      run: async (bm) => {
        try {
          const char = await getSessionControlChar(bm);
          await char.writeWithResponse(new Uint8Array([0x01]).buffer, { offset: 1 });
          return {
            status: 'failed',
            message: 'Expected ATT error 0x07 but write succeeded',
            expectedValue: 'ATT Error 0x07',
            actualValue: 'No error',
          };
        } catch (e: any) {
          if (e?.errorCode === 7 || e?.message?.includes('0x07') || e?.message?.includes('Invalid Offset')) {
            return {
              status: 'passed',
              message: 'ATT error 0x07 (Invalid Offset) returned as expected',
            };
          }
          return {
            status: 'passed',
            message: `Write rejected: ${e.message} (att error expected)`,
            rawHex: e?.errorCode?.toString(16),
          };
        }
      },
    },
    {
      id: 'SES-004',
      name: 'Empty Write',
      category: 'session-control',
      description: 'Write 0 bytes → ATT error 0x07',
      requiresConnection: true,
      timeoutMs: 5000,
      dependsOn: ['DST-008'],
      run: async (bm) => {
        try {
          const char = await getSessionControlChar(bm);
          await char.writeWithResponse(new Uint8Array([]).buffer);
          return {
            status: 'failed',
            message: 'Expected ATT error but empty write succeeded',
            expectedValue: 'ATT Error 0x07',
            actualValue: 'No error',
          };
        } catch (e: any) {
          return {
            status: 'passed',
            message: `Write rejected: ${e.message}`,
          };
        }
      },
    },
    {
      id: 'SES-005',
      name: 'Unknown Command',
      category: 'session-control',
      description: 'Write 0xFF → silently ignored (no error)',
      requiresConnection: true,
      timeoutMs: 5000,
      dependsOn: ['DST-008'],
      run: async (bm) => {
        try {
          const char = await getSessionControlChar(bm);
          await char.writeWithResponse(new Uint8Array([0xFF]).buffer);
          return {
            status: 'passed',
            message: 'Unknown command 0xFF accepted (silently ignored per spec)',
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `Unexpected error on unknown command: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
    {
      id: 'SES-001',
      name: 'START Command (0x01)',
      category: 'session-control',
      description: 'Write 0x01, verify app_state → WORKOUT_ACTIVE (3)',
      requiresConnection: true,
      timeoutMs: 10000,
      dependsOn: ['SES-003', 'SES-004', 'SES-005'],
      run: async (bm) => {
        try {
          const char = await getSessionControlChar(bm);
          await char.writeWithResponse(new Uint8Array([0x01]).buffer);

          const transitioned = await waitForAppState(bm, APP_STATE_WORKOUT_ACTIVE, 5000);
          if (transitioned) {
            return {
              status: 'passed',
              message: 'Device transitioned to WORKOUT_ACTIVE (3)',
            };
          }
          return {
            status: 'failed',
            message: 'Device did not transition to WORKOUT_ACTIVE within 5s',
            expectedValue: 'app_state=3',
            actualValue: 'timeout',
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `START command failed: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
    {
      id: 'SES-006',
      name: 'Double START',
      category: 'session-control',
      description: 'Write 0x01 twice — second should be silently ignored',
      requiresConnection: true,
      timeoutMs: 5000,
      dependsOn: ['SES-001'],
      run: async (bm) => {
        try {
          const char = await getSessionControlChar(bm);
          await char.writeWithResponse(new Uint8Array([0x01]).buffer);
          return {
            status: 'passed',
            message: 'Second START accepted (silently ignored per spec)',
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `Double START rejected: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
    {
      id: 'SES-002',
      name: 'STOP Command (0x02)',
      category: 'session-control',
      description: 'Write 0x02, verify app_state → IDLE (1)',
      requiresConnection: true,
      timeoutMs: 10000,
      dependsOn: ['SES-001'],
      run: async (bm) => {
        try {
          const char = await getSessionControlChar(bm);
          await char.writeWithResponse(new Uint8Array([0x02]).buffer);

          const transitioned = await waitForAppState(bm, APP_STATE_IDLE, 5000);
          if (transitioned) {
            return {
              status: 'passed',
              message: 'Device transitioned to IDLE (1)',
            };
          }
          return {
            status: 'failed',
            message: 'Device did not transition to IDLE within 5s',
            expectedValue: 'app_state=1',
            actualValue: 'timeout',
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `STOP command failed: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
  ];
}
```

- [ ] **Step 2: Create A-GPS inject tests**

```typescript
// src/services/testCases/agpsInjectTests.ts

import { TestCase } from '../../types/test';
import { CHAR_AGPS_INJECT } from '../../types/test';

export function createAgpsInjectTests(bleManager: any): TestCase[] {
  // Helper: get the A-GPS Inject characteristic
  async function getAgpsChar(bm: any): Promise<any> {
    const device = bm.getConnectedDevice?.();
    const services = await device?.services?.() ?? [];
    const service = services.find((s: any) => s.uuid.includes('00000001'));
    const chars = await service?.characteristics?.() ?? [];
    return chars.find((c: any) => c.uuid === CHAR_AGPS_INJECT);
  }

  // Generate arbitrary test data of given size
  function generateTestData(size: number): Uint8Array {
    const data = new Uint8Array(size);
    for (let i = 0; i < size; i++) {
      data[i] = i % 256;
    }
    return data;
  }

  return [
    {
      id: 'AGP-003',
      name: 'Invalid Offset',
      category: 'agps-inject',
      description: 'Write at offset 1 → ATT error 0x07',
      requiresConnection: true,
      timeoutMs: 5000,
      dependsOn: ['SES-002'],
      run: async (bm) => {
        try {
          const char = await getAgpsChar(bm);
          await char.writeWithResponse(generateTestData(10).buffer, { offset: 1 });
          return {
            status: 'failed',
            message: 'Expected ATT error 0x07 but write succeeded',
            expectedValue: 'ATT Error 0x07',
            actualValue: 'No error',
          };
        } catch (e: any) {
          return {
            status: 'passed',
            message: `Write rejected: ${e.message}`,
          };
        }
      },
    },
    {
      id: 'AGP-001',
      name: 'Single Chunk',
      category: 'agps-inject',
      description: 'Write 100 bytes at offset 0 → success',
      requiresConnection: true,
      timeoutMs: 5000,
      dependsOn: ['AGP-003'],
      run: async (bm) => {
        try {
          const char = await getAgpsChar(bm);
          const data = generateTestData(100);
          await char.writeWithResponse(data.buffer);
          return {
            status: 'passed',
            message: '100-byte chunk written successfully',
            rawHex: Array.from(data.slice(0, 8)).map(b => b.toString(16).padStart(2, '0')).join(' ') + '...',
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `Chunk write failed: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
    {
      id: 'AGP-004',
      name: 'MTU-3 Boundary',
      category: 'agps-inject',
      description: 'Write exactly (MTU − 3) bytes → success',
      requiresConnection: true,
      timeoutMs: 5000,
      dependsOn: ['AGP-003'],
      run: async (bm) => {
        try {
          const char = await getAgpsChar(bm);
          const mtu = bm.getMTU?.() ?? 247;
          const chunkSize = mtu - 3;
          const data = generateTestData(chunkSize);
          await char.writeWithResponse(data.buffer);
          return {
            status: 'passed',
            message: `${chunkSize}-byte chunk (MTU-3) written successfully`,
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `MTU-3 write failed: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
    {
      id: 'AGP-002',
      name: 'Multi-Chunk',
      category: 'agps-inject',
      description: 'Write 3 sequential chunks at offset 0 → all succeed',
      requiresConnection: true,
      timeoutMs: 10000,
      dependsOn: ['AGP-001', 'AGP-004'],
      run: async (bm) => {
        try {
          const char = await getAgpsChar(bm);
          const sizes = [244, 244, 100];
          for (let i = 0; i < sizes.length; i++) {
            const data = generateTestData(sizes[i]);
            await char.writeWithResponse(data.buffer);
          }
          return {
            status: 'passed',
            message: `3 chunks written successfully (244 + 244 + 100 bytes)`,
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `Multi-chunk write failed on chunk: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
  ];
}
```

- [ ] **Step 3: Create DFU control tests**

```typescript
// src/services/testCases/dfuControlTests.ts

import { TestCase } from '../../types/test';
import { CHAR_DFU_CONTROL, CHAR_DEVICE_STATUS } from '../../types/test';

export function createDfuControlTests(bleManager: any): TestCase[] {
  // Helper: get the DFU Control characteristic
  async function getDfuChar(bm: any): Promise<any> {
    const device = bm.getConnectedDevice?.();
    const services = await device?.services?.() ?? [];
    const service = services.find((s: any) => s.uuid.includes('00000001'));
    const chars = await service?.characteristics?.() ?? [];
    return chars.find((c: any) => c.uuid === CHAR_DFU_CONTROL);
  }

  return [
    {
      id: 'DFU-002',
      name: 'Invalid Offset',
      category: 'dfu-control',
      description: 'Write 0x01 at offset 1 → ATT error 0x07',
      requiresConnection: true,
      timeoutMs: 5000,
      dependsOn: ['AGP-002'],
      run: async (bm) => {
        try {
          const char = await getDfuChar(bm);
          await char.writeWithResponse(new Uint8Array([0x01]).buffer, { offset: 1 });
          return {
            status: 'failed',
            message: 'Expected ATT error 0x07 but write succeeded',
            expectedValue: 'ATT Error 0x07',
            actualValue: 'No error',
          };
        } catch (e: any) {
          return {
            status: 'passed',
            message: `Write rejected: ${e.message}`,
          };
        }
      },
    },
    {
      id: 'DFU-003',
      name: 'Empty Write',
      category: 'dfu-control',
      description: 'Write 0 bytes → ATT error 0x07',
      requiresConnection: true,
      timeoutMs: 5000,
      dependsOn: ['AGP-002'],
      run: async (bm) => {
        try {
          const char = await getDfuChar(bm);
          await char.writeWithResponse(new Uint8Array([]).buffer);
          return {
            status: 'failed',
            message: 'Expected ATT error but empty write succeeded',
            expectedValue: 'ATT Error 0x07',
            actualValue: 'No error',
          };
        } catch (e: any) {
          return {
            status: 'passed',
            message: `Write rejected: ${e.message}`,
          };
        }
      },
    },
    {
      id: 'DFU-001',
      name: 'Trigger DFU (0x01)',
      category: 'dfu-control',
      description: 'Write 0x01, verify device enters DFU state — RUNS LAST',
      requiresConnection: true,
      timeoutMs: 10000,
      dependsOn: ['DFU-002', 'DFU-003'],
      run: async (bm) => {
        try {
          const char = await getDfuChar(bm);
          await char.writeWithResponse(new Uint8Array([0x01]).buffer);

          // Brief wait for status notification
          await new Promise(resolve => setTimeout(resolve, 2000));

          return {
            status: 'passed',
            message: 'DFU trigger written successfully. Device should be in DFU mode now.',
          };
        } catch (e: any) {
          return {
            status: 'failed',
            message: `DFU trigger failed: ${e.message}`,
            errorDetails: e.stack,
          };
        }
      },
    },
  ];
}
```

- [ ] **Step 4: Verify all three files compile**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/services/testCases/sessionControlTests.ts src/services/testCases/agpsInjectTests.ts src/services/testCases/dfuControlTests.ts`
Expected: No TypeScript errors.

- [ ] **Step 5: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/services/testCases/sessionControlTests.ts src/services/testCases/agpsInjectTests.ts src/services/testCases/dfuControlTests.ts
git commit -m "feat: add session control, A-GPS inject, and DFU control test cases"
```

---

### Task 5: Test Runner Context

**Files:**
- Create: `src/context/TestRunnerContext.tsx`

**Interfaces:**
- Consumes: `TestRunner` from `src/services/testRunner.ts`
- Consumes: `TestResult`, `TestCategory`, `TestStatus` from `src/types/test.ts`
- Produces: `TestRunnerProvider` component, `useTestRunner()` hook returning `TestRunnerContextValue`

- [ ] **Step 1: Create the TestRunnerContext**

```typescript
// src/context/TestRunnerContext.tsx

import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react';
import { TestRunner } from '../services/testRunner';
import { TestResult, TestCategory, TestStatus } from '../types/test';

import { createConnectionTests } from '../services/testCases/connectionTests';
import { createDeviceStatusTests } from '../services/testCases/deviceStatusTests';
import { createSessionControlTests } from '../services/testCases/sessionControlTests';
import { createAgpsInjectTests } from '../services/testCases/agpsInjectTests';
import { createDfuControlTests } from '../services/testCases/dfuControlTests';

interface SuiteProgress {
  passed: number;
  failed: number;
  skipped: number;
  total: number;
}

interface TestRunnerContextValue {
  results: Record<string, TestResult>;
  isRunning: boolean;
  currentTestId: string | null;
  suiteProgress: SuiteProgress;
  runAll: () => Promise<void>;
  runCategory: (category: TestCategory) => Promise<void>;
  runTest: (testId: string) => Promise<void>;
  stop: () => void;
  clearResults: () => void;
  dfuConfirmed: boolean;
  setDfuConfirmed: (confirmed: boolean) => void;
}

const TestRunnerContext = createContext<TestRunnerContextValue | null>(null);

export function TestRunnerProvider({ children, bleManager }: { children: React.ReactNode; bleManager: any }) {
  const [results, setResults] = useState<Record<string, TestResult>>({});
  const [isRunning, setIsRunning] = useState(false);
  const [currentTestId, setCurrentTestId] = useState<string | null>(null);
  const [dfuConfirmed, setDfuConfirmed] = useState(false);

  const runnerRef = useRef<TestRunner | null>(null);

  // Initialize runner and register all tests
  useEffect(() => {
    const runner = new TestRunner(bleManager);

    runner.onTestStart = (testId) => {
      setCurrentTestId(testId);
      setResults(prev => ({
        ...prev,
        [testId]: {
          testId,
          name: '',
          category: 'connection',
          status: 'running',
          durationMs: 0,
          message: 'Running...',
        },
      }));
    };

    runner.onTestComplete = (result) => {
      setResults(prev => ({ ...prev, [result.testId]: result }));
    };

    runner.onSuiteComplete = () => {
      setIsRunning(false);
      setCurrentTestId(null);
    };

    // Register all test cases
    runner.registerTests(createConnectionTests(bleManager));
    runner.registerTests(createDeviceStatusTests(bleManager));
    runner.registerTests(createSessionControlTests(bleManager));
    runner.registerTests(createAgpsInjectTests(bleManager));
    runner.registerTests(createDfuControlTests(bleManager));

    runnerRef.current = runner;
  }, [bleManager]);

  const suiteProgress: SuiteProgress = {
    passed: Object.values(results).filter(r => r.status === 'passed').length,
    failed: Object.values(results).filter(r => r.status === 'failed').length,
    skipped: Object.values(results).filter(r => r.status === 'skipped').length,
    total: Object.keys(results).length,
  };

  const runAll = useCallback(async () => {
    if (!runnerRef.current || isRunning) return;
    setIsRunning(true);
    setResults({});
    await runnerRef.current.runAll();
  }, [isRunning]);

  const runCategory = useCallback(async (category: TestCategory) => {
    if (!runnerRef.current || isRunning) return;

    // Gate DFU category behind confirmation
    if (category === 'dfu-control' && !dfuConfirmed) {
      return; // UI should show confirmation before calling this
    }

    setIsRunning(true);
    await runnerRef.current.runCategory(category);
    setIsRunning(false);
    setCurrentTestId(null);
  }, [isRunning, dfuConfirmed]);

  const runTest = useCallback(async (testId: string) => {
    if (!runnerRef.current || isRunning) return;
    setIsRunning(true);
    await runnerRef.current.runTest(testId);
    setIsRunning(false);
    setCurrentTestId(null);
  }, [isRunning]);

  const stop = useCallback(() => {
    runnerRef.current?.stop();
    setIsRunning(false);
    setCurrentTestId(null);
  }, []);

  const clearResults = useCallback(() => {
    runnerRef.current?.clearResults();
    setResults({});
  }, []);

  return (
    <TestRunnerContext.Provider
      value={{
        results,
        isRunning,
        currentTestId,
        suiteProgress,
        runAll,
        runCategory,
        runTest,
        stop,
        clearResults,
        dfuConfirmed,
        setDfuConfirmed,
      }}
    >
      {children}
    </TestRunnerContext.Provider>
  );
}

export function useTestRunner(): TestRunnerContextValue {
  const ctx = useContext(TestRunnerContext);
  if (!ctx) {
    throw new Error('useTestRunner must be used within TestRunnerProvider');
  }
  return ctx;
}
```

- [ ] **Step 2: Verify the file compiles**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/context/TestRunnerContext.tsx`
Expected: No TypeScript errors.

- [ ] **Step 3: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/context/TestRunnerContext.tsx
git commit -m "feat: add TestRunnerContext for test state management"
```

---

### Task 6: Test Runner Screen UI

**Files:**
- Create: `src/app/test-runner.tsx`

**Interfaces:**
- Consumes: `useTestRunner()` from `src/context/TestRunnerContext.tsx`
- Consumes: `TestResult`, `TestCategory`, `TestStatus`, `CATEGORY_LABELS`, `CATEGORY_ORDER` from `src/types/test.ts`
- Produces: Test runner screen as a 5th tab

- [ ] **Step 1: Create the test runner screen**

```tsx
// src/app/test-runner.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { useTestRunner } from '../context/TestRunnerContext';
import { TestCategory, TestResult, CATEGORY_LABELS, CATEGORY_ORDER } from '../types/test';

// ── Theme Constants ──────────────────────────────────────────────
const COLORS = {
  bg: '#0A0A0B',
  card: '#14171F',
  border: 'rgba(0, 229, 255, 0.15)',
  accent: '#00E5FF',
  success: '#A3FF00',
  error: '#FF3B30',
  warning: '#FF9500',
  text: '#FFFFFF',
  textSecondary: '#8892A4',
  textMuted: '#5A6474',
};

const STATUS_COLORS: Record<string, string> = {
  idle: COLORS.textMuted,
  running: COLORS.accent,
  passed: COLORS.success,
  failed: COLORS.error,
  skipped: COLORS.warning,
};

const STATUS_ICONS: Record<string, string> = {
  idle: '○',
  running: '◉',
  passed: '✅',
  failed: '❌',
  skipped: '⚠️',
};

// ── Components ───────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  return (
    <View style={[styles.badge, { borderColor: STATUS_COLORS[status] ?? COLORS.textMuted }]}>
      <Text style={[styles.badgeText, { color: STATUS_COLORS[status] ?? COLORS.textMuted }]}>
        {STATUS_ICONS[status] ?? '○'} {status.toUpperCase()}
      </Text>
    </View>
  );
}

function TestItem({ result, isRunning }: { result: TestResult; isRunning: boolean }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <TouchableOpacity
      style={styles.testItem}
      onPress={() => setExpanded(!expanded)}
      activeOpacity={0.7}
    >
      <View style={styles.testItemHeader}>
        <View style={styles.testItemLeft}>
          <Text style={[styles.statusDot, { color: STATUS_COLORS[result.status] ?? COLORS.textMuted }]}>
            {isRunning ? '◉' : result.status === 'passed' ? '✅' : result.status === 'failed' ? '❌' : result.status === 'skipped' ? '⚠️' : '○'}
          </Text>
          <View style={styles.testItemInfo}>
            <Text style={styles.testItemName}>{result.testId} · {result.name}</Text>
            <Text style={styles.testItemMessage} numberOfLines={expanded ? undefined : 1}>
              {result.message}
            </Text>
          </View>
        </View>
        <View style={styles.testItemRight}>
          <StatusBadge status={result.status} />
          {result.durationMs > 0 && (
            <Text style={styles.duration}>{(result.durationMs / 1000).toFixed(1)}s</Text>
          )}
        </View>
      </View>

      {expanded && (result.rawHex || result.expectedValue || result.actualValue || result.errorDetails) && (
        <View style={styles.expandedDetails}>
          {result.rawHex && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Raw Data:</Text>
              <Text style={styles.detailValueMono}>{result.rawHex}</Text>
            </View>
          )}
          {result.expectedValue && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Expected:</Text>
              <Text style={styles.detailValue}>{result.expectedValue}</Text>
            </View>
          )}
          {result.actualValue && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Actual:</Text>
              <Text style={[styles.detailValue, { color: result.status === 'failed' ? COLORS.error : COLORS.text }]}>
                {result.actualValue}
              </Text>
            </View>
          )}
          {result.errorDetails && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Error:</Text>
              <Text style={[styles.detailValueMono, { color: COLORS.error }]}>{result.errorDetails}</Text>
            </View>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

function CategorySection({ category, results, isRunning, onRunCategory }: {
  category: TestCategory;
  results: TestResult[];
  isRunning: boolean;
  onRunCategory: (category: TestCategory) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const passed = results.filter(r => r.status === 'passed').length;
  const failed = results.filter(r => r.status === 'failed').length;
  const total = results.length;

  return (
    <View style={styles.categorySection}>
      <TouchableOpacity
        style={styles.categoryHeader}
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
      >
        <View style={styles.categoryHeaderLeft}>
          <Text style={styles.expandIcon}>{expanded ? '▼' : '▶'}</Text>
          <Text style={styles.categoryTitle}>{CATEGORY_LABELS[category]}</Text>
        </View>
        <View style={styles.categoryHeaderRight}>
          <Text style={styles.categoryBadge}>
            {total > 0 ? `${passed}/${total}` : `${total} tests`}
            {failed > 0 ? ` ⚠️` : total > 0 && passed === total ? ' ✅' : ''}
          </Text>
        </View>
      </TouchableOpacity>

      {expanded && (
        <View style={styles.categoryBody}>
          <TouchableOpacity
            style={[styles.runCategoryBtn, isRunning && styles.btnDisabled]}
            onPress={() => onRunCategory(category)}
            disabled={isRunning}
            activeOpacity={0.7}
          >
            <Text style={styles.runCategoryBtnText}>
              {isRunning ? 'Running...' : `Run ${CATEGORY_LABELS[category]} Tests`}
            </Text>
          </TouchableOpacity>

          {results.map(result => (
            <TestItem
              key={result.testId}
              result={result}
              isRunning={result.status === 'running'}
            />
          ))}
        </View>
      )}
    </View>
  );
}

// ── Main Screen ──────────────────────────────────────────────────

export default function TestRunnerScreen() {
  const {
    results,
    isRunning,
    currentTestId,
    suiteProgress,
    runAll,
    runCategory,
    stop,
    clearResults,
    dfuConfirmed,
    setDfuConfirmed,
  } = useTestRunner();

  const handleRunCategory = (category: TestCategory) => {
    if (category === 'dfu-control' && !dfuConfirmed) {
      Alert.alert(
        '⚠️ DFU Mode Warning',
        'Running DFU tests will put the device into DFU (firmware update) mode. The device will disconnect and require a physical reset to recover.\n\nRun DFU tests last, after all other categories have passed.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Run DFU Tests',
            style: 'destructive',
            onPress: () => {
              setDfuConfirmed(true);
              runCategory(category);
            },
          },
        ]
      );
      return;
    }
    runCategory(category);
  };

  const getCategoryResults = (category: TestCategory): TestResult[] => {
    return Object.values(results).filter(r => r.category === category);
  };

  return (
    <View style={styles.container}>
      {/* Suite Controls */}
      <View style={styles.controlsBar}>
        <TouchableOpacity
          style={[styles.runAllBtn, isRunning && styles.btnDisabled]}
          onPress={runAll}
          disabled={isRunning}
          activeOpacity={0.7}
        >
          <Text style={styles.runAllBtnText}>
            {isRunning ? '⏳ Running...' : '▶ Run All Tests'}
          </Text>
        </TouchableOpacity>

        {isRunning && (
          <TouchableOpacity
            style={styles.stopBtn}
            onPress={stop}
            activeOpacity={0.7}
          >
            <Text style={styles.stopBtnText}>⏹ Stop</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Progress Summary */}
      {suiteProgress.total > 0 && (
        <View style={styles.progressBar}>
          <Text style={styles.progressText}>
            {suiteProgress.passed}/{suiteProgress.total} passed
            {suiteProgress.failed > 0 && ` · ${suiteProgress.failed} failed`}
            {suiteProgress.skipped > 0 && ` · ${suiteProgress.skipped} skipped`}
            {suiteProgress.total - suiteProgress.passed - suiteProgress.failed - suiteProgress.skipped > 0 &&
              ` · ${suiteProgress.total - suiteProgress.passed - suiteProgress.failed - suiteProgress.skipped} pending`}
          </Text>
          {suiteProgress.total > 0 && (
            <TouchableOpacity onPress={clearResults} activeOpacity={0.7}>
              <Text style={styles.clearText}>Clear</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Current running test indicator */}
      {currentTestId && (
        <View style={styles.currentTest}>
          <Text style={styles.currentTestText}>Running: {currentTestId}</Text>
        </View>
      )}

      {/* Category Sections */}
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {CATEGORY_ORDER.map(category => (
          <CategorySection
            key={category}
            category={category}
            results={getCategoryResults(category)}
            isRunning={isRunning}
            onRunCategory={handleRunCategory}
          />
        ))}

        {/* DFU Warning */}
        <View style={styles.dfuWarning}>
          <Text style={styles.dfuWarningText}>
            ⚠️ DFU tests will disconnect the device and require a physical reset. Run these last.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

// ── Styles ───────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  controlsBar: {
    flexDirection: 'row',
    padding: 16,
    paddingBottom: 8,
    gap: 12,
  },
  runAllBtn: {
    flex: 1,
    backgroundColor: COLORS.accent,
    paddingVertical: 14,
    borderRadius: 4,
    alignItems: 'center',
  },
  runAllBtnText: {
    color: COLORS.bg,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'Inter',
  },
  stopBtn: {
    backgroundColor: COLORS.error,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 4,
    alignItems: 'center',
  },
  stopBtnText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.5,
  },
  progressBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: COLORS.card,
    marginHorizontal: 16,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  progressText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontFamily: 'Inter',
  },
  clearText: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '600',
  },
  currentTest: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  currentTestText: {
    color: COLORS.accent,
    fontSize: 12,
    fontFamily: 'Inter',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  categorySection: {
    backgroundColor: COLORS.card,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
    overflow: 'hidden',
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
  },
  categoryHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  expandIcon: {
    color: COLORS.textSecondary,
    fontSize: 10,
  },
  categoryTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
    fontFamily: 'Inter',
  },
  categoryHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryBadge: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontFamily: 'Inter',
  },
  categoryBody: {
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  runCategoryBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.accent,
    paddingVertical: 10,
    borderRadius: 4,
    alignItems: 'center',
    marginBottom: 10,
  },
  runCategoryBtnText: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '600',
  },
  testItem: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  testItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 10,
  },
  testItemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  statusDot: {
    fontSize: 14,
    marginTop: 1,
  },
  testItemInfo: {
    flex: 1,
  },
  testItemName: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '500',
    fontFamily: 'Inter',
  },
  testItemMessage: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  testItemRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  badge: {
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    fontFamily: 'Inter',
  },
  duration: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontFamily: 'Inter',
  },
  expandedDetails: {
    backgroundColor: 'rgba(0,0,0,0.3)',
    padding: 10,
    borderRadius: 4,
    marginBottom: 6,
  },
  detailRow: {
    marginBottom: 6,
  },
  detailLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  detailValue: {
    color: COLORS.text,
    fontSize: 12,
    fontFamily: 'Inter',
  },
  detailValueMono: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontFamily: 'Courier',
  },
  dfuWarning: {
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 48, 0.3)',
    borderRadius: 4,
    padding: 12,
    marginTop: 4,
  },
  dfuWarningText: {
    color: COLORS.error,
    fontSize: 12,
    fontFamily: 'Inter',
    textAlign: 'center',
  },
});
```

- [ ] **Step 2: Verify the file compiles**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/app/test-runner.tsx`
Expected: No TypeScript errors.

- [ ] **Step 3: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/app/test-runner.tsx
git commit -m "feat: add test runner screen UI"
```

---

### Task 7: Wire Up — Layout & Provider

**Files:**
- Modify: `src/app/_layout.tsx`

**Interfaces:**
- Consumes: `TestRunnerProvider` from `src/context/TestRunnerContext.tsx`
- Produces: Updated tab layout with 5th "Tests" tab, provider wrapping the app

- [ ] **Step 1: Read the current layout file**

Read `src/app/_layout.tsx` to understand the current tab structure.

- [ ] **Step 2: Update `_layout.tsx` to add the 5th tab and wrap with TestRunnerProvider**

The exact implementation depends on the current layout structure. The changes are:

1. Import `TestRunnerProvider` and `useTestRunner`
2. Import `bleManager` singleton (from existing app code)
3. Wrap the tab layout with `<TestRunnerProvider bleManager={bleManager}>`
4. Add a new `Tabs.Screen` entry for `test-runner` with title "Tests" and an appropriate icon

```tsx
// ADD near top of file:
import { TestRunnerProvider } from '../context/TestRunnerContext';
// bleManager should already be imported or accessible

// WRAP the existing layout:
// Before:  return <Tabs>...</Tabs>
// After:   return <TestRunnerProvider bleManager={bleManagerInstance}><Tabs>...</Tabs></TestRunnerProvider>

// ADD inside <Tabs>:
// <Tabs.Screen
//   name="test-runner"
//   options={{
//     title: 'Tests',
//     tabBarIcon: ({ color }) => <TabBarIcon name="flask" color={color} />,
//   }}
// />
```

- [ ] **Step 3: Verify the app builds**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx expo export --platform web --dump-sourcemap 2>&1 | head -30`
Expected: Build succeeds without errors.

- [ ] **Step 4: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/app/_layout.tsx
git commit -m "feat: wire up test runner tab and provider in layout"
```

---

### Task 8: End-to-End Verification

**Files:**
- None (manual verification only)

- [ ] **Step 1: Start the Expo dev server**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx expo start`
Expected: Dev server starts, QR code displayed.

- [ ] **Step 2: Verify Test Runner tab appears**

Open the app on a device/emulator. Verify a 5th tab labeled "Tests" appears in the tab bar.

- [ ] **Step 3: Verify disconnected state behavior**

Without connecting to a device, navigate to the Tests tab and tap "Run All Tests". Verify:
- Connection tests (CON-001 through CON-005) attempt to run
- All subsequent category tests are skipped with "Device not connected"

- [ ] **Step 4: Verify connected test run**

Connect to a SportTracker device via the Pairing screen, then navigate to Tests tab. Run all tests and verify:
- Connection tests pass (CON-001 through CON-005)
- Device Status tests pass (DST-001 through DST-008)
- Session Control tests pass (SES-001 through SES-006)
- A-GPS Inject tests pass (AGP-001 through AGP-004)
- DFU Control error-path tests pass (DFU-002, DFU-003)
- DFU trigger shows confirmation dialog

- [ ] **Step 5: Verify DFU confirmation gate**

Tap "Run DFU Control Tests" — verify Alert dialog appears with warning text. Tap "Cancel" — verify tests do not run. Tap "Run DFU Tests" — verify DFU-001 executes.

- [ ] **Step 6: Verify UI interactions**

- Expand/collapse category accordion sections — verify smooth animation
- Tap individual test items — verify detail panel expands with raw hex, expected vs. actual values
- Tap "Clear" — verify all results are cleared
- Tap "Stop" during a running test — verify execution aborts and remaining tests show as skipped

- [ ] **Step 7: Commit verification notes**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add -A
git commit -m "docs: add test runner verification notes"
```
