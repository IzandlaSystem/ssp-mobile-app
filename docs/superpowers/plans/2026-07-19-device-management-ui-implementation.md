# SSP Device Management UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a role-aware, UI-only SSP tracker management experience with a device hub, simulated pairing wizard, organisation assignment, device details, and explicitly simulated connect, sync, and update actions.

**Architecture:** Put device types, deterministic mock state, and shared Gluestack screens under `src/features/devices`. Keep Coach and Player Expo Router files as thin wrappers that provide role context and route destinations. A role-scoped provider in each role layout keeps mock state alive across Hub, Add Device, and Device Details navigation without introducing persistence or BLE dependencies.

**Tech Stack:** Expo SDK 56, React Native 0.85, Expo Router 56, React 19, TypeScript 6, Gluestack UI v5, NativeWind v5, Lucide React Native, Node built-in test runner.

## Global Constraints

- This phase is UI and local mock interactions only; add no BLE, persistence, Supabase, or firmware integration.
- Coaches manage all trackers registered to the active organisation; players see only trackers registered to their own account.
- Every simulated hardware operation must be visibly labelled **Demo** and must state that no hardware was contacted.
- Use existing Gluestack UI components and local wrappers before creating custom primitives; add no UI dependency.
- Use semantic theme tokens and the existing SSP typography and 4/8-point spacing rhythm.
- Minimum touch targets are 44×44 pt on iOS and 48×48 dp on Android.
- Support safe areas, light/dark themes, Dynamic Type, screen readers, reduced motion, and native back behaviour.
- Storage must be expressed as remaining session capacity, not only raw bytes.
- Destructive unlinking requires confirmation and names the affected tracker.
- Navigation must have a valid Device Hub fallback and must not depend exclusively on `router.back()` history.

## Resume Checklist

If another model or engineer continues this plan:

- [ ] Run `git status --short` and preserve unrelated user changes.
- [ ] Read `docs/superpowers/specs/2026-07-19-device-management-ui-design.md` completely.
- [ ] Read this plan and begin at the first unchecked task step.
- [ ] Use `apply_patch` for manual edits.
- [ ] Run the exact focused test after each implementation step.
- [ ] Mark completed checkboxes in this file after each verified step.
- [ ] Commit only the files named by the current task.
- [ ] Record the resulting commit hash beside that task before continuing.
- [ ] Do not start BLE, Supabase, persistence, or firmware work.

## File Map

### Create

- `src/features/devices/types.ts` — device, discovery, activity, role, operation, and warranty types.
- `src/features/devices/mock-devices.ts` — organisation, player, discovery, roster, and activity fixtures.
- `src/features/devices/device-state.ts` — pure reducer, selectors, validation, and deterministic transitions.
- `src/features/devices/device-state.test.mjs` — pure state and role-scope tests.
- `src/features/devices/DeviceDemoProvider.tsx` — role-scoped context and timed Demo operations.
- `src/features/devices/components/DemoModeBanner.tsx` — truthful preview notice.
- `src/features/devices/components/DeviceStatusBadge.tsx` — accessible connection/update status.
- `src/features/devices/components/DeviceRow.tsx` — reusable device-list row.
- `src/features/devices/components/SessionCapacity.tsx` — sessions-remaining storage visual.
- `src/features/devices/DeviceHubScreen.tsx` — organisation/player list and bulk actions.
- `src/features/devices/AddDeviceScreen.tsx` — three-step UI-only pairing wizard.
- `src/features/devices/DeviceDetailsScreen.tsx` — health, storage, ownership, warranty, activity, and actions.
- `src/features/devices/device-ui-source.test.mjs` — route, truthfulness, accessibility, and role-contract checks.
- `src/features/devices/index.ts` — public feature exports.
- `src/app/(coach)/device/add.tsx` — coach pairing route wrapper.
- `src/app/(coach)/device/[id].tsx` — coach detail route wrapper.
- `src/app/(player)/device/add.tsx` — player pairing route wrapper.
- `src/app/(player)/device/[id].tsx` — player detail route wrapper.

### Modify

- `src/app/(coach)/_layout.tsx` — install coach-scoped provider and register device child routes.
- `src/app/(player)/_layout.tsx` — install player-scoped provider and register device child routes.
- `src/app/(coach)/device.tsx` — replace the single-device settings UI with a thin Coach Hub wrapper.
- `src/app/(player)/device.tsx` — replace the single-device settings UI with a thin Player Hub wrapper.
- `src/components/dashboard/ux-truth-source.test.mjs` — replace obsolete assertions about disabled device rows with the Demo-mode contract.

### Do not modify

- `src/services/ble.tsx` or any hardware service.
- Supabase schema, migrations, policies, or client modules.
- Expo application identifiers or native project configuration.
- Existing dashboard, analytics, session, heatmap, onboarding, or tab-bar behaviour.

---

### Task 1: Define the device domain and deterministic state transitions

**Files:**

- Create: `src/features/devices/types.ts`
- Create: `src/features/devices/mock-devices.ts`
- Create: `src/features/devices/device-state.ts`
- Create: `src/features/devices/device-state.test.mjs`

**Interfaces:**

- Produces: `DeviceRole`, `RegisteredDevice`, `DiscoveredDevice`, `DeviceActivity`, `DeviceState`, and `DeviceAction`.
- Produces: `deviceReducer(state, action): DeviceState`.
- Produces: `selectVisibleDevices(state, role): RegisteredDevice[]`.
- Produces: `getWarrantyStatus(expiresAt, now): WarrantyStatus`.
- Produces: `getRemainingSessionSlots(device): number`.
- Produces: `validateDeviceName(value): string | undefined`.
- Consumes: no feature-local interfaces.

- [x] **Step 1: Write the failing reducer and selector tests**

Create `src/features/devices/device-state.test.mjs`:

```js
import assert from "node:assert/strict";
import test from "node:test";

let stateModule;
let fixtures;
try {
  stateModule = await import("./device-state.ts");
  fixtures = await import("./mock-devices.ts");
} catch {
  // The first run is expected to fail until the modules exist.
}

test("coach sees organisation inventory while player sees owned devices", () => {
  assert.ok(stateModule);
  assert.ok(fixtures);
  const state = stateModule.createInitialDeviceState();
  assert.equal(stateModule.selectVisibleDevices(state, "coach").length, 4);
  assert.equal(stateModule.selectVisibleDevices(state, "player").length, 2);
  assert.ok(
    stateModule
      .selectVisibleDevices(state, "coach")
      .every((device) => device.organisationId === "org-izandla"),
  );
  assert.ok(
    stateModule
      .selectVisibleDevices(state, "player")
      .every((device) => device.ownerPlayerId === "p1"),
  );
});

test("adding, assigning, renaming, syncing, updating, connecting, and unlinking are deterministic", () => {
  assert.ok(stateModule);
  let state = stateModule.createInitialDeviceState();
  state = stateModule.deviceReducer(state, {
    type: "deviceAdded",
    discoveryId: "nearby-3",
    name: "Right Wing Tracker",
    role: "coach",
    playerId: undefined,
  });
  const added = state.devices.at(-1);
  assert.equal(added.name, "Right Wing Tracker");
  assert.equal(added.assignedPlayerId, undefined);

  state = stateModule.deviceReducer(state, {
    type: "deviceAssigned",
    deviceId: added.id,
    playerId: "p2",
  });
  state = stateModule.deviceReducer(state, {
    type: "deviceRenamed",
    deviceId: added.id,
    name: "Lebo Match Unit",
  });
  state = stateModule.deviceReducer(state, {
    type: "connectionChanged",
    deviceId: added.id,
    status: "connected",
  });
  state = stateModule.deviceReducer(state, {
    type: "deviceSynced",
    deviceId: added.id,
    at: "2026-07-19T12:00:00.000Z",
  });
  state = stateModule.deviceReducer(state, {
    type: "deviceUpdated",
    deviceId: added.id,
    at: "2026-07-19T12:01:00.000Z",
  });

  const changed = state.devices.find((device) => device.id === added.id);
  assert.equal(changed.assignedPlayerId, "p2");
  assert.equal(changed.name, "Lebo Match Unit");
  assert.equal(changed.connectionStatus, "connected");
  assert.equal(changed.lastSyncedAt, "2026-07-19T12:00:00.000Z");
  assert.equal(changed.firmwareVersion, changed.availableFirmwareVersion);

  state = stateModule.deviceReducer(state, {
    type: "deviceUnlinked",
    deviceId: added.id,
  });
  assert.equal(state.devices.some((device) => device.id === added.id), false);
});

test("capacity, warranty, and name validation expose user-facing semantics", () => {
  assert.ok(stateModule);
  const state = stateModule.createInitialDeviceState();
  assert.equal(stateModule.getRemainingSessionSlots(state.devices[0]), 12);
  assert.equal(
    stateModule.getWarrantyStatus(
      "2027-04-30T00:00:00.000Z",
      new Date("2026-07-19T00:00:00.000Z"),
    ),
    "active",
  );
  assert.equal(
    stateModule.getWarrantyStatus(
      "2026-08-01T00:00:00.000Z",
      new Date("2026-07-19T00:00:00.000Z"),
    ),
    "expiring-soon",
  );
  assert.equal(
    stateModule.getWarrantyStatus(
      "2026-01-01T00:00:00.000Z",
      new Date("2026-07-19T00:00:00.000Z"),
    ),
    "expired",
  );
  assert.equal(stateModule.validateDeviceName("   "), "Enter a device name");
  assert.equal(
    stateModule.validateDeviceName("x".repeat(41)),
    "Use 40 characters or fewer",
  );
  assert.equal(stateModule.validateDeviceName("Training Unit 4"), undefined);
});
```

- [x] **Step 2: Run the focused test and confirm the red state**

Run:

```bash
node --test src/features/devices/device-state.test.mjs
```

Expected: FAIL because `device-state.ts` and `mock-devices.ts` do not exist.

- [x] **Step 3: Add the exact domain types**

Create `src/features/devices/types.ts` with these public shapes:

```ts
export type DeviceRole = "coach" | "player";
export type ConnectionStatus = "connected" | "disconnected" | "connecting";
export type OperationKind = "connect" | "sync" | "update" | "sync-all" | "update-all";
export type WarrantyStatus = "active" | "expiring-soon" | "expired";

export type DeviceActivity = {
  id: string;
  kind: "registered" | "assigned" | "renamed" | "connected" | "synced" | "updated";
  label: string;
  occurredAt: string;
};

export type RegisteredDevice = {
  id: string;
  name: string;
  model: "SSP-S1";
  serialNumber: string;
  organisationId: string;
  ownerPlayerId?: string;
  assignedPlayerId?: string;
  connectionStatus: ConnectionStatus;
  batteryPercent: number;
  lifetimeSessionsRecorded: number;
  pendingSessionUploads: number;
  sessionSlotsUsed: number;
  sessionSlotsTotal: number;
  firmwareVersion: string;
  availableFirmwareVersion?: string;
  registeredAt: string;
  lastSyncedAt?: string;
  warrantyExpiresAt: string;
  activity: DeviceActivity[];
};

export type DiscoveredDevice = {
  id: string;
  model: "SSP-S1";
  serialNumber: string;
  signal: "strong" | "nearby" | "weak";
  registered: boolean;
};

export type MockPlayerOption = { id: string; name: string };

export type DeviceOperation = {
  kind: OperationKind;
  deviceIds: string[];
  status: "running" | "succeeded" | "failed";
  message: string;
};

export type DeviceState = {
  devices: RegisteredDevice[];
  discoveredDevices: DiscoveredDevice[];
  players: MockPlayerOption[];
  activeOperation?: DeviceOperation;
};

export type DeviceAction =
  | { type: "deviceAdded"; discoveryId: string; name: string; role: DeviceRole; playerId?: string }
  | { type: "deviceAssigned"; deviceId: string; playerId?: string }
  | { type: "deviceRenamed"; deviceId: string; name: string }
  | { type: "connectionChanged"; deviceId: string; status: ConnectionStatus }
  | { type: "deviceSynced"; deviceId: string; at: string }
  | { type: "deviceUpdated"; deviceId: string; at: string }
  | { type: "deviceUnlinked"; deviceId: string }
  | { type: "operationStarted"; operation: DeviceOperation }
  | { type: "operationFinished"; operation: DeviceOperation };
```

- [x] **Step 4: Add representative mock inventory and discovery results**

Create `src/features/devices/mock-devices.ts`. Export exactly:

```ts
import type { DiscoveredDevice, MockPlayerOption, RegisteredDevice } from "./types";

export const ACTIVE_ORGANISATION_ID = "org-izandla";
export const ACTIVE_PLAYER_ID = "p1";

export const MOCK_DEVICE_PLAYERS: MockPlayerOption[] = [
  { id: "p1", name: "S. Mokoena" },
  { id: "p2", name: "L. Adams" },
  { id: "p3", name: "T. Nkosi" },
  { id: "p4", name: "J. Pieterse" },
];

export const MOCK_REGISTERED_DEVICES: RegisteredDevice[] = [
  {
    id: "device-1",
    name: "Sipho Match Unit",
    model: "SSP-S1",
    serialNumber: "SSP-S1-0042",
    organisationId: ACTIVE_ORGANISATION_ID,
    ownerPlayerId: ACTIVE_PLAYER_ID,
    assignedPlayerId: ACTIVE_PLAYER_ID,
    connectionStatus: "connected",
    batteryPercent: 78,
    lifetimeSessionsRecorded: 84,
    pendingSessionUploads: 2,
    sessionSlotsUsed: 8,
    sessionSlotsTotal: 20,
    firmwareVersion: "v1.4.2",
    availableFirmwareVersion: "v1.5.0",
    registeredAt: "2026-02-14T09:00:00.000Z",
    lastSyncedAt: "2026-07-19T08:30:00.000Z",
    warrantyExpiresAt: "2027-04-30T00:00:00.000Z",
    activity: [
      { id: "a-1", kind: "synced", label: "Demo sync completed", occurredAt: "2026-07-19T08:30:00.000Z" },
      { id: "a-2", kind: "registered", label: "Registered to Izandla Academy", occurredAt: "2026-02-14T09:00:00.000Z" },
    ],
  },
  {
    id: "device-2",
    name: "Midfield Unit 02",
    model: "SSP-S1",
    serialNumber: "SSP-S1-0048",
    organisationId: ACTIVE_ORGANISATION_ID,
    assignedPlayerId: "p2",
    connectionStatus: "disconnected",
    batteryPercent: 41,
    lifetimeSessionsRecorded: 61,
    pendingSessionUploads: 3,
    sessionSlotsUsed: 17,
    sessionSlotsTotal: 20,
    firmwareVersion: "v1.5.0",
    registeredAt: "2026-03-02T09:00:00.000Z",
    lastSyncedAt: "2026-07-18T16:15:00.000Z",
    warrantyExpiresAt: "2026-08-01T00:00:00.000Z",
    activity: [],
  },
  {
    id: "device-3",
    name: "Defence Unit 03",
    model: "SSP-S1",
    serialNumber: "SSP-S1-0051",
    organisationId: ACTIVE_ORGANISATION_ID,
    assignedPlayerId: "p4",
    connectionStatus: "connected",
    batteryPercent: 92,
    lifetimeSessionsRecorded: 37,
    pendingSessionUploads: 0,
    sessionSlotsUsed: 3,
    sessionSlotsTotal: 20,
    firmwareVersion: "v1.5.0",
    registeredAt: "2026-03-11T09:00:00.000Z",
    lastSyncedAt: "2026-07-19T07:45:00.000Z",
    warrantyExpiresAt: "2027-05-12T00:00:00.000Z",
    activity: [],
  },
  {
    id: "device-4",
    name: "Unassigned Tracker",
    model: "SSP-S1",
    serialNumber: "SSP-S1-0059",
    organisationId: ACTIVE_ORGANISATION_ID,
    connectionStatus: "disconnected",
    batteryPercent: 12,
    lifetimeSessionsRecorded: 112,
    pendingSessionUploads: 20,
    sessionSlotsUsed: 20,
    sessionSlotsTotal: 20,
    firmwareVersion: "v1.4.2",
    availableFirmwareVersion: "v1.5.0",
    registeredAt: "2025-01-20T09:00:00.000Z",
    warrantyExpiresAt: "2026-01-20T00:00:00.000Z",
    activity: [],
  },
  {
    id: "device-player-2",
    name: "Personal Training Unit",
    model: "SSP-S1",
    serialNumber: "SSP-S1-0062",
    organisationId: "org-personal",
    ownerPlayerId: ACTIVE_PLAYER_ID,
    connectionStatus: "disconnected",
    batteryPercent: 66,
    lifetimeSessionsRecorded: 29,
    pendingSessionUploads: 5,
    sessionSlotsUsed: 5,
    sessionSlotsTotal: 20,
    firmwareVersion: "v1.5.0",
    registeredAt: "2026-05-08T09:00:00.000Z",
    lastSyncedAt: "2026-07-17T11:20:00.000Z",
    warrantyExpiresAt: "2027-05-08T00:00:00.000Z",
    activity: [],
  },
];

export const MOCK_DISCOVERED_DEVICES: DiscoveredDevice[] = [
  { id: "nearby-1", model: "SSP-S1", serialNumber: "SSP-S1-0042", signal: "strong", registered: true },
  { id: "nearby-2", model: "SSP-S1", serialNumber: "SSP-S1-0068", signal: "nearby", registered: false },
  { id: "nearby-3", model: "SSP-S1", serialNumber: "SSP-S1-0071", signal: "weak", registered: false },
];
```

- [x] **Step 5: Implement the pure state module**

Create `src/features/devices/device-state.ts`. It must:

- clone fixture arrays in `createInitialDeviceState()`;
- scope Coach results by `ACTIVE_ORGANISATION_ID` and Player results by `ACTIVE_PLAYER_ID`;
- create new devices from a discovered record with deterministic ID `registered-${discoveryId}`;
- initialise new devices with `lifetimeSessionsRecorded: 0`, `pendingSessionUploads: 0`, and empty session storage;
- default Coach additions to unassigned unless `playerId` is supplied;
- assign Player additions to `ACTIVE_PLAYER_ID` as owner and assignee;
- prepend activity entries for add, assign, rename, connect, sync, and update;
- use the action-provided timestamp for sync/update transitions;
- make `deviceSynced` set `pendingSessionUploads` and `sessionSlotsUsed` to `0` so session capacity visibly recovers in Demo mode;
- calculate `Math.max(0, total - used)` session slots;
- return `expiring-soon` when warranty expiration is in the future but no more than 30 days away;
- trim valid device names and reject empty or longer-than-40-character names.

Use this reducer signature exactly:

```ts
export function deviceReducer(state: DeviceState, action: DeviceAction): DeviceState
```

Use this immutable update helper inside the file:

```ts
const updateDevice = (
  state: DeviceState,
  deviceId: string,
  update: (device: RegisteredDevice) => RegisteredDevice,
): DeviceState => ({
  ...state,
  devices: state.devices.map((device) =>
    device.id === deviceId ? update(device) : device,
  ),
});
```

- [x] **Step 6: Run the state tests and TypeScript check**

Run:

```bash
node --test src/features/devices/device-state.test.mjs
npx tsc --noEmit
```

Expected: all three device-state tests PASS and TypeScript exits 0.

- [x] **Step 7: Commit Task 1**

```bash
git add src/features/devices/types.ts src/features/devices/mock-devices.ts src/features/devices/device-state.ts src/features/devices/device-state.test.mjs
git commit -m "feat: add mock device management state"
```

Task 1 commits: `842e368`, `3148f17`, `55f7b11` — review approved with no findings

---

### Task 2: Add the role-scoped Demo provider

**Files:**

- Create: `src/features/devices/DeviceDemoProvider.tsx`
- Create: `src/features/devices/index.ts`
- Modify: `src/features/devices/device-state.test.mjs`

**Interfaces:**

- Consumes: `DeviceRole`, `RegisteredDevice`, `DiscoveredDevice`, `DeviceOperation`, `createInitialDeviceState`, `selectVisibleDevices`, and `deviceReducer` from Task 1.
- Produces: `DeviceDemoProvider({ role, children })`.
- Produces: `useDeviceDemo(): DeviceDemoContextValue`.
- Produces context methods `addDevice`, `renameDevice`, `assignDevice`, `unlinkDevice`, `connectDevice`, `syncDevice`, `updateDevice`, `syncAll`, and `pushUpdates`.

- [x] **Step 1: Extend the test with operation eligibility assertions**

Append:

```js
test("bulk selectors include only eligible devices", () => {
  const state = stateModule.createInitialDeviceState();
  assert.deepEqual(
    stateModule.selectSyncEligibleIds(state, "coach"),
    ["device-1", "device-3"],
  );
  assert.deepEqual(
    stateModule.selectUpdateEligibleIds(state, "coach"),
    ["device-1"],
  );
});
```

- [x] **Step 2: Run the focused test and confirm it fails**

Run `node --test src/features/devices/device-state.test.mjs`.

Expected: FAIL because the two eligibility selectors are missing.

- [x] **Step 3: Implement eligible-device selectors**

Add to `device-state.ts`:

```ts
export const selectSyncEligibleIds = (state: DeviceState, role: DeviceRole) =>
  selectVisibleDevices(state, role)
    .filter((device) => device.connectionStatus === "connected")
    .map((device) => device.id);

export const selectUpdateEligibleIds = (state: DeviceState, role: DeviceRole) =>
  selectVisibleDevices(state, role)
    .filter(
      (device) =>
        device.connectionStatus === "connected" &&
        device.availableFirmwareVersion !== undefined &&
        device.availableFirmwareVersion !== device.firmwareVersion,
    )
    .map((device) => device.id);
```

- [x] **Step 4: Create the provider with deterministic operations**

Create `DeviceDemoProvider.tsx` using `useReducer`. Export this exact context type:

```ts
export type DeviceDemoContextValue = {
  role: DeviceRole;
  devices: RegisteredDevice[];
  discoveredDevices: DiscoveredDevice[];
  players: MockPlayerOption[];
  activeOperation?: DeviceOperation;
  getDevice: (deviceId: string) => RegisteredDevice | undefined;
  addDevice: (input: { discoveryId: string; name: string; playerId?: string }) => string;
  renameDevice: (deviceId: string, name: string) => void;
  assignDevice: (deviceId: string, playerId?: string) => void;
  unlinkDevice: (deviceId: string) => void;
  connectDevice: (deviceId: string) => Promise<void>;
  syncDevice: (deviceId: string) => Promise<void>;
  updateDevice: (deviceId: string) => Promise<void>;
  syncAll: () => Promise<void>;
  pushUpdates: () => Promise<void>;
};
```

Use a single private runner to prevent overlapping Demo operations:

```ts
const DEMO_DELAY_MS = 650;

const wait = () =>
  new Promise<void>((resolve) => setTimeout(resolve, DEMO_DELAY_MS));
```

`runOperation(kind, ids, onSuccess)` must dispatch `operationStarted`, wait, run `onSuccess` with a fixed timestamp generated at completion, then dispatch `operationFinished` with status `succeeded` and message `Demo complete — no hardware was contacted.`. If `ids` is empty or another operation is running, it returns without mutating state.

`addDevice` must return `registered-${discoveryId}` so the wizard can navigate directly to the new detail record if product flow changes later. The current wizard returns to the Hub.

- [x] **Step 5: Add the public barrel exports**

Create `src/features/devices/index.ts`:

```ts
export * from "./types";
export * from "./mock-devices";
export * from "./device-state";
export { DeviceDemoProvider, useDeviceDemo } from "./DeviceDemoProvider";
```

- [x] **Step 6: Verify state and types**

Run:

```bash
node --test src/features/devices/device-state.test.mjs
npx tsc --noEmit
```

Expected: four tests PASS and TypeScript exits 0.

- [x] **Step 7: Commit Task 2**

```bash
git add src/features/devices/DeviceDemoProvider.tsx src/features/devices/index.ts src/features/devices/device-state.ts src/features/devices/device-state.test.mjs
git commit -m "feat: add role scoped device demo provider"
```

Task 2 commit: `70d576e` — review approved with no findings

---

### Task 3: Build shared device presentation components

**Files:**

- Create: `src/features/devices/components/DemoModeBanner.tsx`
- Create: `src/features/devices/components/DeviceStatusBadge.tsx`
- Create: `src/features/devices/components/DeviceRow.tsx`
- Create: `src/features/devices/components/SessionCapacity.tsx`
- Create: `src/features/devices/device-ui-source.test.mjs`

**Interfaces:**

- Consumes: `RegisteredDevice`, `ConnectionStatus`, and `getRemainingSessionSlots`.
- Produces: `DemoModeBanner({ compact? })`.
- Produces: `DeviceStatusBadge({ status, hasUpdate? })`.
- Produces: `DeviceRow({ device, assignedPlayerName?, onPress })`.
- Produces: `SessionCapacity({ device })`.

- [x] **Step 1: Write source-contract tests for shared components**

Create `src/features/devices/device-ui-source.test.mjs`:

```js
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) =>
  readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

test("Demo banner tells the truth about Bluetooth", () => {
  const source = read("src/features/devices/components/DemoModeBanner.tsx");
  assert.match(source, /Demo mode/);
  assert.match(source, /Bluetooth actions are simulated/);
});

test("device row exposes one labelled press target and readable status", () => {
  const source = read("src/features/devices/components/DeviceRow.tsx");
  assert.match(source, /accessibilityRole="button"/);
  assert.match(source, /accessibilityLabel=/);
  assert.match(source, /min-h-12/);
  assert.match(source, /DeviceStatusBadge/);
});

test("capacity is presented as remaining session slots", () => {
  const source = read("src/features/devices/components/SessionCapacity.tsx");
  assert.match(source, /session slots available/);
  assert.match(source, /accessibilityValue=/);
  assert.match(source, /<Progress/);
});
```

- [x] **Step 2: Run the source test and confirm the red state**

Run `node --test src/features/devices/device-ui-source.test.mjs`.

Expected: FAIL because the component files do not exist.

- [x] **Step 3: Implement `DemoModeBanner`**

Use Gluestack `Alert`, `AlertIcon`, `AlertText`, and Lucide `Info`. Copy is exactly:

```tsx
<Alert action="muted" variant="outline" className="rounded-xl">
  <AlertIcon as={Info} />
  <AlertText>
    Demo mode — Bluetooth actions are simulated in this preview.
  </AlertText>
</Alert>
```

The compact variant may reduce padding but must not remove or truncate the message.

- [x] **Step 4: Implement `DeviceStatusBadge`**

Map statuses to visible text:

```ts
const STATUS_LABELS: Record<ConnectionStatus, string> = {
  connected: "Connected",
  disconnected: "Disconnected",
  connecting: "Connecting",
};
```

Use `Badge`, `BadgeText`, and an icon. Use semantic success styling for connected, muted outline styling for disconnected, and primary styling plus `Spinner` for connecting. If `hasUpdate` is true, render a second outline badge labelled **Update available**.

- [x] **Step 5: Implement `DeviceRow`**

Use one Gluestack `Pressable` with `className="min-h-12 active:opacity-70"`. The accessibility label must combine device name, serial, connection status, battery, assignment when present, and update availability. Within the row render:

- a `Smartphone` icon in the existing muted icon-chip treatment;
- name and serial number;
- assigned player name or **Unassigned** when the prop is supplied;
- `DeviceStatusBadge`;
- battery percentage with `Battery` icon;
- `ChevronRight` as a decorative icon hidden from accessibility.

- [x] **Step 6: Implement `SessionCapacity`**

Calculate remaining slots through `getRemainingSessionSlots(device)`. Render this exact primary text:

```tsx
<Text>{remaining} of {device.sessionSlotsTotal} session slots available</Text>
```

Render Gluestack `Progress` and `ProgressFilledTrack` with `value={(remaining / total) * 100}` and:

```tsx
accessibilityRole="progressbar"
accessibilityValue={{ min: 0, max: device.sessionSlotsTotal, now: remaining }}
```

Add **Storage nearly full** at 1–3 remaining slots and **Storage full** at 0; do not rely on colour alone.

- [x] **Step 7: Verify component contracts and TypeScript**

Run:

```bash
node --test src/features/devices/device-ui-source.test.mjs
npx tsc --noEmit
```

Expected: three source-contract tests PASS and TypeScript exits 0.

- [x] **Step 8: Commit Task 3**

```bash
git add src/features/devices/components src/features/devices/device-ui-source.test.mjs
git commit -m "feat: add device management UI primitives"
```

Task 3 commits: `61ec323`, `3342bcc` — review approved with no findings

---

### Task 4: Replace role device pages with the shared Device Hub

**Files:**

- Create: `src/features/devices/DeviceHubScreen.tsx`
- Modify: `src/features/devices/index.ts`
- Modify: `src/app/(coach)/device.tsx`
- Modify: `src/app/(player)/device.tsx`
- Modify: `src/app/(coach)/_layout.tsx`
- Modify: `src/app/(player)/_layout.tsx`
- Modify: `src/features/devices/device-ui-source.test.mjs`
- Modify: `src/components/dashboard/ux-truth-source.test.mjs`

**Interfaces:**

- Consumes: `useDeviceDemo`, `DeviceRole`, `DemoModeBanner`, and `DeviceRow`.
- Produces: `DeviceHubScreen({ role, onBack, onAdd, onOpenDevice })`.
- Provides a `DeviceDemoProvider` above all Coach device routes and another above all Player device routes.

- [x] **Step 1: Add failing Hub and role-route contract tests**

Append to `device-ui-source.test.mjs`:

```js
test("Hub has add, sync-all, and push-update actions with Demo disclosure", () => {
  const source = read("src/features/devices/DeviceHubScreen.tsx");
  assert.match(source, /Add device/);
  assert.match(source, /Sync all/);
  assert.match(source, /Push updates/);
  assert.match(source, /DemoModeBanner/);
  assert.match(source, /activeOperation/);
});

test("role route wrappers provide explicit navigation destinations", () => {
  const coach = read("src/app/(coach)/device.tsx");
  const player = read("src/app/(player)/device.tsx");
  assert.match(coach, /role="coach"/);
  assert.match(coach, /\/(coach)\/device\/add/);
  assert.match(coach, /\/(coach)\/device\/\[id\]/);
  assert.match(player, /role="player"/);
  assert.match(player, /\/(player)\/device\/add/);
  assert.match(player, /\/(player)\/device\/\[id\]/);
});
```

Update `ux-truth-source.test.mjs`: remove the obsolete test that requires `Sync now` and `Check for updates` to remain inert informational rows. Replace it with a test requiring the Demo banner and the exact completion sentence **Demo complete — no hardware was contacted.** in the new feature.

- [x] **Step 2: Run the relevant tests and confirm failure**

Run:

```bash
node --test src/features/devices/device-ui-source.test.mjs src/components/dashboard/ux-truth-source.test.mjs
```

Expected: FAIL because `DeviceHubScreen.tsx` and the new role wrappers are not implemented.

- [x] **Step 3: Implement `DeviceHubScreen`**

Use this public prop contract:

```ts
export type DeviceHubScreenProps = {
  role: DeviceRole;
  onBack: () => void;
  onAdd: () => void;
  onOpenDevice: (deviceId: string) => void;
};
```

Screen composition:

1. `DashboardScreen` with `ScreenHeader` title **Devices**, role-aware subtitle, and back action.
2. `DemoModeBanner`.
3. Full-width primary Gluestack `Button` with `Plus`, `ButtonIcon`, and `ButtonText` **Add device**.
4. A two-column `HStack` containing outline buttons **Sync all** and **Push updates**, each `min-h-12` and disabled when its eligibility selector is empty or another operation is running.
5. Active operation panel with `Spinner`, operation message, and accessibility live-region semantics.
6. Organisation list heading for Coach; **My trackers** for Player.
7. `EmptyState` with **Add your first device** when the scoped list is empty.
8. `DeviceRow` for each visible device, resolving assigned player names from the provider roster only for Coach.

Keep filtering out of the first implementation because four Coach records and two Player records do not justify persistent search controls.

- [x] **Step 4: Install role-scoped providers in both layouts**

Wrap each role stack with its provider:

```tsx
<DeviceDemoProvider role="coach">
  <Stack screenOptions={{ headerShown: false }}>
    {/* existing screens plus device/add and device/[id] */}
  </Stack>
</DeviceDemoProvider>
```

Use `role="player"` in the Player layout. Register `device/add` and `device/[id]` explicitly in each stack without removing existing screens.

- [x] **Step 5: Replace both `device.tsx` files with thin wrappers**

Coach wrapper:

```tsx
import { router } from "expo-router";
import { DeviceHubScreen } from "@/features/devices";

export default function CoachDeviceScreen() {
  return (
    <DeviceHubScreen
      role="coach"
      onBack={() =>
        router.canGoBack() ? router.back() : router.replace("/(coach)/(tabs)/profile")
      }
      onAdd={() => router.push("/(coach)/device/add")}
      onOpenDevice={(id) =>
        router.push({ pathname: "/(coach)/device/[id]", params: { id } })
      }
    />
  );
}
```

Create the equivalent Player wrapper with `role="player"` and Player route destinations.

- [x] **Step 6: Export the Hub and verify**

Export `DeviceHubScreen` from `src/features/devices/index.ts`, then run:

```bash
node --test src/features/devices/device-state.test.mjs src/features/devices/device-ui-source.test.mjs src/components/dashboard/ux-truth-source.test.mjs
npx tsc --noEmit
npm run lint
```

Expected: all focused tests PASS, TypeScript exits 0, and lint reports no new errors in Task 4 files.

- [x] **Step 7: Commit Task 4**

```bash
git add 'src/app/(coach)/_layout.tsx' 'src/app/(player)/_layout.tsx' 'src/app/(coach)/device.tsx' 'src/app/(player)/device.tsx' src/features/devices/DeviceHubScreen.tsx src/features/devices/index.ts src/features/devices/device-ui-source.test.mjs src/components/dashboard/ux-truth-source.test.mjs
git commit -m "feat: add role aware device hub"
```

Task 4 commits: `0f5f416`, `dda2eda` — review approved with no findings

---

### Task 5: Implement the three-step pairing preview

**Files:**

- Create: `src/features/devices/AddDeviceScreen.tsx`
- Create: `src/app/(coach)/device/add.tsx`
- Create: `src/app/(player)/device/add.tsx`
- Modify: `src/features/devices/index.ts`
- Modify: `src/features/devices/device-ui-source.test.mjs`

**Interfaces:**

- Consumes: `DeviceRole`, `DiscoveredDevice`, `useDeviceDemo`, and `validateDeviceName`.
- Produces: `AddDeviceScreen({ role, onCancel, onComplete })`.
- Route wrappers supply a role-specific Device Hub fallback.

- [x] **Step 1: Add failing pairing-flow source tests**

Append:

```js
test("pairing preview contains all three truthful steps", () => {
  const source = read("src/features/devices/AddDeviceScreen.tsx");
  assert.match(source, /Switch on your tracker/);
  assert.match(source, /Choose a nearby tracker/);
  assert.match(source, /Confirm device/);
  assert.match(source, /Simulated scan/);
  assert.match(source, /Step \{step\} of 3/);
  assert.match(source, /Device added in Demo mode\. No Bluetooth connection was made\./);
  assert.match(source, /validateDeviceName/);
});

test("pairing routes fall back to the correct Device Hub", () => {
  for (const [role, path] of [["coach", "(coach)"], ["player", "(player)"]]) {
    const source = read(`src/app/${path}/device/add.tsx`);
    assert.match(source, new RegExp(`role="${role}"`));
    assert.match(source, new RegExp(`/${path.replace(/[()]/g, "\\$&")}/device`));
    assert.match(source, /router\.canGoBack\(\)/);
  }
});
```

- [x] **Step 2: Run the source test and confirm failure**

Run `node --test src/features/devices/device-ui-source.test.mjs`.

Expected: FAIL because the pairing screen and route wrappers do not exist.

- [x] **Step 3: Implement wizard state and back behaviour**

Use this exact prop shape:

```ts
export type AddDeviceScreenProps = {
  role: DeviceRole;
  onCancel: () => void;
  onComplete: (deviceId: string) => void;
};
```

Local state:

```ts
const [step, setStep] = useState<1 | 2 | 3>(1);
const [selectedId, setSelectedId] = useState<string>();
const [deviceName, setDeviceName] = useState("");
const [playerId, setPlayerId] = useState<string>();
const [nameError, setNameError] = useState<string>();
const [scanState, setScanState] = useState<"scanning" | "results" | "empty" | "failed">("scanning");
```

The header back action decrements the step when `step > 1`; otherwise it calls `onCancel`. Rescan sets `scanning`, waits 650 ms, then restores `results`. Keep **Show empty state** and **Show scan error** controls behind a small **Preview scan states** disclosure so the designed edge states are visually testable without affecting the main path.

- [x] **Step 4: Build Step 1 with native-sized controls**

Render:

- textual progress **Step {step} of 3**;
- vector `Power` illustration inside a semantic muted surface;
- heading **Switch on your tracker**;
- concise instructions to hold the tracker power button until its status light turns on;
- an accessible expandable troubleshooting hint;
- primary `Button` **Next** and outline **Cancel**, both `min-h-12`.

Do not automatically advance based on a timer.

- [x] **Step 5: Build Step 2 mock discovery states**

Render heading **Choose a nearby tracker** and visible badge **Simulated scan**. For results, each discovery row must show model, serial suffix, human-readable signal, and registration state. Registered rows are disabled with text **Already registered**. Selecting an eligible row sets `selectedId`, seeds `deviceName` with `SSP-S1 ${lastFourSerialCharacters}`, and advances to Step 3.

Scanning uses `Spinner` and a live-region label **Scanning simulated devices**. Empty and failed states use `EmptyState` plus `Rescan demo`.

- [x] **Step 6: Build Step 3 confirmation and role assignment**

Render selected model and full serial. Use Gluestack `FormControl`, `FormControlLabel`, `Input`, `InputField`, and error text for the optional custom name. For Coach, use Gluestack `Select` with **Unassigned** plus every mock player. For Player, show **This tracker will be registered to your account** as read-only copy.

On **Add device**:

```ts
const error = validateDeviceName(deviceName);
if (error) {
  setNameError(error);
  return;
}
const deviceId = addDevice({ discoveryId: selectedId, name: deviceName, playerId });
AccessibilityInfo.announceForAccessibility(
  "Device added in Demo mode. No Bluetooth connection was made.",
);
onComplete(deviceId);
```

Disable submission until a selected device exists. Use the exact visible confirmation sentence in a toast or alert before navigation.

- [x] **Step 7: Add Coach and Player route wrappers**

Each wrapper renders `AddDeviceScreen` with its role. The Coach wrapper uses `router.canGoBack() ? router.back() : router.replace("/(coach)/device")` for `onCancel` and `router.replace("/(coach)/device")` for `onComplete`. The Player wrapper uses the corresponding explicit `/(player)/device` destinations. This makes the newly added row visible and prevents Detail from inheriting a fragile history chain.

- [x] **Step 8: Export and verify the pairing flow**

Export `AddDeviceScreen` from `index.ts`, then run:

```bash
node --test src/features/devices/device-state.test.mjs src/features/devices/device-ui-source.test.mjs
npx tsc --noEmit
npm run lint
```

Expected: focused tests PASS, TypeScript exits 0, and lint reports no new errors.

- [x] **Step 9: Commit Task 5**

```bash
git add src/features/devices/AddDeviceScreen.tsx src/features/devices/index.ts src/features/devices/device-ui-source.test.mjs 'src/app/(coach)/device/add.tsx' 'src/app/(player)/device/add.tsx'
git commit -m "feat: add simulated device pairing flow"
```

Task 5 commits: `c2090f3`, `e27f105` — review approved with no findings

---

### Task 6: Build Device Details and management dialogs

**Files:**

- Create: `src/features/devices/DeviceDetailsScreen.tsx`
- Create: `src/app/(coach)/device/[id].tsx`
- Create: `src/app/(player)/device/[id].tsx`
- Modify: `src/features/devices/index.ts`
- Modify: `src/features/devices/device-ui-source.test.mjs`

**Interfaces:**

- Consumes: `useDeviceDemo`, `DeviceRole`, `SessionCapacity`, `DeviceStatusBadge`, `getWarrantyStatus`, and `validateDeviceName`.
- Produces: `DeviceDetailsScreen({ role, deviceId, onBack, onMissingDevice })`.
- Route wrappers extract a single string ID and provide a Device Hub fallback.

- [x] **Step 1: Add failing Detail contract tests**

Append:

```js
test("Device Details exposes requested information and confirmed actions", () => {
  const source = read("src/features/devices/DeviceDetailsScreen.tsx");
  for (const text of [
    "Battery",
    "Firmware",
    "Last sync",
    "Sessions recorded",
    "Pending sync",
    "Session storage",
    "Warranty",
    "Recent activity",
    "Connect",
    "Sync device",
    "Push update",
    "Rename",
    "Unlink device",
  ]) assert.match(source, new RegExp(text));
  assert.match(source, /SessionCapacity/);
  assert.match(source, /AlertDialog/);
  assert.match(source, /Assign player/);
  assert.match(source, /role === "coach"/);
});

test("detail wrappers normalize IDs and provide fallback navigation", () => {
  for (const path of ["(coach)", "(player)"]) {
    const source = read(`src/app/${path}/device/[id].tsx`);
    assert.match(source, /useLocalSearchParams/);
    assert.match(source, /Array\.isArray\(id\)/);
    assert.match(source, /router\.canGoBack\(\)/);
    assert.match(source, /router\.replace/);
  }
});
```

- [x] **Step 2: Run the source test and confirm failure**

Run `node --test src/features/devices/device-ui-source.test.mjs`.

Expected: FAIL because Device Details and wrappers do not exist.

- [x] **Step 3: Implement the Detail shell and missing-device handling**

Use:

```ts
export type DeviceDetailsScreenProps = {
  role: DeviceRole;
  deviceId: string;
  onBack: () => void;
  onMissingDevice: () => void;
};
```

Resolve the device with `getDevice(deviceId)`. In an effect, call `onMissingDevice` when it is absent; while redirecting, render an `EmptyState` titled **Device not found** rather than throwing or rendering an empty page.

Use `DashboardScreen`, `ScreenHeader`, and compact `DemoModeBanner`. Group content into:

- Device health: Battery, Connection, Last sync, Firmware.
- Device statistics: lifetime sessions recorded and sessions pending Demo sync.
- Session storage: `SessionCapacity`.
- Registration: registered date, organisation, and Coach-only assigned player.
- Warranty: exact date plus Active, Expiring soon, or Expired text.
- Recent activity: newest-first event feed with label and formatted timestamp.

- [x] **Step 4: Implement Connect, Sync, and Push update Demo actions**

Render full-width or two-column buttons without shrinking below the platform touch target. While an operation is active, disable conflicting actions and show `ButtonSpinner`. Button copy changes to **Disconnect** for a connected tracker. `Push update` is disabled with explanatory text **This tracker is up to date** when no update exists.

After each action, show the provider completion message exactly:

> Demo complete — no hardware was contacted.

Expose it to screen readers as a polite live-region announcement.

- [x] **Step 5: Implement Rename with Gluestack Modal**

Use `Modal`, `ModalBackdrop`, `ModalContent`, `ModalHeader`, `ModalBody`, `ModalFooter`, and `ModalCloseButton`. Seed the input from the current name. Validate through `validateDeviceName`. The save button is labelled **Save name**, is at least `min-h-12`, calls `renameDevice(device.id, trimmedName)`, then closes. Cancel leaves state unchanged.

- [x] **Step 6: Implement Coach-only assignment**

Guard both the visible section and dialog trigger with `role === "coach"`. Use a Gluestack Modal containing a radio or select list with **Unassigned** and every provider player. The save button calls `assignDevice(device.id, selectedPlayerId)`; selecting Unassigned passes `undefined`. Player builds must have no assignment trigger in their rendered tree.

- [x] **Step 7: Implement destructive unlink confirmation**

Use Gluestack `AlertDialog` compound components. The title is **Unlink {device.name}?**. Body copy says:

- Coach: **This removes the tracker from the organisation and clears its player assignment.**
- Player: **This removes the tracker from your account.**

The destructive button text is **Unlink device**. It calls `unlinkDevice(device.id)`, closes the dialog, and invokes `onMissingDevice()` to replace the route with Device Hub. The Cancel button is focused by default where supported.

- [x] **Step 8: Add robust Coach and Player detail wrappers**

Each `[id].tsx` must normalize Expo Router params:

```ts
const { id } = useLocalSearchParams<{ id?: string | string[] }>();
const deviceId = Array.isArray(id) ? id[0] : id;
const goToHub = () => router.replace("/(coach)/device");
```

Use the corresponding Player path in the Player wrapper. When `deviceId` is absent, call the same Hub replacement. `onBack` uses `router.canGoBack() ? router.back() : goToHub()`; `onMissingDevice` always uses `goToHub()`.

- [x] **Step 9: Export and verify Details**

Export `DeviceDetailsScreen`, then run:

```bash
node --test src/features/devices/device-state.test.mjs src/features/devices/device-ui-source.test.mjs src/components/dashboard/ux-truth-source.test.mjs
npx tsc --noEmit
npm run lint
```

Expected: all device and truthfulness tests PASS, TypeScript exits 0, and lint reports no new errors.

- [x] **Step 10: Commit Task 6**

```bash
git add src/features/devices/DeviceDetailsScreen.tsx src/features/devices/index.ts src/features/devices/device-ui-source.test.mjs 'src/app/(coach)/device/[id].tsx' 'src/app/(player)/device/[id].tsx'
git commit -m "feat: add device details management UI"
```

Task 6 commits: `f85f505`, `d369944`, `373b79d` — review approved with no findings

---

### Task 7: Complete edge states and integration regression coverage

**Files:**

- Modify: `src/features/devices/DeviceHubScreen.tsx`
- Modify: `src/features/devices/AddDeviceScreen.tsx`
- Modify: `src/features/devices/DeviceDetailsScreen.tsx`
- Modify: `src/features/devices/DeviceDemoProvider.tsx`
- Modify: `src/features/devices/device-state.test.mjs`
- Modify: `src/features/devices/device-ui-source.test.mjs`

**Interfaces:**

- Consumes all device feature interfaces from Tasks 1–6.
- Produces the final UI contract for empty, disabled, running, success, partial-success, failure, battery, storage, warranty, and long-content states.

- [x] **Step 1: Add regression tests for boundary values and duplicate discovery**

Add reducer tests proving:

- session capacity never becomes negative;
- battery values at 20 and 10 receive warning and critical labels through an exported `getBatteryLevel` selector;
- a registered discovery result cannot create a duplicate device;
- bulk update changes only connected, update-eligible visible devices;
- player additions always use `ACTIVE_PLAYER_ID`, ignoring a supplied foreign player ID;
- unlinking an unknown ID preserves the state.

Use fixed ISO timestamps in every assertion.

- [x] **Step 2: Run the device-state test and confirm the new assertions fail**

Run `node --test src/features/devices/device-state.test.mjs`.

Expected: FAIL on the missing battery selector and any unimplemented boundary guards.

- [x] **Step 3: Implement only the missing guards and selectors**

Export:

```ts
export type BatteryLevel = "healthy" | "warning" | "critical";

export const getBatteryLevel = (percent: number): BatteryLevel =>
  percent <= 10 ? "critical" : percent <= 20 ? "warning" : "healthy";
```

Make `deviceAdded` return the unchanged state when discovery is absent or registered. Clamp battery and session display calculations. Keep bulk operations scoped through the selectors from Task 2.

- [x] **Step 4: Extend source-contract checks for accessibility and truthfulness**

Add assertions that:

- no device feature file imports `react-native-ble-plx`, a BLE service, Supabase, or AsyncStorage;
- every action button contains `min-h-12` or an equivalent 48-point size;
- status and progress components include accessibility labels/values;
- Demo disclosures appear on Hub, Add Device, and Details;
- the Hub contains the explicit preview messages **2 devices synced. 1 failed — try again.** and **Demo operation failed. No hardware was contacted.**;
- unlink uses `AlertDialog` and not a direct one-tap call;
- player wrappers pass only `role="player"` and Coach wrappers only `role="coach"`.

- [x] **Step 5: Add visually reachable preview states**

Ensure the mock fixtures naturally show:

- connected and disconnected trackers;
- assigned and unassigned organisation trackers;
- healthy, low, and critical battery;
- available update and up-to-date firmware;
- healthy, nearly full, and full session storage;
- active, expiring-soon, and expired warranty.

Keep discovery empty/error previews inside the Step 2 disclosure. Do not introduce a global developer menu.

Add a collapsed **Preview bulk states** disclosure to the Hub. Its two controls set local presentation state only:

```ts
type PreviewBulkOutcome = "none" | "partial" | "failed";
const [previewBulkOutcome, setPreviewBulkOutcome] =
  useState<PreviewBulkOutcome>("none");
```

The partial alert says **2 devices synced. 1 failed — try again.** and includes **Retry Demo**. The failure alert says **Demo operation failed. No hardware was contacted.** and includes **Retry Demo** plus **Dismiss**. Both alerts use semantic icons, text, and accessibility live-region behaviour; neither mutates device state.

- [x] **Step 6: Run the complete automated verification set**

Run:

```bash
node --test src/features/devices/device-state.test.mjs src/features/devices/device-ui-source.test.mjs src/components/dashboard/ux-truth-source.test.mjs
npx tsc --noEmit
npm run lint
npx expo export --platform web
git diff --check
```

Expected:

- all device and truthfulness tests PASS;
- TypeScript exits 0;
- lint has no new errors;
- Expo web export completes;
- `git diff --check` prints nothing.

- [x] **Step 7: Commit Task 7**

```bash
git add src/features/devices
git commit -m "test: cover device management UI states"
```

Task 7 commits: `f336e38`, `74e4c7e`, `e6453ca` — review approved; one Minor layout-provider role contract remains

---

### Task 8: Perform iPhone and Android visual inspection

**Files:**

- Modify only if defects are found: files under `src/features/devices/` and the six role route/layout files listed above.
- Update: `docs/superpowers/plans/2026-07-19-device-management-ui-implementation.md` checkboxes and visual-QA notes.

**Interfaces:**

- Consumes the completed Device Hub, Add Device, and Device Details flows.
- Produces verified cross-platform UI with recorded observations.

- [x] **Step 1: Start or reconnect to Expo without changing app identifiers**

Run `npm start` if Metro is not already active. Reuse the running iPhone 17 simulator. Start an Android emulator through the installed Android tooling, then open the same Expo development build on both.

Expected: both devices load the app without a red error overlay.

- [x] **Step 2: Inspect Coach Device Hub on both platforms**

Navigate to Coach Profile → Devices and verify:

- four organisation devices are visible;
- assignment labels include assigned and Unassigned states;
- Add device, Sync all, and Push updates are centred and at least 48 points tall;
- Demo disclosure is visible without dominating the page;
- long names wrap without overlapping status or battery;
- list content clears the native tab bar, home indicator, and Android navigation area.

- [x] **Step 3: Inspect the complete Coach pairing flow**

Verify Step 1 → Step 2 → Step 3, back navigation, registered-device disabled state, scan preview states, custom-name validation, Unassigned default, optional player assignment, completion message, and newly added Hub row.

- [x] **Step 4: Inspect Coach Device Details**

Verify Connect/Disconnect, Sync device, Push update, Rename, Assign/Reassign, Unlink confirmation, battery, session capacity, warranty, and activity feed. Open a Detail route directly and confirm back falls back to Coach Device Hub without an unhandled navigator warning.

- [x] **Step 5: Inspect Player scope and permissions**

Verify the Player Hub shows only the two player-owned devices, pairing confirmation assigns the signed-in player automatically, and Device Details contains no organisation roster or assignment control.

- [ ] **Step 6: Inspect accessibility and adaptive layouts**

On at least one iOS and one Android target, verify:

- light and dark mode;
- largest supported Dynamic Type/font size;
- VoiceOver or TalkBack labels for device rows, statuses, buttons, and progress;
- reduced motion;
- narrow portrait and landscape layout;
- keyboard avoidance on rename and confirmation forms.

Expected: no clipped primary actions, unreadable contrast, focus traps, hidden content, or layout-shifting press feedback.

- [x] **Step 7: Fix only observed device-feature defects and rerun validation**

For each defect, record the screen, platform, expected result, actual result, and changed file in the notes below. Apply the smallest correction, then rerun:

```bash
node --test src/features/devices/device-state.test.mjs src/features/devices/device-ui-source.test.mjs src/components/dashboard/ux-truth-source.test.mjs
npx tsc --noEmit
npm run lint
git diff --check
```

- [x] **Step 8: Record visual QA results**

Use this exact format:

```markdown
## Visual QA Results

- iPhone 17 simulator: PASS or FAIL — concise observations
- Android emulator and API level: PASS or FAIL — concise observations
- Light/dark themes: PASS or FAIL
- Largest text: PASS or FAIL
- VoiceOver/TalkBack: PASS or FAIL
- Reduced motion: PASS or FAIL
- Direct-route back fallback: PASS or FAIL
- Remaining device-feature defects: None, or an explicit list
```

- [x] **Step 9: Commit visual-QA fixes and checklist updates**

Stage only Device Management files changed during this task plus this plan:

```bash
git add src/features/devices 'src/app/(coach)/device.tsx' 'src/app/(coach)/device' 'src/app/(coach)/_layout.tsx' 'src/app/(player)/device.tsx' 'src/app/(player)/device' 'src/app/(player)/_layout.tsx' docs/superpowers/plans/2026-07-19-device-management-ui-implementation.md
git commit -m "fix: polish device management across platforms"
```

If inspection requires no source fixes, commit only the completed checklist and Visual QA Results with message `docs: record device management visual QA`.

Task 8 and final-review commits: `6aa4932`, `fcb04de`, `3a0f652`, `e5a4fc7`, `3e4bf73`, `22a4cc8`, `be85c47`, `e97ce07`, `e3beb36`, `812327b` — final scoped review found no Critical, Important, or Minor defects; verification and clean-checkout integration gaps remain documented below

## Final Completion Gate

- [ ] Every task step above is checked and every task has a commit hash.
- [x] Coach organisation inventory, assignment, and bulk actions match the approved specification.
- [x] Player inventory remains account-scoped with no assignment controls.
- [x] Pairing has power-on, simulated discovery, and confirmation steps.
- [x] Device Details contains all requested stats, capacity, warranty, activity, and management actions.
- [x] Every hardware-dependent operation is visibly and audibly identified as Demo behaviour.
- [ ] Direct route entry and back navigation work without unmatched routes or unhandled navigator warnings — iOS passed; Android cold direct entry remained blank/splash in the final pass.
- [ ] Automated verification passes — focused tests passed 64/64 and touched-file lint, Expo web export, and diff checks passed at `812327b`; TypeScript still reports only out-of-scope shared Gluestack/dashboard diagnostics after all Device Management diagnostics were cleared.
- [x] iPhone 17 and Android visual QA results are recorded.
- [x] No BLE, backend, persistence, firmware, app-identifier, or unrelated UI changes were introduced.

## Visual QA Results

- iPhone 17 simulator: base flows PASS; adaptive/accessibility gate incomplete — iOS 26.4 Coach/Player flows, actions, dialogs, direct route, dark mode, maximum Dynamic Type, long names, keyboard layout, and Computer Use AX labels were inspected; spoken VoiceOver traversal was not captured
- Android emulator and API level: base flows PASS except cold direct-entry back fallback — Coach pairing completed with a new Hub row; assignment/unlink dialogs were inspected and cancelled; Player Hub showed exactly two device rows with no assignment control, and Player Details had no assignment control
- Light/dark themes: PASS — stable Android dark content was captured and night mode restored to `no`
- Largest text: incomplete — iOS maximum accessibility size passed; Android large-text app content was not captured reliably
- VoiceOver/TalkBack: incomplete — TalkBack was bound and representative Details/Hub focus traversal reached the Expo accessibility window; UIAutomator exposed required labels, but spoken audio was not captured, so this is not called PASS
- Reduced motion: PASS — stable Android Player Hub content was captured at animation scales `0/0/0`, then restored to `null/1.0/1.0`
- Keyboard behavior: PASS — Android rename kept its field and actions visible above the emulator keyboard surface
- Landscape: unavailable by app design — committed `app.json` locks orientation to portrait
- Direct-route back fallback: PASS on iOS; incomplete on Android because cold detail entry stayed blank/splash and required an Expo root relaunch before role routes rendered
- Remaining device-feature defects: None reproduced after replacing the Android-invalid `status` accessibility role; remaining items are verification gaps

## Final Scoped Review

- Result: PASS at `812327b` — no scoped Critical, Important, or Minor findings.
- Native removal safety: the Add Device wizard uses the supported public `expo-router/react-navigation` `usePreventRemove` API; raw screen-level `beforeRemove` interception was removed.
- Navigation/state recovery: stale discard actions are cleared, Add/Details collapse to one Hub route, rows expose last-sync/operation/attention state, and the Demo connection-failure preview is recoverable.
- Integration caveat: the feature commits depend on existing untracked shared Gluestack/dashboard baseline files, so this commit range is not independently clean-checkout buildable until that baseline is committed or otherwise included in the integration chain.
