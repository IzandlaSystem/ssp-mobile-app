import React from "react";
import Svg, { Circle, Line, Rect } from "react-native-svg";

import { Card } from "@/components/ui/card";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import {
  buildHeatmapAccessibilityLabel,
  type MockTrainingSession,
} from "./session-history";

// ponytail: react-native-svg cannot consume NativeWind semantic classes;
// these values mirror the existing primary, warning, and destructive tokens.
const HEAT = { low: "#22C55E", medium: "#F59E0B", high: "#EF4444" };
const PITCH = { field: "#166534", marking: "#FFFFFF" };

function heatColor(intensity: number) {
  return intensity >= 0.8
    ? HEAT.high
    : intensity >= 0.55
      ? HEAT.medium
      : HEAT.low;
}

export function FootballPitchHeatmap({
  session,
}: {
  session: MockTrainingSession;
}) {
  return (
    <Card className="rounded-2xl p-4">
      <VStack space="md">
        <VStack space="xs">
          <Text size="lg" bold className="text-foreground">
            GPS activity
          </Text>
          <Text size="sm" className="text-muted-foreground">
            Relative movement density across the pitch
          </Text>
        </VStack>
        <Svg
          width="100%"
          height={220}
          viewBox="0 0 100 64"
          accessible
          accessibilityRole="image"
          accessibilityLabel={buildHeatmapAccessibilityLabel(session)}
        >
          <Rect
            x="1"
            y="1"
            width="98"
            height="62"
            rx="2"
            fill={PITCH.field}
            stroke={PITCH.marking}
            strokeWidth="0.7"
          />
          <Line
            x1="50"
            y1="1"
            x2="50"
            y2="63"
            stroke={PITCH.marking}
            strokeWidth="0.7"
          />
          <Circle
            cx="50"
            cy="32"
            r="8"
            fill="none"
            stroke={PITCH.marking}
            strokeWidth="0.7"
          />
          <Circle cx="50" cy="32" r="0.8" fill={PITCH.marking} />
          <Rect
            x="1"
            y="15"
            width="16"
            height="34"
            fill="none"
            stroke={PITCH.marking}
            strokeWidth="0.7"
          />
          <Rect
            x="83"
            y="15"
            width="16"
            height="34"
            fill="none"
            stroke={PITCH.marking}
            strokeWidth="0.7"
          />
          <Rect
            x="1"
            y="23"
            width="6"
            height="18"
            fill="none"
            stroke={PITCH.marking}
            strokeWidth="0.7"
          />
          <Rect
            x="93"
            y="23"
            width="6"
            height="18"
            fill="none"
            stroke={PITCH.marking}
            strokeWidth="0.7"
          />
          {session.gpsPoints.map((point, index) => (
            <Circle
              key={`${session.id}-${index}`}
              cx={point.x * 100}
              cy={point.y * 64}
              r={3 + point.intensity * 8}
              fill={heatColor(point.intensity)}
              opacity={0.25 + point.intensity * 0.5}
            />
          ))}
        </Svg>
        <HStack
          space="sm"
          className="items-center justify-center"
          accessible
          accessibilityLabel="Heat intensity legend from low to high"
        >
          <Text size="xs" className="text-muted-foreground">
            Low
          </Text>
          <HStack className="h-2 w-8 rounded-full bg-primary/40" />
          <HStack className="h-2 w-8 rounded-full bg-primary" />
          <HStack className="h-2 w-8 rounded-full bg-destructive" />
          <Text size="xs" className="text-muted-foreground">
            High
          </Text>
        </HStack>
      </VStack>
    </Card>
  );
}
