import React from "react";
import {
  BatteryMedium,
  CheckCircle2,
  CircleAlert,
  CloudUpload,
  PackagePlus,
  Radio,
  RefreshCw,
  WifiOff,
} from "lucide-react-native";

import { Button, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import type { DeviceReadiness } from "../../features/devices/device-state";
import { DASHBOARD_MAX_FONT_SIZE_MULTIPLIER } from "./dashboard-helpers";

export type DeviceReadinessCardProps = {
  readonly readiness: DeviceReadiness;
  readonly title: string;
  readonly onPress: () => void;
};

const STATUS_PRESENTATION: Record<
  DeviceReadiness["state"],
  { icon: typeof Radio; iconClassName: string; label: string }
> = {
  attention: {
    icon: CircleAlert,
    iconClassName: "text-destructive",
    label: "Attention",
  },
  disconnected: {
    icon: WifiOff,
    iconClassName: "text-muted-foreground",
    label: "Status",
  },
  ready: {
    icon: CheckCircle2,
    iconClassName: "text-primary",
    label: "Status",
  },
  empty: {
    icon: PackagePlus,
    iconClassName: "text-muted-foreground",
    label: "Status",
  },
  syncing: {
    icon: RefreshCw,
    iconClassName: "text-primary",
    label: "Sync status",
  },
};

const ReadinessRow = ({
  icon,
  iconClassName = "text-primary",
  label,
  value,
  isLast = false,
}: {
  readonly icon: typeof Radio;
  readonly iconClassName?: string;
  readonly label: string;
  readonly value: string;
  readonly isLast?: boolean;
}) => (
  <HStack
    space="md"
    accessible
    accessibilityLabel={`${label}: ${value}`}
    className={`min-h-12 flex-wrap items-center py-3 ${isLast ? "" : "border-b border-border"}`}
  >
    <Icon as={icon} size="lg" className={iconClassName} />
    <Text
      size="sm"
      bold
      maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
      className="min-w-28 flex-1 text-foreground"
    >
      {label}
    </Text>
    <Text
      size="sm"
      maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
      className="min-w-24 max-w-52 shrink text-right text-muted-foreground"
    >
      {value}
    </Text>
  </HStack>
);

export function DeviceReadinessCard({
  readiness,
  title,
  onPress,
}: DeviceReadinessCardProps) {
  const battery =
    readiness.batteryPercent === undefined
      ? "Not available"
      : `${readiness.batteryPercent}% minimum`;
  const status = STATUS_PRESENTATION[readiness.state];

  return (
    <Card className="overflow-hidden rounded-xl p-0 shadow-none">
      <VStack className="px-4 pt-4">
        <Heading
          size="md"
          maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}
          className="text-foreground"
        >
          {title}
        </Heading>
        <ReadinessRow icon={Radio} label="Connection" value={readiness.label} />
        <ReadinessRow icon={BatteryMedium} label="Battery" value={battery} />
        <ReadinessRow
          icon={CloudUpload}
          label="Uploads pending"
          value={String(readiness.pendingUploads)}
        />
        <ReadinessRow
          icon={status.icon}
          iconClassName={status.iconClassName}
          label={status.label}
          value={readiness.detail}
          isLast
        />
      </VStack>
      <Button
        variant="ghost"
        onPress={onPress}
        accessibilityLabel="Open Device Hub"
        className="min-h-12 rounded-none border-t border-border"
      >
        <ButtonText maxFontSizeMultiplier={DASHBOARD_MAX_FONT_SIZE_MULTIPLIER}>
          Open Device Hub
        </ButtonText>
      </Button>
    </Card>
  );
}
