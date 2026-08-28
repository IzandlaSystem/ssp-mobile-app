import { describe, expect, it } from "vitest";

import { LiveStepDetector } from "./step-detector";

function feedStep(detector: LiveStepDetector) {
  // Rise above baseline, then fall below it, then settle — one footfall.
  detector.feed(1200, 0, 0);
  detector.feed(1300, 0, 0);
  const stepped = detector.feed(900, 0, 0);
  detector.feed(1000, 0, 0);
  return stepped;
}

describe("LiveStepDetector", () => {
  it("counts a rise/fall cycle as one step", () => {
    const detector = new LiveStepDetector();
    expect(feedStep(detector)).toBe(true);
    expect(detector.total).toBe(1);
  });

  it("ignores samples within the refractory window", () => {
    const detector = new LiveStepDetector();
    feedStep(detector);
    // Immediately repeat the same pattern without settling — should be
    // absorbed by the refractory window, matching the firmware's cadence cap.
    detector.feed(1200, 0, 0);
    const stepped = detector.feed(900, 0, 0);
    expect(stepped).toBe(false);
    expect(detector.total).toBe(1);
  });

  it("resets total and internal state", () => {
    const detector = new LiveStepDetector();
    feedStep(detector);
    expect(detector.total).toBe(1);
    detector.reset();
    expect(detector.total).toBe(0);
    expect(feedStep(detector)).toBe(true);
    expect(detector.total).toBe(1);
  });

  it("stays flat on stationary noise", () => {
    const detector = new LiveStepDetector();
    for (let i = 0; i < 50; i += 1) {
      detector.feed(1000 + (i % 2 === 0 ? 5 : -5), 0, 0);
    }
    expect(detector.total).toBe(0);
  });
});
