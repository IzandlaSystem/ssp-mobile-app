import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Platform } from "react-native";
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

import { Badge, BadgeText } from "@/components/ui/badge";
import { Alert, AlertText } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
} from "@/components/ui/alert-dialog";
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
import { DemoModeBanner } from "./components/DemoModeBanner";
import { useDeviceDemo } from "./DeviceDemoProvider";
import type { DeviceRole, DiscoveredDevice } from "./types";
import { bleService, DEVICE_NAME } from "../../services/ble";

const SCAN_DELAY_MS = 650;
const COMPLETION_MESSAGE =
  "Device added in Demo mode. No Bluetooth connection was made.";
const ADD_FAILURE_MESSAGE =
  "Already registered. Choose another tracker before adding.";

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

type DiscoveryRowProps = {
  device: DiscoveredDevice;
  onSelect: (device: DiscoveredDevice) => void;
};

function DiscoveryRow({ device, onSelect }: DiscoveryRowProps) {
  const registrationLabel = device.registered ? "Already registered" : "Available";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${device.model}, ${device.serialNumber}, ${SIGNAL_LABEL[device.signal]}, ${registrationLabel}`}
      accessibilityState={{ disabled: device.registered }}
      disabled={device.registered}
      onPress={() => onSelect(device)}
      className="min-h-12 rounded-xl border border-border bg-card p-4"
    >
      <HStack space="md" className="items-center justify-between">
        <VStack space="xs" className="flex-1">
          <Text bold className="text-card-foreground">
            {device.model}
          </Text>
          <Text size="sm" className="text-muted-foreground">
            {device.serialNumber} · {SIGNAL_LABEL[device.signal]}
          </Text>
        </VStack>
        <Badge variant="outline">
          <BadgeText>{registrationLabel}</BadgeText>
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
  const { discoveredDevices, players, addDevice, addDiscoveredDevice } = useDeviceDemo();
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
  const [showScanPreview, setShowScanPreview] = useState(false);
  const [bleDeviceIds, setBleDeviceIds] = useState<ReadonlySet<string>>(new Set());
  const [bleError, setBleError] = useState<string | null>(null);
  const seenBleIds = useRef<Set<string>>(new Set());
  const [confirmationDirty, setConfirmationDirty] = useState(false);
  const [addError, setAddError] = useState<string>();
  const [discardOpen, setDiscardOpen] = useState(false);
  const [allowRemoval, setAllowRemoval] = useState(false);
  const [exitIntent, setExitIntent] = useState<ExitIntent>("idle");
  const [completedDeviceId, setCompletedDeviceId] = useState<string>();
  const [pendingNavigationAction, setPendingNavigationAction] =
    useState<NavigationAction>();

  const selectedDevice = discoveredDevices.find(
    (device) => device.id === selectedId,
  );
  const selectedPlayerName =
    players.find((player) => player.id === playerId)?.name ?? "Unassigned";

  useEffect(() => {
    if (step !== 2 || scanState !== "scanning") return;

    const timer = setTimeout(() => setScanState("results"), SCAN_DELAY_MS);
    return () => clearTimeout(timer);
  }, [scanState, step]);

  // Real BLE scan runs in parallel when on step 2
  useEffect(() => {
    if (step !== 2) return;

    let active = true;
    setBleError(null);

    seenBleIds.current.clear();

    bleService.requestPermissions().then((granted) => {
      if (!active) return;
      if (!granted) {
        setBleError('Bluetooth permission denied — showing demo devices only.');
        return;
      }

      bleService.startScan(
        (device) => {
          if (!active || seenBleIds.current.has(device.id)) return;
          seenBleIds.current.add(device.id);

          const advertisedName = device.name ?? device.localName ?? DEVICE_NAME;
          const rssi = device.rssi ?? -100;
          const signal: DiscoveredDevice['signal'] =
            rssi > -65 ? 'strong' : rssi > -80 ? 'nearby' : 'weak';
          addDiscoveredDevice({ id: device.id, model: 'SSP-S1', serialNumber: advertisedName, signal, registered: false });
          setBleDeviceIds((prev) => {
            const next = new Set(prev);
            next.add(device.id);
            return next;
          });
        },
        (err) => {
          if (active) setBleError(err.message);
        },
      );
    });

    const stopTimer = setTimeout(() => {
      bleService.stopScan();
    }, 10_000);

    return () => {
      active = false;
      clearTimeout(stopTimer);
      bleService.stopScan();
    };
  }, [step, addDiscoveredDevice]);

  const requestNavigationExit = (action?: NavigationAction) => {
    setPendingNavigationAction(action);
    setExitIntent(action ? "navigation" : "cancel");
    if (confirmationDirty) {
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

  const requestExit = () => requestNavigationExit();

  const handleBack = () => {
    if (step > 1) {
      setStep(step === 3 ? 2 : 1);
      return;
    }
    requestExit();
  };

  const handleStartScan = () => {
    setScanState("scanning");
    setStep(2);
  };

  const handleSelect = (device: DiscoveredDevice) => {
    if (device.registered) return;
    setSelectedId(device.id);
    setDeviceName(`SSP-S1 ${device.serialNumber.slice(-4)}`);
    setNameError(undefined);
    setAddError(undefined);
    setConfirmationDirty(true);
    setStep(3);
  };

  const handleAddDevice = () => {
    if (!selectedId) return;
    const error = validateDeviceName(deviceName);
    if (error) {
      setNameError(error);
      AccessibilityInfo.announceForAccessibility(error);
      return;
    }

    const result = addDevice({
      discoveryId: selectedId,
      name: deviceName,
      playerId,
    });
    if (!result.ok) {
      const message =
        result.reason === "already-registered"
          ? ADD_FAILURE_MESSAGE
          : "Device could not be added in Demo mode. Try the simulated scan again.";
      setAddError(message);
      AccessibilityInfo.announceForAccessibility(message);
      return;
    }
    toast.show({
      placement: "top",
      render: ({ id }) => (
        <Toast nativeID={`device-added-${id}`} action="success">
          <ToastTitle>Device added in Demo mode</ToastTitle>
          <ToastDescription>{COMPLETION_MESSAGE}</ToastDescription>
        </Toast>
      ),
    });
    AccessibilityInfo.announceForAccessibility(
      COMPLETION_MESSAGE,
    );
    setPendingNavigationAction(undefined);
    setExitIntent("complete");
    setCompletedDeviceId(result.deviceId);
    setAllowRemoval(true);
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
          <DemoModeBanner compact />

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
                    Hold the tracker power button until its status light turns on.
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
                    Charge the tracker, then hold the power button again. This preview will not contact Bluetooth hardware.
                  </Text>
                ) : null}
              </VStack>

              <VStack space="md">
                <Button className="min-h-12 w-full" onPress={handleStartScan}>
                  <ButtonText>Next</ButtonText>
                </Button>
                <Button
                  variant="outline"
                  className="min-h-12 w-full"
                  onPress={requestExit}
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
                    <BadgeText>
                      {bleDeviceIds.size > 0 ? 'Live BLE + Demo' : 'Simulated scan'}
                    </BadgeText>
                  </Badge>
                </HStack>
                <Text className="text-muted-foreground">
                  {bleDeviceIds.size > 0
                    ? 'Real SSP-S1 trackers appear at the top. Demo devices are shown below.'
                    : 'These deterministic Demo results do not come from Bluetooth hardware.'}
                </Text>
                {bleError ? (
                  <Text size="sm" className="text-warning-600">{bleError}</Text>
                ) : null}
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
                    Scanning for SSP-S1 trackers…
                  </Text>
                </VStack>
              ) : null}

              {scanState === "results" ? (
                <VStack space="sm">
                  {bleDeviceIds.size > 0 ? (
                    <>
                      <Text size="sm" bold className="text-primary">
                        Real devices nearby
                      </Text>
                      {discoveredDevices
                        .filter((d) => bleDeviceIds.has(d.id))
                        .map((device) => (
                          <DiscoveryRow key={device.id} device={device} onSelect={handleSelect} />
                        ))}
                      <Text size="sm" bold className="mt-2 text-muted-foreground">
                        Demo devices
                      </Text>
                    </>
                  ) : null}
                  {discoveredDevices
                    .filter((d) => !bleDeviceIds.has(d.id))
                    .map((device) => (
                      <DiscoveryRow key={device.id} device={device} onSelect={handleSelect} />
                    ))}
                </VStack>
              ) : null}

              {scanState === "empty" ? (
                <VStack space="md">
                  <EmptyState
                    icon={RadioTower}
                    title="No demo trackers found"
                    subtitle="Move closer to a tracker, then try the simulated scan again."
                  />
                  <Button
                    variant="outline"
                    className="min-h-12 w-full"
                    onPress={() => setScanState("scanning")}
                  >
                    <ButtonText>Rescan demo</ButtonText>
                  </Button>
                </VStack>
              ) : null}

              {scanState === "failed" ? (
                <VStack space="md">
                  <EmptyState
                    icon={CircleAlert}
                    title="Demo scan unavailable"
                    subtitle="The simulated scan hit a preview error. No Bluetooth request was made."
                  />
                  <Button
                    variant="outline"
                    className="min-h-12 w-full"
                    onPress={() => setScanState("scanning")}
                  >
                    <ButtonText>Rescan demo</ButtonText>
                  </Button>
                </VStack>
              ) : null}

              <VStack space="sm" className="border-t border-border pt-2">
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: showScanPreview }}
                  onPress={() => setShowScanPreview((visible) => !visible)}
                  className="min-h-12 justify-center"
                >
                  <HStack space="sm" className="items-center">
                    <Text size="sm" bold className="flex-1 text-muted-foreground">
                      Preview scan states
                    </Text>
                    <Icon as={ChevronDown} size="sm" className="text-muted-foreground" />
                  </HStack>
                </Pressable>
                {showScanPreview ? (
                  <HStack space="sm">
                    <Button
                      variant="ghost"
                      className="min-h-12 flex-1"
                      onPress={() => setScanState("empty")}
                    >
                      <ButtonText>Show empty state</ButtonText>
                    </Button>
                    <Button
                      variant="ghost"
                      className="min-h-12 flex-1"
                      onPress={() => setScanState("failed")}
                    >
                      <ButtonText>Show scan error</ButtonText>
                    </Button>
                  </HStack>
                ) : null}
              </VStack>
            </VStack>
          ) : null}

          {step === 3 ? (
            <VStack space="xl">
              <VStack space="sm">
                <Heading size="xl" className="text-foreground">
                  Confirm device
                </Heading>
                <Text className="text-muted-foreground">
                  Review the simulated tracker details before adding it in Demo mode.
                </Text>
              </VStack>

              <VStack space="xs" className="rounded-xl border border-border bg-card p-4">
                <Text bold className="text-card-foreground">
                  {selectedDevice?.model ?? "No tracker selected"}
                </Text>
                <Text size="sm" className="text-muted-foreground">
                  {selectedDevice?.serialNumber ?? "Select a tracker to continue"}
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
                      setConfirmationDirty(true);
                    }}
                    onSubmitEditing={handleAddDevice}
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
                      setConfirmationDirty(true);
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
                isDisabled={!selectedDevice}
                onPress={handleAddDevice}
              >
                <ButtonText>Add device</ButtonText>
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
