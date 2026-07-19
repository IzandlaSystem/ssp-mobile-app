import React from "react";
import { Battery, ChevronRight, Smartphone } from "lucide-react-native";

import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import { clampBatteryPercent } from "../device-state";
import type { RegisteredDevice } from "../types";
import { DeviceStatusBadge } from "./DeviceStatusBadge";

type DeviceRowProps = {
  device: RegisteredDevice;
  assignedPlayerName?: string;
  onPress: () => void;
};

export function DeviceRow({
  device,
  assignedPlayerName,
  onPress,
}: DeviceRowProps) {
  const hasUpdate =
    device.availableFirmwareVersion !== undefined &&
    device.availableFirmwareVersion !== device.firmwareVersion;
  const assignment = assignedPlayerName ? `, assigned to ${assignedPlayerName}` : "";
  const update = hasUpdate ? ", update available" : "";
  const batteryPercent = clampBatteryPercent(device.batteryPercent);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${device.name}, ${device.serialNumber}, ${device.connectionStatus}, ${batteryPercent}% battery${assignment}${update}`}
      className="min-h-12 active:opacity-70 flex-row items-center gap-3 px-4 py-3"
    >
      <HStack className="h-8 w-8 items-center justify-center rounded-lg bg-muted">
        <Icon as={Smartphone} size="sm" className="text-muted-foreground" />
      </HStack>
      <VStack space="xs" className="min-w-0 flex-1">
        <HStack space="sm" className="items-center justify-between">
          <Text size="md" bold isTruncated className="flex-1 text-foreground">
            {device.name}
          </Text>
          <HStack space="xs" className="items-center">
            <Icon as={Battery} size="sm" className="text-muted-foreground" />
            <Text size="xs" className="text-muted-foreground">
              {batteryPercent}%
            </Text>
          </HStack>
        </HStack>
        <Text size="xs" className="text-muted-foreground">
          {device.serialNumber}
        </Text>
        {assignedPlayerName ? (
          <Text size="xs" className="text-muted-foreground">
            {assignedPlayerName}
          </Text>
        ) : null}
        <DeviceStatusBadge status={device.connectionStatus} hasUpdate={hasUpdate} />
      </VStack>
      <Icon
        as={ChevronRight}
        size="md"
        accessible={false}
        importantForAccessibility="no"
        className="text-muted-foreground"
      />
    </Pressable>
  );
}
