import { Pressable } from "@/components/ui/pressable";
import { HStack } from "@/components/ui/hstack";

type ProgressDotsProps = {
  count: number;
  active: number;
  onPress: (index: number) => void;
};

// Each visible dot sits inside a complete 48dp target and exposes selection.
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
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={`Step ${i + 1} of ${count}${
              isActive ? ", current" : ""
            }`}
            className="min-h-12 min-w-12 items-center justify-center rounded-lg"
          >
            <HStack
              className={
                isActive
                  ? "h-2 w-8 rounded-full bg-primary"
                  : "h-2 w-2 rounded-full bg-border"
              }
            />
          </Pressable>
        );
      })}
    </HStack>
  );
}
