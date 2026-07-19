import React from "react";
import { Svg, Circle } from "react-native-svg";

import { Box } from "@/components/ui/box";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import { Badge, BadgeText } from "@/components/ui/badge";
import { VStack } from "@/components/ui/vstack";

import { finiteOrZero } from "./dashboard-helpers";

const PRIMARY = "#22C55E";
// Slate-400 — reads as a muted ring track on both the light and dark palettes,
// so the gauge doesn't need to know the active theme.
const TRACK = "#94A3B8";

type PowerScoreRingProps = {
  score: number; // 0–100
  size?: number;
  label?: string;
  /** Delta vs last week, e.g. "+4". When omitted, no badge is rendered. */
  delta?: string;
};

/**
 * Circular SSP Power Score gauge. Background ring in muted, foreground arc in
 * primary (#22C55E) proportional to score/100. Center shows the big bold score
 * and a small label; an optional `delta` Badge sits below.
 */
export function PowerScoreRing({
  score,
  size = 160,
  label = "SSP Power Score",
  delta,
}: PowerScoreRingProps) {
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
            stroke={TRACK}
            strokeWidth={stroke}
            fill="none"
            opacity={0.35}
          />
          <Circle
            cx={cx}
            cy={cy}
            r={r}
            stroke={PRIMARY}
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
          <BadgeText className="text-primary">{delta} vs last week</BadgeText>
        </Badge>
      ) : null}
    </VStack>
  );
}
