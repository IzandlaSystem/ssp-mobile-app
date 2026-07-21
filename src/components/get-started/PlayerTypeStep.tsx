import { User, Building2 } from "lucide-react-native";

import { Box } from "@/components/ui/box";
import { Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import type { PlayerType } from "../../app/get-started";
import { FadeIn, MotionCard } from "./motion";

type PlayerTypeStepProps = {
  onSelect: (type: PlayerType) => void;
};

const OPTIONS: { type: PlayerType; label: string; description: string; icon: typeof User }[] = [
  {
    type: "individual",
    label: "Individual",
    description: "Create your own player profile and track your personal progress.",
    icon: User,
  },
  {
    type: "organisation",
    label: "Through an organisation",
    description: "Join a team or club so coaches can manage your profile alongside your squad.",
    icon: Building2,
  },
];

export function PlayerTypeStep({ onSelect }: PlayerTypeStepProps) {
  return (
    <VStack space="xl" style={{ flex: 1 }}>
      <FadeIn>
        <VStack space="xs" className="items-center">
          <Heading size="xl" className="text-center text-foreground">
            How are you joining?
          </Heading>
          <Text size="md" className="text-center text-muted-foreground">
            Are you signing up as an individual player or through an organisation?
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
            className="rounded-2xl border border-border bg-card p-5 active:bg-muted"
          >
            <VStack space="md">
              <Box className="items-center justify-center rounded-xl bg-primary/10 p-3 self-start">
                <Icon as={option.icon} size="xl" className="h-8 w-8 text-primary" />
              </Box>
              <VStack space="xs">
                <Text size="lg" className="font-semibold text-foreground">
                  {option.label}
                </Text>
                <Text size="sm" className="text-muted-foreground leading-relaxed">
                  {option.description}
                </Text>
              </VStack>
            </VStack>
          </MotionCard>
        ))}
      </VStack>
    </VStack>
  );
}
