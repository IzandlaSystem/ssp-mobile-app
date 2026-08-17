# SSP Live Device Claim API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an authenticated, app-scoped SSP-S1 claim API with friendly names, Player inventory, Coach assignment, safe rename, and ownership-aware unpairing.

**Architecture:** Extend the existing Hono `/devices` router in `/Users/nduzi/Documents/IzandlaSystems/SSP-API`. The API hashes the app instance plus phone BLE identifier with Web Crypto, stores only the hash, and uses the existing `devices`, `pairing_states`, and `device_assignments` tables. The mobile app remains the BLE verifier; the API remains authoritative for tenant scope, ownership, assignment, and idempotency.

**Tech Stack:** TypeScript, Hono, Zod, Supabase Postgres, Web Crypto, Vitest

## Global Constraints

- Work from `/Users/nduzi/Documents/IzandlaSystems/SSP-API`.
- Preserve the existing dirty worktree, especially current firmware route, documentation, generated type, and test changes.
- Before each edit, inspect `git diff --` for every file named in that task; after each task, stage only owned hunks with `git add -p` when a target contains unrelated work.
- Do not change SSP-S1 firmware or the `SportTracker` advertised name.
- Do not persist a raw phone BLE identifier in Postgres, logs, responses, or error payloads.
- Derive the organisation from authenticated caller context; never accept `organisation_id` in the claim body.
- Treat `APP-...` as an app-scoped inventory identifier, never as a hardware serial.
- Keep Player inventory account-scoped and Coach assignment organisation-scoped.
- Report unit tests, migration verification, deployment, and real-device BLE proof as separate gates.
- Add no runtime dependency.

---

## File Structure

**Create**

- `supabase/migrations/20260817193000_app_scoped_device_claims.sql`: adds friendly-name and hashed BLE-key columns plus active-pairing indexes.
- `src/lib/device-claim.ts`: hashes app-scoped BLE identifiers and creates `APP-` inventory identifiers.
- `test/device-claim.test.ts`: verifies deterministic hashing and generated identifier shape.

**Modify**

- `src/lib/database.types.ts`: adds `display_name` and `ble_device_key_hash` to generated table shapes.
- `src/schemas/device.ts`: adds claim and rename request schemas.
- `src/routes/devices.ts`: adds `/mine`, `/claim`, and rename routes; hardens assignment and unpair authorization.
- `test/roles-and-schemas.test.ts`: covers claim and rename validation.
- `test/app.test.ts`: covers claim, list, role scope, idempotency, cleanup, rename, assignment, and unpair behavior.
- `docs/routes/devices.md`: documents request, response, role, and app-scoped identity semantics.
- `docs/database.md`: documents the two new columns and indexes.
- `docs/api-reference.md`: lists the new endpoints.

### Task 1: Persist only an app-scoped BLE fingerprint

**Files:**

- Create: `supabase/migrations/20260817193000_app_scoped_device_claims.sql`
- Create: `src/lib/device-claim.ts`
- Create: `test/device-claim.test.ts`
- Modify: `src/lib/database.types.ts:502-560`
- Modify: `src/lib/database.types.ts:887-930`

**Interfaces:**

- Produces: `hashBleDeviceKey(appInstanceId: string, bleDeviceId: string): Promise<string>`.
- Produces: `createAppScopedInventoryId(): string`.
- Produces: `devices.display_name: string | null`.
- Produces: `pairing_states.ble_device_key_hash: string | null`.

- [ ] **Step 1: Write the failing fingerprint tests**

Create `test/device-claim.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  createAppScopedInventoryId,
  hashBleDeviceKey,
} from '../src/lib/device-claim.ts';

describe('app-scoped device identity', () => {
  it('hashes the app instance and BLE identifier deterministically', async () => {
    const first = await hashBleDeviceKey('app-1', 'AA:BB:CC:DD:EE:FF');
    const second = await hashBleDeviceKey('app-1', 'AA:BB:CC:DD:EE:FF');
    const otherInstall = await hashBleDeviceKey('app-2', 'AA:BB:CC:DD:EE:FF');

    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(second).toBe(first);
    expect(otherInstall).not.toBe(first);
    expect(first).not.toContain('AA:BB');
  });

  it('creates an explicitly app-scoped inventory identifier', () => {
    expect(createAppScopedInventoryId()).toMatch(
      /^APP-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });
});
```

- [ ] **Step 2: Run the focused test and verify RED**

Run: `npm test -- --run test/device-claim.test.ts`

Expected: FAIL because `src/lib/device-claim.ts` does not exist.

- [ ] **Step 3: Add the migration**

Create `supabase/migrations/20260817193000_app_scoped_device_claims.sql`:

```sql
alter table public.devices
  add column if not exists display_name text;

alter table public.devices
  drop constraint if exists devices_display_name_length;

alter table public.devices
  add constraint devices_display_name_length
  check (
    display_name is null
    or char_length(btrim(display_name)) between 1 and 100
  );

alter table public.pairing_states
  add column if not exists ble_device_key_hash text;

alter table public.pairing_states
  drop constraint if exists pairing_states_ble_key_hash_format;

alter table public.pairing_states
  add constraint pairing_states_ble_key_hash_format
  check (
    ble_device_key_hash is null
    or ble_device_key_hash ~ '^[0-9a-f]{64}$'
  );

create unique index if not exists pairing_states_active_ble_key_idx
  on public.pairing_states (ble_device_key_hash)
  where revoked_at is null and ble_device_key_hash is not null;

create index if not exists pairing_states_user_active_idx
  on public.pairing_states (paired_user_id, device_id)
  where revoked_at is null;

comment on column public.devices.display_name is
  'User-facing nickname. This is not the BLE advertised name.';

comment on column public.pairing_states.ble_device_key_hash is
  'SHA-256 of app_instance_id plus the phone-scoped BLE identifier. Raw BLE identifiers are not stored.';
```

- [ ] **Step 4: Implement the helper with platform-native Web Crypto**

Create `src/lib/device-claim.ts`:

```ts
const encoder = new TextEncoder();

export async function hashBleDeviceKey(
  appInstanceId: string,
  bleDeviceId: string
): Promise<string> {
  const bytes = encoder.encode(`${appInstanceId}\u0000${bleDeviceId}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('');
}

export function createAppScopedInventoryId(): string {
  return `APP-${crypto.randomUUID()}`;
}
```

- [ ] **Step 5: Update database table types**

Add `display_name` to `devices.Row`, `devices.Insert`, and `devices.Update`:

```ts
display_name: string | null
```

```ts
display_name?: string | null
```

Add `ble_device_key_hash` to `pairing_states.Row`, `pairing_states.Insert`, and `pairing_states.Update` with the same required-row and optional-write shapes.

- [ ] **Step 6: Run focused tests and typecheck**

Run: `npm test -- --run test/device-claim.test.ts && npm run typecheck`

Expected: PASS with two fingerprint tests and zero TypeScript diagnostics.

- [ ] **Step 7: Verify the migration against the linked development database**

Run: `npx supabase db lint --linked --fail-on error`

Expected: exit 0 with no migration lint errors. This is migration validation, not deployment.

- [ ] **Step 8: Commit only Task 1 hunks**

```bash
git add supabase/migrations/20260817193000_app_scoped_device_claims.sql src/lib/device-claim.ts test/device-claim.test.ts
git add -p src/lib/database.types.ts
git diff --cached --check
git commit -m "feat: add app-scoped device identity"
```

### Task 2: Validate the claim and rename contracts

**Files:**

- Modify: `src/schemas/device.ts:1-50`
- Modify: `test/roles-and-schemas.test.ts:13-74`

**Interfaces:**

- Produces: `claimDevice` and `ClaimDevice`.
- Produces: `renameDevice` and `RenameDevice`.
- Consumes: the `SportTracker` firmware contract from the approved design.

- [ ] **Step 1: Write failing schema assertions**

Update the device import in `test/roles-and-schemas.test.ts`:

```ts
import {
  claimDevice,
  pairDevice,
  renameDevice,
  updateDevice,
} from '../src/schemas/device.ts';
```

Add this test:

```ts
it('validates app-scoped claims and friendly names', () => {
  expect(
    claimDevice.parse({
      app_instance_id: 'app-1',
      ble_device_id: 'phone-ble-id',
      display_name: '  Match tracker  ',
      ble_device_name: 'SportTracker',
    }).display_name
  ).toBe('Match tracker');

  expect(
    claimDevice.safeParse({
      app_instance_id: 'app-1',
      ble_device_id: 'phone-ble-id',
      display_name: 'Tracker',
      ble_device_name: 'OtherDevice',
    }).success
  ).toBe(false);
  expect(renameDevice.safeParse({ display_name: '   ' }).success).toBe(false);
  expect(renameDevice.parse({ display_name: '  Away kit  ' })).toEqual({
    display_name: 'Away kit',
  });
});
```

- [ ] **Step 2: Run the schema test and verify RED**

Run: `npm test -- --run test/roles-and-schemas.test.ts`

Expected: FAIL because `claimDevice` and `renameDevice` are not exported.

- [ ] **Step 3: Add the minimal Zod schemas**

Append to `src/schemas/device.ts`:

```ts
const friendlyName = z.string().trim().min(1).max(100);

export const claimDevice = z.object({
  app_instance_id: z.string().min(1).max(200),
  ble_device_id: z.string().min(1).max(200),
  display_name: friendlyName,
  ble_device_name: z.literal('SportTracker'),
  assign_to_athlete_id: uuid.optional(),
});

export type ClaimDevice = z.infer<typeof claimDevice>;

export const renameDevice = z.object({
  display_name: friendlyName,
});

export type RenameDevice = z.infer<typeof renameDevice>;
```

- [ ] **Step 4: Run focused tests and typecheck**

Run: `npm test -- --run test/roles-and-schemas.test.ts && npm run typecheck`

Expected: PASS with the new contract test and zero TypeScript diagnostics.

- [ ] **Step 5: Commit only Task 2 hunks**

```bash
git add -p src/schemas/device.ts test/roles-and-schemas.test.ts
git diff --cached --check
git commit -m "feat: validate live device claims"
```

### Task 3: Add Player inventory and idempotent claiming

**Files:**

- Modify: `src/routes/devices.ts:1-210`
- Modify: `test/app.test.ts:1-626`

**Interfaces:**

- Consumes: `claimDevice`, `hashBleDeviceKey`, and `createAppScopedInventoryId`.
- Produces: `GET /devices/mine -> { devices: Device[] }`.
- Produces: `POST /devices/claim -> { device, pairing, assignment, reused }`.

- [ ] **Step 1: Make the helper deterministic in route tests**

Add before importing `app` in `test/app.test.ts`:

```ts
vi.mock('../src/lib/device-claim.ts', () => ({
  hashBleDeviceKey: vi.fn(async () => 'a'.repeat(64)),
  createAppScopedInventoryId: vi.fn(
    () => 'APP-00000000-0000-4000-8000-000000000011'
  ),
}));
```

- [ ] **Step 2: Write failing Player inventory tests**

Add inside `describe('devices')`:

```ts
it('lists only the authenticated Player device IDs', async () => {
  queueDb('athletes', { data: { id: ATHLETE_ID } });
  queueDb('pairing_states', { data: [{ device_id: DEVICE_ID }] });
  queueDb('device_assignments', { data: [] });
  queueDb('devices', {
    data: [{ id: DEVICE_ID, display_name: 'My tracker' }],
  });

  const json = await expectJson('/devices/mine', 200, 'GET', undefined, {
    'x-test-roles': 'athlete',
  });
  expect(json.devices).toEqual([
    expect.objectContaining({ id: DEVICE_ID, display_name: 'My tracker' }),
  ]);
});

it('returns an empty Player inventory without querying all organisation devices', async () => {
  queueDb('athletes', { data: { id: ATHLETE_ID } });
  queueDb('pairing_states', { data: [] });
  queueDb('device_assignments', { data: [] });

  expect(
    await expectJson('/devices/mine', 200, 'GET', undefined, {
      'x-test-roles': 'athlete',
    })
  ).toEqual({ devices: [] });
  expect(dbCalls.some((call) => call.table === 'devices')).toBe(false);
});
```

- [ ] **Step 3: Write failing new-claim and duplicate-claim tests**

Add:

```ts
it('creates one app-scoped device and pairing after a valid Player claim', async () => {
  queueDb('pairing_states', { data: null }, { data: { id: 'pairing-1' } });
  queueDb('devices', {
    data: {
      id: DEVICE_ID,
      organisation_id: ORG_ID,
      serial_number: 'APP-00000000-0000-4000-8000-000000000011',
      display_name: 'Training tracker',
    },
  });

  const json = await expectJson('/devices/claim', 201, 'POST', {
    app_instance_id: 'app-1',
    ble_device_id: 'phone-ble-id',
    display_name: 'Training tracker',
    ble_device_name: 'SportTracker',
  }, { 'x-test-roles': 'athlete' });

  expect(json).toMatchObject({
    device: { id: DEVICE_ID, display_name: 'Training tracker' },
    pairing: { id: 'pairing-1' },
    assignment: null,
    reused: false,
  });
  expect(
    dbCalls.some(
      (call) =>
        call.table === 'pairing_states' &&
        call.method === 'insert' &&
        JSON.stringify(call.args[0]).includes('phone-ble-id')
    )
  ).toBe(false);
});

it('reuses an active same-install claim', async () => {
  queueDb('pairing_states', {
    data: { id: 'pairing-1', device_id: DEVICE_ID },
  });
  queueDb('devices', {
    data: { id: DEVICE_ID, display_name: 'Renamed tracker' },
  });

  const json = await expectJson('/devices/claim', 200, 'POST', {
    app_instance_id: 'app-1',
    ble_device_id: 'phone-ble-id',
    display_name: 'Renamed tracker',
    ble_device_name: 'SportTracker',
  }, { 'x-test-roles': 'athlete' });

  expect(json).toMatchObject({ reused: true, pairing: { id: 'pairing-1' } });
  expect(
    dbCalls.filter(
      (call) => call.table === 'pairing_states' && call.method === 'insert'
    )
  ).toHaveLength(0);
});

it('removes a newly created device when pairing persistence fails', async () => {
  queueDb('pairing_states',
    { data: null },
    { data: null, error: { message: 'pairing insert failed' } },
  );
  queueDb('devices',
    { data: { id: DEVICE_ID, organisation_id: ORG_ID } },
    { data: null, error: null },
  );

  expect(
    await expectJson('/devices/claim', 500, 'POST', {
      app_instance_id: 'app-1',
      ble_device_id: 'phone-ble-id',
      display_name: 'Training tracker',
      ble_device_name: 'SportTracker',
    }, { 'x-test-roles': 'athlete' })
  ).toMatchObject({ error: 'pairing insert failed' });
  expect(
    dbCalls.some(
      (call) => call.table === 'devices' && call.method === 'delete'
    )
  ).toBe(true);
});
```

- [ ] **Step 4: Run route tests and verify RED**

Run: `npm test -- --run test/app.test.ts -t "authenticated Player|Player inventory|app-scoped|same-install|pairing persistence"`

Expected: FAIL with 404 responses for `/devices/mine` and `/devices/claim`.

- [ ] **Step 5: Add static routes before `/:id`**

Update the imports in `src/routes/devices.ts`:

```ts
import {
  assignDevice,
  claimDevice,
  createDevice,
  pairDevice,
  renameDevice,
  updateDevice,
} from '../schemas/device.js';
import {
  createAppScopedInventoryId,
  hashBleDeviceKey,
} from '../lib/device-claim.js';
```

Add `GET /mine` before the dynamic detail route:

```ts
const devicesRoute2 = devicesRoute1.get(
  '/mine',
  requireRoles('athlete', 'coach', 'organisation_admin', 'ssp_super_admin'),
  async (c) => {
    const user = c.get('user') as AuthUser;
    const { data: athlete } = await db()
      .from('athletes')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();
    const { data: pairings } = await db()
      .from('pairing_states')
      .select('device_id')
      .eq('paired_user_id', user.id)
      .is('revoked_at', null);
    const assignments = athlete?.id
      ? (
          await db()
            .from('device_assignments')
            .select('device_id')
            .eq('athlete_id', athlete.id)
            .is('unassigned_at', null)
        ).data ?? []
      : [];
    const ids = Array.from(
      new Set([
        ...(pairings ?? []).map((row) => row.device_id),
        ...assignments.map((row) => row.device_id),
      ].filter((id): id is string => Boolean(id)))
    );
    if (ids.length === 0) return c.json({ devices: [] });
    const { data, error } = await db()
      .from('devices')
      .select('*, device_assignments(*), pairing_states(*)')
      .in('id', ids);
    if (error) return c.json({ error: error.message }, 500);
    return c.json({ devices: data ?? [] });
  }
);
```

- [ ] **Step 6: Add the minimal claim route**

Chain `POST /claim` after `/mine` and before `/:id`:

```ts
const devicesRoute3 = devicesRoute2.post(
  '/claim',
  requireRoles('athlete', 'coach', 'organisation_admin', 'ssp_super_admin'),
  zValidator('json', claimDevice),
  async (c) => {
    const user = c.get('user') as AuthUser;
    const ctx = await loadCallerContext(user);
    const organisationId = ctx.primaryOrganisationId;
    if (!organisationId) {
      return c.json({ error: 'No organisation is available for this account' }, 409);
    }
    const body = c.req.valid('json');
    const bleDeviceKeyHash = await hashBleDeviceKey(
      body.app_instance_id,
      body.ble_device_id
    );
    const { data: existingPairing } = await db()
      .from('pairing_states')
      .select('*')
      .eq('ble_device_key_hash', bleDeviceKeyHash)
      .is('revoked_at', null)
      .maybeSingle();

    if (existingPairing) {
      if (existingPairing.paired_user_id !== user.id) {
        return c.json({ error: 'This tracker is paired to another account' }, 409);
      }
      const { data: existingDevice, error } = await db()
        .from('devices')
        .update({ display_name: body.display_name })
        .eq('id', existingPairing.device_id)
        .select()
        .single();
      if (error) return c.json({ error: error.message }, 500);
      return c.json({
        device: existingDevice,
        pairing: existingPairing,
        assignment: null,
        reused: true,
      });
    }

    const { data: device, error: deviceError } = await db()
      .from('devices')
      .insert({
        organisation_id: organisationId,
        serial_number: createAppScopedInventoryId(),
        display_name: body.display_name,
        hardware_model: 'SSP-S1',
        ble_device_name: body.ble_device_name,
        status: 'paired',
      })
      .select()
      .single();
    if (deviceError) return c.json({ error: deviceError.message }, 500);

    const { data: pairing, error: pairingError } = await db()
      .from('pairing_states')
      .insert({
        device_id: device.id,
        paired_user_id: user.id,
        organisation_id: organisationId,
        app_instance_id: body.app_instance_id,
        ble_device_key_hash: bleDeviceKeyHash,
        encryption_required: true,
        bond_status: 'bonded',
      })
      .select()
      .single();
    if (pairingError) {
      await db().from('devices').delete().eq('id', device.id);
      return c.json({ error: pairingError.message }, 500);
    }

    return c.json({ device, pairing, assignment: null, reused: false }, 201);
  }
);
```

Renumber the existing chain exactly as follows so Hono keeps the complete typed route surface:

```text
devicesRoute1  GET    /
devicesRoute2  GET    /mine
devicesRoute3  POST   /claim
devicesRoute4  GET    /:id
devicesRoute5  POST   /
devicesRoute6  PATCH  /:id
devicesRoute7  POST   /:id/pair
devicesRoute8  POST   /:id/unpair
devicesRoute9  POST   /:id/assign
devicesRoute10 DELETE /:id/assign
devicesRoute11 GET    /:id/firmware-update
devices        POST   /:id/firmware-update/status, chained from devicesRoute11
```

- [ ] **Step 7: Run focused route tests**

Run: `npm test -- --run test/app.test.ts -t "authenticated Player|Player inventory|app-scoped|same-install|pairing persistence"`

Expected: PASS for Player inventory, empty inventory, new claim, and duplicate claim.

- [ ] **Step 8: Run typecheck and the complete device test group**

Run: `npm run typecheck && npm test -- --run test/app.test.ts -t devices`

Expected: PASS with zero TypeScript diagnostics and all existing firmware-device tests preserved.

- [ ] **Step 9: Commit only Task 3 hunks**

```bash
git add -p src/routes/devices.ts test/app.test.ts
git diff --cached --check
git commit -m "feat: claim app-scoped SSP devices"
```

### Task 4: Enforce Coach assignment and Player ownership

**Files:**

- Modify: `src/routes/devices.ts`
- Modify: `test/app.test.ts`

**Interfaces:**

- Produces: `PATCH /devices/:id/name`.
- Hardens: `POST /devices/:id/assign`, `DELETE /devices/:id/assign`, and `POST /devices/:id/unpair`.
- Extends: `POST /devices/claim` with optional `assign_to_athlete_id`.

- [ ] **Step 1: Write failing authorization tests**

Add tests that use the current request helper and queue exact table results:

```ts
it('allows a Coach to claim and assign only within the same organisation', async () => {
  queueDb('pairing_states', { data: null }, { data: { id: 'pairing-1' } });
  queueDb('organisation_memberships', { data: { athlete_id: ATHLETE_ID } });
  queueDb('devices', { data: { id: DEVICE_ID, organisation_id: ORG_ID } });
  queueDb('device_assignments', { data: { id: 'assignment-1' } });

  const json = await expectJson('/devices/claim', 201, 'POST', {
    app_instance_id: 'app-1',
    ble_device_id: 'phone-ble-id',
    display_name: 'Squad tracker',
    ble_device_name: 'SportTracker',
    assign_to_athlete_id: ATHLETE_ID,
  }, { 'x-test-roles': 'coach' });
  expect(json).toMatchObject({ assignment: { id: 'assignment-1' } });
});

it('rejects Player assignment and cross-organisation Coach assignment', async () => {
  queueDb('pairing_states', { data: null });
  expect(
    await expectJson('/devices/claim', 403, 'POST', {
      app_instance_id: 'app-1',
      ble_device_id: 'phone-ble-id',
      display_name: 'Tracker',
      ble_device_name: 'SportTracker',
      assign_to_athlete_id: ATHLETE_ID,
    }, { 'x-test-roles': 'athlete' })
  ).toMatchObject({ error: 'Forbidden' });

  queueDb('pairing_states', { data: null });
  queueDb('organisation_memberships', { data: null });
  expect(
    await expectJson('/devices/claim', 403, 'POST', {
      app_instance_id: 'app-1',
      ble_device_id: 'other-phone-id',
      display_name: 'Tracker',
      ble_device_name: 'SportTracker',
      assign_to_athlete_id: ATHLETE_ID,
    }, { 'x-test-roles': 'coach' })
  ).toMatchObject({ error: 'Forbidden' });
});

it('lets a Player rename and unpair only their own active pairing', async () => {
  queueDb('devices',
    { data: { id: DEVICE_ID, organisation_id: ORG_ID } },
    { data: { id: DEVICE_ID, display_name: 'Renamed' } },
    { data: { id: DEVICE_ID, organisation_id: ORG_ID } },
  );
  queueDb('pairing_states',
    { data: { id: 'pairing-1' } },
    { data: { id: 'pairing-1' } },
    { data: null },
  );

  expect(
    await expectJson(`/devices/${DEVICE_ID}/name`, 200, 'PATCH', {
      display_name: 'Renamed',
    }, { 'x-test-roles': 'athlete' })
  ).toMatchObject({ display_name: 'Renamed' });
  expect(
    await expectJson(`/devices/${DEVICE_ID}/unpair`, 200, 'POST', undefined, {
      'x-test-roles': 'athlete',
    })
  ).toEqual({ ok: true });
});

it('restores the same backend device after same-install unpair', async () => {
  queueDb('pairing_states',
    {
      data: {
        id: 'revoked-pairing',
        device_id: DEVICE_ID,
        paired_user_id: USER_ID,
        revoked_at: '2026-08-17T10:00:00.000Z',
      },
    },
    { data: { id: 'pairing-2', device_id: DEVICE_ID } },
  );
  queueDb('devices', {
    data: { id: DEVICE_ID, display_name: 'Restored tracker' },
  });

  const json = await expectJson('/devices/claim', 201, 'POST', {
    app_instance_id: 'app-1',
    ble_device_id: 'phone-ble-id',
    display_name: 'Restored tracker',
    ble_device_name: 'SportTracker',
  }, { 'x-test-roles': 'athlete' });
  expect(json).toMatchObject({
    device: { id: DEVICE_ID },
    pairing: { id: 'pairing-2', device_id: DEVICE_ID },
    reused: true,
  });
});
```

- [ ] **Step 2: Run the new authorization tests and verify RED**

Run: `npm test -- --run test/app.test.ts -t "Coach to claim|rejects Player|rename and unpair|restores the same"`

Expected: FAIL because Coach claim assignment and ownership-aware rename do not exist.

- [ ] **Step 3: Add a same-organisation athlete check**

Add this local helper near the top of `src/routes/devices.ts`:

```ts
async function athleteBelongsToOrganisation(
  athleteId: string,
  organisationId: string
): Promise<boolean> {
  const { data } = await db()
    .from('organisation_memberships')
    .select('athlete_id')
    .eq('organisation_id', organisationId)
    .eq('athlete_id', athleteId)
    .is('left_at', null)
    .maybeSingle();
  return data?.athlete_id === athleteId;
}
```

Update the claim fingerprint lookup to select the latest pairing, including revoked rows:

```ts
const { data: priorPairing } = await db()
  .from('pairing_states')
  .select('*')
  .eq('ble_device_key_hash', bleDeviceKeyHash)
  .order('created_at', { ascending: false })
  .limit(1)
  .maybeSingle();

if (priorPairing && !priorPairing.revoked_at) {
  if (priorPairing.paired_user_id !== user.id) {
    return c.json({ error: 'This tracker is paired to another account' }, 409);
  }
  const { data: device, error } = await db()
    .from('devices')
    .update({ display_name: body.display_name })
    .eq('id', priorPairing.device_id)
    .select()
    .single();
  if (error) return c.json({ error: error.message }, 500);
  return c.json({
    device,
    pairing: priorPairing,
    assignment: null,
    reused: true,
  });
}

if (priorPairing?.revoked_at && priorPairing.paired_user_id === user.id) {
  const { data: device, error: deviceError } = await db()
    .from('devices')
    .update({ display_name: body.display_name })
    .eq('id', priorPairing.device_id)
    .select()
    .single();
  if (deviceError) return c.json({ error: deviceError.message }, 500);
  const { data: pairing, error: pairingError } = await db()
    .from('pairing_states')
    .insert({
      device_id: priorPairing.device_id,
      paired_user_id: user.id,
      organisation_id: organisationId,
      app_instance_id: body.app_instance_id,
      ble_device_key_hash: bleDeviceKeyHash,
      encryption_required: true,
      bond_status: 'bonded',
    })
    .select()
    .single();
  if (pairingError) return c.json({ error: pairingError.message }, 500);
  return c.json({ device, pairing, assignment: null, reused: true }, 201);
}
```

If the latest row is revoked and belongs to a different user, continue through the new-device path. Do not expose the prior user's device or pairing.

- [ ] **Step 4: Validate optional assignment before creating a claim**

Inside the claim route, before inserting a device:

```ts
if (body.assign_to_athlete_id) {
  if (!user.roles.some((role) =>
    ['coach', 'organisation_admin', 'ssp_super_admin'].includes(role)
  )) {
    return c.json({ error: 'Forbidden' }, 403);
  }
  if (
    !(await athleteBelongsToOrganisation(
      body.assign_to_athlete_id,
      organisationId
    ))
  ) {
    return c.json({ error: 'Forbidden' }, 403);
  }
}
```

After pairing insertion:

```ts
let assignment = null;
if (body.assign_to_athlete_id) {
  const result = await db()
    .from('device_assignments')
    .insert({
      device_id: device.id,
      athlete_id: body.assign_to_athlete_id,
      organisation_id: organisationId,
      assigned_by_user_id: user.id,
    })
    .select()
    .single();
  if (result.error) {
    await db().from('pairing_states').delete().eq('id', pairing.id);
    await db().from('devices').delete().eq('id', device.id);
    return c.json({ error: result.error.message }, 500);
  }
  assignment = result.data;
}
return c.json({ device, pairing, assignment, reused: false }, 201);
```

Add this helper and use it from both claim paths and the existing assign route:

```ts
async function replaceActiveAssignment(input: {
  deviceId: string;
  athleteId: string;
  organisationId: string;
  assignedByUserId: string;
}) {
  await db()
    .from('device_assignments')
    .update({ unassigned_at: new Date().toISOString() })
    .eq('device_id', input.deviceId)
    .is('unassigned_at', null);
  return db()
    .from('device_assignments')
    .insert({
      device_id: input.deviceId,
      athlete_id: input.athleteId,
      organisation_id: input.organisationId,
      assigned_by_user_id: input.assignedByUserId,
    })
    .select()
    .single();
}
```

For a reused claim, call `replaceActiveAssignment` after updating the friendly name when `assign_to_athlete_id` is present, and return its `data` as `assignment`. For a new claim, replace the direct assignment insert shown above with the helper. Change the existing assign route gate to:

```ts
requireRoles('coach', 'organisation_admin', 'ssp_super_admin')
```

After loading and organisation-checking the device, validate `athleteBelongsToOrganisation`, then call:

```ts
const { data, error } = await replaceActiveAssignment({
  deviceId,
  athleteId: body.athlete_id,
  organisationId: device.organisation_id,
  assignedByUserId: user.id,
});
if (error) return c.json({ error: error.message }, 500);
return c.json(data, 201);
```

- [ ] **Step 5: Add ownership-aware rename**

Add a helper that permits Coach/admin organisation access or an active Player pairing:

```ts
async function canManageDevice(
  user: AuthUser,
  organisationId: string,
  deviceId: string
): Promise<boolean> {
  const ctx = await loadCallerContext(user);
  if (
    user.roles.some((role) =>
      ['coach', 'organisation_admin', 'ssp_super_admin'].includes(role)
    ) && hasOrgAccess(user.roles, ctx.primaryOrganisationId, organisationId)
  ) {
    return true;
  }
  const { data } = await db()
    .from('pairing_states')
    .select('id')
    .eq('device_id', deviceId)
    .eq('paired_user_id', user.id)
    .is('revoked_at', null)
    .maybeSingle();
  if (data) return true;
  const { data: athlete } = await db()
    .from('athletes')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!athlete?.id) return false;
  const { data: assignment } = await db()
    .from('device_assignments')
    .select('id')
    .eq('device_id', deviceId)
    .eq('athlete_id', athlete.id)
    .is('unassigned_at', null)
    .maybeSingle();
  return Boolean(assignment);
}
```

Add the route before firmware subroutes:

```ts
.patch('/:id/name', zValidator('json', renameDevice), async (c) => {
  const user = c.get('user') as AuthUser;
  const id = c.req.param('id');
  const { data: device } = await db()
    .from('devices')
    .select('id, organisation_id')
    .eq('id', id)
    .maybeSingle();
  if (!device) return c.json({ error: 'Device not found' }, 404);
  if (!(await canManageDevice(user, device.organisation_id, id))) {
    return c.json({ error: 'Forbidden' }, 403);
  }
  const { data, error } = await db()
    .from('devices')
    .update(c.req.valid('json'))
    .eq('id', id)
    .select()
    .single();
  if (error) return c.json({ error: error.message }, 500);
  return c.json(data);
})
```

Reuse `canManageDevice` in the existing `GET /:id` detail route and unpair route. Return 403 without selecting detail data or updating pairings when the caller lacks access. After adding rename, renumber the final chain exactly as follows:

```text
devicesRoute8  POST   /:id/unpair
devicesRoute9  PATCH  /:id/name
devicesRoute10 POST   /:id/assign
devicesRoute11 DELETE /:id/assign
devicesRoute12 GET    /:id/firmware-update
devices        POST   /:id/firmware-update/status, chained from devicesRoute12
```

- [ ] **Step 6: Include active assignments in Coach inventory**

Change the Coach list selection from `select('*')` to:

```ts
select('*, device_assignments(*), pairing_states(*)')
```

The client filters nested rows by `unassigned_at` and `revoked_at`, while the API remains responsible for organisation scope.

- [ ] **Step 7: Run focused and full API verification**

Run:

```bash
npm test -- --run test/app.test.ts -t devices
npm run typecheck
npm run build
npm test
```

Expected: all device tests and the complete suite pass; typecheck and build exit 0.

- [ ] **Step 8: Commit only Task 4 hunks**

```bash
git add -p src/routes/devices.ts test/app.test.ts
git diff --cached --check
git commit -m "feat: enforce live device ownership"
```

### Task 5: Document, migrate, deploy, and smoke-test the contract

**Files:**

- Modify: `docs/routes/devices.md`
- Modify: `docs/database.md`
- Modify: `docs/api-reference.md`
- Modify: `dist/index.js`
- Modify: `dist/index.d.ts`

**Interfaces:**

- Consumes: all API routes and schema fields from Tasks 1-4.
- Produces: a deployed API contract required by the mobile plan.

- [ ] **Step 1: Document the exact endpoint contract**

Add to `docs/routes/devices.md`:

```md
## Claim an app-scoped tracker

`POST /devices/claim`

The mobile app calls this only after connecting to `SportTracker`, discovering
the SSP service, and reading Device Status. The API stores a SHA-256 fingerprint
of the app instance and phone BLE identifier. It never stores or returns the raw
BLE identifier. A repeated claim from the same app installation is idempotent.

The generated `APP-...` inventory identifier is not a hardware serial number.
Changing phones or reinstalling the app requires pairing again.
```

Add these exact route summaries under the claim section:

```md
## My devices

`GET /devices/mine` returns only active pairings and assignments for the
authenticated Player. It never returns organisation inventory.

## Rename a device

`PATCH /devices/:id/name` accepts `{ "display_name": "Match tracker" }`.
A Player needs an active pairing or assignment; a Coach needs organisation
access.

## Assign and unpair

Coach assignment is limited to active organisation members. A Player may
unpair only a device actively paired or assigned to their account.
```

- [ ] **Step 2: Update database and API indexes**

In `docs/database.md`, add `display_name` to `devices` and `ble_device_key_hash` to `pairing_states`, explicitly noting that the hash is app-scoped. In `docs/api-reference.md`, list `/devices/mine`, `/devices/claim`, and `/devices/:id/name`.

- [ ] **Step 3: Run documentation and repository checks**

Run:

```bash
rg -n "POST /devices/claim|GET /devices/mine|PATCH /devices/:id/name|ble_device_key_hash|display_name" docs src
git diff --check
npm run typecheck
npm run build
npm test
```

Expected: every contract term appears in docs and source; all checks pass.

- [ ] **Step 4: Commit only documentation hunks**

```bash
git add -p docs/routes/devices.md docs/database.md docs/api-reference.md
git diff --cached --check
git commit -m "docs: publish live device claim contract"
```

- [ ] **Step 5: Preview and apply the migration to the intended non-production environment**

Run from an authenticated Supabase CLI session:

```bash
npx supabase link --project-ref xpnygnqdqoaqskjzaibd
npx supabase db push --linked --dry-run
npx supabase db push --linked
```

Expected: the dry run lists only `20260817193000_app_scoped_device_claims.sql`; the confirmed push applies it once. Record the target project and migration output. This changes external state and must be confirmed as the intended environment before execution.

- [ ] **Step 6: Regenerate database and published contract types**

Run:

```bash
npx supabase gen types typescript --project-id xpnygnqdqoaqskjzaibd > src/lib/database.types.ts
npm run typecheck
npm run build
git diff --check
```

Expected: generated `devices` and `pairing_states` shapes include the two new columns; `dist/index.js` and `dist/index.d.ts` reflect the new Hono routes; checks pass.

Commit only the generated contract changes:

```bash
git add -p src/lib/database.types.ts dist/index.js dist/index.d.ts
git diff --cached --check
git commit -m "build: publish live device claim contract"
```

- [ ] **Step 7: Deploy the API and smoke-test authenticated routes**

Run `npx vercel --prod`, capture the deployment URL, then run authenticated requests for:

```text
GET /health
GET /devices/mine
POST /devices/claim
PATCH /devices/:id/name
POST /devices/:id/unpair
```

Expected: health returns 200; authenticated routes return the documented status codes; the database contains a hash but no raw phone BLE identifier.

- [ ] **Step 8: Record the API gate**

Record these outcomes separately in the execution handoff:

```text
Source checks: PASS or FAIL
Migration lint: PASS or FAIL
Migration applied: target and timestamp, or NOT RUN
API deployed: URL and deployment ID, or NOT RUN
Authenticated smoke tests: PASS or FAIL, or NOT RUN
Real SSP-S1 BLE proof: NOT APPLICABLE to API-only phase
```

The mobile implementation plan may start only after the migration, deployed API, and authenticated claim smoke test pass.
