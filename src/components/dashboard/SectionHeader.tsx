import React from "react";

import { HStack } from "@/components/ui/hstack";
import { Heading } from "@/components/ui/heading";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";

type SectionHeaderProps = {
  title: string;
  actionText?: string;
  onAction?: () => void;
};

/**
 * Section title row: a small `Heading` on the left and an optional "See all"
 * style `Pressable` action on the right in `text-primary`.
 */
export function SectionHeader({
  title,
  actionText,
  onAction,
}: SectionHeaderProps) {
  return (
    <HStack className="items-center justify-between">
      <Heading size="sm" className="text-foreground">
        {title}
      </Heading>
      {actionText && onAction ? (
        <Pressable
          onPress={onAction}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
        >
          <Text size="sm" className="text-primary">
            {actionText}
          </Text>
        </Pressable>
      ) : null}
    </HStack>
  );
}