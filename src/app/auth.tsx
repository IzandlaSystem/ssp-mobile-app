import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
} from "react-native";
import { router } from "expo-router";
import {
  Apple,
  ArrowRight,
  ChevronLeft,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react-native";

import { Box } from "@/components/ui/box";
import { Button, ButtonText, ButtonIcon } from "@/components/ui/button";
import { Divider } from "@/components/ui/divider";
import {
  FormControl,
  FormControlLabel,
  FormControlLabelText,
} from "@/components/ui/form-control";
import { Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import { SafeAreaView } from "@/components/ui/safe-area-view";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";

// Sign-in preview. Backend actions stay disabled until Supabase auth is wired.
export default function Auth() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const goBack = () => {
    // Coming from onboarding: pop back to it. Coming directly (returning
    // user): replace auth with onboarding so the "Get Started / Log in" screen
    // is always reachable.
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/onboarding");
    }
  };

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={{ flex: 1 }}
      className="bg-background"
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            paddingHorizontal: 24,
            paddingVertical: 32,
          }}
        >
          <VStack space="xl" className="w-full max-w-sm self-center">
            {/* Back to onboarding */}
            <HStack className="items-center self-start">
              <Button
                variant="ghost"
                size="sm"
                onPress={goBack}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessibilityLabel="Go back"
              >
                <ButtonIcon as={ChevronLeft} />
                <ButtonText className="text-foreground">Back</ButtonText>
              </Button>
            </HStack>

            {/* Brand */}
            <VStack className="items-center" space="md">
              <Box className="items-center justify-center rounded-3xl bg-primary/10 p-5">
                <Icon
                  as={ShieldCheck}
                  size="xl"
                  className="h-12 w-12 text-primary"
                />
              </Box>
              <VStack className="items-center" space="xs">
                <Heading size="2xl" className="text-center text-foreground">
                  Welcome back
                </Heading>
                <Text
                  size="md"
                  className="text-center text-muted-foreground"
                >
                  Sign in to manage your SSP devices and diagnostics.
                </Text>
              </VStack>
            </VStack>

            <Box className="rounded-xl border border-border bg-muted p-3">
              <Text size="sm" className="text-muted-foreground">
                Authentication is not connected in this preview. You can review
                the form, but sign-in and account actions are unavailable.
              </Text>
            </Box>

            {/* Form */}
            <VStack space="md">
              <FormControl>
                <FormControlLabel>
                  <FormControlLabelText className="text-sm font-medium text-foreground">
                    Email
                  </FormControlLabelText>
                </FormControlLabel>
                <Input>
                  <InputSlot>
                    <InputIcon as={Mail} className="text-muted-foreground" />
                  </InputSlot>
                  <InputField
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@example.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    textContentType="emailAddress"
                    enterKeyHint="next"
                  />
                </Input>
              </FormControl>

              <FormControl>
                <FormControlLabel>
                  <FormControlLabelText className="text-sm font-medium text-foreground">
                    Password
                  </FormControlLabelText>
                </FormControlLabel>
                <Input>
                  <InputSlot>
                    <InputIcon as={Lock} className="text-muted-foreground" />
                  </InputSlot>
                  <InputField
                    value={password}
                    onChangeText={setPassword}
                    placeholder="••••••••"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="password"
                    textContentType="password"
                    enterKeyHint="done"
                  />
                  <InputSlot onPress={() => setShowPassword((v) => !v)}>
                    <InputIcon
                      as={showPassword ? Eye : EyeOff}
                      className="text-muted-foreground"
                    />
                  </InputSlot>
                </Input>
              </FormControl>

              {/* Remember me + forgot password */}
              <HStack className="items-center justify-between">
                <Pressable
                  onPress={() => setRememberMe((v) => !v)}
                  hitSlop={{ top: 8, bottom: 8, left: 0, right: 8 }}
                  className="flex-row items-center gap-2"
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: rememberMe }}
                  accessibilityLabel="Remember me"
                >
                  <Switch
                    value={rememberMe}
                    onValueChange={setRememberMe}
                    size="sm"
                  />
                  <Text size="sm" className="text-foreground">
                    Remember me
                  </Text>
                </Pressable>
                <Text size="sm" className="text-muted-foreground">
                  Password reset unavailable
                </Text>
              </HStack>

              <Button
                variant="default"
                size="lg"
                isDisabled
                accessibilityLabel="Sign in unavailable in preview"
              >
                <ButtonText>Sign in</ButtonText>
                <ButtonIcon as={ArrowRight} />
              </Button>
            </VStack>

            {/* Divider */}
            <HStack className="items-center" space="md">
              <Divider className="flex-1" />
              <Text size="sm" className="text-muted-foreground">
                or
              </Text>
              <Divider className="flex-1" />
            </HStack>

            {/* OAuth */}
            <VStack space="sm">
              <Button
                variant="outline"
                size="lg"
                isDisabled
                accessibilityLabel="Apple sign in unavailable in preview"
              >
                <ButtonIcon as={Apple} />
                <ButtonText>Continue with Apple</ButtonText>
              </Button>
              <Button
                variant="outline"
                size="lg"
                isDisabled
                accessibilityLabel="Google sign in unavailable in preview"
              >
                <ButtonIcon as={Globe} />
                <ButtonText>Continue with Google</ButtonText>
              </Button>
            </VStack>

            {/* Sign up */}
            <Text size="sm" className="text-center text-muted-foreground">
              Account registration is unavailable in this preview.
            </Text>
          </VStack>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
