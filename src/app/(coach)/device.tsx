import { router, useLocalSearchParams } from "expo-router";
import type { Href } from "expo-router";

import { DeviceHubScreen } from "../../features/devices";

export default function CoachDeviceScreen() {
  const params = useLocalSearchParams<{ addedDeviceId?: string | string[] }>();
  const addedDeviceId = Array.isArray(params.addedDeviceId)
    ? params.addedDeviceId[0]
    : params.addedDeviceId;

  return (
    <DeviceHubScreen
      role="coach"
      onBack={() =>
        router.canGoBack()
          ? router.back()
          : router.replace("/(coach)/(tabs)/profile")
      }
      onAdd={() => router.push("/(coach)/device/add" as Href)}
      onOpenFirmware={() =>
        router.push("/(coach)/device/firmware" as Href)
      }
      highlightedDeviceId={addedDeviceId}
      onOpenDevice={(id) =>
        router.push({
          pathname: "/(coach)/device/[id]",
          params: { id },
        } as Href)
      }
    />
  );
}
