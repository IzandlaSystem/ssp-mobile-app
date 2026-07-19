import React from "react";
import { router } from "expo-router";
import {
  Settings,
  Route,
  Gauge,
  Flame,
  Zap,
  TrendingUp,
  Users,
  CalendarClock,
} from "lucide-react-native";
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
  MOCK_TARGETS,
  MOCK_TEAM_METRICS,
  MOCK_NEXT_SESSION,
  MOCK_COACH_POWER_SCORE,
  MOCK_PLAYERS,
} from "../../../components/dashboard";

// Lucide icons for the "Team metrics" grid — aligned with MOCK_TEAM_METRICS order.
const TEAM_METRIC_ICONS: LucideIcon[] = [
  Route, // Total Distance
  Gauge, // Top Speed
  Flame, // Sprints
  Zap, // Max Acceleration
  TrendingUp, // Training Load
  Users, // Active Players
];

// Active Players is derived from the roster, not hardcoded, so it stays
// consistent with the Squad summary strip (Phase 8 data hygiene). Roster size
// (16) lives on the Team detail screen; "active" = players not resting.
const ACTIVE_PLAYERS = MOCK_PLAYERS.filter((p) => p.status === "active").length;

export default function CoachHomeScreen() {
  return (
    <DashboardScreen
      edges={["top"]}
      header={
        <ScreenHeader
          title="Good morning, Coach"
          subtitle="Izandla Academy"
          rightIcon={Settings}
          onRight={() => router.push("/(coach)/(tabs)/profile")}
          rightAccessibilityLabel="Settings"
        />
      }
    >
      <VStack className="gap-6 pt-2">
        {/* 1. Power Score */}
        <FadeIn delay={0.0}>
          <Box className="items-center">
            <PowerScoreRing
              score={MOCK_COACH_POWER_SCORE.score}
              delta={MOCK_COACH_POWER_SCORE.delta}
            />
          </Box>
        </FadeIn>

        {/* 2. Weekly targets — 2×2 grid */}
        <FadeIn delay={0.08}>
          <VStack className="gap-3">
            <HStack className="gap-3">
              <Box className="flex-1">
                <TargetProgressCard
                  label={MOCK_TARGETS[0].label}
                  value={MOCK_TARGETS[0].value}
                  target={MOCK_TARGETS[0].target}
                  unit={MOCK_TARGETS[0].unit}
                  delta={MOCK_TARGETS[0].delta}
                />
              </Box>
              <Box className="flex-1">
                <TargetProgressCard
                  label={MOCK_TARGETS[1].label}
                  value={MOCK_TARGETS[1].value}
                  target={MOCK_TARGETS[1].target}
                  unit={MOCK_TARGETS[1].unit}
                  delta={MOCK_TARGETS[1].delta}
                />
              </Box>
            </HStack>
            <HStack className="gap-3">
              <Box className="flex-1">
                <TargetProgressCard
                  label={MOCK_TARGETS[2].label}
                  value={MOCK_TARGETS[2].value}
                  target={MOCK_TARGETS[2].target}
                  unit={MOCK_TARGETS[2].unit}
                  delta={MOCK_TARGETS[2].delta}
                />
              </Box>
              <Box className="flex-1">
                <TargetProgressCard
                  label={MOCK_TARGETS[3].label}
                  value={MOCK_TARGETS[3].value}
                  target={MOCK_TARGETS[3].target}
                  unit={MOCK_TARGETS[3].unit}
                  delta={MOCK_TARGETS[3].delta}
                />
              </Box>
            </HStack>
          </VStack>
        </FadeIn>

        {/* 3. Team metrics section header */}
        <FadeIn delay={0.16}>
          <SectionHeader title="Team metrics" />
        </FadeIn>

        {/* 4. Team metrics — 2-column grid of StatCards */}
        <FadeIn delay={0.24}>
          <VStack className="gap-3">
            {Array.from({ length: Math.ceil(MOCK_TEAM_METRICS.length / 2) }).map(
              (_, rowIndex) => (
                <HStack key={rowIndex} className="gap-3">
                  {[0, 1].map((colIndex) => {
                    const i = rowIndex * 2 + colIndex;
                    const stat = MOCK_TEAM_METRICS[i];
                    if (!stat) return <Box key={colIndex} className="flex-1" />;
                    // Active Players: derive from the roster instead of the
                    // mock's static "16" (roster vs. currently-active split).
                    const isPlayers = stat.label === "Active Players";
                    return (
                      <Box key={colIndex} className="flex-1">
                        <StatCard
                          label={stat.label}
                          value={isPlayers ? String(ACTIVE_PLAYERS) : stat.value}
                          unit={stat.unit}
                          delta={stat.delta}
                          deltaDirection={stat.deltaDirection}
                          icon={TEAM_METRIC_ICONS[i] ?? TrendingUp}
                        />
                      </Box>
                    );
                  })}
                </HStack>
              ),
            )}
          </VStack>
        </FadeIn>

        {/* 5. Next session card */}
        <FadeIn delay={0.32}>
          <Card className="rounded-2xl p-4">
            <VStack className="gap-3">
              <HStack className="items-center justify-between">
                <Heading size="sm" className="text-foreground">
                  Next session
                </Heading>
                <Box className="h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                  <Icon as={CalendarClock} size="sm" className="text-primary" />
                </Box>
              </HStack>
              <HStack className="items-center gap-3">
                <Icon as={CalendarClock} size="sm" className="text-muted-foreground" />
                <Text size="sm" className="text-foreground">
                  {MOCK_NEXT_SESSION.when}
                </Text>
              </HStack>
              <HStack className="items-center gap-3">
                <Icon as={Flame} size="sm" className="text-muted-foreground" />
                <Text size="sm" className="text-foreground">
                  {MOCK_NEXT_SESSION.focus}
                </Text>
              </HStack>
              <HStack className="items-center gap-3">
                <Icon as={Users} size="sm" className="text-muted-foreground" />
                <Text size="sm" className="text-foreground">
                  {MOCK_NEXT_SESSION.squadCount} players
                </Text>
              </HStack>
            </VStack>
          </Card>
        </FadeIn>
      </VStack>
    </DashboardScreen>
  );
}
