import React from "react";
import { useColorScheme } from "react-native";
import { Svg, Circle } from "react-native-svg";

import { Box } from "@/components/ui/box";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { VStack } from "@/components/ui/vstack";
import { TrendingUpDown } from "lucide-react-native";

import { finiteOrZero } from "./dashboard-helpers";
import { SEMANTIC_COLORS, useTheme } from "../../theme";

type PowerScoreRingProps = {
  score: number; // 0–100
  size?: number;
  label?: string;
  /** Delta vs last week, e.g. "+4". When omitted, no badge is rendered. */
  delta?: string;
};

/**
 * Circular score gauge for compact contexts outside the Home summary. SVG
 * strokes resolve from the same semantic palette as Gluestack surfaces.
 */
export function PowerScoreRing({
  score,
  size = 160,
  label = "SSP Power Score",
  delta,
}: PowerScoreRingProps) {
  const { mode } = useTheme();
  const systemScheme = useColorScheme();
  const resolvedScheme =
    (mode === "system" ? systemScheme || "light" : mode) === "dark"
      ? "dark"
      : "light";
  const colors = SEMANTIC_COLORS[resolvedScheme];
  const compact = size < 128;
  const stroke = compact ? 10 : 12;
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, finiteOrZero(score)));
  const arcLen = (clamped / 100) * circ;

  return (
    <VStack space="sm" className="items-center">
      <Box
        accessible
        accessibilityLabel={`${label}, ${Math.round(clamped)} out of 100`}
        accessibilityRole="image"
        style={{ width: size, height: size }}
      >
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Circle
            cx={cx}
            cy={cy}
            r={r}
            stroke={colors.border}
            strokeWidth={stroke}
            fill="none"
          />
          <Circle
            cx={cx}
            cy={cy}
            r={r}
            stroke={colors.primary}
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={`${arcLen} ${circ - arcLen}`}
            // Rotate so the arc starts at 12 o'clock.
            strokeLinecap="round"
            transform={`rotate(-90 ${cx} ${cy})`}
          />
        </Svg>
        <Box
          style={{
            position: "absolute",
            inset: 0,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <VStack className="items-center">
            <Heading size={compact ? "xl" : "3xl"} className="text-foreground">
              {Math.round(clamped)}
            </Heading>
            <Text size={compact ? "2xs" : "xs"} className="text-muted-foreground">
              {label}
            </Text>
          </VStack>
        </Box>
      </Box>
      {delta ? (
        <Badge variant="outline">
          <BadgeIcon as={TrendingUpDown} className="mr-1 text-primary" />
          <BadgeText className="text-primary">{delta} vs last week</BadgeText>
        </Badge>
      ) : null}
    </VStack>
  );
}
