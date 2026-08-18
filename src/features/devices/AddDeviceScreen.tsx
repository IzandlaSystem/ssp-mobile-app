import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Linking, Platform } from "react-native";
import { useNavigation } from "expo-router";
import {
  usePreventRemove,
  type NavigationAction,
} from "expo-router/react-navigation";
import {
  ChevronDown,
  ChevronLeft,
  CircleAlert,
  CircleHelp,
  Power,
  RadioTower,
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
import { Badge, BadgeText } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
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
import { KeyboardAvoidingView } from "@/components/ui/keyboard-avoiding-view";
import { Pressable } from "@/components/ui/pressable";
import {
  Select,
  SelectBackdrop,
  SelectContent,
  SelectDragIndicator,
  SelectDragIndicatorWrapper,
  SelectIcon,
  SelectInput,
  SelectItem,
  SelectPortal,
  SelectTrigger,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Text } from "@/components/ui/text";
import {
  Toast,
  ToastDescription,
  ToastTitle,
  useToast,
} from "@/components/ui/toast";
import { VStack } from "@/components/ui/vstack";
import { DashboardScreen, EmptyState } from "../../components/dashboard";

import { validateDeviceName } from "./device-state";
import { useDevices } from "./DeviceProvider";
import type { DeviceRole, DiscoveredDevice } from "./types";

const LIVE_SCAN_WINDOW_MS = 10_000;

const SIGNAL_LABEL: Record<DiscoveredDevice["signal"], string> = {
  strong: "Strong signal",
  nearby: "Nearby",
  weak: "Weak signal",
};

type ScanState = "scanning" | "results" | "empty" | "failed";
type ExitIntent = "idle" | "cancel" | "navigation" | "complete";

export type AddDeviceScreenProps = {
  role: DeviceRole;
  onCancel: () => void;
  onComplete: (deviceId: string) => void;
};

const getErrorMessage = (reason: unknown) =>
  reason instanceof Error && reason.message
    ? reason.message
    : "Device operation failed.";

type DiscoveryRowProps = {
  device: DiscoveredDevice;
  onSelect: (device: DiscoveredDevice) => void;
};

function DiscoveryRow({ device, onSelect }: DiscoveryRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${device.model}, ${SIGNAL_LABEL[device.signal]}, BLE ID ending ${device.bleIdentifierSuffix}`}
      disabled={device.registered}
      onPress={() => onSelect(device)}
      className="min-h-12 rounded-xl border border-border bg-card p-4"
    >
      <HStack space="md" className="items-center justify-between">
        <VStack space="xs" className="flex-1">
          <Text bold className="text-card-foreground">
            {device.name}
          </Text>
          <Text size="sm" className="text-muted-foreground">
            {SIGNAL_LABEL[device.signal]} · BLE ID ending {device.bleIdentifierSuffix}
          </Text>
        </VStack>
        <Badge variant="outline">
          <BadgeText>{device.registered ? "Paired" : "Available"}</BadgeText>
        </Badge>
      </HStack>
    </Pressable>
  );
}

export function AddDeviceScreen({
  role,
  onCancel,
  onComplete,
}: AddDeviceScreenProps) {
  const {
    activeOperation,
    claimDevice,
    discoveredDevices,
    error,
    players,
    scan,
    stopScan,
    verifyDiscoveredDevice,
  } = useDevices();
  const navigation = useNavigation();
  const toast = useToast();
  const keepPairingRef = useRef<React.ElementRef<typeof Button>>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedId, setSelectedId] = useState<string>();
  const [deviceName, setDeviceName] = useState("");
  const [playerId, setPlayerId] = useState<string>();
  const [nameError, setNameError] = useState<string>();
  const [scanState, setScanState] = useState<ScanState>("scanning");
  const [showTroubleshooting, setShowTroubleshooting] = useState(false);
  const [addError, setAddError] = useState<string>();
  const [discardOpen, setDiscardOpen] = useState(false);
  const [allowRemoval, setAllowRemoval] = useState(false);
  const [exitIntent, setExitIntent] = useState<ExitIntent>("idle");
  const [completedDeviceId, setCompletedDeviceId] = useState<string>();
  const [pendingNavigationAction, setPendingNavigationAction] =
    useState<NavigationAction>();

  const discoveredCountRef = useRef(0);
  const scanTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  const selectedDevice = discoveredDevices.find(
    (device) => device.id === selectedId,
  );
  const selectedPlayerName =
    players.find((player) => player.id === playerId)?.name ?? "Unassigned";
  const claimBusy = activeOperation?.kind === "claim";

  useEffect(() => {
    discoveredCountRef.current = discoveredDevices.length;
    if (discoveredDevices.length > 0 && scanState === "scanning") {
      // Surface scan results as soon as the first tracker is found.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setScanState("results");
    }
  }, [discoveredDevices.length, scanState]);

  useEffect(
    () => () => {
      if (scanTimeoutRef.current) clearTimeout(scanTimeoutRef.current);
      stopScan();
    },
    [stopScan],
  );

  useEffect(() => {
    if (!error || step !== 2) return;
    if (scanTimeoutRef.current) clearTimeout(scanTimeoutRef.current);
    stopScan();
    /* eslint-disable react-hooks/set-state-in-effect -- a native scan failure
       arrives asynchronously via the provider; surface it as a recoverable state. */
    setScanState("failed");
    setAddError(error);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [error, step, stopScan]);

  const requestNavigationExit = (action?: NavigationAction) => {
    setPendingNavigationAction(action);
    setExitIntent(action ? "navigation" : "cancel");
    if (step > 1) {
      setDiscardOpen(true);
      return;
    }
    setAllowRemoval(true);
  };

  usePreventRemove(!allowRemoval, ({ data }) => {
    if (step > 1) {
      setStep(step === 3 ? 2 : 1);
      return;
    }
    requestNavigationExit(data.action);
  });

  useEffect(() => {
    if (!allowRemoval) return;
    if (exitIntent === "navigation" && pendingNavigationAction) {
      navigation.dispatch(pendingNavigationAction);
    } else if (exitIntent === "complete" && completedDeviceId) {
      onComplete(completedDeviceId);
    } else if (exitIntent === "cancel") {
      onCancel();
    }
  }, [
    allowRemoval,
    completedDeviceId,
    exitIntent,
    navigation,
    onCancel,
    onComplete,
    pendingNavigationAction,
  ]);

  const handleBack = () => {
    if (step > 1) {
      setStep(step === 3 ? 2 : 1);
      return;
    }
    requestNavigationExit();
  };

  const handleStartScan = async () => {
    if (scanTimeoutRef.current) clearTimeout(scanTimeoutRef.current);
    setAddError(undefined);
    setScanState("scanning");
    setStep(2);
    try {
      await scan();
      scanTimeoutRef.current = setTimeout(() => {
        stopScan();
        setScanState(discoveredCountRef.current > 0 ? "results" : "empty");
      }, LIVE_SCAN_WINDOW_MS);
    } catch (reason) {
      setScanState("failed");
      setAddError(getErrorMessage(reason));
    }
  };

  const handleSelect = async (device: DiscoveredDevice) => {
    if (device.registered) return;
    setAddError(undefined);
    if (scanTimeoutRef.current) clearTimeout(scanTimeoutRef.current);
    stopScan();
    try {
      await verifyDiscoveredDevice(device.id);
      setSelectedId(device.id);
      setDeviceName("SSP-S1");
      setNameError(undefined);
      setStep(3);
    } catch (reason) {
      setScanState("failed");
      setAddError(getErrorMessage(reason));
    }
  };

  const handleAddDevice = async () => {
    if (!selectedId) return;
    const validation = validateDeviceName(deviceName);
    if (validation) {
      setNameError(validation);
      AccessibilityInfo.announceForAccessibility(validation);
      return;
    }
    setAddError(undefined);
    try {
      const deviceId = await claimDevice({
        bleDeviceId: selectedId,
        name: deviceName,
        playerId: role === "coach" ? playerId : undefined,
      });
      const message = `${deviceName.trim()} is paired and ready.`;
      toast.show({
        placement: "top",
        render: ({ id }) => (
          <Toast nativeID={`device-added-${id}`} action="success">
            <ToastTitle>Device paired</ToastTitle>
            <ToastDescription>{message}</ToastDescription>
          </Toast>
        ),
      });
      AccessibilityInfo.announceForAccessibility(message);
      setPendingNavigationAction(undefined);
      setExitIntent("complete");
      setCompletedDeviceId(deviceId);
      setAllowRemoval(true);
    } catch (reason) {
      const message = getErrorMessage(reason);
      setAddError(message);
      AccessibilityInfo.announceForAccessibility(message);
    }
  };

  const keepPairing = () => {
    setDiscardOpen(false);
    setPendingNavigationAction(undefined);
    setExitIntent("idle");
  };

  const confirmDiscard = () => {
    setDiscardOpen(false);
    setAllowRemoval(true);
  };

  const failureMessage = addError ?? error ?? undefined;
  const failureIsPermission = /permission/i.test(failureMessage ?? "");

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1"
    >
      <DashboardScreen
        header={
          <HStack className="items-center pb-3 pt-2">
            <Button
              variant="ghost"
              size="icon"
              accessibilityLabel={step > 1 ? "Previous pairing step" : "Cancel pairing"}
              onPress={handleBack}
              className="-ml-2 min-h-12 min-w-12"
            >
              <ButtonIcon as={ChevronLeft} />
            </Button>
            <Heading size="xl" className="flex-1 text-foreground">
              Add device
            </Heading>
          </HStack>
        }
      >
        <VStack space="xl" className="pt-2">
          <Text size="sm" bold className="text-primary">
            Step {step} of 3
          </Text>

          {step === 1 ? (
            <VStack space="xl">
              <VStack space="lg" className="items-center">
                <Box className="h-24 w-24 items-center justify-center rounded-full bg-muted">
                  <Icon as={Power} size="xl" className="h-12 w-12 text-primary" />
                </Box>
                <VStack space="sm" className="items-center">
                  <Heading size="xl" className="text-center text-foreground">
                    Switch on your tracker
                  </Heading>
                  <Text className="text-center text-muted-foreground">
                    Hold the tracker power button until its status light turns on. If several trackers are nearby, switch on only the one you want to pair.
                  </Text>
                </VStack>
              </VStack>

              <VStack space="sm" className="rounded-xl border border-border bg-card p-4">
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: showTroubleshooting }}
                  onPress={() => setShowTroubleshooting((visible) => !visible)}
                  className="min-h-12 justify-center"
                >
                  <HStack space="sm" className="items-center">
                    <Icon as={CircleHelp} size="md" className="text-muted-foreground" />
                    <Text bold className="flex-1 text-card-foreground">
                      Tracker not switching on?
                    </Text>
                    <Icon as={ChevronDown} size="md" className="text-muted-foreground" />
                  </HStack>
                </Pressable>
                {showTroubleshooting ? (
                  <Text size="sm" className="text-muted-foreground">
                    Charge the tracker, then hold the power button again. Bluetooth scan needs Bluetooth on and, on Android, location permission.
                  </Text>
                ) : null}
              </VStack>

              <VStack space="md">
                <Button className="min-h-12 w-full" onPress={() => void handleStartScan()}>
                  <ButtonText>Next</ButtonText>
                </Button>
                <Button
                  variant="outline"
                  className="min-h-12 w-full"
                  onPress={handleBack}
                >
                  <ButtonText>Cancel</ButtonText>
                </Button>
              </VStack>
            </VStack>
          ) : null}

          {step === 2 ? (
            <VStack space="xl">
              <VStack space="sm">
                <HStack space="sm" className="flex-wrap items-center">
                  <Heading size="xl" className="text-foreground">
                    Choose a nearby tracker
                  </Heading>
                  <Badge variant="outline">
                    <BadgeText>{scanState === "scanning" ? "Scanning" : "Available"}</BadgeText>
                  </Badge>
                </HStack>
                <Text className="text-muted-foreground">
                  {scanState === "scanning"
                    ? "Searching for SportTracker devices via Bluetooth…"
                    : "Select an available tracker to connect."}
                </Text>
              </VStack>

              {scanState === "scanning" ? (
                <VStack
                  space="md"
                  accessibilityLiveRegion="polite"
                  className="items-center rounded-xl border border-border bg-card py-10"
                >
                  <Spinner
                    size="large"
                    accessibilityLabel="Scanning for devices"
                    className="text-primary"
                  />
                  <Text className="text-muted-foreground">
                    Scanning for Bluetooth devices…
                  </Text>
                </VStack>
              ) : null}

              {scanState === "results" ? (
                discoveredDevices.length > 0 ? (
                  <VStack space="sm">
                    {discoveredDevices.map((device) => (
                      <DiscoveryRow
                        key={device.id}
                        device={device}
                        onSelect={handleSelect}
                      />
                    ))}
                  </VStack>
                ) : (
                  <VStack space="md">
                    <EmptyState
                      icon={RadioTower}
                      title="No SSP trackers found"
                      subtitle="Ensure your SportTracker is powered on and advertising, and that Bluetooth and location are enabled. (Android Emulators cannot access host Bluetooth — pair on a physical device.)"
                    />
                    <Button
                      variant="outline"
                      className="min-h-12 w-full"
                      onPress={() => void handleStartScan()}
                    >
                      <ButtonText>Rescan</ButtonText>
                    </Button>
                  </VStack>
                )
              ) : null}

              {scanState === "empty" ? (
                <VStack space="md">
                  <EmptyState
                    icon={RadioTower}
                    title="No SSP trackers found"
                    subtitle="Move closer to the tracker, switch it on, then scan again."
                  />
                  <Button
                    variant="outline"
                    className="min-h-12 w-full"
                    onPress={() => void handleStartScan()}
                  >
                    <ButtonText>Rescan</ButtonText>
                  </Button>
                </VStack>
              ) : null}

              {scanState === "failed" ? (
                <VStack space="md">
                  <EmptyState
                    icon={CircleAlert}
                    title="Scan unavailable"
                    subtitle={failureMessage ?? "Bluetooth scan failed."}
                  />
                  {failureIsPermission ? (
                    <Button
                      variant="outline"
                      className="min-h-12 w-full"
                      onPress={() => void Linking.openSettings()}
                    >
                      <ButtonText>Open settings</ButtonText>
                    </Button>
                  ) : null}
                  <Button
                    variant="outline"
                    className="min-h-12 w-full"
                    onPress={() => void handleStartScan()}
                  >
                    <ButtonText>Retry scan</ButtonText>
                  </Button>
                </VStack>
              ) : null}
            </VStack>
          ) : null}

          {step === 3 ? (
            <VStack space="xl">
              <VStack space="sm">
                <Heading size="xl" className="text-foreground">
                  Confirm device
                </Heading>
                <Text className="text-muted-foreground">
                  Verified via Bluetooth. Name this tracker before pairing it.
                </Text>
              </VStack>

              <VStack space="xs" className="rounded-xl border border-border bg-card p-4">
                <Text bold className="text-card-foreground">
                  {selectedDevice?.name ?? "No tracker selected"}
                </Text>
                <Text size="sm" className="text-muted-foreground">
                  {selectedDevice
                    ? `BLE ID ending ${selectedDevice.bleIdentifierSuffix}`
                    : "Select a tracker to continue"}
                </Text>
              </VStack>

              <FormControl isInvalid={nameError !== undefined}>
                <FormControlLabel htmlFor="device-name-input">
                  <FormControlLabelText nativeID="device-name-label">
                    Device name
                  </FormControlLabelText>
                </FormControlLabel>
                <Input className="min-h-12" isInvalid={nameError !== undefined}>
                  <InputField
                    nativeID="device-name-input"
                    value={deviceName}
                    accessibilityLabel={
                      nameError ? `Device name. Error: ${nameError}` : "Device name"
                    }
                    accessibilityLabelledBy={
                      nameError
                        ? ["device-name-label", "device-name-error"]
                        : "device-name-label"
                    }
                    aria-labelledby={
                      nameError
                        ? "device-name-label device-name-error"
                        : "device-name-label"
                    }
                    returnKeyType="done"
                    onChangeText={(value) => {
                      setDeviceName(value);
                      setNameError(undefined);
                      setAddError(undefined);
                    }}
                    onSubmitEditing={() => void handleAddDevice()}
                  />
                </Input>
                {nameError ? (
                  <FormControlError accessibilityRole="alert">
                    <FormControlErrorText nativeID="device-name-error">
                      {nameError}
                    </FormControlErrorText>
                  </FormControlError>
                ) : null}
              </FormControl>

              {role === "coach" ? (
                <FormControl>
                  <FormControlLabel>
                    <FormControlLabelText>Assign to player (optional)</FormControlLabelText>
                  </FormControlLabel>
                  <Select
                    selectedValue={playerId ?? "unassigned"}
                    initialLabel="Unassigned"
                    onValueChange={(value) => {
                      setPlayerId(value === "unassigned" ? undefined : value);
                      setAddError(undefined);
                    }}
                  >
                    <SelectTrigger
                      size="xl"
                      variant="outline"
                      accessibilityLabel={`Assign player, current selection ${selectedPlayerName}`}
                      className="w-full"
                    >
                      <SelectInput placeholder="Unassigned" />
                      <SelectIcon as={ChevronDown} className="mr-3" />
                    </SelectTrigger>
                    <SelectPortal>
                      <SelectBackdrop />
                      <SelectContent>
                        <SelectDragIndicatorWrapper>
                          <SelectDragIndicator />
                        </SelectDragIndicatorWrapper>
                        <SelectItem label="Unassigned" value="unassigned" />
                        {players.map((player) => (
                          <SelectItem
                            key={player.id}
                            label={player.name}
                            value={player.id}
                          />
                        ))}
                      </SelectContent>
                    </SelectPortal>
                  </Select>
                </FormControl>
              ) : (
                <HStack
                  space="sm"
                  className="items-center rounded-xl border border-border bg-muted p-4"
                >
                  <Icon as={RadioTower} size="md" className="text-muted-foreground" />
                  <Text className="flex-1 text-foreground">
                    This tracker will be registered to your account
                  </Text>
                </HStack>
              )}

              {addError ? (
                <Alert
                  variant="destructive"
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                >
                  <AlertText>{addError}</AlertText>
                </Alert>
              ) : null}

              <Button
                className="min-h-12 w-full"
                isDisabled={!selectedDevice || claimBusy}
                onPress={() => void handleAddDevice()}
              >
                {claimBusy ? <Spinner size="small" className="text-primary-foreground" /> : null}
                <ButtonText>{claimBusy ? "Pairing…" : "Add device"}</ButtonText>
              </Button>
            </VStack>
          ) : null}
        </VStack>
      </DashboardScreen>

      <AlertDialog
        isOpen={discardOpen}
        onClose={() => setDiscardOpen(false)}
        initialFocusRef={keepPairingRef}
      >
        <AlertDialogBackdrop />
        <AlertDialogContent accessibilityLabelledBy="discard-pairing-title">
          <AlertDialogHeader>
            <Heading
              nativeID="discard-pairing-title"
              size="lg"
              className="text-foreground"
            >
              Discard pairing changes?
            </Heading>
          </AlertDialogHeader>
          <AlertDialogBody className="py-4">
            <Text className="text-muted-foreground">
              Your selected tracker and confirmation details will be lost.
            </Text>
          </AlertDialogBody>
          <AlertDialogFooter>
            <Button
              ref={keepPairingRef}
              variant="outline"
              className="min-h-12"
              onPress={keepPairing}
            >
              <ButtonText>Keep pairing</ButtonText>
            </Button>
            <Button
              variant="destructive"
              className="min-h-12"
              onPress={confirmDiscard}
            >
              <ButtonText>Discard and exit</ButtonText>
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </KeyboardAvoidingView>
  );
}