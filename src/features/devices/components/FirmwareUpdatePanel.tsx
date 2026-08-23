import React, { useState } from "react";
import { AccessibilityInfo } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import {
  Circle,
  CircleCheck,
  Power,
  RefreshCw,
  Upload,
} from "lucide-react-native";

import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { HStack } from "@/components/ui/hstack";
import {
  Radio,
  RadioGroup,
  RadioIcon,
  RadioIndicator,
  RadioLabel,
} from "@/components/ui/radio";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import { useTracker } from "../../tracker";

/** MCUmgr image indices for this device - fixed by the nRF5340's dual-core
 * partition layout (app core + its network/BLE-controller core), not
 * something the user chooses freely. See dfu_application.zip's
 * manifest.json for the same mapping the firmware build produces. */
const IMAGE_OPTIONS = [
  { index: 0, label: "App core (image 0)" },
  { index: 1, label: "Network core (image 1)" },
] as const;

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function slotSummary(slot: {
  image: number;
  slot: number;
  version: string;
  active: boolean;
  pending: boolean;
  confirmed: boolean;
}) {
  const state = slot.active ? "active" : slot.pending ? "pending" : "inactive";
  const confirmed = slot.confirmed ? "confirmed" : "unconfirmed";
  return `image ${slot.image} slot ${slot.slot} · v${slot.version || "?"} · ${state}, ${confirmed}`;
}

export function FirmwareUpdatePanel() {
  const tracker = useTracker();
  const [imageIndex, setImageIndex] = useState<0 | 1>(0);
  const [pickedFile, setPickedFile] = useState<{ uri: string; name: string; size: number } | null>(
    null,
  );
  const [pendingHash, setPendingHash] = useState<Uint8Array | null>(null);
  /** Hash of the last successful upload, kept even if the follow-up
   * mark-for-test call fails - lets retryMarkForTest() re-send just the
   * state-write without re-uploading the whole image again. */
  const [uploadedHash, setUploadedHash] = useState<Uint8Array | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [panelError, setPanelError] = useState<string | null>(null);

  const blocked = tracker.busy !== null;
  const pendingSlot = tracker.dfuImages.find((slot) => slot.pending && !slot.confirmed);
  /** A fully-uploaded image sitting in a secondary slot that was never
   * successfully marked for test - found via the device's own image list
   * (not local component state), so this survives an app reload and lets
   * retryMarkForTest() skip re-uploading after a state-write failure. */
  const uploadedButUnmarkedSlot = tracker.dfuImages.find(
    (slot) => !slot.active && !slot.pending && !slot.confirmed && slot.hash.byteLength > 0,
  );

  const announce = (message: string) => {
    setPanelError(message);
    AccessibilityInfo.announceForAccessibility(message);
  };

  const pickFile = async () => {
    setPanelError(null);
    setNotice(null);
    const result = await DocumentPicker.getDocumentAsync({
      type: "*/*",
      copyToCacheDirectory: true,
    });
    if (result.canceled || result.assets.length === 0) return;
    const asset = result.assets[0];
    setPickedFile({ uri: asset.uri, name: asset.name, size: asset.size ?? 0 });
    setPendingHash(null);
    setUploadedHash(null);
  };

  const uploadAndTest = async () => {
    if (!pickedFile) return;
    setPanelError(null);
    setNotice(null);
    try {
      const bytes = new Uint8Array(await new File(pickedFile.uri).arrayBuffer());
      const hash = await tracker.uploadFirmwareImage(imageIndex, bytes);
      setUploadedHash(hash);
      await tracker.setFirmwareImageState(hash, false);
      setPendingHash(hash);
      setNotice("Uploaded and marked for test. Reboot to apply it.");
    } catch (reason) {
      announce(reason instanceof Error ? reason.message : "Firmware upload failed.");
    }
  };

  /** Re-sends just the mark-for-test state-write for an image already
   * fully uploaded (matched by hash), skipping the multi-minute re-upload -
   * useful when the upload itself succeeded but the state-write failed
   * (e.g. transiently). Prefers the hash from this session's own upload,
   * falling back to the device-reported slot (survives an app reload). */
  const retryMarkForTest = async () => {
    const hash = uploadedHash ?? uploadedButUnmarkedSlot?.hash ?? null;
    if (!hash) return;
    setPanelError(null);
    try {
      await tracker.setFirmwareImageState(hash, false);
      setPendingHash(hash);
      setNotice("Marked for test. Reboot to apply it.");
    } catch (reason) {
      announce(reason instanceof Error ? reason.message : "Could not mark the firmware for test.");
    }
  };

  const reboot = async () => {
    setPanelError(null);
    try {
      await tracker.resetDevice();
      setNotice("Rebooting into the new firmware — reconnect once it's back to verify.");
      setPendingHash(null);
      setUploadedHash(null);
      setPickedFile(null);
    } catch (reason) {
      announce(reason instanceof Error ? reason.message : "Could not reboot the tracker.");
    }
  };

  const confirmPending = async () => {
    setPanelError(null);
    try {
      await tracker.setFirmwareImageState(null, true);
      setNotice("Firmware confirmed — it will no longer roll back on reset.");
      await tracker.listFirmwareImages();
    } catch (reason) {
      announce(reason instanceof Error ? reason.message : "Could not confirm the firmware.");
    }
  };

  return (
    <VStack space="md" className="rounded-xl border border-border bg-card p-4">
      {panelError ? (
        <Text className="text-destructive" accessibilityRole="alert">
          {panelError}
        </Text>
      ) : null}
      {notice ? (
        <Text className="text-muted-foreground" accessibilityLiveRegion="polite">
          {notice}
        </Text>
      ) : null}

      <Button
        variant="outline"
        className="min-h-12 w-full"
        isDisabled={blocked}
        onPress={() => void tracker.listFirmwareImages()}
      >
        {tracker.busy === "Reading firmware images" ? (
          <ButtonSpinner />
        ) : (
          <ButtonIcon as={RefreshCw} />
        )}
        <ButtonText>Check firmware images</ButtonText>
      </Button>

      {tracker.dfuImages.length > 0 ? (
        <VStack space="xs">
          {tracker.dfuImages.map((slot) => (
            <Text key={`${slot.image}-${slot.slot}`} size="sm" className="text-muted-foreground">
              {slotSummary(slot)}
            </Text>
          ))}
        </VStack>
      ) : null}

      {pendingSlot ? (
        <Button
          className="min-h-12 w-full"
          isDisabled={blocked}
          onPress={() => void confirmPending()}
        >
          {tracker.busy === "Confirming firmware" ? (
            <ButtonSpinner />
          ) : (
            <ButtonIcon as={CircleCheck} />
          )}
          <ButtonText>Confirm pending firmware (make permanent)</ButtonText>
        </Button>
      ) : null}

      <Button
        variant="outline"
        className="min-h-12 w-full"
        isDisabled={blocked}
        onPress={() => void pickFile()}
      >
        <ButtonIcon as={Upload} />
        <ButtonText>
          {pickedFile ? `${pickedFile.name} (${formatBytes(pickedFile.size)})` : "Select firmware file"}
        </ButtonText>
      </Button>

      {pickedFile ? (
        <>
          <RadioGroup
            value={String(imageIndex)}
            onChange={(value) => setImageIndex(Number(value) as 0 | 1)}
          >
            <HStack space="lg">
              {IMAGE_OPTIONS.map((option) => (
                <Radio key={option.index} value={String(option.index)} className="min-h-12">
                  <RadioIndicator>
                    <RadioIcon as={Circle} />
                  </RadioIndicator>
                  <RadioLabel>{option.label}</RadioLabel>
                </Radio>
              ))}
            </HStack>
          </RadioGroup>

          <Button
            className="min-h-12 w-full"
            isDisabled={blocked}
            onPress={() => void uploadAndTest()}
          >
            {tracker.busy === "Uploading firmware" ||
            tracker.busy === "Marking firmware for test" ? (
              <ButtonSpinner />
            ) : (
              <ButtonIcon as={Upload} />
            )}
            <ButtonText>
              {tracker.dfuProgress
                ? `Uploading… ${Math.round(
                    (tracker.dfuProgress.sent / Math.max(tracker.dfuProgress.total, 1)) * 100,
                  )}%`
                : "Upload & mark for test"}
            </ButtonText>
          </Button>
        </>
      ) : null}

      {(uploadedHash || uploadedButUnmarkedSlot) && !pendingHash ? (
        <Button
          variant="outline"
          className="min-h-12 w-full"
          isDisabled={blocked}
          onPress={() => void retryMarkForTest()}
        >
          {tracker.busy === "Marking firmware for test" ? (
            <ButtonSpinner />
          ) : (
            <ButtonIcon as={RefreshCw} />
          )}
          <ButtonText>Retry mark for test (already uploaded)</ButtonText>
        </Button>
      ) : null}

      {pendingHash ? (
        <Button
          variant="destructive"
          className="min-h-12 w-full"
          isDisabled={blocked}
          onPress={() => void reboot()}
        >
          {tracker.busy === "Rebooting tracker" ? <ButtonSpinner /> : <ButtonIcon as={Power} />}
          <ButtonText>Reboot now to apply</ButtonText>
        </Button>
      ) : null}
    </VStack>
  );
}
