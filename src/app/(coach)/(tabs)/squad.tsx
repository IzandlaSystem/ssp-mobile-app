import React, { useState } from "react";
import { AccessibilityInfo } from "react-native";
import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";
import { Play, Square, Target, X, Users } from "lucide-react-native";

import { Box } from "@/components/ui/box";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import { Button, ButtonText, ButtonIcon } from "@/components/ui/button";
import { Pressable } from "@/components/ui/pressable";
import { Icon } from "@/components/ui/icon";
import {
  Modal,
  ModalBackdrop,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
} from "@/components/ui/modal";

import { FadeIn } from "../../../components/get-started/motion";
import {
  DashboardScreen,
  ScreenHeader,
  PlayerRow,
  EmptyState,
  MOCK_PLAYERS,
  MOCK_TARGETS,
} from "../../../components/dashboard";

const POSITION_FILTERS = ["All", "GK", "DEF", "MID", "FWD"] as const;
type PositionFilter = (typeof POSITION_FILTERS)[number];

export default function CoachSquadScreen() {
  const [goalsOpen, setGoalsOpen] = useState(false);
  // TODO(session): no real session logic — visual toggle only.
  const [sessionActive, setSessionActive] = useState(false);
  const [positionFilter, setPositionFilter] = useState<PositionFilter>("All");
  // TODO(player drill-down): tapping a row only toggles selection here;
  // navigation to a player detail screen is out of scope this pass.
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const toggleSelection = (id: string) => {
    void impactAsync(ImpactFeedbackStyle.Light);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSession = () => {
    void impactAsync(ImpactFeedbackStyle.Light);
    setSessionActive((v) => {
      const next = !v;
      // Haptics alone don't convey state to non-sighted users; announce the
      // change so VoiceOver/TalkBack hears a clean confirmation.
      AccessibilityInfo.announceForAccessibility(
        next ? "Session started" : "Session stopped",
      );
      return next;
    });
  };

  const filteredPlayers =
    positionFilter === "All"
      ? MOCK_PLAYERS
      : MOCK_PLAYERS.filter((p) => p.position === positionFilter);

  return (
    <DashboardScreen
      edges={["top"]}
      header={
        <FadeIn delay={0}>
          <ScreenHeader title="Squad" subtitle="Izandla Academy" />
        </FadeIn>
      }
    >
      <VStack className="gap-5 pt-2">
        {/* 2. Action bar — Set Goals + Start/Stop Session */}
        <FadeIn delay={0.08}>
          <HStack className="gap-3">
            <Button
              variant="outline"
              className="h-11 flex-1"
              onPress={() => setGoalsOpen(true)}
              accessibilityLabel="Set weekly goals"
            >
              <ButtonIcon as={Target} />
              <ButtonText>Set Goals</ButtonText>
            </Button>
            {sessionActive ? (
              <Button
                variant="destructive"
                className="h-11 flex-1"
                onPress={toggleSession}
                accessibilityLabel="Stop session"
              >
                <Box className="mr-1 h-2 w-2 rounded-full border border-destructive bg-white" />
                <ButtonText>Stop Session</ButtonText>
              </Button>
            ) : (
              <Button
                variant="default"
                className="h-11 flex-1"
                onPress={toggleSession}
                accessibilityLabel="Start session"
              >
                <ButtonIcon as={Play} />
                <ButtonText>Start Session</ButtonText>
              </Button>
            )}
          </HStack>
        </FadeIn>

        {/* 3. Team summary strip */}
        <FadeIn delay={0.16}>
          <Box className="rounded-xl bg-muted px-4 py-3">
            <Text size="sm" className="text-muted-foreground">
              {MOCK_PLAYERS.filter((p) => p.status === "active").length} active
              · avg load 2,710 AU
            </Text>
          </Box>
        </FadeIn>

        {/* 4. Position filter chips */}
        <FadeIn delay={0.24}>
          <HStack className="flex-row flex-wrap gap-2">
            {POSITION_FILTERS.map((pos) => {
              const selected = positionFilter === pos;
              return (
                <Pressable
                  key={pos}
                  onPress={() => {
                    void impactAsync(ImpactFeedbackStyle.Light);
                    setPositionFilter(pos);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Filter by ${pos}`}
                  hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                  className={`h-9 items-center justify-center rounded-full border px-4 ${
                    selected
                      ? "border-primary bg-primary"
                      : "border-border bg-card"
                  }`}
                >
                  <Text
                    size="sm"
                    className={
                      selected ? "text-primary-foreground" : "text-foreground"
                    }
                  >
                    {pos}
                  </Text>
                </Pressable>
              );
            })}
          </HStack>
        </FadeIn>

        {/* 5. Player list */}
        <FadeIn delay={0.32}>
          <VStack className="gap-2">
            {filteredPlayers.map((player) => (
              <PlayerRow
                key={player.id}
                name={player.name}
                position={player.position}
                status={player.status}
                metric={player.weeklyLoad.toLocaleString()}
                metricLabel="AU"
                selected={selectedIds.has(player.id)}
                onPress={() => toggleSelection(player.id)}
              />
            ))}
            {filteredPlayers.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No players"
                subtitle="No players in this position."
              />
            ) : null}
          </VStack>
        </FadeIn>
      </VStack>

      {/* Set Goals modal — mock only, no persistence. */}
      <Modal isOpen={goalsOpen} onClose={() => setGoalsOpen(false)} size="sm">
        <ModalBackdrop />
        <ModalContent>
          <ModalHeader>
            <HStack className="items-center gap-2">
              <Icon as={Target} size="sm" className="text-primary" />
              <Heading size="md" className="text-foreground">
                Set weekly goals
              </Heading>
            </HStack>
            <ModalCloseButton accessibilityLabel="Close">
              <Icon as={X} size="md" className="text-foreground" />
            </ModalCloseButton>
          </ModalHeader>
          <ModalBody>
            <VStack className="gap-3">
              {MOCK_TARGETS.map((t) => (
                <HStack
                  key={t.label}
                  className="items-center justify-between rounded-lg border border-border bg-card px-3 py-2"
                >
                  <Text size="sm" className="text-muted-foreground">
                    {t.label}
                  </Text>
                  <Text size="sm" className="font-medium text-foreground">
                    {t.target.toLocaleString()}
                    {t.unit ? ` ${t.unit}` : ""}
                  </Text>
                </HStack>
              ))}
            </VStack>
          </ModalBody>
          <ModalFooter>
            {/* TODO(goals): persist goal changes — out of scope this phase. */}
            <Button
              variant="ghost"
              className="h-11 flex-1"
              onPress={() => setGoalsOpen(false)}
              accessibilityLabel="Cancel"
            >
              <ButtonText>Cancel</ButtonText>
            </Button>
            <Button
              className="h-11 flex-1"
              onPress={() => setGoalsOpen(false)}
              accessibilityLabel="Save goals"
            >
              <ButtonText>Save</ButtonText>
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </DashboardScreen>
  );
}
