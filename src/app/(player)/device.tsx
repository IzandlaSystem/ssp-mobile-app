import React, { useState } from "react";
import { router } from "expo-router";
import {
  Smartphone,
  Battery,
  RefreshCw,
  Cpu,
  Download,
} from "lucide-react-native";

import { VStack } from "@/components/ui/vstack";

import { FadeIn } from "../../components/get-started/motion";
import {
  DashboardScreen,
  ScreenHeader,
  SettingsGroup,
  SettingsRow,
  InfoRow,
  MOCK_PLAYER_DEVICE,
} from "../../components/dashboard";

export default function PlayerDeviceScreen() {
  // TODO(units): persist unit preference — out of scope this phase. `true` = km.
  const [unitsKm, setUnitsKm] = useState(true);

  return (
    <DashboardScreen
      edges={["top", "bottom"]}
      header={<ScreenHeader title="Device" onBack={() => router.back()} />}
    >
      <VStack className="gap-6 pt-2">
        <FadeIn delay={0}>
          <SettingsGroup title="Paired SSP-S1">
            <InfoRow
              icon={Smartphone}
              label="Device"
              value={MOCK_PLAYER_DEVICE.name}
            />
            <InfoRow
              icon={Battery}
              label="Battery"
              value={String(MOCK_PLAYER_DEVICE.battery)}
              valueSuffix="%"
            />
            <InfoRow
              icon={RefreshCw}
              label="Last sync"
              value={MOCK_PLAYER_DEVICE.lastSync}
            />
            <InfoRow
              icon={Cpu}
              label="Firmware"
              value={MOCK_PLAYER_DEVICE.firmware}
            />
          </SettingsGroup>
        </FadeIn>

        <FadeIn delay={0.08}>
          <SettingsGroup title="Device settings">
            <InfoRow
              icon={RefreshCw}
              label="Sync now"
              value="Not connected"
            />
            <SettingsRow
              icon={Smartphone}
              label={`Units (${unitsKm ? "km" : "mi"})`}
              trailing="switch"
              value={unitsKm}
              onToggle={(next) => setUnitsKm(next)}
            />
            <InfoRow
              icon={Download}
              label="Check for updates"
              value="Not connected"
            />
          </SettingsGroup>
        </FadeIn>
      </VStack>
    </DashboardScreen>
  );
}
