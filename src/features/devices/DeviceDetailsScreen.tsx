import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo } from "react-native";
import { Circle, RadioTower, X } from "lucide-react-native";

import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
} from "@/components/ui/alert-dialog";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Button, ButtonSpinner, ButtonText } from "@/components/ui/button";
import {
  FormControl,
  FormControlError,
  FormControlErrorText,
  FormControlLabel,
  FormControlLabelText,
} from "@/components/ui/form-control";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Input, InputField } from "@/components/ui/input";
import {
  Modal,
  ModalBackdrop,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
import {
  Radio,
  RadioGroup,
  RadioIcon,
  RadioIndicator,
  RadioLabel,
} from "@/components/ui/radio";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import {
  DashboardScreen,
  EmptyState,
  InfoRow,
  ScreenHeader,
  SectionHeader,
} from "@/components/dashboard";

import { DemoModeBanner } from "./components/DemoModeBanner";
import { DeviceStatusBadge } from "./components/DeviceStatusBadge";
import { SessionCapacity } from "./components/SessionCapacity";
import { getWarrantyStatus, validateDeviceName } from "./device-state";
import { useDeviceDemo } from "./DeviceDemoProvider";
import type { ConnectionStatus, DeviceRole, WarrantyStatus } from "./types";

const DEMO_COMPLETE = "Demo complete — no hardware was contacted.";
const UNASSIGNED = "unassigned";
const DATE_FORMAT = new Intl.DateTimeFormat("en-ZA", { dateStyle: "medium" });
const DATE_TIME_FORMAT = new Intl.DateTimeFormat("en-ZA", {
  dateStyle: "medium",
  timeStyle: "short",
});

const WARRANTY_LABEL: Record<WarrantyStatus, string> = {
  active: "Active",
  "expiring-soon": "Expiring soon",
  expired: "Expired",
};

const formatDate = (value: string) => DATE_FORMAT.format(new Date(value));
const formatDateTime = (value?: string) =>
  value ? DATE_TIME_FORMAT.format(new Date(value)) : "Never";

export type DeviceDetailsScreenProps = {
  role: DeviceRole;
  deviceId: string;
  onBack: () => void;
  onMissingDevice: () => void;
};

export function DeviceDetailsScreen({
  role,
  deviceId,
  onBack,
  onMissingDevice,
}: DeviceDetailsScreenProps) {
  const {
    activeOperation,
    players,
    getDevice,
    renameDevice,
    assignDevice,
    unlinkDevice,
    connectDevice,
    syncDevice,
    updateDevice,
  } = useDeviceDemo();
  const device = getDevice(deviceId);
  const cancelUnlinkRef = useRef<React.ElementRef<typeof Button>>(null);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [renameError, setRenameError] = useState<string>();
  const [assignmentOpen, setAssignmentOpen] = useState(false);
  const [selectedPlayerId, setSelectedPlayerId] = useState(UNASSIGNED);
  const [unlinkOpen, setUnlinkOpen] = useState(false);
  const [connectionOverride, setConnectionOverride] =
    useState<ConnectionStatus>();
  const [localConnectionRunning, setLocalConnectionRunning] = useState(false);
  const [localCompletionMessage, setLocalCompletionMessage] = useState<string>();

  useEffect(() => {
    if (!device) onMissingDevice();
  }, [device, onMissingDevice]);

  if (!device) {
    return (
      <DashboardScreen
        header={<ScreenHeader title="Device not found" onBack={onBack} />}
      >
        <EmptyState
          icon={RadioTower}
          title="Device not found"
          subtitle="Returning to Device Hub."
        />
      </DashboardScreen>
    );
  }

  const connectionStatus = connectionOverride ?? device.connectionStatus;
  const hasUpdate =
    device.availableFirmwareVersion !== undefined &&
    device.availableFirmwareVersion !== device.firmwareVersion;
  const operationTargetsDevice = activeOperation?.deviceIds.includes(device.id);
  const operationRunning = activeOperation?.status === "running";
  const busy = operationRunning || localConnectionRunning;
  const operationMessage =
    localCompletionMessage ??
    (operationTargetsDevice ? activeOperation?.message : undefined);
  const assignedPlayerName =
    players.find((player) => player.id === device.assignedPlayerId)?.name ??
    "Unassigned";
  const warrantyStatus = getWarrantyStatus(device.warrantyExpiresAt, new Date());
  const recentActivity = [...device.activity].sort(
    (left, right) =>
      new Date(right.occurredAt).getTime() -
      new Date(left.occurredAt).getTime(),
  );

  const runConnectionAction = async () => {
    setLocalCompletionMessage(undefined);
    if (connectionStatus === "disconnected" && device.connectionStatus === "disconnected") {
      await connectDevice(device.id);
      return;
    }

    setLocalConnectionRunning(true);
    await new Promise<void>((resolve) => setTimeout(resolve, 650));
    setConnectionOverride(
      connectionStatus === "connected" ? "disconnected" : undefined,
    );
    setLocalCompletionMessage(DEMO_COMPLETE);
    setLocalConnectionRunning(false);
  };

  const runHardwareAction = async (action: () => Promise<void>) => {
    setLocalCompletionMessage(undefined);
    await action();
  };

  const openRename = () => {
    setRenameValue(device.name);
    setRenameError(undefined);
    setRenameOpen(true);
  };

  const saveRename = () => {
    const error = validateDeviceName(renameValue);
    if (error) {
      setRenameError(error);
      AccessibilityInfo.announceForAccessibility(error);
      return;
    }
    renameDevice(device.id, renameValue.trim());
    setRenameOpen(false);
  };

  const openAssignment = () => {
    setSelectedPlayerId(device.assignedPlayerId ?? UNASSIGNED);
    setAssignmentOpen(true);
  };

  const saveAssignment = () => {
    assignDevice(
      device.id,
      selectedPlayerId === UNASSIGNED ? undefined : selectedPlayerId,
    );
    setAssignmentOpen(false);
  };

  const confirmUnlink = () => {
    unlinkDevice(device.id);
    setUnlinkOpen(false);
    onMissingDevice();
  };

  return (
    <DashboardScreen
      header={
        <ScreenHeader
          title={device.name}
          subtitle={`${device.model} · ${device.serialNumber}`}
          onBack={onBack}
        />
      }
    >
      <VStack space="xl" className="pt-2">
        <DemoModeBanner compact />

        <VStack space="sm">
          <SectionHeader title="Device health" />
          <VStack className="overflow-hidden rounded-xl border border-border bg-card">
            <InfoRow label="Battery" value={`${device.batteryPercent}%`} />
            <HStack className="min-h-12 items-center justify-between border-t border-border px-4 py-3">
              <Text className="text-muted-foreground">Connection</Text>
              <DeviceStatusBadge status={connectionStatus} hasUpdate={hasUpdate} />
            </HStack>
            <InfoRow label="Last sync" value={formatDateTime(device.lastSyncedAt)} />
            <InfoRow
              label="Firmware"
              value={
                hasUpdate
                  ? `${device.firmwareVersion} → ${device.availableFirmwareVersion}`
                  : device.firmwareVersion
              }
            />
          </VStack>
        </VStack>

        <VStack space="sm">
          <SectionHeader title="Device statistics" />
          <VStack className="overflow-hidden rounded-xl border border-border bg-card">
            <InfoRow
              label="Sessions recorded"
              value={String(device.lifetimeSessionsRecorded)}
            />
            <InfoRow
              label="Pending sync"
              value={String(device.pendingSessionUploads)}
              valueSuffix="Demo sessions"
            />
          </VStack>
        </VStack>

        <VStack space="sm">
          <SectionHeader title="Session storage" />
          <VStack className="rounded-xl border border-border bg-card p-4">
            <SessionCapacity device={device} />
          </VStack>
        </VStack>

        <VStack space="sm">
          <SectionHeader title="Registration" />
          <VStack className="overflow-hidden rounded-xl border border-border bg-card">
            <InfoRow label="Registered" value={formatDate(device.registeredAt)} />
            <InfoRow
              label="Organisation"
              value={
                device.organisationId === "org-izandla"
                  ? "Izandla Academy"
                  : "Personal account"
              }
            />
            {role === "coach" ? (
              <HStack className="min-h-12 items-center justify-between border-t border-border px-4 py-3">
                <VStack space="xs" className="flex-1">
                  <Text className="text-muted-foreground">Assigned player</Text>
                  <Text className="text-foreground">{assignedPlayerName}</Text>
                </VStack>
                <Button
                  variant="outline"
                  className="min-h-12"
                  onPress={openAssignment}
                >
                  <ButtonText>Assign player</ButtonText>
                </Button>
              </HStack>
            ) : null}
          </VStack>
        </VStack>

        <VStack space="sm">
          <SectionHeader title="Warranty" />
          <HStack className="items-center justify-between rounded-xl border border-border bg-card p-4">
            <Text className="text-card-foreground">
              {formatDate(device.warrantyExpiresAt)}
            </Text>
            <Badge
              variant={warrantyStatus === "expired" ? "destructive" : "outline"}
            >
              <BadgeText>{WARRANTY_LABEL[warrantyStatus]}</BadgeText>
            </Badge>
          </HStack>
        </VStack>

        <VStack space="md">
          <SectionHeader title="Demo device actions" />
          <Button
            variant="outline"
            className="min-h-12 w-full"
            isDisabled={busy}
            accessibilityHint="Simulates changing the tracker connection; no hardware is contacted."
            onPress={() => void runConnectionAction()}
          >
            {localConnectionRunning ||
            (operationRunning &&
              operationTargetsDevice &&
              activeOperation?.kind === "connect") ? (
              <ButtonSpinner />
            ) : null}
            <ButtonText>
              {connectionStatus === "connected" ? "Disconnect" : "Connect"}
            </ButtonText>
          </Button>
          <HStack space="md" className="items-start">
            <VStack space="xs" className="flex-1">
              <Button
                variant="outline"
                className="min-h-12 w-full"
                isDisabled={busy || connectionStatus !== "connected"}
                accessibilityHint="Simulates syncing this tracker; no hardware is contacted."
                onPress={() =>
                  void runHardwareAction(() => syncDevice(device.id))
                }
              >
                {operationRunning &&
                operationTargetsDevice &&
                activeOperation?.kind === "sync" ? (
                  <ButtonSpinner />
                ) : null}
                <ButtonText>Sync device</ButtonText>
              </Button>
              {connectionStatus !== "connected" ? (
                <Text size="xs" className="text-muted-foreground">
                  Connect this tracker to sync.
                </Text>
              ) : null}
            </VStack>
            <VStack space="xs" className="flex-1">
              <Button
                variant="outline"
                className="min-h-12 w-full"
                isDisabled={busy || !hasUpdate || connectionStatus !== "connected"}
                accessibilityHint="Simulates updating this tracker; no hardware is contacted."
                onPress={() =>
                  void runHardwareAction(() => updateDevice(device.id))
                }
              >
                {operationRunning &&
                operationTargetsDevice &&
                activeOperation?.kind === "update" ? (
                  <ButtonSpinner />
                ) : null}
                <ButtonText>Push update</ButtonText>
              </Button>
              {!hasUpdate ? (
                <Text size="xs" className="text-muted-foreground">
                  This tracker is up to date
                </Text>
              ) : connectionStatus !== "connected" ? (
                <Text size="xs" className="text-muted-foreground">
                  Connect this tracker to push the Demo update.
                </Text>
              ) : null}
            </VStack>
          </HStack>
          {operationMessage ? (
            <Text
              accessibilityLiveRegion="polite"
              accessibilityRole="status"
              className="rounded-xl border border-border bg-muted p-4 text-foreground"
            >
              {operationMessage}
            </Text>
          ) : null}
        </VStack>

        <VStack space="sm">
          <SectionHeader title="Recent activity" />
          <VStack className="overflow-hidden rounded-xl border border-border bg-card">
            {recentActivity.length ? (
              recentActivity.map((entry) => (
                <VStack
                  key={entry.id}
                  space="xs"
                  className="border-b border-border px-4 py-3 last:border-b-0"
                >
                  <Text className="text-card-foreground">{entry.label}</Text>
                  <Text size="xs" className="text-muted-foreground">
                    {formatDateTime(entry.occurredAt)}
                  </Text>
                </VStack>
              ))
            ) : (
              <Text className="p-4 text-muted-foreground">
                No recent activity in this Demo preview.
              </Text>
            )}
          </VStack>
        </VStack>

        <VStack space="md" className="border-t border-border pt-4">
          <Button variant="outline" className="min-h-12 w-full" onPress={openRename}>
            <ButtonText>Rename</ButtonText>
          </Button>
          <Button
            variant="destructive"
            className="min-h-12 w-full"
            onPress={() => setUnlinkOpen(true)}
          >
            <ButtonText>Unlink device</ButtonText>
          </Button>
        </VStack>
      </VStack>

      <Modal isOpen={renameOpen} onClose={() => setRenameOpen(false)}>
        <ModalBackdrop />
        <ModalContent>
          <ModalHeader>
            <Heading size="lg" className="text-foreground">
              Rename device
            </Heading>
            <ModalCloseButton
              accessibilityLabel="Close rename dialog"
              onPress={() => setRenameOpen(false)}
              className="min-h-12 min-w-12 items-center justify-center"
            >
              <Icon as={X} size="md" className="text-foreground" />
            </ModalCloseButton>
          </ModalHeader>
          <ModalBody>
            <FormControl isInvalid={renameError !== undefined}>
              <FormControlLabel>
                <FormControlLabelText nativeID="rename-device-label">
                  Device name
                </FormControlLabelText>
              </FormControlLabel>
              <Input className="min-h-12">
                <InputField
                  value={renameValue}
                  onChangeText={(value) => {
                    setRenameValue(value);
                    setRenameError(undefined);
                  }}
                  autoFocus
                  maxLength={41}
                  accessibilityLabelledBy="rename-device-label"
                  accessibilityDescribedBy="rename-device-error"
                  returnKeyType="done"
                  onSubmitEditing={saveRename}
                />
              </Input>
              {renameError ? (
                <FormControlError accessibilityRole="alert">
                  <FormControlErrorText nativeID="rename-device-error">
                    {renameError}
                  </FormControlErrorText>
                </FormControlError>
              ) : null}
            </FormControl>
          </ModalBody>
          <ModalFooter>
            <Button
              variant="outline"
              className="min-h-12"
              onPress={() => setRenameOpen(false)}
            >
              <ButtonText>Cancel</ButtonText>
            </Button>
            <Button className="min-h-12" onPress={saveRename}>
              <ButtonText>Save name</ButtonText>
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {role === "coach" ? (
        <Modal isOpen={assignmentOpen} onClose={() => setAssignmentOpen(false)}>
          <ModalBackdrop />
          <ModalContent>
            <ModalHeader>
              <Heading size="lg" className="text-foreground">
                Assign player
              </Heading>
              <ModalCloseButton
                accessibilityLabel="Close assignment dialog"
                onPress={() => setAssignmentOpen(false)}
                className="min-h-12 min-w-12 items-center justify-center"
              >
                <Icon as={X} size="md" className="text-foreground" />
              </ModalCloseButton>
            </ModalHeader>
            <ModalBody>
              <RadioGroup value={selectedPlayerId} onChange={setSelectedPlayerId}>
                <Radio value={UNASSIGNED} className="min-h-12">
                  <RadioIndicator>
                    <RadioIcon as={Circle} />
                  </RadioIndicator>
                  <RadioLabel>Unassigned</RadioLabel>
                </Radio>
                {players.map((player) => (
                  <Radio key={player.id} value={player.id} className="min-h-12">
                    <RadioIndicator>
                      <RadioIcon as={Circle} />
                    </RadioIndicator>
                    <RadioLabel>{player.name}</RadioLabel>
                  </Radio>
                ))}
              </RadioGroup>
            </ModalBody>
            <ModalFooter>
              <Button
                variant="outline"
                className="min-h-12"
                onPress={() => setAssignmentOpen(false)}
              >
                <ButtonText>Cancel</ButtonText>
              </Button>
              <Button className="min-h-12" onPress={saveAssignment}>
                <ButtonText>Save assignment</ButtonText>
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      ) : null}

      <AlertDialog
        isOpen={unlinkOpen}
        onClose={() => setUnlinkOpen(false)}
        leastDestructiveRef={cancelUnlinkRef}
      >
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogHeader>
            <Heading size="lg" className="text-foreground">
              Unlink {device.name}?
            </Heading>
          </AlertDialogHeader>
          <AlertDialogBody className="py-4">
            <Text className="text-muted-foreground">
              {role === "coach"
                ? "This removes the tracker from the organisation and clears its player assignment."
                : "This removes the tracker from your account."}
            </Text>
          </AlertDialogBody>
          <AlertDialogFooter>
            <Button
              ref={cancelUnlinkRef}
              variant="outline"
              className="min-h-12"
              onPress={() => setUnlinkOpen(false)}
            >
              <ButtonText>Cancel</ButtonText>
            </Button>
            <Button
              variant="destructive"
              className="min-h-12"
              onPress={confirmUnlink}
            >
              <ButtonText>Unlink device</ButtonText>
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardScreen>
  );
}
