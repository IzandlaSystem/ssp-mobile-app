import { router } from "expo-router";
import type { Href } from "expo-router";

import { DeviceHubScreen } from "../../features/devices";

export default function CoachDeviceScreen() {
  return (
    <DeviceHubScreen
      role="coach"
      onBack={() =>
        router.canGoBack()
          ? router.back()
          : router.replace("/(coach)/(tabs)/profile")
      }
      onAdd={() => router.push("/(coach)/device/add" as Href)}
      onOpenDevice={(id) =>
        router.push({
          pathname: "/(coach)/device/[id]",
          params: { id },
        } as Href)
      }
    />
  );
}
