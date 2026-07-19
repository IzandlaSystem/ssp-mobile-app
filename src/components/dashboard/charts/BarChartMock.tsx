import React from "react";
import { View } from "react-native";

import { Text } from "@/components/ui/text";

// Flexbox horizontal bar chart — no SVG. Bars are `bg-primary` widths
// proportional to value/max. By default rows are sorted descending (largest
// first); pass `sort="none"` to preserve the input order (e.g. for ordinal
// categories like workload zones Low → Med → High → Max).
type BarChartMockProps = {
  data: { label: string; value: number }[];
  /** Horizontal is all the spec requires for now; vertical is a later phase. */
  orientation?: "horizontal";
  /** `"desc"` (default) sorts bars largest-first; `"none"` keeps input order. */
  sort?: "desc" | "none";
  unit?: string;
};

export function BarChartMock({
  data,
  orientation = "horizontal",
  sort = "desc",
  unit,
}: BarChartMockProps) {
  void orientation; // horizontal-only for now; param kept for API stability.

  const rows = sort === "none" ? data : [...data].sort((a, b) => b.value - a.value);
  const max = Math.max(...rows.map((d) => d.value), 1);

  return (
    <View className="w-full gap-2">
      {rows.map((d) => {
        const pct = Math.round((d.value / max) * 100);
        return (
          <View key={d.label} className="flex-row items-center gap-3">
            <Text size="sm" className="w-12 shrink-0 text-muted-foreground">
              {d.label}
            </Text>
            <View className="h-3 flex-1 overflow-hidden rounded-full bg-muted">
              <View
                className="h-full rounded-full bg-primary"
                style={{ width: `${pct}%` }}
              />
            </View>
            <Text size="sm" className="w-14 shrink-0 text-right font-medium text-foreground">
              {d.value}
              {unit ? unit : "%"}
            </Text>
          </View>
        );
      })}
    </View>
  );
}