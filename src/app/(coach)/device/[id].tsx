import { useCallback, useEffect } from "react";
import { router, useLocalSearchParams } from "expo-router";

import { DeviceDetailsScreen } from "../../../features/devices";

export default function CoachDeviceDetailsRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const deviceId = Array.isArray(id) ? id[0] : id;
  const goToHub = useCallback(() => router.dismissTo("/(coach)/device"), []);

  useEffect(() => {
    if (!deviceId) goToHub();
  }, [deviceId, goToHub]);

  if (!deviceId) return null;

  return (
    <DeviceDetailsScreen
      role="coach"
      deviceId={deviceId}
      onBack={goToHub}
      onMissingDevice={goToHub}
      onPairOnThisPhone={() => router.push("/(coach)/device/add")}
      onOpenSession={(sessionId) =>
        router.push(`/(coach)/device/${deviceId}/session/${sessionId}`)
      }
    />
  );
}
