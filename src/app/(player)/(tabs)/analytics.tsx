import React, { useState } from "react";
import { router } from "expo-router";

import { VStack } from "@/components/ui/vstack";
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
  CoachFeedbackFeed,
  TimeSeriesChart,
  BarChartMock,
  MOCK_PLAYER_ANALYTICS,
  MOCK_COACH_FEEDBACK,
  SessionHistorySection,
  type TimeRange,
} from "../../../components/dashboard";
import { useApiSessions } from "../../../hooks/use-api-sessions";

const TIME_RANGES: { value: TimeRange; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

export default function PlayerAnalyticsScreen() {
  const [range, setRange] = useState<TimeRange>("week");
  const analytics = MOCK_PLAYER_ANALYTICS[range];
  const sessions = useApiSessions();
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

        <FadeIn delay={0.16}>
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

        <FadeIn delay={0.24}>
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

        <FadeIn delay={0.28}>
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

        {/* 4. Workload distribution — ordinal zones, sort="none" */}
        <FadeIn delay={0.32}>
          <ChartCard
            title="Workload distribution"
            subtitle={`Zone share · ${analytics.meta}`}
          >
            <BarChartMock
              data={analytics.workloadZones}
              sort="none"
            />
          </ChartCard>
        </FadeIn>

        <FadeIn delay={0.4}>
          <SessionHistorySection
            sessions={sessions.data}
            loading={sessions.loading}
            error={sessions.error}
            onSelect={(id) =>
              router.push({ pathname: "/(player)/session/[id]", params: { id } })
            }
          />
        </FadeIn>

        <FadeIn delay={0.48}>
          <CoachFeedbackFeed entries={MOCK_COACH_FEEDBACK} />
        </FadeIn>
      </VStack>
    </DashboardScreen>
  );
}
