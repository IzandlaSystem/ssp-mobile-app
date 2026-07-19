import React from "react";
import { CalendarClock } from "lucide-react-native";

import { Box } from "@/components/ui/box";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Avatar, AvatarFallbackText } from "@/components/ui/avatar";
import { Progress, ProgressFilledTrack } from "@/components/ui/progress";

import { FadeIn } from "../../../components/get-started/motion";
import {
  DashboardScreen,
  ScreenHeader,
  SectionHeader,
  TargetProgressCard,
  MOCK_TODAY_PLAN,
  MOCK_EXERCISES,
  MOCK_ASSIGNED_COACH,
  MOCK_PLAYER_TARGETS,
} from "../../../components/dashboard";

export default function PlayerTrainerScreen() {
  // Weekly goal reuses the player's personal Distance target (Phase 5).
  const weeklyGoal = MOCK_PLAYER_TARGETS[0];

  return (
    <DashboardScreen
      edges={["top"]}
      header={<ScreenHeader title="Trainer" subtitle="Your assigned plan" />}
    >
      <VStack className="gap-6 pt-2">
        {/* 1. Today's session — hero card */}
        <FadeIn delay={0.08}>
          <Card className="rounded-2xl p-4">
            <HStack className="items-center gap-3 pb-2">
              <HStack className="h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Icon as={CalendarClock} size="md" className="text-primary" />
              </HStack>
              <VStack className="flex-1 gap-0.5">
                <Heading size="sm" className="text-foreground">
                  {MOCK_TODAY_PLAN.title}
                </Heading>
                <Text size="xs" className="text-muted-foreground">
                  {MOCK_TODAY_PLAN.meta}
                </Text>
              </VStack>
            </HStack>
            <Text size="sm" className="text-foreground">
              {MOCK_TODAY_PLAN.focus}
            </Text>
          </Card>
        </FadeIn>

        {/* 2. Assigned exercises */}
        <FadeIn delay={0.16}>
          <VStack className="gap-3">
            <SectionHeader title="Assigned exercises" />
            {MOCK_EXERCISES.map((ex) => (
              <Card key={ex.id} className="rounded-2xl p-3">
                <VStack className="gap-2">
                  <HStack className="items-center justify-between">
                    <Text size="md" className="font-medium text-foreground">
                      {ex.name}
                    </Text>
                    <Text size="sm" className="text-muted-foreground">
                      {ex.setsReps}
                    </Text>
                  </HStack>
                  <HStack className="items-center gap-3">
                    <Progress
                      value={ex.intensityPct}
                      className="flex-1"
                    >
                      {/* Explicit width is required: the generated gluestack
                          Progress doesn't wire `value` → fill width internally,
                          so ProgressFilledTrack stays at 0% without this. Same
                          pattern as TargetProgressCard. */}
                      <ProgressFilledTrack
                        style={{ width: `${ex.intensityPct}%` }}
                      />
                    </Progress>
                    <Text size="xs" className="w-10 shrink-0 text-right font-medium text-foreground">
                      {ex.intensityPct}%
                    </Text>
                  </HStack>
                </VStack>
              </Card>
            ))}
          </VStack>
        </FadeIn>

        {/* 3. Assigned coach */}
        <FadeIn delay={0.24}>
          <Card className="rounded-2xl p-4">
            <HStack className="items-center gap-3">
              <Avatar className="h-12 w-12 bg-primary/15">
                <AvatarFallbackText className="text-foreground">
                  {MOCK_ASSIGNED_COACH.initials}
                </AvatarFallbackText>
              </Avatar>
              <VStack className="flex-1 gap-0.5">
                <Heading size="sm" className="text-foreground">
                  {MOCK_ASSIGNED_COACH.name}
                </Heading>
                <Text size="xs" className="text-muted-foreground">
                  {MOCK_ASSIGNED_COACH.team}
                </Text>
                <Text size="xs" className="text-muted-foreground">
                  Next session: {MOCK_ASSIGNED_COACH.nextSession}
                </Text>
              </VStack>
            </HStack>
          </Card>
        </FadeIn>

        {/* 4. Weekly goal */}
        <FadeIn delay={0.32}>
          <TargetProgressCard
            label="Weekly goal"
            value={weeklyGoal.value}
            target={weeklyGoal.target}
            unit={weeklyGoal.unit}
            delta={weeklyGoal.delta}
          />
        </FadeIn>
      </VStack>
    </DashboardScreen>
  );
}
