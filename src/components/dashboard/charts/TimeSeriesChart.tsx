import React, { useId } from "react";
import { useColorScheme, useWindowDimensions } from "react-native";
import {
  Circle,
  Defs,
  LinearGradient,
  Line,
  Path,
  Stop,
  Svg,
  Text as SvgText,
} from "react-native-svg";

import { Box } from "@/components/ui/box";
import { Text } from "@/components/ui/text";
import { useTheme } from "@/theme";

import {
  buildTimeSeriesAccessibilityLabel,
  buildTimeSeriesGeometry,
  type TimeSeriesDatum,
} from "./time-series-geometry";

type TimeSeriesChartProps = {
  data: TimeSeriesDatum[];
  unit: string;
  variant: "line" | "area";
  height?: number;
  formatter?: (value: number) => string;
};

const CHART_PALETTES = {
  light: {
    primary: "#22C55E",
    stroke: "#16A34A",
    axis: "#64748B",
    grid: "#CBD5E1",
    pointStroke: "#FFFFFF",
  },
  dark: {
    primary: "#22C55E",
    stroke: "#22C55E",
    axis: "#94A3B8",
    grid: "#475569",
    pointStroke: "#1E293B",
  },
} as const;
const defaultFormatter = (value: number) =>
  Number.isInteger(value) ? String(value) : value.toFixed(1);

export function TimeSeriesChart({
  data,
  unit,
  variant,
  height = 180,
  formatter = defaultFormatter,
}: TimeSeriesChartProps) {
  const { width: screenWidth } = useWindowDimensions();
  const systemScheme = useColorScheme();
  const { mode } = useTheme();
  const palette = CHART_PALETTES[
    mode === "system" ? (systemScheme ?? "light") : mode
  ];
  const width = Math.max(240, Math.min(600, screenWidth - 64));
  const geometry = buildTimeSeriesGeometry(data, width, height);
  const accessibilityLabel = buildTimeSeriesAccessibilityLabel(
    data,
    unit,
    formatter,
  );
  const gradientId = `time-series-${useId().replace(/:/g, "")}`;

  if (!data.length) {
    return (
      <Box accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
        <Text size="sm" className="py-6 text-center text-muted-foreground">
          No chart data
        </Text>
      </Box>
    );
  }

  return (
    <Box
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      className="w-full"
    >
      <Svg
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={palette.primary} stopOpacity={0.22} />
            <Stop offset="100%" stopColor={palette.primary} stopOpacity={0.02} />
          </LinearGradient>
        </Defs>

        {geometry.yTicks.map((tick) => (
          <React.Fragment key={tick.y}>
            <Line
              x1={geometry.plot.left}
              y1={tick.y}
              x2={geometry.plot.right}
              y2={tick.y}
              stroke={palette.grid}
              strokeWidth={1}
              opacity={0.3}
            />
            <SvgText
              x={geometry.plot.left - 6}
              y={tick.y + 3}
              fill={palette.axis}
              fontSize={10}
              textAnchor="end"
            >
              {formatter(tick.value)}
            </SvgText>
          </React.Fragment>
        ))}

        {variant === "area" ? (
          <Path d={geometry.areaPath} fill={`url(#${gradientId})`} />
        ) : null}
        <Path
          d={geometry.path}
          fill="none"
          stroke={palette.stroke}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {geometry.points.map((point) => (
          <Circle
            key={`${point.label}-${point.x}`}
            cx={point.x}
            cy={point.y}
            r={3}
            fill={palette.primary}
            stroke={palette.pointStroke}
            strokeWidth={1.5}
          />
        ))}
        {geometry.points.map((point, index) => (
          <SvgText
            key={point.label}
            x={point.x}
            y={height - 7}
            fill={palette.axis}
            fontSize={10}
            textAnchor={index === 0 ? "start" : index === geometry.points.length - 1 ? "end" : "middle"}
          >
            {point.label}
          </SvgText>
        ))}
      </Svg>
    </Box>
  );
}
