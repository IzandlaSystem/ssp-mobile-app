# Charcoal Reference Heatmap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Align the existing tested GPS density heatmap with the user-supplied charcoal-pitch reference on iOS and Android.

**Architecture:** Keep the pure density model, accessibility summaries, instance-scoped SVG definitions, and shared `FootballPitchHeatmap` API. Adjust only kernel radius tuning and SVG art direction: charcoal surface, muted markings, larger soft green clouds, yellow/orange centres, peak-only red, and a matching green-to-red legend.

**Tech Stack:** Expo SDK 56, React Native 0.85, TypeScript 6, React 19, `react-native-svg` 15, Gluestack UI v5, Node 24 built-in test runner.

## Global Constraints

- Preserve `GpsHeatPoint` as `{ x: number; y: number; intensity: number }` with normalized `0...1` values.
- Preserve `<FootballPitchHeatmap session={session} />` and the shared Coach/Player implementation.
- Use `#262626` for the pitch surface and `#525252` for muted pitch markings.
- Use only emerald green, yellow, orange, and red for heat; omit cyan and pale peak cores.
- Render red only for `peak` kernels.
- Remove grass stripes and other turf texture.
- Use broad multi-stop radial gradients with transparent outer edges; do not use SVG blur filters.
- Keep all heat clipped to the rounded pitch and render pitch markings after heat geometry.
- Preserve instance-scoped SVG IDs, empty state, visible insight, and single-image accessibility behavior.
- Add no dependency and do not change mock session data, ingestion, route behavior, or session navigation.

---

## File map

- `src/components/dashboard/heatmap-density.ts` — slightly broaden render radii; density, banding, and summary behavior remain unchanged.
- `src/components/dashboard/heatmap-density.test.mjs` — lock the new bounded radius range.
- `src/components/dashboard/FootballPitchHeatmap.tsx` — apply the reference palette, soft-cloud stops, muted field geometry, and green-to-red legend.
- `src/components/dashboard/session-history-source.test.mjs` — lock the reference palette and prohibit stripes, cyan, pale cores, and blur filters.

### Task 1: Align density clouds and pitch styling with the reference

**Files:**
- Modify: `src/components/dashboard/heatmap-density.ts`
- Modify: `src/components/dashboard/heatmap-density.test.mjs`
- Modify: `src/components/dashboard/FootballPitchHeatmap.tsx`
- Modify: `src/components/dashboard/session-history-source.test.mjs`

**Interfaces:**
- Consumes: existing `DensityKernel`, `DensityBand`, `prepareDensityKernels`, and `MockTrainingSession` contracts.
- Produces: the unchanged shared `FootballPitchHeatmap` API with reference-aligned rendering.

- [ ] **Step 1: Write failing radius and source-contract tests**

In `src/components/dashboard/heatmap-density.test.mjs`, extend `empty and single-sample inputs remain stable` with these assertions after `assert.equal(kernel.band, "low")`:

```js
  assert.ok(kernel.radius >= 11);
  assert.ok(kernel.radius <= 20);
```

Append this test to `src/components/dashboard/session-history-source.test.mjs`:

```js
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
```

- [ ] **Step 2: Run the focused tests to verify the red state**

Run:

```bash
node --experimental-strip-types --test src/components/dashboard/heatmap-density.test.mjs src/components/dashboard/session-history-source.test.mjs
```

Expected: FAIL because the current renderer still uses a green striped pitch, cyan, a pale peak colour, and the old radius range.

- [ ] **Step 3: Broaden kernels without changing density calculation**

In `src/components/dashboard/heatmap-density.ts`, replace:

```ts
      radius: 9 + visualStrength * 8,
```

with:

```ts
      radius: 11 + visualStrength * 9,
```

This keeps radii bounded to `11...20` view-box units and makes nearby gradients overlap into the larger irregular clouds shown in the reference.

- [ ] **Step 4: Replace the SVG palette and band colours**

In `src/components/dashboard/FootballPitchHeatmap.tsx`, replace `HEAT`, `PITCH`, and `innerStops` with:

```ts
const HEAT = {
  green: "#34D399",
  yellow: "#FACC15",
  orange: "#F59E0B",
  red: "#EF4444",
};
const PITCH = {
  field: "#262626",
  marking: "#525252",
};

function innerStops(band: DensityBand) {
  if (band === "peak") {
    return { core: HEAT.red, inner: HEAT.orange, middle: HEAT.yellow };
  }
  if (band === "high") {
    return { core: HEAT.orange, inner: HEAT.yellow, middle: HEAT.green };
  }
  if (band === "moderate") {
    return { core: HEAT.yellow, inner: HEAT.green, middle: HEAT.green };
  }
  return { core: HEAT.green, inner: HEAT.green, middle: HEAT.green };
}
```

This ensures only `peak` enters the red branch.

- [ ] **Step 5: Subdue the pitch markings**

Replace the opening `<G>` in `PitchMarkings` with:

```tsx
    <G
      fill="none"
      stroke={PITCH.marking}
      strokeWidth="0.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="0.72"
    >
```

Keep every existing regulation marking and keep `<PitchMarkings />` after the density group.

- [ ] **Step 6: Replace the radial-gradient stops with a soft green falloff**

Inside each kernel `RadialGradient`, replace all `Stop` children with:

```tsx
                    <Stop
                      offset="0%"
                      stopColor={colors.core}
                      stopOpacity={kernel.opacity}
                    />
                    <Stop
                      offset="20%"
                      stopColor={colors.inner}
                      stopOpacity={kernel.opacity * 0.92}
                    />
                    <Stop
                      offset="45%"
                      stopColor={colors.middle}
                      stopOpacity={kernel.opacity * 0.78}
                    />
                    <Stop
                      offset="72%"
                      stopColor={HEAT.green}
                      stopOpacity={kernel.opacity * 0.5}
                    />
                    <Stop
                      offset="88%"
                      stopColor={HEAT.green}
                      stopOpacity={kernel.opacity * 0.24}
                    />
                    <Stop offset="100%" stopColor={HEAT.green} stopOpacity="0" />
```

Do not add `Filter`, `FeGaussianBlur`, masks, or animation.

- [ ] **Step 7: Remove pitch stripes**

Within the clipped pitch group, keep only the field rectangle before the kernel map:

```tsx
            <G clipPath={`url(#${svgId}-pitch-clip)`}>
              <Rect x="1" y="1" width="98" height="62" fill={PITCH.field} />
              {kernels.map((kernel, index) => (
```

Delete the five-stripe map completely.

- [ ] **Step 8: Match the legend to the four-colour heat scale**

Replace the legend's `LinearGradient` stops with:

```tsx
                  <Stop offset="0%" stopColor={HEAT.green} />
                  <Stop offset="34%" stopColor={HEAT.yellow} />
                  <Stop offset="67%" stopColor={HEAT.orange} />
                  <Stop offset="100%" stopColor={HEAT.red} />
```

Keep `Lower density`, `Peak density`, the instance-scoped legend ID, and the matching `url(#...)` reference unchanged.

- [ ] **Step 9: Run focused tests and static validation**

Run:

```bash
node --experimental-strip-types --test src/components/dashboard/heatmap-density.test.mjs src/components/dashboard/session-history.test.mjs src/components/dashboard/session-history-source.test.mjs
npx eslint src/components/dashboard/FootballPitchHeatmap.tsx src/components/dashboard/heatmap-density.ts src/components/dashboard/session-history-source.test.mjs
npx tsc --noEmit
git diff --check
```

Expected: all focused tests PASS; touched-file lint, TypeScript, and diff check exit 0. The Node command may emit the repository's existing `MODULE_TYPELESS_PACKAGE_JSON` warning.

- [ ] **Step 10: Commit the reference alignment**

```bash
git add src/components/dashboard/FootballPitchHeatmap.tsx src/components/dashboard/heatmap-density.ts src/components/dashboard/heatmap-density.test.mjs src/components/dashboard/session-history-source.test.mjs
git commit -m "feat: match heatmap reference styling"
```

### Task 2: Verify the reference treatment on both simulators

**Files:**
- No source files unless visual inspection finds a scoped defect.
- Report: `.superpowers/sdd/charcoal-heatmap-visual-report.md`

**Interfaces:**
- Consumes: the shared renderer completed in Task 1.
- Produces: evidence that Coach and Player session details match the approved reference on iPhone 17 and Android.

- [ ] **Step 1: Run the complete dashboard test set**

```bash
node --experimental-strip-types --test src/app/index-source.test.mjs src/components/dashboard/*.test.mjs src/components/dashboard/charts/*.test.mjs
```

Expected: all dashboard tests PASS; existing module-type warnings may remain.

- [ ] **Step 2: Run final static checks**

```bash
npx eslint src/components/dashboard/FootballPitchHeatmap.tsx src/components/dashboard/heatmap-density.ts src/components/dashboard/session-history-source.test.mjs
npx tsc --noEmit
git diff --check
```

Expected: every command exits 0 and touched-file lint prints no diagnostics.

- [ ] **Step 3: Inspect Coach session detail on iPhone 17**

Open Coach Analytics, expand Sessions, and open a recorded session. Capture a screenshot and confirm:

- the pitch is flat charcoal with no green field or stripes;
- markings are rounded grey and subordinate to heat;
- kernels have soft transparent edges without visible point boundaries;
- nearby samples merge into larger irregular green clouds;
- stronger areas progress through yellow/orange and only peaks use red;
- there is no cyan or pale core;
- the green-to-red legend matches the pitch;
- the insight and accessible summary agree on the dominant third;
- Previous/Next updates the rendered distribution.

- [ ] **Step 4: Inspect Player session detail on Android**

Open Player Analytics, expand Sessions, and open a recorded session. Capture a screenshot and repeat every visual and interaction check from Step 3. Confirm Metro shows no SVG render warning.

- [ ] **Step 5: Check responsive states**

Verify the card at a 320-point-wide layout and with large Dynamic Type where simulator controls allow it without disrupting unrelated settings. Confirm the pitch retains its landscape proportions, labels wrap without clipping, and scrolling reaches all metrics.

- [ ] **Step 6: Write the durable visual report**

Use `apply_patch` to create `.superpowers/sdd/charcoal-heatmap-visual-report.md`.
Give it the title `Charcoal Heatmap Visual Verification` and these sections:
`Automated checks`, `iPhone 17 — Coach`, `Android — Player`, and `Remaining
gates`. Under each section, record the exact commands, pass/fail counts,
absolute screenshot paths, concrete visual observations, and navigation results
collected in Steps 1–5. Write `None` under `Remaining gates` only when every
listed check was completed.

- [ ] **Step 7: Commit only if visual QA required a scoped correction**

If no source correction was needed, do not create an empty commit. If a correction was necessary, run the focused checks again and commit only the touched heatmap/test files:

```bash
git add src/components/dashboard/FootballPitchHeatmap.tsx src/components/dashboard/heatmap-density.ts src/components/dashboard/heatmap-density.test.mjs src/components/dashboard/session-history-source.test.mjs
git commit -m "fix: refine charcoal heatmap rendering"
```

## Completion checklist

- [ ] Charcoal `#262626` pitch and muted `#525252` markings render on both platforms.
- [ ] Grass stripes, cyan, and pale peak cores are absent.
- [ ] Soft green clouds merge naturally and have transparent outer edges.
- [ ] Yellow/orange centres represent stronger activity; red is peak-only.
- [ ] Legend uses the same green-to-red scale.
- [ ] Existing density, accessibility, empty-state, and scoped-ID tests remain green.
- [ ] Coach on iPhone 17 and Player on Android pass visual inspection.
- [ ] Previous/Next refreshes the distribution.
- [ ] Focused tests, dashboard tests, touched lint, TypeScript, and diff checks pass.
