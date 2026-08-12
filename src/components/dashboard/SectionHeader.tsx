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
    <HStack className="min-h-12 items-center justify-between gap-3">
      <Heading size="md" className="min-w-0 flex-1 text-foreground">
        {title}
      </Heading>
      {actionText && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionText}
          className="min-h-12 min-w-12 justify-center px-2 data-[active=true]:bg-muted"
        >
          <Text size="sm" className="text-primary">
            {actionText}
          </Text>
        </Pressable>
      ) : null}
    </HStack>
  );
}
