import React from "react";
import { Battery, ChevronRight, Smartphone } from "lucide-react-native";

import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import {
  clampBatteryPercent,
  getDeviceAttentionReason,
  getDeviceOperationLabel,
} from "../device-state";
import type { DeviceOperation, RegisteredDevice } from "../types";
import { DeviceStatusBadge } from "./DeviceStatusBadge";

const DATE_TIME_FORMAT = new Intl.DateTimeFormat("en-ZA", {
  dateStyle: "medium",
  timeStyle: "short",
});

const formatLastSync = (value?: string) =>
  value ? DATE_TIME_FORMAT.format(new Date(value)) : "Never";

type DeviceRowProps = {
  device: RegisteredDevice;
  activeOperation?: DeviceOperation;
  assignedPlayerName?: string;
  isHighlighted?: boolean;
  onPress: () => void;
};

export function DeviceRow({
  device,
  activeOperation,
  assignedPlayerName,
  isHighlighted = false,
  onPress,
}: DeviceRowProps) {
  const hasUpdate =
    device.availableFirmwareVersion !== undefined &&
    device.availableFirmwareVersion !== device.firmwareVersion;
  const assignment = assignedPlayerName ? `, assigned to ${assignedPlayerName}` : "";
  const update = hasUpdate ? ", update available" : "";
  const highlight = isHighlighted ? ", newly added" : "";
  const batteryPercent = clampBatteryPercent(device.batteryPercent);
  const lastSync = formatLastSync(device.lastSyncedAt);
  const operationLabel = getDeviceOperationLabel(device.id, activeOperation);
  const attentionReason = getDeviceAttentionReason(device);
  const operation = operationLabel ? `, ${operationLabel}` : "";
  const attention = attentionReason
    ? `, Attention needed, ${attentionReason}`
    : "";

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${device.name}, ${device.serialNumber}, ${device.connectionStatus}, ${batteryPercent}% battery, Last sync ${lastSync}${assignment}${update}${operation}${attention}${highlight}`}
      accessibilityState={{ selected: isHighlighted }}
      className={`min-h-12 flex-row items-center gap-3 px-4 py-3 data-[active=true]:bg-muted ${isHighlighted ? "border border-primary bg-primary/10" : ""}`}
    >
      <HStack className="h-8 w-8 items-center justify-center rounded-lg bg-muted">
        <Icon as={Smartphone} size="sm" className="text-muted-foreground" />
      </HStack>
      <VStack space="xs" className="min-w-0 flex-1">
        <HStack space="sm" className="flex-1 flex-wrap items-start justify-between">
          <Text size="md" bold className="min-w-0 flex-1 text-foreground">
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
        <Text size="xs" className="text-muted-foreground">
          Last sync · {lastSync}
        </Text>
        {assignedPlayerName ? (
          <Text size="xs" className="text-muted-foreground">
            {assignedPlayerName}
          </Text>
        ) : null}
        {operationLabel ? (
          <Text size="xs" bold className="text-primary">
            {operationLabel}
          </Text>
        ) : null}
        {attentionReason ? (
          <Text size="xs" bold className="text-destructive">
            Attention needed · {attentionReason}
          </Text>
        ) : null}
        <DeviceStatusBadge status={device.connectionStatus} hasUpdate={hasUpdate} />
      </VStack>
      <Icon
        as={ChevronRight}
        size="md"
        className="text-muted-foreground"
      />
    </Pressable>
  );
}
