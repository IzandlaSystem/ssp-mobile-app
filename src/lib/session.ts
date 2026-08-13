import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./supabase";

export type Role = "coach" | "player";

const KEY = "user-role";
const REMEMBER_KEY = "remember-session";

export async function getUserRole(): Promise<Role> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.user_metadata?.role) {
      const r = String(user.user_metadata.role).toLowerCase();
      if (r === "coach") return "coach";
      if (r === "athlete" || r === "player") return "player";
    }
  } catch {
    // Ignore error, fallback to AsyncStorage
  }

  try {
    const v = await AsyncStorage.getItem(KEY);
    if (v === "coach" || v === "player") return v;
  } catch {
    // ignore — fall through to default
  }
  return "coach";
}

export async function setUserRole(role: Role): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, role);
  } catch {
    // Non-fatal: worst case the next launch opens the default (coach) IA.
  }
}

export async function shouldRememberSession(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(REMEMBER_KEY)) !== "false";
  } catch {
    return true;
  }
}

export async function setRememberSession(remember: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(REMEMBER_KEY, String(remember));
  } catch {
    // Session persistence preference is non-fatal.
  }
}

export async function clearUserRole(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}
