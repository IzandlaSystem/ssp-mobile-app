import React from "react";

import { Card } from "@/components/ui/card";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

type ChartCardProps = {
  title: string;
  subtitle?: string;
  /** Small meta on the right of the title row, e.g. "7d" or "AU". */
  rightMeta?: string;
  children: React.ReactNode;
};

/**
 * Card wrapper for a mock chart: a title row (title + optional subtitle +
 * optional right meta) then the chart `children` below.
 */
export function ChartCard({
  title,
  subtitle,
  rightMeta,
  children,
}: ChartCardProps) {
  return (
    <Card className="rounded-2xl p-4">
      <VStack className="gap-3">
        <HStack className="items-start justify-between gap-2">
          <VStack className="flex-1 gap-0.5">
            <Heading size="sm" className="text-foreground">
              {title}
            </Heading>
            {subtitle ? (
              <Text size="xs" className="text-muted-foreground">
                {subtitle}
              </Text>
            ) : null}
          </VStack>
          {rightMeta ? (
            <Text size="xs" className="text-muted-foreground">
              {rightMeta}
            </Text>
          ) : null}
        </HStack>
        {children}
      </VStack>
    </Card>
  );
}