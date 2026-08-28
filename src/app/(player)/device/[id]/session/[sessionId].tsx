import { useCallback } from "react";
import { router, useLocalSearchParams } from "expo-router";

import { DeviceSessionDetailScreen } from "../../../../../features/devices";

export default function PlayerDeviceSessionRoute() {
  const { id, sessionId } = useLocalSearchParams<{
    id?: string | string[];
    sessionId?: string | string[];
  }>();
  const deviceId = Array.isArray(id) ? id[0] : id;
  const sessionIdValue = Array.isArray(sessionId) ? sessionId[0] : sessionId;
  const parsedSessionId = sessionIdValue ? Number(sessionIdValue) : undefined;
  const goBack = useCallback(() => {
    if (deviceId) router.dismissTo(`/(player)/device/${deviceId}`);
    else router.dismissTo("/(player)/device");
  }, [deviceId]);

  if (!deviceId || parsedSessionId === undefined || Number.isNaN(parsedSessionId)) {
    return null;
  }

  return (
    <DeviceSessionDetailScreen sessionId={parsedSessionId} onBack={goBack} />
  );
}
