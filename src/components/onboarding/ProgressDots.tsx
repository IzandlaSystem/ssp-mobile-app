import { Pressable } from "@/components/ui/pressable";
import { HStack } from "@/components/ui/hstack";

type ProgressDotsProps = {
  count: number;
  active: number;
  onPress: (index: number) => void;
};

// Tappable progress indicator. Each dot is a 44pt-friendly target via hitSlop;
// the active dot widens to signal position (motion conveys meaning, not decoration).
export function ProgressDots({ count, active, onPress }: ProgressDotsProps) {
  return (
    <HStack space="xs" className="items-center self-center">
      {Array.from({ length: count }, (_, i) => {
        const isActive = i === active;
        return (
          <Pressable
            key={i}
            onPress={() => onPress(i)}
            accessibilityRole="button"
            accessibilityLabel={`Step ${i + 1} of ${count}${
              isActive ? ", current" : ""
            }`}
            hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
            className={
              isActive
                ? "h-2 w-8 rounded-full bg-primary"
                : "h-2 w-2 rounded-full bg-border"
            }
          />
        );
      })}
    </HStack>
  );
}