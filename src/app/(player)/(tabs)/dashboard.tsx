import React from "react";
import { router } from "expo-router";
import { CalendarClock, Flame } from "lucide-react-native";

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
  DeviceReadinessCard,
  GoalProgressList,
  MetricStrip,
  MOCK_PLAYER_METRICS,
  MOCK_PLAYER_POWER_SCORE,
  MOCK_PLAYER_PROFILE,
  MOCK_PLAYER_TARGETS,
  MOCK_TODAY_PLAN,
  PerformanceSummaryCard,
  ScreenHeader,
} from "../../../components/dashboard";
import {
  selectDeviceReadiness,
  useDeviceDemo,
} from "../../../features/devices";

const WEEKLY_GOALS = MOCK_PLAYER_TARGETS.map(
  ({ label, value, target, unit }) => ({
    id: label.toLowerCase().replaceAll(" ", "-"),
    label,
    value,
    target,
    unit,
  }),
);

const PLAYER_METRICS = MOCK_PLAYER_METRICS.filter(({ label }) =>
  ["Top Speed", "Calories", "Active Time"].includes(label),
).map(({ label, value, unit }) => ({
  id: label.toLowerCase().replaceAll(" ", "-"),
  label,
  value,
  unit,
}));

export default function PlayerDashboardScreen() {
  const { devices } = useDeviceDemo();
  const readiness = selectDeviceReadiness(devices);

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
      <VStack space="xl" className="pt-2">
        <FadeIn>
          <PerformanceSummaryCard
            label="Personal performance"
            score={MOCK_PLAYER_POWER_SCORE.score}
            delta={Number(MOCK_PLAYER_POWER_SCORE.delta)}
            status="Weekly overview"
            supportingMetric={{
              label: "Weekly goals",
              value: `${WEEKLY_GOALS.length} tracked`,
            }}
          />
        </FadeIn>

        <FadeIn delay={0.04}>
          <DeviceReadinessCard
            title="Owned-device readiness"
            readiness={readiness}
            onPress={() => router.push("/(player)/device")}
          />
        </FadeIn>

        <FadeIn delay={0.08}>
          <Card
            accessible
            accessibilityLabel={`Today's Plan. ${MOCK_TODAY_PLAN.title}. ${MOCK_TODAY_PLAN.meta}. ${MOCK_TODAY_PLAN.focus}.`}
            accessibilityRole="summary"
            className="rounded-2xl border-primary/30 bg-primary/5 p-5"
          >
            <VStack space="lg">
              <HStack space="md" className="items-center">
                <Box className="h-11 w-11 items-center justify-center rounded-xl bg-primary/15">
                  <Icon as={CalendarClock} size="lg" className="text-primary" />
                </Box>
                <VStack space="xs" className="min-w-0 flex-1">
                  <Text size="xs" bold className="text-primary">
                    TODAY&apos;S PLAN
                  </Text>
                  <Heading size="lg" className="text-foreground">
                    {MOCK_TODAY_PLAN.title}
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
                  <Text size="sm" bold className="min-w-0 flex-1 text-foreground">
                    {MOCK_TODAY_PLAN.meta}
                  </Text>
                </HStack>
                <HStack space="md" className="items-start">
                  <Icon
                    as={Flame}
                    size="sm"
                    className="mt-0.5 text-muted-foreground"
                  />
                  <Text size="sm" className="min-w-0 flex-1 text-foreground">
                    {MOCK_TODAY_PLAN.focus}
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
            <Heading size="md" className="text-foreground">
              Personal metrics
            </Heading>
            <MetricStrip items={PLAYER_METRICS} />
          </VStack>
        </FadeIn>
      </VStack>
    </DashboardScreen>
  );
}
