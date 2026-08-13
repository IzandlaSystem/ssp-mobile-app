import React from "react";

import { Progress, ProgressFilledTrack } from "@/components/ui/progress";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import { getRemainingSessionSlots } from "../device-state";
import type { RegisteredDevice } from "../types";

type SessionCapacityProps = {
  device: RegisteredDevice;
};

export function SessionCapacity({ device }: SessionCapacityProps) {
  const remaining = getRemainingSessionSlots(device);
  const total = Math.max(0, device.sessionSlotsTotal);
  const value = total === 0 ? 0 : Math.min(100, (remaining / total) * 100);
  const storageMessage =
    remaining === 0
      ? "Storage full"
      : remaining <= 3
        ? "Storage nearly full"
        : undefined;

  return (
    <VStack space="sm" className="min-h-12 justify-center">
      <Text size="xs" className="text-muted-foreground">Session capacity</Text>
      <Text size="sm" className="text-foreground">{remaining} of {total} session slots available</Text>
      <Progress
        value={value}
        accessibilityRole="progressbar"
        accessibilityLabel="Session storage"
        accessibilityValue={{ min: 0, max: total, now: remaining }}
      >
        <ProgressFilledTrack style={{ width: `${value}%` }} />
      </Progress>
      {storageMessage ? (
        <Text size="sm" className="text-destructive">
          {storageMessage}
        </Text>
      ) : null}
    </VStack>
  );
}
