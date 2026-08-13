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
  tone?: "default" | "destructive";
};

/**
 * Shared leading slot for settings/info rows: optional icon chip + label.
 * Extracted from the duplicated HStack in `InfoRow` and `SettingsRow`.
 */
export function RowLeading({ icon: LeadingIcon, label, muted = false, tone = "default" }: RowLeadingProps) {
  const destructive = tone === "destructive";
  return (
    <HStack className="min-w-40 flex-1 items-center gap-3">
      {LeadingIcon ? (
        <HStack className="h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
          <Icon as={LeadingIcon} size="sm" className={destructive ? "text-destructive" : "text-primary"} />
        </HStack>
      ) : null}
      <Text
        size="md"
        className={
          destructive ? "min-w-0 flex-1 text-destructive" : muted
            ? "min-w-0 flex-1 text-muted-foreground"
            : "min-w-0 flex-1 text-foreground"
        }
      >
        {label}
      </Text>
    </HStack>
  );
}
