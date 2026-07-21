import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

test("local dashboard override routes directly to Coach Home", () => {
  const source = fs.readFileSync("src/app/index.tsx", "utf8");
  assert.match(source, /EXPO_PUBLIC_FORCE_DASHBOARD/);
  assert.match(source, /if \(FORCE_DASHBOARD\)/);
  assert.match(source, /router\.replace\("\/\(coach\)\/\(tabs\)\/home"\)/);
});
