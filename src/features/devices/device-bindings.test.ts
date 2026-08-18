import { describe, expect, it } from "vitest";
import {
  getOrCreateAppInstanceId,
  loadBleBindings,
  removeBleBinding,
  saveBleBinding,
  type DeviceBindingStorage,
} from "./device-bindings";

function memoryStorage(): DeviceBindingStorage {
  const values = new Map<string, string>();
  return {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => void values.set(key, value),
    removeItem: async (key) => void values.delete(key),
  };
}

describe("device bindings", () => {
  it("creates one stable app instance ID", async () => {
    const storage = memoryStorage();
    const first = await getOrCreateAppInstanceId(storage, () => "app-fixed");
    const second = await getOrCreateAppInstanceId(storage, () => "app-other");
    expect(first).toBe("app-fixed");
    expect(second).toBe("app-fixed");
  });

  it("isolates BLE bindings by authenticated user", async () => {
    const storage = memoryStorage();
    await saveBleBinding("user-a", { deviceId: "device-1", bleDeviceId: "ble-a" }, storage);
    await saveBleBinding("user-b", { deviceId: "device-2", bleDeviceId: "ble-b" }, storage);
    expect(await loadBleBindings("user-a", storage)).toEqual([
      { deviceId: "device-1", bleDeviceId: "ble-a" },
    ]);
    expect(await loadBleBindings("user-b", storage)).toEqual([
      { deviceId: "device-2", bleDeviceId: "ble-b" },
    ]);
  });

  it("removes one binding without deleting the app instance or other devices", async () => {
    const storage = memoryStorage();
    await getOrCreateAppInstanceId(storage, () => "app-fixed");
    await saveBleBinding("user-a", { deviceId: "device-1", bleDeviceId: "ble-a" }, storage);
    await saveBleBinding("user-a", { deviceId: "device-2", bleDeviceId: "ble-b" }, storage);
    await removeBleBinding("user-a", "device-1", storage);
    expect(await loadBleBindings("user-a", storage)).toEqual([
      { deviceId: "device-2", bleDeviceId: "ble-b" },
    ]);
    expect(await getOrCreateAppInstanceId(storage, () => "changed")).toBe("app-fixed");
  });
});