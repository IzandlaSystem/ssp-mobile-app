import React from "react";

import { Card } from "@/components/ui/card";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Progress, ProgressFilledTrack } from "@/components/ui/progress";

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
  const pct = Math.max(0, Math.min(100, Math.round((value / target) * 100)));

  return (
    <Card className="rounded-2xl p-4">
      <VStack className="gap-3">
        <Text size="xs" className="text-muted-foreground">
          {label}
        </Text>
        <HStack className="items-baseline justify-between gap-2">
          <HStack className="items-baseline gap-1">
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
        <Progress value={pct}>
          <ProgressFilledTrack style={{ width: `${pct}%` }} />
        </Progress>
        {delta ? (
          <Badge variant="outline" className="self-start border-primary/40">
            <BadgeText className="text-primary">{delta}</BadgeText>
          </Badge>
        ) : null}
      </VStack>
    </Card>
  );
}