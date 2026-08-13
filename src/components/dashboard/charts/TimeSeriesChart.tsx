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
import { SEMANTIC_COLORS, useTheme } from "../../../theme";

import {
  buildLatestComparisonLabel,
  buildTimeSeriesAccessibilityLabel,
  buildTimeSeriesGeometry,
  type TimeSeriesDatum,
} from "./time-series-geometry";

type TimeSeriesChartProps = {
  data: TimeSeriesDatum[];
  unit: string;
  variant: "line" | "area";
  rangeLabel?: string;
  height?: number;
  formatter?: (value: number) => string;
};

const defaultFormatter = (value: number) =>
  Number.isInteger(value) ? String(value) : value.toFixed(1);

export function TimeSeriesChart({
  data,
  unit,
  variant,
  rangeLabel,
  height = 180,
  formatter = defaultFormatter,
}: TimeSeriesChartProps) {
  const { width: screenWidth } = useWindowDimensions();
  const systemScheme = useColorScheme();
  const { mode } = useTheme();
  const resolvedScheme =
    mode === "system" ? (systemScheme === "dark" ? "dark" : "light") : mode;
  const colors = SEMANTIC_COLORS[resolvedScheme];
  const width = Math.max(240, Math.min(600, screenWidth - 64));
  const geometry = buildTimeSeriesGeometry(data, width, height);
  const accessibilityLabel = buildTimeSeriesAccessibilityLabel(
    data,
    unit,
    formatter,
    rangeLabel,
  );
  const comparisonLabel = buildLatestComparisonLabel(data, unit, formatter);
  const gradientId = `time-series-${useId().replace(/:/g, "")}`;

  if (!data.length) {
    return (
      <Box accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
        <Text size="sm" className="py-6 text-center text-muted-foreground">
          No chart data
        </Text>
        <Text size="xs" className="text-center text-muted-foreground">
          {comparisonLabel}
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
            <Stop offset="0%" stopColor={colors.primary} stopOpacity={0.22} />
            <Stop offset="100%" stopColor={colors.primary} stopOpacity={0.02} />
          </LinearGradient>
        </Defs>

        {geometry.yTicks.map((tick) => (
          <React.Fragment key={tick.y}>
            <Line
              x1={geometry.plot.left}
              y1={tick.y}
              x2={geometry.plot.right}
              y2={tick.y}
              stroke={colors.border}
              strokeWidth={1}
              opacity={0.3}
            />
            <SvgText
              x={geometry.plot.left - 6}
              y={tick.y + 3}
              fill={colors.mutedForeground}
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
          stroke={colors.primary}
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
            fill={colors.primary}
            stroke={colors.card}
            strokeWidth={1.5}
          />
        ))}
        {geometry.points.map((point, index) => (
          <SvgText
            key={point.label}
            x={point.x}
            y={height - 7}
            fill={colors.mutedForeground}
            fontSize={10}
            textAnchor={index === 0 ? "start" : index === geometry.points.length - 1 ? "end" : "middle"}
          >
            {point.label}
          </SvgText>
        ))}
      </Svg>
      <Text size="xs" className="text-muted-foreground">
        {comparisonLabel}
      </Text>
    </Box>
  );
}
