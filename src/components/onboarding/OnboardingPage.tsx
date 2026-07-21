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

// One carousel page. The icon sits in a translucent green disc (bg-primary/10)
// as the "minimal glow"; the icon gently scales/fades with the active page so
// motion conveys position rather than decorating. Reduced-motion users get a
// static page.
export function OnboardingPage({
  icon,
  title,
  subtitle,
  active,
  motionEnabled,
}: OnboardingPageProps) {
  return (
    <VStack style={{ flex: 1 }} className="items-center justify-center px-6">
      <Box className="mb-10 items-center justify-center rounded-3xl bg-primary/10 p-8">
        <Motion.View
          animate={
            motionEnabled
              ? { scale: active ? 1 : 0.88, opacity: active ? 1 : 0.5 }
              : { scale: 1, opacity: 1 }
          }
          transition={{ duration: 0.25 }}
        >
          {/* size="xl" satisfies the string-only prop type; h-14 w-14 scales
              the lucide icon to 56px (PrimitiveIcon reads dims from style). */}
          <Icon as={icon} size="xl" className="h-14 w-14 text-primary" />
        </Motion.View>
      </Box>
      <VStack space="sm" className="items-center">
        <Heading size="2xl" className="text-center text-foreground">
          {title}
        </Heading>
        <Text size="lg" className="text-center text-muted-foreground">
          {subtitle}
        </Text>
      </VStack>
    </VStack>
  );
}