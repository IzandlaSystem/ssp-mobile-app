import AsyncStorage from "@react-native-async-storage/async-storage";

import type { ParsedFirmwareSession } from "./protocol";

const KEY_PREFIX = "firmware-session-download:";
const BACKEND_ID_KEY_PREFIX = "firmware-session-backend-id:";

function cacheKey(deviceId: string, firmwareSessionId: number): string {
  return `${KEY_PREFIX}${deviceId}:${firmwareSessionId}`;
}

function backendIdKey(deviceId: string, firmwareSessionId: number): string {
  return `${BACKEND_ID_KEY_PREFIX}${deviceId}:${firmwareSessionId}`;
}

/** The SSP-API session id a firmware session was already pushed to, if any -
 * avoids creating a duplicate backend session on every upload attempt. */
export async function loadBackendSessionId(
  deviceId: string,
  firmwareSessionId: number,
): Promise<string | undefined> {
  try {
    return (await AsyncStorage.getItem(backendIdKey(deviceId, firmwareSessionId))) ?? undefined;
  } catch {
    return undefined;
  }
}

export async function saveBackendSessionId(
  deviceId: string,
  firmwareSessionId: number,
  backendSessionId: string,
): Promise<void> {
  try {
    await AsyncStorage.setItem(backendIdKey(deviceId, firmwareSessionId), backendSessionId);
  } catch {
    // Non-fatal: worst case the next push creates a duplicate backend session.
  }
}

/** Downloading a session over BLE is slow (see the DLE/ACK-flow-control work
 * in the firmware) and the firmware's own storage never changes for a given
 * session id once recorded, so a completed download is cached indefinitely
 * and never re-fetched over BLE for the same device + session id pair. */
export async function loadCachedSession(
  deviceId: string,
  firmwareSessionId: number,
): Promise<ParsedFirmwareSession | undefined> {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(deviceId, firmwareSessionId));
    if (!raw) return undefined;
    return JSON.parse(raw) as ParsedFirmwareSession;
  } catch {
    return undefined;
  }
}

export async function saveCachedSession(
  deviceId: string,
  firmwareSessionId: number,
  session: ParsedFirmwareSession,
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      cacheKey(deviceId, firmwareSessionId),
      JSON.stringify(session),
    );
  } catch {
    // Non-fatal: worst case the next open re-downloads over BLE.
  }
}
