import React, { useId, useMemo } from "react";
import { useColorScheme } from "react-native";
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

import { Card } from "@/components/ui/card";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { SEMANTIC_COLORS, useTheme } from "../../theme";

import {
  buildDensityInsight,
  buildHeatmapAccessibilityLabel,
  prepareDensityKernels,
  type DensityBand,
} from "./heatmap-density";
import type { MockTrainingSession } from "./session-history";

function innerStops(
  band: DensityBand,
  colors: { primary: string; destructive: string },
) {
  if (band === "peak") {
    return {
      core: colors.destructive,
      inner: colors.destructive,
      middle: colors.primary,
    };
  }
  if (band === "high") {
    return {
      core: colors.destructive,
      inner: colors.primary,
      middle: colors.primary,
    };
  }
  return {
    core: colors.primary,
    inner: colors.primary,
    middle: colors.primary,
  };
}

function PitchMarkings({ color }: { color: string }) {
  return (
    <G
      fill="none"
      stroke={color}
      strokeWidth="0.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="0.72"
    >
      <Rect x="1" y="1" width="98" height="62" rx="2" />
      <Line x1="50" y1="1" x2="50" y2="63" />
      <Circle cx="50" cy="32" r="8" />
      <Circle cx="50" cy="32" r="0.8" fill={color} stroke="none" />
      <Rect x="1" y="14" width="16" height="36" />
      <Rect x="83" y="14" width="16" height="36" />
      <Rect x="1" y="22" width="6" height="20" />
      <Rect x="93" y="22" width="6" height="20" />
      <Circle cx="11" cy="32" r="0.65" fill={color} stroke="none" />
      <Circle cx="89" cy="32" r="0.65" fill={color} stroke="none" />
      <Path d="M 17 25 A 8 8 0 0 1 17 39" />
      <Path d="M 83 25 A 8 8 0 0 0 83 39" />
      <Path d="M 1 5 A 4 4 0 0 0 5 1" />
      <Path d="M 95 1 A 4 4 0 0 0 99 5" />
      <Path d="M 99 59 A 4 4 0 0 0 95 63" />
      <Path d="M 5 63 A 4 4 0 0 0 1 59" />
    </G>
  );
}

export function FootballPitchHeatmap({
  session,
}: {
  session: MockTrainingSession;
}) {
  const svgId = useId().replace(/:/g, "");
  const systemScheme = useColorScheme();
  const { mode } = useTheme();
  const resolvedScheme =
    mode === "system" ? (systemScheme === "dark" ? "dark" : "light") : mode;
  const colors = SEMANTIC_COLORS[resolvedScheme];
  const kernels = useMemo(
    () => prepareDensityKernels(session.gpsPoints),
    [session.gpsPoints],
  );
  const accessibilityLabel = useMemo(
    () => buildHeatmapAccessibilityLabel(session.name, kernels),
    [kernels, session.name],
  );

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

        {kernels.length === 0 ? (
          <VStack className="h-[220px] items-center justify-center rounded-xl bg-muted/40 px-6">
            <Text bold className="text-foreground">
              GPS density unavailable
            </Text>
            <Text size="sm" className="mt-1 text-center text-muted-foreground">
              This session does not contain usable pitch coordinates.
            </Text>
          </VStack>
        ) : (
          <Svg
            width="100%"
            height={220}
            viewBox="0 0 100 64"
            accessible
            accessibilityRole="image"
            accessibilityLabel={accessibilityLabel}
          >
            <Defs>
              <ClipPath id={`${svgId}-pitch-clip`}>
                <Rect x="1" y="1" width="98" height="62" rx="2" />
              </ClipPath>
              {kernels.map((kernel, index) => {
                const stops = innerStops(kernel.band, colors);
                return (
                  <RadialGradient
                    key={`gradient-${session.id}-${index}`}
                    id={`${svgId}-density-${index}`}
                    cx="50%"
                    cy="50%"
                    r="50%"
                  >
                    <Stop
                      offset="0%"
                      stopColor={stops.core}
                      stopOpacity={kernel.opacity}
                    />
                    <Stop
                      offset="20%"
                      stopColor={stops.inner}
                      stopOpacity={kernel.opacity * 0.92}
                    />
                    <Stop
                      offset="45%"
                      stopColor={stops.middle}
                      stopOpacity={kernel.opacity * 0.78}
                    />
                    <Stop
                      offset="72%"
                      stopColor={colors.primary}
                      stopOpacity={kernel.opacity * 0.5}
                    />
                    <Stop
                      offset="88%"
                      stopColor={colors.primary}
                      stopOpacity={kernel.opacity * 0.24}
                    />
                    <Stop offset="100%" stopColor={colors.primary} stopOpacity="0" />
                  </RadialGradient>
                );
              })}
            </Defs>

            <G clipPath={`url(#${svgId}-pitch-clip)`}>
              <Rect x="1" y="1" width="98" height="62" fill={colors.background} />
              {kernels.map((kernel, index) => (
                <Ellipse
                  key={`kernel-${session.id}-${index}`}
                  cx={1 + kernel.x * 98}
                  cy={1 + kernel.y * 62}
                  rx={kernel.radius}
                  ry={kernel.radius * 0.72}
                  fill={`url(#${svgId}-density-${index})`}
                />
              ))}
            </G>
            <PitchMarkings color={colors.mutedForeground} />
          </Svg>
        )}

        <Text size="sm" className="text-foreground">
          {buildDensityInsight(kernels)}
        </Text>

        <HStack
          space="sm"
          className="items-center"
          accessible
          accessibilityLabel="Heat intensity legend from lower density to peak density"
        >
          <Text size="xs" className="text-muted-foreground">
            Lower density
          </Text>
          <HStack className="h-2 flex-1 overflow-hidden rounded-full">
            <Svg width="100%" height={8} viewBox="0 0 100 8">
              <Defs>
                <LinearGradient
                  id={`${svgId}-density-legend`}
                  x1="0"
                  y1="0"
                  x2="1"
                  y2="0"
                >
                  <Stop offset="0%" stopColor={colors.primary} />
                  <Stop offset="100%" stopColor={colors.destructive} />
                </LinearGradient>
              </Defs>
              <Rect
                x="0"
                y="0"
                width="100"
                height="8"
                rx="4"
                fill={`url(#${svgId}-density-legend)`}
              />
            </Svg>
          </HStack>
          <Text size="xs" className="text-muted-foreground">
            Peak density
          </Text>
        </HStack>
      </VStack>
    </Card>
  );
}
