import React from "react";

import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Progress, ProgressFilledTrack } from "@/components/ui/progress";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import {
  DASHBOARD_MAX_FONT_SIZE_MULTIPLIER,
  getProgressPercentage,
} from "./dashboard-helpers";

export type GoalProgressItem = {
  id: string;
  label: string;
  value: number;
  target: number;
  unit?: string;
};

type GoalProgressListProps = {
  items: GoalProgressItem[];
  title?: string;
};

export function GoalProgressList({
  items,
  title = "Weekly goals",
}: GoalProgressListProps) {
  return (
    <Card className="rounded-xl p-4 shadow-none">
      <VStack space="md">
        <Heading
          size="md"
          maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
          className="text-foreground"
        >
          {title}
        </Heading>
        {items.map((item, index) => {
          const percentage = getProgressPercentage(item.value, item.target);
          const unit = item.unit ? ` ${item.unit}` : "";

          return (
            <VStack
              key={item.id}
              space="sm"
              className={index === 0 ? "py-2" : "border-t border-border py-2 pt-4"}
            >
              <HStack space="md" className="flex-wrap items-start justify-between">
                <Text
                  size="sm"
                  bold
                  maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
                  className="min-w-0 flex-1 text-foreground"
                >
                  {item.label}
                </Text>
                <Text
                  size="sm"
                  maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
                  className="min-w-0 text-muted-foreground"
                >
                  {item.value.toLocaleString()}{unit} /{" "}
                  {item.target.toLocaleString()}{unit}
                </Text>
              </HStack>
              <Progress
                value={percentage}
                accessibilityLabel={item.label}
                accessibilityRole="progressbar"
                accessibilityValue={{
                  min: 0,
                  max: 100,
                  now: percentage,
                  text: `${item.value}${unit} of ${item.target}${unit}`,
                }}
              >
                <ProgressFilledTrack style={{ width: `${percentage}%` }} />
              </Progress>
              <Text
                size="xs"
                maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
                className="text-muted-foreground"
              >
                {percentage}% complete
              </Text>
            </VStack>
          );
        })}
      </VStack>
    </Card>
  );
}
