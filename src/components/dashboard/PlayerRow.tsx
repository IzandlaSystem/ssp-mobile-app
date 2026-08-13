import React from "react";

import { Pressable } from "@/components/ui/pressable";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Avatar, AvatarFallbackText } from "@/components/ui/avatar";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import { CircleCheck, CirclePause } from "lucide-react-native";

import type { Position, PlayerStatus } from "./mock-data";

type PlayerRowProps = {
  name: string;
  position: Position;
  status?: PlayerStatus;
  metric?: string;
  metricLabel?: string;
  selected?: boolean;
  onPress?: () => void;
};

function initials(name: string): string {
  // "S. Mokoena" → "SM"; handles "S.Mokoena" / "Siya Kolisi" → "SK".
  const parts = name
    .replace(/\./g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  return parts
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

/**
 * Selectable squad row: avatar + name, position Badge, status dot, and an
 * optional trailing metric (e.g. weekly load). Selected state is visual only.
 */
export function PlayerRow({
  name,
  position,
  status = "active",
  metric,
  metricLabel,
  selected = false,
  onPress,
}: PlayerRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={onPress ? "button" : undefined}
      role="listitem"
      accessibilityState={onPress ? { selected } : undefined}
      accessibilityLabel={
        onPress
          ? `${name}, ${position}, ${status}${selected ? ", selected" : ""}`
          : undefined
      }
      className={
        selected
          ? "min-h-12 flex-row flex-wrap items-center justify-between gap-3 rounded-xl border border-primary bg-primary/5 p-3"
          : "min-h-12 flex-row flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3"
      }
    >
      <HStack className="flex-1 items-center gap-3">
        <Avatar className="bg-primary/15">
          <AvatarFallbackText className="text-foreground">
            {initials(name)}
          </AvatarFallbackText>
        </Avatar>
        <VStack className="flex-1 gap-1">
          <Heading size="sm" className="text-foreground">
            {name}
          </Heading>
          <HStack className="flex-wrap items-center gap-2">
            <Badge variant="outline" className="border-border">
              <BadgeText className="text-foreground">{position}</BadgeText>
            </Badge>
            <HStack className="items-center gap-1">
              <Icon
                as={status === "active" ? CircleCheck : CirclePause}
                size="xs"
                className={status === "active" ? "text-primary" : "text-muted-foreground"}
              />
              <Text size="xs" className="text-muted-foreground">
                {status === "active" ? "Available" : "Resting"}
              </Text>
            </HStack>
          </HStack>
        </VStack>
      </HStack>
      {metric ? (
        <VStack className="min-w-0 items-end gap-0.5">
          <Text size="sm" className="font-medium text-foreground">
            {metric}
          </Text>
          {metricLabel ? (
            <Text size="xs" className="text-muted-foreground">
              {metricLabel}
            </Text>
          ) : null}
        </VStack>
      ) : null}
    </Pressable>
  );
}
