import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const read = (path) =>
  readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

const deviceSourcePaths = readdirSync(
  new URL("./", import.meta.url),
  { recursive: true },
).filter(
  (path) =>
    typeof path === "string" &&
    /\.(?:ts|tsx)$/.test(path) &&
    !path.endsWith(".test.ts"),
);

const deviceSource = deviceSourcePaths
  .map((path) => read(`src/features/devices/${path}`))
  .join("\n");

const assert48PointButtons = (source) => {
  const buttons = source.match(/<Button(?:\s|>)/g) ?? [];
  const sizedButtons = source.match(
    /<Button(?:\s|>)[^<]*className="[^"]*min-h-12/g,
  ) ?? [];
  assert.equal(sizedButtons.length, buttons.length);
};

test("device feature has one live provider and keeps BLE behind TrackerProvider", () => {
  const provider = read("src/features/devices/DeviceProvider.tsx");
  assert.match(provider, /useTracker\(\)/);
  assert.match(provider, /api\.claimDevice/);
  assert.match(provider, /saveBleBinding/);
  assert.doesNotMatch(provider, /react-native-ble-plx/);
});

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

test("production Device Management has no Demo provider or simulated operations", () => {
  const layouts = read("src/app/(coach)/_layout.tsx") + read("src/app/(player)/_layout.tsx");
  assert.doesNotMatch(deviceSource, /DeviceDemoProvider|useDeviceDemo|Demo mode|simulated scan|No hardware was contacted/);
  assert.match(deviceSource, /useDevices/);
  assert.match(deviceSource, /Pair on this phone/);
  assert.match(layouts, /<DeviceProvider role="coach">/);
  assert.match(layouts, /<DeviceProvider role="player">/);
  assert.doesNotMatch(layouts, /DeviceDemoProvider/);
});

test("device screens use 48-point button targets", () => {
  for (const path of [
    "src/features/devices/DeviceHubScreen.tsx",
    "src/features/devices/AddDeviceScreen.tsx",
    "src/features/devices/DeviceDetailsScreen.tsx",
  ]) assert48PointButtons(read(path));
});

test("device routes use checkout-relative feature imports", () => {
  for (const [path, relativeImport] of [
    ["src/app/(coach)/_layout.tsx", "../../features/devices"],
    ["src/app/(coach)/device.tsx", "../../features/devices"],
    ["src/app/(coach)/device/add.tsx", "../../../features/devices"],
    ["src/app/(coach)/device/[id].tsx", "../../../features/devices"],
    ["src/app/(player)/_layout.tsx", "../../features/devices"],
    ["src/app/(player)/device.tsx", "../../features/devices"],
    ["src/app/(player)/device/add.tsx", "../../../features/devices"],
    ["src/app/(player)/device/[id].tsx", "../../../features/devices"],
  ]) {
    const source = read(path);
    assert.match(source, new RegExp(`from "${relativeImport}"`));
    assert.doesNotMatch(source, /from "@\/features\/devices"/);
  }
});

test("device screens use checkout-relative dashboard imports", () => {
  for (const path of [
    "src/features/devices/DeviceHubScreen.tsx",
    "src/features/devices/AddDeviceScreen.tsx",
    "src/features/devices/DeviceDetailsScreen.tsx",
  ]) {
    const source = read(path);
    assert.match(source, /from "\.\.\/\.\.\/components\/dashboard"/);
    assert.doesNotMatch(source, /from "@\/components\/dashboard"/);
  }
});

test("role route wrappers provide explicit navigation destinations", () => {
  const coach = read("src/app/(coach)/device.tsx");
  const player = read("src/app/(player)/device.tsx");
  assert.match(coach, /role="coach"/);
  assert.match(coach, /\/\(coach\)\/device\/add/);
  assert.match(coach, /\/\(coach\)\/device\/\[id\]/);
  assert.match(player, /role="player"/);
  assert.match(player, /\/\(player\)\/device\/add/);
  assert.match(player, /\/\(player\)\/device\/\[id\]/);
});

test("add and detail wrappers never cross role boundaries", () => {
  for (const [role, path] of [["coach", "(coach)"], ["player", "(player)"]]) {
    for (const suffix of ["device/add.tsx", "device/[id].tsx"]) {
      const source = read(`src/app/${path}/${suffix}`);
      assert.match(source, new RegExp(`role="${role}"`));
      assert.doesNotMatch(
        source,
        new RegExp(`role="${role === "coach" ? "player" : "coach"}"`),
      );
    }
  }
});

test("detail wrappers pass the re-pair destination and normalize IDs", () => {
  for (const path of ["(coach)", "(player)"]) {
    const source = read(`src/app/${path}/device/[id].tsx`);
    assert.match(source, /useLocalSearchParams/);
    assert.match(source, /Array\.isArray\(id\)/);
    assert.match(source, /router\.dismissTo\(/);
    assert.match(source, /onPairOnThisPhone=/);
  }
});

test("pairing preview contains all three truthful steps", () => {
  const source = read("src/features/devices/AddDeviceScreen.tsx");
  assert.match(source, /Switch on your tracker/);
  assert.match(source, /Choose a nearby tracker/);
  assert.match(source, /Confirm device/);
  assert.match(source, /Step \{step\} of 3/);
  assert.match(source, /validateDeviceName/);
  assert.match(source, /LIVE_SCAN_WINDOW_MS/);
});

test("wizard removal uses the supported public React Navigation guard", () => {
  const source = read("src/features/devices/AddDeviceScreen.tsx");
  assert.match(
    source,
    /import \{[\s\S]*?usePreventRemove[\s\S]*?\} from "expo-router\/react-navigation"/,
  );
  assert.match(source, /usePreventRemove\(!allowRemoval/);
  assert.match(source, /<AlertDialog/);
  assert.match(source, /Discard pairing changes\?/);
  assert.match(source, /Keep pairing/);
  assert.match(source, /Discard and exit/);
  assert.match(source, /step === 3 \? 2 : 1/);
  assert.doesNotMatch(source, /expo-router\/build\//);
  assert.doesNotMatch(source, /navigation\.addListener\("beforeRemove"/);
});

test("pairing completion carries the new ID to a timed accessible Hub highlight", () => {
  const hub = read("src/features/devices/DeviceHubScreen.tsx");
  const row = read("src/features/devices/components/DeviceRow.tsx");
  for (const path of ["(coach)", "(player)"]) {
    const addRoute = read(`src/app/${path}/device/add.tsx`);
    const hubRoute = read(`src/app/${path}/device.tsx`);
    assert.match(addRoute, /onComplete=\{\(deviceId\) =>/);
    assert.match(addRoute, /params: \{ addedDeviceId: deviceId \}/);
    assert.match(hubRoute, /useLocalSearchParams/);
    assert.match(hubRoute, /highlightedDeviceId=\{addedDeviceId\}/);
  }
  assert.match(hub, /highlightedDeviceId\?: string/);
  assert.match(hub, /setTimeout/);
  assert.match(hub, /clearTimeout/);
  assert.match(hub, /isHighlighted=\{highlightedDeviceId === device\.id\}/);
  assert.match(row, /accessibilityState=\{\{ selected: isHighlighted \}\}/);
  assert.match(row, /bg-primary\/10/);
});

test("Add and Details routes collapse to one Hub with direct-entry fallback", () => {
  for (const path of ["(coach)", "(player)"]) {
    const addRoute = read(`src/app/${path}/device/add.tsx`);
    const detailsRoute = read(`src/app/${path}/device/[id].tsx`);
    assert.match(addRoute, /router\.dismissTo\(/);
    assert.match(addRoute, /params: \{ addedDeviceId: deviceId \}/);
    assert.doesNotMatch(addRoute, /router\.(?:replace|back|canGoBack)\(/);
    assert.match(detailsRoute, /router\.dismissTo\(/);
    assert.match(detailsRoute, /onBack=\{goToHub\}/);
  }
});

test("pairing name errors are announced and associated with the input", () => {
  const source = read("src/features/devices/AddDeviceScreen.tsx");
  assert.match(source, /AccessibilityInfo\.announceForAccessibility\(validation\)/);
  assert.match(source, /nativeID="device-name-label"/);
  assert.match(source, /nativeID="device-name-error"/);
  assert.match(source, /accessibilityLabelledBy=/);
  assert.match(
    source,
    /<FormControlError[\s\S]*?accessibilityRole="alert"/,
  );
});

test("pairing assignment announces its visible selection and name is required", () => {
  const source = read("src/features/devices/AddDeviceScreen.tsx");
  assert.match(source, /initialLabel="Unassigned"/);
  assert.match(
    source,
    /accessibilityLabel=\{`Assign player, current selection \$\{selectedPlayerName\}`\}/,
  );
  assert.match(source, />\s*Device name\s*<\/FormControlLabelText>/);
  assert.doesNotMatch(source, /Device name \(optional\)/);
});

test("Hub keeps one Add action and a role-aware header", () => {
  const source = read("src/features/devices/DeviceHubScreen.tsx");
  assert.match(source, /Add device/);
  assert.match(source, /testID="device-hub-priority-action"/);
  assert.match(source, /role === "coach" \? "Organisation devices" : "My trackers"/);
  assert.match(source, /connectedCount/);
  assert.equal((source.match(/testID="device-hub-priority-action"/g) ?? []).length, 1);
});

test("Device Details exposes confirmed rename, assignment, and unpair dialogs", () => {
  const source = read("src/features/devices/DeviceDetailsScreen.tsx");
  for (const id of [
    "rename-dialog-title",
    "assignment-dialog-title",
    "unlink-dialog-title",
  ]) {
    assert.match(source, new RegExp(`nativeID="${id}"`));
    assert.match(source, new RegExp(`accessibilityLabelledBy="${id}"`));
  }
  assert.match(source, /accessibilityLabel=\{`Rename \$\{device\.name\}`\}/);
  assert.match(source, /accessibilityLabel=\{`Assign player for \$\{device\.name\}`\}/);
  assert.match(source, /accessibilityLabel=\{`Unpair \$\{device\.name\}`\}/);
  assert.match(source, /initialFocusRef=\{cancelUnlinkRef\}/);
  assert.match(source, /Unpair \{device\.name\}\?/);
});

test("role stacks anchor direct Device Hub links inside the active role", () => {
  for (const role of ["coach", "player"]) {
    const layout = read(`src/app/(${role})/_layout.tsx`);
    assert.match(
      layout,
      /export const unstable_settings = \{\s*initialRouteName: "\(tabs\)",\s*\};/,
    );
  }
});