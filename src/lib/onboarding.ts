import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "onboarding-complete";

export async function isOnboardingComplete(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(KEY)) === "true";
  } catch {
    return false;
  }
}

export async function setOnboardingComplete(): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, "true");
  } catch {
    // Non-fatal: worst case the user sees onboarding again next launch.
  }
}


export async function clearOnboardingComplete(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}
