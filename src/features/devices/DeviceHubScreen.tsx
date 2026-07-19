import React from "react";
import { Plus, RadioTower } from "lucide-react-native";

import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { HStack } from "@/components/ui/hstack";
import { Spinner } from "@/components/ui/spinner";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import {
  DashboardScreen,
  EmptyState,
  ScreenHeader,
  SectionHeader,
} from "@/components/dashboard";

import { selectSyncEligibleIds, selectUpdateEligibleIds } from "./device-state";
import { DemoModeBanner } from "./components/DemoModeBanner";
import { DeviceRow } from "./components/DeviceRow";
import { useDeviceDemo } from "./DeviceDemoProvider";
import type { DeviceRole, DeviceState } from "./types";

export type DeviceHubScreenProps = {
  role: DeviceRole;
  onBack: () => void;
  onAdd: () => void;
  onOpenDevice: (deviceId: string) => void;
};

export function DeviceHubScreen({
  role,
  onBack,
  onAdd,
  onOpenDevice,
}: DeviceHubScreenProps) {
  const {
    devices,
    discoveredDevices,
    players,
    activeOperation,
    syncAll,
    pushUpdates,
  } = useDeviceDemo();
  const state: DeviceState = {
    devices,
    discoveredDevices,
    players,
    activeOperation,
  };
  const syncEligibleIds = selectSyncEligibleIds(state, role);
  const updateEligibleIds = selectUpdateEligibleIds(state, role);
  const operationRunning = activeOperation?.status === "running";
  const syncDisabledReason = operationRunning
    ? "Wait for the current Demo operation to finish."
    : syncEligibleIds.length === 0
      ? "Connect at least one device to sync."
      : undefined;
  const updateDisabledReason = operationRunning
    ? "Wait for the current Demo operation to finish."
    : updateEligibleIds.length === 0
      ? "No connected devices have updates available."
      : undefined;

  return (
    <DashboardScreen
      header={
        <ScreenHeader
          title="Devices"
          subtitle={
            role === "coach"
              ? "Manage your organisation's SSP trackers."
              : "Manage your SSP trackers."
          }
          onBack={onBack}
        />
      }
    >
      <VStack space="xl" className="pt-2">
        <DemoModeBanner />

        <Button className="min-h-12 w-full" onPress={onAdd}>
          <ButtonIcon as={Plus} />
          <ButtonText>Add device</ButtonText>
        </Button>

        <HStack space="md" className="items-start">
          <VStack space="xs" className="flex-1">
            <Button
              variant="outline"
              className="min-h-12 w-full"
              isDisabled={syncDisabledReason !== undefined}
              accessibilityHint={
                syncDisabledReason ?? "Simulates syncing all connected devices."
              }
              onPress={() => void syncAll()}
            >
              <ButtonText>Sync all</ButtonText>
            </Button>
            {syncDisabledReason ? (
              <Text size="xs" className="text-muted-foreground">
                {syncDisabledReason}
              </Text>
            ) : null}
          </VStack>
          <VStack space="xs" className="flex-1">
            <Button
              variant="outline"
              className="min-h-12 w-full"
              isDisabled={updateDisabledReason !== undefined}
              accessibilityHint={
                updateDisabledReason ??
                "Simulates firmware updates for connected eligible devices."
              }
              onPress={() => void pushUpdates()}
            >
              <ButtonText>Push updates</ButtonText>
            </Button>
            {updateDisabledReason ? (
              <Text size="xs" className="text-muted-foreground">
                {updateDisabledReason}
              </Text>
            ) : null}
          </VStack>
        </HStack>

        {activeOperation ? (
          <HStack
            space="sm"
            accessibilityLiveRegion="polite"
            className="items-center rounded-xl border border-border bg-card p-4"
          >
            {operationRunning ? (
              <Spinner
                size="small"
                accessibilityLabel="Demo device operation in progress"
                className="text-primary"
              />
            ) : null}
            <Text className="flex-1 text-card-foreground">
              {activeOperation.message}
            </Text>
          </HStack>
        ) : null}

        <VStack space="sm">
          <SectionHeader
            title={role === "coach" ? "Organisation devices" : "My trackers"}
          />
          {devices.length === 0 ? (
            <EmptyState
              icon={RadioTower}
              title="Add your first device"
              subtitle="Add an SSP tracker to see it here."
            />
          ) : (
            <VStack className="overflow-hidden rounded-xl border border-border bg-card">
              {devices.map((device) => (
                <DeviceRow
                  key={device.id}
                  device={device}
                  assignedPlayerName={
                    role === "coach"
                      ? players.find((player) => player.id === device.assignedPlayerId)
                          ?.name ?? "Unassigned"
                      : undefined
                  }
                  onPress={() => onOpenDevice(device.id)}
                />
              ))}
            </VStack>
          )}
        </VStack>
      </VStack>
    </DashboardScreen>
  );
}
