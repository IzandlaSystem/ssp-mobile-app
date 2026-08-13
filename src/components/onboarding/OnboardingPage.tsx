import type { LucideIcon } from "lucide-react-native";
import { Motion } from "@legendapp/motion";

import { Box } from "@/components/ui/box";
import { Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

type OnboardingPageProps = {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  active: boolean;
  motionEnabled: boolean;
};

// The blue performance field connects device operation and session value.
// Motion only confirms the active page; reduced-motion users get a static page.
export function OnboardingPage({
  icon,
  title,
  subtitle,
  active,
  motionEnabled,
}: OnboardingPageProps) {
  return (
    <VStack style={{ flex: 1 }} className="justify-center px-6">
      <Box className="mb-8 min-h-52 justify-end rounded-2xl bg-primary p-6">
        <Motion.View
          animate={
            motionEnabled
              ? { scale: active ? 1 : 0.94, opacity: active ? 1 : 0.6 }
              : { scale: 1, opacity: 1 }
          }
          transition={{ duration: 0.25 }}
        >
          <Icon
            as={icon}
            size="xl"
            className="h-10 w-10 text-primary-foreground"
          />
        </Motion.View>
        <Text className="mt-6 max-w-64 text-primary-foreground/80">
          Performance and device readiness, together.
        </Text>
      </Box>
      <VStack space="sm">
        <Heading size="2xl" className="text-foreground">
          {title}
        </Heading>
        <Text size="lg" className="text-muted-foreground">
          {subtitle}
        </Text>
      </VStack>
    </VStack>
  );
}
