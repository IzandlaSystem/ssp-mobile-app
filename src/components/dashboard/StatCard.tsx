import React from "react";
import type { LucideIcon } from "lucide-react-native";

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
    <Card className="rounded-2xl p-4">
      <HStack className="items-start justify-between gap-2">
        <VStack className="flex-1 gap-1">
          <Text size="xs" className="text-muted-foreground">
            {label}
          </Text>
          <HStack className="items-baseline gap-1">
            <Heading size="2xl" className="text-foreground">
              {value}
            </Heading>
            {unit ? (
              <Text size="sm" className="text-muted-foreground">
                {unit}
              </Text>
            ) : null}
          </HStack>
          {delta ? (
            <Badge
              variant="outline"
              className={
                deltaDirection === "up"
                  ? "border-primary/40"
                  : "border-destructive/40"
              }
            >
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
          <HStack className="h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
            <Icon as={LeadingIcon} size="sm" className="text-primary" />
          </HStack>
        ) : null}
      </HStack>
    </Card>
  );
}