import React, { useEffect, useState } from "react";
import { router } from "expo-router";
import { Smartphone, Shield, Building2, Mail, Phone, Users, MapPin } from "lucide-react-native";
import type { User } from "@supabase/supabase-js";

import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallbackText } from "@/components/ui/avatar";
import { Badge, BadgeText } from "@/components/ui/badge";

import { FadeIn } from "../../../components/get-started/motion";
import {
  DashboardScreen,
  ScreenHeader,
  SettingsGroup,
  SettingsRow,
  InfoRow,
  MOCK_COACH_PROFILE,
  LegalSettingsRows,
  LogoutSettingsRow,
} from "../../../components/dashboard";
import { useApiMe } from "../../../hooks/use-api-me";
import { supabase } from "../../../lib/supabase";

export default function CoachProfileScreen() {
  const profile = useApiMe();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) setUser(data.user);
    });
  }, []);

  const meta = user?.user_metadata ?? {};
  const name = profile.data?.full_name || meta.full_name || MOCK_COACH_PROFILE.name;
  const email = profile.data?.email || user?.email || MOCK_COACH_PROFILE.email;
  const location = meta.location || "Not specified";
  const organisation = meta.organisation_id || MOCK_COACH_PROFILE.organisation;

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
                  {name
                    .split(/\s+/)
                    .map((part: string) => part[0])
                    .join("")
                    .slice(0, 2)}
                </AvatarFallbackText>
              </Avatar>
              <Heading size="xl" className="text-foreground">
                {name}
              </Heading>
              <Badge variant="default">
                <BadgeText className="text-primary-foreground">
                  Head Coach
                </BadgeText>
              </Badge>
              <Text size="sm" className="text-muted-foreground">
                {organisation}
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
              value={email}
            />
            <InfoRow
              icon={Phone}
              label="Phone"
              value={profile.data?.phone ?? "Not provided"}
            />
            <InfoRow
              icon={MapPin}
              label="Location"
              value={location}
            />
            <InfoRow icon={Users} label="Team" value={MOCK_COACH_PROFILE.team} />
            <InfoRow
              icon={Building2}
              label="Organisation"
              value={organisation}
            />
          </SettingsGroup>
        </FadeIn>

        {/* 3. Settings group — push rows */}
        <FadeIn delay={0.16}>
          <SettingsGroup title="Settings">
            <SettingsRow
              icon={Smartphone}
              label="Device"
              onPress={() => router.push("/(coach)/device")}
            />
            <SettingsRow
              icon={Shield}
              label="Team"
              onPress={() => router.push("/(coach)/team")}
            />
            <SettingsRow
              icon={Building2}
              label="Organisation"
              onPress={() => router.push("/(coach)/organisation")}
            />
            <LegalSettingsRows />
            <LogoutSettingsRow />
          </SettingsGroup>
        </FadeIn>

        {profile.error ? (
          <FadeIn delay={0.32}>
            <Text size="xs" className="text-destructive">
              {profile.error}
            </Text>
          </FadeIn>
        ) : null}
      </VStack>
    </DashboardScreen>
  );
}
