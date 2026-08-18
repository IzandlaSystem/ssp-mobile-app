import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const source = fs.readFileSync(
  new URL("./FirmwareTrackerScreen.tsx", import.meta.url),
  "utf8",
);

const read = (path) => fs.readFileSync(path, "utf8");

test("live tracking leads with truthful state, elapsed time, connection quality, and one primary action", () => {
  for (const label of [
    "Offline",
    "Connecting",
    "Recording live",
    "Stopping",
    "Uploading",
    "Requesting phone location",
    "Needs attention",
    "Ready",
  ]) assert.match(source, new RegExp(label));

  assert.match(source, /formatElapsed/);
  assert.match(source, /Connection quality/);
  assert.match(source, /Start mapped recording/);
  assert.match(source, /Stop recording/);
  assert.ok(source.indexOf("Session control") < source.indexOf("Live data"));
  const stateBlock = source.slice(
    source.indexOf("const stateLabel"),
    source.indexOf("return (", source.indexOf("const stateLabel")),
  );
  assert.ok(stateBlock.indexOf('tracker.busy === "Stopping recording"') < stateBlock.indexOf("tracker.error || apiError"));
  assert.ok(stateBlock.indexOf("tracker.status?.isRecording") < stateBlock.indexOf("tracker.error || apiError"));
  assert.doesNotMatch(source, /Upload pending/);
});

test("recording is not colour-only and exact brand red is confined to a non-text live mark", () => {
  assert.match(source, /<Icon as=\{Square\}/);
  assert.match(source, /"Recording live"/);
  assert.match(source, /backgroundColor: "#FF0000"/);
  assert.doesNotMatch(source, /text-\[#FF0000\]|color: "#FF0000"/);
});

test("secondary operations remain explicit, disabled while unavailable, and motion-free", () => {
  assert.match(source, /Assist GPS using phone/);
  assert.match(source, /isDisabled=\{blocked \|\| tracker\.status\?\.isRecording\}/);
  assert.match(source, /Try again/);
  assert.match(source, /accessibilityLiveRegion="polite"/);
  assert.doesNotMatch(source, /Motion\.|Animated\.|withRepeat|withTiming/);
});

test("elapsed context resets when connection or recording disappears", () => {
  assert.match(
    source,
    /if \(tracker\.connectedDevice && tracker\.status\?\.isRecording\) return;[\s\S]*?setTimeout\(\(\) => setRecordingStartedAt\(null\), 0\)/,
  );
  assert.match(source, /if \(startedAt === null\) return "In progress"/);
});

test("device and API-session Pressables expose and enforce blocked state", () => {
  assert.equal((source.match(/disabled=\{blocked\}/g) ?? []).length, 2);
  assert.match(source, /accessibilityState=\{\{ disabled: blocked \}\}/);
  assert.match(source, /accessibilityState=\{\{\s*selected:[\s\S]*?disabled: blocked/);
  assert.match(source, /if \(!blocked\) void tracker\.connect\(device\.id\)/);
  assert.match(source, /if \(!blocked\) setSelectedApiSessionId\(session\.id\)/);
});

test("connect resolves only after a valid Device Status read", () => {
  const service = read("src/features/tracker/tracker-service.ts");
  const types = read("src/features/tracker/tracker-service.types.ts");
  const provider = read("src/features/tracker/TrackerProvider.tsx");
  assert.match(types, /connect\(deviceId: string\): Promise<TrackerStatus>/);
  assert.match(
    service,
    /if \(!characteristic\.value\)[\s\S]*?throw new Error\("Tracker returned no Device Status\."\)/,
  );
  assert.match(service, /return this\.receiveStatus\(characteristic\.value\)/);
  assert.match(provider, /connect: \(deviceId: string\) => Promise<TrackerStatus>/);
});
