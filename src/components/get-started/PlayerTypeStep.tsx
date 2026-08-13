import { User, Building2 } from "lucide-react-native";

import { Box } from "@/components/ui/box";
import { Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";

import type { PlayerType } from "../../app/get-started";
import { FadeIn, MotionCard } from "./motion";

type PlayerTypeStepProps = {
  onSelect: (type: PlayerType) => void;
};

const OPTIONS: { type: PlayerType; label: string; description: string; icon: typeof User }[] = [
  {
    type: "individual",
    label: "Individual",
    description: "Continue with an individual preview of your performance workspace.",
    icon: User,
  },
  {
    type: "organisation",
    label: "Through an organisation",
    description: "Choose a team or club context from the available preview list.",
    icon: Building2,
  },
];

export function PlayerTypeStep({ onSelect }: PlayerTypeStepProps) {
  return (
    <VStack space="xl" style={{ flex: 1 }}>
      <FadeIn>
        <VStack space="xs">
          <Heading size="xl" className="text-foreground">
            How are you joining?
          </Heading>
          <Text size="md" className="text-muted-foreground">
            Choose the context for this local preview.
          </Text>
        </VStack>
      </FadeIn>

      <VStack space="md" style={{ flex: 1 }}>
        {OPTIONS.map((option, index) => (
          <MotionCard
            key={option.type}
            delay={index * 0.06}
            onPress={() => onSelect(option.type)}
            accessibilityLabel={option.label}
            className="rounded-2xl border border-border bg-card p-4 active:bg-muted"
          >
            <HStack space="md" className="items-center">
              <Box className="h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <Icon as={option.icon} size="lg" className="text-primary" />
              </Box>
              <VStack space="xs" className="flex-1">
                <Text size="lg" className="font-semibold text-foreground">
                  {option.label}
                </Text>
                <Text size="sm" className="text-muted-foreground leading-relaxed">
                  {option.description}
                </Text>
              </VStack>
            </HStack>
          </MotionCard>
        ))}
      </VStack>
    </VStack>
  );
}
