import React from "react";

import { Badge, BadgeText } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import { PowerScoreRing } from "./PowerScoreRing";
import {
  buildPerformanceSummaryAccessibilityLabel,
  finiteOrZero,
  type PerformanceSummary,
} from "./dashboard-helpers";

export type PerformanceSummaryCardProps = PerformanceSummary;

export function PerformanceSummaryCard(props: PerformanceSummaryCardProps) {
  const { score, delta, label, status, supportingMetric } = props;
  const safeDelta = finiteOrZero(delta);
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
      <HStack space="lg" className="items-center">
        <PowerScoreRing score={finiteOrZero(score)} size={104} label="Score" />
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
    </Card>
  );
}
