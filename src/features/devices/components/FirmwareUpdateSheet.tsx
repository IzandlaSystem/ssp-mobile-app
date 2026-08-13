import React, { useCallback, useEffect, useRef, useState } from "react";

import {
  AlertTriangle,
  BatteryWarning,
  CheckCircle2,
  Download,
} from "lucide-react-native";

import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from "@/components/ui/actionsheet";
import { Alert, AlertText } from "@/components/ui/alert";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Button, ButtonText } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Progress, ProgressFilledTrack } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

// ponytail: simple state machine, no external lib needed
type UpdateStep =
  | "checking"
  | "low-battery"
  | "up-to-date"
  | "ready"
  | "updating"
  | "success"
  | "failure";

const CHECK_DELAY_MS = 1500;
const UPDATE_DURATION_MS = 3000;
const PROGRESS_INTERVAL_MS = 50;
const MIN_BATTERY_PERCENT = 60;

export type FirmwareUpdateSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  firmwareVersion: string;
  availableFirmwareVersion?: string;
  hasUpdate: boolean;
  batteryPercent: number;
  onUpdate: () => Promise<void>;
};

export function FirmwareUpdateSheet({
  isOpen,
  onClose,
  firmwareVersion,
  availableFirmwareVersion,
  hasUpdate,
  batteryPercent,
  onUpdate,
}: FirmwareUpdateSheetProps) {
  const [step, setStep] = useState<UpdateStep>("checking");
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(
    undefined,
  );
  const updatingRef = useRef(false);
  const updateRunRef = useRef(0);
  const latestCheckRef = useRef({ batteryPercent, hasUpdate });

  useEffect(() => {
    latestCheckRef.current = { batteryPercent, hasUpdate };
  }, [batteryPercent, hasUpdate]);

  // ponytail: reset state each time sheet opens
  useEffect(() => {
    if (!isOpen) {
      updateRunRef.current += 1;
      updatingRef.current = false;
      return;
    }

    timerRef.current = setTimeout(() => {
      if (latestCheckRef.current.batteryPercent < MIN_BATTERY_PERCENT) {
        setStep("low-battery");
      } else if (latestCheckRef.current.hasUpdate) {
        setStep("ready");
      } else {
        setStep("up-to-date");
      }
    }, CHECK_DELAY_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (intervalRef.current) clearInterval(intervalRef.current);
      updateRunRef.current += 1;
      updatingRef.current = false;
    };
  }, [isOpen]);

  const startUpdate = useCallback(async () => {
    if (updatingRef.current) return;
    updatingRef.current = true;
    const runId = ++updateRunRef.current;
    setStep("updating");
    setProgress(0);

    // ponytail: cosmetic progress bar, advances linearly over UPDATE_DURATION_MS
    const steps = UPDATE_DURATION_MS / PROGRESS_INTERVAL_MS;
    let current = 0;
    intervalRef.current = setInterval(() => {
      current += 1;
      const pct = Math.min(100, Math.round((current / steps) * 100));
      setProgress(pct);
      if (pct >= 100 && intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = undefined;
      }
    }, PROGRESS_INTERVAL_MS);

    try {
      await onUpdate();
      if (runId !== updateRunRef.current) return;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = undefined;
      }
      setProgress(100);
      setStep("success");
    } catch {
      if (runId !== updateRunRef.current) return;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = undefined;
      }
      setProgress(0);
      setStep("failure");
    } finally {
      if (runId === updateRunRef.current) {
        updatingRef.current = false;
      }
    }
  }, [onUpdate]);

  const dismissable = step !== "updating";

  const handleClose = () => {
    if (!dismissable) return;
    updateRunRef.current += 1;
    updatingRef.current = false;
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = undefined;
    }
    setStep("checking");
    setProgress(0);
    onClose();
  };

  return (
    <Actionsheet isOpen={isOpen} onClose={handleClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent
        className="px-4 pb-8 pt-2"
        accessibilityLabel="Software update"
      >
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>

        {step === "checking" && <CheckingView />}
        {step === "low-battery" && (
          <LowBatteryView
            batteryPercent={batteryPercent}
            onClose={handleClose}
          />
        )}
        {step === "up-to-date" && (
          <UpToDateView
            firmwareVersion={firmwareVersion}
            onClose={handleClose}
          />
        )}
        {step === "ready" && (
          <ReadyView
            firmwareVersion={firmwareVersion}
            availableFirmwareVersion={availableFirmwareVersion!}
            onUpdate={startUpdate}
          />
        )}
        {step === "updating" && <UpdatingView progress={progress} />}
        {step === "success" && (
          <SuccessView
            newVersion={availableFirmwareVersion ?? firmwareVersion}
            onClose={handleClose}
          />
        )}
        {step === "failure" && (
          <FailureView onRetry={startUpdate} onClose={handleClose} />
        )}
      </ActionsheetContent>
    </Actionsheet>
  );
}

/* ─── Sub-views ──────────────────────────────────────────────────── */

function CheckingView() {
  return (
    <VStack space="lg" className="w-full items-center py-8">
      <Spinner size="large" className="text-primary" />
      <Text size="md" className="text-foreground">
        Checking for updates…
      </Text>
    </VStack>
  );
}

function LowBatteryView({
  batteryPercent,
  onClose,
}: {
  batteryPercent: number;
  onClose: () => void;
}) {
  return (
    <VStack space="lg" className="w-full py-4">
      <HStack space="md" className="items-center">
        <Icon as={BatteryWarning} size="xl" className="text-destructive" />
        <Heading size="md" className="text-foreground">
          Battery Too Low
        </Heading>
      </HStack>
      <Alert variant="destructive" accessibilityRole="alert">
        <AlertText>
          Battery is at {batteryPercent}%. Please connect your device to a
          charger and charge to at least {MIN_BATTERY_PERCENT}% before updating
          firmware.
        </AlertText>
      </Alert>
      <Button
        variant="outline"
        className="min-h-12 w-full"
        onPress={onClose}
      >
        <ButtonText>Close</ButtonText>
      </Button>
    </VStack>
  );
}

function UpToDateView({
  firmwareVersion,
  onClose,
}: {
  firmwareVersion: string;
  onClose: () => void;
}) {
  return (
    <VStack space="lg" className="w-full items-center py-4">
      <Icon as={CheckCircle2} size="xl" className="text-primary" />
      <Heading size="md" className="text-foreground">
        Firmware Up to Date
      </Heading>
      <Badge variant="outline">
        <BadgeText>{firmwareVersion}</BadgeText>
      </Badge>
      <Text size="sm" className="text-center text-muted-foreground">
        Your device is running the latest firmware version.
      </Text>
      <Button
        variant="outline"
        className="min-h-12 w-full"
        onPress={onClose}
      >
        <ButtonText>Close</ButtonText>
      </Button>
    </VStack>
  );
}

function ReadyView({
  firmwareVersion,
  availableFirmwareVersion,
  onUpdate,
}: {
  firmwareVersion: string;
  availableFirmwareVersion: string;
  onUpdate: () => void;
}) {
  return (
    <VStack space="lg" className="w-full py-4">
      <HStack space="md" className="items-center">
        <Icon as={Download} size="xl" className="text-primary" />
        <Heading size="md" className="text-foreground">
          Update Available
        </Heading>
      </HStack>

      <VStack
        space="sm"
        className="rounded-xl border border-border bg-muted p-4"
      >
        <HStack className="items-center justify-between">
          <Text className="text-muted-foreground">Current</Text>
          <Badge variant="outline">
            <BadgeText>{firmwareVersion}</BadgeText>
          </Badge>
        </HStack>
        <HStack className="items-center justify-between">
          <Text className="text-muted-foreground">Available</Text>
          <Badge variant="default">
            <BadgeText>{availableFirmwareVersion}</BadgeText>
          </Badge>
        </HStack>
      </VStack>

      <Alert accessibilityRole="alert">
        <Icon as={AlertTriangle} size="sm" className="text-foreground" />
        <AlertText className="flex-1">
          Do not turn off the device during the update.
        </AlertText>
      </Alert>

      <Button className="min-h-12 w-full" onPress={onUpdate}>
        <ButtonText>Update Now</ButtonText>
      </Button>
    </VStack>
  );
}

function UpdatingView({ progress }: { progress: number }) {
  return (
    <VStack space="lg" className="w-full items-center py-8">
      <Icon as={Download} size="xl" className="text-primary" />
      <Heading size="md" className="text-foreground">
        Updating Firmware…
      </Heading>

      <VStack space="sm" className="w-full">
        <Progress
          value={progress}
          accessibilityRole="progressbar"
          accessibilityLabel="Firmware update progress"
          accessibilityValue={{ min: 0, max: 100, now: progress }}
          className="w-full"
        >
          <ProgressFilledTrack />
        </Progress>
        <Text size="sm" className="text-center text-muted-foreground">
          {progress}% complete
        </Text>
      </VStack>

      <Alert accessibilityRole="alert" accessibilityLiveRegion="polite">
        <Icon as={AlertTriangle} size="sm" className="text-foreground" />
        <AlertText className="flex-1">
          Do not turn off the device during the update.
        </AlertText>
      </Alert>
    </VStack>
  );
}

function FailureView({
  onRetry,
  onClose,
}: {
  onRetry: () => void;
  onClose: () => void;
}) {
  return (
    <VStack space="lg" className="w-full py-4">
      <HStack space="md" className="items-center">
        <Icon as={AlertTriangle} size="xl" className="text-destructive" />
        <Heading size="md" className="text-foreground">
          Update failed
        </Heading>
      </HStack>
      <Alert
        variant="destructive"
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        <AlertText>
          The firmware update did not complete. Keep the tracker connected,
          then try again.
        </AlertText>
      </Alert>
      <VStack space="sm">
        <Button className="min-h-12 w-full" onPress={onRetry}>
          <ButtonText>Retry update</ButtonText>
        </Button>
        <Button
          variant="outline"
          className="min-h-12 w-full"
          onPress={onClose}
        >
          <ButtonText>Close</ButtonText>
        </Button>
      </VStack>
    </VStack>
  );
}

function SuccessView({
  newVersion,
  onClose,
}: {
  newVersion: string;
  onClose: () => void;
}) {
  return (
    <VStack space="lg" className="w-full items-center py-4">
      <Icon as={CheckCircle2} size="xl" className="text-primary" />
      <Heading size="md" className="text-foreground">
        Update Complete
      </Heading>
      <Badge variant="default">
        <BadgeText>{newVersion}</BadgeText>
      </Badge>
      <Text size="sm" className="text-center text-muted-foreground">
        Firmware updated successfully.
      </Text>
      <Button className="min-h-12 w-full" onPress={onClose}>
        <ButtonText>Done</ButtonText>
      </Button>
    </VStack>
  );
}
