import { router, useLocalSearchParams } from "expo-router";
import type { Href } from "expo-router";

import { DeviceHubScreen } from "../../features/devices";

export default function PlayerDeviceScreen() {
  const params = useLocalSearchParams<{ addedDeviceId?: string | string[] }>();
  const addedDeviceId = Array.isArray(params.addedDeviceId)
    ? params.addedDeviceId[0]
    : params.addedDeviceId;

  return (
    <DeviceHubScreen
      role="player"
      onBack={() =>
        router.canGoBack()
          ? router.back()
          : router.replace("/(player)/(tabs)/profile")
      }
      onAdd={() => router.push("/(player)/device/add" as Href)}
      onOpenFirmware={() =>
        router.push("/(player)/device/firmware" as Href)
      }
      highlightedDeviceId={addedDeviceId}
      onOpenDevice={(id) =>
        router.push({
          pathname: "/(player)/device/[id]",
          params: { id },
        } as Href)
      }
    />
  );
}
