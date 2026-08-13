import React from "react";
import { CheckCircle2, Minus, TrendingDown, TrendingUp } from "lucide-react-native";
import { useWindowDimensions } from "react-native";

import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import {
  buildPerformanceSummaryAccessibilityLabel,
  DASHBOARD_MAX_FONT_SIZE_MULTIPLIER,
  finiteOrZero,
  type PerformanceSummary,
  usesLargeTextLayout,
} from "./dashboard-helpers";

export type PerformanceSummaryCardProps = PerformanceSummary;

export function PerformanceSummaryCard(props: PerformanceSummaryCardProps) {
  const { fontScale } = useWindowDimensions();
  const { score, delta, label, status, supportingMetric } = props;
  const isLargeText = usesLargeTextLayout(fontScale);
  const safeDelta = finiteOrZero(delta);
  const safeScore = Math.max(0, Math.min(100, Math.round(finiteOrZero(score))));
  const trend =
    safeDelta === 0
      ? "No change"
      : `${safeDelta > 0 ? "Up" : "Down"} ${Math.abs(safeDelta)}`;
  const TrendIcon = safeDelta > 0 ? TrendingUp : safeDelta < 0 ? TrendingDown : Minus;
  const MetricsStack = isLargeText ? VStack : HStack;
  const summaryFontMultiplier = isLargeText
    ? DASHBOARD_MAX_FONT_SIZE_MULTIPLIER
    : undefined;

  return (
    <Card
      accessible
      accessibilityLabel={buildPerformanceSummaryAccessibilityLabel(props)}
      accessibilityRole="summary"
      className="rounded-2xl border-primary bg-primary p-5 shadow-none"
    >
      <VStack space="lg">
        <HStack space="sm" className="items-center">
          <Icon as={TrendingUp} size="lg" className="text-primary-foreground" />
          <Text
            size={isLargeText ? "sm" : "lg"}
            bold
            maxFontSizeMultiplier={summaryFontMultiplier}
            className="min-w-0 flex-1 text-primary-foreground"
          >
            {label}
          </Text>
        </HStack>

        <MetricsStack
          space={isLargeText ? "md" : undefined}
          className={isLargeText ? "items-start" : "flex-wrap items-end gap-x-8 gap-y-4"}
        >
          <Heading
            size={isLargeText ? "3xl" : "5xl"}
            maxFontSizeMultiplier={summaryFontMultiplier}
            className="text-primary-foreground"
          >
            {safeScore}
          </Heading>
          <VStack space="xs" className={isLargeText ? "" : "min-w-28 flex-1 pb-1"}>
            <HStack space="xs" className="items-center">
              <Icon as={TrendIcon} size="sm" className="text-primary-foreground" />
              <Text
                size={isLargeText ? "md" : "xl"}
                bold
                maxFontSizeMultiplier={summaryFontMultiplier}
                className="text-primary-foreground"
              >
                {trend}
              </Text>
            </HStack>
            <Text
              size="sm"
              maxFontSizeMultiplier={summaryFontMultiplier}
              className="text-primary-foreground"
            >
              versus last week
            </Text>
          </VStack>
          <VStack space="xs" className={isLargeText ? "" : "min-w-28 flex-1 pb-1"}>
            <Text
              size={isLargeText ? "md" : "xl"}
              bold
              maxFontSizeMultiplier={summaryFontMultiplier}
              className="text-primary-foreground"
            >
              {supportingMetric.value}
            </Text>
            <Text
              size="sm"
              maxFontSizeMultiplier={summaryFontMultiplier}
              className="text-primary-foreground"
            >
              {supportingMetric.label}
            </Text>
          </VStack>
        </MetricsStack>

        <HStack space="md" className="items-start border-t border-primary-foreground/30 pt-4">
          <Icon as={CheckCircle2} size="xl" className="mt-0.5 text-primary-foreground" />
          <Text
            size={isLargeText ? "md" : "lg"}
            bold
            maxFontSizeMultiplier={summaryFontMultiplier}
            className="min-w-0 flex-1 text-primary-foreground"
          >
            {status}
          </Text>
        </HStack>
      </VStack>
    </Card>
  );
}
