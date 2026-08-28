import assert from "node:assert/strict";
import test from "node:test";

import {
  mapApiDevice,
  mapDiscoveredTracker,
  selectDeviceReadiness,
  validateDeviceName,
} from "./device-state.ts";

const apiDevice = {
  id: "device-1",
  organisation_id: "org-1",
  serial_number: "APP-internal",
  display_name: "Match tracker",
  hardware_model: "SSP-S1",
  ble_device_name: "SportTracker",
  status: "paired",
  firmware_version: null,
  last_battery_pct: 61,
  last_seen_at: null,
  created_at: "2026-08-17T10:00:00.000Z",
  device_assignments: [{ id: "as-1", athlete_id: "athlete-1", unassigned_at: null }],
  pairing_states: [],
};

test("maps backend and connected BLE truth without inventing hardware data", () => {
  const device = mapApiDevice(apiDevice, {
    binding: { deviceId: "device-1", bleDeviceId: "ble-1" },
    connectedBleDeviceId: "ble-1",
    connectedStatus: { batteryPercent: 72, gnssState: 1, isRecording: false, firmwareSessionId: null },
  });
  assert.equal(device.name, "Match tracker");
  assert.equal(device.inventoryId, "APP-internal");
  assert.equal(device.connectionStatus, "connected");
  assert.equal(device.batteryPercent, 72);
  assert.equal(device.assignedPlayerId, "athlete-1");
  assert.equal(device.isBoundOnThisPhone, true);
  assert.equal("warrantyExpiresAt" in device, false);
  assert.equal("sessionSlotsTotal" in device, false);
});

test("maps scan results to signal and a non-serial BLE suffix", () => {
  assert.deepEqual(
    mapDiscoveredTracker({ id: "AA:BB:CC:DD:EE:FF", name: "SportTracker", rssi: -48 }, []),
    {
      id: "AA:BB:CC:DD:EE:FF",
      name: "SportTracker",
      model: "SSP-S1",
      signal: "strong",
      bleIdentifierSuffix: "DD:EE:FF",
      registered: false,
    },
  );
});

test("readiness and naming use only reported values", () => {
  const device = mapApiDevice(apiDevice, {});
  assert.match(selectDeviceReadiness([device]).detail, /disconnected/i);
  assert.equal(validateDeviceName("   "), "Enter a device name");
  assert.equal(validateDeviceName("x".repeat(101)), "Use 100 characters or fewer");
});