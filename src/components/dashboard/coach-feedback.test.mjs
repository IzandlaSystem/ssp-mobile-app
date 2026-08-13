import assert from "node:assert/strict";
import test from "node:test";

let feedbackModule;
let mockDataModule;

try {
  feedbackModule = await import("./coach-feedback.ts");
  mockDataModule = await import("./mock-data.ts");
} catch {
  // The RED run intentionally lands here before the feed contract exists.
}

test("coach feedback dates are valid ISO timestamps in newest-first order", () => {
  assert.ok(feedbackModule, "coach feedback helper must exist");
  assert.ok(mockDataModule, "coach feedback mock data must be importable");

  const { FIXTURE_COACH_FEEDBACK } = mockDataModule;
  assert.equal(FIXTURE_COACH_FEEDBACK.length, 3);
  assert.equal(
    feedbackModule.areFeedbackDatesNewestFirst(FIXTURE_COACH_FEEDBACK),
    true,
  );
});

test("coach feedback uses deterministic absolute dates", () => {
  assert.ok(feedbackModule, "coach feedback helper must exist");
  assert.equal(
    feedbackModule.formatFeedbackDate("2026-07-18T14:30:00.000Z"),
    "18 Jul 2026",
  );
});
