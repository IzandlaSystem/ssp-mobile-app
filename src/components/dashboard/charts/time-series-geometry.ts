export type TimeSeriesDatum = { label: string; value: number };

type Point = { x: number; y: number };

export type CubicSegment = {
  start: Point;
  control1: Point;
  control2: Point;
  end: Point;
};

export type TimeSeriesGeometry = {
  points: (Point & TimeSeriesDatum)[];
  segments: CubicSegment[];
  path: string;
  areaPath: string;
  yTicks: { value: number; y: number }[];
  plot: { left: number; right: number; top: number; bottom: number };
};

const finiteOrZero = (value: number) => (Number.isFinite(value) ? value : 0);

export function buildTimeSeriesGeometry(
  data: TimeSeriesDatum[],
  width: number,
  height: number,
): TimeSeriesGeometry {
  const safeWidth = Math.max(120, finiteOrZero(width));
  const safeHeight = Math.max(100, finiteOrZero(height));
  const plot = {
    left: 44,
    right: safeWidth - 8,
    top: 8,
    bottom: safeHeight - 28,
  };
  const values = data.map(({ value }) => finiteOrZero(value));
  const rawMin = values.length ? Math.min(...values) : 0;
  const rawMax = values.length ? Math.max(...values) : 0;
  const flatPadding = rawMin === rawMax ? Math.max(Math.abs(rawMin) * 0.1, 1) : 0;
  const min = rawMin - flatPadding;
  const max = rawMax + flatPadding;
  const span = max - min || 1;
  const plotWidth = plot.right - plot.left;
  const plotHeight = plot.bottom - plot.top;
  const xFor = (index: number) =>
    data.length <= 1
      ? plot.left + plotWidth / 2
      : plot.left + (index / (data.length - 1)) * plotWidth;
  const yFor = (value: number) =>
    plot.bottom - ((finiteOrZero(value) - min) / span) * plotHeight;

  const points = data.map(({ label }, index) => ({
    label,
    value: values[index],
    x: xFor(index),
    y: yFor(values[index]),
  }));
  const segments = points.slice(1).map((end, index) => {
    const start = points[index];
    const middleX = (start.x + end.x) / 2;
    return {
      start,
      control1: { x: middleX, y: start.y },
      control2: { x: middleX, y: end.y },
      end,
    };
  });
  const path = points.length
    ? `M ${points[0].x} ${points[0].y}${segments
        .map(
          ({ control1, control2, end }) =>
            ` C ${control1.x} ${control1.y}, ${control2.x} ${control2.y}, ${end.x} ${end.y}`,
        )
        .join("")}`
    : "";
  const areaPath = points.length
    ? `${path} L ${points.at(-1)?.x ?? plot.right} ${plot.bottom} L ${points[0].x} ${plot.bottom} Z`
    : "";
  const tickValues = [max, min + span / 2, min];

  return {
    points,
    segments,
    path,
    areaPath,
    yTicks: tickValues.map((value) => ({ value, y: yFor(value) })),
    plot,
  };
}

const defaultFormatter = (value: number) =>
  Number.isInteger(value) ? String(value) : value.toFixed(1);

export function buildTimeSeriesAccessibilityLabel(
  data: TimeSeriesDatum[],
  unit: string,
  formatter: (value: number) => string = defaultFormatter,
) {
  const unitSuffix = unit ? ` ${unit}` : "";
  if (!data.length) {
    return `Time series. No data.${unit ? ` Unit ${unit}.` : ""}`;
  }

  const values = data.map(({ value }) => finiteOrZero(value));
  const valueLabel = (value: number) => `${formatter(value)}${unitSuffix}`;
  return `Time series. Range ${data[0].label} to ${data.at(-1)?.label}. Minimum ${valueLabel(
    Math.min(...values),
  )}. Maximum ${valueLabel(Math.max(...values))}. Latest ${valueLabel(values.at(-1) ?? 0)}.`;
}
