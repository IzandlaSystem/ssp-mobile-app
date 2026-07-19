export type PerformanceSummary = {
  label: string;
  score: number;
  delta: number;
  status: string;
  supportingMetric: { label: string; value: string };
};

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
  const roundedScore = Math.max(0, Math.min(100, Math.round(score)));
  const trend =
    delta === 0
      ? "No change versus last week"
      : `${delta > 0 ? "Up" : "Down"} ${Math.abs(delta)} versus last week`;

  return `${label}. Score ${roundedScore} out of 100. ${trend}. ${status}. ${supportingMetric.label}: ${supportingMetric.value}.`;
}
