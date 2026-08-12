import assert from "node:assert/strict";
import test from "node:test";

import {
  buildPerformanceSummaryAccessibilityLabel,
  getProgressPercentage,
  usesLargeTextLayout,
} from "./dashboard-helpers.ts";

test("getProgressPercentage clamps invalid and out-of-range progress", () => {
  assert.equal(getProgressPercentage(40, 80), 50);
  assert.equal(getProgressPercentage(-1, 80), 0);
  assert.equal(getProgressPercentage(120, 80), 100);
  assert.equal(getProgressPercentage(10, 0), 0);
});

test("usesLargeTextLayout switches at 1.5 and rejects non-finite scales", () => {
  assert.equal(usesLargeTextLayout(1.49), false);
  assert.equal(usesLargeTextLayout(1.5), true);
  assert.equal(usesLargeTextLayout(2), true);
  assert.equal(usesLargeTextLayout(Number.NaN), false);
  assert.equal(usesLargeTextLayout(Number.POSITIVE_INFINITY), false);
});

test("buildPerformanceSummaryAccessibilityLabel describes score, trend, status, and context", () => {
  assert.equal(
    buildPerformanceSummaryAccessibilityLabel({
      label: "Team performance",
      score: 82,
      delta: 4,
      status: "On track",
      supportingMetric: { label: "Active players", value: "24" },
    }),
    "Team performance. Score 82 out of 100. Up 4 versus last week. On track. Active players: 24.",
  );

  assert.equal(
    buildPerformanceSummaryAccessibilityLabel({
      label: "Personal performance",
      score: 71,
      delta: -2,
      status: "Recovery focus",
      supportingMetric: { label: "Readiness", value: "Good" },
    }),
    "Personal performance. Score 71 out of 100. Down 2 versus last week. Recovery focus. Readiness: Good.",
  );

  const invalidSummary = buildPerformanceSummaryAccessibilityLabel({
    label: "Personal performance",
    score: Number.NaN,
    delta: Number.POSITIVE_INFINITY,
    status: "Recovery focus",
    supportingMetric: { label: "Readiness", value: "Good" },
  });
  assert.doesNotMatch(invalidSummary, /NaN|Infinity/);
  assert.equal(
    invalidSummary,
    "Personal performance. Score 0 out of 100. No change versus last week. Recovery focus. Readiness: Good.",
  );
});

test("buildPerformanceSummaryAccessibilityLabel announces a steady trend without relying on colour", () => {
  assert.equal(
    buildPerformanceSummaryAccessibilityLabel({
      label: "Team performance",
      score: 87,
      delta: 0,
      status: "On track",
      supportingMetric: { label: "Active players", value: "14" },
    }),
    "Team performance. Score 87 out of 100. No change versus last week. On track. Active players: 14.",
  );
});
