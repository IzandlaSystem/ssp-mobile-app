import React, { useState } from "react";

import { Box } from "@/components/ui/box";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Quote } from "lucide-react-native";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsTriggerText,
  TabsIndicator,
} from "@/components/ui/tabs";

import { FadeIn } from "../../../components/get-started/motion";
import {
  DashboardScreen,
  ScreenHeader,
  ChartCard,
  AreaChartMock,
  LineChartMock,
  BarChartMock,
  MOCK_PLAYER_TRAINING_LOAD_7D,
  MOCK_PLAYER_INTENSITY_7D,
  MOCK_PLAYER_DISTANCE_7D,
  MOCK_PLAYER_WORKLOAD_ZONES,
  MOCK_COACH_FEEDBACK,
} from "../../../components/dashboard";

type TimeRange = "day" | "week" | "month";

const TIME_RANGES: { value: TimeRange; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

export default function PlayerAnalyticsScreen() {
  // Visual-only time-range switcher — indicator moves, charts don't change.
  const [range, setRange] = useState<TimeRange>("week");

  return (
    <DashboardScreen
      edges={["top"]}
      header={<ScreenHeader title="Analytics" subtitle="Your performance" />}
    >
      <VStack className="gap-6 pt-2">
        {/* 1. Time-range segmented control (mock) */}
        <FadeIn delay={0.08}>
          <Tabs
            value={range}
            onValueChange={(v: string) => setRange(v as TimeRange)}
            accessibilityLabel="Time range"
          >
            <TabsList>
              <TabsIndicator />
              {TIME_RANGES.map((r) => (
                <TabsTrigger key={r.value} value={r.value} className="h-11">
                  <TabsTriggerText>{r.label}</TabsTriggerText>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </FadeIn>

        {/* 2. Training Load — area chart */}
        <FadeIn delay={0.16}>
          <ChartCard title="Training Load" rightMeta="Last 7 days">
            <AreaChartMock data={MOCK_PLAYER_TRAINING_LOAD_7D} />
          </ChartCard>
        </FadeIn>

        {/* 3. Avg Intensity + Daily Distance — 2-up line charts */}
        <FadeIn delay={0.24}>
          <HStack className="gap-3">
            <Box className="flex-1">
              <ChartCard title="Avg Intensity" rightMeta="%">
                <LineChartMock data={MOCK_PLAYER_INTENSITY_7D} />
              </ChartCard>
            </Box>
            <Box className="flex-1">
              <ChartCard title="Daily Distance" rightMeta="km">
                <LineChartMock data={MOCK_PLAYER_DISTANCE_7D} />
              </ChartCard>
            </Box>
          </HStack>
        </FadeIn>

        {/* 4. Workload distribution — ordinal zones, sort="none" */}
        <FadeIn delay={0.32}>
          <ChartCard
            title="Workload distribution"
            subtitle="Zone share of weekly load"
          >
            <BarChartMock
              data={MOCK_PLAYER_WORKLOAD_ZONES}
              orientation="horizontal"
              sort="none"
            />
          </ChartCard>
        </FadeIn>

        {/* 5. Coach feedback — mock note */}
        <FadeIn delay={0.4}>
          <Card className="rounded-2xl p-4">
            <HStack className="items-center gap-2 pb-2">
              <HStack className="h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                <Icon as={Quote} size="sm" className="text-primary" />
              </HStack>
              <Heading size="sm" className="text-foreground">
                Coach feedback
              </Heading>
            </HStack>
            <Text size="sm" className="text-foreground">
              {MOCK_COACH_FEEDBACK}
            </Text>
          </Card>
        </FadeIn>
      </VStack>
    </DashboardScreen>
  );
}
