import React from "react";

import { Card } from "@/components/ui/card";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import { DASHBOARD_MAX_FONT_SIZE_MULTIPLIER } from "./dashboard-helpers";

export type MetricStripItem = {
  id: string;
  label: string;
  value: string;
  unit?: string;
};

type MetricStripProps = {
  items: MetricStripItem[];
};

export function MetricStrip({ items }: MetricStripProps) {
  return (
    <Card className="overflow-hidden rounded-xl p-0 shadow-none">
      <HStack className="flex-wrap">
        {items.map((item) => (
          <VStack
            key={item.id}
            space="xs"
            accessible
            accessibilityLabel={`${item.label}: ${item.value}${item.unit ? ` ${item.unit}` : ""}`}
            className="min-w-32 flex-1 border-b border-r border-border p-4"
          >
            <Text
              size="xs"
              maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
              className="text-muted-foreground"
            >
              {item.label}
            </Text>
            <HStack space="xs" className="min-w-0 flex-wrap items-baseline">
              <Text
                size="xl"
                bold
                maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
                className="text-foreground"
              >
                {item.value}
              </Text>
              {item.unit ? (
                <Text
                  size="xs"
                  maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
                  className="text-muted-foreground"
                >
                  {item.unit}
                </Text>
              ) : null}
            </HStack>
          </VStack>
        ))}
      </HStack>
    </Card>
  );
}
