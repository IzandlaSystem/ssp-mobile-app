import React from "react";

import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { Icon } from "@/components/ui/icon";
import type { LucideIcon } from "lucide-react-native";

type RowLeadingProps = {
  icon?: LucideIcon;
  label: string;
  /** Use the muted label colour (InfoRow style); default is foreground (SettingsRow style). */
  muted?: boolean;
};

/**
 * Shared leading slot for settings/info rows: optional icon chip + label.
 * Extracted from the duplicated HStack in `InfoRow` and `SettingsRow`.
 */
export function RowLeading({ icon: LeadingIcon, label, muted = false }: RowLeadingProps) {
  return (
    <HStack className="flex-1 items-center gap-3">
      {LeadingIcon ? (
        <HStack className="h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
          <Icon as={LeadingIcon} size="sm" className="text-primary" />
        </HStack>
      ) : null}
      <Text
        size="md"
        className={muted ? "text-muted-foreground" : "text-foreground"}
      >
        {label}
      </Text>
    </HStack>
  );
}
