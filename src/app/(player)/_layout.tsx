import { Stack } from "expo-router";

import { DeviceDemoProvider } from "../../features/devices";
import { TrackerProvider } from "../../features/tracker";
import { useRoleGuard } from "../../hooks/useRoleGuard";

export const unstable_settings = {
  initialRouteName: "(tabs)",
};

export default function PlayerLayout() {
  useRoleGuard("player");

  return (
    <TrackerProvider>
      <DeviceDemoProvider role="player">
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="session/[id]" />
          <Stack.Screen name="device" />
          <Stack.Screen name="device/add" />
          <Stack.Screen name="device/firmware" />
          <Stack.Screen name="device/[id]" />
          <Stack.Screen name="team" />
          <Stack.Screen name="organisation" />
        </Stack>
      </DeviceDemoProvider>
    </TrackerProvider>
  );
}
