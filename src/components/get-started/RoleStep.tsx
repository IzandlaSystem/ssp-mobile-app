import { Users, UserCog } from "lucide-react-native";

import { Box } from "@/components/ui/box";
import { Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";

import type { Role } from "../../lib/session";
import { FadeIn, MotionCard } from "./motion";

type RoleStepProps = {
  onSelect: (role: Role) => void;
};

const OPTIONS: { role: Role; label: string; description: string; icon: typeof Users }[] = [
  {
    role: "player",
    label: "Player",
    description: "Review personal performance and operate your assigned SSP device.",
    icon: Users,
  },
  {
    role: "coach",
    label: "Coach",
    description: "Review team performance and keep SSP devices ready for the field.",
    icon: UserCog,
  },
];

export function RoleStep({ onSelect }: RoleStepProps) {
  return (
    <VStack space="xl" style={{ flex: 1 }}>
      <FadeIn>
        <VStack space="xs">
          <Heading size="xl" className="text-foreground">
            How will you use SSP?
          </Heading>
          <Text size="md" className="text-muted-foreground">
            Choose the role that matches how you work with performance and
            devices.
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
