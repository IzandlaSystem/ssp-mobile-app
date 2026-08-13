import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(path, "utf8");

test("entry and authentication use the approved SSP mark instead of a generic hero", () => {
  const entry = read("src/app/index.tsx");
  const auth = read("src/app/auth.tsx");

  assert.match(entry, /<Image/);
  assert.match(entry, /sspMark/);
  assert.match(auth, /assets\/brand\/ssp-mark\.png/);
  assert.doesNotMatch(auth, /ShieldCheck/);
});

test("authentication stays truthful and guards concurrent sign-in attempts", () => {
  const auth = read("src/app/auth.tsx");

  assert.match(auth, /Don&apos;t have an account\?|Get started/);
  assert.doesNotMatch(auth, /Accounts are provisioned/);
  assert.match(auth, /if \(submittingRef\.current\) return;/);
  assert.match(auth, /submittingRef\.current = true;/);
  assert.match(auth, /submittingRef\.current = false;/);
  assert.match(auth, /onSubmitEditing=\{signIn\}/);
  assert.match(auth, /onPress=\{signIn\}/);
});

test("the onboarding header exposes its SSP identity only once", () => {
  const onboarding = read("src/app/onboarding.tsx");

  assert.match(
    onboarding,
    /<Image[\s\S]*?source=\{sspMark\}[\s\S]*?accessible=\{false\}[\s\S]*?\/>[\s\S]*?<Heading[\s\S]*?>[\s\S]*?SSP/,
  );
});

test("onboarding keeps its primary and secondary actions wired", () => {
  const source = read("src/app/onboarding.tsx");

  assert.match(source, /onPress=\{isLast \? goToGetStarted/);
  assert.match(source, /onPress=\{goToLogin\}/);
  assert.match(source, /onPress=\{skipToMain\}/);
  assert.match(source, /setOnboardingComplete\(\)/);
});

test("the dashboard bypass remains development-only", () => {
  const source = read("src/app/onboarding.tsx");
  assert.match(source, /\{isLast && __DEV__ && \(/);
  assert.match(source, /Skip to main app/);
});

test("the onboarding carousel replaces the legacy oversized icon hero", () => {
  const page = read("src/components/onboarding/OnboardingPage.tsx");

  assert.doesNotMatch(page, /rounded-3xl bg-primary\/10 p-8/);
  assert.match(page, /bg-primary/);
  assert.match(page, /text-primary-foreground/);
});

test("form labels, errors, and password controls stay accessible", () => {
  const auth = read("src/app/auth.tsx");
  const account = read("src/components/get-started/AccountStep.tsx");
  const personal = read("src/components/get-started/PersonalDetailsStep.tsx");

  for (const source of [account, personal]) {
    assert.match(source, /FormControlLabelText/);
    assert.match(source, /FormControlErrorText/);
  }
  assert.match(auth, /accessibilityRole="alert"/);
  assert.match(auth, /Show password/);
  assert.match(account, /Show password/);
});

test("motion remains bounded and honours Reduce Motion", () => {
  const onboarding = read("src/app/onboarding.tsx");
  const motion = read("src/components/get-started/motion.tsx");

  assert.match(onboarding, /AccessibilityInfo\.isReduceMotionEnabled/);
  assert.match(onboarding, /animated: !reduceMotion/);
  assert.match(motion, /ReduceMotionContext/);
  assert.match(motion, /\? \{ duration: 0 \}/);
  assert.doesNotMatch(motion, /type: "spring"/);
  assert.match(motion, /duration: 0\.2/);
});

test("choice cards and progress controls expose complete native targets", () => {
  const motion = read("src/components/get-started/motion.tsx");
  const dots = read("src/components/onboarding/ProgressDots.tsx");

  assert.match(motion, /min-h-12/);
  assert.match(dots, /min-h-12 min-w-12/);
  assert.match(dots, /accessibilityState=\{\{ selected: isActive \}\}/);
});
