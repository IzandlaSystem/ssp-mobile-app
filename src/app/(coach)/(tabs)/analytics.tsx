import React, { useState } from "react";

import { Box } from "@/components/ui/box";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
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
  SectionHeader,
  LeaderboardRow,
  AreaChartMock,
  LineChartMock,
  BarChartMock,
  MOCK_TRAINING_LOAD_7D,
  MOCK_INTENSITY_7D,
  MOCK_DISTANCE_7D,
  MOCK_WORKLOAD_ZONES,
  MOCK_LEADERBOARD,
} from "../../../components/dashboard";

type TimeRange = "day" | "week" | "month";

const TIME_RANGES: { value: TimeRange; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

export default function CoachAnalyticsScreen() {
  // Visual-only time-range switcher — the animated indicator moves but the
  // charts don't change (mock). Default Week per spec.
  const [range, setRange] = useState<TimeRange>("week");

  return (
    <DashboardScreen
      edges={["top"]}
      header={<ScreenHeader title="Analytics" subtitle="Team performance" />}
    >
      <VStack className="gap-6 pt-2">
        {/* 1. Time-range segmented control (mock) */}
        <FadeIn delay={0}>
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
        <FadeIn delay={0.08}>
          <ChartCard title="Training Load" rightMeta="Last 7 days">
            <AreaChartMock data={MOCK_TRAINING_LOAD_7D} />
          </ChartCard>
        </FadeIn>

        {/* 3. Avg Intensity + Daily Distance — 2-up line charts */}
        <FadeIn delay={0.16}>
          <HStack className="gap-3">
            <Box className="flex-1">
              <ChartCard title="Avg Intensity" rightMeta="%">
                <LineChartMock data={MOCK_INTENSITY_7D} />
              </ChartCard>
            </Box>
            <Box className="flex-1">
              <ChartCard title="Daily Distance" rightMeta="km">
                <LineChartMock data={MOCK_DISTANCE_7D} />
              </ChartCard>
            </Box>
          </HStack>
        </FadeIn>

        {/* 4. Workload distribution — horizontal bars */}
        <FadeIn delay={0.24}>
          <ChartCard title="Workload distribution" subtitle="Zone share of weekly load">
            <BarChartMock
              data={MOCK_WORKLOAD_ZONES}
              orientation="horizontal"
              sort="none"
            />
          </ChartCard>
        </FadeIn>

        {/* 5. Top performers — grouped leaderboard */}
        <FadeIn delay={0.32}>
          <VStack className="gap-3">
            <SectionHeader title="Top performers" />
            <VStack className="gap-4">
              {MOCK_LEADERBOARD.map((entry) => (
                <VStack key={entry.field} className="gap-1">
                  <Text size="xs" className="pl-1 uppercase text-muted-foreground">
                    {entry.field}
                  </Text>
                  <LeaderboardRow
                    rank={1}
                    field={entry.field}
                    name={entry.name}
                    value={entry.value}
                    unit={entry.unit}
                  />
                </VStack>
              ))}
            </VStack>
          </VStack>
        </FadeIn>
      </VStack>
    </DashboardScreen>
  );
}
