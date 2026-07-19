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
