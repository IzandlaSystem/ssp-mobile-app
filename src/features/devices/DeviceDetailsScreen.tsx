import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo } from "react-native";
import {
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  BatteryWarning,
  Building2,
  Calendar,
  ChevronRight,
  Circle,
  CircleOff,
  Cpu,
  Download,
  Footprints,
  History,
  Play,
  RadioTower,
  RefreshCw,
  Square,
  User,
  Users,
  Wifi,
  WifiOff,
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
import { Avatar, AvatarFallbackText } from "@/components/ui/avatar";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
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
import { Pressable } from "@/components/ui/pressable";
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
  Radio as RadioControl,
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
  MetricStrip,
  ScreenHeader,
  SectionHeader,
  SettingsGroup,
} from "../../components/dashboard";
import { FadeIn } from "../../components/get-started/motion";

import { getAssignmentLabel, validateDeviceName } from "./device-state";
import { DeviceStatusBadge } from "./components/DeviceStatusBadge";
import { FirmwareUpdatePanel } from "./components/FirmwareUpdatePanel";
import { useDevices } from "./DeviceProvider";
import { useTracker } from "../tracker";
import { gnssStateLabel } from "../tracker/protocol";
import type { DeviceRole } from "./types";

const MIN_SESSION_STEPS = 100;

function batteryIcon(percent?: number) {
  if (percent === undefined) return BatteryWarning;
  if (percent >= 80) return BatteryFull;
  if (percent >= 40) return BatteryMedium;
  if (percent >= 15) return BatteryLow;
  return BatteryWarning;
}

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

function imuMagnitude(sample: { accelerationMg: { x: number; y: number; z: number } } | null) {
  if (!sample) return "—";
  const { x, y, z } = sample.accelerationMg;
  return Math.hypot(x, y, z).toFixed(0);
}

function gnssFixSummary(
  sample: { valid: boolean; satellites: number } | null,
): { value: string; unit?: string } {
  if (!sample) return { value: "—" };
  if (!sample.valid) return { value: "No fix" };
  return { value: String(sample.satellites), unit: "sats" };
}

export type DeviceDetailsScreenProps = {
  role: DeviceRole;
  deviceId: string;
  onBack: () => void;
  onMissingDevice: () => void;
  onOpenSession: (sessionId: number) => void;
  onPairOnThisPhone: () => void;
};

export function DeviceDetailsScreen({
  role,
  deviceId,
  onBack,
  onMissingDevice,
  onOpenSession,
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
  const visibleSessions = [...tracker.firmwareSessions]
    .filter((session) => session.totalSteps >= MIN_SESSION_STEPS)
    .sort((a, b) => b.firmwareSessionId - a.firmwareSessionId);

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

        <FadeIn delay={0}>
          <VStack space="sm">
            <HStack className="min-h-12 items-center justify-between gap-3">
              <Heading size="md" className="min-w-0 flex-1 text-foreground">
                Device health
              </Heading>
              <DeviceStatusBadge status={device.connectionStatus} hasUpdate={false} />
            </HStack>
            <SettingsGroup>
              <InfoRow icon={batteryIcon(device.batteryPercent)} label="Battery" value={battery} />
              <InfoRow icon={Cpu} label="Firmware" value={firmware} />
              <InfoRow icon={History} label="Last seen" value={lastSeen} />
            </SettingsGroup>
          </VStack>
        </FadeIn>

        <FadeIn delay={0.06}>
          <VStack space="sm">
            <SectionHeader title="Registration" />
            <SettingsGroup>
              <InfoRow icon={Calendar} label="Registered" value={registered} />
              <InfoRow
                icon={role === "player" ? User : Building2}
                label={role === "player" ? "Account" : "Organisation"}
                value={role === "player" ? "Personal account" : "Izandla Academy"}
              />
              {role === "coach" ? (
                <Pressable
                  onPress={openAssignment}
                  disabled={operationRunning}
                  accessibilityRole="button"
                  accessibilityLabel={`Assigned player, ${assignedPlayerName}`}
                  className="min-h-12 data-[active=true]:bg-muted"
                >
                  <HStack className="min-h-12 items-center justify-between gap-3 px-4 py-2">
                    <HStack className="min-w-40 flex-1 items-center gap-3">
                      <HStack className="h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                        <Icon as={Users} size="sm" className="text-primary" />
                      </HStack>
                      <VStack className="min-w-0 flex-1">
                        <Text size="md" className="text-foreground">
                          Assigned player
                        </Text>
                        <Text size="xs" className="text-muted-foreground">
                          {assignedPlayerName}
                        </Text>
                        {assignedPlayerName === "Player unavailable" ? (
                          <Text size="xs" className="text-destructive">
                            No longer available in the roster
                          </Text>
                        ) : null}
                      </VStack>
                    </HStack>
                    <Icon as={ChevronRight} size="sm" className="text-muted-foreground" />
                  </HStack>
                </Pressable>
              ) : null}
            </SettingsGroup>
          </VStack>
        </FadeIn>

        <FadeIn delay={0.12}>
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
                ) : (
                  <ButtonIcon
                    as={device.connectionStatus === "connected" ? WifiOff : Wifi}
                  />
                )}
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
        </FadeIn>

        {device.connectionStatus === "connected" ? (
          <FadeIn delay={0.18}>
            <VStack space="sm">
              <SectionHeader title="Live telemetry" />
              <Badge
                variant={tracker.status?.isRecording ? undefined : "outline"}
                className={
                  tracker.status?.isRecording
                    ? "min-h-12 w-full justify-center gap-2 bg-primary"
                    : "min-h-12 w-full justify-center gap-2 border-border bg-muted"
                }
              >
                <BadgeIcon
                  as={tracker.status?.isRecording ? Circle : CircleOff}
                  className={
                    tracker.status?.isRecording
                      ? "text-primary-foreground"
                      : "text-muted-foreground"
                  }
                />
                <BadgeText
                  className={
                    tracker.status?.isRecording
                      ? "text-primary-foreground"
                      : "text-muted-foreground"
                  }
                >
                  {tracker.status?.isRecording
                    ? `Recording · session ${tracker.status.firmwareSessionId ?? "—"}`
                    : "Idle"}
                </BadgeText>
              </Badge>
              <MetricStrip
                items={[
                  {
                    id: "gnss",
                    label: "GNSS",
                    value: tracker.status
                      ? gnssStateLabel(tracker.status.gnssState)
                      : "Not reported",
                  },
                  {
                    id: "imu",
                    label: "IMU",
                    value: imuMagnitude(tracker.lastImuSample),
                    unit: "mg",
                  },
                  {
                    id: "gps",
                    label: "GPS",
                    ...gnssFixSummary(tracker.lastGnssSample),
                  },
                  {
                    id: "steps",
                    label: "Steps",
                    value: `${tracker.liveSteps}`,
                  },
                ]}
              />
              <Text size="xs" className="text-muted-foreground">
                Step count resets when a new session starts.
              </Text>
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
          </FadeIn>
        ) : null}

        {device.connectionStatus === "connected" ? (
          <FadeIn delay={0.24}>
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
              {visibleSessions.length === 0 ? (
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
                <VStack space="sm" accessibilityRole="list">
                  {visibleSessions.map((session) => (
                    <Pressable
                      key={session.firmwareSessionId}
                      role="listitem"
                      onPress={() => onOpenSession(session.firmwareSessionId)}
                      accessibilityRole="button"
                      accessibilityLabel={`Session ${session.firmwareSessionId}, ${session.recordCount.toLocaleString()} records, ${session.totalSteps.toLocaleString()} steps`}
                      className="min-h-12 rounded-xl border border-border bg-card p-3 data-[active=true]:bg-muted"
                    >
                      <HStack space="md" className="flex-wrap items-center justify-between gap-3">
                        <HStack className="min-w-0 flex-1 items-center gap-3">
                          <HStack className="h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                            <Icon as={Footprints} size="sm" className="text-primary" />
                          </HStack>
                          <VStack className="min-w-0 flex-1">
                            <Text bold className="text-foreground">
                              Session {session.firmwareSessionId}
                            </Text>
                            <Text size="sm" className="text-muted-foreground">
                              {session.recordCount.toLocaleString()} records ·{" "}
                              {session.totalSteps.toLocaleString()} steps
                            </Text>
                          </VStack>
                        </HStack>
                        <HStack className="items-center gap-2">
                          <Text size="sm" className="text-muted-foreground">
                            {session.unixEpochSeconds
                              ? SESSION_DATE_FORMAT.format(
                                  new Date(session.unixEpochSeconds * 1000),
                                )
                              : "No GPS/UTC anchor"}
                          </Text>
                          <Icon as={ChevronRight} size="sm" className="text-muted-foreground" />
                        </HStack>
                      </HStack>
                    </Pressable>
                  ))}
                </VStack>
              )}
            </VStack>
          </FadeIn>
        ) : null}

        {device.connectionStatus === "connected" ? (
          <FadeIn delay={0.3}>
            <VStack space="sm">
              <SectionHeader title="Firmware update" />
              <FirmwareUpdatePanel />
            </VStack>
          </FadeIn>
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
                <RadioControl value={UNASSIGNED} className="min-h-12">
                  <RadioIndicator>
                    <RadioIcon as={Circle} />
                  </RadioIndicator>
                  <RadioLabel>Unassigned</RadioLabel>
                </RadioControl>
                {players.map((player) => (
                  <RadioControl key={player.id} value={player.id} className="min-h-12">
                    <RadioIndicator>
                      <RadioIcon as={Circle} />
                    </RadioIndicator>
                    <RadioLabel>{player.name}</RadioLabel>
                  </RadioControl>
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