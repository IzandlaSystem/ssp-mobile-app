import React, { useState } from "react";
import { router } from "expo-router";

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
  TimeSeriesChart,
  BarChartMock,
  MOCK_COACH_ANALYTICS,
  MOCK_LEADERBOARD,
  SessionHistorySection,
  type TimeRange,
} from "../../../components/dashboard";
import { useApiSessions } from "../../../hooks/use-api-sessions";

const TIME_RANGES: { value: TimeRange; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

export default function CoachAnalyticsScreen() {
  const [range, setRange] = useState<TimeRange>("week");
  const analytics = MOCK_COACH_ANALYTICS[range];
  const sessions = useApiSessions();
  const latest = (series: { value: number }[]) => series.at(-1)?.value ?? 0;

  return (
    <DashboardScreen
      edges={["top"]}
      header={<ScreenHeader title="Analytics" subtitle="Team performance" />}
    >
      <VStack className="gap-6 pt-2">
        <FadeIn delay={0}>
          <Tabs
            value={range}
            onValueChange={(v: string) => setRange(v as TimeRange)}
            accessibilityLabel="Time range"
          >
            <TabsList>
              <TabsIndicator />
              {TIME_RANGES.map((r) => (
                <TabsTrigger
                  key={r.value}
                  value={r.value}
                  accessibilityLabel={`${r.label} range`}
                  accessibilityState={{ selected: range === r.value }}
                  className="h-12 flex-1"
                >
                  <TabsTriggerText>{r.label}</TabsTriggerText>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </FadeIn>

        <FadeIn delay={0.08}>
          <ChartCard
            title="Training Load"
            subtitle={`${analytics.meta} · Latest ${latest(analytics.trainingLoad).toLocaleString()} AU`}
            rightMeta="AU"
          >
            <TimeSeriesChart
              data={analytics.trainingLoad}
              unit="AU"
              variant="area"
              rangeLabel={analytics.meta}
            />
          </ChartCard>
        </FadeIn>

        <FadeIn delay={0.16}>
          <ChartCard
            title="Avg Intensity"
            subtitle={`${analytics.meta} · Latest ${latest(analytics.intensity)}%`}
            rightMeta="%"
          >
            <TimeSeriesChart
              data={analytics.intensity}
              unit="%"
              variant="line"
              rangeLabel={analytics.meta}
            />
          </ChartCard>
        </FadeIn>

        <FadeIn delay={0.2}>
          <ChartCard
            title="Distance"
            subtitle={`${analytics.meta} · Latest ${latest(analytics.distance)} km`}
            rightMeta="km"
          >
            <TimeSeriesChart
              data={analytics.distance}
              unit="km"
              variant="line"
              rangeLabel={analytics.meta}
            />
          </ChartCard>
        </FadeIn>

        {/* 4. Workload distribution — horizontal bars */}
        <FadeIn delay={0.24}>
          <ChartCard title="Workload distribution" subtitle={`Zone share · ${analytics.meta}`}>
            <BarChartMock
              data={analytics.workloadZones}
              sort="none"
            />
          </ChartCard>
        </FadeIn>

        <FadeIn delay={0.32}>
          <SessionHistorySection
            sessions={sessions.data}
            loading={sessions.loading}
            error={sessions.error}
            onSelect={(id) =>
              router.push({ pathname: "/(coach)/session/[id]", params: { id } })
            }
          />
        </FadeIn>

        {/* 5. Top performers — grouped leaderboard */}
        <FadeIn delay={0.4}>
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
