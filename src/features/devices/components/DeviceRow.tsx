import React from "react";
import { ChevronRight, Smartphone } from "lucide-react-native";

import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import type { RegisteredDevice } from "../types";
import { DeviceStatusBadge } from "./DeviceStatusBadge";

type DeviceRowProps = {
  device: RegisteredDevice;
  assignedPlayerName?: string;
  isHighlighted?: boolean;
  onPress: () => void;
};

export function DeviceRow({
  device,
  assignedPlayerName,
  isHighlighted = false,
  onPress,
}: DeviceRowProps) {
  const assignment = assignedPlayerName
    ? `, assigned to ${assignedPlayerName}`
    : "";
  const battery =
    device.batteryPercent !== undefined
      ? `, ${Math.round(device.batteryPercent)}% battery`
      : "";
  const firmware = device.firmwareVersion
    ? `, Firmware ${device.firmwareVersion}`
    : "";
  const bound = device.isBoundOnThisPhone ? "" : ", Pair on this phone to connect";
  const highlight = isHighlighted ? ", newly added" : "";

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${device.name}, ${device.model}, Inventory ID ${device.inventoryId}, ${device.connectionStatus}${battery}${firmware}${assignment}${bound}${highlight}`}
      accessibilityState={{ selected: isHighlighted }}
      className={`min-h-12 flex-row items-center gap-3 px-4 py-3 data-[active=true]:bg-muted ${isHighlighted ? "border border-primary bg-primary/10" : ""}`}
    >
      <HStack className="h-8 w-8 items-center justify-center rounded-lg bg-muted">
        <Icon as={Smartphone} size="sm" className="text-muted-foreground" />
      </HStack>
      <VStack space="xs" className="min-w-0 flex-1">
        <VStack space="sm">
          <Text size="md" bold className="text-foreground">
            {device.name}
          </Text>
          <DeviceStatusBadge status={device.connectionStatus} hasUpdate={false} />
        </VStack>
        <Text size="xs" className="text-muted-foreground">
          {device.model} · Inventory ID {device.inventoryId}
        </Text>
        {assignedPlayerName ? (
          <Text size="xs" className="text-muted-foreground">
            {assignedPlayerName}
          </Text>
        ) : null}
        {device.batteryPercent !== undefined ? (
          <Text size="xs" className="text-muted-foreground">
            Battery {Math.round(device.batteryPercent)}%
          </Text>
        ) : null}
        {device.firmwareVersion ? (
          <Text size="xs" className="text-muted-foreground">
            Firmware {device.firmwareVersion}
          </Text>
        ) : null}
        {!device.isBoundOnThisPhone ? (
          <Text size="xs" bold className="text-destructive">
            Pair on this phone to connect
          </Text>
        ) : null}
      </VStack>
      <Icon as={ChevronRight} size="md" className="text-muted-foreground" />
    </Pressable>
  );
}