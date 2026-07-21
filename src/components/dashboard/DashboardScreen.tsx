import React, { useEffect, useState } from "react";
import { AccessibilityInfo, useColorScheme } from "react-native";
import type { Edge } from "react-native-safe-area-context";

import { SafeAreaView } from "@/components/ui/safe-area-view";
import { ScrollView } from "@/components/ui/scroll-view";
import { Box } from "@/components/ui/box";

import { ReduceMotionProvider } from "../get-started/motion";
import { useTheme } from "../../theme";

// Mirrors the resolved palette in coach/player _layout.tsx. NativeWind’s
// className-based bg-background is not applied reliably to
// react-native-safe-area-context SafeAreaView, so we set the shell background
// explicitly to keep dark mode coherent.
const BACKGROUND = {
  light: "#F8FAFC",
  dark: "#0F172A",
};

type DashboardScreenProps = {
  /**
   * Safe-area edges to apply. Defaults to `["top", "bottom"]` for push/detail
   * screens. Tab screens should pass `["top"]` — the native tab bar handles
   * the home-indicator inset, and a bottom edge here would add a visible gap.
   */
  edges?: Edge[];
  /** Optional header rendered above the scroll content (scrolls with it). */
  header?: React.ReactNode;
  children: React.ReactNode;
};

/**
 * Standard screen shell for every dashboard screen. Safe area + a single
 * vertical scroll (`px-4 pb-6`) and a `ReduceMotionProvider` so descendants
 * using `useReduceMotion()`/`FadeIn` honor the OS reduce-motion setting.
 *
 * The `header` is rendered **inside** the `ScrollView` and inside the
 * `ReduceMotionProvider`, above `children`. This means:
 *  - A `FadeIn`-wrapped header (e.g. Coach Home/Squad) is gated by the OS
 *    reduce-motion setting, just like the content stagger.
 *  - The header scrolls away with the content (large-title behavior).
 * Screens that want a fixed header should pass it via a different mechanism;
 * for this app every dashboard uses the scrolling header.
 *
 * Note: this shell intentionally does NOT wrap children in `FadeIn` — screens
 * compose their own per-card staggered entrances (mirrors `get-started.tsx`).
 */
export function DashboardScreen({
  edges = ["top", "bottom"],
  header,
  children,
}: DashboardScreenProps) {
  const { mode } = useTheme();
  const systemScheme = useColorScheme();
  const resolvedScheme =
    (mode === "system" ? systemScheme || "light" : mode) === "dark"
      ? "dark"
      : "light";
  const backgroundColor = BACKGROUND[resolvedScheme];

  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    });
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (val) => setReduceMotion(!!val),
    );
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  return (
    // NativeWind className flex:1/bg-background is unreliable on
    // react-native-safe-area-context SafeAreaView; the explicit style mirrors
    // onboarding.tsx and pins the resolved background color so dark mode covers
    // the whole shell.
    <SafeAreaView
      edges={edges}
      style={{ flex: 1, backgroundColor }}
      className="flex-1"
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 16,
          paddingBottom: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <ReduceMotionProvider value={reduceMotion}>
          {header ? <Box>{header}</Box> : null}
          <Box>{children}</Box>
        </ReduceMotionProvider>
      </ScrollView>
    </SafeAreaView>
  );
}