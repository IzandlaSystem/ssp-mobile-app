import React from "react";
import { TrendingDown, TrendingUp, type LucideIcon } from "lucide-react-native";

import { Card } from "@/components/ui/card";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";

type StatCardProps = {
  label: string;
  value: string;
  unit?: string;
  /** e.g. "+4" or "+3%". */
  delta?: string;
  deltaDirection?: "up" | "down";
  icon?: LucideIcon;
};

/**
 * Compact KPI tile for metric grids. Muted label up top, big bold value + unit,
 * optional delta Badge, optional leading icon chip in `bg-primary/10`.
 */
export function StatCard({
  label,
  value,
  unit,
  delta,
  deltaDirection = "up",
  icon: LeadingIcon,
}: StatCardProps) {
  return (
    <Card
      accessible
      accessibilityLabel={`${label}: ${value}${unit ? ` ${unit}` : ""}${delta ? `. ${delta}` : ""}`}
      className="rounded-xl p-4 shadow-none"
    >
      <HStack className="items-start justify-between gap-3">
        <VStack className="min-w-0 flex-1 gap-1">
          <Text size="xs" className="text-muted-foreground">
            {label}
          </Text>
          <HStack className="min-w-0 flex-wrap items-baseline gap-1">
            <Heading size="xl" className="text-foreground">
              {value}
            </Heading>
            {unit ? (
              <Text size="sm" className="text-muted-foreground">
                {unit}
              </Text>
            ) : null}
          </HStack>
          {delta ? (
            <Badge variant="outline" className="self-start border-border">
              <Icon
                as={deltaDirection === "up" ? TrendingUp : TrendingDown}
                size="xs"
                className={deltaDirection === "up" ? "mr-1 text-primary" : "mr-1 text-destructive"}
              />
              <BadgeText
                className={
                  deltaDirection === "up" ? "text-primary" : "text-destructive"
                }
              >
                {delta}
              </BadgeText>
            </Badge>
          ) : null}
        </VStack>
        {LeadingIcon ? (
          <HStack className="h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <Icon as={LeadingIcon} size="sm" className="text-primary" />
          </HStack>
        ) : null}
      </HStack>
    </Card>
  );
}
