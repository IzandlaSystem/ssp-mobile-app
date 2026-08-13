import React from "react";

import { Pressable } from "@/components/ui/pressable";
import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Switch } from "@/components/ui/switch";
import { ChevronRight } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";

import { RowLeading } from "./RowLeading";

type SettingsRowProps = {
  icon: LucideIcon;
  label: string;
  /** 'chevron' renders a trailing push arrow; 'switch' renders a mock toggle. */
  trailing?: "chevron" | "switch" | "none";
  tone?: "default" | "destructive";
  isDisabled?: boolean;
  onPress?: () => void;
  /** Toggle value (only meaningful when trailing='switch'). */
  value?: boolean;
  onToggle?: (next: boolean) => void;
};

/**
 * A single settings row: leading icon chip + label + trailing either a
 * ChevronRight (push) or a gluestack `Switch` (mock toggle). When `trailing`
 * is 'switch' the row is non-pressable; the toggle handles its own input.
 */
export function SettingsRow({
  icon: LeadingIcon,
  label,
  trailing = "chevron",
  tone = "default",
  isDisabled = false,
  onPress,
  value = false,
  onToggle,
}: SettingsRowProps) {
  const body = (
    <HStack className="min-h-12 items-center justify-between gap-3 px-4 py-2">
      <RowLeading icon={LeadingIcon} label={label} tone={tone} />
      {trailing === "switch" ? (
        <Switch
          value={value}
          onToggle={onToggle}
          accessibilityLabel={label}
          className="min-h-12 min-w-12"
        />
      ) : trailing === "chevron" ? (
        <Icon as={ChevronRight} size="sm" className="text-muted-foreground" />
      ) : null}
    </HStack>
  );

  if (trailing === "switch" || !onPress) {
    return body;
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="min-h-12 data-[active=true]:bg-muted"
    >
      {body}
    </Pressable>
  );
}
