import assert from "node:assert/strict";
import test from "node:test";

import { logoutLocalSession } from "./logout.ts";

test("logout attempts every cleanup and always navigates last", async () => {
  const calls = [];
  await logoutLocalSession({
    signOut: async () => { calls.push("auth"); throw new Error("offline"); },
    clearDevices: async () => { calls.push("devices"); },
    clearUserRole: async () => { calls.push("role"); },
    clearOnboardingComplete: async () => { calls.push("onboarding"); },
    navigateToAuth: () => calls.push("navigate"),
  });
  assert.equal(calls.at(-1), "navigate");
  assert.deepEqual(new Set(calls.slice(0, -1)), new Set(["auth", "devices", "role", "onboarding"]));
});
