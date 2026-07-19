import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const read = (path) => fs.readFileSync(path, "utf8");

test("both Analytics screens expose the shared session history section", () => {
  const coach = read("src/app/(coach)/(tabs)/analytics.tsx");
  const player = read("src/app/(player)/(tabs)/analytics.tsx");
  for (const source of [coach, player]) {
    assert.match(source, /SessionHistorySection/);
    assert.match(source, /MOCK_TRAINING_SESSIONS/);
  }
  assert.match(coach, /\(coach\)\/session\/\[id\]/);
  assert.match(player, /\(player\)\/session\/\[id\]/);
});

test("session history exposes expansion and row accessibility", () => {
  const source = read("src/components/dashboard/SessionHistorySection.tsx");
  assert.match(source, /accessibilityState=\{\{ expanded/);
  assert.match(source, /accessibilityRole="button"/);
  assert.match(source, /Recorded sessions/);
  assert.match(source, /getSessionDurationMinutes/);
});
