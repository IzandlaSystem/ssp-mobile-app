import { router } from "expo-router";

import { AddDeviceScreen } from "../../../features/devices";

export default function CoachAddDeviceRoute() {
  return (
    <AddDeviceScreen
      role="coach"
      onCancel={() =>
        router.canGoBack()
          ? router.back()
          : router.replace("/(coach)/device")
      }
      onComplete={() => router.replace("/(coach)/device")}
    />
  );
}
