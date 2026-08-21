import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo } from "react-native";
import {
  Circle,
  Download,
  Play,
  RadioTower,
  RefreshCw,
  Square,
  X,
} from "lucide-react-native";

import { Alert, AlertText } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
} from "@/components/ui/alert-dialog";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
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
  ScreenHeader,
  SectionHeader,
} from "../../components/dashboard";

import { getAssignmentLabel, validateDeviceName } from "./device-state";
import { DeviceStatusBadge } from "./components/DeviceStatusBadge";
import { FirmwareUpdatePanel } from "./components/FirmwareUpdatePanel";
import { useDevices } from "./DeviceProvider";
import { useTracker } from "../tracker";
import { gnssStateLabel } from "../tracker/protocol";
import type { DeviceRole } from "./types";

const SESSION_DATE_FORMAT = new Intl.DateTimeFormat("en-ZA", {
  dateStyle: "medium",
  timeStyle: "short",
});

const UNASSIGNED = "unassigned";
const DATE_FORMAT = new Intl.DateTimeFormat("en-ZA", { dateStyle: "medium" });
const DATE_TIME_FORMAT = new Intl.DateTimeFormat("en-ZA", {
  dateStyle: "medium",
  timeStyle: "short",
});

const formatDate = (value?: string) =>
  value ? DATE_FORMAT.format(new Date(value)) : "Not reported";
const formatDateTime = (value?: string) =>
  value ? DATE_TIME_FORMAT.format(new Date(value)) : "Not reported";

function formatImuSample(sample: { accelerationMg: { x: number; y: number; z: number } } | null) {
  if (!sample) return "Waiting for IMU…";
  const { x, y, z } = sample.accelerationMg;
  return `${Math.hypot(x, y, z).toFixed(0)} mg`;
}

function formatGnssSample(
  sample: {
    valid: boolean;
    satellites: number;
    speedMps: number;
    latitude: number;
    longitude: number;
  } | null,
) {
  if (!sample) return "No fix yet";
  if (!sample.valid) return `No fix · ${sample.satellites} satellites`;
  return `Fix · ${sample.satellites} sats · ${sample.speedMps.toFixed(1)} m/s`;
}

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
  onPairOnThisPhone: () => void;
};

export function DeviceDetailsScreen({
  role,
  deviceId,
  onBack,
  onMissingDevice,
  onPairOnThisPhone,
}: DeviceDetailsScreenProps) {
  const {
    activeOperation,
    assignDevice,
    connectDevice,
    disconnectDevice,
    getDevice,
    players,
    renameDevice,
    unlinkDevice,
    error,
  } = useDevices();
  const device = getDevice(deviceId);
  const tracker = useTracker();
  const cancelUnlinkRef = useRef<React.ElementRef<typeof Button>>(null);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [renameError, setRenameError] = useState<string>();
  const [assignmentOpen, setAssignmentOpen] = useState(false);
  const [selectedPlayerId, setSelectedPlayerId] = useState(UNASSIGNED);
  const [unlinkOpen, setUnlinkOpen] = useState(false);
  const [actionError, setActionError] = useState<string>();
  const [connectError, setConnectError] = useState(false);
  const [sessionsLoaded, setSessionsLoaded] = useState(false);

  useEffect(() => {
    if (!device) onMissingDevice();
  }, [device, onMissingDevice]);

  useEffect(() => {
    if (device?.connectionStatus !== "connected") {
      setSessionsLoaded(false);
      return;
    }
    if (sessionsLoaded) return;
    setSessionsLoaded(true);
    tracker.listSessions().catch(() => undefined);
  }, [device?.connectionStatus, sessionsLoaded, tracker.listSessions]);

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

  const busy = activeOperation?.deviceIds.includes(device.id);
  const operationRunning = activeOperation !== undefined && busy;
  const assignedPlayerName = getAssignmentLabel(device, players);
  const battery =
    device.batteryPercent !== undefined
      ? `${Math.round(device.batteryPercent)}%`
      : "Not reported";
  const firmware = device.firmwareVersion ?? "Not reported";
  const lastSeen = formatDateTime(device.lastSeenAt);
  const registered = formatDate(device.registeredAt);

  const announceError = (reason: unknown) => {
    const message =
      reason instanceof Error && reason.message
        ? reason.message
        : "Device action failed.";
    setActionError(message);
    AccessibilityInfo.announceForAccessibility(message);
  };

  const runConnectionAction = async () => {
    setActionError(undefined);
    setConnectError(false);
    try {
      if (device.connectionStatus === "connected") {
        await disconnectDevice(device.id);
      } else {
        await connectDevice(device.id);
      }
    } catch (reason) {
      announceError(reason);
      setConnectError(true);
    }
  };

  const runSessionAction = async () => {
    setActionError(undefined);
    try {
      if (tracker.status?.isRecording) {
        await tracker.stopSession();
      } else {
        await tracker.startSession();
      }
    } catch (reason) {
      announceError(reason);
    }
  };

  const openRename = () => {
    setRenameValue(device.name);
    setRenameError(undefined);
    setRenameOpen(true);
  };

  const saveRename = async () => {
    const validation = validateDeviceName(renameValue);
    if (validation) {
      setRenameError(validation);
      AccessibilityInfo.announceForAccessibility(validation);
      return;
    }
    try {
      await renameDevice(device.id, renameValue.trim());
      setRenameOpen(false);
    } catch (reason) {
      announceError(reason);
    }
  };

  const openAssignment = () => {
    setSelectedPlayerId(device.assignedPlayerId ?? UNASSIGNED);
    setActionError(undefined);
    setAssignmentOpen(true);
  };

  const saveAssignment = async () => {
    try {
      await assignDevice(
        device.id,
        selectedPlayerId === UNASSIGNED ? undefined : selectedPlayerId,
      );
      setAssignmentOpen(false);
    } catch (reason) {
      announceError(reason);
    }
  };

  const confirmUnlink = async () => {
    try {
      await unlinkDevice(device.id);
      setUnlinkOpen(false);
      onMissingDevice();
    } catch (reason) {
      announceError(reason);
    }
  };

  return (
    <DashboardScreen
      header={
        <ScreenHeader
          title={device.name}
          subtitle={`${device.model} · Inventory ID ${device.inventoryId}`}
          onBack={onBack}
        />
      }
    >
      <VStack space="xl" className="pt-2">
        {(actionError ?? error) ? (
          <Alert
            variant="destructive"
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            <AlertText>{actionError ?? error}</AlertText>
          </Alert>
        ) : null}

        <VStack space="sm">
          <SectionHeader title="Device health" />
          <VStack className="overflow-hidden rounded-xl border border-border bg-card">
            <DeviceInfoRow label="Battery" value={battery} />
            <HStack
              space="md"
              className="min-h-12 flex-wrap items-center justify-between border-t border-border px-4 py-3"
            >
              <Text className="min-w-24 flex-1 text-muted-foreground">
                Connection
              </Text>
              <DeviceStatusBadge
                status={device.connectionStatus}
                hasUpdate={false}
              />
            </HStack>
            <DeviceInfoRow label="Firmware" value={firmware} />
            <DeviceInfoRow label="Last seen" value={lastSeen} />
          </VStack>
        </VStack>

        <VStack space="sm">
          <SectionHeader title="Registration" />
          <VStack className="overflow-hidden rounded-xl border border-border bg-card">
            <DeviceInfoRow label="Registered" value={registered} />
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
                  isDisabled={operationRunning}
                  onPress={openAssignment}
                >
                  <ButtonText>Assign player</ButtonText>
                </Button>
              </HStack>
            ) : null}
          </VStack>
        </VStack>

        <VStack space="md">
          <SectionHeader title="Connection" />
          {device.isBoundOnThisPhone ? (
            <Button
              variant="outline"
              className="min-h-12 w-full"
              isDisabled={operationRunning}
              onPress={() => void runConnectionAction()}
            >
              {operationRunning &&
              (activeOperation?.kind === "connect" ||
                activeOperation?.kind === "disconnect") ? (
                <ButtonSpinner />
              ) : null}
              <ButtonText>
                {device.connectionStatus === "connected"
                  ? "Disconnect"
                  : "Connect"}
              </ButtonText>
            </Button>
          ) : (
            <Button
              variant="outline"
              className="min-h-12 w-full"
              onPress={onPairOnThisPhone}
            >
              <ButtonText>Pair on this phone</ButtonText>
            </Button>
          )}
          {connectError && device.isBoundOnThisPhone ? (
            <VStack space="sm" className="rounded-xl border border-border bg-card p-4">
              <Text className="text-card-foreground">
                This phone can&apos;t reach the saved tracker binding.
              </Text>
              <Button
                variant="outline"
                className="min-h-12"
                onPress={onPairOnThisPhone}
              >
                <ButtonText>Pair again on this phone</ButtonText>
              </Button>
            </VStack>
          ) : null}
        </VStack>

        {device.connectionStatus === "connected" ? (
          <VStack space="sm">
            <SectionHeader title="Live telemetry" />
            <VStack className="overflow-hidden rounded-xl border border-border bg-card">
              <DeviceInfoRow
                label="GNSS"
                value={
                  tracker.status ? gnssStateLabel(tracker.status.gnssState) : "Not reported"
                }
              />
              <HStack
                space="md"
                className="min-h-12 flex-wrap items-center justify-between border-t border-border px-4 py-3"
              >
                <Text className="min-w-24 flex-1 text-muted-foreground">Recording</Text>
                <Text size="md" bold className="text-foreground">
                  {tracker.status?.isRecording
                    ? `Yes (session ${tracker.status.firmwareSessionId ?? "—"})`
                    : "No"}
                </Text>
              </HStack>
              <DeviceInfoRow
                label="IMU"
                value={formatImuSample(tracker.lastImuSample)}
              />
              <DeviceInfoRow
                label="GPS"
                value={formatGnssSample(tracker.lastGnssSample)}
              />
              <DeviceInfoRow
                label="Steps"
                value={`${tracker.liveSteps}`}
                valueSuffix="resets on start"
              />
            </VStack>
            <Button
              variant={tracker.status?.isRecording ? "destructive" : "default"}
              className="min-h-12 w-full"
              isDisabled={tracker.busy !== null}
              onPress={() => void runSessionAction()}
            >
              {tracker.busy === "Starting recording" ||
              tracker.busy === "Stopping recording" ? (
                <ButtonSpinner />
              ) : (
                <ButtonIcon as={tracker.status?.isRecording ? Square : Play} />
              )}
              <ButtonText>
                {tracker.status?.isRecording ? "Stop session" : "Start session"}
              </ButtonText>
            </Button>
          </VStack>
        ) : null}

        {device.connectionStatus === "connected" ? (
          <VStack space="sm">
            <SectionHeader title="Recorded sessions" />
            <Button
              variant="outline"
              className="min-h-12 w-full"
              isDisabled={tracker.busy !== null}
              onPress={() => void tracker.listSessions()}
            >
              {tracker.busy === "Loading sessions" ? (
                <ButtonSpinner />
              ) : (
                <ButtonIcon as={RefreshCw} />
              )}
              <ButtonText>Refresh sessions</ButtonText>
            </Button>
            {tracker.firmwareSessions.length === 0 ? (
              <EmptyState
                icon={Download}
                title={sessionsLoaded ? "No sessions recorded" : "Sessions not loaded"}
                subtitle={
                  sessionsLoaded
                    ? "Record a session on the tracker, then refresh."
                    : "Tap Refresh sessions to read the tracker's storage."
                }
              />
            ) : (
              <VStack className="overflow-hidden rounded-xl border border-border bg-card">
                {[...tracker.firmwareSessions]
                  .sort((a, b) => b.firmwareSessionId - a.firmwareSessionId)
                  .map((session) => (
                    <HStack
                      key={session.firmwareSessionId}
                      space="md"
                      className="min-h-12 flex-wrap items-center justify-between border-t border-border px-4 py-3 first:border-t-0"
                    >
                      <VStack space="xs" className="flex-1">
                        <Text bold className="text-foreground">
                          Session {session.firmwareSessionId}
                        </Text>
                        <Text size="sm" className="text-muted-foreground">
                          {session.recordCount.toLocaleString()} records ·{" "}
                          {session.totalSteps.toLocaleString()} steps
                        </Text>
                      </VStack>
                      <Text size="sm" className="text-muted-foreground">
                        {session.unixEpochSeconds
                          ? SESSION_DATE_FORMAT.format(
                              new Date(session.unixEpochSeconds * 1000),
                            )
                          : "No GPS/UTC anchor"}
                      </Text>
                    </HStack>
                  ))}
              </VStack>
            )}
          </VStack>
        ) : null}

        {device.connectionStatus === "connected" ? (
          <VStack space="sm">
            <SectionHeader title="Firmware update" />
            <FirmwareUpdatePanel />
          </VStack>
        ) : null}

        <VStack space="md" className="border-t border-border pt-4">
          <Button
            variant="outline"
            className="min-h-12 w-full"
            isDisabled={operationRunning}
            onPress={openRename}
          >
            <ButtonText>Rename</ButtonText>
          </Button>
          <Button
            variant="destructive"
            className="min-h-12 w-full"
            isDisabled={operationRunning}
            onPress={() => setUnlinkOpen(true)}
          >
            <ButtonText>Unpair device</ButtonText>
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
                  maxLength={101}
                  accessibilityLabelledBy="rename-device-label"
                  accessibilityHint={renameError}
                  returnKeyType="done"
                  onSubmitEditing={() => void saveRename()}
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
              isDisabled={operationRunning}
              onPress={() => void saveRename()}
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
                isDisabled={operationRunning}
                onPress={() => void saveAssignment()}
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
          accessibilityLabel={`Unpair ${device.name}`}
          accessibilityLabelledBy="unlink-dialog-title"
        >
          <AlertDialogHeader>
            <Heading
              nativeID="unlink-dialog-title"
              size="lg"
              className="text-foreground"
            >
              Unpair {device.name}?
            </Heading>
          </AlertDialogHeader>
          <AlertDialogBody className="py-4">
            <Text className="text-muted-foreground">
              {role === "coach"
                ? "This revokes the pairing. The device stays in organisation history but must be paired again on a phone to connect."
                : "This revokes your pairing. The device must be paired again on this phone to connect."}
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
              isDisabled={operationRunning}
              onPress={() => void confirmUnlink()}
            >
              <ButtonText>Unpair device</ButtonText>
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardScreen>
  );
}