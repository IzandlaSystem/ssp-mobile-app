import { Users, UserCog } from "lucide-react-native";

import { Box } from "@/components/ui/box";
import { Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import type { Role } from "../../lib/session";
import { FadeIn, MotionCard } from "./motion";

type RoleStepProps = {
  onSelect: (role: Role) => void;
};

const OPTIONS: { role: Role; label: string; description: string; icon: typeof Users }[] = [
  {
    role: "player",
    label: "Player",
    description: "Track your performance, connect with your team, and manage your sporting profile.",
    icon: Users,
  },
  {
    role: "coach",
    label: "Coach",
    description: "Manage squads, run diagnostics, and oversee athlete development.",
    icon: UserCog,
  },
];

export function RoleStep({ onSelect }: RoleStepProps) {
  return (
    <VStack space="xl" style={{ flex: 1 }}>
      <FadeIn>
        <VStack space="xs" className="items-center">
          <Heading size="xl" className="text-center text-foreground">
            How will you use SSP?
          </Heading>
          <Text size="md" className="text-center text-muted-foreground">
            Select the option that best describes you.
          </Text>
        </VStack>
      </FadeIn>

      <VStack space="md" style={{ flex: 1 }}>
        {OPTIONS.map((option, index) => (
          <MotionCard
            key={option.role}
            delay={index * 0.06}
            onPress={() => onSelect(option.role)}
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
