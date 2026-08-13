import React from "react";
import { router } from "expo-router";
import { CalendarClock, Flame, UserRound, Users } from "lucide-react-native";

import { Box } from "@/components/ui/box";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import { FadeIn } from "../../../components/get-started/motion";
import {
  DashboardScreen,
  DASHBOARD_MAX_FONT_SIZE_MULTIPLIER,
  DeviceReadinessCard,
  GoalProgressList,
  MetricStrip,
  MOCK_COACH_POWER_SCORE,
  MOCK_NEXT_SESSION,
  MOCK_PLAYERS,
  MOCK_TARGETS,
  PerformanceSummaryCard,
  ScreenHeader,
} from "../../../components/dashboard";
import {
  selectDeviceReadiness,
  useDeviceDemo,
} from "../../../features/devices";

import { useApiMe } from "../../../hooks/use-api-me";
import { supabase } from "../../../lib/supabase";
import type { User } from "@supabase/supabase-js";

const ACTIVE_PLAYERS = MOCK_PLAYERS.filter(
  (player) => player.status === "active",
).length;
const ATTENTION_PLAYERS = MOCK_PLAYERS.filter(
  (player) => player.status === "resting",
).length;
const AVERAGE_WEEKLY_LOAD = Math.round(
  MOCK_PLAYERS.reduce((total, player) => total + player.weeklyLoad, 0) /
    MOCK_PLAYERS.length,
);

const TEAM_HEALTH = [
  {
    id: "average-load",
    label: "Average weekly load",
    value: AVERAGE_WEEKLY_LOAD.toLocaleString("en-US"),
    unit: "AU",
  },
  {
    id: "attention",
    label: "Need attention",
    value: String(ATTENTION_PLAYERS),
    unit: ATTENTION_PLAYERS === 1 ? "player resting" : "players resting",
  },
];

const WEEKLY_GOALS = MOCK_TARGETS.map(({ label, value, target, unit }) => ({
  id: label.toLowerCase().replaceAll(" ", "-"),
  label,
  value,
  target,
  unit,
}));

export default function CoachHomeScreen() {
  const { devices } = useDeviceDemo();
  const readiness = selectDeviceReadiness(devices);
  const profile = useApiMe();
  const [user, setUser] = React.useState<User | null>(null);

  React.useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) setUser(data.user);
    });
  }, []);

  const rawName = profile.data?.full_name || user?.user_metadata?.full_name || "";
  const firstName = rawName ? rawName.trim().split(/\s+/)[0] : "Coach";

  return (
    <DashboardScreen
      edges={["top"]}
      header={
        <ScreenHeader
          showLogo
          title={`Hi, ${firstName}`}
          subtitle="Izandla Academy"
          rightIcon={UserRound}
          onRight={() => router.push("/(coach)/(tabs)/profile")}
          rightAccessibilityLabel="Open Profile"
        />
      }
    >
      <VStack space="xl" className="pt-2">
        <FadeIn>
          <PerformanceSummaryCard
            label="Team performance"
            score={MOCK_COACH_POWER_SCORE.score}
            delta={Number(MOCK_COACH_POWER_SCORE.delta)}
            status="On track"
            supportingMetric={{
              label: "Active players",
              value: String(ACTIVE_PLAYERS),
            }}
          />
        </FadeIn>

        <FadeIn delay={0.04}>
          <DeviceReadinessCard
            title="Organisation device readiness"
            readiness={readiness}
            onPress={() => router.push("/(coach)/device")}
          />
        </FadeIn>

        <FadeIn delay={0.08}>
          <Card
            accessible
            accessibilityLabel={`Next session. ${MOCK_NEXT_SESSION.when}. ${MOCK_NEXT_SESSION.focus}. ${MOCK_NEXT_SESSION.squadCount} players expected.`}
            accessibilityRole="summary"
            className="rounded-2xl border-primary/30 bg-primary/5 p-5"
          >
            <VStack space="lg">
              <HStack space="md" className="items-center">
                <Box className="h-11 w-11 items-center justify-center rounded-xl bg-primary/15">
                  <Icon as={CalendarClock} size="lg" className="text-primary" />
                </Box>
                <VStack space="xs" className="min-w-0 flex-1">
                  <Text
                    size="xs"
                    bold
                    maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
                    className="text-primary"
                  >
                    UP NEXT
                  </Text>
                  <Heading
                    size="lg"
                    maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
                    className="text-foreground"
                  >
                    Next session
                  </Heading>
                </VStack>
              </HStack>

              <VStack space="md">
                <HStack space="md" className="items-start">
                  <Icon
                    as={CalendarClock}
                    size="sm"
                    className="mt-0.5 text-muted-foreground"
                  />
                  <Text
                    size="md"
                    bold
                    maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
                    className="min-w-0 flex-1 text-foreground"
                  >
                    {MOCK_NEXT_SESSION.when}
                  </Text>
                </HStack>
                <HStack space="md" className="items-start">
                  <Icon as={Flame} size="sm" className="mt-0.5 text-muted-foreground" />
                  <Text
                    size="sm"
                    maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
                    className="min-w-0 flex-1 text-foreground"
                  >
                    {MOCK_NEXT_SESSION.focus}
                  </Text>
                </HStack>
                <HStack space="md" className="items-start">
                  <Icon
                    as={Users}
                    size="sm"
                    className="mt-0.5 text-muted-foreground"
                  />
                  <Text
                    size="sm"
                    maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
                    className="min-w-0 flex-1 text-foreground"
                  >
                    {MOCK_NEXT_SESSION.squadCount} players expected
                  </Text>
                </HStack>
              </VStack>
            </VStack>
          </Card>
        </FadeIn>

        <FadeIn delay={0.12}>
          <GoalProgressList items={WEEKLY_GOALS} />
        </FadeIn>

        <FadeIn delay={0.16}>
          <VStack space="sm">
            <Heading
              size="md"
              maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
              className="text-foreground"
            >
              Team health
            </Heading>
            <MetricStrip items={TEAM_HEALTH} />
          </VStack>
        </FadeIn>
      </VStack>
    </DashboardScreen>
  );
}
