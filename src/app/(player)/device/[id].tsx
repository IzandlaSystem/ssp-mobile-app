import { useCallback, useEffect } from "react";
import { router, useLocalSearchParams } from "expo-router";

import { DeviceDetailsScreen } from "../../../features/devices";

export default function PlayerDeviceDetailsRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const deviceId = Array.isArray(id) ? id[0] : id;
  const goToHub = useCallback(() => router.dismissTo("/(player)/device"), []);

  useEffect(() => {
    if (!deviceId) goToHub();
  }, [deviceId, goToHub]);

  if (!deviceId) return null;

  return (
    <DeviceDetailsScreen
      role="player"
      deviceId={deviceId}
      onBack={goToHub}
      onMissingDevice={goToHub}
      onPairOnThisPhone={() => router.push("/(player)/device/add")}
      onOpenSession={(sessionId) =>
        router.push(`/(player)/device/${deviceId}/session/${sessionId}`)
      }
    />
  );
}
