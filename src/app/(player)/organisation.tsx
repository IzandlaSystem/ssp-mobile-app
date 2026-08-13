import React from "react";
import { router } from "expo-router";
import { Building2, Users, CreditCard, BadgeCheck } from "lucide-react-native";

import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";

import { FadeIn } from "../../components/get-started/motion";
import {
  DashboardScreen,
  ScreenHeader,
  SettingsGroup,
  InfoRow,
  MOCK_PLAYER_ORG_DETAILS,
} from "../../components/dashboard";

export default function PlayerOrganisationScreen() {
  return (
    <DashboardScreen
      edges={["top", "bottom"]}
      header={
        <ScreenHeader title="Organisation" onBack={() => router.back()} />
      }
    >
      <VStack className="gap-6 pt-2">
        <FadeIn delay={0}>
          <SettingsGroup title="Details">
            <InfoRow
              icon={Building2}
              label="Organisation"
              value={MOCK_PLAYER_ORG_DETAILS.name}
            />
            <InfoRow
              icon={Users}
              label="Members"
              value={String(MOCK_PLAYER_ORG_DETAILS.memberCount)}
            />
            <InfoRow
              icon={BadgeCheck}
              label="Your role"
              value={MOCK_PLAYER_ORG_DETAILS.role}
            />
          </SettingsGroup>
        </FadeIn>

        <FadeIn delay={0.08}>
          <Text size="sm" className="text-muted-foreground">Not available in SSP. Contact your organisation administrator for billing or member changes.</Text>
          <SettingsGroup title="Manage">
            <InfoRow
              icon={CreditCard}
              label="Manage billing"
              value="Not connected"
            />
            <InfoRow
              icon={Users}
              label="Members directory"
              value="Not connected"
            />
          </SettingsGroup>
        </FadeIn>
      </VStack>
    </DashboardScreen>
  );
}
