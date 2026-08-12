import React from "react";

import { Card } from "@/components/ui/card";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import { Progress, ProgressFilledTrack } from "@/components/ui/progress";
import { TrendingUp } from "lucide-react-native";

import { getProgressPercentage } from "./dashboard-helpers";

type TargetProgressCardProps = {
  label: string;
  value: number;
  target: number;
  unit?: string;
  delta?: string;
};

/**
 * Card with a target-progress bar. Shows current value vs target with a
 * gluestack `Progress` fill = value/target * 100. Used in the 2×2 grids on
 * Coach Home and Player Dashboard.
 */
export function TargetProgressCard({
  label,
  value,
  target,
  unit,
  delta,
}: TargetProgressCardProps) {
  const pct = getProgressPercentage(value, target);

  return (
    <Card
      accessible
      accessibilityLabel={`${label}: ${value}${unit ? ` ${unit}` : ""} of ${target}${unit ? ` ${unit}` : ""}, ${pct} percent complete${delta ? `, ${delta}` : ""}`}
      className="rounded-xl p-4 shadow-none"
    >
      <VStack className="gap-3">
        <Text size="xs" className="text-muted-foreground">
          {label}
        </Text>
        <HStack className="flex-wrap items-baseline justify-between gap-2">
          <HStack className="min-w-0 flex-wrap items-baseline gap-1">
            <Heading size="xl" className="text-foreground">
              {value.toLocaleString()}
            </Heading>
            {unit ? (
              <Text size="sm" className="text-muted-foreground">
                {unit}
              </Text>
            ) : null}
          </HStack>
          <HStack className="items-baseline gap-1">
            <Text size="sm" className="text-muted-foreground">
              / {target.toLocaleString()}
            </Text>
            {unit ? (
              <Text size="xs" className="text-muted-foreground">
                {unit}
              </Text>
            ) : null}
          </HStack>
        </HStack>
        <Progress
          value={pct}
          accessibilityLabel={label}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: pct }}
        >
          <ProgressFilledTrack style={{ width: `${pct}%` }} />
        </Progress>
        {delta ? (
          <HStack space="xs" className="items-center self-start">
            <Icon as={TrendingUp} size="xs" className="text-primary" />
            <Text size="xs" className="text-primary">{delta}</Text>
          </HStack>
        ) : null}
      </VStack>
    </Card>
  );
}
