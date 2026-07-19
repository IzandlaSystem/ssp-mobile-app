import React, { useId, useMemo } from "react";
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

import {
  buildDensityInsight,
  buildHeatmapAccessibilityLabel,
  prepareDensityKernels,
  type DensityBand,
} from "./heatmap-density";
import type { MockTrainingSession } from "./session-history";

const HEAT = {
  cyan: "#22D3EE",
  green: "#22C55E",
  yellow: "#FACC15",
  orange: "#F97316",
  red: "#EF4444",
  peak: "#FEF3C7",
};
const PITCH = {
  field: "#0C4A2A",
  stripe: "#145C36",
  marking: "#F8FAFC",
};

function innerStops(band: DensityBand) {
  if (band === "peak") {
    return { core: HEAT.peak, inner: HEAT.red, middle: HEAT.orange };
  }
  if (band === "high") {
    return { core: HEAT.red, inner: HEAT.orange, middle: HEAT.yellow };
  }
  if (band === "moderate") {
    return { core: HEAT.yellow, inner: HEAT.green, middle: HEAT.green };
  }
  return { core: HEAT.green, inner: HEAT.green, middle: HEAT.cyan };
}

function PitchMarkings() {
  return (
    <G fill="none" stroke={PITCH.marking} strokeWidth="0.7" opacity="0.94">
      <Rect x="1" y="1" width="98" height="62" rx="2" />
      <Line x1="50" y1="1" x2="50" y2="63" />
      <Circle cx="50" cy="32" r="8" />
      <Circle cx="50" cy="32" r="0.8" fill={PITCH.marking} stroke="none" />
      <Rect x="1" y="14" width="16" height="36" />
      <Rect x="83" y="14" width="16" height="36" />
      <Rect x="1" y="22" width="6" height="20" />
      <Rect x="93" y="22" width="6" height="20" />
      <Circle cx="11" cy="32" r="0.65" fill={PITCH.marking} stroke="none" />
      <Circle cx="89" cy="32" r="0.65" fill={PITCH.marking} stroke="none" />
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
                const colors = innerStops(kernel.band);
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
                      stopColor={colors.core}
                      stopOpacity={kernel.opacity}
                    />
                    <Stop
                      offset="24%"
                      stopColor={colors.inner}
                      stopOpacity={kernel.opacity * 0.9}
                    />
                    <Stop
                      offset="48%"
                      stopColor={colors.middle}
                      stopOpacity={kernel.opacity * 0.72}
                    />
                    <Stop
                      offset="72%"
                      stopColor={HEAT.green}
                      stopOpacity={kernel.opacity * 0.44}
                    />
                    <Stop
                      offset="88%"
                      stopColor={HEAT.cyan}
                      stopOpacity={kernel.opacity * 0.26}
                    />
                    <Stop offset="100%" stopColor={HEAT.cyan} stopOpacity="0" />
                  </RadialGradient>
                );
              })}
            </Defs>

            <G clipPath={`url(#${svgId}-pitch-clip)`}>
              <Rect x="1" y="1" width="98" height="62" fill={PITCH.field} />
              {[1, 21, 41, 61, 81].map((x) => (
                <Rect
                  key={`stripe-${x}`}
                  x={x}
                  y="1"
                  width="10"
                  height="62"
                  fill={PITCH.stripe}
                  opacity="0.42"
                />
              ))}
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
            <PitchMarkings />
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
                  <Stop offset="0%" stopColor={HEAT.cyan} />
                  <Stop offset="25%" stopColor={HEAT.green} />
                  <Stop offset="50%" stopColor={HEAT.yellow} />
                  <Stop offset="75%" stopColor={HEAT.orange} />
                  <Stop offset="100%" stopColor={HEAT.red} />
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
