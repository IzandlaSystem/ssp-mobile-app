import React from "react";

import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import type { LucideIcon } from "lucide-react-native";

import { RowLeading } from "./RowLeading";

type InfoRowProps = {
  label: string;
  value: string;
  /** Optional leading icon chip (matches SettingsRow's chip styling). */
  icon?: LucideIcon;
  /** Muted trailing meta rendered after the value, e.g. a unit. */
  valueSuffix?: string;
};

/**
 * Read-only label/value row for detail/info groups (e.g. Email, Phone, device
 * battery, firmware version). Mirrors `SettingsRow`'s visual — optional leading
 * icon chip + label on the left, value on the right — but has no affordance.
 */
export function InfoRow({ label, value, icon: LeadingIcon, valueSuffix }: InfoRowProps) {
  return (
    <HStack className="min-h-12 flex-wrap items-center justify-between gap-3 px-4 py-2">
      <RowLeading icon={LeadingIcon} label={label} muted />
      <HStack className="min-w-0 flex-shrink flex-wrap items-baseline justify-end gap-1">
        <Text size="md" className="text-right font-medium text-foreground">
          {value}
        </Text>
        {valueSuffix ? (
          <Text size="xs" className="text-muted-foreground">
            {valueSuffix}
          </Text>
        ) : null}
      </HStack>
    </HStack>
  );
}
