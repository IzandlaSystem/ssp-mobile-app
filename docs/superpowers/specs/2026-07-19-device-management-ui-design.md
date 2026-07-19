# SSP Device Management UI Design

**Date:** 2026-07-19  
**Status:** Approved design  
**Scope:** UI and local mock interactions only; no BLE, persistence, Supabase, or firmware integration

## Purpose

Create a trustworthy device-management experience for SSP sports trackers. Users can preview the complete journey for discovering, registering, inspecting, assigning, synchronising, updating, renaming, connecting, and unlinking a tracker without implying that Bluetooth operations are real.

The experience uses one shared feature with role-aware permissions:

- Coaches manage every tracker registered to their team or organisation.
- Players see and manage only trackers registered to their own account.

## Goals

- Replace the current single-device settings presentation with a scalable device list.
- Provide a focused, guided add-device flow using mock Bluetooth results.
- Give each tracker a dedicated details page with health, storage, ownership, warranty, and activity information.
- Support organisation-level assignment and reassignment for coaches.
- Make every simulated operation explicit and truthful.
- Keep the UI architecture reusable when real BLE and backend adapters are introduced later.

## Non-goals

- Bluetooth permission requests, discovery, connection, or GATT communication.
- Device-side session synchronisation or firmware transfer.
- Backend persistence, account provisioning, or organisation membership changes.
- Background operations, notifications, or offline queues.
- Final BLE error codes or firmware compatibility policy.

## Product principles

1. **Truth before theatre.** Mock operations must never look like confirmed hardware operations.
2. **Progressive disclosure.** The hub supports scanning and comparison; the detail page contains device-specific controls and information.
3. **Role clarity.** Organisation ownership and player assignment are visible to coaches without exposing organisation-wide inventory to players.
4. **Recoverable actions.** Rename and assignment are reversible; unlink requires confirmation.
5. **Native-feeling interaction.** Navigation, safe areas, pressed states, motion, and touch targets respect iOS and Android conventions.

## Information architecture

### Shared routes

The Coach and Player route groups point to the same reusable feature screens while retaining their own navigation stacks:

- Device Hub
- Add Device: Power On
- Add Device: Discover
- Add Device: Confirm
- Device Details

Role context determines list scope, assignment controls, labels, and supporting copy. Back navigation always returns to the logical previous screen or Device Hub; no screen depends on an unavailable navigation history.

## Device Hub

### Header and primary action

The page title is **Devices**. A visible **Add device** action starts the pairing wizard. The screen includes a compact notice:

> Demo mode — Bluetooth actions are simulated in this preview.

This notice remains available anywhere a user could mistake local state for actual tracker state.

### Role-specific scope

**Coach view**

- Lists all trackers registered to the active organisation.
- Shows assigned player or **Unassigned** on every row.
- Allows coach-only assignment and reassignment from Device Details.

**Player view**

- Lists only trackers registered to the signed-in player.
- Omits organisation inventory and assignment controls.

### Bulk actions

Two secondary actions appear above the list when at least one device exists:

- **Sync all** runs a labelled demo sequence across eligible devices.
- **Push updates** runs a labelled demo sequence only for devices with a mock update available.

Disabled states explain why the action cannot run, such as no eligible devices or every device being disconnected. Demo completion messages explicitly say that no hardware was contacted.

### Device row

Each row is one accessible press target and contains:

- Custom tracker name
- Serial number or short hardware identifier
- Connected, disconnected, syncing, or attention-needed state
- Battery percentage
- Last synchronisation time
- Coach only: assigned player or **Unassigned**
- Update indicator when a newer mock firmware version is available

The entire row opens Device Details. Status is communicated through text and iconography as well as colour.

### List states

- Populated
- Empty, with a direct **Add your first device** action
- Filtering with results
- Filtering with no results
- Demo refresh in progress
- Partial bulk-action success
- Recoverable demo failure

Search and status filtering are introduced only when the mock list is large enough to benefit from them. The initial interface does not reserve space for unused controls.

## Add-device wizard

The wizard uses a dedicated screen flow rather than a long modal. A textual progress indicator such as **Step 1 of 3** accompanies the visual progress treatment for accessibility.

### Step 1: Switch on your tracker

Purpose: prepare the user without pretending the app can detect power state.

Content:

- SSP tracker illustration or approved vector device representation
- Short power-on instruction
- Expected tracker indicator behaviour
- A concise troubleshooting link or expandable hint
- Primary **Next** action
- Secondary **Cancel** action

The user advances manually because no BLE detection exists in this phase.

### Step 2: Choose a nearby tracker

Purpose: preview a compatible-device discovery list.

Content:

- Explicit **Simulated scan** label
- Scanning state with restrained motion
- Mock SSP trackers only
- Device name and serial-number suffix
- Human-readable signal description such as **Strong**, **Nearby**, or **Weak**
- **Rescan demo** action
- Guidance when no compatible devices are found

Selecting a row advances to confirmation; it does not register the tracker immediately. Already-registered mock trackers are identified and cannot be selected.

Required states:

- Scanning
- Results
- No compatible trackers
- Mock scan failure with retry
- Tracker already registered

### Step 3: Confirm device

Purpose: prevent accidental registration and distinguish identical trackers.

Content:

- Selected device identity and serial number
- Optional custom device name
- Coach only: optional player assignment selector, defaulting to **Unassigned**
- Player: ownership is automatically set to the signed-in account and shown as read-only context
- Primary **Add device** action
- Back action to choose another tracker

Validation prevents blank whitespace-only custom names and clearly explains any length restriction. Completing the step adds the mock record locally, returns to Device Hub, highlights the new row briefly, and announces:

> Device added in Demo mode. No Bluetooth connection was made.

## Device Details

### Header

- Custom device name
- Serial number
- Connection status
- Overflow or secondary action placement appropriate to the platform

### Device health

- Battery percentage and semantic level
- Connection state
- Last synchronisation time
- Installed firmware version
- Available firmware version when applicable

### Storage

Storage is expressed in session capacity rather than opaque bytes:

- Example: **12 of 20 session slots available**
- Progress indicator with a text equivalent
- Attention state when capacity is nearly exhausted

The design may include raw storage only as optional secondary information later; it is not required for this UI phase.

### Registration and assignment

- Registration date
- Owning account or organisation
- Coach only: assigned player, with assign or reassign action
- Unassigned trackers receive a visible but non-alarming status

Assignment opens an accessible modal or platform-appropriate sheet with player search when necessary. Saving changes only local mock state and produces a Demo-labelled confirmation.

### Warranty

- Exact expiration date
- **Active**, **Expiring soon**, or **Expired** status
- Remaining time as supporting copy when useful

The date remains the source of truth; relative text is supplementary.

### Recent device activity

A short chronological feed shows mock events such as registration, assignment, rename, synchronisation preview, and update preview. Items include an event label and timestamp. The feed is intentionally compact and is not a full audit-log feature.

### Actions

- **Connect** or **Disconnect**: changes local demo connection state.
- **Sync device**: displays deterministic demo progress and updates the mock last-sync timestamp.
- **Push update**: available when a mock update exists; displays deterministic demo progress and updates mock firmware state.
- **Rename**: opens a small form modal.
- **Assign/Reassign player**: coach only.
- **Unlink device**: destructive action with confirmation.

The unlink confirmation names the tracker and explains the role-specific result:

- Coach: removes the tracker from the organisation and clears its assignment.
- Player: removes the tracker from the player's account.

No destructive action occurs from a single accidental tap.

## Mock-state contract

The UI model needs enough data to represent:

- Stable device ID
- Custom name
- Model and serial number
- Registration scope and optional assigned player
- Connection and operation state
- Battery percentage
- Session capacity used and total
- Installed and available firmware versions
- Last synchronisation timestamp
- Registration date
- Warranty expiration date
- Recent activity items

Mock actions must be deterministic enough for repeatable visual testing. They update only in-memory or explicitly local demo state and reset according to the chosen preview harness. Presentation components must not depend directly on future BLE APIs.

## Error and edge states

The design covers:

- No registered devices
- No nearby compatible devices
- Device already registered
- Duplicate custom name, allowed with serial number remaining visible
- Mock connection failure
- Partial Sync all failure
- No firmware updates available
- Battery critically low
- Storage nearly full or full
- Warranty expired
- Missing assigned player after roster changes
- Long device and player names
- Interrupted wizard with explicit discard confirmation only when user-entered data would be lost

## Gluestack and visual-system requirements

- Use existing Gluestack UI components and local wrappers before introducing custom primitives.
- Use semantic theme tokens rather than hardcoded screen-specific colours.
- Prefer component props such as size, space, and variant when supported.
- Build compound controls correctly, including button text/icons and input slots.
- Use one consistent vector icon family; do not use emoji as structural icons.
- Maintain the existing SSP typography and 4/8-point spacing rhythm.
- Use restrained status surfaces rather than excessive card nesting or decorative gradients.
- Motion is limited to useful 150–300 ms feedback and respects reduced-motion settings.

## Accessibility and platform behaviour

- Minimum touch targets: 44×44 pt on iOS and 48×48 dp on Android.
- Screen-reader order follows the visual hierarchy.
- Every status has a text label and does not rely on colour alone.
- Inputs have persistent labels, hints, validation text, and appropriate keyboard behaviour.
- Progress indicators expose readable values.
- Dynamic Type and largest supported text size do not hide actions or clip critical information.
- Light and dark themes maintain readable contrast and visible dividers.
- Fixed actions respect safe areas and do not obscure scroll content.
- Android back and iOS back-swipe behaviour follow the wizard and detail hierarchy predictably.

## Acceptance criteria

- Coach Device Hub displays organisation-wide trackers and assignment status.
- Player Device Hub displays only player-owned trackers.
- Add device completes all three UI steps using mock discovery data.
- Confirmation supports optional naming and coach assignment.
- Newly added mock devices appear in the correct scoped list.
- Device Details exposes health, session capacity, firmware, registration, warranty, activity, and requested actions.
- Coach can assign, reassign, and unlink through confirmed mock interactions.
- Player cannot access organisation inventory or assignment controls.
- Sync all, Push updates, Connect, and per-device sync/update are clearly labelled simulations.
- Empty, loading, disabled, success, partial-success, and error states are represented.
- Navigation has a valid fallback and never depends exclusively on `router.back()` history.
- The layout is validated on representative small and large iPhones and Android phones, both themes, largest text, screen readers, and reduced motion.
- No BLE, Supabase, persistence, or firmware functionality is introduced.

## Future integration boundary

Real integration should replace mock discovery, connection, sync, update, ownership, and warranty data behind explicit interfaces. The screen hierarchy, role rules, state vocabulary, and visual components should remain stable unless validated hardware or backend constraints require a product change.
