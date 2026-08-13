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

const assert48PointButtons = (source) => {
  const buttons = source.match(/<Button(?:\s|>)/g) ?? [];
  const sizedButtons = source.match(
    /<Button(?:\s|>)[^<]*className="[^"]*min-h-12/g,
  ) ?? [];
  assert.equal(sizedButtons.length, buttons.length);
};

const forbiddenDeviceImport =
  /from\s+["'][^"']*(?:react-native-ble-plx|services\/(?:ble|dfu)[^"']*|(?:ble|dfu)[^"']*service|supabase|async-storage)[^"']*["']/i;

test("device feature remains mock-only and keeps all action targets accessible", () => {
  for (const path of deviceSourcePaths) {
    const source = read(`src/features/devices/${path}`);
    assert.doesNotMatch(
      source,
      forbiddenDeviceImport,
    );
  }
  for (const specifier of [
    "react-native-ble-plx",
    "@/services/ble",
    "../../services/ble",
    "@/services/dfuService",
    "../services/dfu-service",
    "@supabase/supabase-js",
    "@react-native-async-storage/async-storage",
  ]) assert.match(`import value from "${specifier}"`, forbiddenDeviceImport);
  for (const path of [
    "src/features/devices/DeviceHubScreen.tsx",
    "src/features/devices/AddDeviceScreen.tsx",
    "src/features/devices/DeviceDetailsScreen.tsx",
  ]) assert48PointButtons(read(path));
});

test("status, progress, and device native props stay accessible and supported", () => {
  const status = read("src/features/devices/components/DeviceStatusBadge.tsx");
  const details = read("src/features/devices/DeviceDetailsScreen.tsx");
  const row = read("src/features/devices/components/DeviceRow.tsx");
  const capacity = read("src/features/devices/components/SessionCapacity.tsx");

  assert.match(status, /accessibilityRole="text"/);
  assert.match(status, /accessibilityLiveRegion="polite"/);
  assert.match(status, /accessibilityLabel=/);
  assert.match(
    details,
    /accessibilityLiveRegion="polite"[\s\S]*?accessibilityRole="text"/,
  );
  assert.doesNotMatch(status + details, /accessibilityRole="status"/);
  assert.match(capacity, /accessibilityLabel="Session storage"/);
  assert.match(capacity, /accessibilityValue=/);

  assert.doesNotMatch(row, /importantForAccessibility=/);
  assert.doesNotMatch(row, /<Icon[\s\S]*?accessible=\{false\}/);
  assert.doesNotMatch(details, /accessibilityDescribedBy=/);
  assert.match(details, /accessibilityHint=\{renameError\}/);

  const state = read("src/features/devices/device-state.ts");
  assert.match(
    state,
    /^\/\/ @ts-expect-error -- Node's native TypeScript test runner requires the explicit extension\.\nimport \{ ACTIVE_ORGANISATION_ID, ACTIVE_PLAYER_ID, MOCK_DEVICE_PLAYERS, MOCK_DISCOVERED_DEVICES, MOCK_REGISTERED_DEVICES, PERSONAL_ACCOUNT_ID \} from "\.\/mock-devices\.ts";$/m,
  );
  assert.doesNotMatch(state, /from "\.\/types\.ts"/);
  assert.doesNotMatch(
    read("src/features/devices/mock-devices.ts"),
    /from "\.\/types\.ts"/,
  );
});

test("Demo disclosures and role wrappers stay explicit", () => {
  const hub = read("src/features/devices/DeviceHubScreen.tsx");
  const add = read("src/features/devices/AddDeviceScreen.tsx");
  const details = read("src/features/devices/DeviceDetailsScreen.tsx");
  const coach = read("src/app/(coach)/device.tsx");
  const player = read("src/app/(player)/device.tsx");

  for (const source of [hub, add, details]) assert.match(source, /DemoModeBanner/);
  assert.match(coach, /<DeviceHubScreen[\s\S]*?role="coach"/);
  assert.doesNotMatch(coach, /role="player"/);
  assert.match(player, /<DeviceHubScreen[\s\S]*?role="player"/);
  assert.doesNotMatch(player, /role="coach"/);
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
    assert.doesNotMatch(source, /from "@\/src\/features\/devices"/);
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
    assert.doesNotMatch(source, /from "@\/src\/components\/dashboard"/);
  }
});

test("fixtures visibly cover health, storage, update, warranty, and assignment states", () => {
  const fixtures = read("src/features/devices/mock-devices.ts");

  for (const value of ["connected", "disconnected", "78", "20", "10"]) {
    assert.match(fixtures, new RegExp(`(?:connectionStatus: |batteryPercent: )"?${value}"?`));
  }
  for (const value of ["8", "17", "20"]) {
    assert.match(fixtures, new RegExp(`sessionSlotsUsed: ${value}`));
  }
  for (const date of ["2027-04-30", "2026-08-01", "2026-01-20"]) {
    assert.match(fixtures, new RegExp(`warrantyExpiresAt: "${date}`));
  }
  assert.match(fixtures, /availableFirmwareVersion: "v1\.5\.0"/);
  assert.match(fixtures, /name: "Unassigned Tracker"/);
});

test("Hub keeps non-mutating partial and failure bulk previews behind a disclosure", () => {
  const source = read("src/features/devices/DeviceHubScreen.tsx");

  assert.match(source, /type PreviewBulkOutcome = "none" \| "partial" \| "failed"/);
  assert.match(source, /useState<PreviewBulkOutcome>\("none"\)/);
  assert.match(source, /Preview bulk states/);
  assert.match(source, /2 devices synced\. 1 failed — try again\./);
  assert.match(source, /Demo operation failed\. No hardware was contacted\./);
  assert.match(source, /Retry Demo/);
  assert.match(source, /Dismiss/);
  assert.match(source, /accessibilityLiveRegion="polite"/);
  assert.match(source, /setPreviewBulkRevision\(\(revision\) => revision \+ 1\)/);
  assert.match(source, /<Alert[\s\S]*?key=\{previewBulkRevision\}/);
  assert.match(source, /onPress=\{retryPreviewBulk\}/);
  assert.doesNotMatch(source.split("Preview bulk states")[1], /syncAll\(|pushUpdates\(/);
});

test("Hub bulk preview title keeps semantic foreground contrast in dark mode", () => {
  const source = read("src/features/devices/DeviceHubScreen.tsx");

  assert.match(
    source,
    /<Text bold className="flex-1 text-foreground">\s*Preview bulk states/,
  );
});

test("Demo banner keeps the full Bluetooth disclosure readable with local Alert props", () => {
  const source = read("src/features/devices/components/DemoModeBanner.tsx");
  assert.match(
    source,
    /Demo mode — Bluetooth actions are simulated in this preview\./,
  );
  assert.match(source, /<AlertIcon as=\{Info\} className="text-foreground"/);
  assert.match(source, /<AlertText className="text-foreground">/);
  assert.doesNotMatch(source, /\baction=/);
  assert.doesNotMatch(source, /variant="outline"/);
});

test("status badges map every connection state with supported semantic styling", () => {
  const source = read("src/features/devices/components/DeviceStatusBadge.tsx");
  assert.match(source, /connected:\s*"Connected"/);
  assert.match(source, /disconnected:\s*"Disconnected"/);
  assert.match(source, /connecting:\s*"Connecting"/);
  assert.match(source, /<Badge className="gap-1 bg-primary">/);
  assert.match(source, /text-primary-foreground/);
  assert.match(source, /variant="outline"/);
  assert.match(source, /<Spinner/);
  assert.match(source, /Update available/);
  assert.doesNotMatch(source, /\baction=/);
});

test("status badge icons keep readable spacing from their labels", () => {
  const source = read("src/features/devices/components/DeviceStatusBadge.tsx");

  assert.equal((source.match(/<Badge(?:\s|>)[^>]*className="[^"]*gap-1/g) ?? []).length, 4);
});

test("device row exposes exactly one labelled press target with assignment and update detail", () => {
  const source = read("src/features/devices/components/DeviceRow.tsx");
  assert.match(source, /accessibilityRole="button"/);
  assert.match(source, /accessibilityLabel=/);
  assert.match(source, /min-h-12/);
  assert.match(source, /DeviceStatusBadge/);
  assert.equal((source.match(/<Pressable\b/g) ?? []).length, 1);
  assert.equal((source.match(/<\/Pressable>/g) ?? []).length, 1);
  assert.match(source, /assigned to \$\{assignedPlayerName\}/);
  assert.match(source, /update available/);
  assert.match(source, /clampBatteryPercent/);
  assert.match(source, /\{batteryPercent\}%/);
});

test("Hub makes Coach assignment explicit while Player rows omit assignment", () => {
  const hub = read("src/features/devices/DeviceHubScreen.tsx");
  const row = read("src/features/devices/components/DeviceRow.tsx");
  assert.match(
    hub,
    /role === "coach"[\s\S]*?getAssignmentLabel\(device, players\)[\s\S]*?: undefined/,
  );
  assert.match(
    row,
    /\{assignedPlayerName \? \([\s\S]*?\{assignedPlayerName\}[\s\S]*?\) : null\}/,
  );
  assert.doesNotMatch(row, /assignedPlayerName \|\| "Unassigned"/);
});

test("capacity guards zero totals and explains near-full or full storage", () => {
  const source = read("src/features/devices/components/SessionCapacity.tsx");
  assert.match(source, /session slots available/);
  assert.match(source, /accessibilityValue=/);
  assert.match(source, /<Progress/);
  assert.match(source, /total === 0 \? 0 : Math\.min\(100, \(remaining \/ total\) \* 100\)/);
  assert.match(source, /Storage nearly full/);
  assert.match(source, /Storage full/);
});

test("Hub has add, sync-all, and push-update actions with Demo disclosure", () => {
  const source = read("src/features/devices/DeviceHubScreen.tsx");
  assert.match(source, /Add device/);
  assert.match(source, /Sync all/);
  assert.match(source, /Push updates/);
  assert.match(source, /DemoModeBanner/);
  assert.match(source, /activeOperation/);
});

test("Hub presents one state-driven priority action above role-scoped inventory", () => {
  const source = read("src/features/devices/DeviceHubScreen.tsx");

  assert.match(source, /selectDeviceHubPriority\(state, role\)/);
  assert.match(source, /testID="device-hub-priority-action"/);
  assert.match(source, /priority\.kind === "update"/);
  assert.match(source, /priority\.kind === "sync"/);
  assert.match(source, /priority\.kind === "add"/);
  assert.match(source, /priority\.kind === "review"/);
  assert.match(source, /role === "coach" \? "Organisation readiness" : "My readiness"/);
  assert.match(source, /connectedCount/);
  assert.match(source, /pendingUploadCount/);
  assert.equal(
    (source.match(/testID="device-hub-priority-action"/g) ?? []).length,
    1,
  );
});

test("empty and loading Hub states remain singular and truthful", () => {
  const source = read("src/features/devices/DeviceHubScreen.tsx");

  assert.match(source, /isLoading\?: boolean/);
  assert.match(source, /isLoading = false/);
  assert.match(source, /if \(isLoading\)/);
  assert.match(source, /Loading Demo device inventory/);
  assert.match(source, /<Spinner/);
  assert.equal((source.match(/Add your first device/g) ?? []).length, 0);
  assert.match(source, /onPress=\{onOpenFirmware\}[\s\S]*?variant="outline"/);
});

test("device rows keep identity and operational status in a stable labelled hierarchy", () => {
  const source = read("src/features/devices/components/DeviceRow.tsx");

  for (const label of [
    "Battery",
    "Pending uploads",
    "Session capacity",
    "Firmware",
    "Last contact",
  ]) {
    assert.match(source, new RegExp(label));
  }
  assert.match(source, /\{device\.model\} · \{device\.serialNumber\}/);
  assert.match(source, /SessionCapacity/);
  assert.match(source, /device\.pendingSessionUploads/);
  assert.match(source, /availableFirmwareVersion/);
  assert.match(source, /session slots available/);
  assert.match(source, /Last contact \$\{lastContact\}/);
  assert.match(source, /\$\{device\.model\}/);
  assert.match(source, /\$\{device\.pendingSessionUploads\} pending uploads/);
  assert.match(source, /min-h-12/);
});

test("Demo banner draws a truthful boundary around live hardware connection", () => {
  const source = read("src/features/devices/components/DemoModeBanner.tsx");

  assert.match(source, /Device inventory and actions below are simulated/);
  assert.match(source, /Hardware connection opens the live firmware flow/);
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
    assert.match(source, /router\.dismissTo\(/);
  }
});

test("pairing uses one discriminated result and never announces a rejected duplicate", () => {
  const provider = read("src/features/devices/DeviceDemoProvider.tsx");
  const add = read("src/features/devices/AddDeviceScreen.tsx");

  assert.match(provider, /addDevice: \(input:[\s\S]*?\) => AddDeviceResult/);
  assert.match(provider, /getDeviceAddResult/);
  assert.match(add, /const result = addDevice\(/);
  assert.match(add, /if \(!result\.ok\)/);
  assert.match(add, /Already registered/);
  assert.ok(add.indexOf("if (!result.ok)") < add.indexOf("toast.show"));
  assert.ok(add.indexOf("if (!result.ok)") < add.indexOf("announceForAccessibility(\n      COMPLETION_MESSAGE"));
});

test("native and custom wizard back share step-first removal and supported discard confirmation", () => {
  const source = read("src/features/devices/AddDeviceScreen.tsx");

  assert.match(source, /usePreventRemove\(!allowRemoval/);
  assert.match(source, /step === 3 \? 2 : 1/);
  assert.match(source, /pendingNavigationAction/);
  assert.match(source, /<AlertDialog/);
  assert.match(source, /Discard pairing changes\?/);
  assert.match(source, /Keep pairing/);
  assert.match(source, /Discard and exit/);
  assert.match(source, /onPress=\{handleBack\}/);
  assert.match(source, /onPress=\{requestExit\}/);
});

test("Keep pairing and successful completion cannot reuse a stale native removal action", () => {
  const source = read("src/features/devices/AddDeviceScreen.tsx");

  assert.match(source, /type ExitIntent = "idle" \| "cancel" \| "navigation" \| "complete"/);
  assert.match(
    source,
    /const keepPairing = \(\) => \{[\s\S]*?setPendingNavigationAction\(undefined\);[\s\S]*?setExitIntent\("idle"\);[\s\S]*?\};/,
  );
  assert.match(
    source,
    /if \(!result\.ok\)[\s\S]*?setPendingNavigationAction\(undefined\);[\s\S]*?setExitIntent\("complete"\);[\s\S]*?setCompletedDeviceId\(result\.deviceId\);/,
  );
  assert.match(source, /<Button[\s\S]*?onPress=\{keepPairing\}[\s\S]*?>[\s\S]*?Keep pairing/);
});

test("wizard removal uses the supported public React Navigation guard", () => {
  const source = read("src/features/devices/AddDeviceScreen.tsx");

  assert.match(
    source,
    /import \{[\s\S]*?usePreventRemove[\s\S]*?\} from "expo-router\/react-navigation"/,
  );
  assert.match(source, /usePreventRemove\(!allowRemoval/);
  assert.doesNotMatch(source, /expo-router\/build\//);
  assert.doesNotMatch(source, /navigation\.addListener\("beforeRemove"/);
  assert.doesNotMatch(source, /event\.preventDefault\(\)/);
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
    assert.doesNotMatch(detailsRoute, /router\.(?:replace|back|canGoBack)\(/);
  }
});

test("empty Hub relies on the single priority Add action", () => {
  const source = read("src/features/devices/DeviceHubScreen.tsx");
  assert.match(source, /title="No devices yet"/);
  assert.doesNotMatch(source, /Add your first device/);
  assert.equal((source.match(/testID="device-hub-priority-action"/g) ?? []).length, 1);
});

test("pairing name errors are announced and associated with the input", () => {
  const source = read("src/features/devices/AddDeviceScreen.tsx");
  assert.match(source, /AccessibilityInfo\.announceForAccessibility\(error\)/);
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

test("long tracker and player names wrap without truncation contracts", () => {
  const row = read("src/features/devices/components/DeviceRow.tsx");
  assert.doesNotMatch(
    row,
    /isTruncated|numberOfLines|ellipsizeMode|line-clamp|\btruncate\b/,
  );
  assert.match(
    row,
    /<VStack space="sm">[\s\S]*?\{device\.name\}[\s\S]*?<DeviceStatusBadge/,
  );
  assert.doesNotMatch(
    row,
    /<HStack space="sm" className="flex-1 flex-wrap items-start justify-between">/,
  );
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

test("device rows show last contact, active operation, attention, and connection text", () => {
  const row = read("src/features/devices/components/DeviceRow.tsx");
  const hub = read("src/features/devices/DeviceHubScreen.tsx");
  const state = read("src/features/devices/device-state.ts");

  assert.match(row, /Last contact/);
  assert.match(row, /getDeviceOperationLabel/);
  assert.match(state, /Syncing/);
  assert.match(state, /Updating/);
  assert.match(row, /Attention needed/);
  assert.match(row, /getDeviceAttentionReason/);
  assert.match(row, /DeviceStatusBadge/);
  assert.match(row, /accessibilityLabel=/);
  assert.match(hub, /activeOperation=\{activeOperation\}/);
});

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

test("Device Details rows wrap labels and values on narrow layouts", () => {
  const source = read("src/features/devices/DeviceDetailsScreen.tsx");

  assert.match(source, /type DeviceInfoRowProps/);
  assert.match(
    source,
    /<HStack\s+space="md"\s+className="min-h-12 flex-wrap items-center justify-between px-4 py-3"/,
  );
  assert.match(source, /className="min-w-24 flex-1 text-muted-foreground"/);
  assert.match(
    source,
    /<HStack space="xs" className="flex-wrap items-baseline justify-end">/,
  );
  assert.doesNotMatch(source, /<InfoRow/);
});

test("Details keeps ownership role copy and assignment result states truthful", () => {
  const source = read("src/features/devices/DeviceDetailsScreen.tsx");

  assert.match(source, /role === "player"[\s\S]*?"Personal account"/);
  assert.match(source, /getAssignmentLabel/);
  assert.match(source, /Player unavailable/);
  assert.match(source, /Demo assignment saved\. No hardware was contacted\./);
  assert.match(source, /accessibilityLiveRegion="polite"/);
  assert.match(source, /AccessibilityInfo\.announceForAccessibility\(ASSIGNMENT_MESSAGE\)/);
});

test("Details exposes a collapsed recoverable Demo connection failure preview", () => {
  const source = read("src/features/devices/DeviceDetailsScreen.tsx");

  assert.match(source, /useState\(false\)/);
  assert.match(source, /Preview connection failure/);
  assert.match(source, /accessibilityState=\{\{ expanded: connectionFailurePreviewOpen \}\}/);
  assert.match(source, /Demo connection failed\. No hardware was contacted\./);
  assert.match(source, /accessibilityLiveRegion="polite"/);
  assert.match(source, /Retry Demo/);
  assert.match(
    source,
    /const retryDemoConnection = \(\) => \{[\s\S]*?connectDevice\(device\.id\)/,
  );
  assert.match(source, /onPress=\{retryDemoConnection\}/);
});

test("detail wrappers normalize IDs and provide fallback navigation", () => {
  for (const path of ["(coach)", "(player)"]) {
    const source = read(`src/app/${path}/device/[id].tsx`);
    assert.match(source, /useLocalSearchParams/);
    assert.match(source, /Array\.isArray\(id\)/);
    assert.match(source, /router\.dismissTo\(/);
  }
});

test("Details disconnects through shared provider state without a local timer", () => {
  const provider = read("src/features/devices/DeviceDemoProvider.tsx");
  const details = read("src/features/devices/DeviceDetailsScreen.tsx");
  const hub = read("src/features/devices/DeviceHubScreen.tsx");

  assert.match(provider, /disconnectDevice: \(deviceId: string\) => Promise<void>/);
  assert.match(
    provider,
    /disconnectDevice:[\s\S]*?runOperation\([\s\S]*?"disconnect"[\s\S]*?status: "disconnected"/,
  );
  assert.match(details, /disconnectDevice/);
  assert.match(
    details,
    /device\.connectionStatus === "connected"[\s\S]*?disconnectDevice\(device\.id\)[\s\S]*?connectDevice\(device\.id\)/,
  );
  assert.match(hub, /device=\{device\}/);
  assert.doesNotMatch(details, /connectionOverride|localConnection|setTimeout/);
});

test("provider cancels its Demo timer and suppresses completion after unmount", () => {
  const source = read("src/features/devices/DeviceDemoProvider.tsx");

  assert.match(source, /mountedRef/);
  assert.match(
    source,
    /useRef<ReturnType<typeof setTimeout> \| undefined>\(\s*undefined,\s*\)/,
  );
  assert.match(
    source,
    /useRef<\(\(\) => void\) \| undefined>\(undefined\)/,
  );
  assert.match(source, /clearTimeout\(pendingTimerRef\.current\)/);
  assert.match(source, /if \(!mountedRef\.current\)/);
});

test("Player provider exposes no roster and assignment remains Coach-only", () => {
  const source = read("src/features/devices/DeviceDemoProvider.tsx");

  assert.match(source, /players: selectRolePlayers\(state, role\)/);
  assert.match(source, /assignDevice:[\s\S]*?if \(role !== "coach"\) return;/);
  assert.match(source, /role,\s*\}\);/);
});

test("management actions cannot race a running hardware operation", () => {
  const provider = read("src/features/devices/DeviceDemoProvider.tsx");
  const details = read("src/features/devices/DeviceDetailsScreen.tsx");

  assert.match(
    provider,
    /unlinkDevice:[\s\S]*?!operationLocked\.current[\s\S]*?deviceUnlinked/,
  );
  assert.match(details, /const confirmUnlink = \(\) => \{\s*if \(busy\) return;/);
  assert.ok((details.match(/isDisabled=\{busy\}/g) ?? []).length >= 5);
  assert.equal((details.match(/unlinkDevice\(device\.id\)/g) ?? []).length, 1);
  assert.match(
    details,
    /<AlertDialog[\s\S]*?<Button[\s\S]*?onPress=\{confirmUnlink\}/,
  );
  assert.doesNotMatch(details, /onPress=\{\(\) => unlinkDevice/);
});

test("management dialogs have device-specific names and supported initial focus", () => {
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
  assert.match(
    source,
    /accessibilityLabel=\{`Assign player for \$\{device\.name\}`\}/,
  );
  assert.match(source, /accessibilityLabel=\{`Unlink \$\{device\.name\}`\}/);
  assert.match(source, /initialFocusRef=\{cancelUnlinkRef\}/);
  assert.doesNotMatch(source, /leastDestructiveRef/);
});

test("device operations keep pairing, detail, firmware, and exit states explicit", () => {
  const pairing = read("src/features/devices/AddDeviceScreen.tsx");
  const details = read("src/features/devices/DeviceDetailsScreen.tsx");
  const firmware = read(
    "src/features/devices/components/FirmwareUpdateSheet.tsx",
  );

  for (const label of [
    "Switch on your tracker",
    "Choose a nearby tracker",
    "Confirm device",
    "Available",
    "Already registered",
    "Rescan demo",
  ]) assert.match(pairing, new RegExp(label));
  assert.match(pairing, /validateDeviceName/);
  assert.match(pairing, /usePreventRemove\(!allowRemoval/);
  assert.match(pairing, /Discard pairing changes\?/);

  for (const fact of [
    "Battery",
    "Connection",
    "Last sync",
    "Firmware",
    "Sessions recorded",
    "Pending sync",
    "Session storage",
    "Registration",
    "Warranty",
    "Recent activity",
  ]) assert.match(details, new RegExp(fact));
  assert.match(details, /Unlink \{device\.name\}\?/);
  assert.match(details, /onPress=\{confirmUnlink\}/);

  for (const step of [
    '"checking"',
    '"low-battery"',
    '"up-to-date"',
    '"ready"',
    '"updating"',
    '"success"',
    '"failure"',
  ]) assert.match(firmware, new RegExp(step));
  assert.match(firmware, /batteryPercent < MIN_BATTERY_PERCENT/);
  assert.match(firmware, /accessibilityValue=\{\{[\s\S]*?min: 0,[\s\S]*?max: 100,[\s\S]*?now: progress/);
  assert.match(firmware, /catch[\s\S]*?setStep\("failure"\)/);
  assert.match(firmware, /Retry update/);
  assert.match(firmware, /dismissable = step !== "updating"/);
});

test("firmware update rejects immediate duplicate starts and stale completions", () => {
  const source = read(
    "src/features/devices/components/FirmwareUpdateSheet.tsx",
  );

  assert.match(source, /const updatingRef = useRef\(false\)/);
  assert.match(source, /const updateRunRef = useRef\(0\)/);
  assert.match(
    source,
    /const startUpdate = useCallback\(async \(\) => \{\s*if \(updatingRef\.current\) return;\s*updatingRef\.current = true;/,
  );
  assert.ok(
    source.indexOf("if (updatingRef.current) return") <
      source.indexOf("await onUpdate()"),
  );
  assert.match(
    source,
    /finally \{[\s\S]*?runId === updateRunRef\.current[\s\S]*?updatingRef\.current = false/,
  );
  assert.match(source, /updateRunRef\.current \+= 1/);
  assert.match(source, /accessibilityRole="progressbar"/);
});

test("firmware success is not replaced when update availability props change", () => {
  const source = read(
    "src/features/devices/components/FirmwareUpdateSheet.tsx",
  );

  assert.match(
    source,
    /const latestCheckRef = useRef\(\{ batteryPercent, hasUpdate \}\)/,
  );
  assert.match(
    source,
    /latestCheckRef\.current = \{ batteryPercent, hasUpdate \};[\s\S]*?\[batteryPercent, hasUpdate\]/,
  );
  assert.match(source, /latestCheckRef\.current\.batteryPercent/);
  assert.match(source, /latestCheckRef\.current\.hasUpdate/);
  assert.match(
    source,
    /timerRef\.current = setTimeout\([\s\S]*?\}, CHECK_DELAY_MS\);[\s\S]*?\}, \[isOpen\]\);/,
  );
  assert.doesNotMatch(source, /\[isOpen, batteryPercent, hasUpdate\]/);
  assert.match(source, /setStep\("success"\)/);
});
