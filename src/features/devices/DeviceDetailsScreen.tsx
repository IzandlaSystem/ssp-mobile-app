import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo } from "react-native";
import { ChevronDown, Circle, Download, RadioTower, X } from "lucide-react-native";

import {
  Alert,
  AlertText,
} from "@/components/ui/alert";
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
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import {
  DashboardScreen,
  EmptyState,
  ScreenHeader,
  SectionHeader,
} from "../../components/dashboard";

import { DemoModeBanner } from "./components/DemoModeBanner";
import { DeviceStatusBadge } from "./components/DeviceStatusBadge";
import { FirmwareUpdateSheet } from "./components/FirmwareUpdateSheet";
import { SessionCapacity } from "./components/SessionCapacity";
import {
  clampBatteryPercent,
  getAssignmentLabel,
  getBatteryLevel,
  getWarrantyStatus,
  validateDeviceName,
} from "./device-state";
import { useDeviceDemo } from "./DeviceDemoProvider";
import type { DeviceRole, WarrantyStatus } from "./types";

const UNASSIGNED = "unassigned";
const ASSIGNMENT_MESSAGE =
  "Demo assignment saved. No hardware was contacted.";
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

const BATTERY_LABEL = {
  healthy: "Healthy",
  warning: "Low battery",
  critical: "Critical battery",
};

const formatDate = (value: string) => DATE_FORMAT.format(new Date(value));
const formatDateTime = (value?: string) =>
  value ? DATE_TIME_FORMAT.format(new Date(value)) : "Never";

type DeviceInfoRowProps = {
  label: string;
  value: string;
  valueSuffix?: string;
};

function DeviceInfoRow({ label, value, valueSuffix }: DeviceInfoRowProps) {
  return (
    <HStack
      space="md"
      className="min-h-12 flex-wrap items-center justify-between px-4 py-3"
    >
      <Text className="min-w-24 flex-1 text-muted-foreground">{label}</Text>
      <HStack space="xs" className="flex-wrap items-baseline justify-end">
        <Text size="md" bold className="text-foreground">
          {value}
        </Text>
        {valueSuffix ? (
          <Text size="xs" className="text-muted-foreground">
            {valueSuffix}
          </Text>
        ) : null}
      </HStack>
    </HStack>
  );
}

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
    disconnectDevice,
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
  const [assignmentConfirmation, setAssignmentConfirmation] = useState(false);
  const [unlinkOpen, setUnlinkOpen] = useState(false);
  const [connectionFailurePreviewOpen, setConnectionFailurePreviewOpen] =
    useState(false);
  const [updateSheetOpen, setUpdateSheetOpen] = useState(false);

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

  const connectionStatus = device.connectionStatus;
  const hasUpdate =
    device.availableFirmwareVersion !== undefined &&
    device.availableFirmwareVersion !== device.firmwareVersion;
  const operationTargetsDevice = activeOperation?.deviceIds.includes(device.id);
  const operationRunning = activeOperation?.status === "running";
  const busy = operationRunning;
  const operationMessage = operationTargetsDevice
    ? activeOperation?.message
    : undefined;
  const assignedPlayerName = getAssignmentLabel(device, players);
  const batteryPercent = clampBatteryPercent(device.batteryPercent);
  const batteryLevel = getBatteryLevel(batteryPercent);
  const warrantyStatus = getWarrantyStatus(device.warrantyExpiresAt, new Date());
  const recentActivity = [...device.activity].sort(
    (left, right) =>
      new Date(right.occurredAt).getTime() -
      new Date(left.occurredAt).getTime(),
  );

  const runConnectionAction = () =>
    device.connectionStatus === "connected"
      ? disconnectDevice(device.id)
      : connectDevice(device.id);

  const retryDemoConnection = () => {
    setConnectionFailurePreviewOpen(false);
    void connectDevice(device.id);
  };

  const openRename = () => {
    if (busy) return;
    setRenameValue(device.name);
    setRenameError(undefined);
    setRenameOpen(true);
  };

  const saveRename = () => {
    if (busy) return;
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
    if (busy) return;
    setSelectedPlayerId(device.assignedPlayerId ?? UNASSIGNED);
    setAssignmentConfirmation(false);
    setAssignmentOpen(true);
  };

  const saveAssignment = () => {
    if (busy) return;
    assignDevice(
      device.id,
      selectedPlayerId === UNASSIGNED ? undefined : selectedPlayerId,
    );
    setAssignmentOpen(false);
    setAssignmentConfirmation(true);
    AccessibilityInfo.announceForAccessibility(ASSIGNMENT_MESSAGE);
  };

  const confirmUnlink = () => {
    if (busy) return;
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
            <DeviceInfoRow
              label="Battery"
              value={`${batteryPercent}%`}
              valueSuffix={BATTERY_LABEL[batteryLevel]}
            />
            <HStack
              space="md"
              className="min-h-12 flex-wrap items-center justify-between border-t border-border px-4 py-3"
            >
              <Text className="min-w-24 flex-1 text-muted-foreground">
                Connection
              </Text>
              <DeviceStatusBadge status={connectionStatus} hasUpdate={hasUpdate} />
            </HStack>
            <DeviceInfoRow
              label="Last sync"
              value={formatDateTime(device.lastSyncedAt)}
            />
            <DeviceInfoRow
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
            <DeviceInfoRow
              label="Sessions recorded"
              value={String(device.lifetimeSessionsRecorded)}
            />
            <DeviceInfoRow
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
            <DeviceInfoRow
              label="Registered"
              value={formatDate(device.registeredAt)}
            />
            <DeviceInfoRow
              label={role === "player" ? "Account" : "Organisation"}
              value={role === "player" ? "Personal account" : "Izandla Academy"}
            />
            {role === "coach" ? (
              <HStack className="min-h-12 items-center justify-between border-t border-border px-4 py-3">
                <VStack space="xs" className="flex-1">
                  <Text className="text-muted-foreground">Assigned player</Text>
                  <Text className="text-foreground">{assignedPlayerName}</Text>
                  {assignedPlayerName === "Player unavailable" ? (
                    <Text size="xs" className="text-muted-foreground">
                      This player is no longer available in the roster.
                    </Text>
                  ) : null}
                </VStack>
                <Button
                  variant="outline"
                  className="min-h-12"
                  isDisabled={busy}
                  onPress={openAssignment}
                >
                  <ButtonText>Assign player</ButtonText>
                </Button>
              </HStack>
            ) : null}
            {assignmentConfirmation ? (
              <Alert
                accessibilityLiveRegion="polite"
                className="border-t border-border"
              >
                <AlertText>{ASSIGNMENT_MESSAGE}</AlertText>
              </Alert>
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

        <VStack space="sm">
          <SectionHeader title="Software update" />
          <Button
            variant="outline"
            className="min-h-12 w-full"
            isDisabled={busy}
            accessibilityHint="Check if a firmware update is available for this device."
            onPress={() => setUpdateSheetOpen(true)}
          >
            <Icon as={Download} size="sm" className="text-foreground" />
            <ButtonText>Check for Software Update</ButtonText>
          </Button>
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
            {operationRunning &&
              operationTargetsDevice &&
              (activeOperation?.kind === "connect" ||
                activeOperation?.kind === "disconnect") ? (
              <ButtonSpinner />
            ) : null}
            <ButtonText>
              {connectionStatus === "connected" ? "Disconnect" : "Connect"}
            </ButtonText>
          </Button>
          {connectionStatus === "disconnected" ? (
            <VStack
              space="sm"
              className="rounded-xl border border-border bg-card p-4"
            >
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: connectionFailurePreviewOpen }}
                accessibilityLabel="Preview connection failure"
                className="min-h-12 justify-center"
                onPress={() =>
                  setConnectionFailurePreviewOpen((open) => !open)
                }
              >
                <HStack space="sm" className="items-center">
                  <Text bold className="flex-1 text-card-foreground">
                    Preview connection failure
                  </Text>
                  <Icon
                    as={ChevronDown}
                    size="sm"
                    className="text-muted-foreground"
                  />
                </HStack>
              </Pressable>
              {connectionFailurePreviewOpen ? (
                <Alert
                  variant="destructive"
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                >
                  <VStack space="sm" className="flex-1">
                    <AlertText>
                      Demo connection failed. No hardware was contacted.
                    </AlertText>
                    <Button
                      variant="outline"
                      className="min-h-12"
                      onPress={retryDemoConnection}
                    >
                      <ButtonText>Retry Demo</ButtonText>
                    </Button>
                  </VStack>
                </Alert>
              ) : null}
            </VStack>
          ) : null}
          <HStack space="md" className="items-start">
            <VStack space="xs" className="flex-1">
              <Button
                variant="outline"
                className="min-h-12 w-full"
                isDisabled={busy || connectionStatus !== "connected"}
                accessibilityHint="Simulates syncing this tracker; no hardware is contacted."
                onPress={() => void syncDevice(device.id)}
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
                onPress={() => void updateDevice(device.id)}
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
              accessibilityRole="text"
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
          <Button
            variant="outline"
            className="min-h-12 w-full"
            isDisabled={busy}
            onPress={openRename}
          >
            <ButtonText>Rename</ButtonText>
          </Button>
          <Button
            variant="destructive"
            className="min-h-12 w-full"
            isDisabled={busy}
            onPress={() => setUnlinkOpen(true)}
          >
            <ButtonText>Unlink device</ButtonText>
          </Button>
        </VStack>
      </VStack>

      <Modal isOpen={renameOpen} onClose={() => setRenameOpen(false)}>
        <ModalBackdrop />
        <ModalContent
          accessibilityLabel={`Rename ${device.name}`}
          accessibilityLabelledBy="rename-dialog-title"
        >
          <ModalHeader>
            <Heading
              nativeID="rename-dialog-title"
              size="lg"
              className="text-foreground"
            >
              Rename {device.name}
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
                  accessibilityHint={renameError}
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
            <Button
              className="min-h-12"
              isDisabled={busy}
              onPress={saveRename}
            >
              <ButtonText>Save name</ButtonText>
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {role === "coach" ? (
        <Modal isOpen={assignmentOpen} onClose={() => setAssignmentOpen(false)}>
          <ModalBackdrop />
          <ModalContent
            accessibilityLabel={`Assign player for ${device.name}`}
            accessibilityLabelledBy="assignment-dialog-title"
          >
            <ModalHeader>
              <Heading
                nativeID="assignment-dialog-title"
                size="lg"
                className="text-foreground"
              >
                Assign player for {device.name}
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
              <Button
                className="min-h-12"
                isDisabled={busy}
                onPress={saveAssignment}
              >
                <ButtonText>Save assignment</ButtonText>
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      ) : null}

      <AlertDialog
        isOpen={unlinkOpen}
        onClose={() => setUnlinkOpen(false)}
        initialFocusRef={cancelUnlinkRef}
      >
        <AlertDialogBackdrop />
        <AlertDialogContent
          accessibilityLabel={`Unlink ${device.name}`}
          accessibilityLabelledBy="unlink-dialog-title"
        >
          <AlertDialogHeader>
            <Heading
              nativeID="unlink-dialog-title"
              size="lg"
              className="text-foreground"
            >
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
              isDisabled={busy}
              onPress={confirmUnlink}
            >
              <ButtonText>Unlink device</ButtonText>
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <FirmwareUpdateSheet
        isOpen={updateSheetOpen}
        onClose={() => setUpdateSheetOpen(false)}
        firmwareVersion={device.firmwareVersion}
        availableFirmwareVersion={device.availableFirmwareVersion}
        hasUpdate={hasUpdate}
        batteryPercent={batteryPercent}
        onUpdate={() => updateDevice(device.id)}
      />
    </DashboardScreen>
  );
}
