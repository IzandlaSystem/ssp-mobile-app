import { router } from "expo-router";
import type { Href } from "expo-router";

import { AddDeviceScreen } from "../../../features/devices";

export default function CoachAddDeviceRoute() {
  return (
    <AddDeviceScreen
      role="coach"
      onCancel={() => router.dismissTo("/(coach)/device")}
      onComplete={(deviceId) =>
        router.dismissTo({
          pathname: "/(coach)/device",
          params: { addedDeviceId: deviceId },
        } as Href)
      }
    />
  );
}
