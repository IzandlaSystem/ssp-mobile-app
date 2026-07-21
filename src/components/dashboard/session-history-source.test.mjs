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
    heatmap.indexOf("<PitchMarkings />") >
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

test("heatmap matches the approved charcoal reference treatment", () => {
  const heatmap = read("src/components/dashboard/FootballPitchHeatmap.tsx");

  assert.match(heatmap, /field: "#262626"/);
  assert.match(heatmap, /marking: "#525252"/);
  assert.match(heatmap, /green: "#34D399"/);
  assert.match(heatmap, /yellow: "#FACC15"/);
  assert.match(heatmap, /orange: "#F59E0B"/);
  assert.match(heatmap, /red: "#EF4444"/);
  assert.doesNotMatch(heatmap, /cyan:/);
  assert.doesNotMatch(heatmap, /peak:/);
  assert.doesNotMatch(heatmap, /stripe:/);
  assert.doesNotMatch(heatmap, /stripe-\$\{x\}/);
  assert.doesNotMatch(heatmap, /FeGaussianBlur|<Filter/);
});
