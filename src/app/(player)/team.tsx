import React from "react";
import { router } from "expo-router";
import {
  Shield,
  CalendarDays,
  Users,
  Target,
  LayoutGrid,
  MapPin,
} from "lucide-react-native";

import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";

import { FadeIn } from "../../components/get-started/motion";
import {
  DashboardScreen,
  ScreenHeader,
  SettingsGroup,
  InfoRow,
  MOCK_PLAYER_TEAM_DETAILS,
} from "../../components/dashboard";

export default function PlayerTeamScreen() {
  return (
    <DashboardScreen
      edges={["top", "bottom"]}
      header={<ScreenHeader title="Team" onBack={() => router.back()} />}
    >
      <VStack className="gap-6 pt-2">
        <FadeIn delay={0}>
          <SettingsGroup title="Team details">
            <InfoRow
              icon={Shield}
              label="Team"
              value={MOCK_PLAYER_TEAM_DETAILS.name}
            />
            <InfoRow
              icon={CalendarDays}
              label="Season"
              value={MOCK_PLAYER_TEAM_DETAILS.season}
            />
            <InfoRow
              icon={Users}
              label="Roster size"
              value={String(MOCK_PLAYER_TEAM_DETAILS.rosterSize)}
            />
            <InfoRow
              icon={Target}
              label="Default weekly goal"
              value={MOCK_PLAYER_TEAM_DETAILS.defaultWeeklyGoal}
            />
            <InfoRow
              icon={LayoutGrid}
              label="Position groups"
              value={MOCK_PLAYER_TEAM_DETAILS.positionGroups}
            />
            {/* Player-specific: their own position in the team. */}
            <InfoRow
              icon={MapPin}
              label="Position"
              value={MOCK_PLAYER_TEAM_DETAILS.position}
            />
          </SettingsGroup>
        </FadeIn>
        <Text size="sm" className="text-muted-foreground">Team settings are read-only in SSP. Contact your organisation administrator to request changes.</Text>
      </VStack>
    </DashboardScreen>
  );
}
