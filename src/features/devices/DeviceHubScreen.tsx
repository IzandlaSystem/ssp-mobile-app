import React, { useEffect, useState } from "react";
import { CircleAlert, Plus, RadioTower } from "lucide-react-native";

import { Alert, AlertIcon, AlertText } from "@/components/ui/alert";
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
} from "../../components/dashboard";

import { getAssignmentLabel } from "./device-state";
import { DeviceRow } from "./components/DeviceRow";
import { useDevices } from "./DeviceProvider";
import type { DeviceRole } from "./types";

export type DeviceHubScreenProps = {
  role: DeviceRole;
  onBack: () => void;
  onAdd: () => void;
  onOpenDevice: (deviceId: string) => void;
  highlightedDeviceId?: string;
  isLoading?: boolean;
};

export function DeviceHubScreen({
  role,
  onBack,
  onAdd,
  onOpenDevice,
  highlightedDeviceId: initialHighlightedDeviceId,
  isLoading = false,
}: DeviceHubScreenProps) {
  const { devices, error, loading, players, refresh } = useDevices();
  const [highlightedDeviceId, setHighlightedDeviceId] = useState(
    initialHighlightedDeviceId,
  );
  const connectedCount = devices.filter(
    (device) => device.connectionStatus === "connected",
  ).length;

  useEffect(() => {
    if (!highlightedDeviceId) return;
    const timer = setTimeout(() => setHighlightedDeviceId(undefined), 1800);
    return () => clearTimeout(timer);
  }, [highlightedDeviceId]);

  const retry = async () => {
    await refresh();
  };

  if (isLoading || loading) {
    return (
      <DashboardScreen
        header={
          <ScreenHeader
            title="Devices"
            subtitle="Loading device inventory."
            onBack={onBack}
          />
        }
      >
        <HStack
          space="sm"
          accessibilityLiveRegion="polite"
          className="min-h-12 items-center rounded-xl border border-border bg-card p-4"
        >
          <Spinner size="small" accessibilityLabel="Loading device inventory" />
          <Text className="text-card-foreground">Loading device inventory…</Text>
        </HStack>
      </DashboardScreen>
    );
  }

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
        {error ? (
          <Alert
            variant="destructive"
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            <AlertIcon as={CircleAlert} />
            <VStack space="sm" className="flex-1">
              <AlertText>{error}</AlertText>
              <Button variant="outline" className="min-h-12" onPress={() => void retry()}>
                <ButtonText>Retry</ButtonText>
              </Button>
            </VStack>
          </Alert>
        ) : null}

        <VStack space="md" className="rounded-xl border border-border bg-card p-4">
          <SectionHeader
            title={role === "coach" ? "Organisation readiness" : "My readiness"}
          />
          <Text size="sm" className="text-foreground">
            {connectedCount} of {devices.length} connected
          </Text>
          <Button
            testID="device-hub-priority-action"
            className="min-h-12 w-full"
            onPress={onAdd}
          >
            <ButtonIcon as={Plus} />
            <ButtonText>Add device</ButtonText>
          </Button>
        </VStack>

        <VStack space="sm">
          <SectionHeader
            title={role === "coach" ? "Organisation devices" : "My trackers"}
          />
          {devices.length === 0 ? (
            <EmptyState
              icon={RadioTower}
              title="No devices yet"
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
                      ? getAssignmentLabel(device, players)
                      : undefined
                  }
                  isHighlighted={highlightedDeviceId === device.id}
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