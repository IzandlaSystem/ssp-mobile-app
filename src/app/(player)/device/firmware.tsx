import { router } from "expo-router";

import { FirmwareTrackerScreen } from "../../../features/tracker";

export default function PlayerFirmwareTrackerRoute() {
  return (
    <FirmwareTrackerScreen
      onBack={() =>
        router.canGoBack() ? router.back() : router.replace("/(player)/device")
      }
    />
  );
}
