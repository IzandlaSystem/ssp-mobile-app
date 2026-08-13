import { router } from "expo-router";

import { FirmwareTrackerScreen } from "../../../features/tracker";

export default function CoachFirmwareTrackerRoute() {
  return (
    <FirmwareTrackerScreen
      onBack={() =>
        router.canGoBack() ? router.back() : router.replace("/(coach)/device")
      }
    />
  );
}
