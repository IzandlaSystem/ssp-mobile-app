import { router } from "expo-router";
import type { Href } from "expo-router";

import { DeviceHubScreen } from "@/src/features/devices";

export default function PlayerDeviceScreen() {
  return (
    <DeviceHubScreen
      role="player"
      onBack={() =>
        router.canGoBack()
          ? router.back()
          : router.replace("/(player)/(tabs)/profile")
      }
      onAdd={() => router.push("/(player)/device/add" as Href)}
      onOpenDevice={(id) =>
        router.push({
          pathname: "/(player)/device/[id]",
          params: { id },
        } as Href)
      }
    />
  );
}
