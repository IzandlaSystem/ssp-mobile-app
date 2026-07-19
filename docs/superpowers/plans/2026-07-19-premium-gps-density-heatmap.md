# Premium GPS Density Heatmap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the session detail screen's disconnected GPS circles with a smooth, accessible football movement-density visualization shared by Coach and Player views.

**Architecture:** Keep `FootballPitchHeatmap` as the shared public component and add one pure helper that validates samples, estimates local density, and produces render-ready kernels. The SVG component memoizes that model, clips layered radial gradients to a regulation-style pitch, draws markings above the heat, and uses the same five colours for its continuous legend.

**Tech Stack:** Expo SDK 56, React Native 0.85, TypeScript 6, React 19, `react-native-svg` 15, Gluestack UI v5, Node 24 built-in test runner.

## Global Constraints

- Preserve the existing `GpsHeatPoint` contract: `{ x: number; y: number; intensity: number }` with pitch-relative values normalized to `0...1`.
- Reuse installed `react-native-svg`; add no charting, canvas, map, or GPU dependency.
- Render a static cyan, green, yellow, orange, and red density field with pale cores only at peak intensity.
- Draw pitch markings after density layers so lines remain crisp.
- Expose the pitch as one accessible image and hide decorative SVG children.
- Provide a visible dominant-zone insight and explicit `Lower density` / `Peak density` legend labels.
- Keep Coach and Player behavior in the same shared component.
- Do not implement SportTracker ingestion, GPS projection, route replay, animation, maps, exports, or player switching.

---

## File map

- `src/components/dashboard/heatmap-density.ts` — pure validation, density estimation, banding, dominant-third, visible insight, and accessibility-summary logic.
- `src/components/dashboard/heatmap-density.test.mjs` — focused behavioral tests using Node's built-in runner.
- `src/components/dashboard/FootballPitchHeatmap.tsx` — memoized SVG density renderer, empty state, pitch markings, legend, and visible insight.
- `src/components/dashboard/session-history.ts` — remove the superseded raw-point accessibility calculation after its only runtime caller moves to the density helper.
- `src/components/dashboard/session-history.test.mjs` — remove the superseded helper assertion while preserving session behavior coverage.
- `src/components/dashboard/session-history-source.test.mjs` — assert the shared visual renderer contains clipping, radial gradients, exact legend endpoints, and empty-state copy.

### Task 1: Build and test the density model

**Files:**
- Create: `src/components/dashboard/heatmap-density.ts`
- Create: `src/components/dashboard/heatmap-density.test.mjs`

**Interfaces:**
- Consumes: `readonly GpsHeatPoint[]` from `session-history.ts`.
- Produces: `prepareDensityKernels(points): DensityKernel[]`, `getDominantPitchThird(kernels): PitchThird`, `buildDensityInsight(kernels): string`, `getRelativePeakPercent(kernels): number`, and `buildHeatmapAccessibilityLabel(sessionName, kernels): string`.

- [ ] **Step 1: Write the failing density tests**

Create `src/components/dashboard/heatmap-density.test.mjs`:

```js
import assert from "node:assert/strict";
import test from "node:test";

let density;
try {
  density = await import("./heatmap-density.ts");
} catch {
  // RED: the helper has not been implemented yet.
}

test("invalid samples are removed and finite values are clamped", () => {
  assert.ok(density);
  const kernels = density.prepareDensityKernels([
    { x: -0.2, y: 1.4, intensity: 2 },
    { x: Number.NaN, y: 0.5, intensity: 0.5 },
    { x: 0.5, y: Number.POSITIVE_INFINITY, intensity: 0.5 },
  ]);

  assert.equal(kernels.length, 1);
  assert.equal(kernels[0].x, 0);
  assert.equal(kernels[0].y, 1);
  assert.ok(kernels[0].density >= 0 && kernels[0].density <= 1);
  assert.ok(kernels[0].visualStrength >= 0 && kernels[0].visualStrength <= 1);
});

test("nearby samples create stronger local density than an isolated sample", () => {
  const kernels = density.prepareDensityKernels([
    { x: 0.2, y: 0.45, intensity: 0.8 },
    { x: 0.24, y: 0.48, intensity: 0.8 },
    { x: 0.85, y: 0.5, intensity: 0.8 },
  ]);

  assert.ok(kernels[0].density > kernels[2].density);
  assert.ok(kernels[1].density > kernels[2].density);
  assert.equal(Math.max(...kernels.map((kernel) => kernel.density)), 1);
});

test("empty and single-sample inputs remain stable", () => {
  assert.deepEqual(density.prepareDensityKernels([]), []);

  const [kernel] = density.prepareDensityKernels([
    { x: 0.5, y: 0.5, intensity: 0.9 },
  ]);
  assert.equal(kernel.density, 1);
  assert.ok(kernel.visualStrength < 0.4);
  assert.equal(kernel.band, "low");
});

test("dominant third, visible insight, and peak percentage use density output", () => {
  const kernels = density.prepareDensityKernels([
    { x: 0.72, y: 0.45, intensity: 0.8 },
    { x: 0.78, y: 0.5, intensity: 1 },
    { x: 0.82, y: 0.55, intensity: 0.9 },
    { x: 0.2, y: 0.5, intensity: 0.2 },
  ]);

  assert.equal(density.getDominantPitchThird(kernels), "right");
  assert.equal(
    density.buildDensityInsight(kernels),
    "Highest activity was concentrated in the right third.",
  );
  assert.ok(density.getRelativePeakPercent(kernels) >= 0);
  assert.ok(density.getRelativePeakPercent(kernels) <= 100);
  assert.equal(density.buildDensityInsight([]), "GPS density unavailable.");
  assert.match(
    density.buildHeatmapAccessibilityLabel("Evening conditioning", kernels),
    /Evening conditioning.*right third.*relative peak intensity \d+ percent/i,
  );
});
```

- [ ] **Step 2: Run the test to confirm the red state**

Run:

```bash
node --experimental-strip-types --test src/components/dashboard/heatmap-density.test.mjs
```

Expected: FAIL because `heatmap-density.ts` does not exist and `density` is undefined.

- [ ] **Step 3: Implement the minimal pure density model**

Create `src/components/dashboard/heatmap-density.ts`:

```ts
import type { GpsHeatPoint } from "./session-history";

export type DensityBand = "low" | "moderate" | "high" | "peak";
export type PitchThird = "left" | "central" | "right";

export type DensityKernel = {
  x: number;
  y: number;
  density: number;
  visualStrength: number;
  radius: number;
  opacity: number;
  band: DensityBand;
};

const BANDWIDTH = 0.18;

function clamp(value: number) {
  return Math.min(1, Math.max(0, value));
}

function getBand(value: number): DensityBand {
  if (value >= 0.8) return "peak";
  if (value >= 0.6) return "high";
  if (value >= 0.38) return "moderate";
  return "low";
}

export function prepareDensityKernels(
  points: readonly GpsHeatPoint[],
): DensityKernel[] {
  const valid = points
    .filter(
      (point) =>
        Number.isFinite(point.x) &&
        Number.isFinite(point.y) &&
        Number.isFinite(point.intensity),
    )
    .map((point) => ({
      x: clamp(point.x),
      y: clamp(point.y),
      intensity: clamp(point.intensity),
    }));

  if (valid.length === 0) return [];

  const rawDensity = valid.map((point) =>
    valid.reduce((sum, neighbour) => {
      const dx = point.x - neighbour.x;
      const dy = point.y - neighbour.y;
      const distanceSquared = dx * dx + dy * dy;
      const proximity = Math.exp(
        -distanceSquared / (2 * BANDWIDTH * BANDWIDTH),
      );
      return sum + neighbour.intensity * proximity;
    }, 0),
  );
  const strongest = Math.max(...rawDensity);
  const confidence = Math.min(1, 0.35 + (valid.length - 1) * 0.22);

  return valid.map((point, index) => {
    const density = strongest > 0 ? rawDensity[index] / strongest : 0;
    const visualStrength = clamp(density * confidence);
    return {
      x: point.x,
      y: point.y,
      density,
      visualStrength,
      radius: 9 + visualStrength * 8,
      opacity: 0.28 + visualStrength * 0.52,
      band: getBand(visualStrength),
    };
  });
}

export function getDominantPitchThird(
  kernels: readonly DensityKernel[],
): PitchThird {
  if (kernels.length === 0) return "central";
  const total = kernels.reduce((sum, kernel) => sum + kernel.density, 0);
  const averageX =
    kernels.reduce(
      (sum, kernel) => sum + kernel.x * kernel.density,
      0,
    ) / Math.max(total, Number.EPSILON);
  return averageX < 0.4 ? "left" : averageX > 0.6 ? "right" : "central";
}

export function buildDensityInsight(kernels: readonly DensityKernel[]) {
  if (kernels.length === 0) return "GPS density unavailable.";
  return `Highest activity was concentrated in the ${getDominantPitchThird(kernels)} third.`;
}

export function getRelativePeakPercent(kernels: readonly DensityKernel[]) {
  return Math.round(
    Math.max(0, ...kernels.map((kernel) => kernel.visualStrength)) * 100,
  );
}

export function buildHeatmapAccessibilityLabel(
  sessionName: string,
  kernels: readonly DensityKernel[],
) {
  if (kernels.length === 0) {
    return `GPS activity heatmap for ${sessionName}. GPS density unavailable.`;
  }
  const area = getDominantPitchThird(kernels);
  const peak = getRelativePeakPercent(kernels);
  return `GPS activity heatmap for ${sessionName}. Highest activity is concentrated in the ${area} third of the pitch. Relative peak intensity ${peak} percent.`;
}
```

- [ ] **Step 4: Run the focused test and type-check**

Run:

```bash
node --experimental-strip-types --test src/components/dashboard/heatmap-density.test.mjs
npx tsc --noEmit
```

Expected: four density tests PASS; TypeScript exits 0.

- [ ] **Step 5: Commit the tested density model**

```bash
git add src/components/dashboard/heatmap-density.ts src/components/dashboard/heatmap-density.test.mjs
git commit -m "feat: model GPS movement density"
```

### Task 2: Render the premium shared pitch heatmap

**Files:**
- Modify: `src/components/dashboard/FootballPitchHeatmap.tsx`
- Modify: `src/components/dashboard/session-history.ts`
- Modify: `src/components/dashboard/session-history.test.mjs`
- Modify: `src/components/dashboard/session-history-source.test.mjs`

**Interfaces:**
- Consumes: `prepareDensityKernels(session.gpsPoints)` and its `DensityKernel[]` result from Task 1.
- Produces: the unchanged `<FootballPitchHeatmap session={session} />` public API used by `SessionDetailScreen`.

- [ ] **Step 1: Extend behavioral and source tests before changing the renderer**

In `src/components/dashboard/session-history.test.mjs`, rename `role selection and heatmap summaries are explicit` to `role selection is explicit`, then delete only its final `buildHeatmapAccessibilityLabel` assertion block. Keep the existing metrics assertions unchanged.

This removes the test's only reference to the superseded session-history helper; accessibility behavior is covered directly by `heatmap-density.test.mjs`.

In `src/components/dashboard/session-history-source.test.mjs`, replace the heatmap assertions in `detail UI includes bounded navigation, heatmap legend, and role metrics` with:

```js
  assert.match(heatmap, /buildHeatmapAccessibilityLabel/);
  assert.match(heatmap, /RadialGradient/);
  assert.match(heatmap, /ClipPath/);
  assert.match(heatmap, /LinearGradient/);
  assert.match(heatmap, /Lower density/);
  assert.match(heatmap, /Peak density/);
  assert.match(heatmap, /GPS density unavailable/);
  assert.match(heatmap, /buildDensityInsight/);
  assert.doesNotMatch(heatmap, /session\.gpsPoints\.map/);
```

- [ ] **Step 2: Run the two tests to confirm the red state**

Run:

```bash
node --experimental-strip-types --test src/components/dashboard/session-history.test.mjs src/components/dashboard/session-history-source.test.mjs
```

Expected: the new radial-gradient, clipping, legend, empty-state, and peak-intensity assertions FAIL.

- [ ] **Step 3: Remove the superseded raw-point accessibility calculation**

Delete this function from `src/components/dashboard/session-history.ts`; its only runtime caller moves to the density helper in Step 4:

```ts
export function buildHeatmapAccessibilityLabel(session: MockTrainingSession) {
  const averageX =
    session.gpsPoints.reduce((sum, point) => sum + point.x * point.intensity, 0) /
    Math.max(1, session.gpsPoints.reduce((sum, point) => sum + point.intensity, 0));
  const area = averageX < 0.4 ? "left" : averageX > 0.6 ? "right" : "central";
  return `GPS activity heatmap for ${session.name}. Highest activity is concentrated in the ${area} area of the pitch.`;
}
```

- [ ] **Step 4: Replace the flat-circle renderer with clipped radial gradients**

Replace `src/components/dashboard/FootballPitchHeatmap.tsx` with:

```tsx
import React, { useMemo } from "react";
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

import { Card } from "@/components/ui/card";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import {
  buildHeatmapAccessibilityLabel,
  buildDensityInsight,
  prepareDensityKernels,
  type DensityBand,
} from "./heatmap-density";
import type { MockTrainingSession } from "./session-history";

const HEAT = {
  cyan: "#22D3EE",
  green: "#22C55E",
  yellow: "#FACC15",
  orange: "#F97316",
  red: "#EF4444",
  peak: "#FEF3C7",
};
const PITCH = {
  field: "#0C4A2A",
  stripe: "#145C36",
  marking: "#F8FAFC",
};

function innerStops(band: DensityBand) {
  if (band === "peak") {
    return { core: HEAT.peak, inner: HEAT.red, middle: HEAT.orange };
  }
  if (band === "high") {
    return { core: HEAT.red, inner: HEAT.orange, middle: HEAT.yellow };
  }
  if (band === "moderate") {
    return { core: HEAT.yellow, inner: HEAT.green, middle: HEAT.green };
  }
  return { core: HEAT.green, inner: HEAT.green, middle: HEAT.cyan };
}

function PitchMarkings() {
  return (
    <G fill="none" stroke={PITCH.marking} strokeWidth="0.7" opacity="0.94">
      <Rect x="1" y="1" width="98" height="62" rx="2" />
      <Line x1="50" y1="1" x2="50" y2="63" />
      <Circle cx="50" cy="32" r="8" />
      <Circle cx="50" cy="32" r="0.8" fill={PITCH.marking} stroke="none" />
      <Rect x="1" y="14" width="16" height="36" />
      <Rect x="83" y="14" width="16" height="36" />
      <Rect x="1" y="22" width="6" height="20" />
      <Rect x="93" y="22" width="6" height="20" />
      <Circle cx="11" cy="32" r="0.65" fill={PITCH.marking} stroke="none" />
      <Circle cx="89" cy="32" r="0.65" fill={PITCH.marking} stroke="none" />
      <Path d="M 17 25 A 8 8 0 0 1 17 39" />
      <Path d="M 83 25 A 8 8 0 0 0 83 39" />
      <Path d="M 1 5 A 4 4 0 0 0 5 1" />
      <Path d="M 95 1 A 4 4 0 0 0 99 5" />
      <Path d="M 99 59 A 4 4 0 0 0 95 63" />
      <Path d="M 5 63 A 4 4 0 0 0 1 59" />
    </G>
  );
}

export function FootballPitchHeatmap({
  session,
}: {
  session: MockTrainingSession;
}) {
  const kernels = useMemo(
    () => prepareDensityKernels(session.gpsPoints),
    [session.gpsPoints],
  );
  const accessibilityLabel = useMemo(
    () => buildHeatmapAccessibilityLabel(session.name, kernels),
    [kernels, session.name],
  );

  return (
    <Card className="rounded-2xl p-4">
      <VStack space="md">
        <VStack space="xs">
          <Text size="lg" bold className="text-foreground">
            GPS activity
          </Text>
          <Text size="sm" className="text-muted-foreground">
            Relative movement density across the pitch
          </Text>
        </VStack>

        {kernels.length === 0 ? (
          <VStack className="h-[220px] items-center justify-center rounded-xl bg-muted/40 px-6">
            <Text bold className="text-foreground">
              GPS density unavailable
            </Text>
            <Text size="sm" className="mt-1 text-center text-muted-foreground">
              This session does not contain usable pitch coordinates.
            </Text>
          </VStack>
        ) : (
          <Svg
            width="100%"
            height={220}
            viewBox="0 0 100 64"
            accessible
            accessibilityRole="image"
            accessibilityLabel={accessibilityLabel}
          >
            <Defs>
              <ClipPath id="pitch-clip">
                <Rect x="1" y="1" width="98" height="62" rx="2" />
              </ClipPath>
              {kernels.map((kernel, index) => {
                const colors = innerStops(kernel.band);
                return (
                  <RadialGradient
                    key={`gradient-${session.id}-${index}`}
                    id={`density-${index}`}
                    cx="50%"
                    cy="50%"
                    r="50%"
                  >
                    <Stop
                      offset="0%"
                      stopColor={colors.core}
                      stopOpacity={kernel.opacity}
                    />
                    <Stop
                      offset="24%"
                      stopColor={colors.inner}
                      stopOpacity={kernel.opacity * 0.9}
                    />
                    <Stop
                      offset="48%"
                      stopColor={colors.middle}
                      stopOpacity={kernel.opacity * 0.72}
                    />
                    <Stop
                      offset="72%"
                      stopColor={HEAT.green}
                      stopOpacity={kernel.opacity * 0.44}
                    />
                    <Stop
                      offset="88%"
                      stopColor={HEAT.cyan}
                      stopOpacity={kernel.opacity * 0.26}
                    />
                    <Stop offset="100%" stopColor={HEAT.cyan} stopOpacity="0" />
                  </RadialGradient>
                );
              })}
            </Defs>

            <G clipPath="url(#pitch-clip)">
              <Rect x="1" y="1" width="98" height="62" fill={PITCH.field} />
              {[1, 21, 41, 61, 81].map((x) => (
                <Rect
                  key={`stripe-${x}`}
                  x={x}
                  y="1"
                  width="10"
                  height="62"
                  fill={PITCH.stripe}
                  opacity="0.42"
                />
              ))}
              {kernels.map((kernel, index) => (
                <Ellipse
                  key={`kernel-${session.id}-${index}`}
                  cx={1 + kernel.x * 98}
                  cy={1 + kernel.y * 62}
                  rx={kernel.radius}
                  ry={kernel.radius * 0.72}
                  fill={`url(#density-${index})`}
                />
              ))}
            </G>
            <PitchMarkings />
          </Svg>
        )}

        <Text size="sm" className="text-foreground">
          {buildDensityInsight(kernels)}
        </Text>

        <HStack
          space="sm"
          className="items-center"
          accessible
          accessibilityLabel="Heat intensity legend from lower density to peak density"
        >
          <Text size="xs" className="text-muted-foreground">
            Lower density
          </Text>
          <HStack className="h-2 flex-1 overflow-hidden rounded-full">
            <Svg width="100%" height={8} viewBox="0 0 100 8">
              <Defs>
                <LinearGradient
                  id="density-legend"
                  x1="0"
                  y1="0"
                  x2="1"
                  y2="0"
                >
                  <Stop offset="0%" stopColor={HEAT.cyan} />
                  <Stop offset="25%" stopColor={HEAT.green} />
                  <Stop offset="50%" stopColor={HEAT.yellow} />
                  <Stop offset="75%" stopColor={HEAT.orange} />
                  <Stop offset="100%" stopColor={HEAT.red} />
                </LinearGradient>
              </Defs>
              <Rect
                x="0"
                y="0"
                width="100"
                height="8"
                rx="4"
                fill="url(#density-legend)"
              />
            </Svg>
          </HStack>
          <Text size="xs" className="text-muted-foreground">
            Peak density
          </Text>
        </HStack>
      </VStack>
    </Card>
  );
}
```

- [ ] **Step 5: Run focused tests, lint, and type-check**

Run:

```bash
node --experimental-strip-types --test src/components/dashboard/heatmap-density.test.mjs src/components/dashboard/session-history.test.mjs src/components/dashboard/session-history-source.test.mjs
npm run lint
npx tsc --noEmit
```

Expected: all focused tests PASS; ESLint and TypeScript exit 0 with no new errors.

- [ ] **Step 6: Commit the shared renderer**

```bash
git add src/components/dashboard/FootballPitchHeatmap.tsx src/components/dashboard/session-history.ts src/components/dashboard/session-history.test.mjs src/components/dashboard/session-history-source.test.mjs
git commit -m "feat: render premium GPS density heatmap"
```

### Task 3: Verify both roles and both platforms

**Files:**
- Modify only if verification reveals a scoped heatmap defect: `src/components/dashboard/FootballPitchHeatmap.tsx` or `src/components/dashboard/heatmap-density.ts`

**Interfaces:**
- Consumes: the shared heatmap rendered by Coach and Player session detail routes.
- Produces: verified iOS and Android behavior without SVG warnings or layout regressions.

- [ ] **Step 1: Run the complete local dashboard test set**

Run:

```bash
node --experimental-strip-types --test src/app/index-source.test.mjs src/components/dashboard/*.test.mjs src/components/dashboard/charts/*.test.mjs
```

Expected: all tests PASS.

- [ ] **Step 2: Run final static validation**

Run:

```bash
npm run lint
npx tsc --noEmit
git diff --check
```

Expected: all commands exit 0; `git diff --check` prints nothing.

- [ ] **Step 3: Inspect Coach session detail on iPhone 17**

Open the Coach Analytics tab, expand Sessions, and open a session containing GPS samples. Confirm:

- the pitch fills the card without horizontal scrolling;
- heat regions blend smoothly with no visible point circles;
- cyan/green areas remain soft and peak areas progress through yellow/orange/red;
- the white border, halfway line, centre circle, boxes, penalty arcs, spots, and corner arcs remain crisp above the heat;
- `Lower density` and `Peak density` are readable and the gradient matches the pitch scale;
- the visible insight names the same dominant third as the accessibility label;
- previous/next session navigation refreshes the density field.

- [ ] **Step 4: Inspect Player session detail on Android**

Open the Player Analytics tab, expand Sessions, and open a session containing GPS samples. Repeat the checks from Step 3 and confirm there are no `react-native-svg` warnings in Metro.

- [ ] **Step 5: Check responsive and accessibility states**

On either simulator, verify a 320-point-wide layout, large Dynamic Type, light appearance, and dark appearance. Temporarily pass `gpsPoints: []` in a local preview or debugger expression and confirm the card keeps its height and shows `GPS density unavailable`; restore the mock session immediately after the check.

- [ ] **Step 6: Commit only if visual verification required a correction**

If no defect was found, do not create an empty commit. If a scoped fix was necessary:

```bash
git add src/components/dashboard/FootballPitchHeatmap.tsx src/components/dashboard/heatmap-density.ts
git commit -m "fix: refine GPS heatmap rendering"
```

## Completion checklist

- [ ] Invalid samples are ignored and out-of-range values are clamped.
- [ ] Density values normalize to `0...1`.
- [ ] Nearby samples render more strongly than isolated samples.
- [ ] Empty and single-sample inputs are stable.
- [ ] No raw GPS dots or route line are visible.
- [ ] Density is clipped to the rounded playable pitch.
- [ ] Pitch markings render above the density layer.
- [ ] Legend and pitch use the same cyan-to-red scale.
- [ ] Visible and spoken summaries identify the dominant pitch third.
- [ ] Coach and Player session details use the same renderer.
- [ ] iPhone 17 and Android visual checks pass.
- [ ] Focused tests, full dashboard tests, lint, TypeScript, and diff checks pass.
