import { router } from "expo-router";

import { AddDeviceScreen } from "../../../features/devices";

export default function PlayerAddDeviceRoute() {
  return (
    <AddDeviceScreen
      role="player"
      onCancel={() =>
        router.canGoBack()
          ? router.back()
          : router.replace("/(player)/device")
      }
      onComplete={() => router.replace("/(player)/device")}
    />
  );
}
