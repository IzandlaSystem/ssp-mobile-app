import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) =>
  readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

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
  assert.match(source, /<Badge className="bg-primary">/);
  assert.match(source, /text-primary-foreground/);
  assert.match(source, /variant="outline"/);
  assert.match(source, /<Spinner/);
  assert.match(source, /Update available/);
  assert.doesNotMatch(source, /\baction=/);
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
});

test("capacity guards zero totals and explains near-full or full storage", () => {
  const source = read("src/features/devices/components/SessionCapacity.tsx");
  assert.match(source, /session slots available/);
  assert.match(source, /accessibilityValue=/);
  assert.match(source, /<Progress/);
  assert.match(source, /total === 0 \? 0 : \(remaining \/ total\) \* 100/);
  assert.match(source, /Storage nearly full/);
  assert.match(source, /Storage full/);
});
