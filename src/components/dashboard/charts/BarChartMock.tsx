import React from "react";

import { Box } from "@/components/ui/box";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

// Flexbox horizontal bar chart — no SVG. Bars are `bg-primary` widths
// proportional to value/max. By default rows are sorted descending (largest
// first); pass `sort="none"` to preserve the input order (e.g. for ordinal
// categories like workload zones Low → Med → High → Max).
type BarChartMockProps = {
  data: { label: string; value: number }[];
  /** `"desc"` (default) sorts bars largest-first; `"none"` keeps input order. */
  sort?: "desc" | "none";
  unit?: string;
};

export function BarChartMock({
  data,
  sort = "desc",
  unit,
}: BarChartMockProps) {
  const rows = sort === "none" ? data : [...data].sort((a, b) => b.value - a.value);
  const max = Math.max(...rows.map((d) => d.value), 1);
  const suffix = unit ?? "%";

  return (
    <VStack space="md" className="w-full">
      {rows.map((d) => {
        const pct = Math.max(0, Math.min(100, Math.round((d.value / max) * 100)));
        return (
          <VStack
            key={d.label}
            space="xs"
            accessible
            accessibilityLabel={`${d.label}: ${d.value}${suffix}`}
          >
            <HStack space="md" className="items-start justify-between">
              <Text size="sm" className="flex-1 text-muted-foreground">
                {d.label}
              </Text>
              <Text size="sm" className="font-medium text-foreground">
                {d.value}{suffix}
              </Text>
            </HStack>
            <Box className="h-3 overflow-hidden rounded-full bg-muted">
              <Box
                className="h-full rounded-full bg-primary"
                style={{ width: `${pct}%` }}
              />
            </Box>
          </VStack>
        );
      })}
    </VStack>
  );
}
