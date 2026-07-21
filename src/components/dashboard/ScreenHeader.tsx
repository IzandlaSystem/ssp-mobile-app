import React from "react";
import { Pressable } from "react-native";
import { ChevronLeft } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";

import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { Icon } from "@/components/ui/icon";

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  /**
   * Optional back affordance. When present, renders a 44px ChevronLeft icon
   * button on the left of the title. Used by push/detail screens.
   */
  onBack?: () => void;
  /** Optional right-side icon button (44px target + hitSlop). */
  rightIcon?: LucideIcon;
  onRight?: () => void;
  rightAccessibilityLabel?: string;
};

/**
 * Top-of-screen header: optional back chevron on the left, title + optional
 * muted subtitle, and an optional 44px ghost icon button on the right. Used by
 * tab screens (no back) and push/detail screens (with `onBack`).
 */
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  rightIcon,
  onRight,
  rightAccessibilityLabel,
}: ScreenHeaderProps) {
  return (
    <HStack className="items-center justify-between px-4 pb-3 pt-2">
      <HStack className="flex-1 items-center gap-1">
        {onBack ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            className="-ml-2 h-11 w-11 items-center justify-center rounded-full"
          >
            <Icon as={ChevronLeft} size="lg" className="text-foreground" />
          </Pressable>
        ) : null}
        <VStack className="flex-1">
          <Heading size="xl" className="text-foreground">
            {title}
          </Heading>
          {subtitle ? (
            <Text size="sm" className="text-muted-foreground">
              {subtitle}
            </Text>
          ) : null}
        </VStack>
      </HStack>
      {rightIcon && onRight ? (
        <Pressable
          onPress={onRight}
          accessibilityRole="button"
          accessibilityLabel={rightAccessibilityLabel}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          className="h-11 w-11 items-center justify-center rounded-full"
        >
          <Icon as={rightIcon} size="lg" className="text-foreground" />
        </Pressable>
      ) : null}
    </HStack>
  );
}