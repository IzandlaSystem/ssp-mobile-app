import { router } from "expo-router";
import type { Href } from "expo-router";

import { AddDeviceScreen } from "../../../features/devices";

export default function PlayerAddDeviceRoute() {
  return (
    <AddDeviceScreen
      role="player"
      onCancel={() => router.dismissTo("/(player)/device")}
      onComplete={(deviceId) =>
        router.dismissTo({
          pathname: "/(player)/device",
          params: { addedDeviceId: deviceId },
        } as Href)
      }
    />
  );
}
