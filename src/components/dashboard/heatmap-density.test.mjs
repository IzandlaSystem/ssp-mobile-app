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
  assert.ok(kernel.radius >= 11);
  assert.ok(kernel.radius <= 20);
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
