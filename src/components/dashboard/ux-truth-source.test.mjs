import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

test("deferred backend actions are not presented as enabled controls", () => {
  const files = [
    "src/app/(coach)/device.tsx",
    "src/app/(coach)/organisation.tsx",
    "src/app/(player)/device.tsx",
    "src/app/(player)/organisation.tsx",
  ];

  for (const file of files) {
    assert.doesNotMatch(read(file), /onPress=\{\(\) => void impactAsync/);
  }

  for (const file of [
    "src/app/(coach)/(tabs)/profile.tsx",
    "src/app/(player)/(tabs)/profile.tsx",
  ]) {
    assert.match(read(file), /isDisabled/);
    assert.match(read(file), /Authentication is not connected in this preview/);
  }
});

test("read-only weekly goals do not claim to save", () => {
  const squad = read("src/app/(coach)/(tabs)/squad.tsx");
  assert.match(squad, /View Goals/);
  assert.doesNotMatch(squad, /Save goals|<ButtonText>Save<\/ButtonText>/);
});

test("authentication placeholders are disabled and explained", () => {
  const auth = read("src/app/auth.tsx");
  assert.match(auth, /Authentication is not connected in this preview/);
  assert.doesNotMatch(auth, /const handle(SignIn|OAuth|ForgotPassword|SignUp)/);
});

test("local onboarding does not claim to create a backend account", () => {
  const step = read("src/components/get-started/AccountStep.tsx");
  assert.match(step, /No account is created or saved/);
  assert.doesNotMatch(step, /Create your account|<ButtonText>Create account/);
});
