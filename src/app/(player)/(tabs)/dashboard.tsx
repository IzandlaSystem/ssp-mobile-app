import React from "react";
import { Route, Gauge, TrendingUp, Zap, Flame, Clock, CalendarClock } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";

import { Box } from "@/components/ui/box";
import { Card } from "@/components/ui/card";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";

import { FadeIn } from "../../../components/get-started/motion";
import {
  DashboardScreen,
  ScreenHeader,
  PowerScoreRing,
  TargetProgressCard,
  StatCard,
  SectionHeader,
  MOCK_PLAYER_TARGETS,
  MOCK_PLAYER_METRICS,
  MOCK_PLAYER_POWER_SCORE,
  MOCK_PLAYER_PROFILE,
  MOCK_TODAY_PLAN,
} from "../../../components/dashboard";

// Lucide icons for the "Your metrics" grid — aligned with MOCK_PLAYER_METRICS order.
const PLAYER_METRIC_ICONS: LucideIcon[] = [
  Route, // Distance
  Gauge, // Top Speed
  TrendingUp, // Training Load
  Zap, // Avg Intensity
  Flame, // Calories
  Clock, // Active Time
];

export default function PlayerDashboardScreen() {
  return (
    <DashboardScreen
      edges={["top"]}
      header={
        <ScreenHeader
          title={`Hi, ${MOCK_PLAYER_PROFILE.name.split(" ")[0]}`}
          subtitle={MOCK_PLAYER_PROFILE.team}
        />
      }
    >
      <VStack className="gap-6 pt-2">
        {/* 1. Power Score */}
        <FadeIn delay={0.08}>
          <Box className="items-center">
            <PowerScoreRing
              score={MOCK_PLAYER_POWER_SCORE.score}
              delta={MOCK_PLAYER_POWER_SCORE.delta}
              label="Your power score"
            />
          </Box>
        </FadeIn>

        {/* 2. Personal targets — 2×2 grid */}
        <FadeIn delay={0.16}>
          <VStack className="gap-3">
            <HStack className="gap-3">
              <Box className="flex-1">
                <TargetProgressCard
                  label={MOCK_PLAYER_TARGETS[0].label}
                  value={MOCK_PLAYER_TARGETS[0].value}
                  target={MOCK_PLAYER_TARGETS[0].target}
                  unit={MOCK_PLAYER_TARGETS[0].unit}
                  delta={MOCK_PLAYER_TARGETS[0].delta}
                />
              </Box>
              <Box className="flex-1">
                <TargetProgressCard
                  label={MOCK_PLAYER_TARGETS[1].label}
                  value={MOCK_PLAYER_TARGETS[1].value}
                  target={MOCK_PLAYER_TARGETS[1].target}
                  unit={MOCK_PLAYER_TARGETS[1].unit}
                  delta={MOCK_PLAYER_TARGETS[1].delta}
                />
              </Box>
            </HStack>
            <HStack className="gap-3">
              <Box className="flex-1">
                <TargetProgressCard
                  label={MOCK_PLAYER_TARGETS[2].label}
                  value={MOCK_PLAYER_TARGETS[2].value}
                  target={MOCK_PLAYER_TARGETS[2].target}
                  unit={MOCK_PLAYER_TARGETS[2].unit}
                  delta={MOCK_PLAYER_TARGETS[2].delta}
                />
              </Box>
              <Box className="flex-1">
                <TargetProgressCard
                  label={MOCK_PLAYER_TARGETS[3].label}
                  value={MOCK_PLAYER_TARGETS[3].value}
                  target={MOCK_PLAYER_TARGETS[3].target}
                  unit={MOCK_PLAYER_TARGETS[3].unit}
                  delta={MOCK_PLAYER_TARGETS[3].delta}
                />
              </Box>
            </HStack>
          </VStack>
        </FadeIn>

        {/* 3. "Your metrics" section header + 2-column StatCard grid */}
        <FadeIn delay={0.24}>
          <VStack className="gap-3">
            <SectionHeader title="Your metrics" />
            {Array.from({
              length: Math.ceil(MOCK_PLAYER_METRICS.length / 2),
            }).map((_, rowIndex) => (
              <HStack key={rowIndex} className="gap-3">
                {[0, 1].map((colIndex) => {
                  const i = rowIndex * 2 + colIndex;
                  const stat = MOCK_PLAYER_METRICS[i];
                  if (!stat) return <Box key={colIndex} className="flex-1" />;
                  return (
                    <Box key={colIndex} className="flex-1">
                      <StatCard
                        label={stat.label}
                        value={stat.value}
                        unit={stat.unit}
                        delta={stat.delta}
                        deltaDirection={stat.deltaDirection}
                        icon={PLAYER_METRIC_ICONS[i] ?? TrendingUp}
                      />
                    </Box>
                  );
                })}
              </HStack>
            ))}
          </VStack>
        </FadeIn>

        {/* 5. Today's plan card — mirrors Coach Home's "Next session" richness */}
        <FadeIn delay={0.32}>
          <Card className="rounded-2xl p-4">
            <VStack className="gap-3">
              <HStack className="items-center justify-between">
                <Heading size="sm" className="text-foreground">
                  {MOCK_TODAY_PLAN.title}
                </Heading>
                <Box className="h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                  <Icon as={CalendarClock} size="sm" className="text-primary" />
                </Box>
              </HStack>
              <HStack className="items-center gap-3">
                <Icon as={Clock} size="sm" className="text-muted-foreground" />
                <Text size="sm" className="text-foreground">
                  {MOCK_TODAY_PLAN.meta}
                </Text>
              </HStack>
              <HStack className="items-center gap-3">
                <Icon as={Flame} size="sm" className="text-muted-foreground" />
                <Text size="sm" className="text-foreground">
                  {MOCK_TODAY_PLAN.focus}
                </Text>
              </HStack>
            </VStack>
          </Card>
        </FadeIn>
      </VStack>
    </DashboardScreen>
  );
}
