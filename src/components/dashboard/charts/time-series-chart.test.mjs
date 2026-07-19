import assert from "node:assert/strict";
import test from "node:test";

let chartModule;
let mockDataModule;

try {
  chartModule = await import("./time-series-geometry.ts");
  mockDataModule = await import("../mock-data.ts");
} catch {
  // The first RED run intentionally lands here before the chart contract exists.
}

test("chart geometry contract exists", () => {
  assert.ok(chartModule, "time-series geometry helper must exist");
  assert.ok(mockDataModule, "analytics range datasets must be importable");
});

test("geometry stays finite for empty, one-point, flat, negative, and normal series", () => {
  const { buildTimeSeriesGeometry } = chartModule;
  const cases = [
    [],
    [{ label: "Now", value: 7 }],
    [
      { label: "A", value: 4 },
      { label: "B", value: 4 },
      { label: "C", value: 4 },
      { label: "D", value: 4 },
    ],
    [
      { label: "A", value: -12 },
      { label: "B", value: -3 },
      { label: "C", value: -8 },
      { label: "D", value: -1 },
    ],
    [
      { label: "A", value: 10 },
      { label: "B", value: 30 },
      { label: "C", value: 15 },
      { label: "D", value: 40 },
    ],
  ];

  for (const data of cases) {
    const geometry = buildTimeSeriesGeometry(data, 320, 180);
    assert.doesNotMatch(`${geometry.path} ${geometry.areaPath}`, /NaN|Infinity/);
    assert.equal(geometry.yTicks.length, 3);
    for (const point of geometry.points) {
      assert.ok(Number.isFinite(point.x));
      assert.ok(Number.isFinite(point.y));
    }
  }
});

test("smooth cubic controls stay inside each segment endpoint range", () => {
  const { buildTimeSeriesGeometry } = chartModule;
  const geometry = buildTimeSeriesGeometry(
    [
      { label: "A", value: 10 },
      { label: "B", value: 40 },
      { label: "C", value: 5 },
      { label: "D", value: 25 },
    ],
    320,
    180,
  );

  assert.match(geometry.path, /C/);
  for (const segment of geometry.segments) {
    const minY = Math.min(segment.start.y, segment.end.y);
    const maxY = Math.max(segment.start.y, segment.end.y);
    assert.ok(segment.control1.y >= minY && segment.control1.y <= maxY);
    assert.ok(segment.control2.y >= minY && segment.control2.y <= maxY);
    assert.ok(segment.control1.x >= segment.start.x && segment.control1.x <= segment.end.x);
    assert.ok(segment.control2.x >= segment.start.x && segment.control2.x <= segment.end.x);
  }
});

test("accessibility summary names range, unit, minimum, maximum, and latest", () => {
  const { buildTimeSeriesAccessibilityLabel } = chartModule;
  assert.equal(
    buildTimeSeriesAccessibilityLabel(
      [
        { label: "Mon", value: -5 },
        { label: "Tue", value: 4 },
        { label: "Wed", value: 10 },
      ],
      "km",
    ),
    "Time series. Range Mon to Wed. Minimum -5 km. Maximum 10 km. Latest 10 km.",
  );
  assert.equal(
    buildTimeSeriesAccessibilityLabel([], "AU"),
    "Time series. No data. Unit AU.",
  );
});

test("both roles expose truthful day, week, and month chart datasets", () => {
  const { MOCK_COACH_ANALYTICS, MOCK_PLAYER_ANALYTICS } = mockDataModule;

  for (const roleData of [MOCK_COACH_ANALYTICS, MOCK_PLAYER_ANALYTICS]) {
    assert.deepEqual(Object.keys(roleData), ["day", "week", "month"]);
    assert.equal(new Set(Object.values(roleData).map(({ meta }) => meta)).size, 3);

    for (const range of Object.values(roleData)) {
      assert.ok(range.trainingLoad.length >= 4 && range.trainingLoad.length <= 7);
      for (const series of [range.trainingLoad, range.intensity, range.distance]) {
        assert.deepEqual(
          series.map(({ label }) => label),
          range.trainingLoad.map(({ label }) => label),
        );
        assert.ok(series.every(({ value }) => Number.isFinite(value)));
      }
    }

    assert.notDeepEqual(roleData.day.trainingLoad, roleData.week.trainingLoad);
    assert.notDeepEqual(roleData.week.trainingLoad, roleData.month.trainingLoad);
    assert.equal(roleData.month.meta, "This month · weekly");
    assert.equal(roleData.month.trainingLoad.length, 4);
    assert.equal(roleData.month.workloadZones.reduce((sum, zone) => sum + zone.value, 0), 100);
  }
});
