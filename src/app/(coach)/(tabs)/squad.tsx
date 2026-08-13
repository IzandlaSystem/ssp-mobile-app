import React, { useState } from "react";
import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";
import { Search, Target, X, Users } from "lucide-react-native";

import { HStack } from "@/components/ui/hstack";
import { Box } from "@/components/ui/box";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import { Button, ButtonText, ButtonIcon } from "@/components/ui/button";
import { Pressable } from "@/components/ui/pressable";
import { Icon } from "@/components/ui/icon";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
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
  const [query, setQuery] = useState("");
  const [positionFilter, setPositionFilter] = useState<PositionFilter>("All");
  const normalizedQuery = query.trim().toLowerCase();
  const filteredPlayers = MOCK_PLAYERS.filter(
    (player) =>
      (positionFilter === "All" || player.position === positionFilter) &&
      player.name.toLowerCase().includes(normalizedQuery),
  );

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
        {/* 2. Action bar — read-only goals + local session demo */}
        <FadeIn delay={0.08}>
          <HStack>
            <Button
              variant="outline"
              onPress={() => setGoalsOpen(true)}
              accessibilityLabel="View weekly goals"
              className="min-h-12 flex-1"
            >
              <ButtonIcon as={Target} />
              <ButtonText>View Goals</ButtonText>
            </Button>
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

        <Input className="min-h-12" accessibilityLabel="Search squad">
          <InputSlot><InputIcon as={Search} /></InputSlot>
          <InputField placeholder="Search players" value={query} onChangeText={setQuery} />
        </Input>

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
                  className={`min-h-12 items-center justify-center rounded-full border px-4 ${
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
          <VStack space="sm" accessibilityRole="list">
            {filteredPlayers.map((player) => (
              <PlayerRow
                key={player.id}
                name={player.name}
                position={player.position}
                status={player.status}
                metric={player.weeklyLoad.toLocaleString()}
                metricLabel="AU"
              />
            ))}
            {filteredPlayers.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No matching players"
                subtitle="Try another name or position."
              />
            ) : null}
          </VStack>
        </FadeIn>
      </VStack>

      {/* Weekly goals are read-only until persistence is connected. */}
      <Modal isOpen={goalsOpen} onClose={() => setGoalsOpen(false)} size="sm">
        <ModalBackdrop />
        <ModalContent>
          <ModalHeader>
            <HStack className="items-center gap-2">
              <Icon as={Target} size="sm" className="text-primary" />
              <Heading size="md" className="text-foreground">
                Weekly goals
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
            <Button
              variant="outline"
              onPress={() => setGoalsOpen(false)}
              accessibilityLabel="Close weekly goals"
              className="min-h-12 w-full"
            >
              <ButtonText>Close</ButtonText>
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </DashboardScreen>
  );
}
