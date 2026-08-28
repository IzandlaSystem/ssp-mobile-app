import assert from "node:assert/strict";
import test from "node:test";

import { logoutLocalSession } from "./logout.ts";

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