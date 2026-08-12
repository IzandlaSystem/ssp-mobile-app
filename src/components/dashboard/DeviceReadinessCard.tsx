import React from "react";
import {
  BatteryMedium,
  CircleAlert,
  CloudUpload,
  Radio,
} from "lucide-react-native";

import { Button, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import type { DeviceReadiness } from "../../features/devices/device-state";

export type DeviceReadinessCardProps = {
  readonly readiness: DeviceReadiness;
  readonly title: string;
  readonly onPress: () => void;
};

const ReadinessRow = ({
  icon,
  label,
  value,
  isLast = false,
}: {
  readonly icon: typeof Radio;
  readonly label: string;
  readonly value: string;
  readonly isLast?: boolean;
}) => (
  <HStack
    space="md"
    accessible
    accessibilityLabel={`${label}: ${value}`}
    className={`min-h-12 items-center py-3 ${isLast ? "" : "border-b border-border"}`}
  >
    <Icon as={icon} size="lg" className="text-primary" />
    <VStack space="xs" className="min-w-0 flex-1">
      <Text size="sm" bold className="text-foreground">
        {label}
      </Text>
      <Text size="sm" className="text-muted-foreground">
        {value}
      </Text>
    </VStack>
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

  return (
    <Card className="overflow-hidden rounded-xl p-0 shadow-none">
      <VStack className="px-4 pt-4">
        <Heading size="md" className="text-foreground">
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
          icon={CircleAlert}
          label="Attention"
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
        <ButtonText>Open Device Hub</ButtonText>
      </Button>
    </Card>
  );
}
