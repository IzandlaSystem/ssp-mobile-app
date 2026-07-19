import React from "react";
import { router } from "expo-router";
import {
  Smartphone,
  Shield,
  Building2,
  LogOut,
  Mail,
  Phone,
  Users,
} from "lucide-react-native";

import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallbackText } from "@/components/ui/avatar";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Button, ButtonText, ButtonIcon } from "@/components/ui/button";

import { FadeIn } from "../../../components/get-started/motion";
import {
  DashboardScreen,
  ScreenHeader,
  SettingsGroup,
  SettingsRow,
  InfoRow,
  DevRoleSwitcher,
  MOCK_PLAYER_PROFILE,
} from "../../../components/dashboard";

export default function PlayerProfileScreen() {
  return (
    <DashboardScreen
      edges={["top"]}
      header={<ScreenHeader title="Profile" />}
    >
      <VStack className="gap-6 pt-2">
        {/* 1. Identity header */}
        <FadeIn delay={0}>
          <Card className="items-center rounded-2xl p-6">
            <VStack className="items-center gap-2">
              <Avatar className="h-16 w-16 bg-primary/15">
                <AvatarFallbackText className="text-lg text-foreground">
                  {MOCK_PLAYER_PROFILE.initials}
                </AvatarFallbackText>
              </Avatar>
              <Heading size="xl" className="text-foreground">
                {MOCK_PLAYER_PROFILE.name}
              </Heading>
              <Badge variant="default">
                <BadgeText className="text-primary-foreground">
                  {MOCK_PLAYER_PROFILE.role}
                </BadgeText>
              </Badge>
              <Text size="sm" className="text-muted-foreground">
                {MOCK_PLAYER_PROFILE.team}
              </Text>
            </VStack>
          </Card>
        </FadeIn>

        {/* 2. Info group — read-only label/value rows */}
        <FadeIn delay={0.08}>
          <SettingsGroup title="Details">
            <InfoRow
              icon={Mail}
              label="Email"
              value={MOCK_PLAYER_PROFILE.email}
            />
            <InfoRow
              icon={Phone}
              label="Phone"
              value={MOCK_PLAYER_PROFILE.phone}
            />
            <InfoRow
              icon={Users}
              label="Team"
              value={MOCK_PLAYER_PROFILE.team}
            />
            <InfoRow
              icon={Building2}
              label="Organisation"
              value={MOCK_PLAYER_PROFILE.organisation}
            />
          </SettingsGroup>
        </FadeIn>

        {/* 3. Settings group — push rows */}
        <FadeIn delay={0.16}>
          <SettingsGroup title="Settings">
            <SettingsRow
              icon={Smartphone}
              label="Device"
              onPress={() => router.push("/(player)/device")}
            />
            <SettingsRow
              icon={Shield}
              label="Team"
              onPress={() => router.push("/(player)/team")}
            />
            <SettingsRow
              icon={Building2}
              label="Organisation"
              onPress={() => router.push("/(player)/organisation")}
            />
          </SettingsGroup>
        </FadeIn>

        {/* 4. Dev role switcher — switches to coach */}
        <FadeIn delay={0.24}>
          <VStack className="gap-2">
            <Text size="xs" className="pl-1 uppercase text-muted-foreground">
              Developer
            </Text>
            <DevRoleSwitcher />
          </VStack>
        </FadeIn>

        {/* 5. Sign out — mock only */}
        <FadeIn delay={0.32}>
          <Button
            variant="ghost"
            className="h-11 self-start bg-destructive/10"
            isDisabled
            accessibilityLabel="Sign out unavailable in preview"
          >
            <ButtonIcon as={LogOut} className="text-destructive" />
            <ButtonText className="text-destructive">Sign out</ButtonText>
          </Button>
          <Text size="xs" className="text-muted-foreground">
            Authentication is not connected in this preview.
          </Text>
        </FadeIn>
      </VStack>
    </DashboardScreen>
  );
}
