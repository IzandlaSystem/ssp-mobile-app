import AsyncStorage from "@react-native-async-storage/async-storage";

// TODO(supabase): this role flag is a Phase 0 stand-in. Once auth is wired,
// the role will come from the authenticated user profile instead of a local
// AsyncStorage key. Keeping the API stable so callers don't change.
export type Role = "coach" | "player";

const KEY = "user-role";

export async function getUserRole(): Promise<Role> {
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