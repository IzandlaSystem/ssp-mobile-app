import React from "react";
import { ChevronLeft } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";

import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { Icon } from "@/components/ui/icon";
import { Image } from "@/components/ui/image";
import { Pressable } from "@/components/ui/pressable";

import { DASHBOARD_MAX_FONT_SIZE_MULTIPLIER } from "./dashboard-helpers";

const sspMark = require("../../../assets/brand/ssp-mark.png");

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  /** Whether to show the SSP brand mark logo next to the title. */
  showLogo?: boolean;
  /**
   * Optional back affordance. When present, renders a 48dp ChevronLeft icon
   * button on the left of the title. Used by push/detail screens.
   */
  onBack?: () => void;
  /** Optional right-side icon button with a 48dp target. */
  rightIcon?: LucideIcon;
  onRight?: () => void;
  rightAccessibilityLabel?: string;
};

/**
 * Top-of-screen header: optional back chevron on the left, title + optional
 * muted subtitle, and an optional 48dp ghost icon button on the right. Used by
 * tab screens (no back) and push/detail screens (with `onBack`).
 */
export function ScreenHeader({
  title,
  subtitle,
  showLogo,
  onBack,
  rightIcon,
  onRight,
  rightAccessibilityLabel,
}: ScreenHeaderProps) {
  return (
    <HStack className="items-center justify-between gap-3 pb-4 pt-2">
      <HStack className="min-w-0 flex-1 items-center gap-2">
        {onBack ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            className="-ml-2 min-h-12 min-w-12 items-center justify-center rounded-full data-[active=true]:bg-muted"
          >
            <Icon as={ChevronLeft} size="lg" className="text-foreground" />
          </Pressable>
        ) : null}
        {showLogo ? (
          <Image
            source={sspMark}
            size="xs"
            resizeMode="contain"
            accessibilityLabel="SSP"
          />
        ) : null}
        <VStack space="xs" className="min-w-0 flex-1">
          <Heading
            size="xl"
            maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
            className="text-foreground"
          >
            {title}
          </Heading>
          {subtitle ? (
            <Text
              size="sm"
              maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
              className="text-muted-foreground"
            >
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
          className="min-h-12 min-w-12 items-center justify-center rounded-full data-[active=true]:bg-muted"
        >
          <Icon as={rightIcon} size="lg" className="text-foreground" />
        </Pressable>
      ) : null}
    </HStack>
  );
}
