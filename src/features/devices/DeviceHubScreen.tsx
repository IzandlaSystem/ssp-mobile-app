import React, { useEffect, useState } from "react";
import { ChevronDown, CircleAlert, CircleCheck, Plus, RadioTower } from "lucide-react-native";

import { Alert, AlertIcon, AlertText } from "@/components/ui/alert";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Pressable } from "@/components/ui/pressable";
import { Spinner } from "@/components/ui/spinner";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import {
  DashboardScreen,
  EmptyState,
  ScreenHeader,
  SectionHeader,
} from "../../components/dashboard";

import {
  getAssignmentLabel,
  selectDeviceHubPriority,
  selectSyncEligibleIds,
  selectUpdateEligibleIds,
} from "./device-state";
import { DemoModeBanner } from "./components/DemoModeBanner";
import { DeviceRow } from "./components/DeviceRow";
import { useDeviceDemo } from "./DeviceDemoProvider";
import type { DeviceRole, DeviceState } from "./types";

export type DeviceHubScreenProps = {
  role: DeviceRole;
  onBack: () => void;
  onAdd: () => void;
  onOpenFirmware: () => void;
  onOpenDevice: (deviceId: string) => void;
  highlightedDeviceId?: string;
  isLoading?: boolean;
};

type PreviewBulkOutcome = "none" | "partial" | "failed";

export function DeviceHubScreen({
  role,
  onBack,
  onAdd,
  onOpenFirmware,
  onOpenDevice,
  highlightedDeviceId: initialHighlightedDeviceId,
  isLoading = false,
}: DeviceHubScreenProps) {
  const [previewBulkOutcome, setPreviewBulkOutcome] =
    useState<PreviewBulkOutcome>("none");
  const [previewBulkRevision, setPreviewBulkRevision] = useState(0);
  const [previewBulkStatesOpen, setPreviewBulkStatesOpen] = useState(false);
  const [highlightedDeviceId, setHighlightedDeviceId] = useState(
    initialHighlightedDeviceId,
  );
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
  const priority = selectDeviceHubPriority(state, role);
  const connectedCount = devices.filter(
    ({ connectionStatus }) => connectionStatus === "connected",
  ).length;
  const pendingUploadCount = devices.reduce(
    (total, { pendingSessionUploads }) => total + pendingSessionUploads,
    0,
  );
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
  const showPreviewBulkOutcome = (outcome: PreviewBulkOutcome) => {
    setPreviewBulkOutcome(outcome);
    setPreviewBulkRevision((revision) => revision + 1);
  };
  const retryPreviewBulk = () => {
    setPreviewBulkRevision((revision) => revision + 1);
  };
  const handleSyncAll = () => void syncAll();
  const handlePushUpdates = () => void pushUpdates();
  const runPriorityAction = () => {
    if (priority.kind === "update") return void pushUpdates();
    if (priority.kind === "sync") return void syncAll();
    if (priority.kind === "add") onAdd();
  };

  useEffect(() => {
    if (!highlightedDeviceId) return;
    const timer = setTimeout(() => setHighlightedDeviceId(undefined), 1800);
    return () => clearTimeout(timer);
  }, [highlightedDeviceId]);

  if (isLoading) {
    return (
      <DashboardScreen
        header={
          <ScreenHeader
            title="Devices"
            subtitle="Loading Demo device inventory."
            onBack={onBack}
          />
        }
      >
        <HStack
          space="sm"
          accessibilityLiveRegion="polite"
          className="min-h-12 items-center rounded-xl border border-border bg-card p-4"
        >
          <Spinner size="small" accessibilityLabel="Loading Demo device inventory" />
          <Text className="text-card-foreground">Loading Demo device inventory…</Text>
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
        <VStack space="md" className="rounded-xl border border-primary bg-primary/10 p-4">
          <HStack space="sm" className="items-center">
            <Icon as={RadioTower} className="text-primary" />
            <VStack className="flex-1">
              <Text bold className="text-foreground">Current SSP-S1 firmware</Text>
              <Text size="sm" className="text-muted-foreground">
                Connect to SportTracker hardware, record, download, and sync.
              </Text>
            </VStack>
          </HStack>
          <Button onPress={onOpenFirmware} variant="outline" className="min-h-12 w-full">
            <ButtonText>Open hardware connection</ButtonText>
          </Button>
        </VStack>

        <DemoModeBanner />

        <VStack space="md" className="rounded-xl border border-border bg-card p-4">
          <SectionHeader title={role === "coach" ? "Organisation readiness" : "My readiness"} />
          <HStack space="md" className="flex-wrap">
            <Text size="sm" className="text-foreground">{connectedCount} of {devices.length} connected</Text>
            <Text size="sm" className="text-muted-foreground">{pendingUploadCount} uploads pending</Text>
          </HStack>
          <Button
            testID="device-hub-priority-action"
            className="min-h-12 w-full"
            isDisabled={priority.kind === "busy" || priority.kind === "review"}
            onPress={runPriorityAction}
          >
            {priority.kind === "busy" ? <Spinner size="small" className="text-primary-foreground" /> : null}
            {priority.kind === "add" ? <ButtonIcon as={Plus} /> : null}
            <ButtonText>{priority.label}</ButtonText>
          </Button>
        </VStack>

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

        <VStack space="sm" className="rounded-xl border border-border bg-card p-4">
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: previewBulkStatesOpen }}
            accessibilityLabel="Preview bulk states"
            className="min-h-12 justify-center"
            onPress={() => setPreviewBulkStatesOpen((open) => !open)}
          >
            <HStack space="sm" className="items-center">
              <Text bold className="flex-1 text-foreground">
                Preview bulk states
              </Text>
              <Icon as={ChevronDown} size="sm" className="text-muted-foreground" />
            </HStack>
          </Pressable>
          {previewBulkStatesOpen ? (
            <VStack space="sm">
              <Button variant="outline" className="min-h-12 w-full" onPress={onAdd}>
                <ButtonText>Add device</ButtonText>
              </Button>
              <Button variant="outline" className="min-h-12 w-full" isDisabled={syncDisabledReason !== undefined} onPress={handleSyncAll}>
                <ButtonText>Sync all</ButtonText>
              </Button>
              <Button variant="outline" className="min-h-12 w-full" isDisabled={updateDisabledReason !== undefined} onPress={handlePushUpdates}>
                <ButtonText>Push updates</ButtonText>
              </Button>
              <Button
                variant="outline"
                className="min-h-12 w-full"
                onPress={() => showPreviewBulkOutcome("partial")}
              >
                <ButtonText>Show partial result</ButtonText>
              </Button>
              <Button
                variant="outline"
                className="min-h-12 w-full"
                onPress={() => showPreviewBulkOutcome("failed")}
              >
                <ButtonText>Show failure result</ButtonText>
              </Button>
            </VStack>
          ) : null}
          {previewBulkOutcome === "partial" ? (
            <Alert
              key={previewBulkRevision}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
            >
              <AlertIcon as={CircleCheck} />
              <VStack space="sm" className="flex-1">
                <AlertText>2 devices synced. 1 failed — try again.</AlertText>
                <Button
                  variant="outline"
                  className="min-h-12"
                  onPress={retryPreviewBulk}
                >
                  <ButtonText>Retry Demo</ButtonText>
                </Button>
              </VStack>
            </Alert>
          ) : previewBulkOutcome === "failed" ? (
            <Alert
              key={previewBulkRevision}
              variant="destructive"
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
            >
              <AlertIcon as={CircleAlert} />
              <VStack space="sm" className="flex-1">
                <AlertText>Demo operation failed. No hardware was contacted.</AlertText>
                <HStack space="sm">
                  <Button
                    variant="outline"
                    className="min-h-12 flex-1"
                    onPress={() => showPreviewBulkOutcome("partial")}
                  >
                    <ButtonText>Retry Demo</ButtonText>
                  </Button>
                  <Button
                    variant="outline"
                    className="min-h-12 flex-1"
                    onPress={() => setPreviewBulkOutcome("none")}
                  >
                    <ButtonText>Dismiss</ButtonText>
                  </Button>
                </HStack>
              </VStack>
            </Alert>
          ) : null}
        </VStack>

        <VStack space="sm">
          <SectionHeader
            title={role === "coach" ? "Organisation devices" : "My trackers"}
          />
          {devices.length === 0 ? (
            <VStack space="md">
              <EmptyState
                icon={RadioTower}
                title="No devices yet"
                subtitle="Add an SSP tracker to see it here."
              />
            </VStack>
          ) : (
            <VStack className="overflow-hidden rounded-xl border border-border bg-card">
              {devices.map((device) => (
                <DeviceRow
                  key={device.id}
                  device={device}
                  activeOperation={activeOperation}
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
