import React from "react";
import { useWindowDimensions } from "react-native";

import { Badge, BadgeText } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import { PowerScoreRing } from "./PowerScoreRing";
import {
  buildPerformanceSummaryAccessibilityLabel,
  finiteOrZero,
  usesLargeTextLayout,
  type PerformanceSummary,
} from "./dashboard-helpers";

export type PerformanceSummaryCardProps = PerformanceSummary;

export function PerformanceSummaryCard(props: PerformanceSummaryCardProps) {
  const { fontScale } = useWindowDimensions();
  const { score, delta, label, status, supportingMetric } = props;
  const safeDelta = finiteOrZero(delta);
  const safeScore = Math.max(0, Math.min(100, Math.round(finiteOrZero(score))));
  const useLargeText = usesLargeTextLayout(fontScale);
  const trend =
    safeDelta === 0
      ? "No change"
      : `${safeDelta > 0 ? "Up" : "Down"} ${Math.abs(safeDelta)}`;

  return (
    <Card
      accessible
      accessibilityLabel={buildPerformanceSummaryAccessibilityLabel(props)}
      accessibilityRole="summary"
      className="min-h-36 rounded-2xl p-4"
    >
      {useLargeText ? (
        <VStack space="sm">
          <Text size="sm" className="text-muted-foreground">
            {label}
          </Text>
          <Heading size="xl" className="text-foreground">
            {safeScore} out of 100
          </Heading>
          <Text size="lg" bold className="text-foreground">
            {status}
          </Text>
          <Text
            size="sm"
            className={
              safeDelta < 0
                ? "text-destructive"
                : safeDelta > 0
                  ? "text-primary"
                  : "text-foreground"
            }
          >
            {trend} vs last week
          </Text>
          <Text size="sm" className="text-muted-foreground">
            {supportingMetric.label}: {supportingMetric.value}
          </Text>
        </VStack>
      ) : (
        <HStack space="lg" className="items-center">
          <PowerScoreRing score={safeScore} size={104} label="Score" />
          <VStack space="sm" className="min-w-0 flex-1">
            <Text size="sm" className="text-muted-foreground">
              {label}
            </Text>
            <Text size="lg" bold className="text-foreground">
              {status}
            </Text>
            <Badge
              variant="outline"
              className={
                safeDelta < 0
                  ? "self-start border-destructive/40"
                  : safeDelta > 0
                    ? "self-start border-primary/40"
                    : "self-start border-border"
              }
            >
              <BadgeText
                className={
                  safeDelta < 0
                    ? "text-destructive"
                    : safeDelta > 0
                      ? "text-primary"
                      : "text-foreground"
                }
              >
                {trend} vs last week
              </BadgeText>
            </Badge>
            <Text size="sm" className="text-muted-foreground">
              {supportingMetric.label}: {supportingMetric.value}
            </Text>
          </VStack>
        </HStack>
      )}
    </Card>
  );
}
