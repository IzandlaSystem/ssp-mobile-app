export type PerformanceSummary = {
  label: string;
  score: number;
  delta: number;
  status: string;
  supportingMetric: { label: string; value: string };
};

export const DASHBOARD_MAX_FONT_SIZE_MULTIPLIER = 1.5;

export function finiteOrZero(value: number) {
  return Number.isFinite(value) ? value : 0;
}

export function usesLargeTextLayout(fontScale: number) {
  return Number.isFinite(fontScale) && fontScale >= 1.5;
}

export function getProgressPercentage(value: number, target: number) {
  if (!Number.isFinite(value) || !Number.isFinite(target) || target <= 0) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round((value / target) * 100)));
}

export function buildPerformanceSummaryAccessibilityLabel({
  label,
  score,
  delta,
  status,
  supportingMetric,
}: PerformanceSummary) {
  const safeDelta = finiteOrZero(delta);
  const roundedScore = Math.max(
    0,
    Math.min(100, Math.round(finiteOrZero(score))),
  );
  const trend =
    safeDelta === 0
      ? "No change versus last week"
      : `${safeDelta > 0 ? "Up" : "Down"} ${Math.abs(safeDelta)} versus last week`;

  return `${label}. Score ${roundedScore} out of 100. ${trend}. ${status}. ${supportingMetric.label}: ${supportingMetric.value}.`;
}
