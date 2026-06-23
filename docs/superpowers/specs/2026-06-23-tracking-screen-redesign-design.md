# Tracking Screen Redesign — Comprehensive Sports Tracking UI

**Date:** 2026-06-23
**Status:** Approved
**Supersedes:** Tracking screen section of `2026-06-23-ssp-companion-app-design.md` (Task 8 only — other screens unchanged)

## Context

The existing tracking screen (`src/app/tracking.tsx`) displays only device status (battery, GNSS state, app state, uptime) from the 8-byte `CHAR_DEVICE_STATUS` BLE notification. The user requested a comprehensive sports tracking UI showing IMU raw data, GPS coordinates, a statistics dashboard, and environmental metrics — all optimized for athletic monitoring on the Nordic Thingy:91 X.

## Key Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Data sourcing | Real BLE reads only | Only `CHAR_DEVICE_STATUS` (8 bytes) is implemented. IMU/GPS/environmental data requires firmware support via `CHAR_SESSION_DATA_STREAM` (UUID 00000005), which is a placeholder. Show real data where available; "awaiting data" placeholders for the rest. |
| Layout | Scrollable with collapsible accordions | Statistics dashboard always expanded at top. IMU, GPS, and Environmental sections as collapsible `AccordionSection` components below. Reuses existing component. |
| Statistics values | All 5 stats as placeholders | No sensor data available to compute speed, acceleration, orientation, distance, or elapsed time. All show "—" with "awaiting data" sublabel. Most honest, simplest. |
| Implementation approach | Extend `tracking.tsx` in-place | No new files, no new components, no new hooks. Reuse `DataCard`, `AccordionSection`, `ConnectionBar`, `GlowButton` as-is. Ponytail-minimal. |

## Screen Layout

The tracking screen is a single `ScrollView` with this top-to-bottom structure:

1. **ConnectionBar** (existing, unchanged) — BLE connection status
2. **Session Control** (existing, unchanged) — START/STOP `GlowButton` pair + session state text (existing implementation, no changes)
3. **Statistics Dashboard** (new, always expanded) — 2-column grid of `DataCard` showing 5 stats, all `value="—"`
4. **Device Status** (existing, always expanded) — 2×2 grid of `DataCard` showing battery, app state, GNSS state, uptime — **real data** from `CHAR_DEVICE_STATUS`
5. **IMU Sensors** (new, collapsible, collapsed by default) — 3 groups: accelerometer, gyroscope, magnetometer, each with X/Y/Z `DataCard` triples, all `value="—"`
6. **GPS Coordinates** (new, collapsible, collapsed by default) — 3 `DataCard` for latitude, longitude, altitude, all `value="—"`
7. **Environmental** (new, collapsible, collapsed by default) — `DataCard` for temperature, air pressure (both `value="—"`)
8. **Notification Log** (existing, unchanged) — hex dump of device status notifications

## Data Flow

### Real Data (Available Now)

| Source | Fields | Parsing |
|---|---|---|
| `CHAR_DEVICE_STATUS` notification (8 bytes) | battery%, gnss_state, app_state, reserved, uptime_ms (4 bytes BE) | Existing parsing in `tracking.tsx` — unchanged |
| `CHAR_SESSION_CONTROL` write | 0x01 = START, 0x02 = STOP | Existing session control — unchanged |
| `useBle()` hook | isConnected, connectedDevice, rssi | Existing — unchanged |

### Placeholder Data (Awaiting Firmware)

| Section | Fields | Units | Source Characteristic (Future) |
|---|---|---|---|
| Statistics | Speed, Acceleration, Orientation, Distance, Elapsed Time | km/h, m/s², deg, km, hh:mm:ss | `CHAR_SESSION_DATA_STREAM` (00000005) |
| IMU — Accelerometer | X, Y, Z | m/s² | `CHAR_SESSION_DATA_STREAM` (00000005) |
| IMU — Gyroscope | X, Y, Z | deg/s | `CHAR_SESSION_DATA_STREAM` (00000005) |
| IMU — Magnetometer | X, Y, Z | µT | `CHAR_SESSION_DATA_STREAM` (00000005) |
| GPS | Latitude, Longitude, Altitude | deg, deg, m | `CHAR_SESSION_DATA_STREAM` (00000005) |
| Environmental | Temperature, Air Pressure | °C, hPa | `CHAR_SESSION_DATA_STREAM` (00000005) |

All placeholder values display as `—` using `C.textMuted` color. The `DataCard` component supports this via `value="—"`.

## Component Reuse

No new components are created. All sections use existing components:

| Section | Component | Count | Notes |
|---|---|---|---|
| Statistics Dashboard | `DataCard` | 5 | 2-column grid (3 rows, last row has 1 card), all `value="—"`, badge "AWAITING" |
| Device Status | `DataCard` | 4 | 2×2 grid, real data, badge "LIVE" |
| IMU Sensors | `AccordionSection` + `DataCard` | 1 + 9 | 3 groups of 3 cards each, badge "AWAITING" |
| GPS Coordinates | `AccordionSection` + `DataCard` | 1 + 3 | badge "AWAITING" |
| Environmental | `AccordionSection` + `DataCard` | 1 + 2 | badge "AWAITING" |
| Session Control | `GlowButton` | 2 | Existing START/STOP |
| Connection | `ConnectionBar` | 1 | Existing |

## Statistics Dashboard Details

5 `DataCard` components in a 2-column grid (3 rows, last row has 1 card):

| Card | Label | Value | Unit | Trend |
|---|---|---|---|---|
| 1 | SPEED | — | km/h | none |
| 2 | ACCELERATION | — | m/s² | none |
| 3 | ORIENTATION | — | deg | none |
| 4 | DISTANCE | — | km | none |
| 5 | ELAPSED TIME | — | hh:mm:ss | none |

All values are `—` with `C.textMuted` color. The section header shows "STATISTICS DASHBOARD" with badge "AWAITING".

## IMU Sensors Section Details

`AccordionSection` with title "IMU SENSORS", badge "AWAITING", `defaultExpanded={false}`.

Inside the accordion body, 3 sub-groups (not separate accordions — just labeled sections within the body):

### Accelerometer
- Label: "ACCELEROMETER" (uppercase, letter-spacing)
- 3 `DataCard` in a row: X (m/s²), Y (m/s²), Z (m/s²), all `value="—"`

### Gyroscope
- Label: "GYROSCOPE"
- 3 `DataCard` in a row: X (deg/s), Y (deg/s), Z (deg/s), all `value="—"`

### Magnetometer
- Label: "MAGNETOMETER"
- 3 `DataCard` in a row: X (µT), Y (µT), Z (µT), all `value="—"`

Each sub-group label is a `Text` with `F.label` styling (12px, 500, uppercase, letter-spacing). Sub-groups separated by `S.sm` (8px) vertical spacing.

## GPS Coordinates Section Details

`AccordionSection` with title "GPS COORDINATES", badge "AWAITING", `defaultExpanded={false}`.

3 `DataCard` components:
- LATITUDE (deg) — `value="—"`
- LONGITUDE (deg) — `value="—"`
- ALTITUDE (m) — `value="—"`

## Environmental Section Details

`AccordionSection` with title "ENVIRONMENTAL", badge "AWAITING", `defaultExpanded={false}`.

2 `DataCard` components:
- TEMPERATURE (°C) — `value="—"`
- AIR PRESSURE (hPa) — `value="—"`

## Visual Design

Follows the existing "Kinetic Technical" design system exactly:

- **Background:** `C.background` (#0A0A0B)
- **Cards:** `C.surface` (#14171F) with 1px `C.accentMuted` border, 4px radius
- **Text:** `C.text` (#FFFFFF) for values, `C.textSecondary` (#8892A4) for labels, `C.textMuted` (#5A6474) for placeholder values
- **Fonts:** Inter throughout, `F.stats` (40px/800/tabular-nums) for stat values, `F.label` (12px/500/uppercase/letter-spacing) for labels
- **Numbers:** `fontVariant: ['tabular-nums']` on all numerical displays including `—` placeholders
- **Accordions:** Existing `AccordionSection` component with chevron icon, badge text
- **No shadows:** Depth via tonal layering only
- **No new colors:** All from existing `C` / `F` / `S` tokens in `src/constants/theme.ts`

**Badges:** The `AccordionSection` component's `badge` prop (string) is used for section status labels ("AWAITING", "LIVE"). This is a simple text badge rendered by the accordion header, not the `StatusBadge` component.

## What's NOT Being Built

- No new BLE characteristics or protocol definitions
- No mock data generators or synthetic data
- No new UI components (no `SensorPlaceholder`, no `StatCard`, no `ImuGrid`)
- No new hooks or contexts
- No charts, graphs, or sparklines (YAGNI — no data to chart yet)
- No local timer computation for elapsed time
- No changes to other screens (pairing, history, diagnostics, test-runner)
- No changes to `ble.tsx`, `types.ts`, `theme.ts`, or any component files

## Future Integration Path

When firmware implements `CHAR_SESSION_DATA_STREAM` (UUID 00000005):

1. Add a `monitorCharacteristic` subscription for `CHAR_SESSION_DATA_STREAM` in `tracking.tsx` (same pattern as existing `CHAR_DEVICE_STATUS` subscription)
2. Parse the notification packet to extract IMU, GPS, and environmental fields
3. Replace `value="—"` with real parsed values in the corresponding `DataCard` components
4. Compute derived statistics (speed, acceleration, orientation, distance, elapsed time) from raw sensor data
5. No structural changes needed — the accordion sections and DataCard grid are already in place

## Testing

- Manual verification: screen renders without crash on device/disconnected
- All placeholder values show `—` in `C.textMuted`
- All accordion sections expand/collapse correctly
- Existing device status cards still show real data when connected
- Session control START/STOP still works
- Notification log still updates
- No TypeScript errors
