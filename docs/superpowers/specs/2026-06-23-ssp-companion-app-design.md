# SSP-S1 Companion App Design

> **Date:** 2026-06-23
> **Status:** Approved
> **Replaces:** 2026-06-21-mobile-app-test-runner-design.md, 2026-06-21-mobile-app-test-runner-plan.md
> **Design tokens:** Kinetic Technical (from stitch-screens/DESIGN.md)
> **Tech stack:** Expo SDK 56, React Native, TypeScript, Expo Router (file-based), NativeTabs, react-native-ble-plx

## Overview

Complete SSP-S1 companion app for the Nordic Thingy:91X sport tracker. 5 screens covering device pairing, live tracking, session history, maintenance diagnostics, and firmware testing. Built with ponytail-minimal architecture — fewest files, simplest patterns, no speculative abstractions.

## Architecture

### Ponytail-Minimal File Structure

```
src/
  types.ts                      ← all shared types in one file
  services/
    ble.ts                      ← bleManager singleton + BleContext + useBle hook
    testRunner.ts               ← TestRunner class + useTestRunner hook
    testCases.ts                ← all 26 test cases, factory functions per category
  components/
    ui/
      status-badge.tsx          ← pass/fail/connected/idle status indicator
      data-card.tsx             ← metric card (label, value, unit, trend)
      technical-chip.tsx        ← HUD-style uppercase label chip
      glow-button.tsx           ← primary/secondary/danger action button
      accordion-section.tsx     ← collapsible category section
      connection-bar.tsx        ← device connection status bar (reads useBle)
  app/
    _layout.tsx                 ← 5-tab NativeTabs layout + BleProvider wrapper
    index.tsx                   ← Device Pairing + BLE Diagnostics
    tracking.tsx                ← Live Activity Tracking + Session Control
    history.tsx                 ← Session Sync History
    diagnostics.tsx             ← Maintenance Diagnostics
    test-runner.tsx             ← Firmware Test Runner
  constants/
    theme.ts                    ← Kinetic Technical design tokens
```

### Data Flow

```
_layout.tsx
  └─ BleProvider (wraps entire app)
       └─ NativeTabs (5 tabs)
            ├─ index.tsx        → useBle() directly
            ├─ tracking.tsx     → useBle() directly
            ├─ history.tsx      → useBle() directly
            ├─ diagnostics.tsx  → useBle() directly
            └─ test-runner.tsx  → useTestRunner(bleManager)
                                    └─ imports testCases from testCases.ts
```

### What Was Removed (vs Original Plan)

| Original | Ponytail Replacement | Rationale |
|----------|---------------------|-----------|
| `types/test.ts` (separate) | `types.ts` (single file) | All types fit in <100 lines |
| `BleContext.tsx` + `bleManager.ts` | `services/ble.ts` | Always co-dependent, one export surface |
| `TestRunnerContext.tsx` (150 lines) | `useTestRunner()` hook (30 lines) | Thin wrapper around class callbacks |
| 5 test case files | `testCases.ts` (1 file) | Each factory is ~80 lines, 5 files = unnecessary navigation |
| Inline StyleSheet (500+ lines) | `theme.ts` tokens + shared components | Screens drop to ~200 lines each |
| Unicode status icons | `@expo/vector-icons` (MaterialCommunityIcons) | Already bundled with Expo |

## BLE Foundation

### `services/ble.ts` — Single File, Three Exports

**bleManager** — singleton object (not a class):

```
startScan(uuids?: string[])        → void
stopScan()                          → void
connectToDevice(id: string)         → Promise<void>
disconnect()                        → Promise<void>
isConnected()                       → boolean
getConnectedDevice()                → Device | null
readCharacteristic(uuid: string)    → Promise<Uint8Array>
writeCharacteristic(uuid, data, offset?) → Promise<void>
monitorCharacteristic(uuid, callback) → { remove(): void }
requestMTU(size: number)            → Promise<number>
getMTU()                            → number
```

**BleProvider** — React context provider:

State managed internally:
- `isScanning: boolean`
- `devices: DiscoveredDevice[]`
- `connectedDevice: Device | null`
- `isConnected: boolean` (derived)
- `rssi: number | null`

**useBle()** — consumer hook returning state + all bleManager actions.

Error handling: All BLE operations throw `{ code, message }`. No retry logic in the service layer — retry belongs at the UI level.

## Design System (Kinetic Technical)

### Colors

| Token | Value | Usage |
|-------|-------|-------|
| `background` | `#0A0A0B` | Deepest canvas |
| `surface` | `#14171F` | Cards, containers |
| `surfaceRaised` | `#1C202B` | Modals, popovers |
| `accent` | `#00E5FF` | Primary actions, active states |
| `accentMuted` | `rgba(0,229,255,0.15)` | Borders, dividers |
| `success` | `#A3FF00` | Passed, connected, in-zone |
| `error` | `#FF3B30` | Failed, disconnected, alerts |
| `warning` | `#FF9500` | Skipped, attention |
| `text` | `#FFFFFF` | Primary text |
| `textSecondary` | `#8892A4` | Secondary text |
| `textMuted` | `#5A6474` | Tertiary, labels |

### Typography (Inter only)

| Scale | Size | Weight | Line | Usage |
|-------|------|--------|------|-------|
| `headline` | 32px | 700 | 1.2 | Screen titles |
| `title` | 18px | 600 | 1.4 | Section headers |
| `body` | 16px | 400 | 1.5 | Body text |
| `label` | 12px | 500 | 1.0 | Uppercase technical labels, monospace |
| `stats` | 40px | 800 | 1.0 | Metric values |

Font variant: `tabular-nums` on all numerical displays.

### Spacing & Shape

- 4px baseline grid: `[4, 8, 12, 16, 24, 32, 40]`
- 4px border-radius on all interactive elements
- No shadows — depth via tonal layering and glow effects

### Icons

- `@expo/vector-icons` (MaterialCommunityIcons for status, Ionicons for tab bar)
- Tab icons: `bluetooth` | `pulse` | `time` | `construct` | `flask`

### Shared Components (6)

| Component | Props | Used By |
|-----------|-------|---------|
| `StatusBadge` | `status, color?` | All 5 screens |
| `DataCard` | `label, value, unit?, trend?` | Tracking, Diagnostics, History |
| `TechnicalChip` | `label, active?` | All screens |
| `GlowButton` | `title, variant, onPress, disabled?` | All screens |
| `AccordionSection` | `title, badge?, children, defaultExpanded?` | Test Runner, Diagnostics |
| `ConnectionBar` | (reads useBle internally) | Tracking, Diagnostics, Test Runner, History |

## Screen Designs

### 1. Device Pairing + BLE Diagnostics (`index.tsx`)

- Scan trigger (primary glow button)
- Device list: name, RSSI bars, connect button per device
- When connected: GATT service/characteristic tree (read-only), MTU display, disconnect button
- Connection error states with retry

### 2. Live Activity Tracking + Session Control (`tracking.tsx`)

- ConnectionBar at top
- DataCard grid (2×2): battery%, app_state, gnss_state, uptime
- Session control: START (0x01) / STOP (0x02) buttons
- Session status: TechnicalChip showing current state
- Real-time notification log (ScrollView, monospace, newest first)

### 3. Session Sync History (`history.tsx`)

- ConnectionBar at top
- FlatList of sessions: date, duration, status
- Tap to expand session details
- Pull-to-refresh
- Empty state when no sessions synced

### 4. Maintenance Diagnostics (`diagnostics.tsx`)

- ConnectionBar at top
- AccordionSection: System Info (firmware, hardware, uptime, battery health)
- AccordionSection: BLE Stats (packets, retransmits, RSSI trend)
- AccordionSection: Error Log (timestamped, severity-chipped)
- Export Diagnostics button

### 5. Firmware Test Runner (`test-runner.tsx`)

- ConnectionBar at top
- "Run All Tests" primary button + Stop button (during execution)
- Progress bar: "18/26 passed · 3 failed · 5 pending"
- 5 AccordionSections (one per test category) with per-category run button
- Test items: StatusBadge + ID·name + duration + expandable raw data
- DFU warning banner (persistent)
- DFU gate: Alert.alert confirmation before DFU-001 executes

## Test Runner Design

### TestRunner Class

```typescript
class TestRunner {
  constructor(bleManager)
  registerTests(tests: TestCase[])
  runAll(): Promise<TestResult[]>
  runCategory(category: TestCategory): Promise<TestResult[]>
  runTest(testId: string): Promise<TestResult>
  stop(): void
  onTestStart?: (testId: string) => void
  onTestComplete?: (result: TestResult) => void
  onSuiteComplete?: (results: TestResult[]) => void
}
```

Execution model:
- Sequential only (no parallel BLE operations)
- Per-test timeout via Promise.race (default 5s, configurable per test)
- Dependency ordering via topological sort within categories
- Pre-test guards: connection check, dependency status check
- DFU-001 always runs last, gated behind Alert.alert confirmation

### useTestRunner Hook

```typescript
function useTestRunner(bleManager): {
  results: Record<string, TestResult>
  isRunning: boolean
  currentTestId: string | null
  suiteProgress: { passed, failed, skipped, total }
  runAll: () => Promise<void>
  runCategory: (category) => Promise<void>
  stop: () => void
  clearResults: () => void
}
```

Binds TestRunner callbacks to React useState internally.

### Test Cases (26 total)

| Category | Count | Factory | Test IDs |
|----------|-------|---------|----------|
| Connection | 5 | `createConnectionTests()` | CON-001 → CON-005 |
| Device Status | 8 | `createDeviceStatusTests()` | DST-001 → DST-008 |
| Session Control | 6 | `createSessionControlTests()` | SES-001 → SES-006 |
| A-GPS Inject | 4 | `createAgpsInjectTests()` | AGP-001 → AGP-004 |
| DFU Control | 3 | `createDfuControlTests()` | DFU-001 → DFU-003 |

Dependency chain: CON → DST → SES → AGP → DFU. Tests within each category also have internal dependencies (e.g., DST-001 → DST-002 → DST-003…).

### Test Execution Order

```
CON-001 → CON-002 → CON-003 → CON-004 → CON-005
                                            ↓
DST-001 → DST-002 → DST-003 → DST-004 → DST-005 → DST-006 → DST-007 → DST-008
                                                                          ↓
SES-003 → SES-004 → SES-005 → SES-001 → SES-006 → SES-002
                                                      ↓
AGP-003 → AGP-001 → AGP-004 → AGP-002
                                  ↓
DFU-002 → DFU-003 → DFU-001 (gated by Alert.alert)
```

## Error Handling

| Scenario | Behavior |
|----------|----------|
| Device not connected, test requires connection | Skip with "Device not connected" |
| Test exceeds timeout | Failed with "Timeout after Nms" |
| ATT error from firmware | Failed with "ATT Error 0x{code}" |
| Invalid payload format | Failed with expected vs actual |
| bleManager throws | Failed with error message + stack |
| User taps Stop | Abort current, mark remaining skipped |
| DFU triggers disconnect | DFU-001 is last; subsequent unreachable |

## Out of Scope

- Testing placeholder firmware features (Session Data Stream, Session List notifications, DELETE/STREAM commands)
- Automated CI/CD test pipelines
- Physical hardware validation (LED patterns, buttons)
- Light theme variant (app is dark-only)
- Offline support beyond basic error messaging

## References

- [stitch-screens/DESIGN.md](../../stitch-screens/DESIGN.md) — Kinetic Technical design tokens
- [stitch-screens/Device_Pairing_BLE_Diagnostics.html](../../stitch-screens/Device_Pairing_BLE_Diagnostics.html)
- [stitch-screens/Live_Activity_Tracking_Session_Control.html](../../stitch-screens/Live_Activity_Tracking_Session_Control.html)
- [stitch-screens/Session_Sync_History.html](../../stitch-screens/Session_Sync_History.html)
- [stitch-screens/Maintenance_Diagnostics.html](../../stitch-screens/Maintenance_Diagnostics.html)
- [stitch-screens/Firmware_Test_Runner.html](../../stitch-screens/Firmware_Test_Runner.html)
- [2026-06-21-mobile-app-test-runner-design.md](../../2026-06-21-mobile-app-test-runner-design.md) — superseded
- [2026-06-21-mobile-app-test-runner-plan.md](../../2026-06-21-mobile-app-test-runner-plan.md) — superseded
