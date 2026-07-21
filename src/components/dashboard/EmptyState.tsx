import React from "react";
import type { LucideIcon } from "lucide-react-native";

import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
};

/** Centered icon + title + subtitle for empty/loading placeholders. */
export function EmptyState({ icon: LeadingIcon, title, subtitle }: EmptyStateProps) {
  return (
    <VStack className="items-center gap-3 py-10">
      <HStack className="h-12 w-12 items-center justify-center rounded-full bg-muted">
        <Icon as={LeadingIcon} size="xl" className="text-muted-foreground" />
      </HStack>
      <VStack className="items-center gap-1">
        <Heading size="sm" className="text-foreground">
          {title}
        </Heading>
        {subtitle ? (
          <Text size="sm" className="text-center text-muted-foreground">
            {subtitle}
          </Text>
        ) : null}
      </VStack>
    </VStack>
  );
}