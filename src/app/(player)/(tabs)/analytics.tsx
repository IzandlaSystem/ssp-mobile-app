import React, { useState } from "react";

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
  TimeSeriesChart,
  BarChartMock,
  MOCK_PLAYER_ANALYTICS,
  MOCK_COACH_FEEDBACK,
  type TimeRange,
} from "../../../components/dashboard";

const TIME_RANGES: { value: TimeRange; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

export default function PlayerAnalyticsScreen() {
  const [range, setRange] = useState<TimeRange>("week");
  const analytics = MOCK_PLAYER_ANALYTICS[range];
  const latest = (series: { value: number }[]) => series.at(-1)?.value ?? 0;

  return (
    <DashboardScreen
      edges={["top"]}
      header={<ScreenHeader title="Analytics" subtitle="Your performance" />}
    >
      <VStack className="gap-6 pt-2">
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

        <FadeIn delay={0.16}>
          <ChartCard
            title="Training Load"
            subtitle={`${analytics.meta} · Latest ${latest(analytics.trainingLoad).toLocaleString()} AU`}
            rightMeta="AU"
          >
            <TimeSeriesChart data={analytics.trainingLoad} unit="AU" variant="area" />
          </ChartCard>
        </FadeIn>

        <FadeIn delay={0.24}>
          <ChartCard
            title="Avg Intensity"
            subtitle={`${analytics.meta} · Latest ${latest(analytics.intensity)}%`}
            rightMeta="%"
          >
            <TimeSeriesChart data={analytics.intensity} unit="%" variant="line" />
          </ChartCard>
        </FadeIn>

        <FadeIn delay={0.28}>
          <ChartCard
            title="Daily Distance"
            subtitle={`${analytics.meta} · Latest ${latest(analytics.distance)} km`}
            rightMeta="km"
          >
            <TimeSeriesChart data={analytics.distance} unit="km" variant="line" />
          </ChartCard>
        </FadeIn>

        {/* 4. Workload distribution — ordinal zones, sort="none" */}
        <FadeIn delay={0.32}>
          <ChartCard
            title="Workload distribution"
            subtitle={`Zone share · ${analytics.meta}`}
          >
            <BarChartMock
              data={analytics.workloadZones}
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
