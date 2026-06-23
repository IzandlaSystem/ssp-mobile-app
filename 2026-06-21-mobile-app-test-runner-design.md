# 2026-06-21 Mobile App Test Runner Design

## Overview

This document specifies the design for an in-app firmware test runner added to the SSP-S1 Expo companion app. The test runner validates the BLE GATT characteristics implemented in the SSP-S1 Phase 1 firmware on the Nordic Thingy:91X.

The test runner is an **additive feature** — it layers on top of the existing companion app design (see [`2026-06-21-ssp-stitch-testing-screens-design.md`](2026-06-21-ssp-stitch-testing-screens-design.md)) without modifying the existing 4 screens or their collapsible diagnostics panels.

## Scope

### In Scope
- 26 automated test cases across 5 categories (Connection, Device Status, Session Control, A-GPS Inject, DFU Control)
- Structured in-app test runner UI with pass/fail results, timing, and raw data dumps
- Sequential test execution with per-test timeouts
- Only tests **implemented** firmware features (skips placeholders: Session Data Stream, Session List notifications, DELETE/STREAM commands)

### Out of Scope
- Testing placeholder/planned firmware features
- Unit tests for the BLE service layer (Jest/react-native-testing-library tests are separate)
- Automated CI/CD test pipelines
- Declarative/JSON-based test definitions
- Physical hardware validation (LED patterns, button behavior)

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                  UI Layer (5 screens)                │
│  index.tsx  tracking.tsx  history.tsx  maintenance  │
│                        + test-runner.tsx (NEW)       │
├─────────────────────────────────────────────────────┤
│              State Management (2 contexts)           │
│     BleContext.tsx          TestRunnerContext (NEW)  │
├─────────────────────────────────────────────────────┤
│                Service Layer (2 services)            │
│     bleManager.ts           testRunner.ts (NEW)      │
├─────────────────────────────────────────────────────┤
│              Hardware: Thingy:91X GATT               │
│         Service UUID: 00000001-1234-...              │
└─────────────────────────────────────────────────────┘
```

### Key Principles

- **Isolation:** Test runner service and context are separate from app state. No modification to [`BleContext`](src/context/BleContext.tsx).
- **Shared BLE layer:** The test runner calls the same [`bleManager`](src/services/bleManager.ts) singleton used by the rest of the app — `writeCharacteristic`, `readCharacteristic`, `monitorCharacteristic`.
- **Additive only:** No existing files are modified. All test runner code is in new files under `src/services/`, `src/context/`, `src/types/`, and `src/app/`.

### New Files

| File | Purpose |
|------|---------|
| `src/types/test.ts` | Test case, test result, and test category type definitions |
| `src/services/testRunner.ts` | Test engine: test registration, execution, timeouts, result collection |
| `src/context/TestRunnerContext.tsx` | React context providing test state and control functions to UI |
| `src/app/test-runner.tsx` | Test runner screen (5th tab) |

## Test Runner Service Design

### Type Definitions (`src/types/test.ts`)

```typescript
type TestStatus = 'idle' | 'running' | 'passed' | 'failed' | 'skipped';

type TestCategory =
  | 'connection'
  | 'device-status'
  | 'session-control'
  | 'agps-inject'
  | 'dfu-control';

interface TestResult {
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

interface TestCase {
  id: string;
  name: string;
  category: TestCategory;
  description: string;
  requiresConnection: boolean;
  timeoutMs: number;
  dependsOn?: string[];
  run: (bleManager: BleManager) => Promise<Omit<TestResult, 'testId' | 'name' | 'category'>>;
}
```

### TestRunner Class (`src/services/testRunner.ts`)

```typescript
class TestRunner {
  constructor(bleManager: BleManager);

  registerTest(test: TestCase): void;
  runTest(testId: string): Promise<TestResult>;
  runCategory(category: TestCategory): Promise<TestResult[]>;
  runAll(): Promise<TestResult[]>;

  stop(): void;
  getResults(): TestResult[];
  clearResults(): void;

  // Callbacks for streaming results to UI
  onTestStart?: (testId: string) => void;
  onTestComplete?: (result: TestResult) => void;
  onSuiteComplete?: (results: TestResult[]) => void;
}
```

### Execution Model

- **Sequential:** Tests execute one at a time to avoid BLE command contention.
- **Timeout:** Default 5 seconds per test. Configurable via `timeoutMs` on individual test cases.
- **Pre-test guard:** If `requiresConnection` is true and the device is not connected, the test is skipped with reason `"Device not connected"`.
- **Dependency ordering:** Tests with `dependsOn` are skipped if their dependency failed.
- **Notification capture:** Tests subscribe to CCCD temporarily, collect data for the test window, then unsubscribe.
- **Stateful cleanup:** Session Control START test (SES-001) is always followed by STOP (SES-002) to return device to IDLE.
- **Abort:** `stop()` rejects the current test's promise and marks remaining queued tests as `'skipped'`.

### Dependency Graph

```
CON-001 → CON-002 → CON-003 → CON-004 → CON-005
                                            ↓
DST-001 → DST-002 → DST-003 → DST-004 → DST-005 → DST-006 → DST-007 → DST-008
                                                                          ↓
SES-003 → SES-004 → SES-005 → SES-001 → SES-006 → SES-002
                                                      ↓
AGP-003 → AGP-001 → AGP-004 → AGP-002
                                  ↓
DFU-002 → DFU-003 → DFU-001
```

## Test Cases

### Category: Connection (5 tests)

| ID | Name | Description | Timeout |
|----|------|-------------|---------|
| CON-001 | Scan & Discover | Scan for `SportTracker` advertising service UUID `00000001-...`. Verify device found. | 10s |
| CON-002 | Connect | Connect to discovered device, discover all services and characteristics. | 15s |
| CON-003 | MTU Negotiation | Request ATT MTU of 247 bytes. Verify MTU exchanged successfully (value ≥ 23). | 5s |
| CON-004 | Service Discovery | Verify exactly 6 characteristics exist under `00000001-1234-5678-9ABC-DEF012345678`. | 5s |
| CON-005 | Disconnect Cleanup | Disconnect and verify connection state is cleaned up, no stale subscriptions. | 5s |

### Category: Device Status (8 tests)
**Characteristic UUID:** `00000002-1234-5678-9ABC-DEF012345678`

| ID | Name | Description | Expected Result |
|----|------|-------------|-----------------|
| DST-001 | Read Device Status | Perform GATT read on Device Status characteristic. | Returns 8 bytes (no ATT error). |
| DST-002 | CCCD Subscribe | Enable CCCD notifications. | First notification arrives within 2 seconds. |
| DST-003 | Notification Rate | Count notifications received over 5 seconds. | 5 ± 1 notifications (1 Hz). |
| DST-004 | Payload Size | Verify each notification payload length. | Every notification is exactly 8 bytes. |
| DST-005 | Battery Range | Check `battery_pct` (byte 0) across all captured notifications. | All values in [0, 100]. |
| DST-006 | App State Valid | Check `app_state` (byte 2) across all captured notifications. | All values in {0, 1, 2, 3, 4, 5, 6}. |
| DST-007 | GNSS State Valid | Check `gnss_state` (byte 1) across all captured notifications. | All values in {0, 1, 2, 3}. |
| DST-008 | Reserved Zero | Check reserved byte (byte 3) across all captured notifications. | Always `0x00`. |

### Category: Session Control (6 tests)
**Characteristic UUID:** `00000004-1234-5678-9ABC-DEF012345678`

| ID | Name | Description | Expected Result |
|----|------|-------------|-----------------|
| SES-001 | START Command (0x01) | Write `0x01` at offset 0. Monitor Device Status for transition. | No ATT error. Device Status `app_state` transitions to 3 (WORKOUT_ACTIVE) within 5s. |
| SES-002 | STOP Command (0x02) | Write `0x02` at offset 0 (during active session). | No ATT error. Device Status `app_state` transitions to 1 (IDLE), `session_id` → 0 within 5s. |
| SES-003 | Invalid Offset | Write `0x01` at offset 1. | ATT error response `0x07` (Invalid Offset). |
| SES-004 | Empty Write | Write 0 bytes (no data). | ATT error response `0x07` (Invalid Offset). |
| SES-005 | Unknown Command | Write `0xFF` at offset 0. | No ATT error (command silently ignored). |
| SES-006 | Double START | Write `0x01` twice during active session (after SES-001). | Second write succeeds without error (silently ignored by firmware). |

### Category: A-GPS Inject (4 tests)
**Characteristic UUID:** `00000006-1234-5678-9ABC-DEF012345678`

| ID | Name | Description | Expected Result |
|----|------|-------------|-----------------|
| AGP-001 | Single Chunk | Write 100 bytes of arbitrary data at offset 0. | Write succeeds (no ATT error). |
| AGP-002 | Multi-Chunk | Write 3 sequential chunks each at offset 0 (chunk sizes: 244, 244, 100 bytes). | All 3 writes succeed. |
| AGP-003 | Invalid Offset | Write data at offset 1. | ATT error response `0x07` (Invalid Offset). |
| AGP-004 | MTU-3 Boundary | Write exactly (negotiated MTU − 3) bytes at offset 0. | Write succeeds (no ATT error). |

### Category: DFU Control (3 tests — RUN LAST)
**Characteristic UUID:** `00000007-1234-5678-9ABC-DEF012345678`

| ID | Name | Description | Expected Result |
|----|------|-------------|-----------------|
| DFU-002 | Invalid Offset | Write `0x01` at offset 1. | ATT error response `0x07` (Invalid Offset). |
| DFU-003 | Empty Write | Write 0 bytes. | ATT error response `0x07` (Invalid Offset). |
| DFU-001 | Trigger DFU (0x01) | Write `0x01` at offset 0. Confirm status transition. **Runs last — disconnects device.** | No ATT error. Device Status `app_state` transitions to 5 (DFU). |

**Note:** DFU-002 and DFU-003 are safe (error path tests). DFU-001 is destructive — it transitions the device to DFU mode, after which a physical reset is required. A confirmation dialog gates DFU-001 execution.

## Test Runner UI Design

### Screen: Test Runner (`src/app/test-runner.tsx`)

Fifth tab in the app's tab bar, following the "Dark Sporty Performance" design system:

- **Background:** `#0A0A0B` (near-black charcoal)
- **Containers:** `#14171F` (deep navy) with 1px `#00E5FF` at 15% opacity border, 4px border-radius
- **Accents:** `#00E5FF` (electric blue) for primary actions
- **Success:** `#A3FF00` (neon green) for passed tests
- **Error:** `#FF3B30` (warning red) for failed tests
- **Typography:** Inter, monospaced for raw data

### Layout (top to bottom)

**1. Connection Prerequisite Bar**
- Shows connected device name + RSSI when connected
- If disconnected: warning with shortcut link to Pairing screen
- Green (`#A3FF00`) or red (`#FF3B30`) status dot

**2. Suite Controls**
- "Run All Tests" button (electric blue, full width)
- "Stop" abort button (warning red, visible only during execution)
- Progress summary: `18/26 passed · 3 failed · 5 pending`

**3. Category Accordion Sections**
Each category is a collapsible section:
- Header: category name + aggregate badge (`5/5 ✅` or `3/5 ⚠️`)
- "Run Category" button per section
- Expanded body: list of individual test items

**4. Individual Test Item**
```
┌────────────────────────────────────────────────┐
│ ● DST-003  Notify Rate              PASSED 1.2s│
│   ✅ 5 notifications in 5 seconds               │
│   ▶ Show raw data                               │
├────────────────────────────────────────────────┤
│ ● SES-001  START Command            FAILED 4.8s│
│   ❌ Expected app_state=3, got 1                │
│   ▶ Show details                                │
│     Raw: 01 00 01 00 00 00 00 00                │
│     Expected app_state: 3 (WORKOUT_ACTIVE)       │
│     Actual app_state: 1 (IDLE)                  │
└────────────────────────────────────────────────┘
```
- Status indicator: gray dot (idle), blue spinner (running), green check (passed), red X (failed)
- Duration right-aligned
- Expandable detail: raw hex dump, expected vs. actual values, error details

**5. DFU Warning Banner**
- Persistent warning at bottom of DFU category section
- Text: "DFU tests will disconnect the device and require a physical reset"

## Context & State Management

### TestRunnerContext (`src/context/TestRunnerContext.tsx`)

```typescript
interface TestRunnerContextValue {
  // State
  results: Map<string, TestResult>;
  isRunning: boolean;
  currentTestId: string | null;
  suiteProgress: { passed: number; failed: number; skipped: number; total: number };

  // Actions
  runAll: () => Promise<void>;
  runCategory: (category: TestCategory) => Promise<void>;
  runTest: (testId: string) => Promise<void>;
  stop: () => void;
  clearResults: () => void;
}
```

The context reads `isConnected` from [`BleContext`](src/context/BleContext.tsx) to determine whether connection-dependent tests can run. It does not modify BleContext state.

## Data Flow

```
User taps "Run All"
  → TestRunnerContext.runAll()
    → TestRunner.runAll()
      → for each test (ordered by category, respecting dependencies):
          1. Check requiresConnection guard → skip if disconnected
          2. Check dependsOn → skip if dependency failed
          3. Fire onTestStart(testId) → Context updates UI to 'running'
          4. Execute test.run(bleManager):
             - GATT read/write/subscribe via bleManager
             - Collect raw data, compare to expected values
             - Return TestResult (omitting id/name/category)
          5. On timeout → return failed result
          6. Fire onTestComplete(result) → Context updates UI
      → Fire onSuiteComplete(results)

UI subscribes via useTestRunner() hook:
  - Real-time test status updates via React setState
  - Expandable detail panels for failed tests
```

### Notification Capture Pattern

For tests requiring Device Status notifications (DST-002 through DST-008):

1. Test subscribes to Device Status CCCD via `bleManager.monitorCharacteristic()`
2. Collects notifications into a buffer for the test window duration
3. After window expires, unsubscribes
4. Runs assertions against the collected buffer (count, size, value ranges)

## Error Handling

| Scenario | Behavior |
|----------|----------|
| Device not connected, test requires connection | Skip test with message `"Device not connected"` |
| Test exceeds timeout | Mark as failed with message `"Timeout after {N}ms"` |
| ATT error from firmware | Capture error code, mark as failed with `"ATT Error 0x{code}"` |
| Unexpected notification format | Mark as failed with `"Invalid payload: expected {N} bytes, got {M}"` |
| bleManager throws exception | Catch error, mark as failed with error message |
| User taps "Stop" during execution | Abort current test promise, mark remaining as skipped |
| DFU trigger disconnects device | DFU-001 is last test; subsequent tests are unreachable |

## Verification

### Manual Verification Steps

1. **Test Runner Tab Visible:** Open app, verify 5th tab "Test Runner" appears in tab bar.
2. **Connection Guard:** Without connecting to device, tap "Run All" — connection tests should fail/skip, others should skip.
3. **Connection Tests Pass:** Connect to SportTracker, run Connection category — all 5 tests should pass.
4. **Device Status Tests Pass:** Run Device Status category while connected — all 8 tests should pass.
5. **Session Control Flow:** Run Session Control category — START transitions device to WORKOUT_ACTIVE, STOP returns to IDLE. Error tests (invalid offset, empty write) return ATT 0x07.
6. **A-GPS Tests:** Run A-GPS category — single and multi-chunk writes succeed, invalid offset returns error.
7. **DFU Safety Gate:** Tap DFU category "Run" — confirmation dialog appears. Cancel should abort.
8. **DFU Trigger:** Run DFU-001 with confirmation — device transitions to DFU state, app disconnects.
9. **Suite Summary:** After running all tests, verify progress summary shows correct pass/fail/skip counts.

## References

- [Mobile Protocol Reference](../mobile-protocol.md) — GATT characteristic specifications
- [BLE Services Reference](../ble-services.md) — BLE stack configuration
- [Screen Designs Spec](2026-06-21-ssp-stitch-testing-screens-design.md) — Existing 4-screen design
- [Implementation Plan](../../plans/2026-06-21-mobile-app-implementation-plan.md) — Existing app implementation plan
