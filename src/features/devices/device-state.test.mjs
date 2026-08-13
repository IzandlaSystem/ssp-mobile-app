import assert from "node:assert/strict";
import test from "node:test";

let stateModule;
let fixtures;
try {
  stateModule = await import("./device-state.ts");
  fixtures = await import("./mock-devices.ts");
} catch {
  // The first run is expected to fail until the modules exist.
}

test("coach sees organisation inventory while player sees owned devices", () => {
  assert.ok(stateModule);
  assert.ok(fixtures);
  const state = stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES);
  assert.equal(stateModule.selectVisibleDevices(state, "coach").length, 4);
  assert.equal(stateModule.selectVisibleDevices(state, "player").length, 2);
  assert.ok(
    stateModule
      .selectVisibleDevices(state, "coach")
      .every((device) => device.organisationId === "org-izandla"),
  );
  assert.ok(
    stateModule
      .selectVisibleDevices(state, "player")
      .every((device) => device.ownerPlayerId === "p1"),
  );
});

test("device readiness is empty when no devices are registered", () => {
  assert.deepEqual(stateModule.selectDeviceReadiness([]), {
    state: "empty",
    label: "No trackers registered",
    detail: "Add a tracker in Device Hub to see readiness.",
    pendingUploads: 0,
  });
});

test("device readiness is ready when every tracker is connected and clear", () => {
  const devices = stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES).devices
    .slice(0, 2)
    .map((device) => ({
      ...device,
      connectionStatus: "connected",
      batteryPercent: 78,
      pendingSessionUploads: 0,
      availableFirmwareVersion: undefined,
    }));

  assert.deepEqual(stateModule.selectDeviceReadiness(devices), {
    state: "ready",
    label: "2 of 2 trackers connected",
    detail: "All trackers are ready with no pending uploads.",
    batteryPercent: 78,
    pendingUploads: 0,
  });
});

test("pending uploads require attention without claiming an active sync", () => {
  const device = {
    ...stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES).devices[0],
    pendingSessionUploads: 2,
    availableFirmwareVersion: undefined,
  };

  assert.deepEqual(stateModule.selectDeviceReadiness([device]), {
    state: "attention",
    label: "1 of 1 tracker connected",
    detail: "2 session uploads pending.",
    batteryPercent: 78,
    pendingUploads: 2,
  });
});

test("device readiness reports disconnected trackers after higher attention states clear", () => {
  const device = {
    ...stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES).devices[0],
    connectionStatus: "disconnected",
    pendingSessionUploads: 0,
    availableFirmwareVersion: undefined,
  };

  assert.deepEqual(stateModule.selectDeviceReadiness([device]), {
    state: "disconnected",
    label: "0 of 1 tracker connected",
    detail: "1 tracker disconnected.",
    batteryPercent: 78,
    pendingUploads: 0,
  });
});

test("low battery takes precedence over pending uploads and disconnection", () => {
  const device = {
    ...stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES).devices[1],
    batteryPercent: 20,
    pendingSessionUploads: 3,
    availableFirmwareVersion: undefined,
  };

  assert.deepEqual(stateModule.selectDeviceReadiness([device]), {
    state: "attention",
    label: "0 of 1 tracker connected",
    detail: "Low battery on Midfield Unit 02 (20%).",
    batteryPercent: 20,
    pendingUploads: 3,
  });
});

test("firmware attention takes precedence over battery, uploads, and connection", () => {
  const device = {
    ...stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES).devices[0],
    connectionStatus: "disconnected",
    batteryPercent: 10,
    pendingSessionUploads: 2,
  };

  assert.deepEqual(stateModule.selectDeviceReadiness([device]), {
    state: "attention",
    label: "0 of 1 tracker connected",
    detail: "Firmware update available for Sipho Match Unit.",
    batteryPercent: 10,
    pendingUploads: 2,
  });
});

test("seeded simulated hardware activity discloses its demo-only nature", () => {
  assert.ok(fixtures);
  const simulatedActivity = fixtures.FIXTURE_REGISTERED_DEVICES.flatMap((device) =>
    device.activity.filter((entry) =>
      ["connected", "synced", "updated"].includes(entry.kind),
    ),
  );

  assert.ok(simulatedActivity.length > 0);
  for (const entry of simulatedActivity) {
    assert.match(entry.label, /Demo/);
    assert.match(entry.label, /no hardware contacted/);
  }
});

test("adding, assigning, renaming, syncing, updating, connecting, and unlinking are deterministic", () => {
  assert.ok(stateModule);
  let state = stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES);
  state = stateModule.deviceReducer(state, {
    type: "deviceAdded",
    discoveryId: "nearby-3",
    name: "Right Wing Tracker",
    role: "coach",
    playerId: undefined,
  });
  const added = state.devices.at(-1);
  assert.equal(added.name, "Right Wing Tracker");
  assert.equal(added.assignedPlayerId, undefined);

  state = stateModule.deviceReducer(state, {
    type: "deviceAssigned",
    deviceId: added.id,
    playerId: "p2",
    role: "coach",
  });
  state = stateModule.deviceReducer(state, {
    type: "deviceRenamed",
    deviceId: added.id,
    name: "Lebo Match Unit",
  });
  state = stateModule.deviceReducer(state, {
    type: "connectionChanged",
    deviceId: added.id,
    status: "connected",
    at: "2026-07-19T11:59:00.000Z",
  });
  state = stateModule.deviceReducer(state, {
    type: "deviceSynced",
    deviceId: added.id,
    at: "2026-07-19T12:00:00.000Z",
  });
  state = stateModule.deviceReducer(state, {
    type: "deviceUpdated",
    deviceId: added.id,
    at: "2026-07-19T12:01:00.000Z",
  });

  const changed = state.devices.find((device) => device.id === added.id);
  assert.equal(changed.assignedPlayerId, "p2");
  assert.equal(changed.name, "Lebo Match Unit");
  assert.equal(changed.connectionStatus, "connected");
  assert.equal(changed.lastSyncedAt, "2026-07-19T12:00:00.000Z");
  assert.equal(changed.firmwareVersion, changed.availableFirmwareVersion);
  assert.equal(
    changed.activity.find((entry) => entry.kind === "connected")?.label,
    "Demo connection connected — no hardware contacted",
  );
  assert.equal(
    changed.activity.find((entry) => entry.kind === "synced")?.label,
    "Demo sync completed — no hardware contacted",
  );
  assert.equal(
    changed.activity.find((entry) => entry.kind === "updated")?.label,
    "Demo firmware update completed — no hardware contacted",
  );

  state = stateModule.deviceReducer(state, {
    type: "deviceUnlinked",
    deviceId: added.id,
  });
  assert.equal(state.devices.some((device) => device.id === added.id), false);
});

test("registered discoveries cannot be registered twice", () => {
  const state = stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES);
  const nextState = stateModule.deviceReducer(state, {
    type: "deviceAdded",
    discoveryId: "nearby-1",
    name: "Duplicate tracker",
    role: "coach",
  });

  assert.equal(nextState, state);
});

test("session clear removes device state", () => {
  const state = stateModule.deviceReducer(stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES), {
    type: "sessionCleared",
  });
  assert.deepEqual(state.devices, []);
  assert.deepEqual(state.discoveredDevices, []);
  assert.deepEqual(state.players, []);
});

test("Hub priority selects one truthful next action from current device state", () => {
  const base = stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES);

  assert.deepEqual(
    stateModule.selectDeviceHubPriority(
      { ...base, devices: [] },
      "coach",
    ),
    { kind: "add", label: "Add device", deviceCount: 0 },
  );
  assert.deepEqual(stateModule.selectDeviceHubPriority(base, "coach"), {
    kind: "update",
    label: "Update 1 tracker",
    deviceCount: 1,
  });

  const current = {
    ...base,
    devices: base.devices.map((device) => ({
      ...device,
      availableFirmwareVersion: undefined,
    })),
  };
  assert.deepEqual(stateModule.selectDeviceHubPriority(current, "player"), {
    kind: "sync",
    label: "Sync 1 tracker",
    deviceCount: 1,
  });

  const disconnected = {
    ...current,
    devices: current.devices.map((device) => ({
      ...device,
      connectionStatus: "disconnected",
    })),
  };
  assert.deepEqual(
    stateModule.selectDeviceHubPriority(disconnected, "player"),
    {
      kind: "review",
      label: "Review tracker statuses",
      deviceCount: 2,
    },
  );

  assert.deepEqual(
    stateModule.selectDeviceHubPriority(
      {
        ...current,
        activeOperation: {
          kind: "sync-all",
          deviceIds: ["device-1"],
          status: "running",
          message: "Demo operation in progress — no hardware was contacted.",
        },
      },
      "player",
    ),
    { kind: "busy", label: "Syncing Demo devices", deviceCount: 1 },
  );
});

test("first pairing registers the current serial and repeated pairing returns an explicit failure", () => {
  let state = stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES);
  const input = {
    discoveryId: "nearby-2",
    name: "Training tracker",
    role: "coach",
  };

  const firstResult = stateModule.getDeviceAddResult(state, input);
  assert.deepEqual(firstResult, {
    ok: true,
    deviceId: "registered-nearby-2",
  });

  state = stateModule.deviceReducer(state, { type: "deviceAdded", ...input });
  assert.equal(
    stateModule
      .selectDiscoveredDevices(state)
      .find(({ id }) => id === input.discoveryId).registered,
    true,
  );
  assert.deepEqual(stateModule.getDeviceAddResult(state, input), {
    ok: false,
    reason: "already-registered",
  });
});

test("capacity, warranty, and name validation expose user-facing semantics", () => {
  assert.ok(stateModule);
  const state = stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES);
  assert.equal(stateModule.getRemainingSessionSlots(state.devices[0]), 12);
  assert.equal(
    stateModule.getWarrantyStatus(
      "2027-04-30T00:00:00.000Z",
      new Date("2026-07-19T00:00:00.000Z"),
    ),
    "active",
  );
  assert.equal(
    stateModule.getWarrantyStatus(
      "2026-08-01T00:00:00.000Z",
      new Date("2026-07-19T00:00:00.000Z"),
    ),
    "expiring-soon",
  );
  assert.equal(
    stateModule.getWarrantyStatus(
      "2026-01-01T00:00:00.000Z",
      new Date("2026-07-19T00:00:00.000Z"),
    ),
    "expired",
  );
  assert.equal(stateModule.validateDeviceName("   "), "Enter a device name");
  assert.equal(
    stateModule.validateDeviceName("x".repeat(41)),
    "Use 40 characters or fewer",
  );
  assert.equal(stateModule.validateDeviceName("Training Unit 4"), undefined);
});

test("capacity and battery thresholds clamp at user-facing boundaries", () => {
  assert.ok(stateModule);
  const state = stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES);
  const overfull = {
    ...state.devices[0],
    sessionSlotsUsed: 21,
    sessionSlotsTotal: 20,
  };

  assert.equal(stateModule.getRemainingSessionSlots(overfull), 0);
  assert.equal(
    stateModule.getRemainingSessionSlots({
      ...state.devices[0],
      sessionSlotsUsed: -5,
      sessionSlotsTotal: 20,
    }),
    20,
  );
  assert.equal(
    stateModule.getRemainingSessionSlots({
      ...state.devices[0],
      sessionSlotsUsed: -1,
      sessionSlotsTotal: 0,
    }),
    0,
  );
  assert.equal(
    stateModule.getRemainingSessionSlots({
      ...state.devices[0],
      sessionSlotsUsed: 0,
      sessionSlotsTotal: -1,
    }),
    0,
  );
  assert.equal(stateModule.clampBatteryPercent(-1), 0);
  assert.equal(stateModule.clampBatteryPercent(101), 100);
  assert.equal(stateModule.getBatteryLevel(20), "warning");
  assert.equal(stateModule.getBatteryLevel(10), "critical");
});

test("bulk selectors include only eligible devices", () => {
  const state = stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES);
  assert.deepEqual(
    stateModule.selectSyncEligibleIds(state, "coach"),
    ["device-1", "device-3"],
  );
  assert.deepEqual(
    stateModule.selectUpdateEligibleIds(state, "coach"),
    ["device-1"],
  );
});

test("bulk updates change only connected update-eligible visible devices", () => {
  const updatedAt = "2026-07-20T12:00:00.000Z";
  const state = stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES);
  const visibleIds = stateModule.selectUpdateEligibleIds(state, "coach");
  const nextState = visibleIds.reduce(
    (current, deviceId) =>
      stateModule.deviceReducer(current, {
        type: "deviceUpdated",
        deviceId,
        at: updatedAt,
      }),
    state,
  );

  assert.deepEqual(visibleIds, ["device-1"]);
  assert.equal(
    nextState.devices.find((device) => device.id === "device-1").firmwareVersion,
    "v1.5.0",
  );
  assert.equal(
    nextState.devices.find((device) => device.id === "device-4").firmwareVersion,
    "v1.4.2",
  );
  assert.equal(
    nextState.devices.find((device) => device.id === "device-1").activity[0].occurredAt,
    updatedAt,
  );
});

test("player additions use personal account ownership and unknown unlinks preserve state", () => {
  const registeredAt = "2026-07-19T09:00:00.000Z";
  const state = stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES);
  const addedState = stateModule.deviceReducer(state, {
    type: "deviceAdded",
    discoveryId: "nearby-2",
    name: "Personal tracker",
    role: "player",
    playerId: "p4",
  });
  const added = addedState.devices.at(-1);
  const unlinkedState = stateModule.deviceReducer(addedState, {
    type: "deviceUnlinked",
    deviceId: "missing-device",
  });

  assert.equal(added.ownerPlayerId, fixtures.ACTIVE_PLAYER_ID);
  assert.equal(added.assignedPlayerId, fixtures.ACTIVE_PLAYER_ID);
  assert.equal(added.organisationId, fixtures.PERSONAL_ACCOUNT_ID);
  assert.equal(added.registeredAt, registeredAt);
  assert.equal(unlinkedState, addedState);
});

test("player context exposes no roster and cannot assign even an owned tracker", () => {
  const state = stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES);
  assert.equal(stateModule.selectRolePlayers(state, "coach").length, 4);
  assert.deepEqual(stateModule.selectRolePlayers(state, "player"), []);

  const nextState = stateModule.deviceReducer(state, {
    type: "deviceAssigned",
    deviceId: "device-1",
    playerId: "p3",
    role: "player",
  });
  assert.equal(nextState, state);
});

test("assignment labels distinguish missing roster players from unassigned trackers", () => {
  const state = stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES);
  const assigned = state.devices.find(({ id }) => id === "device-2");
  const unassigned = state.devices.find(({ id }) => id === "device-4");

  assert.equal(
    stateModule.getAssignmentLabel(assigned, state.players),
    "L. Adams",
  );
  assert.equal(
    stateModule.getAssignmentLabel(
      { ...assigned, assignedPlayerId: "missing-player" },
      state.players,
    ),
    "Player unavailable",
  );
  assert.equal(
    stateModule.getAssignmentLabel(unassigned, state.players),
    "Unassigned",
  );
});

test("row operation labels expose syncing and updating only for targeted running devices", () => {
  const runningSync = {
    kind: "sync-all",
    deviceIds: ["device-1", "device-3"],
    status: "running",
    message: "Demo operation in progress",
  };
  const runningUpdate = {
    ...runningSync,
    kind: "update",
    deviceIds: ["device-1"],
  };

  assert.equal(
    stateModule.getDeviceOperationLabel("device-1", runningSync),
    "Syncing",
  );
  assert.equal(
    stateModule.getDeviceOperationLabel("device-1", runningUpdate),
    "Updating",
  );
  assert.equal(
    stateModule.getDeviceOperationLabel("device-2", runningSync),
    undefined,
  );
  assert.equal(
    stateModule.getDeviceOperationLabel("device-1", {
      ...runningSync,
      status: "succeeded",
    }),
    undefined,
  );
});

test("row attention semantics distinguish critical battery and full storage", () => {
  const state = stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES);
  const healthy = state.devices.find(({ id }) => id === "device-3");
  const critical = state.devices.find(({ id }) => id === "device-4");

  assert.equal(
    stateModule.getDeviceAttentionReason(critical),
    "Critical battery",
  );
  assert.equal(
    stateModule.getDeviceAttentionReason({
      ...healthy,
      sessionSlotsUsed: healthy.sessionSlotsTotal,
    }),
    "Storage full",
  );
  assert.equal(stateModule.getDeviceAttentionReason(healthy), undefined);
});

test("disconnecting updates shared device state with truthful activity", () => {
  let state = stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES);
  state = stateModule.deviceReducer(state, {
    type: "connectionChanged",
    deviceId: "device-1",
    status: "disconnected",
    at: "2026-07-20T09:00:00.000Z",
  });

  const device = state.devices.find(({ id }) => id === "device-1");
  assert.equal(device.connectionStatus, "disconnected");
  assert.equal(
    device.activity[0].label,
    "Demo connection disconnected — no hardware contacted",
  );
});

test("disconnect then reconnect activity uses unique completion times in newest-first order", () => {
  let state = stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES);
  const disconnectedAt = "2026-07-20T10:00:00.000Z";
  const reconnectedAt = "2026-07-20T10:01:00.000Z";

  state = stateModule.deviceReducer(state, {
    type: "connectionChanged",
    deviceId: "device-1",
    status: "disconnected",
    at: disconnectedAt,
  });
  state = stateModule.deviceReducer(state, {
    type: "connectionChanged",
    deviceId: "device-1",
    status: "connected",
    at: reconnectedAt,
  });

  const connectionActivity = state.devices
    .find(({ id }) => id === "device-1")
    .activity.filter(({ kind }) => kind === "connected");
  assert.deepEqual(
    connectionActivity.slice(0, 2).map(({ occurredAt }) => occurredAt),
    [reconnectedAt, disconnectedAt],
  );
  assert.equal(new Set(connectionActivity.map(({ id }) => id)).size, 2);
});

test("repeated rename and assignment activity keeps unique keys", () => {
  let state = stateModule.createInitialDeviceState(fixtures.FIXTURE_REGISTERED_DEVICES);
  for (const name of ["First name", "Second name"]) {
    state = stateModule.deviceReducer(state, {
      type: "deviceRenamed",
      deviceId: "device-1",
      name,
    });
  }
  for (const playerId of ["p2", "p3"]) {
    state = stateModule.deviceReducer(state, {
      type: "deviceAssigned",
      deviceId: "device-1",
      playerId,
      role: "coach",
    });
  }

  const ids = state.devices
    .find(({ id }) => id === "device-1")
    .activity.map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
});
