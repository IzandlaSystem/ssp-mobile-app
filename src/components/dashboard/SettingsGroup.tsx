import React from "react";

import { VStack } from "@/components/ui/vstack";
import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { Divider } from "@/components/ui/divider";

type SettingsGroupProps = {
  title?: string;
  /** Typically `SettingsRow`s. Dividers are inserted between them. */
  children: React.ReactNode;
};

/**
 * A titled group of settings rows. Renders an optional muted label,
 * then a single `Card`-like container that separates its children with
 * `Divider`s. Expects an array of `SettingsRow` children.
 */
export function SettingsGroup({ title, children }: SettingsGroupProps) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <VStack className="gap-2">
      {title ? (
        <Text size="sm" bold className="pl-1 text-foreground">
          {title}
        </Text>
      ) : null}
      <Card accessibilityRole="list" className="rounded-xl p-0 shadow-none">
        {items.map((child, i) => (
          <VStack key={i} role="listitem">
            {child}
            {i < items.length - 1 ? <Divider className="bg-border" /> : null}
          </VStack>
        ))}
      </Card>
    </VStack>
  );
}
