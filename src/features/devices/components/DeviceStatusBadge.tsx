import React from "react";
import { CircleAlert, CircleCheck, WifiOff } from "lucide-react-native";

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
      <Badge className="gap-1 bg-primary">
        <BadgeIcon as={CircleCheck} className="text-primary-foreground" />
        <BadgeText className="text-primary-foreground">
          {STATUS_LABELS[status]}
        </BadgeText>
      </Badge>
    ) : status === "connecting" ? (
      <Badge className="gap-1 bg-primary">
        <Spinner size="small" className="mr-1 text-primary-foreground" />
        <BadgeText className="text-primary-foreground">
          {STATUS_LABELS[status]}
        </BadgeText>
      </Badge>
    ) : (
      <Badge variant="outline" className="gap-1 border-border bg-muted">
        <BadgeIcon as={WifiOff} className="text-muted-foreground" />
        <BadgeText className="text-muted-foreground">
          {STATUS_LABELS[status]}
        </BadgeText>
      </Badge>
    );

  return (
    <HStack
      space="xs"
      accessibilityRole="text"
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${STATUS_LABELS[status]}${hasUpdate ? ", update available" : ""}`}
      className="flex-wrap items-center"
    >
      {statusBadge}
      {hasUpdate ? (
        <Badge variant="outline" className="gap-1 border-border bg-muted">
          <BadgeIcon as={CircleAlert} className="text-destructive" />
          <BadgeText className="text-destructive">Update available</BadgeText>
        </Badge>
      ) : null}
    </HStack>
  );
}
