import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) =>
  readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

test("coach mail action handles unsupported and rejected mail links visibly", () => {
  const source = read("src/components/get-started/CoachContactStep.tsx");
  assert.match(source, /await Linking\.canOpenURL\(mailUrl\)/);
  assert.match(source, /await Linking\.openURL\(mailUrl\)/);
  assert.match(source, /catch \{/);
  assert.match(source, /setMailError\(true\)/);
  assert.match(source, /<Alert[\s\S]*\{COACH_EMAIL\}[\s\S]*<\/Alert>/);
  assert.match(source, /<Button[\s\S]*min-h-12[\s\S]*onPress=\{handleEmail\}/);
});

test("remember-me has one labeled switch control and no wrapping pressable", () => {
  const source = read("src/app/auth.tsx");
  assert.doesNotMatch(source, /\bPressable\b/);
  assert.match(
    source,
    /<Switch[\s\S]*value=\{rememberMe\}[\s\S]*onValueChange=\{setRememberMe\}[\s\S]*accessibilityLabel="Remember me"[\s\S]*\/>/,
  );
});

test("authentication calls Supabase and profiles share sign-out", () => {
  const auth = read("src/app/auth.tsx");
  assert.match(auth, /supabase\.auth\.signInWithPassword/);
  assert.match(auth, /await api\.getMe\(\)/);
  assert.match(auth, /onPress=\{signIn\}/);
  assert.match(auth, /errorMessage/);
  assert.match(auth, /onPress=\{goBack\}[\s\S]*min-h-12/);

  for (const file of [
    "src/app/(coach)/(tabs)/profile.tsx",
    "src/app/(player)/(tabs)/profile.tsx",
  ]) {
    const profile = read(file);
    assert.match(profile, /<LogoutSettingsRow \/>/);
  }
});

test("device actions disclose Demo mode and exact simulated completion", () => {
  const hub = read("src/features/devices/DeviceHubScreen.tsx");
  const provider = read("src/features/devices/DeviceDemoProvider.tsx");
  assert.match(hub, /DemoModeBanner/);
  assert.match(provider, /Demo complete — no hardware was contacted\./);
});

test("organisation backend actions are exact informational rows", () => {
  for (const file of [
    "src/app/(coach)/organisation.tsx",
    "src/app/(player)/organisation.tsx",
  ]) {
    const source = read(file);
    for (const label of ["Manage billing", "Members directory"]) {
      assert.match(source, new RegExp(`<InfoRow[\\s\\S]*?label="${label}"[\\s\\S]*?value="Not connected"`));
    }
    assert.doesNotMatch(source, /label="(?:Manage billing|Members directory)"[\s\S]*?onPress=/);
  }
});

test("weekly goals are read-only and use 48-point controls", () => {
  const squad = read("src/app/(coach)/(tabs)/squad.tsx");
  assert.match(squad, /accessibilityLabel="View weekly goals"[\s\S]*?<ButtonText>View Goals<\/ButtonText>/);
  assert.match(squad, /accessibilityLabel="Close weekly goals"[\s\S]*?<ButtonText>Close<\/ButtonText>/);
  assert.doesNotMatch(squad, /Save goals|<ButtonText>Save<\/ButtonText>|Set weekly goals/);
  assert.match(squad, /View weekly goals[\s\S]*?min-h-12/);
  assert.match(squad, /Close weekly goals[\s\S]*?min-h-12/);
});

test("onboarding account step registers account with Supabase", () => {
  const step = read("src/components/get-started/AccountStep.tsx");
  assert.match(step, /Create your account/);
  assert.match(step, /<Button[\s\S]*min-h-12[\s\S]*<ButtonText>\{submitting \? "Creating account…" : "Create account"\}<\/ButtonText>/);
});

test("shared dashboard surfaces resolve the approved semantic canvas and SVG colours", () => {
  const screen = read("src/components/dashboard/DashboardScreen.tsx");
  const ring = read("src/components/dashboard/PowerScoreRing.tsx");

  assert.match(screen, /SEMANTIC_COLORS\[resolvedScheme\]\.background/);
  assert.doesNotMatch(screen, /const BACKGROUND\s*=/);
  assert.match(ring, /SEMANTIC_COLORS\[resolvedScheme\]/);
  assert.match(ring, /stroke=\{colors\.border\}/);
  assert.match(ring, /stroke=\{colors\.primary\}/);
});

test("tab dashboards keep scroll clearance above the native tab bar", () => {
  const screen = read("src/components/dashboard/DashboardScreen.tsx");

  assert.match(screen, /const TAB_SCREEN_BOTTOM_PADDING = 112/);
  assert.match(
    screen,
    /paddingBottom: edges\.includes\("bottom"\)[\s\S]*?PUSH_SCREEN_BOTTOM_PADDING[\s\S]*?: TAB_SCREEN_BOTTOM_PADDING/,
  );
});

test("the performance field is one accessible summary without a decorative score ring", () => {
  const summary = read("src/components/dashboard/PerformanceSummaryCard.tsx");

  assert.match(summary, /accessibilityLabel=\{buildPerformanceSummaryAccessibilityLabel\(props\)\}/);
  assert.match(summary, /accessibilityRole="summary"/);
  assert.match(summary, /bg-primary/);
  assert.doesNotMatch(summary, /<PowerScoreRing/);
});

test("the performance summary stacks at accessibility font scales", () => {
  const summary = read("src/components/dashboard/PerformanceSummaryCard.tsx");

  assert.match(summary, /useWindowDimensions\(\)/);
  assert.match(summary, /usesLargeTextLayout\(fontScale\)/);
  assert.match(summary, /isLargeText \? \"3xl\" : \"5xl\"/);
  assert.match(summary, /const MetricsStack = isLargeText \? VStack : HStack/);
  assert.match(
    summary,
    /const summaryFontMultiplier = isLargeText[\s\S]*?DASHBOARD_MAX_FONT_SIZE_MULTIPLIER[\s\S]*?: undefined/,
  );
  assert.ok(
    (summary.match(/maxFontSizeMultiplier=\{summaryFontMultiplier\}/g) ?? []).length >= 7,
  );
  assert.doesNotMatch(summary, /numberOfLines/);
});

test("Player Home display text stays bounded while semantic summaries remain complete", () => {
  const helper = read("src/components/dashboard/dashboard-helpers.ts");
  const sources = [
    "src/components/dashboard/ScreenHeader.tsx",
    "src/components/dashboard/DeviceReadinessCard.tsx",
    "src/components/dashboard/GoalProgressList.tsx",
    "src/components/dashboard/MetricStrip.tsx",
    "src/app/(coach)/(tabs)/home.tsx",
    "src/app/(player)/(tabs)/dashboard.tsx",
  ].map(read);

  assert.match(
    helper,
    /export const DASHBOARD_MAX_FONT_SIZE_MULTIPLIER = 1\.5/,
  );
  for (const source of sources) {
    assert.match(source, /DASHBOARD_MAX_FONT_SIZE_MULTIPLIER/);
    assert.match(
      source,
      /maxFontSizeMultiplier=\{DASHBOARD_MAX_FONT_SIZE_MULTIPLIER\}/,
    );
  }
});

test("shared device readiness stays presentational and names every status fact", () => {
  const readiness = read("src/components/dashboard/DeviceReadinessCard.tsx");

  assert.doesNotMatch(readiness, /expo-router|useDeviceDemo/);
  assert.match(readiness, /readiness: DeviceReadiness/);
  assert.match(readiness, /onPress: \(\) => void/);
  for (const label of ["Connection", "Battery", "Uploads pending", "Attention"]) {
    assert.match(readiness, new RegExp(label));
  }
  assert.match(readiness, /<Button[\s\S]*onPress=\{onPress\}[\s\S]*min-h-12/);
});

test("device readiness rows align values at the trailing edge and map every status semantically", () => {
  const readiness = read("src/components/dashboard/DeviceReadinessCard.tsx");

  assert.match(
    readiness,
    /<HStack[\s\S]*?<Icon[\s\S]*?<Text[^>]*className="[^"]*flex-1[^"]*"[\s\S]*?\{label\}[\s\S]*?<Text[^>]*className="[^"]*text-right[^"]*"[\s\S]*?\{value\}/,
  );
  assert.match(readiness, /attention:[\s\S]*icon: CircleAlert[\s\S]*iconClassName: "text-destructive"/);
  assert.match(readiness, /disconnected:[\s\S]*icon: WifiOff/);
  assert.match(readiness, /ready:[\s\S]*icon: CheckCircle2[\s\S]*iconClassName: "text-primary"/);
  assert.match(readiness, /empty:[\s\S]*icon: PackagePlus/);
  assert.match(readiness, /syncing:[\s\S]*icon: RefreshCw/);
  assert.match(readiness, /STATUS_PRESENTATION\[readiness\.state\]/);
});

test("coach and player homes give performance and device readiness equal order and route truth", () => {
  const homes = [
    {
      source: read("src/app/(coach)/(tabs)/home.tsx"),
      route: "/(coach)/device",
    },
    {
      source: read("src/app/(player)/(tabs)/dashboard.tsx"),
      route: "/(player)/device",
    },
  ];

  for (const { source, route } of homes) {
    assert.match(source, /useDeviceDemo\(\)/);
    assert.match(source, /selectDeviceReadiness\(devices\)/);
    assert.ok(source.includes(`router.push("${route}")`));
    assert.ok(source.indexOf("<PerformanceSummaryCard") < source.indexOf("<DeviceReadinessCard"));
    assert.ok(source.indexOf("<DeviceReadinessCard") < source.indexOf("<GoalProgressList"));
  }
});

test("shared interactive headers and rows provide complete 48 dp targets", () => {
  const header = read("src/components/dashboard/ScreenHeader.tsx");
  const section = read("src/components/dashboard/SectionHeader.tsx");
  const player = read("src/components/dashboard/PlayerRow.tsx");
  const settings = read("src/components/dashboard/SettingsRow.tsx");

  assert.match(header, /min-h-12 min-w-12/);
  assert.match(
    section,
    /<Pressable(?=[^>]*className="[^"]*min-h-12)(?=[^>]*className="[^"]*min-w-12)[^>]*>/,
  );
  assert.match(player, /<Pressable[\s\S]*min-h-12/);
  assert.match(
    settings,
    /<Pressable(?=[^>]*className="[^"]*min-h-12)[^>]*>/,
  );
  assert.match(
    settings,
    /<Switch(?=[^>]*className="[^"]*min-h-12)(?=[^>]*className="[^"]*min-w-12)[^>]*\/>/,
  );
});

test("PowerScoreRing pairs optional trend colour with an icon and text", () => {
  const ring = read("src/components/dashboard/PowerScoreRing.tsx");

  assert.match(ring, /accessibilityLabel=\{`\$\{label\}, \$\{Math\.round\(clamped\)\} out of 100`\}/);
  assert.match(
    ring,
    /<Badge[\s\S]*?<BadgeIcon[\s\S]*?as=\{TrendingUpDown\}[\s\S]*?<BadgeText[\s\S]*?\{delta\} vs last week/,
  );
});

test("shared dashboard grammar contains no legacy green constants", () => {
  const files = [
    "DashboardScreen.tsx",
    "ScreenHeader.tsx",
    "SectionHeader.tsx",
    "PerformanceSummaryCard.tsx",
    "PowerScoreRing.tsx",
    "GoalProgressList.tsx",
    "MetricStrip.tsx",
    "StatCard.tsx",
    "TargetProgressCard.tsx",
    "InfoRow.tsx",
    "RowLeading.tsx",
    "PlayerRow.tsx",
    "LeaderboardRow.tsx",
    "SettingsGroup.tsx",
    "SettingsRow.tsx",
    "EmptyState.tsx",
  ];
  const source = files
    .map((file) => read(`src/components/dashboard/${file}`))
    .join("\n");

  assert.doesNotMatch(source, /#22C55E|34\s+197\s+94|green-(?:[1-9]00|50)/i);
});

test("squad and trainer use truthful searchable native list composition", () => {
  const squad = read("src/app/(coach)/(tabs)/squad.tsx");
  assert.match(squad, /<Input[^>]*className="[^"]*min-h-12/);
  assert.match(squad, /accessibilityLabel="Search squad"/);
  assert.match(squad, /normalizedQuery/);
  assert.match(squad, /player\.name\.toLowerCase\(\)\.includes\(normalizedQuery\)/);
  assert.match(squad, /accessibilityRole="list"/);
  assert.match(squad, /title="No matching players"/);
  assert.doesNotMatch(squad, /selectedIds|toggleSelection|Start Session|Stop Session/);

  const trainer = read("src/app/(player)/(tabs)/trainer.tsx");
  assert.match(trainer, /<Input[^>]*className="[^"]*min-h-12/);
  assert.match(trainer, /accessibilityLabel="Search exercises"/);
  assert.match(trainer, /normalizedQuery/);
  assert.match(trainer, /exercise\.name\.toLowerCase\(\)\.includes\(normalizedQuery\)/);
  assert.match(trainer, /accessibilityRole="list"/);
  assert.match(trainer, /title="No matching exercises"/);
});

test("people rows expose one status without fake detail actions", () => {
  const squad = read("src/app/(coach)/(tabs)/squad.tsx");
  assert.doesNotMatch(squad, /<PlayerRow(?:(?!\/>)[\s\S])*onPress=/);

  const playerRow = read("src/components/dashboard/PlayerRow.tsx");
  assert.match(playerRow, /role="listitem"/);
  assert.match(playerRow, /status === "active" \? "Available" : "Resting"/);

  const feedback = read("src/components/dashboard/CoachFeedbackFeed.tsx");
  assert.match(feedback, /entries\.length === 0/);
  assert.match(feedback, /No coach feedback yet/);
  assert.match(feedback, /accessibilityRole="list"/);
});

test("team and organisation unavailable states are explanatory and non-interactive", () => {
  for (const file of [
    "src/app/(coach)/team.tsx",
    "src/app/(player)/team.tsx",
  ]) {
    const source = read(file);
    assert.match(source, /Team settings are read-only in SSP/);
    assert.doesNotMatch(source, /<Button|<Pressable|<SettingsRow/);
  }

  for (const file of [
    "src/app/(coach)/organisation.tsx",
    "src/app/(player)/organisation.tsx",
  ]) {
    const source = read(file);
    assert.match(source, /Not available in SSP/);
    assert.match(source, /Contact your organisation administrator/);
    assert.doesNotMatch(source, /<Button|<Pressable|<SettingsRow/);
  }
});

test("profiles share confirmed failure-tolerant local logout", () => {
  const logout = read("src/components/dashboard/LogoutSettingsRow.tsx");
  assert.match(logout, /<AlertDialog/);
  assert.match(logout, /Sign out of SSP\?/);
  assert.match(logout, /variant="destructive"/);
  assert.match(logout, /logoutLocalSession/);
  assert.match(logout, /signOut: \(\) => supabase\.auth\.signOut\(\{ scope: "local" \}\)/);
  assert.match(logout, /navigateToAuth: \(\) => router\.replace\("\/auth"\)/);
  for (const role of ["coach", "player"]) {
    const profile = read(`src/app/(${role})/(tabs)/profile.tsx`);
    assert.match(profile, /<LogoutSettingsRow \/>/);
    assert.doesNotMatch(profile, /const signOut|supabase\.auth\.signOut/);
  }
});

test("role boundaries are enforced and dev role switcher is disabled", () => {
  const switcher = read("src/components/dashboard/DevRoleSwitcher.tsx");
  assert.match(switcher, /return null/);
  for (const role of ["coach", "player"]) {
    const layout = read(`src/app/(${role})/_layout.tsx`);
    assert.match(layout, /useRoleGuard/);
  }
});
