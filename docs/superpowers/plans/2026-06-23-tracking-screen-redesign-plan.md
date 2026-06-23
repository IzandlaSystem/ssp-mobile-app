# Tracking Screen Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extend the tracking screen with comprehensive sports tracking UI sections (statistics dashboard, IMU sensors, GPS coordinates, environmental metrics) using existing components and real BLE data where available, placeholders for the rest.

**Architecture:** Single-file modification of `src/app/tracking.tsx`. No new files, no new components, no new hooks. Reuses existing `DataCard`, `AccordionSection`, `ConnectionBar`, `GlowButton` components and `C`/`F`/`S` theme tokens. New sections are added between the existing session control and device status sections, and after the device status section.

**Tech Stack:** React Native (Expo SDK 56), TypeScript, react-native-ble-plx, @expo/vector-icons

## Global Constraints

- Expo SDK 56 (React Native 0.76 / New Architecture enabled)
- Dark-only theme; all colors from `C` in `src/constants/theme.ts`
- 4px border-radius (`S.radius`)
- 1px `C.accentMuted` borders (`S.border`)
- Inter font family throughout
- `fontVariant: ['tabular-nums']` on all numerical displays including placeholders
- No shadows; depth via tonal layering only
- No new files, no new components, no new hooks
- Ponytail-minimal: reuse what exists, no speculative abstractions

## File Structure

Only one file is modified:

- `src/app/tracking.tsx` — adds the Statistics Dashboard, IMU Sensors, GPS Coordinates, and Environmental sections; wraps the screen in `ScrollView`; reorders layout to match the approved spec.

No new files are created. `src/components/ui/data-card.tsx`, `src/components/ui/accordion-section.tsx`, `src/constants/theme.ts`, and `src/services/ble.tsx` remain unchanged.

---

### Task 1: Add Statistics Dashboard section

**Files:**
- Modify: `src/app/tracking.tsx:64-74`

**Interfaces:**
- Consumes: `DataCard` (`label`, `value`, optional `unit`, optional `trend`), `C`, `F`, `S` tokens.
- Produces: A new always-expanded statistics dashboard rendered between session controls and device status.

- [ ] **Step 1: Add the `AccordionSection` import**

Add `AccordionSection` to the existing component imports at the top of `src/app/tracking.tsx`:

```tsx
import { AccordionSection } from '../components/ui/accordion-section';
```

Insert after line 6 (`import { DataCard } ...`) so the import block becomes:

```tsx
import { ConnectionBar } from '../components/ui/connection-bar';
import { DataCard } from '../components/ui/data-card';
import { AccordionSection } from '../components/ui/accordion-section';
import { GlowButton } from '../components/ui/glow-button';
```

- [ ] **Step 2: Add a placeholder helper constant**

Inside `TrackingScreen`, after the `sendCommand` function (after line 49), add a helper constant for placeholder values so the dashboard and later sections can reuse it:

```tsx
const PLACEHOLDER = { value: '—', color: C.textMuted };
```

This keeps placeholder styling DRY across all new sections.

- [ ] **Step 3: Wrap the screen in a ScrollView and add the Statistics Dashboard**

Replace the opening `<View style={styles.container}>` at line 51 with `<ScrollView style={styles.container} contentContainerStyle={styles.content}>`, and add the Statistics Dashboard section immediately after the session controls block (after line 73, before the existing `Metric Cards` comment).

The JSX from line 51 through the end of the controls block should become:

```tsx
    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <Text style={styles.heading}>Live Tracking</Text>
            <ConnectionBar />

            {/* Session Controls */}
            <View style={styles.controls}>
                <View style={styles.sessionRow}>
                    <TechnicalChip label={sessionActive ? 'ACTIVE' : 'IDLE'} active={sessionActive} />
                </View>
                <View style={styles.buttonRow}>
                    <GlowButton title="START (0x01)" onPress={() => sendCommand(0x01)} disabled={sessionActive || !isConnected} />
                    <GlowButton title="STOP (0x02)" variant="danger" onPress={() => sendCommand(0x02)} disabled={!sessionActive || !isConnected} />
                </View>
            </View>

            {/* Statistics Dashboard */}
            <AccordionSection title="STATISTICS DASHBOARD" badge="AWAITING" defaultExpanded={true}>
                <View style={styles.cardGrid}>
                    <DataCard label="SPEED" value={PLACEHOLDER.value} unit="km/h" />
                    <DataCard label="ACCELERATION" value={PLACEHOLDER.value} unit="m/s²" />
                    <DataCard label="ORIENTATION" value={PLACEHOLDER.value} unit="deg" />
                    <DataCard label="DISTANCE" value={PLACEHOLDER.value} unit="km" />
                    <DataCard label="ELAPSED TIME" value={PLACEHOLDER.value} unit="hh:mm:ss" />
                </View>
            </AccordionSection>
```

- [ ] **Step 4: Add the `content` style and update container style**

In the `StyleSheet.create` block, change `container` to only set `backgroundColor` and add a new `content` style for the `ScrollView` content container:

```ts
    container: { flex: 1, backgroundColor: C.background },
    content: { paddingTop: 60, paddingBottom: S.lg },
```

Also remove `paddingTop: 60` from `heading` because it is now handled by `content` padding, and remove `paddingHorizontal: S.lg` from `heading` so it matches the existing pattern (it already has `paddingHorizontal: S.lg`). The `heading` style becomes:

```ts
    heading: { ...F.headline, color: C.text, paddingHorizontal: S.lg, marginBottom: S.sm },
```

- [ ] **Step 5: Run TypeScript check**

Run:

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add src/app/tracking.tsx
git commit -m "feat(tracking): add statistics dashboard section"
```

---

### Task 2: Add IMU Sensors accordion section

**Files:**
- Modify: `src/app/tracking.tsx`

**Interfaces:**
- Consumes: `AccordionSection` (`title`, `badge`, `children`, `defaultExpanded`), `DataCard`, `F.label`, `S` tokens.
- Produces: A collapsible IMU Sensors section with three labeled sub-groups (accelerometer, gyroscope, magnetometer), each containing X/Y/Z `DataCard` placeholders.

- [ ] **Step 1: Add the IMU Sensors section after Device Status**

Locate the existing `Metric Cards` block (now labeled Device Status in the spec). After that block closes (after the `</View>` that ends the 2×2 grid), add the IMU Sensors `AccordionSection`.

The Device Status block currently looks like:

```tsx
            {/* Metric Cards */}
            <View style={styles.cardGrid}>
                <DataCard label="Battery" value={battery ?? '--'} unit="%" trend={battery !== null && battery < 20 ? 'down' : 'stable'} />
                <DataCard label="App State" value={appState !== null ? APP_STATE_NAMES[appState] ?? appState : '--'} />
                <DataCard label="GNSS" value={gnssState !== null ? GNSS_STATE_NAMES[gnssState] ?? gnssState : '--'} />
                <DataCard label="Uptime" value={uptime !== null ? `${Math.floor(uptime / 3600)}h` : '--'} />
            </View>
```

Insert immediately after that closing `</View>`:

```tsx

            {/* IMU Sensors */}
            <AccordionSection title="IMU SENSORS" badge="AWAITING" defaultExpanded={false}>
                <View style={styles.imuGroup}>
                    <Text style={styles.imuLabel}>ACCELEROMETER</Text>
                    <View style={styles.imuRow}>
                        <DataCard label="X" value={PLACEHOLDER.value} unit="m/s²" />
                        <DataCard label="Y" value={PLACEHOLDER.value} unit="m/s²" />
                        <DataCard label="Z" value={PLACEHOLDER.value} unit="m/s²" />
                    </View>
                </View>
                <View style={styles.imuGroup}>
                    <Text style={styles.imuLabel}>GYROSCOPE</Text>
                    <View style={styles.imuRow}>
                        <DataCard label="X" value={PLACEHOLDER.value} unit="deg/s" />
                        <DataCard label="Y" value={PLACEHOLDER.value} unit="deg/s" />
                        <DataCard label="Z" value={PLACEHOLDER.value} unit="deg/s" />
                    </View>
                </View>
                <View style={styles.imuGroup}>
                    <Text style={styles.imuLabel}>MAGNETOMETER</Text>
                    <View style={styles.imuRow}>
                        <DataCard label="X" value={PLACEHOLDER.value} unit="µT" />
                        <DataCard label="Y" value={PLACEHOLDER.value} unit="µT" />
                        <DataCard label="Z" value={PLACEHOLDER.value} unit="µT" />
                    </View>
                </View>
            </AccordionSection>
```

- [ ] **Step 2: Add supporting styles**

Add these styles to the `StyleSheet.create` block:

```ts
    imuGroup: { marginBottom: S.sm },
    imuLabel: { ...F.label, color: C.textSecondary, marginBottom: S.xs },
    imuRow: { flexDirection: 'row', gap: S.xs },
```

- [ ] **Step 3: Run TypeScript check**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/app/tracking.tsx
git commit -m "feat(tracking): add IMU sensors accordion section"
```

---

### Task 3: Add GPS Coordinates accordion section

**Files:**
- Modify: `src/app/tracking.tsx`

**Interfaces:**
- Consumes: `AccordionSection`, `DataCard`, `PLACEHOLDER` helper.
- Produces: A collapsible GPS Coordinates section with latitude, longitude, and altitude placeholders.

- [ ] **Step 1: Add the GPS Coordinates section after IMU Sensors**

Immediately after the IMU Sensors `AccordionSection` closing tag, insert:

```tsx

            {/* GPS Coordinates */}
            <AccordionSection title="GPS COORDINATES" badge="AWAITING" defaultExpanded={false}>
                <View style={styles.cardGrid}>
                    <DataCard label="LATITUDE" value={PLACEHOLDER.value} unit="deg" />
                    <DataCard label="LONGITUDE" value={PLACEHOLDER.value} unit="deg" />
                    <DataCard label="ALTITUDE" value={PLACEHOLDER.value} unit="m" />
                </View>
            </AccordionSection>
```

- [ ] **Step 2: Run TypeScript check**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/app/tracking.tsx
git commit -m "feat(tracking): add GPS coordinates accordion section"
```

---

### Task 4: Add Environmental accordion section

**Files:**
- Modify: `src/app/tracking.tsx`

**Interfaces:**
- Consumes: `AccordionSection`, `DataCard`, `PLACEHOLDER` helper.
- Produces: A collapsible Environmental section with temperature and air pressure placeholders.

- [ ] **Step 1: Add the Environmental section after GPS Coordinates**

Immediately after the GPS Coordinates `AccordionSection` closing tag, insert:

```tsx

            {/* Environmental */}
            <AccordionSection title="ENVIRONMENTAL" badge="AWAITING" defaultExpanded={false}>
                <View style={styles.cardGrid}>
                    <DataCard label="TEMPERATURE" value={PLACEHOLDER.value} unit="°C" />
                    <DataCard label="AIR PRESSURE" value={PLACEHOLDER.value} unit="hPa" />
                </View>
            </AccordionSection>
```

- [ ] **Step 2: Run TypeScript check**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/app/tracking.tsx
git commit -m "feat(tracking): add environmental accordion section"
```

---

### Task 5: Final layout verification

**Files:**
- Modify: `src/app/tracking.tsx` (only if layout order needs adjustment)

**Interfaces:**
- Consumes: all previously added sections.
- Produces: final screen layout matching the approved spec order.

- [ ] **Step 1: Verify the final JSX order**

Open `src/app/tracking.tsx` and confirm the top-to-bottom order inside the `ScrollView` is exactly:

1. `ConnectionBar`
2. Session Control (`controls` View with `TechnicalChip` + `GlowButton` pair)
3. Statistics Dashboard (`AccordionSection` with `defaultExpanded={true}`)
4. Device Status (existing `Metric Cards` grid)
5. IMU Sensors (`AccordionSection` with `defaultExpanded={false}`)
6. GPS Coordinates (`AccordionSection` with `defaultExpanded={false}`)
7. Environmental (`AccordionSection` with `defaultExpanded={false}`)
8. Notification Log (existing `logSection`)

If the order differs, reorder the JSX blocks so it matches. No other changes should be needed.

- [ ] **Step 2: Rename the Device Status comment for clarity (optional)**

Change the comment above the existing metric cards from `{/* Metric Cards */}` to `{/* Device Status */}` to match the spec terminology:

```tsx
            {/* Device Status */}
            <View style={styles.cardGrid}>
```

- [ ] **Step 3: Run TypeScript check**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Commit if any adjustments were made**

If no adjustments were needed, this task requires no commit. If any changes were made:

```bash
git add src/app/tracking.tsx
git commit -m "feat(tracking): finalize layout order for tracking screen redesign"
```

---

## Self-Review

### 1. Spec coverage

| Spec requirement | Task |
|---|---|
| Expo SDK 56, dark-only theme, 4px radius, 1px accentMuted borders, Inter font, tabular-nums, no shadows | Global Constraints + reused `C`/`F`/`S` tokens |
| No new files/components/hooks | File Structure + every task |
| Statistics Dashboard: 5 DataCards, 2-column grid, all `value="—"`, badge "AWAITING" | Task 1 |
| IMU Sensors: 3 groups (accelerometer/gyroscope/magnetometer), X/Y/Z DataCards, all `value="—"` | Task 2 |
| GPS Coordinates: LATITUDE, LONGITUDE, ALTITUDE, all `value="—"` | Task 3 |
| Environmental: TEMPERATURE, AIR PRESSURE, all `value="—"` | Task 4 |
| Layout order: ConnectionBar → Session Control → Statistics → Device Status → IMU → GPS → Environmental → Notification Log | Task 5 |
| Device Status real data unchanged | Not modified in any task |
| Session control unchanged | Not modified in any task |
| Notification log unchanged | Not modified in any task |
| TypeScript passes | Every task ends with `npx tsc --noEmit` |

No gaps identified.

### 2. Placeholder scan

- No `TBD`, `TODO`, `implement later`, `fill in details`, or `similar to Task N` found.
- Every step includes exact code or exact commands with expected output.
- The `PLACEHOLDER` helper is defined once and reused, avoiding magic-string duplication.

### 3. Type consistency

- `DataCard` props: `label: string`, `value: string | number`, `unit?: string`, `trend?: 'up' | 'down' | 'stable'`. All usages pass `label`, `value`, and optional `unit`; no `trend` is passed for placeholders.
- `AccordionSection` props: `title: string`, `badge?: string`, `children: React.ReactNode`, `defaultExpanded?: boolean`. All usages match.
- `F.label` is spread into `Text` style for sub-group labels.
- `S.sm` and `S.xs` are used for spacing as specified.

No type inconsistencies found.

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-06-23-tracking-screen-redesign-plan.md`.

Two execution options:

**1. Subagent-Driven (recommended)** — Dispatch a fresh subagent per task, review between tasks, fast iteration. Required sub-skill: `superpowers:subagent-driven-development`.

**2. Inline Execution** — Execute tasks in this session using `superpowers:executing-plans`, batch execution with checkpoints for review.

Which approach?
