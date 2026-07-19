import { Stack } from "expo-router";

export default function CoachLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="device" />
      <Stack.Screen name="team" />
      <Stack.Screen name="organisation" />
    </Stack>
  );
}
