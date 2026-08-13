import { useCallback, useEffect, useState } from "react";
import {
  AccessibilityInfo,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { router } from "expo-router";
import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";
import { AnimatePresence, Motion } from "@legendapp/motion";
import { ChevronLeft } from "lucide-react-native";

import { Box } from "@/components/ui/box";
import { Button, ButtonText, ButtonIcon } from "@/components/ui/button";
import { SafeAreaView } from "@/components/ui/safe-area-view";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";

import {
  ProgressBar,
  ReduceMotionProvider,
} from "../components/get-started/motion";

import { setOnboardingComplete } from "../lib/onboarding";
import { setUserRole, type Role } from "../lib/session";
import { supabase } from "../lib/supabase";
import { api, ApiError } from "../lib/api";

import { RoleStep } from "../components/get-started/RoleStep";
import { CoachContactStep } from "../components/get-started/CoachContactStep";
import { PlayerTypeStep } from "../components/get-started/PlayerTypeStep";
import { OrganisationStep } from "../components/get-started/OrganisationStep";
import { PersonalDetailsStep } from "../components/get-started/PersonalDetailsStep";
import { PhysicalProfileStep } from "../components/get-started/PhysicalProfileStep";
import { AccountStep } from "../components/get-started/AccountStep";

export type PlayerType = "individual" | "organisation";

export type Organisation = {
  id: string;
  name: string;
  type: "team" | "club";
  openJoin: boolean;
  contactEmail?: string;
};

export type GetStartedData = {
  role?: Role;
  playerType?: PlayerType;
  organisation?: Organisation;
  personal: {
    name: string;
    surname: string;
    dateOfBirth?: Date;
    location: string;
  };
  physical: {
    heightCm?: number;
    weightKg?: number;
    sports: string[];
  };
  account: {
    username: string;
    email: string;
    password: string;
  };
};

const ORGANISATIONS: Organisation[] = [
  { id: "1", name: "Izandla Academy", type: "club", openJoin: true },
  { id: "2", name: "Western Province RFC", type: "team", openJoin: false, contactEmail: "admin@wprugby.co.za" },
  { id: "3", name: "Maties Cricket Club", type: "club", openJoin: true },
  { id: "4", name: "Springbok Sevens", type: "team", openJoin: false, contactEmail: "sevens@sarugby.co.za" },
];

const SPORTS = [
  "Rugby",
  "Cricket",
  "Football",
  "Netball",
  "Hockey",
  "Tennis",
  "Athletics",
  "Swimming",
  "Cycling",
  "Golf",
];

type StepConfig =
  | { id: "role"; title: string }
  | { id: "coach-contact"; title: string }
  | { id: "player-type"; title: string }
  | { id: "organisation"; title: string }
  | { id: "personal"; title: string }
  | { id: "physical"; title: string }
  | { id: "account"; title: string };

function getSteps(data: GetStartedData, coachRegisterMode = false): StepConfig[] {
  const steps: StepConfig[] = [{ id: "role", title: "Get Started" }];

  if (data.role === "coach") {
    steps.push({ id: "coach-contact", title: "Coach Access" });
    if (!coachRegisterMode) return steps;
  } else {
    steps.push({ id: "player-type", title: "Player Type" });

    if (data.playerType === "organisation") {
      steps.push({ id: "organisation", title: "Organisation" });
    }
  }

  steps.push(
    { id: "personal", title: "Personal Details" },
    { id: "physical", title: "Physical Profile" },
    { id: "account", title: "Account Details" }
  );

  return steps;
}

export default function GetStarted() {
  const [data, setData] = useState<GetStartedData>({
    personal: { name: "", surname: "", location: "" },
    physical: { sports: [] },
    account: { username: "", email: "", password: "" },
  });

  const [activeStepId, setActiveStepId] = useState<StepConfig["id"]>("role");
  const [direction, setDirection] = useState<1 | -1>(1);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [coachRegisterMode, setCoachRegisterMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const steps = getSteps(data, coachRegisterMode);
  const activeIndex = steps.findIndex((s) => s.id === activeStepId);
  const activeStep = steps[activeIndex];
  const progress = Math.max(
    1,
    Math.round(((activeIndex + 1) / steps.length) * 100)
  );

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    });
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (val) => setReduceMotion(!!val)
    );
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  const goBack = useCallback(() => {
    void impactAsync(ImpactFeedbackStyle.Light);
    if (activeIndex > 0) {
      setDirection(-1);
      setActiveStepId(steps[activeIndex - 1].id);
    } else {
      router.back();
    }
  }, [activeIndex, steps]);

  const navigateTo = useCallback((id: StepConfig["id"]) => {
    void impactAsync(ImpactFeedbackStyle.Light);
    setDirection(1);
    setActiveStepId(id);
  }, []);

  const updateData = useCallback(<K extends keyof GetStartedData>(
    key: K,
    value: GetStartedData[K]
  ) => {
    setData((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleRoleSelect = (role: Role) => {
    updateData("role", role);
    if (role === "coach") {
      navigateTo("coach-contact");
    } else {
      navigateTo("player-type");
    }
  };

  const handlePlayerTypeSelect = (type: PlayerType) => {
    updateData("playerType", type);
    if (type === "organisation") {
      navigateTo("organisation");
    } else {
      navigateTo("personal");
    }
  };

  const handleOrganisationSelect = (org: Organisation) => {
    updateData("organisation", org);
    navigateTo("personal");
  };

  const handlePersonalNext = (personal: GetStartedData["personal"]) => {
    updateData("personal", personal);
    navigateTo("physical");
  };

  const handlePhysicalNext = (physical: GetStartedData["physical"]) => {
    updateData("physical", physical);
    navigateTo("account");
  };

  const handleAccountSubmit = async (account: GetStartedData["account"]) => {
    updateData("account", account);
    setSubmitting(true);
    setAuthError(null);

    const role = data.role ?? "coach";
    const fullName = `${data.personal.name} ${data.personal.surname}`.trim() || account.username;

    try {
      const { error: signUpError } = await supabase.auth.signUp({
        email: account.email.trim(),
        password: account.password,
        options: {
          data: {
            full_name: fullName,
            role: role === "player" ? "athlete" : "coach",
            player_type: data.playerType ?? "individual",
            organisation_id: data.organisation?.id,
            location: data.personal.location,
            height_cm: data.physical.heightCm,
            weight_kg: data.physical.weightKg,
            sports: data.physical.sports,
          },
        },
      });

      if (signUpError) {
        const isUserExists =
          signUpError.message.toLowerCase().includes("already registered") ||
          signUpError.message.toLowerCase().includes("already exists");
        if (isUserExists) {
          const { error: signInError } = await supabase.auth.signInWithPassword({
            email: account.email.trim(),
            password: account.password,
          });
          if (signInError) {
            throw new Error(
              `An account with ${account.email} already exists. Please check your password or log in from the main screen.`
            );
          }
        } else {
          throw signUpError;
        }
      }

      await setOnboardingComplete();
      await setUserRole(role);

      try {
        await api.updateMe({ full_name: fullName });
      } catch {
        // Non-blocking
      }

      router.replace(
        role === "coach"
          ? "/(coach)/(tabs)/home"
          : "/(player)/(tabs)/dashboard",
      );
    } catch (err) {
      const msg =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Account creation failed. Please try again.";
      setAuthError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const canGoBack = activeIndex > 0 || router.canGoBack();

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
          contentContainerStyle={{ flexGrow: 1 }}
        >
          <VStack
            style={{ flex: 1 }}
            className="w-full max-w-lg self-center px-4 pb-6 pt-2 sm:px-6"
          >
            {/* Header */}
            <HStack className="mb-4 items-center justify-between">
              {canGoBack ? (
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
              ) : (
                <Box className="h-9 w-16" />
              )}
              <Text size="sm" className="text-muted-foreground">
                Step {activeIndex + 1} of {steps.length}
              </Text>
            </HStack>

            {/* Progress */}
            <Box className="mb-6">
              <ProgressBar value={progress} />
              <Text
                size="xs"
                className="mt-2 text-center text-muted-foreground"
              >
                {activeStep?.title}
              </Text>
            </Box>

            {/* Step content with sliding transition */}
            <Box style={{ flex: 1 }}>
              <ReduceMotionProvider value={reduceMotion}>
                <AnimatePresence>
                  <Motion.View
                    key={activeStepId}
                    initial={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, x: direction * 30, scale: 0.99 }
                    }
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={
                      reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }
                    }
                    transition={
                      reduceMotion
                        ? { duration: 0, type: "tween" }
                        : { duration: 0.22, type: "tween" }
                    }
                    style={{ flex: 1 }}
                  >
                    {activeStepId === "role" && (
                      <RoleStep onSelect={handleRoleSelect} />
                    )}
                    {activeStepId === "coach-contact" && (
                      <CoachContactStep
                        onRegisterCoach={() => {
                          setCoachRegisterMode(true);
                          navigateTo("personal");
                        }}
                      />
                    )}
                    {activeStepId === "player-type" && (
                      <PlayerTypeStep onSelect={handlePlayerTypeSelect} />
                    )}
                    {activeStepId === "organisation" && (
                      <OrganisationStep
                        organisations={ORGANISATIONS}
                        onSelect={handleOrganisationSelect}
                      />
                    )}
                    {activeStepId === "personal" && (
                      <PersonalDetailsStep
                        value={data.personal}
                        onNext={handlePersonalNext}
                      />
                    )}
                    {activeStepId === "physical" && (
                      <PhysicalProfileStep
                        availableSports={SPORTS}
                        value={data.physical}
                        onNext={handlePhysicalNext}
                      />
                    )}
                    {activeStepId === "account" && (
                      <AccountStep
                        value={data.account}
                        submitting={submitting}
                        error={authError}
                        onSubmit={handleAccountSubmit}
                      />
                    )}
                  </Motion.View>
                </AnimatePresence>
              </ReduceMotionProvider>
            </Box>
          </VStack>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
