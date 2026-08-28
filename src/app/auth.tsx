import { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { router } from "expo-router";
import {
  ArrowRight,
  ChevronLeft,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from "lucide-react-native";

import { Box } from "@/components/ui/box";
import { Button, ButtonText, ButtonIcon } from "@/components/ui/button";
import {
  FormControl,
  FormControlLabel,
  FormControlLabelText,
} from "@/components/ui/form-control";
import { Heading } from "@/components/ui/heading";
import { Image } from "@/components/ui/image";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import { SafeAreaView } from "@/components/ui/safe-area-view";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { api, ApiError, type ApiRole } from "../lib/api";
import { setOnboardingComplete } from "../lib/onboarding";
import { setRememberSession, setUserRole } from "../lib/session";
import { supabase } from "../lib/supabase";

const sspMark = require("../../assets/brand/ssp-mark.png");

export default function Auth() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const signIn = async () => {
    if (submittingRef.current) return;
    if (!email.trim() || !password) {
      setErrorMessage("Enter your email and password.");
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      const me = await api.getMe().catch(() => ({ roles: [] as ApiRole[] }));
      const role = me.roles.includes("athlete") ? "player" : "coach";
      await setOnboardingComplete();
      await setRememberSession(rememberMe);
      await setUserRole(role);
      router.replace(
        role === "player"
          ? "/(player)/(tabs)/dashboard"
          : "/(coach)/(tabs)/home",
      );
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError || error instanceof Error
          ? error.message
          : "Sign in failed. Please try again.",
      );
      await supabase.auth.signOut({ scope: "local" });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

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
        {/* Top header bar pinned at top left */}
        <HStack className="px-4 pb-2 pt-2 items-center self-start">
          <Button
            variant="ghost"
            size="sm"
            onPress={goBack}
            className="min-h-12"
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel="Go back"
          >
            <ButtonIcon as={ChevronLeft} />
            <ButtonText className="text-foreground">Back</ButtonText>
          </Button>
        </HStack>

        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            paddingHorizontal: 24,
            paddingBottom: 32,
          }}
        >
          <VStack space="xl" className="w-full max-w-sm self-center">
            {/* Brand */}
            <VStack className="items-center" space="md">
              <Image
                source={sspMark}
                size="lg"
                resizeMode="contain"
                accessibilityLabel="SSP"
              />
              <VStack className="items-center" space="xs">
                <Heading size="2xl" className="text-center text-foreground">
                  Welcome back
                </Heading>
                <Text
                  size="md"
                  className="text-center text-muted-foreground"
                >
                  Sign in to review performance and keep your SSP devices
                  field-ready.
                </Text>
              </VStack>
            </VStack>

            {errorMessage ? (
              <Box
                accessibilityRole="alert"
                className="rounded-xl bg-destructive/10 p-3"
              >
                <Text size="sm" className="text-destructive">
                  {errorMessage}
                </Text>
              </Box>
            ) : null}

            {/* Form */}
            <VStack space="md">
              <FormControl>
                <FormControlLabel>
                  <FormControlLabelText className="text-sm font-medium text-foreground">
                    Email
                  </FormControlLabelText>
                </FormControlLabel>
                <Input className="min-h-12 bg-card">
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
                <Input className="min-h-12 bg-card">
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
                    onSubmitEditing={signIn}
                  />
                  <InputSlot
                    onPress={() => setShowPassword((v) => !v)}
                    accessibilityRole="button"
                    accessibilityLabel={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="min-h-12 min-w-12"
                  >
                    <InputIcon
                      as={showPassword ? Eye : EyeOff}
                      className="text-muted-foreground"
                    />
                  </InputSlot>
                </Input>
              </FormControl>

              {/* Remember me + forgot password */}
              <HStack className="items-center justify-between">
                <HStack space="sm" className="items-center">
                  <Switch
                    value={rememberMe}
                    onValueChange={setRememberMe}
                    accessibilityLabel="Remember me"
                    className="min-h-12 min-w-12"
                  />
                  <Text size="sm" className="text-foreground">
                    Remember me
                  </Text>
                </HStack>
                <Text size="sm" className="text-muted-foreground">
                  Password reset unavailable
                </Text>
              </HStack>

              <Button
                variant="default"
                size="lg"
                isDisabled={submitting}
                onPress={signIn}
                accessibilityLabel="Sign in"
                accessibilityState={{ disabled: submitting, busy: submitting }}
              >
                <ButtonText>{submitting ? "Signing in…" : "Sign in"}</ButtonText>
                <ButtonIcon as={ArrowRight} />
              </Button>
            </VStack>

            <HStack space="xs" className="items-center justify-center">
              <Text size="sm" className="text-muted-foreground">
                Don&apos;t have an account?
              </Text>
              <Button
                variant="link"
                size="sm"
                onPress={() => router.replace("/get-started")}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <ButtonText className="font-semibold text-primary">Get started</ButtonText>
              </Button>
            </HStack>
          </VStack>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
