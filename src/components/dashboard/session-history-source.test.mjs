import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const read = (path) => fs.readFileSync(path, "utf8");

test("both Analytics screens expose the shared session history section", () => {
  const coach = read("src/app/(coach)/(tabs)/analytics.tsx");
  const player = read("src/app/(player)/(tabs)/analytics.tsx");
  for (const source of [coach, player]) {
    assert.match(source, /SessionHistorySection/);
    assert.match(source, /useApiSessions/);
    assert.match(source, /sessions\.data/);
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
  assert.match(source, /sortSessionsNewestFirst\(sessions\)/);
  assert.match(source, /No recorded sessions yet/);
  assert.match(source, /Loading sessions/);
  assert.match(source, /Unable to load sessions/);
  assert.match(source, /loading: boolean/);
  assert.match(source, /error: string \| null/);
});

test("session history rotates a wrapper instead of the Android SVG icon", () => {
  const source = read("src/components/dashboard/SessionHistorySection.tsx");
  assert.match(source, /rotate: expanded \? "180deg" : "0deg"/);
  assert.doesNotMatch(source, /rotate-180/);
});

test("detail UI includes bounded navigation, heatmap legend, and role metrics", () => {
  const detail = read("src/components/dashboard/SessionDetailScreen.tsx");
  const heatmap = read("src/components/dashboard/FootballPitchHeatmap.tsx");
  assert.match(detail, /Previous/);
  assert.match(detail, /Next/);
  assert.match(detail, /isDisabled=\{!previousId\}/);
  assert.match(detail, /isDisabled=\{!nextId\}/);
  assert.match(detail, /getSessionMetrics/);
  assert.match(heatmap, /buildHeatmapAccessibilityLabel/);
  assert.match(heatmap, /RadialGradient/);
  assert.match(heatmap, /ClipPath/);
  assert.match(heatmap, /LinearGradient/);
  assert.match(heatmap, /Lower density/);
  assert.match(heatmap, /Peak density/);
  assert.match(heatmap, /GPS density unavailable/);
  assert.match(heatmap, /buildDensityInsight/);
  assert.doesNotMatch(heatmap, /session\.gpsPoints\.map/);
});

test("heatmap SVG definitions are instance scoped and keep markings on top", () => {
  const heatmap = read("src/components/dashboard/FootballPitchHeatmap.tsx");
  assert.match(heatmap, /useId\(\)\.replace\(/);
  assert.match(heatmap, /id=\{`\$\{svgId\}-pitch-clip`\}/);
  assert.match(heatmap, /clipPath=\{`url\(#\$\{svgId\}-pitch-clip\)`\}/);
  assert.match(heatmap, /id=\{`\$\{svgId\}-density-\$\{index\}`\}/);
  assert.match(
    heatmap,
    /fill=\{`url\(#\$\{svgId\}-density-\$\{index\}\)`\}/,
  );
  assert.match(heatmap, /id=\{`\$\{svgId\}-density-legend`\}/);
  assert.match(heatmap, /fill=\{`url\(#\$\{svgId\}-density-legend\)`\}/);
  assert.ok(
    heatmap.indexOf("<PitchMarkings color=") >
      heatmap.indexOf("key={`kernel-${session.id}-${index}`}"),
  );
});

test("role routes supply stable role and replace adjacent session IDs", () => {
  const coachPath = "src/app/(coach)/session/[id].tsx";
  const playerPath = "src/app/(player)/session/[id].tsx";
  assert.ok(fs.existsSync(coachPath), `Missing route: ${coachPath}`);
  assert.ok(fs.existsSync(playerPath), `Missing route: ${playerPath}`);

  const coach = read(coachPath);
  const player = read(playerPath);
  assert.match(coach, /role="coach"/);
  assert.match(coach, /\/\(coach\)\/\(tabs\)\/analytics/);
  assert.match(player, /role="player"/);
  assert.match(player, /\/\(player\)\/\(tabs\)\/analytics/);
  for (const source of [coach, player]) {
    assert.match(source, /\.\.\/\.\.\/\.\.\/components\/dashboard/);
    assert.match(source, /useLocalSearchParams/);
    assert.match(source, /router\.replace/);
    assert.doesNotMatch(source, /router\.back/);
  }
});

test("heatmap uses the semantic SSP blue-to-red density treatment", () => {
  const heatmap = read("src/components/dashboard/FootballPitchHeatmap.tsx");

  assert.match(heatmap, /SEMANTIC_COLORS\[/);
  assert.match(heatmap, /colors\.primary/);
  assert.match(heatmap, /colors\.destructive/);
  assert.match(heatmap, /Lower density/);
  assert.match(heatmap, /Peak density/);
  assert.doesNotMatch(
    heatmap,
    /#34D399|#FACC15|#F59E0B|#EF4444|green|yellow|orange/i,
  );
});

test("analytics ranges are selected controls with 48 dp targets and chart context", () => {
  for (const route of [
    "src/app/(coach)/(tabs)/analytics.tsx",
    "src/app/(player)/(tabs)/analytics.tsx",
  ]) {
    const source = read(route);
    assert.match(source, /accessibilityState=\{\{ selected: range === r\.value \}\}/);
    assert.match(source, /TabsTrigger[\s\S]*className="h-12 flex-1"/);
    assert.equal(source.match(/rangeLabel=\{analytics\.meta\}/g)?.length, 3);
    assert.match(source, /loading=\{sessions\.loading\}/);
    assert.match(source, /error=\{sessions\.error\}/);
    assert.doesNotMatch(source, /\{sessions\.error \? \(/);
  }
});

test("session detail preserves API UUID data and truthful missing-session states", () => {
  const detail = read("src/components/dashboard/SessionDetailScreen.tsx");
  assert.match(detail, /useApiSession\(sessionId\)/);
  assert.match(detail, /useApiSessions\(\)/);
  assert.match(detail, /Loading session/);
  assert.match(detail, /could not be found or is not available to your account/);
  assert.doesNotMatch(detail, /MOCK_TRAINING_SESSIONS|getSessionById/);
});
