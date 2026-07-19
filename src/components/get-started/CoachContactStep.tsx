import { useState } from "react";
import { Linking } from "react-native";
import { Mail } from "lucide-react-native";

import { Box } from "@/components/ui/box";
import { Alert, AlertText } from "@/components/ui/alert";
import { Button, ButtonText, ButtonIcon } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import { FadeIn } from "./motion";

const COACH_EMAIL = "onboarding@ssp.co.za";

export function CoachContactStep() {
  const [mailError, setMailError] = useState(false);

  const handleEmail = async () => {
    const mailUrl = `mailto:${COACH_EMAIL}`;
    setMailError(false);
    try {
      const supported = await Linking.canOpenURL(mailUrl);
      if (!supported) {
        setMailError(true);
        return;
      }
      await Linking.openURL(mailUrl);
    } catch {
      setMailError(true);
    }
  };

  return (
    <VStack space="xl" style={{ flex: 1 }}>
      <FadeIn>
        <VStack space="xs" className="items-center">
          <Box className="items-center justify-center rounded-3xl bg-primary/10 p-5">
            <Icon as={Mail} size="xl" className="h-12 w-12 text-primary" />
          </Box>
          <Heading size="xl" className="text-center text-foreground">
            Coach accounts are by invitation
          </Heading>
          <Text size="md" className="text-center text-muted-foreground">
            To keep player data safe, coaches are added by organisations. Reach out
            to us and we&apos;ll help you get set up.
          </Text>
        </VStack>
      </FadeIn>

      <FadeIn delay={0.06}>
        <Box className="rounded-2xl border border-border bg-card p-5">
          <VStack space="xs">
            <Text size="sm" className="text-muted-foreground">
              Contact email
            </Text>
            <Text size="lg" className="font-semibold text-foreground">
              {COACH_EMAIL}
            </Text>
          </VStack>
        </Box>
      </FadeIn>

      <Box style={{ flex: 1 }} />

      {mailError ? (
        <Alert variant="destructive">
          <AlertText>
            Could not open an email app. Email us at {COACH_EMAIL}.
          </AlertText>
        </Alert>
      ) : null}

      <FadeIn delay={0.12}>
        <Button
          variant="outline"
          size="lg"
          className="min-h-12"
          onPress={handleEmail}
        >
          <ButtonIcon as={Mail} />
          <ButtonText>Email us</ButtonText>
        </Button>
      </FadeIn>
    </VStack>
  );
}
