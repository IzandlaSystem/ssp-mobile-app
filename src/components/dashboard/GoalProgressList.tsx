import React from "react";

import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Progress, ProgressFilledTrack } from "@/components/ui/progress";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import { getProgressPercentage } from "./dashboard-helpers";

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
    <Card className="rounded-2xl p-4">
      <VStack space="lg">
        <Heading size="lg" className="text-foreground">
          {title}
        </Heading>
        {items.map((item, index) => {
          const percentage = getProgressPercentage(item.value, item.target);
          const unit = item.unit ? ` ${item.unit}` : "";

          return (
            <VStack
              key={item.id}
              space="sm"
              className={index === 0 ? undefined : "border-t border-border pt-4"}
            >
              <HStack space="md" className="items-start justify-between">
                <Text size="sm" bold className="min-w-0 flex-1 text-foreground">
                  {item.label}
                </Text>
                <Text size="sm" className="text-muted-foreground">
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
              <Text size="xs" className="text-muted-foreground">
                {percentage}% complete
              </Text>
            </VStack>
          );
        })}
      </VStack>
    </Card>
  );
}
