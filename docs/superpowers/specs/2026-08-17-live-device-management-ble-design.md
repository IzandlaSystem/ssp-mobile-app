# SSP Live Device Management BLE Design

**Date:** 2026-08-17

**Status:** Approved design, awaiting written-spec review

**Scope:** SSP Mobile App and SSP API integration for live BLE device management on Coach and Player flows

**Firmware scope:** No firmware changes

## Purpose

Replace the Device Management demo adapter with real SSP-S1 discovery, connection, pairing, persistence, and role-scoped backend data. Preserve the approved Device Hub, Add Device, and Device Details experience while making every device state truthful.

This design follows the current hardware constraint: every SSP-S1 advertises the same Bluetooth name, `SportTracker`, and exposes no serial number, QR code, claim code, or stable application-level device identifier.

## Approved product decisions

- Support both Coach and Player roles.
- Reuse the existing mobile BLE service and `TrackerProvider`.
- Keep SSP-S1 firmware unchanged.
- Keep the advertised BLE name as `SportTracker`.
- Let the user assign a friendly nickname after a successful BLE connection.
- Store the friendly nickname and ownership state in the backend.
- Store the phone-specific BLE identifier locally for reconnection.
- Treat the pairing as app-installation scoped.
- Require pairing again after changing phones or reinstalling the app.
- Do not present a phone-specific BLE identifier as a hardware serial number.

## Relationship to the Demo-only design

This design extends `docs/superpowers/specs/2026-07-19-device-management-ui-design.md`.

The following existing decisions remain valid:

- Shared feature screens with role-aware behavior.
- Device Hub, Add Device wizard, and Device Details routes.
- Coach organisation inventory and assignment controls.
- Player account-scoped inventory without assignment controls.
- Existing accessibility, navigation, responsive-layout, and visual-system requirements.
- Recoverable error states and explicit destructive-action confirmation.

This design supersedes the old Demo-only integration boundary. Demo notices, mock discovery, timed fake operations, mock inventory, and claims that no hardware was contacted must be removed from production Device Management.

## Goals

- Scan for nearby SSP-S1 trackers using native BLE.
- Verify a selected peripheral exposes the expected SSP service and readable Device Status characteristic.
- Create an authenticated backend device claim after verification.
- Persist a friendly nickname in the backend.
- Persist only the phone-specific reconnection mapping on the phone.
- Load role-scoped device inventory from the SSP API.
- Connect, disconnect, reconnect, rename, assign, and unpair using live state.
- Make duplicate claims idempotent for the same app installation.
- Keep failure states recoverable without leaving half-created pairings.

## Non-goals

- Firmware changes or a writable BLE name.
- A stable identity that survives an app reinstall or phone change.
- Automatic cross-phone recognition of the same physical tracker.
- QR-code, serial-number, claim-code, or button-confirmed pairing.
- Background scanning or background reconnection.
- Device-side firmware update delivery in this integration slice.
- Device-side session synchronization changes outside the existing tracker contract.
- Physical BLE proof from an Android emulator.

## Architecture

### Mobile

Replace `DeviceDemoProvider` with a live Device Management provider. The live provider coordinates three existing boundaries instead of reimplementing them:

1. `TrackerProvider` owns scanning, connection, service discovery, Device Status reads, and disconnect behavior.
2. The API client owns claim, inventory, rename, assignment, and unpair requests.
3. A small AsyncStorage helper owns app-instance identity and local BLE bindings.

The live provider converts BLE and API state into the existing Device Management view model. Device Hub, Add Device, Device Details, and their presentational components should remain role-aware consumers rather than calling BLE or the API directly.

Only one SSP-S1 connection is active at a time, matching the existing tracker service.

### Backend

Extend the SSP API device routes with an authenticated app-scoped claim flow.

The API derives the caller, role, primary organisation, and allowed assignment scope from authenticated context. The client must not choose an arbitrary organisation ID.

The backend stores:

- A normal backend `devices.id` UUID.
- A user-facing `display_name` for the friendly nickname.
- `hardware_model` as `SSP-S1`.
- `ble_device_name` as the observed advertised name, currently `SportTracker`.
- An explicitly generated app-scoped inventory identifier, not a claimed hardware serial.
- A pairing row containing the user, organisation, app instance, and a server-side hash of the phone BLE identifier.

The raw phone BLE identifier is accepted only to calculate the app-scoped fingerprint and is not persisted by the backend.

### Firmware

No SSP-S1 source, GATT contract, advertising data, bonding behavior, or device name changes are included. The app continues filtering for the SSP service and `SportTracker` discovery contract.

## Data model

### Devices

Add nullable `display_name` to `devices`. It is the friendly nickname shown to Coach and Player users. It must not overwrite `ble_device_name`, because the firmware continues advertising `SportTracker`.

App-claimed devices receive a server-generated inventory identifier with an `APP-` prefix. This value exists only to satisfy the current inventory contract and must never be labelled as a physical serial number in the UI.

### Pairing states

Add a `ble_device_key_hash` field to `pairing_states`. The server calculates it from the app instance ID and the phone-provided BLE identifier using a one-way hash.

An active pairing must be unique for the same app instance and BLE fingerprint. Repeating the same claim returns the existing active device and pairing instead of creating duplicates.

Revoked pairing rows remain historical records. A later claim from the same app installation creates or restores one active pairing without exposing another user's pairing.

### Local bindings

AsyncStorage stores:

- One generated app instance ID.
- Authenticated user ID.
- Backend device ID.
- Phone-specific BLE identifier.

The storage key is user-scoped so another signed-in user on the same phone cannot see or reconnect to the previous user's tracker. Logging out disconnects BLE and clears in-memory device state. Stored bindings remain isolated under the prior user ID so the same user can reconnect after signing in again.

## API contract

### Claim device

`POST /devices/claim`

Allowed roles: `athlete`, `coach`, `organisation_admin`, and `ssp_super_admin`.

Request fields:

- `app_instance_id`: required, non-empty, maximum 200 characters.
- `ble_device_id`: required, non-empty, bounded length, never returned.
- `display_name`: required after trimming, bounded to 100 characters.
- `ble_device_name`: required and currently expected to be `SportTracker`.
- `assign_to_athlete_id`: optional and accepted only from an authorised Coach or administrator.

Server behavior:

1. Load authenticated caller context.
2. Resolve and validate the caller's organisation.
3. Validate optional athlete assignment belongs to that organisation.
4. Calculate the app-scoped BLE fingerprint.
5. Return the existing active claim when the fingerprint already exists for the app installation.
6. Otherwise create the device and pairing as one logical operation.
7. If assignment is requested, create the assignment within the same logical operation.
8. On failure, compensate for newly inserted rows so no visible partial claim remains.
9. Return the device, active pairing, and optional assignment.

### List devices

Coach and administrator inventory continues using `GET /devices`, scoped to the active organisation.

Add `GET /devices/mine` for Player access. It returns only devices with an active pairing or assignment belonging to the authenticated Player. A Player must not gain organisation-wide inventory access.

### Rename device

Add a narrow rename operation for `display_name`. A paired Player may rename their own paired device. A Coach may rename a device in their organisation. Administrators retain organisation-scoped access.

Names are trimmed, required, and limited to 100 characters. Duplicate friendly names are allowed because the phone-specific BLE suffix remains visible where disambiguation is needed.

### Assign device

Allow a Coach to assign or reassign a device only when both the device and target Player belong to the Coach's organisation. Player callers cannot access assignment operations.

### Unpair device

Unpairing revokes the active pairing. Player callers may unpair only their own pairing. Coach and administrator callers may unpair organisation devices within their authorised scope.

An app-scoped device row is retained for history and organisation visibility. It is not treated as discoverable on a new phone until that phone pairs it again.

## Add Device flow

### Step 1: Prepare

- Tell the user to switch on the tracker.
- Explain that all nearby trackers may appear as `SportTracker`.
- Recommend switching on only the intended tracker or standing close to it.
- Request Bluetooth and location permissions only when required by the platform.

### Step 2: Discover and verify

- Start the existing native BLE scan.
- Filter for the SSP service and expected device name.
- Show `SportTracker`, signal strength, and a shortened phone BLE identifier.
- Do not show a fake serial number.
- Stop scanning when the user selects a result.
- Connect to the peripheral, discover services, and read Device Status.
- Reject a peripheral that does not expose the expected SSP contract.

### Step 3: Name and claim

- Ask for a required friendly nickname.
- Player ownership is fixed to the signed-in Player.
- Coach may leave the tracker unassigned or choose a Player in the same organisation.
- Submit the backend claim only after BLE verification succeeds.
- Persist the local BLE binding only after the backend claim succeeds.
- Return to Device Hub, highlight the new device, and announce a truthful success message.

## Role behavior

### Player

- Sees only their paired or assigned devices.
- Can scan, verify, claim, nickname, connect, disconnect, reconnect, and unpair their own tracker.
- Cannot view organisation inventory.
- Cannot assign or reassign devices.

### Coach

- Sees organisation inventory.
- Can scan, verify, claim, nickname, connect, disconnect, and reconnect a locally bound tracker.
- Can leave a newly claimed tracker unassigned.
- Can assign or reassign organisation trackers to Players in the same organisation.
- Cannot assign a tracker across organisations.

## Connection behavior

- Device Hub distinguishes backend inventory state from live phone connection state.
- A device is `Connected` only when the BLE manager reports an active connection to its locally stored BLE identifier.
- A backend device without a local BLE binding remains visible but is not auto-connectable on that phone.
- Reconnect uses the locally stored phone BLE identifier.
- Manual disconnect keeps the backend pairing and local binding.
- Logout disconnects the active peripheral and clears in-memory connection state.
- Only one connected tracker is supported at a time.

## Error handling

- Permission denied: explain the missing permission and provide the platform-appropriate Settings path.
- Bluetooth unavailable or powered off: show a specific recoverable state.
- No results: stop the scan cleanly and offer Rescan.
- Multiple identical results: show signal strength and phone BLE suffix; retain the one-tracker-at-a-time guidance.
- Connection failure: disconnect partial state and return to a retryable result.
- Contract verification failure: reject the device and create no backend record.
- Claim failure: retain the successful BLE connection long enough to offer Retry, but persist no local binding.
- Duplicate same-phone claim: return the existing backend device and refresh its nickname or assignment according to the request.
- Local persistence failure after a successful claim: show a blocking error and retry local persistence before reporting completion.
- Assignment failure: do not report the claim as fully complete; retry or leave the device explicitly Unassigned according to the server response.
- Unpair failure: retain the local binding and connection state until the backend revocation succeeds.
- Stale local binding: mark Re-pair required and let the user remove the stale mapping safely.

## Security and privacy

- Every device route requires authentication.
- Organisation scope is server-derived and server-validated.
- Player inventory is account-scoped.
- Coach assignment is constrained to the Coach's organisation.
- The raw phone BLE identifier is not stored in the backend.
- Local BLE bindings are user-scoped.
- A BLE name, RSSI value, or phone BLE identifier is not treated as proof of a permanent hardware identity.
- Backend claims are created only after connecting and verifying the SSP GATT contract.

## Testing strategy

### SSP API

Add route and schema tests covering:

- Authentication and accepted roles.
- Organisation derivation and cross-organisation rejection.
- Player self-claim.
- Coach unassigned claim and same-organisation assignment.
- Cross-organisation assignment rejection.
- Fingerprint hashing without raw BLE identifier persistence.
- Idempotent duplicate claim from the same app installation.
- Claim compensation on pairing or assignment failure.
- Player-owned listing and Coach organisation listing.
- Rename permissions and validation.
- Unpair ownership and role checks.

### SSP Mobile App

Add focused tests covering:

- Live provider state mapping.
- Permission, scan, result, no-result, and retry states.
- Selection stops scanning.
- SSP service and Device Status verification before claim.
- Nickname validation.
- Player and Coach role differences.
- Local binding persistence only after claim success.
- Same-phone duplicate claim behavior.
- Connect, disconnect, reconnect, logout, and stale-binding behavior.
- Rename, assignment, and unpair API behavior.
- Removal of Demo-only messaging and fake timed operations.

Run the existing mobile test, lint, TypeScript, and export checks plus SSP API typecheck and test suites. Preserve unrelated dirty-worktree changes and validate only intended files before integration.

### Native and hardware validation

Android emulator validation may cover navigation, rendering, API behavior, permission-denied UI, and crash-free launch. It cannot prove physical BLE discovery or GATT behavior.

Release proof requires a real Android phone and SSP-S1:

1. Install the exact development or internal-test build.
2. Sign in as Player and verify scan, connect, Device Status read, nickname, Device Hub visibility, disconnect, reconnect, and unpair.
3. Sign in as Coach and verify organisation inventory, unassigned claim, same-organisation Player assignment, reconnect, rename, and unpair.
4. Verify a second nearby `SportTracker` can be distinguished by signal and BLE suffix guidance.
5. Verify airplane mode, Bluetooth off, denied permission, out-of-range, API failure, and stale-binding recovery.
6. Cold-launch the app and verify the locally bound tracker can reconnect.

Automated checks, emulator proof, backend deployment, internal-test distribution, and real-device BLE proof must be reported as separate gates.

## Deployment order

1. Apply and verify the SSP API database migration.
2. Deploy and smoke-test the SSP API claim, listing, rename, assignment, and unpair routes.
3. Build the mobile app against the deployed API.
4. Increment the Android version code from the current internal build.
5. Install the exact artifact on an Android emulator for crash and UI validation.
6. Install the exact artifact on a real Android phone for SSP-S1 BLE validation.
7. Upload to Google Play internal testing only after the required gates pass.

## Acceptance criteria

- Device Management contains no Demo-only provider, mock scan results, or simulated success messages in production routes.
- Player and Coach can discover a powered-on SSP-S1 from a real Android phone.
- The app verifies the SSP GATT contract before creating a claim.
- A successful claim creates one backend device and one active pairing for the app-scoped fingerprint.
- Repeating a claim on the same app installation does not create duplicates.
- Friendly nicknames persist in the backend and appear in role-scoped inventory.
- The local BLE identifier reconnects the tracker on the same app installation.
- A changed phone or reinstalled app requires pairing again and does not claim automatic hardware recognition.
- Player inventory and actions are account-scoped.
- Coach inventory and assignments are organisation-scoped.
- Raw phone BLE identifiers are not persisted in the backend.
- Unpairing revokes backend pairing, removes the local binding after success, and disconnects BLE.
- Automated, emulator, deployment, and real-hardware results are reported separately.

## Explicit future upgrade

When SSP-S1 gains a stable hardware identity through firmware, a printed label, QR code, or claim code, replace the app-scoped fingerprint with that identity. Preserve the friendly nickname, backend device UUID, role rules, and UI. Cross-phone recognition remains intentionally deferred until that hardware identity exists.
