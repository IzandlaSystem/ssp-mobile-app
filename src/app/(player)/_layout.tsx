import { Stack } from "expo-router";

import { DeviceDemoProvider } from "@/src/features/devices";

export default function PlayerLayout() {
  return (
    <DeviceDemoProvider role="player">
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="session/[id]" />
        <Stack.Screen name="device" />
        <Stack.Screen name="device/add" />
        <Stack.Screen name="device/[id]" />
        <Stack.Screen name="team" />
        <Stack.Screen name="organisation" />
      </Stack>
    </DeviceDemoProvider>
  );
}
