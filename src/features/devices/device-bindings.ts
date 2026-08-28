import AsyncStorage from "@react-native-async-storage/async-storage";

const APP_INSTANCE_KEY = "ssp-device-app-instance-v1";
const BINDINGS_PREFIX = "ssp-device-bindings-v1:";

export type BleBinding = { deviceId: string; bleDeviceId: string };

export type DeviceBindingStorage = Pick<
  typeof AsyncStorage,
  "getItem" | "setItem" | "removeItem"
>;

const createLocalId = () =>
  `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;

const bindingsKey = (userId: string) => `${BINDINGS_PREFIX}${userId}`;

export async function getOrCreateAppInstanceId(
  storage: DeviceBindingStorage = AsyncStorage,
  makeId: () => string = createLocalId,
): Promise<string> {
  const existing = await storage.getItem(APP_INSTANCE_KEY);
  if (existing) return existing;
  const created = makeId();
  await storage.setItem(APP_INSTANCE_KEY, created);
  return created;
}

export async function loadBleBindings(
  userId: string,
  storage: DeviceBindingStorage = AsyncStorage,
): Promise<BleBinding[]> {
  const value = await storage.getItem(bindingsKey(userId));
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BleBinding =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as BleBinding).deviceId === "string" &&
        typeof (item as BleBinding).bleDeviceId === "string",
    );
  } catch {
    return [];
  }
}

export async function saveBleBinding(
  userId: string,
  binding: BleBinding,
  storage: DeviceBindingStorage = AsyncStorage,
): Promise<void> {
  const current = await loadBleBindings(userId, storage);
  const next = current.filter((item) => item.deviceId !== binding.deviceId);
  next.push(binding);
  await storage.setItem(bindingsKey(userId), JSON.stringify(next));
}

export async function removeBleBinding(
  userId: string,
  deviceId: string,
  storage: DeviceBindingStorage = AsyncStorage,
): Promise<void> {
  const current = await loadBleBindings(userId, storage);
  const next = current.filter((item) => item.deviceId !== deviceId);
  await storage.setItem(bindingsKey(userId), JSON.stringify(next));
}