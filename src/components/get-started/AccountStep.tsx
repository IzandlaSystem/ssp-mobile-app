import { useState, useCallback } from "react";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react-native";

import { Box } from "@/components/ui/box";
import { Alert, AlertText } from "@/components/ui/alert";
import { Button, ButtonText, ButtonIcon } from "@/components/ui/button";
import {
  FormControl,
  FormControlLabel,
  FormControlLabelText,
  FormControlError,
  FormControlErrorText,
  FormControlHelper,
  FormControlHelperText,
} from "@/components/ui/form-control";
import { Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import type { GetStartedData } from "../../app/get-started";
import { FadeIn } from "./motion";

type AccountStepProps = {
  value: GetStartedData["account"];
  submitting?: boolean;
  error?: string | null;
  onSubmit: (value: GetStartedData["account"]) => void;
};

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPassword(password: string): boolean {
  return password.length >= 8;
}

export function AccountStep({ value, submitting, error, onSubmit }: AccountStepProps) {
  const [form, setForm] = useState(value);
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const update = useCallback(
    (key: keyof typeof form, val: string) => {
      setForm((prev) => ({ ...prev, [key]: val }));
    },
    []
  );

  const blur = useCallback((key: string) => {
    setTouched((prev) => ({ ...prev, [key]: true }));
  }, []);

  const handleSubmit = () => {
    if (!canSubmit || submitting) {
      setTouched({ username: true, email: true, password: true });
      return;
    }
    onSubmit(form);
  };

  const email = form.email ?? "";
  const username = form.username ?? "";
  const canSubmit =
    username.trim().length > 0 && isValidEmail(email) && isValidPassword(form.password);

  return (
    <VStack space="xl" style={{ flex: 1 }}>
      <FadeIn>
        <VStack space="sm">
          <Box className="h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Icon as={User} size="lg" className="text-primary" />
          </Box>
          <Heading size="xl" className="text-foreground">
            Create your account
          </Heading>
          <Text size="md" className="text-muted-foreground">
            Enter your details to register your account and get started.
          </Text>
        </VStack>
      </FadeIn>

      {error ? (
        <Alert variant="destructive">
          <AlertText>{error}</AlertText>
        </Alert>
      ) : null}

      <VStack space="md">
        <FormControl isInvalid={touched.username && username.trim().length === 0}>
          <FormControlLabel>
            <FormControlLabelText className="text-foreground">Username</FormControlLabelText>
          </FormControlLabel>
          <Input className="min-h-12 bg-card">
            <InputSlot>
              <InputIcon as={User} className="text-muted-foreground" />
            </InputSlot>
            <InputField
              value={username}
              onChangeText={(text) => update("username", text)}
              onBlur={() => blur("username")}
              placeholder="e.g. siya_kolisi"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              textContentType="username"
            />
          </Input>
          <FormControlError>
            <FormControlErrorText>Please choose a username.</FormControlErrorText>
          </FormControlError>
        </FormControl>

        <FormControl isInvalid={touched.email && !isValidEmail(email)}>
          <FormControlLabel>
            <FormControlLabelText className="text-foreground">Email</FormControlLabelText>
          </FormControlLabel>
          <Input className="min-h-12 bg-card">
            <InputSlot>
              <InputIcon as={Mail} className="text-muted-foreground" />
            </InputSlot>
            <InputField
              value={email}
              onChangeText={(text) => update("email", text)}
              onBlur={() => blur("email")}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
            />
          </Input>
          <FormControlError>
            <FormControlErrorText>Please enter a valid email.</FormControlErrorText>
          </FormControlError>
        </FormControl>

        <FormControl isInvalid={touched.password && !isValidPassword(form.password)}>
          <FormControlLabel>
            <FormControlLabelText className="text-foreground">Password</FormControlLabelText>
          </FormControlLabel>
          <Input className="min-h-12 bg-card">
            <InputSlot>
              <InputIcon as={Lock} className="text-muted-foreground" />
            </InputSlot>
            <InputField
              value={form.password}
              onChangeText={(text) => update("password", text)}
              onBlur={() => blur("password")}
              placeholder="••••••••"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
            />
            <InputSlot
              onPress={() => setShowPassword((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel={
                showPassword ? "Hide password" : "Show password"
              }
              className="min-h-12 min-w-12"
            >
              <InputIcon as={showPassword ? Eye : EyeOff} className="text-muted-foreground" />
            </InputSlot>
          </Input>
          <FormControlHelper>
            <FormControlHelperText>At least 8 characters.</FormControlHelperText>
          </FormControlHelper>
          <FormControlError>
            <FormControlErrorText>Password must be at least 8 characters.</FormControlErrorText>
          </FormControlError>
        </FormControl>
      </VStack>

      <Box style={{ flex: 1 }} />

      <FadeIn delay={0.06}>
        <Button
          variant="default"
          size="lg"
          className="min-h-12"
          onPress={handleSubmit}
          isDisabled={!canSubmit || submitting}
        >
          <ButtonText>{submitting ? "Creating account…" : "Create account"}</ButtonText>
          <ButtonIcon as={Lock} />
        </Button>
      </FadeIn>
    </VStack>
  );
}
