import React, { createContext, useContext, useState } from "react";
import { View } from "react-native";
import { Motion } from "@legendapp/motion";

import { Pressable } from "@/components/ui/pressable";

/**
 * Context flag set by the get-started screen after reading
 * AccessibilityInfo.isReduceMotionEnabled(). The animation helpers below
 * consume it so reduced-motion users get static (or opacity-only) content.
 */
const ReduceMotionContext = createContext(false);
export const ReduceMotionProvider = ReduceMotionContext.Provider;
export const useReduceMotion = () => useContext(ReduceMotionContext);

type FadeInProps = {
  delay?: number;
  children: React.ReactNode;
};

/**
 * Brief fade + rise. `delay` is limited to a small sequencing offset.
 */
export function FadeIn({ delay = 0, children }: FadeInProps) {
  const reduce = useReduceMotion();
  if (reduce) return <>{children}</>;

  return (
    <Motion.View
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "tween", duration: 0.2, delay }}
    >
      {children}
    </Motion.View>
  );
}

type MotionCardProps = {
  onPress: () => void;
  accessibilityLabel?: string;
  delay?: number;
  className?: string;
  children: React.ReactNode;
};

/**
 * Selectable card with:
 *  - staggered entrance (fade + rise, delayed by `delay`)
 *  - press feedback (spring scale-down on tap)
 *
 * Card visuals stay on the gluestack `Pressable` (so nativewind `active:`
 * variants keep working); the `Motion.View`s only animate transform/opacity.
 * Entrance (with delay) and press (no delay) are split across two
 * Motion.Views so the press response never lags behind the entrance delay.
 */
export function MotionCard({
  onPress,
  accessibilityLabel,
  delay = 0,
  className,
  children,
}: MotionCardProps) {
  const reduce = useReduceMotion();
  const [pressed, setPressed] = useState(false);

  const card = (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      className={`min-h-12 ${className ?? ""}`}
    >
      {children}
    </Pressable>
  );

  if (reduce) return card;

  return (
    <Motion.View
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "tween", duration: 0.2, delay }}
    >
      <Motion.View
        animate={{ scale: pressed ? 0.97 : 1 }}
        transition={{ type: "tween", duration: 0.16 }}
      >
        {card}
      </Motion.View>
    </Motion.View>
  );
}

type ProgressBarProps = {
  /** 0–100 */
  value: number;
};

/**
 * Progress fill uses a bounded transition and becomes immediate under Reduce
 * Motion. onLayout gives Motion a numeric target width.
 */
export function ProgressBar({ value }: ProgressBarProps) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      className="h-2 w-full overflow-hidden rounded-full bg-primary/20"
    >
      <Motion.View
        className="h-full rounded-full bg-primary"
        animate={{ width: width * (value / 100) }}
        transition={
          reduce
            ? { duration: 0 }
            : { type: "tween", duration: 0.2 }
        }
      />
    </View>
  );
}
