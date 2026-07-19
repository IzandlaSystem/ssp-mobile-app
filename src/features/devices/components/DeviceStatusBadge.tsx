import React from "react";
import { CircleCheck, Wifi, WifiOff } from "lucide-react-native";

import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { HStack } from "@/components/ui/hstack";
import { Spinner } from "@/components/ui/spinner";

import type { ConnectionStatus } from "../types";

const STATUS_LABELS: Record<ConnectionStatus, string> = {
  connected: "Connected",
  disconnected: "Disconnected",
  connecting: "Connecting",
};

type DeviceStatusBadgeProps = {
  status: ConnectionStatus;
  hasUpdate?: boolean;
};

export function DeviceStatusBadge({
  status,
  hasUpdate = false,
}: DeviceStatusBadgeProps) {
  const statusBadge =
    status === "connected" ? (
      <Badge action="success">
        <BadgeIcon as={CircleCheck} />
        <BadgeText>{STATUS_LABELS[status]}</BadgeText>
      </Badge>
    ) : status === "connecting" ? (
      <Badge action="info" className="bg-primary">
        <Spinner size="small" className="mr-1 text-primary-foreground" />
        <BadgeText>{STATUS_LABELS[status]}</BadgeText>
      </Badge>
    ) : (
      <Badge action="muted" variant="outline" className="border-border bg-muted">
        <BadgeIcon as={WifiOff} />
        <BadgeText>{STATUS_LABELS[status]}</BadgeText>
      </Badge>
    );

  return (
    <HStack space="xs" className="flex-wrap items-center">
      {statusBadge}
      {hasUpdate ? (
        <Badge action="muted" variant="outline" className="border-border">
          <BadgeIcon as={Wifi} />
          <BadgeText>Update available</BadgeText>
        </Badge>
      ) : null}
    </HStack>
  );
}
