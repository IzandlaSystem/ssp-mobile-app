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
      radius: 11 + visualStrength * 9,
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
