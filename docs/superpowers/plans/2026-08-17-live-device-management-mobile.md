# SSP Live Device Management Mobile Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Demo-only Device Management with real SSP-S1 scanning, verified connection, app-scoped claiming, friendly names, role-aware inventory, reconnection, assignment, and unpairing on Android.

**Architecture:** Reuse `TrackerProvider` as the single BLE owner, add a live `DeviceProvider` as the coordinator, use the existing SSP API client for cloud state, and use AsyncStorage only for app-instance and phone BLE bindings. Presentational screens consume the live provider and never import `react-native-ble-plx`, Supabase, or AsyncStorage directly.

**Tech Stack:** Expo SDK 56, React Native 0.85, Expo Router, React 19, TypeScript, react-native-ble-plx, AsyncStorage, Hono SSP API, Vitest, Node test runner

## Global Constraints

- Work from `/Users/nduzi/Documents/IzandlaSystems/SSP-Mobile-App`.
- Start only after the API plan's migration, deployed API, and authenticated claim smoke test pass.
- Preserve all current dirty-worktree changes in `app.json`, profile screens, dashboard exports, `src/lib/supabase.ts`, `eas.json`, brand assets, and legal settings.
- Before editing a dirty target, inspect `git diff --` for that exact file; stage only owned hunks with `git add -p`.
- Keep firmware unchanged and keep discovery compatible with the `SportTracker` name and SSP service UUID.
- Do not display the phone BLE identifier or generated `APP-` identifier as a hardware serial number.
- Persist the phone BLE identifier only in user-scoped AsyncStorage.
- Pairing remains app-installation scoped; reinstalling or changing phones requires pairing again.
- Support one active SSP-S1 BLE connection at a time.
- Preserve Coach organisation scope and Player account scope.
- Remove Demo-only inventory, timed operations, preview controls, and simulated success messages from production Device Management.
- Add no state-management or testing dependency.
- Report source checks, emulator checks, API deployment, internal distribution, and real Android SSP-S1 proof as separate gates.

---

## File Structure

**Create**

- `src/features/devices/device-bindings.ts`: app-instance ID and user-scoped BLE binding persistence.
- `src/features/devices/device-bindings.test.ts`: deterministic storage tests.
- `src/features/devices/DeviceProvider.tsx`: live inventory and BLE/API coordinator.

**Modify**

- `src/lib/api.ts`: adds exact device, claim, Player inventory, rename, and athlete contracts.
- `src/lib/api.test.ts`: verifies method, path, body, and auth mapping.
- `src/features/tracker/tracker-service.types.ts`: returns verified `TrackerStatus` from connect.
- `src/features/tracker/tracker-service.ts`: requires and returns a valid Device Status read.
- `src/features/tracker/tracker-service.web.ts`: matches the native connect signature.
- `src/features/tracker/TrackerProvider.tsx`: exposes `connect(deviceId): Promise<TrackerStatus>`.
- `src/features/tracker/tracker-ui-source.test.mjs`: locks the verified-connect contract.
- `src/features/devices/types.ts`: replaces mock-only fields with truthful optional live fields.
- `src/features/devices/device-state.ts`: replaces mock reducer behavior with live mapping and selectors.
- `src/features/devices/device-state.test.mjs`: replaces fixture tests with live mapping tests.
- `src/features/devices/AddDeviceScreen.tsx`: runs native scan, verified connect, nickname, and claim.
- `src/features/devices/DeviceHubScreen.tsx`: renders live API inventory and refresh/error states.
- `src/features/devices/DeviceDetailsScreen.tsx`: uses live connection, rename, assignment, and unpair operations.
- `src/features/devices/components/DeviceRow.tsx`: renders only known live values and correct identifiers.
- `src/features/devices/index.ts`: exports `DeviceProvider` and `useDevices`.
- `src/app/(coach)/_layout.tsx`: installs the live provider for Coach routes.
- `src/app/(player)/_layout.tsx`: installs the live provider for Player routes.
- `src/app/(coach)/device/[id].tsx`: supplies the Coach re-pair route.
- `src/app/(player)/device/[id].tsx`: supplies the Player re-pair route.
- `src/app/(coach)/(tabs)/home.tsx`: reads live devices.
- `src/app/(player)/(tabs)/dashboard.tsx`: reads live devices.
- `src/components/dashboard/DeviceReadinessCard.tsx`: hides metrics the live contract does not provide.
- `src/components/dashboard/LogoutSettingsRow.tsx`: disconnects the live tracker without deleting bindings.
- `src/lib/logout.ts`: renames Demo cleanup to live session cleanup.
- `src/lib/logout.test.mjs`: verifies all logout cleanup still runs.
- `src/features/devices/device-ui-source.test.mjs`: replaces Demo-source assertions with live wiring and accessibility assertions.
- `src/components/dashboard/ux-truth-source.test.mjs`: removes Demo contract assertions and requires live copy.

**Delete after all consumers move**

- `src/features/devices/DeviceDemoProvider.tsx`
- `src/features/devices/mock-devices.ts`
- `src/features/devices/components/DemoModeBanner.tsx`
- `src/features/devices/components/SessionCapacity.tsx`
- `src/features/devices/components/FirmwareUpdateSheet.tsx`

### Task 1: Publish the live mobile API contract

**Files:**

- Modify: `src/lib/api.ts:3-403`
- Modify: `src/lib/api.test.ts:99-158`

**Interfaces:**

- Produces: `ApiDevice`, `ApiDeviceAssignment`, `ApiPairingState`, `ApiAthlete`, and `ApiDeviceClaim`.
- Produces: `listMyDevices`, `claimDevice`, `renameDevice`, and `listAthletes` client methods.
- Consumes: the deployed API plan contract.

- [ ] **Step 1: Write failing path and body tests**

Extend the call table in `src/lib/api.test.ts`:

```ts
[client.listMyDevices, "GET", "/devices/mine"],
[() => client.claimDevice({
  app_instance_id: "app-1",
  ble_device_id: "phone-ble-id",
  display_name: "Match tracker",
  ble_device_name: "SportTracker",
}), "POST", "/devices/claim"],
[() => client.renameDevice("d1", "Away tracker"), "PATCH", "/devices/d1/name"],
[client.listAthletes, "GET", "/athletes"],
```

Add this body assertion:

```ts
it("sends the app-scoped claim without an organisation or hardware serial", async () => {
  fetchImpl.mockResolvedValue(
    new Response(JSON.stringify({ device: { id: "d1" } }), {
      status: 201,
      headers: { "content-type": "application/json" },
    }),
  );
  const client = createApiClient({
    baseUrl: "https://api.example.test",
    getAccessToken: async () => "jwt-token",
    fetchImpl,
  });

  await client.claimDevice({
    app_instance_id: "app-1",
    ble_device_id: "phone-ble-id",
    display_name: "Match tracker",
    ble_device_name: "SportTracker",
  });

  const [, init] = fetchImpl.mock.calls[0];
  expect(JSON.parse(String(init?.body))).toEqual({
    app_instance_id: "app-1",
    ble_device_id: "phone-ble-id",
    display_name: "Match tracker",
    ble_device_name: "SportTracker",
  });
  expect(String(init?.body)).not.toContain("organisation_id");
  expect(String(init?.body)).not.toContain("serial_number");
});
```

- [ ] **Step 2: Run the API client tests and verify RED**

Run: `npx vitest run src/lib/api.test.ts`

Expected: FAIL because the four methods do not exist.

- [ ] **Step 3: Add exact response types**

Replace the narrow `ApiDevice` type with:

```ts
export type ApiDeviceAssignment = {
  id: string;
  athlete_id: string;
  unassigned_at: string | null;
};

export type ApiPairingState = {
  id: string;
  paired_user_id: string;
  app_instance_id: string | null;
  revoked_at: string | null;
};

export type ApiDevice = {
  id: string;
  organisation_id: string;
  serial_number: string;
  display_name: string | null;
  hardware_model: string;
  ble_device_name: string | null;
  status: string | null;
  firmware_version: string | null;
  last_battery_pct: number | null;
  last_seen_at: string | null;
  created_at: string | null;
  device_assignments?: ApiDeviceAssignment[];
  pairing_states?: ApiPairingState[];
};

export type ApiAthlete = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  squad_number: number | null;
};

export type ApiDeviceClaim = {
  device: ApiDevice;
  pairing: ApiPairingState;
  assignment: ApiDeviceAssignment | null;
  reused: boolean;
};
```

- [ ] **Step 4: Add the four client methods**

Add beside the existing device methods:

```ts
listMyDevices: () =>
  request<{ devices: ApiDevice[] }>("/devices/mine"),
claimDevice: (body: {
  app_instance_id: string;
  ble_device_id: string;
  display_name: string;
  ble_device_name: "SportTracker";
  assign_to_athlete_id?: string;
}) =>
  request<ApiDeviceClaim>("/devices/claim", {
    method: "POST",
    body: JSON.stringify(body),
  }),
renameDevice: (id: string, displayName: string) =>
  request<ApiDevice>(`/devices/${id}/name`, {
    method: "PATCH",
    body: JSON.stringify({ display_name: displayName }),
  }),
listAthletes: () =>
  request<{ athletes: ApiAthlete[] }>("/athletes"),
```

Keep the existing `listDevices`, `getDevice`, assignment, unassignment, and unpair methods.

- [ ] **Step 5: Run focused tests and TypeScript**

Run: `npx vitest run src/lib/api.test.ts && npx tsc --noEmit`

Expected: PASS with all mobile API path assertions and zero diagnostics outside known pre-existing files. If unrelated dirty files already have diagnostics, record them separately and verify no diagnostic references `src/lib/api.ts`.

- [ ] **Step 6: Commit only Task 1 hunks**

```bash
git add -p src/lib/api.ts src/lib/api.test.ts
git diff --cached --check
git commit -m "feat: add live device API client"
```

### Task 2: Persist app-instance and user-scoped BLE bindings

**Files:**

- Create: `src/features/devices/device-bindings.ts`
- Create: `src/features/devices/device-bindings.test.ts`

**Interfaces:**

- Produces: `BleBinding { deviceId: string; bleDeviceId: string }`.
- Produces: `getOrCreateAppInstanceId`, `loadBleBindings`, `saveBleBinding`, and `removeBleBinding`.
- Uses: existing AsyncStorage dependency with an injectable storage interface for tests.

- [ ] **Step 1: Write the failing storage tests**

Create `src/features/devices/device-bindings.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  getOrCreateAppInstanceId,
  loadBleBindings,
  removeBleBinding,
  saveBleBinding,
  type DeviceBindingStorage,
} from "./device-bindings";

function memoryStorage(): DeviceBindingStorage {
  const values = new Map<string, string>();
  return {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => void values.set(key, value),
    removeItem: async (key) => void values.delete(key),
  };
}

describe("device bindings", () => {
  it("creates one stable app instance ID", async () => {
    const storage = memoryStorage();
    const first = await getOrCreateAppInstanceId(storage, () => "app-fixed");
    const second = await getOrCreateAppInstanceId(storage, () => "app-other");
    expect(first).toBe("app-fixed");
    expect(second).toBe("app-fixed");
  });

  it("isolates BLE bindings by authenticated user", async () => {
    const storage = memoryStorage();
    await saveBleBinding("user-a", { deviceId: "device-1", bleDeviceId: "ble-a" }, storage);
    await saveBleBinding("user-b", { deviceId: "device-2", bleDeviceId: "ble-b" }, storage);
    expect(await loadBleBindings("user-a", storage)).toEqual([
      { deviceId: "device-1", bleDeviceId: "ble-a" },
    ]);
    expect(await loadBleBindings("user-b", storage)).toEqual([
      { deviceId: "device-2", bleDeviceId: "ble-b" },
    ]);
  });

  it("removes one binding without deleting the app instance or other devices", async () => {
    const storage = memoryStorage();
    await getOrCreateAppInstanceId(storage, () => "app-fixed");
    await saveBleBinding("user-a", { deviceId: "device-1", bleDeviceId: "ble-a" }, storage);
    await saveBleBinding("user-a", { deviceId: "device-2", bleDeviceId: "ble-b" }, storage);
    await removeBleBinding("user-a", "device-1", storage);
    expect(await loadBleBindings("user-a", storage)).toEqual([
      { deviceId: "device-2", bleDeviceId: "ble-b" },
    ]);
    expect(await getOrCreateAppInstanceId(storage, () => "changed")).toBe("app-fixed");
  });
});
```

- [ ] **Step 2: Run the focused test and verify RED**

Run: `npx vitest run src/features/devices/device-bindings.test.ts`

Expected: FAIL because `device-bindings.ts` does not exist.

- [ ] **Step 3: Implement the minimal storage helper**

Create `src/features/devices/device-bindings.ts`:

```ts
import AsyncStorage from "@react-native-async-storage/async-storage";

const APP_INSTANCE_KEY = "ssp-device-app-instance-v1";
const BINDINGS_PREFIX = "ssp-device-bindings-v1:";

export type BleBinding = { deviceId: string; bleDeviceId: string };

export type DeviceBindingStorage = Pick<
  typeof AsyncStorage,
  "getItem" | "setItem" | "removeItem"
>;

const createLocalId = () =>
  `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;

const bindingsKey = (userId: string) => `${BINDINGS_PREFIX}${userId}`;

export async function getOrCreateAppInstanceId(
  storage: DeviceBindingStorage = AsyncStorage,
  makeId: () => string = createLocalId,
): Promise<string> {
  const existing = await storage.getItem(APP_INSTANCE_KEY);
  if (existing) return existing;
  const created = makeId();
  await storage.setItem(APP_INSTANCE_KEY, created);
  return created;
}

export async function loadBleBindings(
  userId: string,
  storage: DeviceBindingStorage = AsyncStorage,
): Promise<BleBinding[]> {
  const value = await storage.getItem(bindingsKey(userId));
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BleBinding =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as BleBinding).deviceId === "string" &&
        typeof (item as BleBinding).bleDeviceId === "string",
    );
  } catch {
    return [];
  }
}

export async function saveBleBinding(
  userId: string,
  binding: BleBinding,
  storage: DeviceBindingStorage = AsyncStorage,
): Promise<void> {
  const current = await loadBleBindings(userId, storage);
  const next = current.filter((item) => item.deviceId !== binding.deviceId);
  next.push(binding);
  await storage.setItem(bindingsKey(userId), JSON.stringify(next));
}

export async function removeBleBinding(
  userId: string,
  deviceId: string,
  storage: DeviceBindingStorage = AsyncStorage,
): Promise<void> {
  const current = await loadBleBindings(userId, storage);
  const next = current.filter((item) => item.deviceId !== deviceId);
  await storage.setItem(bindingsKey(userId), JSON.stringify(next));
}
```

- [ ] **Step 4: Run storage tests and lint the helper**

Run: `npx vitest run src/features/devices/device-bindings.test.ts && npx eslint src/features/devices/device-bindings.ts src/features/devices/device-bindings.test.ts`

Expected: PASS with three tests and zero lint errors.

- [ ] **Step 5: Commit Task 2**

```bash
git add src/features/devices/device-bindings.ts src/features/devices/device-bindings.test.ts
git diff --cached --check
git commit -m "feat: persist local BLE bindings"
```

### Task 3: Make BLE connect prove a readable Device Status

**Files:**

- Modify: `src/features/tracker/tracker-service.types.ts:22-33`
- Modify: `src/features/tracker/tracker-service.ts:145-193`
- Modify: `src/features/tracker/tracker-service.ts:311-325`
- Modify: `src/features/tracker/tracker-service.web.ts`
- Modify: `src/features/tracker/TrackerProvider.tsx:22-42`
- Modify: `src/features/tracker/TrackerProvider.tsx:124-131`
- Modify: `src/features/tracker/tracker-ui-source.test.mjs`

**Interfaces:**

- Changes: `TrackerService.connect(deviceId: string): Promise<TrackerStatus>`.
- Changes: `TrackerContextValue.connect(deviceId: string): Promise<TrackerStatus>`.
- Guarantees: a resolved connect has discovered services and parsed a non-empty Device Status value.

- [ ] **Step 1: Write the failing verified-connect source contract**

Add to `tracker-ui-source.test.mjs`:

```js
test("connect resolves only after a valid Device Status read", () => {
  const service = read("src/features/tracker/tracker-service.ts");
  const types = read("src/features/tracker/tracker-service.types.ts");
  const provider = read("src/features/tracker/TrackerProvider.tsx");
  assert.match(types, /connect\(deviceId: string\): Promise<TrackerStatus>/);
  assert.match(service, /if \(!characteristic\.value\)[\s\S]*?throw new Error\("Tracker returned no Device Status\."\)/);
  assert.match(service, /return this\.receiveStatus\(characteristic\.value\)/);
  assert.match(provider, /connect: \(deviceId: string\) => Promise<TrackerStatus>/);
});
```

- [ ] **Step 2: Run the focused test and verify RED**

Run: `node --test src/features/tracker/tracker-ui-source.test.mjs`

Expected: FAIL because connect currently returns `Promise<void>` and accepts an empty status read.

- [ ] **Step 3: Return parsed status from the native service**

Change the interface import to include `TrackerStatus`, then change `connect` to:

```ts
async connect(deviceId: string): Promise<TrackerStatus> {
  this.stopScan();
  await this.disconnect();
  try {
    let device = await this.manager.connectToDevice(deviceId, { timeout: 15_000 });
    device = await device.discoverAllServicesAndCharacteristics();
    if (Platform.OS === "android") device = await device.requestMTU(65);
    this.device = device;
    this.subscribe(device);
    this.events.onConnectionChange(true, {
      id: device.id,
      name: device.name ?? device.localName ?? TRACKER_NAME,
      rssi: device.rssi,
    });
    const characteristic = await device.readCharacteristicForService(
      TRACKER_SERVICE_UUID,
      STATUS_CHARACTERISTIC_UUID,
    );
    if (!characteristic.value) {
      throw new Error("Tracker returned no Device Status.");
    }
    return this.receiveStatus(characteristic.value);
  } catch (error) {
    await this.disconnect();
    throw asError(error, "Could not connect to the tracker.");
  }
}
```

Change `receiveStatus` so it returns and does not swallow parse failures:

```ts
private receiveStatus(value: string): TrackerStatus {
  const status = parseStatus(fromBase64(value));
  this.currentStatus = status;
  this.events.onStatus(status);
  for (const waiter of this.statusWaiters) {
    if (!waiter.predicate(status)) continue;
    clearTimeout(waiter.timer);
    this.statusWaiters.delete(waiter);
    waiter.resolve(status);
  }
  return status;
}
```

Wrap notification parsing at the call site:

```ts
if (characteristic?.value) {
  try {
    this.receiveStatus(characteristic.value);
  } catch (error) {
    this.events.onError(asError(error, "Invalid status packet."));
  }
}
```

- [ ] **Step 4: Propagate the return type through native, web, and provider contracts**

Use `Promise<TrackerStatus>` in `TrackerService`, the web service, and `TrackerContextValue`. The web implementation remains unsupported and throws:

```ts
async connect(): Promise<TrackerStatus> {
  throw new Error("Bluetooth tracker connections are available in native builds only.");
}
```

Return the native result from `TrackerProvider`:

```ts
const connect = useCallback(
  (deviceId: string) =>
    run("Connecting", async () => {
      stopScan();
      return service.connect(deviceId);
    }),
  [run, service, stopScan],
);
```

- [ ] **Step 5: Run protocol, source, and TypeScript checks**

Run:

```bash
npx vitest run src/features/tracker/protocol.test.ts
node --test src/features/tracker/tracker-ui-source.test.mjs
npx tsc --noEmit
```

Expected: protocol and source tests pass; no tracker-service or TrackerProvider diagnostics.

- [ ] **Step 6: Commit Task 3**

```bash
git add src/features/tracker/tracker-service.types.ts src/features/tracker/tracker-service.ts src/features/tracker/tracker-service.web.ts src/features/tracker/TrackerProvider.tsx src/features/tracker/tracker-ui-source.test.mjs
git diff --cached --check
git commit -m "feat: verify SSP status during connect"
```

### Task 4: Replace mock state with truthful live models

**Files:**

- Modify: `src/features/devices/types.ts`
- Modify: `src/features/devices/device-state.ts`
- Modify: `src/features/devices/device-state.test.mjs`

**Interfaces:**

- Produces: a smaller `RegisteredDevice` with optional unreported values.
- Produces: `mapApiDevice`, `mapDiscoveredTracker`, `getAssignmentLabel`, `selectDeviceReadiness`, and `validateDeviceName`.
- Consumes: `ApiDevice`, `ApiAthlete`, `BleBinding`, `DiscoveredTracker`, and `TrackerStatus`.

- [ ] **Step 1: Replace fixture tests with failing live mapping tests**

Replace `device-state.test.mjs` with tests that construct one API device and one binding:

```js
import assert from "node:assert/strict";
import test from "node:test";
import {
  mapApiDevice,
  mapDiscoveredTracker,
  selectDeviceReadiness,
  validateDeviceName,
} from "./device-state.ts";

const apiDevice = {
  id: "device-1",
  organisation_id: "org-1",
  serial_number: "APP-internal",
  display_name: "Match tracker",
  hardware_model: "SSP-S1",
  ble_device_name: "SportTracker",
  status: "paired",
  firmware_version: null,
  last_battery_pct: 61,
  last_seen_at: null,
  created_at: "2026-08-17T10:00:00.000Z",
  device_assignments: [{ id: "as-1", athlete_id: "athlete-1", unassigned_at: null }],
  pairing_states: [],
};

test("maps backend and connected BLE truth without inventing hardware data", () => {
  const device = mapApiDevice(apiDevice, {
    binding: { deviceId: "device-1", bleDeviceId: "ble-1" },
    connectedBleDeviceId: "ble-1",
    connectedStatus: { batteryPercent: 72, gnssState: 1, isRecording: false, firmwareSessionId: null },
  });
  assert.equal(device.name, "Match tracker");
  assert.equal(device.inventoryId, "APP-internal");
  assert.equal(device.connectionStatus, "connected");
  assert.equal(device.batteryPercent, 72);
  assert.equal(device.assignedPlayerId, "athlete-1");
  assert.equal(device.isBoundOnThisPhone, true);
  assert.equal("warrantyExpiresAt" in device, false);
  assert.equal("sessionSlotsTotal" in device, false);
});

test("maps scan results to signal and a non-serial BLE suffix", () => {
  assert.deepEqual(
    mapDiscoveredTracker({ id: "AA:BB:CC:DD:EE:FF", name: "SportTracker", rssi: -48 }, []),
    {
      id: "AA:BB:CC:DD:EE:FF",
      name: "SportTracker",
      model: "SSP-S1",
      signal: "strong",
      bleIdentifierSuffix: "DD:EE:FF",
      registered: false,
    },
  );
});

test("readiness and naming use only reported values", () => {
  const device = mapApiDevice(apiDevice, {});
  assert.match(selectDeviceReadiness([device]).detail, /disconnected/i);
  assert.equal(validateDeviceName("   "), "Enter a device name");
  assert.equal(validateDeviceName("x".repeat(101)), "Use 100 characters or fewer");
});
```

- [ ] **Step 2: Run the live mapping test and verify RED**

Run: `node --test src/features/devices/device-state.test.mjs`

Expected: FAIL because the current file imports mock fixtures and lacks live mapping functions.

- [ ] **Step 3: Replace mock-only types**

Replace the core types in `types.ts` with:

```ts
export type DeviceRole = "coach" | "player";
export type ConnectionStatus = "connected" | "disconnected" | "connecting";

export type RegisteredDevice = {
  id: string;
  name: string;
  model: "SSP-S1";
  inventoryId: string;
  organisationId: string;
  assignedPlayerId?: string;
  connectionStatus: ConnectionStatus;
  batteryPercent?: number;
  firmwareVersion?: string;
  lastSeenAt?: string;
  registeredAt?: string;
  isBoundOnThisPhone: boolean;
};

export type DiscoveredDevice = {
  id: string;
  name: string;
  model: "SSP-S1";
  signal: "strong" | "nearby" | "weak";
  bleIdentifierSuffix: string;
  registered: boolean;
};

export type DevicePlayerOption = { id: string; name: string };

export type DeviceOperation = {
  kind: "load" | "claim" | "connect" | "disconnect" | "rename" | "assign" | "unpair";
  deviceIds: string[];
  message: string;
};
```

- [ ] **Step 4: Implement the pure live mapper**

Replace the mock reducer in `device-state.ts` with imports from the exact interfaces above and implement:

```ts
import type { ApiDevice } from "../../lib/api";
import type { TrackerStatus } from "../tracker/protocol";
import type { DiscoveredTracker } from "../tracker/tracker-service.types";
import type { BleBinding } from "./device-bindings";
import type {
  DevicePlayerOption,
  DiscoveredDevice,
  RegisteredDevice,
} from "./types";

export function mapDiscoveredTracker(
  tracker: DiscoveredTracker,
  bindings: readonly BleBinding[],
): DiscoveredDevice {
  const normalized = tracker.id.replace(/[^a-zA-Z0-9:]/g, "");
  return {
    id: tracker.id,
    name: tracker.name,
    model: "SSP-S1",
    signal: tracker.rssi !== null && tracker.rssi >= -60
      ? "strong"
      : tracker.rssi !== null && tracker.rssi >= -80
        ? "nearby"
        : "weak",
    bleIdentifierSuffix: normalized.slice(-8) || "unknown",
    registered: bindings.some((binding) => binding.bleDeviceId === tracker.id),
  };
}

export function mapApiDevice(
  device: ApiDevice,
  live: {
    binding?: BleBinding;
    connectedBleDeviceId?: string;
    connectedStatus?: TrackerStatus | null;
  } = {},
): RegisteredDevice {
  const assignment = device.device_assignments?.find((item) => !item.unassigned_at);
  const connected = Boolean(
    live.binding && live.connectedBleDeviceId === live.binding.bleDeviceId,
  );
  return {
    id: device.id,
    name: device.display_name?.trim() || "SSP tracker",
    model: "SSP-S1",
    inventoryId: device.serial_number,
    organisationId: device.organisation_id,
    assignedPlayerId: assignment?.athlete_id,
    connectionStatus: connected ? "connected" : "disconnected",
    batteryPercent: connected
      ? live.connectedStatus?.batteryPercent
      : device.last_battery_pct ?? undefined,
    firmwareVersion: device.firmware_version ?? undefined,
    lastSeenAt: device.last_seen_at ?? undefined,
    registeredAt: device.created_at ?? undefined,
    isBoundOnThisPhone: Boolean(live.binding),
  };
}

export function getAssignmentLabel(
  device: RegisteredDevice,
  players: readonly DevicePlayerOption[],
): string {
  if (!device.assignedPlayerId) return "Unassigned";
  return players.find((player) => player.id === device.assignedPlayerId)?.name
    ?? "Player unavailable";
}

export function selectDeviceReadiness(devices: readonly RegisteredDevice[]) {
  if (devices.length === 0) {
    return { state: "empty" as const, label: "No trackers registered", detail: "Add a tracker in Device Hub to see readiness." };
  }
  const connected = devices.filter((device) => device.connectionStatus === "connected").length;
  const knownBattery = devices
    .map((device) => device.batteryPercent)
    .filter((value): value is number => value !== undefined);
  const batteryPercent = knownBattery.length ? Math.min(...knownBattery) : undefined;
  if (batteryPercent !== undefined && batteryPercent <= 20) {
    return { state: "attention" as const, label: `${connected} of ${devices.length} connected`, detail: `Low battery (${batteryPercent}%).`, batteryPercent };
  }
  if (connected !== devices.length) {
    return { state: "disconnected" as const, label: `${connected} of ${devices.length} connected`, detail: `${devices.length - connected} tracker connection required.`, batteryPercent };
  }
  return { state: "ready" as const, label: `${connected} of ${devices.length} connected`, detail: "Connected tracker is ready.", batteryPercent };
}

export function validateDeviceName(value: string): string | undefined {
  if (!value.trim()) return "Enter a device name";
  return value.trim().length > 100 ? "Use 100 characters or fewer" : undefined;
}
```

- [ ] **Step 5: Run live mapping tests and lint**

Run: `node --test src/features/devices/device-state.test.mjs && npx eslint src/features/devices/types.ts src/features/devices/device-state.ts`

Expected: PASS with three mapping tests and zero lint errors.

- [ ] **Step 6: Commit Task 4**

```bash
git add src/features/devices/types.ts src/features/devices/device-state.ts src/features/devices/device-state.test.mjs
git diff --cached --check
git commit -m "refactor: model live device truth"
```

### Task 5: Coordinate BLE, API, and bindings in one live provider

**Files:**

- Create: `src/features/devices/DeviceProvider.tsx`
- Modify: `src/features/devices/index.ts`
- Modify: `src/features/devices/device-ui-source.test.mjs`

**Interfaces:**

- Produces: `DeviceProvider({ role, children })`.
- Produces: `useDevices()` with inventory, discovery, verification, claim, connection, rename, assignment, unpair, refresh, and logout cleanup.
- Consumes: `useTracker`, `api`, and device binding helpers.

- [ ] **Step 1: Replace the mock-only source assertion with a failing live-provider assertion**

At the top of `device-ui-source.test.mjs`, replace the mock-only test with:

```js
test("device feature has one live provider and keeps BLE behind TrackerProvider", () => {
  const provider = read("src/features/devices/DeviceProvider.tsx");
  assert.match(provider, /useTracker\(\)/);
  assert.match(provider, /api\.claimDevice/);
  assert.match(provider, /saveBleBinding/);
  assert.doesNotMatch(provider, /react-native-ble-plx/);
});
```

- [ ] **Step 2: Run the focused source test and verify RED**

Run: `node --test --test-name-pattern "one live provider" src/features/devices/device-ui-source.test.mjs`

Expected: FAIL because `DeviceProvider.tsx` does not exist.

- [ ] **Step 3: Define the live context contract**

Create `DeviceProvider.tsx` with this public context type:

```ts
export type DeviceContextValue = {
  role: DeviceRole;
  loading: boolean;
  error: string | null;
  devices: RegisteredDevice[];
  discoveredDevices: DiscoveredDevice[];
  players: DevicePlayerOption[];
  activeOperation?: DeviceOperation;
  getDevice: (deviceId: string) => RegisteredDevice | undefined;
  refresh: () => Promise<void>;
  scan: () => Promise<void>;
  stopScan: () => void;
  verifyDiscoveredDevice: (bleDeviceId: string) => Promise<TrackerStatus>;
  claimDevice: (input: { bleDeviceId: string; name: string; playerId?: string }) => Promise<string>;
  connectDevice: (deviceId: string) => Promise<void>;
  disconnectDevice: (deviceId: string) => Promise<void>;
  renameDevice: (deviceId: string, name: string) => Promise<void>;
  assignDevice: (deviceId: string, playerId?: string) => Promise<void>;
  unlinkDevice: (deviceId: string) => Promise<void>;
  clearDeviceSession: () => Promise<void>;
};
```

- [ ] **Step 4: Load authenticated inventory and local bindings**

Inside the provider, keep raw API rows and bindings as separate state. Implement refresh with the passed role:

```ts
function errorMessage(reason: unknown, fallback = "Device operation failed.") {
  return reason instanceof Error && reason.message ? reason.message : fallback;
}

const refresh = useCallback(async () => {
  setLoading(true);
  setError(null);
  try {
    const profile = await api.getMe();
    setUserId(profile.id);
    const [inventory, athleteResult, storedBindings] = await Promise.all([
      role === "player" ? api.listMyDevices() : api.listDevices(),
      role === "coach" ? api.listAthletes() : Promise.resolve({ athletes: [] }),
      loadBleBindings(profile.id),
    ]);
    setApiDevices(inventory.devices);
    setPlayers(
      athleteResult.athletes.map((athlete) => ({
        id: athlete.id,
        name: [athlete.first_name, athlete.last_name].filter(Boolean).join(" ")
          || `Player ${athlete.squad_number ?? ""}`.trim(),
      })),
    );
    setBindings(storedBindings);
  } catch (reason) {
    setError(errorMessage(reason, "Unable to load devices."));
  } finally {
    setLoading(false);
  }
}, [role]);
```

Run `refresh()` on mount. Map `apiDevices` with `mapApiDevice`, the matching binding, `tracker.connectedDevice?.id`, and `tracker.status`. Map `tracker.discoveredDevices` with `mapDiscoveredTracker`.

Expose `error: error ?? tracker.error` from the memoized context value so asynchronous native scan failures remain visible after `tracker.scan()` has started.

- [ ] **Step 5: Implement scan, verification, and claim**

Use the tracker provider directly:

```ts
const scan = async () => {
  setError(null);
  await tracker.scan();
};

const verifyDiscoveredDevice = async (bleDeviceId: string) => {
  setActiveOperation({ kind: "connect", deviceIds: [], message: "Verifying tracker" });
  try {
    return await tracker.connect(bleDeviceId);
  } finally {
    setActiveOperation(undefined);
  }
};

const claimDevice = async ({ bleDeviceId, name, playerId }: {
  bleDeviceId: string;
  name: string;
  playerId?: string;
}) => {
  if (!userId) throw new Error("You must sign in before pairing a tracker.");
  const appInstanceId = await getOrCreateAppInstanceId();
  setActiveOperation({ kind: "claim", deviceIds: [], message: "Saving tracker" });
  try {
    const result = await api.claimDevice({
      app_instance_id: appInstanceId,
      ble_device_id: bleDeviceId,
      display_name: name.trim(),
      ble_device_name: "SportTracker",
      assign_to_athlete_id: role === "coach" ? playerId : undefined,
    });
    await saveBleBinding(userId, {
      deviceId: result.device.id,
      bleDeviceId,
    });
    await refresh();
    return result.device.id;
  } finally {
    setActiveOperation(undefined);
  }
};
```

The claim is safe to retry after local persistence failure because the API is idempotent for the app installation.

- [ ] **Step 6: Implement live device actions**

Use one helper to set and clear `activeOperation` and surface failures:

```ts
const runDeviceOperation = async (
  kind: DeviceOperation["kind"],
  deviceId: string,
  message: string,
  operation: () => Promise<void>,
) => {
  setError(null);
  setActiveOperation({ kind, deviceIds: [deviceId], message });
  try {
    await operation();
  } catch (reason) {
    setError(errorMessage(reason));
    throw reason;
  } finally {
    setActiveOperation(undefined);
  }
};
```

Then implement:

```ts
const connectDevice = async (deviceId: string) => {
  const binding = bindings.find((item) => item.deviceId === deviceId);
  if (!binding) throw new Error("Pair this tracker on this phone before connecting.");
  await runDeviceOperation("connect", deviceId, "Connecting tracker", async () => {
    await tracker.connect(binding.bleDeviceId);
  });
};

const disconnectDevice = async (deviceId: string) => {
  await runDeviceOperation("disconnect", deviceId, "Disconnecting tracker", () => tracker.disconnect());
};

const renameDevice = async (deviceId: string, name: string) => {
  await runDeviceOperation("rename", deviceId, "Saving name", async () => {
    await api.renameDevice(deviceId, name.trim());
    await refresh();
  });
};

const assignDevice = async (deviceId: string, playerId?: string) => {
  if (role !== "coach") throw new Error("Only Coaches can assign trackers.");
  await runDeviceOperation("assign", deviceId, "Saving assignment", async () => {
    if (playerId) await api.assignDevice(deviceId, playerId);
    else await api.unassignDevice(deviceId);
    await refresh();
  });
};

const unlinkDevice = async (deviceId: string) => {
  if (!userId) throw new Error("You must sign in first.");
  await runDeviceOperation("unpair", deviceId, "Unpairing tracker", async () => {
    await api.unpairDevice(deviceId);
    const binding = bindings.find((item) => item.deviceId === deviceId);
    if (binding && tracker.connectedDevice?.id === binding.bleDeviceId) {
      await tracker.disconnect();
    }
    await removeBleBinding(userId, deviceId);
    await refresh();
  });
};

const clearDeviceSession = async () => {
  tracker.stopScan();
  await tracker.disconnect().catch(() => undefined);
  setApiDevices([]);
  setPlayers([]);
  setError(null);
};
```

Do not delete bindings during logout.

- [ ] **Step 7: Export the live provider**

Update `index.ts`:

```ts
export { DeviceProvider, useDevices } from "./DeviceProvider";
```

Remove the `DeviceDemoProvider` export only after Task 7 updates every consumer.

- [ ] **Step 8: Run source, API, binding, and TypeScript checks**

Run:

```bash
node --test --test-name-pattern "one live provider" src/features/devices/device-ui-source.test.mjs
npx vitest run src/lib/api.test.ts src/features/devices/device-bindings.test.ts
node --test src/features/devices/device-state.test.mjs
npx eslint src/features/devices/DeviceProvider.tsx src/features/devices/index.ts
npx tsc --noEmit
```

Expected: focused tests pass; no diagnostic references the new live provider.

- [ ] **Step 9: Commit Task 5**

```bash
git add src/features/devices/DeviceProvider.tsx src/features/devices/index.ts
git add -p src/features/devices/device-ui-source.test.mjs
git diff --cached --check
git commit -m "feat: coordinate live device state"
```

### Task 6: Replace simulated screens with live operations

**Files:**

- Modify: `src/features/devices/AddDeviceScreen.tsx`
- Modify: `src/features/devices/DeviceHubScreen.tsx`
- Modify: `src/features/devices/DeviceDetailsScreen.tsx`
- Modify: `src/features/devices/components/DeviceRow.tsx`
- Modify: `src/app/(coach)/device/[id].tsx`
- Modify: `src/app/(player)/device/[id].tsx`
- Modify: `src/features/devices/device-ui-source.test.mjs`

**Interfaces:**

- Consumes: `useDevices()` from Task 5.
- Produces: live Add, Hub, Details, and re-pair behavior.
- Removes: fake serials, timers, Demo banners, preview states, bulk simulated actions, mock warranty, mock capacity, mock activity, and mock updates.

- [ ] **Step 1: Write failing production-copy and action assertions**

Replace Demo-specific screen assertions in `device-ui-source.test.mjs` with:

```js
test("Device Management screens expose live scan and backend actions", () => {
  const add = read("src/features/devices/AddDeviceScreen.tsx");
  const hub = read("src/features/devices/DeviceHubScreen.tsx");
  const details = read("src/features/devices/DeviceDetailsScreen.tsx");
  const combined = add + hub + details;
  assert.match(add, /await verifyDiscoveredDevice\(device\.id\)/);
  assert.match(add, /await claimDevice\(/);
  assert.match(add, /No SSP trackers found/);
  assert.match(add, /Rescan/);
  assert.match(add, /Linking\.openSettings/);
  assert.match(hub, /await refresh\(\)/);
  assert.match(details, /await renameDevice\(/);
  assert.match(details, /await assignDevice\(/);
  assert.match(details, /await unlinkDevice\(/);
  assert.match(details, /Pair again on this phone/);
  assert.doesNotMatch(combined, /Demo mode|simulated scan|No hardware was contacted|Retry Demo/);
  assert.doesNotMatch(combined, /Serial ••••|warrantyExpiresAt|sessionSlotsTotal/);
});
```

- [ ] **Step 2: Run the focused source test and verify RED**

Run: `node --test --test-name-pattern "live scan and backend" src/features/devices/device-ui-source.test.mjs`

Expected: FAIL because the screens still call `useDeviceDemo` and contain simulated copy.

- [ ] **Step 3: Convert Add Device to async scan and verification**

Replace the Demo hook with:

```ts
const {
  activeOperation,
  claimDevice,
  discoveredDevices,
  error,
  players,
  scan,
  stopScan,
  verifyDiscoveredDevice,
} = useDevices();
```

Delete the fake `SCAN_DELAY_MS` result injection, `DemoModeBanner`, simulated preview toggles, and fake failure controls. Import `useRef` from React and `Linking` from React Native, then add a real ten-second scan window:

```ts
const LIVE_SCAN_WINDOW_MS = 10_000;
const discoveredCountRef = useRef(0);
const scanTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>();

const getErrorMessage = (reason: unknown) =>
  reason instanceof Error && reason.message
    ? reason.message
    : "Device operation failed.";

useEffect(() => {
  discoveredCountRef.current = discoveredDevices.length;
  if (discoveredDevices.length > 0 && scanState === "scanning") {
    setScanState("results");
  }
}, [discoveredDevices.length, scanState]);

useEffect(() => () => {
  if (scanTimeoutRef.current) clearTimeout(scanTimeoutRef.current);
  stopScan();
}, [stopScan]);

useEffect(() => {
  if (!error || step !== 2) return;
  if (scanTimeoutRef.current) clearTimeout(scanTimeoutRef.current);
  stopScan();
  setScanState("failed");
  setAddError(error);
}, [error, step, stopScan]);

const handleStartScan = async () => {
  if (scanTimeoutRef.current) clearTimeout(scanTimeoutRef.current);
  setAddError(undefined);
  setScanState("scanning");
  setStep(2);
  try {
    await scan();
    scanTimeoutRef.current = setTimeout(() => {
      stopScan();
      setScanState(discoveredCountRef.current > 0 ? "results" : "empty");
    }, LIVE_SCAN_WINDOW_MS);
  } catch (reason) {
    setScanState("failed");
    setAddError(getErrorMessage(reason));
  }
};
```

Render results as soon as `discoveredDevices.length > 0`, even while the native scan remains active. Show `SportTracker`, `SIGNAL_LABEL[device.signal]`, and `BLE ID ending ${device.bleIdentifierSuffix}`. Never label the suffix as a serial number.

Verify on selection:

```ts
const handleSelect = async (device: DiscoveredDevice) => {
  if (device.registered) return;
  setAddError(undefined);
  if (scanTimeoutRef.current) clearTimeout(scanTimeoutRef.current);
  stopScan();
  try {
    await verifyDiscoveredDevice(device.id);
    setSelectedId(device.id);
    setDeviceName("SSP-S1");
    setConfirmationDirty(true);
    setStep(3);
  } catch (reason) {
    setScanState("failed");
    setAddError(getErrorMessage(reason));
  }
};
```

The empty state says `No SSP trackers found` and offers `Rescan`. The failed state renders `addError ?? error`; when the message contains `permission`, offer `Open settings` using `Linking.openSettings()`. For Bluetooth-off and connection errors, offer `Retry scan`. These are real recovery controls, not preview controls.

- [ ] **Step 4: Claim asynchronously and keep retry safe**

Replace `handleAddDevice` with:

```ts
const handleAddDevice = async () => {
  if (!selectedId) return;
  const validation = validateDeviceName(deviceName);
  if (validation) {
    setNameError(validation);
    AccessibilityInfo.announceForAccessibility(validation);
    return;
  }
  setAddError(undefined);
  try {
    const deviceId = await claimDevice({
      bleDeviceId: selectedId,
      name: deviceName,
      playerId: role === "coach" ? playerId : undefined,
    });
    const message = `${deviceName.trim()} is paired and ready.`;
    toast.show({
      placement: "top",
      render: ({ id }) => (
        <Toast nativeID={`device-added-${id}`} action="success">
          <ToastTitle>Device paired</ToastTitle>
          <ToastDescription>{message}</ToastDescription>
        </Toast>
      ),
    });
    AccessibilityInfo.announceForAccessibility(message);
    setExitIntent("complete");
    setCompletedDeviceId(deviceId);
    setAllowRemoval(true);
  } catch (reason) {
    const message = getErrorMessage(reason);
    setAddError(message);
    AccessibilityInfo.announceForAccessibility(message);
  }
};
```

Await the handler from the button with `onPress={() => void handleAddDevice()}` and disable it while `activeOperation?.kind === "claim"`.

- [ ] **Step 5: Reduce Device Hub to truthful live inventory**

Use:

```ts
const { devices, error, loading, players, refresh } = useDevices();
```

Remove `DemoModeBanner`, firmware-connection promo, preview bulk states, Sync all, Push updates, fake outcomes, and simulated operation copy. Keep:

- Role-aware header.
- Error Alert with `Retry` calling `await refresh()`.
- Readiness summary using connected count only.
- Add device action.
- Empty state.
- Device list and added-device highlight.

Loading copy becomes `Loading device inventory.` and the spinner accessibility label matches it.

- [ ] **Step 6: Make Device Details truthful and live**

Use live methods:

```ts
const {
  activeOperation,
  assignDevice,
  connectDevice,
  disconnectDevice,
  getDevice,
  players,
  renameDevice,
  unlinkDevice,
} = useDevices();
```

Make rename, assignment, and unlink handlers async and close their dialog only after success. Store and announce provider errors. Connection uses `connectDevice` when `isBoundOnThisPhone`; otherwise call a new `onPairOnThisPhone` prop. If a bound connection attempt fails, retain the binding but reveal a `Pair again on this phone` recovery action that calls `onPairOnThisPhone`; this handles stale bindings without deleting a valid but temporarily out-of-range binding.

Render only these sections:

- Friendly name, `SSP-S1`, and **Inventory ID** for the `APP-...` value.
- Connected/disconnected status.
- Battery when reported; otherwise `Not reported`.
- Firmware when reported; otherwise `Not reported`.
- Last seen and registration dates when reported.
- Coach assignment.
- Connect/disconnect or **Pair on this phone**.
- Rename.
- Confirmed unpair.

Delete mock warranty, session capacity, recent activity, sync, update, preview failure, and firmware-update sheet UI.

Add `onPairOnThisPhone: () => void` to props. In Coach and Player detail routes pass:

```ts
onPairOnThisPhone={() => router.push("/(coach)/device/add")}
```

and:

```ts
onPairOnThisPhone={() => router.push("/(player)/device/add")}
```

- [ ] **Step 7: Simplify DeviceRow to known values**

Keep one accessible press target. The accessibility label is assembled from friendly name, model, inventory ID, connection, optional battery, optional firmware, optional assignment, and bound state. Render optional rows only when values exist:

```tsx
{device.batteryPercent !== undefined ? (
  <Text size="xs" className="text-muted-foreground">
    Battery {Math.round(device.batteryPercent)}%
  </Text>
) : null}
{device.firmwareVersion ? (
  <Text size="xs" className="text-muted-foreground">
    Firmware {device.firmwareVersion}
  </Text>
) : null}
{!device.isBoundOnThisPhone ? (
  <Text size="xs" bold className="text-destructive">
    Pair on this phone to connect
  </Text>
) : null}
```

- [ ] **Step 8: Run screen, accessibility, and TypeScript checks**

Run:

```bash
node --test --test-name-pattern "live scan and backend|accessible|role" src/features/devices/device-ui-source.test.mjs
npx eslint src/features/devices/AddDeviceScreen.tsx src/features/devices/DeviceHubScreen.tsx src/features/devices/DeviceDetailsScreen.tsx src/features/devices/components/DeviceRow.tsx
npx tsc --noEmit
```

Expected: focused source tests pass; no diagnostics reference the four screen files.

- [ ] **Step 9: Commit Task 6**

```bash
git add src/features/devices/AddDeviceScreen.tsx src/features/devices/DeviceHubScreen.tsx src/features/devices/DeviceDetailsScreen.tsx src/features/devices/components/DeviceRow.tsx src/app/'(coach)'/device/'[id]'.tsx src/app/'(player)'/device/'[id]'.tsx
git add -p src/features/devices/device-ui-source.test.mjs
git diff --cached --check
git commit -m "feat: connect Device Management to BLE"
```

### Task 7: Swap providers, preserve logout bindings, and remove Demo code

**Files:**

- Modify: `src/app/(coach)/_layout.tsx`
- Modify: `src/app/(player)/_layout.tsx`
- Modify: `src/app/(coach)/(tabs)/home.tsx`
- Modify: `src/app/(player)/(tabs)/dashboard.tsx`
- Modify: `src/components/dashboard/DeviceReadinessCard.tsx`
- Modify: `src/components/dashboard/LogoutSettingsRow.tsx`
- Modify: `src/lib/logout.ts`
- Modify: `src/lib/logout.test.mjs`
- Modify: `src/features/devices/index.ts`
- Modify: `src/components/dashboard/ux-truth-source.test.mjs`
- Modify: `src/features/devices/device-ui-source.test.mjs`
- Delete: the five Demo-only files listed in File Structure.

**Interfaces:**

- Replaces: `DeviceDemoProvider/useDeviceDemo` with `DeviceProvider/useDevices` everywhere.
- Changes: logout dependency from `clearDevices` to `clearDeviceSession`.
- Preserves: user-scoped BLE bindings across logout.

- [ ] **Step 1: Write failing provider and logout assertions**

Update `src/lib/logout.test.mjs`:

```js
test("logout disconnects device session, attempts every cleanup, and navigates last", async () => {
  const calls = [];
  await logoutLocalSession({
    signOut: async () => { calls.push("auth"); throw new Error("offline"); },
    clearDeviceSession: async () => { calls.push("device-session"); },
    clearUserRole: async () => { calls.push("role"); },
    clearOnboardingComplete: async () => { calls.push("onboarding"); },
    navigateToAuth: () => calls.push("navigate"),
  });
  assert.equal(calls.at(-1), "navigate");
  assert.deepEqual(
    new Set(calls.slice(0, -1)),
    new Set(["auth", "device-session", "role", "onboarding"]),
  );
});
```

Add a source assertion:

```js
test("production Device Management has no Demo provider or simulated operations", () => {
  const source = deviceSourcePaths.map((path) => read(`src/features/devices/${path}`)).join("\n");
  const layouts = read("src/app/(coach)/_layout.tsx") + read("src/app/(player)/_layout.tsx");
  assert.doesNotMatch(source, /DeviceDemoProvider|useDeviceDemo|Demo mode|simulated scan|No hardware was contacted/);
  assert.match(layouts, /<DeviceProvider role="coach">/);
  assert.match(layouts, /<DeviceProvider role="player">/);
  assert.doesNotMatch(layouts, /DeviceDemoProvider/);
});
```

- [ ] **Step 2: Run logout and source tests and verify RED**

Run:

```bash
node --test src/lib/logout.test.mjs
node --test --test-name-pattern "no Demo provider" src/features/devices/device-ui-source.test.mjs
```

Expected: FAIL because logout and route layouts still use the Demo provider.

- [ ] **Step 3: Swap both route layouts**

In Coach layout:

```tsx
<TrackerProvider>
  <DeviceProvider role="coach">
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="session/[id]" />
      <Stack.Screen name="device" />
      <Stack.Screen name="device/add" />
      <Stack.Screen name="device/firmware" />
      <Stack.Screen name="device/[id]" />
      <Stack.Screen name="team" />
      <Stack.Screen name="organisation" />
    </Stack>
  </DeviceProvider>
</TrackerProvider>
```

Use `role="player"` in Player layout. Preserve every existing Stack route.

- [ ] **Step 4: Swap dashboard and logout consumers**

Replace `useDeviceDemo` imports and calls with `useDevices` in Coach home, Player dashboard, and `LogoutSettingsRow`.

Change `src/lib/logout.ts`:

```ts
type LogoutDependencies = {
  signOut: () => Promise<unknown>;
  clearDeviceSession: () => Promise<void>;
  clearUserRole: () => Promise<void>;
  clearOnboardingComplete: () => Promise<void>;
  navigateToAuth: () => void;
};

export async function logoutLocalSession(deps: LogoutDependencies) {
  await Promise.allSettled([
    deps.signOut(),
    deps.clearDeviceSession(),
    deps.clearUserRole(),
    deps.clearOnboardingComplete(),
  ]);
  deps.navigateToAuth();
}
```

Update logout copy to: `Your account session will end and the active tracker will disconnect. Saved pairings remain on this phone.`

- [ ] **Step 5: Stop displaying unavailable dashboard metrics**

Make `pendingUploads` optional in the readiness card input. Render its status row only when the value is defined:

```tsx
{readiness.pendingUploads !== undefined ? (
  <StatusRow label="Pending uploads" value={String(readiness.pendingUploads)} />
) : null}
```

Do not set `pendingUploads: 0` in the live readiness selector when the API does not report it.

- [ ] **Step 6: Delete Demo-only files and exports**

Delete:

```text
src/features/devices/DeviceDemoProvider.tsx
src/features/devices/mock-devices.ts
src/features/devices/components/DemoModeBanner.tsx
src/features/devices/components/SessionCapacity.tsx
src/features/devices/components/FirmwareUpdateSheet.tsx
```

Remove their exports and all obsolete reducer, fixture, sync-all, update-all, warranty, capacity, and mock activity imports.

- [ ] **Step 7: Rewrite stale source-contract assertions**

In `device-ui-source.test.mjs` and `ux-truth-source.test.mjs`, retain accessibility, minimum touch target, role wrapper, navigation, and truthful-copy checks. Remove assertions whose only purpose was to enforce Demo banners, simulated timers, fixture coverage, preview failures, sync-all, or update-all.

Add these exact zero-result gates:

```js
assert.doesNotMatch(deviceSource, /DeviceDemoProvider|useDeviceDemo|Demo mode|simulated scan|No hardware was contacted/);
assert.match(deviceSource, /useDevices/);
assert.match(deviceSource, /Pair on this phone/);
```

- [ ] **Step 8: Run all local validation**

Run:

```bash
rg -n "DeviceDemoProvider|useDeviceDemo|Demo mode|simulated scan|No hardware was contacted" src/features/devices src/app/'(coach)' src/app/'(player)' src/components/dashboard
npm test
npm run lint
npx tsc --noEmit
npx expo export --platform web
git diff --check
```

Expected:

- The `rg` command returns no Device Management matches.
- Vitest and Node suites pass.
- Lint passes for touched files; unrelated existing failures are recorded separately.
- No TypeScript diagnostic references touched Device Management, tracker, dashboard, logout, or API files.
- Expo web export completes. Web cannot validate native BLE.

- [ ] **Step 9: Commit Task 7**

```bash
git add -p src/app/'(coach)'/_layout.tsx src/app/'(player)'/_layout.tsx src/app/'(coach)'/'(tabs)'/home.tsx src/app/'(player)'/'(tabs)'/dashboard.tsx src/components/dashboard/DeviceReadinessCard.tsx src/components/dashboard/LogoutSettingsRow.tsx src/lib/logout.ts src/lib/logout.test.mjs src/features/devices/index.ts src/components/dashboard/ux-truth-source.test.mjs src/features/devices/device-ui-source.test.mjs
git add -u src/features/devices
git diff --cached --check
git commit -m "feat: replace Demo device management"
```

### Task 8: Build, install, and prove Android behavior

**Files:**

- Verify: `app.json`
- Verify: `eas.json`
- Verify: deployed SSP API environment

**Interfaces:**

- Consumes: the completed API and mobile phases.
- Produces: separate emulator, cloud-build, internal-test, and real SSP-S1 evidence.

- [ ] **Step 1: Re-run clean source checks**

Run:

```bash
npm test
npm run lint
npx tsc --noEmit
npx expo export --platform web
git diff --check
```

Expected: all scoped checks pass. Do not continue to a build with a Device Management diagnostic or test failure.

- [ ] **Step 2: Confirm native configuration without overwriting the dirty file**

Run:

```bash
npx expo config --type public
git diff -- app.json eas.json
```

Expected: Android package is `com.izandla.sspmobileapp`; BLE plugin and required Android Bluetooth permissions are present; EAS production uses remote auto-increment. Do not manually set local `versionCode` when EAS remote versioning is authoritative.

- [ ] **Step 3: Produce an installable preview APK**

Run:

```bash
npx eas-cli build --platform android --profile preview --wait
```

Expected: FINISHED build with a downloadable APK. Record build ID, source commit, runtime environment, artifact URL, and version code.

- [ ] **Step 4: Validate emulator-only gates**

Install the most recent preview build on the Android emulator and capture a cold-launch crash log:

```bash
npx eas-cli build:run --platform android --profile preview --latest
adb shell am force-stop com.izandla.sspmobileapp
adb logcat -c
adb shell monkey -p com.izandla.sspmobileapp -c android.intent.category.LAUNCHER 1
adb logcat -d -t 300 AndroidRuntime:E ReactNativeJS:E '*:S'
```

Then verify:

```text
Cold launch does not crash.
Coach and Player Device Hub load API data.
Permission-denied and Bluetooth-off screens are readable.
No Demo labels or simulated results appear.
API failure shows Retry.
```

Expected: emulator UI/API gates pass. Record BLE scan as NOT PROVEN because the emulator cannot discover the physical SSP-S1.

- [ ] **Step 5: Validate a real Android phone and SSP-S1**

Install the same APK on a physical Android phone. With one SSP-S1 powered on, verify:

```text
Player: scan -> SportTracker result -> connect -> Device Status -> nickname -> claim -> Hub -> disconnect -> reconnect -> unpair.
Coach: scan -> claim unassigned -> assign same-organisation Player -> rename -> disconnect -> reconnect -> unpair.
Failure recovery: denied permission, Bluetooth off, no result, out of range, API offline, stale binding.
Multiple trackers: signal and BLE suffix guidance distinguishes results without calling either value a serial number.
Cold launch: same-install local binding reconnects successfully.
```

Expected: every path passes on the physical phone. Record Android model, OS version, app build ID, SSP-S1 firmware commit/version, and timestamps.

- [ ] **Step 6: Produce the production AAB**

After physical APK proof passes, run:

```bash
npx eas-cli build --platform android --profile production --wait
```

Expected: FINISHED AAB with an EAS-remote version code greater than the current Play internal build. Record build ID and artifact URL.

- [ ] **Step 7: Install the exact production AAB on the emulator**

Resolve the latest finished production artifact from EAS, download current bundletool, generate an emulator-targeted APK set, install it, and cold-launch:

```bash
EAS_BUILD_JSON=/tmp/ssp-production-build.json
BUNDLETOOL_RELEASE_JSON=/tmp/bundletool-release.json
PRODUCTION_AAB=/tmp/ssp-production.aab
PRODUCTION_APKS=/tmp/ssp-production.apks
BUNDLETOOL_JAR=/tmp/bundletool.jar
npx eas-cli build:list --platform android --profile production --status finished --limit 1 --json --non-interactive > "$EAS_BUILD_JSON"
PRODUCTION_ARTIFACT_URL=$(node -e 'const fs=require("fs"); const builds=JSON.parse(fs.readFileSync(process.argv[1],"utf8")); process.stdout.write(builds[0].artifacts.buildUrl)' "$EAS_BUILD_JSON")
curl -fsSL https://api.github.com/repos/google/bundletool/releases/latest -o "$BUNDLETOOL_RELEASE_JSON"
BUNDLETOOL_URL=$(node -e 'const fs=require("fs"); const release=JSON.parse(fs.readFileSync(process.argv[1],"utf8")); const asset=release.assets.find(({name})=>/^bundletool-all-.*\.jar$/.test(name)); if(!asset) process.exit(1); process.stdout.write(asset.browser_download_url)' "$BUNDLETOOL_RELEASE_JSON")
curl -fL "$PRODUCTION_ARTIFACT_URL" -o "$PRODUCTION_AAB"
curl -fL "$BUNDLETOOL_URL" -o "$BUNDLETOOL_JAR"
java -jar "$BUNDLETOOL_JAR" build-apks --bundle="$PRODUCTION_AAB" --output="$PRODUCTION_APKS" --connected-device --overwrite
java -jar "$BUNDLETOOL_JAR" install-apks --apks="$PRODUCTION_APKS"
adb shell am force-stop com.izandla.sspmobileapp
adb logcat -c
adb shell monkey -p com.izandla.sspmobileapp -c android.intent.category.LAUNCHER 1
adb logcat -d -t 300 AndroidRuntime:E ReactNativeJS:E '*:S'
```

Expected: no `AndroidRuntime` or `ReactNativeJS` fatal crash; API inventory and live Device Management UI load. BLE remains NOT PROVEN on emulator.

- [ ] **Step 8: Submit to Google Play internal testing only after all prior gates**

Run:

```bash
npx eas-cli submit --platform android --profile production --latest
```

Expected: submission succeeds to the `internal` track configured in `eas.json`. Record submission ID and Play Console release status.

- [ ] **Step 9: Install the Play-delivered build on the real Android phone**

Install from the internal-test link and repeat the minimum real-device path:

```text
Cold launch
Player sign-in
BLE scan
Verified connection
Nickname claim
Disconnect and reconnect
Unpair
```

Expected: the Play-delivered artifact passes. Only this proves the distributed build, backend deployment, and physical SSP-S1 work together.

- [ ] **Step 10: Record final gates separately**

```text
Mobile source checks: PASS or FAIL
API source checks: PASS or FAIL
Database migration: target and timestamp, or NOT RUN
API deployment: URL and deployment ID, or NOT RUN
Preview APK emulator: PASS or FAIL
Preview APK physical SSP-S1: PASS or FAIL
Production AAB emulator: PASS or FAIL
Google Play internal submission: status or NOT RUN
Play-delivered physical SSP-S1: PASS or FAIL
```

Do not call the feature released or BLE-ready while any required physical-device gate remains unproven.
