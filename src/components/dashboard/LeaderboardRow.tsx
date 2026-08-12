import React from "react";

import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Avatar, AvatarFallbackText } from "@/components/ui/avatar";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";

type LeaderboardRowProps = {
  rank: number;
  field: string;
  name: string;
  value: number;
  unit: string;
};

function initials(name: string): string {
  const parts = name
    .replace(/\./g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  return parts
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function rankBadgeClass(rank: number): string {
  if (rank === 1) return "bg-primary";
  if (rank === 2) return "bg-secondary";
  if (rank === 3) return "bg-muted-foreground";
  return "bg-muted";
}

function rankTextClass(rank: number): string {
  if (rank === 1) return "text-primary-foreground";
  if (rank === 2) return "text-secondary-foreground";
  return "text-foreground";
}

/**
 * One row in a "Top performers" leaderboard group: rank Badge + avatar + name +
 * field + trailing value+unit. Ranks 1–3 get accent badges; others are muted.
 */
export function LeaderboardRow({
  rank,
  field,
  name,
  value,
  unit,
}: LeaderboardRowProps) {
  return (
    <HStack
      accessible
      accessibilityLabel={`${name}, rank ${rank}, ${field}, ${value.toLocaleString()} ${unit}`}
      className="min-h-12 flex-wrap items-center justify-between gap-3 border-b border-border py-3 last:border-b-0"
    >
      <HStack className="min-w-40 flex-1 items-center gap-3">
        <Badge className={rankBadgeClass(rank)}>
          <BadgeText className={rankTextClass(rank)}>{rank}</BadgeText>
        </Badge>
        <Avatar className="h-8 w-8 bg-primary/15">
          <AvatarFallbackText className="text-foreground">
            {initials(name)}
          </AvatarFallbackText>
        </Avatar>
        <VStack className="flex-1 gap-0.5">
          <Heading size="xs" className="text-foreground">
            {name}
          </Heading>
          <Text size="xs" className="text-muted-foreground">
            {field}
          </Text>
        </VStack>
      </HStack>
      <Text size="sm" className="min-w-0 text-right font-medium text-foreground">
        {value.toLocaleString()}
        <Text size="xs" className="text-muted-foreground">
          {" "}
          {unit}
        </Text>
      </Text>
    </HStack>
  );
}
