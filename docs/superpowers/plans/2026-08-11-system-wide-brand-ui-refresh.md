# SSP System-Wide Brand UI Refresh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refresh every Coach and Player surface into one premium SSP sports-performance and device-operations product, using the approved official brand system while preserving Gluestack UI v5, native navigation, and all existing behavior contracts.

**Architecture:** Establish the brand once in CSS semantic tokens, the non-CSS colour bridge, typography, and approved runtime assets. Restyle the existing Gluestack primitives and shared dashboard/device components before composing route families. Keep Coach and Player route files thin, keep API/BLE/session contracts unchanged, and add only one new shared product component (`DeviceReadinessCard`) plus pure state helpers where repeated product meaning requires them.

**Tech Stack:** Expo SDK 56, React Native 0.85, React 19, Expo Router 56 native tabs, TypeScript 6, Gluestack UI v5, NativeWind v5/Tailwind CSS v4, React Native SVG, Lucide React Native, Lato via Expo Google Fonts, Vitest, Node test runner, Impeccable 3.5.0.

## Global Constraints

- The approved design specification is `docs/superpowers/specs/2026-08-11-system-wide-brand-ui-refresh-design.md`; read it completely before each resumed execution session.
- Keep Gluestack UI v5, NativeWind v5, Expo Router, the current route tree, and exactly four native tabs per role.
- Give Coach and Player screens equal priority and finish; give performance evidence and device operation equal product weight.
- Use Catapult Vector and Strava only as quality references. Do not copy their assets, wording, colours, or navigation.
- Use the supplied SSP artwork without redrawing or modifying the mark.
- Preserve API, Supabase, BLE, firmware, session lifecycle, permissions, and role contracts.
- Do not add a UI library, chart library, social feature, persistence layer, backend capability, or speculative control.
- Prefer existing Gluestack props and semantic `className` values; use raw colours only for SVG/native APIs that cannot consume CSS tokens.
- Keep minimum targets at 44 pt on iOS and 48 dp on Android; support Dynamic Type, screen readers, Reduce Motion, safe areas, keyboard avoidance, and system Back.
- Every visible action must navigate, change visible local state/data, invoke an implemented operation, or be clearly non-interactive/disabled.
- Preserve all unrelated work in the dirty checkout. Never stage broad paths or use destructive Git cleanup.
- Ponytail rule: solve repeated problems once at the lowest existing shared layer; do not create a parallel design system or speculative abstraction.

## Current Baseline and Safety Gate

The checkout already contains user-owned changes in package/config, role routes, auth, dashboard/session code, device code, API adapters, tracker/BLE code, tests, and firmware routes. Several target files overlap the refresh. The implementation must therefore run in the current checkout unless the user first commits or relocates that baseline.

- [ ] Run `git status --short` and `git diff --stat` before touching implementation files.
- [ ] Save the exact baseline path list in this plan under **Execution Notes**.
- [ ] For every overlapping file, inspect `git diff -- <path>` before editing and preserve each existing hunk.
- [ ] Stage only known refresh hunks with `git add -p` or exact new files; inspect `git diff --cached` before every commit.
- [ ] If an existing package-lock or source-file hunk cannot be safely separated, leave the task uncommitted and record a verified no-commit checkpoint instead of taking ownership of it.
- [ ] Exclude `.impeccable/questions/*.log`, `.impeccable/questions/*.state.json`, temporary PDF renders under `tmp/`, Metro caches, and generated screenshots from product commits.
- [ ] Do not claim a clean repository, native integration, deployment readiness, or hardware proof from scoped UI checks.

## Resume Checklist

- [ ] Read `PRODUCT.md`, the approved design specification, and this plan.
- [ ] Run the baseline/safety gate above and begin at the first unchecked task.
- [ ] Use Impeccable for the visual checkpoint, implementation audit, and finish review described below.
- [ ] Use Gluestack UI v5 styling/component guidance for every component change.
- [ ] Write or update the focused failing test before implementation code.
- [ ] Run the exact focused test after each red/green cycle.
- [ ] Self-review each diff for scope, semantic tokens, dark mode, large text, touch targets, and truthful behavior.
- [ ] Mark completed checkboxes and record commands/results under **Execution Notes**.
- [ ] Commit only when the staged diff contains exclusively the current task's intended work.

## Planned File Map

### Create

- `.impeccable/mocks/coach-home-{a,b,c}.png` and matching `.png.json` — approved high-fidelity Coach compositions.
- `.impeccable/mocks/player-home-{a,b,c}.png` and matching `.png.json` — approved high-fidelity Player compositions.
- `assets/brand/ssp-mark.png` — approved compact SSP mark copied into the runtime checkout.
- `src/components/dashboard/DeviceReadinessCard.tsx` — shared operational summary for both Home screens.
- `src/components/dashboard/brand-contract.test.mjs` — semantic token, type, asset, native-tab, and shared component contract.
- `src/components/onboarding/onboarding-brand-source.test.mjs` — entry/onboarding/auth visual-truth contract.
- `DESIGN.md` — concise implemented token and component record written only after the UI is verified.
- `docs/superpowers/specs/2026-08-11-system-wide-brand-ui-refresh-walkthrough.md` — final visual/interaction evidence and open gates.

### Modify

- Brand foundation: `package.json`, `package-lock.json`, `global.css`, `src/theme.tsx`, `src/app/_layout.tsx`, `components/ui/text/styles.tsx`, `components/ui/heading/styles.tsx`, `components/ui/button/index.tsx`, `components/ui/card/styles.tsx`.
- Native chrome: `src/app/(coach)/(tabs)/_layout.tsx`, `src/app/(player)/(tabs)/_layout.tsx`.
- Shared dashboard: files under `src/components/dashboard/` and `src/components/dashboard/charts/` named in Tasks 3, 5, and 6.
- Entry/onboarding: `src/app/index.tsx`, `src/app/onboarding.tsx`, `src/app/get-started.tsx`, `src/app/auth.tsx`, and existing files under `src/components/onboarding/` and `src/components/get-started/`.
- Coach routes: files under `src/app/(coach)/(tabs)/` plus `device.tsx`, `device/[id].tsx`, `device/add.tsx`, `device/firmware.tsx`, `organisation.tsx`, `team.tsx`, `session/[id].tsx`.
- Player routes: files under `src/app/(player)/(tabs)/` plus `device.tsx`, `device/[id].tsx`, `device/add.tsx`, `device/firmware.tsx`, `organisation.tsx`, `team.tsx`, `session/[id].tsx`.
- Devices/tracker: existing files under `src/features/devices/` and `src/features/tracker/` named in Tasks 5, 8, 9, and 10.
- Existing contract tests: `src/components/dashboard/ux-truth-source.test.mjs`, `src/components/dashboard/session-history-source.test.mjs`, `src/features/devices/device-state.test.mjs`, `src/features/devices/device-ui-source.test.mjs`, and related focused tests where current expectations intentionally change.

### Do Not Modify for Visual Convenience

- Supabase schema, migrations, policies, or server configuration.
- API route or payload contracts.
- BLE UUIDs, protocol encoding, firmware session IDs, or sync orchestration.
- Expo application identifiers, signing, or native project metadata.
- User-owned environment values.

---

### Task 1: Lock High-Fidelity Coach and Player Compositions

**Files:**

- Create: `.impeccable/mocks/coach-home-a.png`
- Create: `.impeccable/mocks/coach-home-a.png.json`
- Create: `.impeccable/mocks/coach-home-b.png`
- Create: `.impeccable/mocks/coach-home-b.png.json`
- Create: `.impeccable/mocks/coach-home-c.png`
- Create: `.impeccable/mocks/coach-home-c.png.json`
- Create: `.impeccable/mocks/player-home-a.png`
- Create: `.impeccable/mocks/player-home-a.png.json`
- Create: `.impeccable/mocks/player-home-b.png`
- Create: `.impeccable/mocks/player-home-b.png.json`
- Create: `.impeccable/mocks/player-home-c.png`
- Create: `.impeccable/mocks/player-home-c.png.json`
- Reference only: `PRODUCT.md`
- Reference only: `docs/superpowers/specs/2026-08-11-system-wide-brand-ui-refresh-design.md`

**Gate:** No application UI code begins until the user selects or combines the high-fidelity compositions.

- [ ] Use Impeccable's native visualize workflow to render three portrait compositions for Coach Home and three parallel compositions for Player Home.
- [ ] Keep all six compositions within the selected “premium sports application, played straight” direction and official SSP palette.
- [ ] Hold content hierarchy constant across the three choices: current context, performance summary, device readiness, next session/today plan, goals/recent activity.
- [ ] Vary composition and emphasis only; do not introduce new product features or unsupported data.
- [ ] Include the exact unmodified SSP mark, Lato hierarchy, light-mode base, and a dark-mode inset/detail in each composition set.
- [ ] Write the sidecar JSON prompt and source references for every composition.
- [ ] Present Coach and Player sets together so equal quality can be judged directly.
- [ ] Record the user's selected/combined composition in **Execution Notes**.
- [ ] Stop and revise the compositions if the user does not approve them; do not infer approval from silence.

**Commit:** Do not commit generated visual choices unless the user explicitly wants them retained in Git.

---

### Task 2: Install the Official Brand Foundation

**Files:**

- Create: `assets/brand/ssp-mark.png`
- Create: `src/components/dashboard/brand-contract.test.mjs`
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `global.css`
- Modify: `src/theme.tsx`
- Modify: `src/app/_layout.tsx`
- Modify: `components/ui/text/styles.tsx`
- Modify: `components/ui/heading/styles.tsx`
- Modify: `components/ui/button/index.tsx`
- Modify: `components/ui/card/styles.tsx`
- Modify: `src/app/(coach)/(tabs)/_layout.tsx`
- Modify: `src/app/(player)/(tabs)/_layout.tsx`

**Interfaces:**

```ts
export const SEMANTIC_COLORS = {
  light: {
    background: "#F8FAFC",
    card: "#FFFFFF",
    foreground: "#111827",
    mutedForeground: "#5B6470",
    primary: "#003399",
    destructive: "#C70000",
    border: "#D7DAE0",
  },
  dark: {
    background: "#071225",
    card: "#0D1B33",
    foreground: "#F8FAFC",
    mutedForeground: "#B2BAC7",
    primary: "#7FA6FF",
    destructive: "#FF6B6B",
    border: "#2E456C",
  },
} as const;
```

- [ ] Write the failing brand contract test first. It must assert the approved token values, Lato package/imports, no Figtree import, no legacy green primary/ring values, both native tab tints, the runtime logo asset, and minimum button target classes.
- [ ] Run `node --test src/components/dashboard/brand-contract.test.mjs`.
- [ ] Confirm RED because the current source still uses Figtree and `#22C55E` / `34 197 94`.
- [ ] Copy the approved binary asset from `.worktrees/ssp-brand-dark-mode/assets/brand/ssp-mark.png` to `assets/brand/ssp-mark.png`; compare checksums so the mark is unchanged.
- [ ] Replace `@expo-google-fonts/figtree` with `@expo-google-fonts/lato`; load `Lato_300Light`, `Lato_400Regular`, `Lato_700Bold`, and `Lato_900Black` in `src/app/_layout.tsx`.
- [ ] Map `font-body`, `font-heading`, and `font-sans` to the loaded Lato faces through the Tailwind v4 theme instead of adding per-screen `fontFamily` styles.
- [ ] Replace light/dark semantic tokens in `global.css` with the approved values. Use `#FF0000` only for non-text brand/live moments; use the accessible semantic destructive tokens for text/actions.
- [ ] Extend `SEMANTIC_COLORS` exactly once for chart/SVG/native consumers and keep it aligned with CSS values.
- [ ] Change both role-native-tab tints from green to the resolved SSP primary colour without replacing `NativeTabs`.
- [ ] Normalize existing Gluestack Button/Card/Text/Heading base styling only where a repeated system-wide rule belongs: Lato roles, 48 dp default action height, restrained radius, semantic focus ring, and no hardcoded palette.
- [ ] Run `node --test src/components/dashboard/brand-contract.test.mjs` and confirm GREEN.
- [ ] Run `npx tsc --noEmit` with a bounded timeout; report a timeout or baseline error rather than silently treating it as a pass.
- [ ] Inspect `git diff -- package.json package-lock.json` and preserve all pre-existing dependency/config changes.
- [ ] Commit only separable brand-foundation hunks with message `feat: establish SSP brand UI foundation`.

---

### Task 3: Unify the Shared Gluestack Product Grammar

**Files:**

- Modify: `src/components/dashboard/DashboardScreen.tsx`
- Modify: `src/components/dashboard/ScreenHeader.tsx`
- Modify: `src/components/dashboard/SectionHeader.tsx`
- Modify: `src/components/dashboard/PerformanceSummaryCard.tsx`
- Modify: `src/components/dashboard/PowerScoreRing.tsx`
- Modify: `src/components/dashboard/GoalProgressList.tsx`
- Modify: `src/components/dashboard/MetricStrip.tsx`
- Modify: `src/components/dashboard/StatCard.tsx`
- Modify: `src/components/dashboard/TargetProgressCard.tsx`
- Modify: `src/components/dashboard/InfoRow.tsx`
- Modify: `src/components/dashboard/RowLeading.tsx`
- Modify: `src/components/dashboard/PlayerRow.tsx`
- Modify: `src/components/dashboard/LeaderboardRow.tsx`
- Modify: `src/components/dashboard/SettingsGroup.tsx`
- Modify: `src/components/dashboard/SettingsRow.tsx`
- Modify: `src/components/dashboard/EmptyState.tsx`
- Modify: `src/components/dashboard/dashboard-helpers.test.mjs`
- Modify: `src/components/dashboard/ux-truth-source.test.mjs`

**Shared contract:** One screen canvas, heading rhythm, summary treatment, grouped-row treatment, empty/state language, and compact metric treatment reused across both roles.

- [ ] Add failing helper/source assertions for semantic backgrounds, brand-resolved SVG colours, accessible summary labels, 48 dp interactive rows/buttons, and absence of legacy green constants.
- [ ] Run the focused dashboard helper and truth tests; confirm RED on the new expectations.
- [ ] Make `DashboardScreen` consume the resolved semantic background from `SEMANTIC_COLORS`; keep safe-area and scrolling behavior intact.
- [ ] Restyle headers and section headers around role/context, concise titles, and one clear trailing action; do not add a new header abstraction.
- [ ] Update the performance summary, goals, metric strip, stat/target cards, list rows, settings groups/rows, and empty state to use the approved spacing, border, radius, icon, and type hierarchy.
- [ ] Replace `PowerScoreRing` hardcoded green/track constants with resolved theme colours and preserve its accessibility label.
- [ ] Ensure every status treatment combines icon/text with colour and every text container can grow at large font scale.
- [ ] Remove one-off shadows, gradients, glow, glass, excessive nested cards, and decorative rounding from touched shared components.
- [ ] Run focused tests and changed-file ESLint.
- [ ] Render one representative shared-component harness or existing Home route in light/dark at 320 and 430 pt before proceeding.
- [ ] Commit only separable shared-grammar hunks with message `feat: unify SSP shared UI grammar`.

---

### Task 4: Refresh Entry, Onboarding, Get Started, and Authentication

**Files:**

- Create: `src/components/onboarding/onboarding-brand-source.test.mjs`
- Modify: `src/app/index.tsx`
- Modify: `src/app/onboarding.tsx`
- Modify: `src/app/get-started.tsx`
- Modify: `src/app/auth.tsx`
- Modify: `src/components/onboarding/OnboardingPage.tsx`
- Modify: `src/components/onboarding/ProgressDots.tsx`
- Modify: `src/components/get-started/motion.tsx`
- Modify: `src/components/get-started/AccountStep.tsx`
- Modify: `src/components/get-started/CoachContactStep.tsx`
- Modify: `src/components/get-started/OrganisationStep.tsx`
- Modify: `src/components/get-started/PersonalDetailsStep.tsx`
- Modify: `src/components/get-started/PhysicalProfileStep.tsx`
- Modify: `src/components/get-started/PlayerTypeStep.tsx`
- Modify: `src/components/get-started/RoleStep.tsx`

**Behavior boundary:** Existing route decisions, role selection, form validation, authentication, and submission behavior do not change.

- [ ] Write the failing onboarding brand/truth test: approved logo asset is used, legacy generic hero/icon treatment is absent, primary/secondary actions remain wired, form labels/errors remain accessible, and reduced-motion logic remains present.
- [ ] Run `node --test src/components/onboarding/onboarding-brand-source.test.mjs` and confirm RED.
- [ ] Use the official mark in entry/auth identity moments without altering or over-repeating it.
- [ ] Rewrite only vague or generic presentation copy needed to explain SSP's combined performance/device value; retain all legal/auth/product truth.
- [ ] Restyle onboarding pages, progress, role choices, form fields, validation, and actions using the shared Lato/token grammar.
- [ ] Keep keyboard avoidance, form focus order, password visibility, loading/disabled states, and error recovery intact.
- [ ] Keep motion between 150–300 ms when enabled; use crossfade/immediate transitions under Reduce Motion.
- [ ] Verify both role branches, invalid/valid form states, keyboard visible, 320/430 pt widths, light/dark, and largest supported font scale.
- [ ] Run the focused onboarding test, existing auth tests if present, changed-file lint, and TypeScript.
- [ ] Commit only separable entry/onboarding/auth hunks with message `feat: refresh SSP entry and onboarding`.

---

### Task 5: Give Coach and Player Home Equal Performance and Device Weight

**Files:**

- Create: `src/components/dashboard/DeviceReadinessCard.tsx`
- Modify: `src/components/dashboard/index.ts`
- Modify: `src/features/devices/device-state.ts`
- Modify: `src/features/devices/device-state.test.mjs`
- Modify: `src/app/(coach)/(tabs)/home.tsx`
- Modify: `src/app/(player)/(tabs)/dashboard.tsx`
- Modify: `src/components/dashboard/ux-truth-source.test.mjs`

**Interfaces:**

```ts
export type DeviceReadiness = {
  state: "ready" | "syncing" | "disconnected" | "attention" | "empty";
  label: string;
  detail: string;
  batteryPercent?: number;
  pendingUploads: number;
};

export function selectDeviceReadiness(
  devices: readonly RegisteredDevice[],
): DeviceReadiness;
```

- [ ] Write failing behavior tests for zero devices, connected/ready, syncing or pending uploads, disconnected, low battery, and firmware-attention precedence.
- [ ] Run `node --test src/features/devices/device-state.test.mjs` and confirm RED only on the new readiness cases.
- [ ] Implement `selectDeviceReadiness` as a pure selector over the current provider data; do not add persistence, polling, BLE, or API calls.
- [ ] Build `DeviceReadinessCard` from existing Gluestack Card/HStack/VStack/Text/Icon/Button primitives. It accepts readiness plus an existing Device Hub route and does not own navigation or data.
- [ ] Compose Coach Home in this order: role/context, team performance summary, organisation device readiness, next session, goals, recent/secondary metrics.
- [ ] Compose Player Home in this order: role/context, personal performance summary, owned-device readiness, today's plan, goals, recent/secondary metrics.
- [ ] Use the same component quality and spacing rhythm for both roles while retaining team-oriented versus personal content.
- [ ] Ensure device states show connection, battery, pending upload/sync, and attention text without relying on colour.
- [ ] Keep all existing mock/current data clearly truthful; do not invent readiness science or benchmarks.
- [ ] Verify every Home action and both Device Hub routes.
- [ ] Run device-state, dashboard helper, and UX-truth tests; run changed-file lint and TypeScript.
- [ ] Capture paired Coach/Player Home screenshots in light/dark at 320, 390, and 430 pt plus largest text.
- [ ] Commit only separable Home/readiness hunks with message `feat: balance SSP home performance and device readiness`.

---

### Task 6: Refresh Analytics, History, Charts, and Session Details

**Files:**

- Modify: `src/app/(coach)/(tabs)/analytics.tsx`
- Modify: `src/app/(player)/(tabs)/analytics.tsx`
- Modify: `src/app/(coach)/session/[id].tsx`
- Modify: `src/app/(player)/session/[id].tsx`
- Modify: `src/components/dashboard/ChartCard.tsx`
- Modify: `src/components/dashboard/charts/TimeSeriesChart.tsx`
- Modify: `src/components/dashboard/charts/BarChartMock.tsx`
- Modify: `src/components/dashboard/FootballPitchHeatmap.tsx`
- Modify: `src/components/dashboard/SessionHistorySection.tsx`
- Modify: `src/components/dashboard/SessionDetailScreen.tsx`
- Modify: existing chart/heatmap/session tests under `src/components/dashboard/`
- Modify: `src/components/dashboard/session-history-source.test.mjs`

**Behavior boundary:** Time-range controls continue to switch their real current datasets; session navigation, IDs, chronology, and units remain unchanged.

- [ ] Update failing tests first for SSP chart colours, accessible min/max/latest/direction summaries, selected range state, visible units, chronological rows, and truthful session drill-down.
- [ ] Run the chart geometry, heatmap density, session-history, and source tests; confirm RED on only the new visual contract.
- [ ] Restyle range controls as conventional selected controls with adequate targets and no false affordance.
- [ ] Place unit, current value, comparison context, and selected range close to each chart.
- [ ] Use SSP blue for primary series and reserve SSP red for a meaningful threshold/comparison/attention role.
- [ ] Replace the green/yellow/orange heatmap palette with a tested blue-to-red density scale that remains legible over the pitch and does not imply unsupported zones.
- [ ] Preserve numeric axes, geometry, screen-reader summaries, and reduce-motion behavior.
- [ ] Restyle chronological history and session details for fast scanning; preserve previous/next/back behavior and backend UUID/firmware ID separation.
- [ ] Verify empty, one-point, repeated-value, missing-session, and long-unit/large-text states.
- [ ] Run all focused analytics/session tests, changed-file lint, TypeScript, and a web route smoke export.
- [ ] Capture Coach/Player analytics and one session detail in light/dark at compact and expanded widths.
- [ ] Commit only separable analytics/history hunks with message `feat: refresh SSP analytics and session history`.

---

### Task 7: Refresh Squad, Trainer, Team, Organisation, Profile, and Settings

**Files:**

- Modify: `src/app/(coach)/(tabs)/squad.tsx`
- Modify: `src/app/(player)/(tabs)/trainer.tsx`
- Modify: `src/app/(coach)/team.tsx`
- Modify: `src/app/(player)/team.tsx`
- Modify: `src/app/(coach)/organisation.tsx`
- Modify: `src/app/(player)/organisation.tsx`
- Modify: `src/app/(coach)/(tabs)/profile.tsx`
- Modify: `src/app/(player)/(tabs)/profile.tsx`
- Modify: `src/components/dashboard/PlayerRow.tsx`
- Modify: `src/components/dashboard/CoachFeedbackFeed.tsx`
- Modify: `src/components/dashboard/SettingsGroup.tsx`
- Modify: `src/components/dashboard/SettingsRow.tsx`
- Modify: `src/components/dashboard/ux-truth-source.test.mjs`

- [ ] Add failing contract assertions for native list/group composition, search/filter truth, shared logout usage, semantic destructive styling, and no enabled unavailable organisation/team actions.
- [ ] Run the focused source and coach-feedback tests and confirm RED on the new expectations.
- [ ] Replace dashboard-like mosaics with searchable/list-based composition for Squad and Trainer.
- [ ] Standardize identity rows around one meaningful status and a truthful detail destination/action.
- [ ] Restyle Team and Organisation as stable information/list surfaces; explain unavailable state and the next valid action without simulating backend success.
- [ ] Restyle both Profile tabs with the same grouped settings grammar and preserve shared theme/account/device/organisation/local-session behavior.
- [ ] Confirm local logout still uses the existing shared implementation and that cleanup failures cannot block intended navigation.
- [ ] Verify search/filter empty states, role scope, destructive confirmation, light/dark, large text, and screen-reader ordering.
- [ ] Run focused tests, changed-file lint, TypeScript, and route smoke checks.
- [ ] Commit only separable people/settings hunks with message `feat: refresh SSP people and settings surfaces`.

---

### Task 8: Refresh Device Hub and Shared Device Status Components

**Files:**

- Modify: `src/features/devices/DeviceHubScreen.tsx`
- Modify: `src/features/devices/components/DemoModeBanner.tsx`
- Modify: `src/features/devices/components/DeviceStatusBadge.tsx`
- Modify: `src/features/devices/components/DeviceRow.tsx`
- Modify: `src/features/devices/components/SessionCapacity.tsx`
- Modify: `src/features/devices/device-ui-source.test.mjs`
- Modify: `src/app/(coach)/device.tsx` only if its thin route wrapper needs brand-safe chrome
- Modify: `src/app/(player)/device.tsx` only if its thin route wrapper needs brand-safe chrome

- [ ] Add failing device UI assertions for stable identity/status structure, icon+label states, role-scoped inventory, clear Demo truth, 48 dp rows, and visible empty/loading/operation states.
- [ ] Run `node --test src/features/devices/device-state.test.mjs src/features/devices/device-ui-source.test.mjs` and confirm RED on the new UI contract.
- [ ] Lead Device Hub with role-accurate scope and operational summary, then use native list rows for inventory.
- [ ] Show identity, connection, battery, pending uploads/session capacity, firmware attention, and last contact in a stable row hierarchy.
- [ ] Give only one clear priority to add/sync/update/retry as current state requires; keep unsupported operations explanatory.
- [ ] Preserve Coach organisation inventory and Player-owned device visibility exactly.
- [ ] Keep Demo labeling wherever operations remain simulated and live labeling wherever current providers genuinely perform work.
- [ ] Verify no-device, disconnected, syncing, attention, operation-failure, and recovery states in both roles.
- [ ] Run focused tests, changed-file lint, TypeScript, and native navigation smoke checks.
- [ ] Capture paired Coach/Player Hub screens in light/dark and large text.
- [ ] Commit only separable Hub/component hunks with message `feat: refresh SSP device hub`.

---

### Task 9: Refresh Pairing, Device Details, and Firmware Update UI

**Files:**

- Modify: `src/features/devices/AddDeviceScreen.tsx`
- Modify: `src/features/devices/DeviceDetailsScreen.tsx`
- Modify: `src/features/devices/components/FirmwareUpdateSheet.tsx`
- Modify: `src/features/devices/device-state.test.mjs`
- Modify: `src/features/devices/device-ui-source.test.mjs`
- Verify only unless a wrapper defect exists: `src/app/(coach)/device/add.tsx`
- Verify only unless a wrapper defect exists: `src/app/(player)/device/add.tsx`
- Verify only unless a wrapper defect exists: `src/app/(coach)/device/[id].tsx`
- Verify only unless a wrapper defect exists: `src/app/(player)/device/[id].tsx`

- [ ] Add failing expectations for pairing-step semantics, selected/discovered state, validation, retry, stable detail facts, low-battery update blocking, progress, success, and protected back navigation.
- [ ] Run the device state/UI tests and confirm RED on the new expectations.
- [ ] Restyle pairing as a calm native step flow: discovery, selection/identity, ownership/confirmation, outcome.
- [ ] Preserve scan timing, Demo/live truth, validation, retry, and role-specific assignment behavior.
- [ ] Lead Device Details with identity and operational state; group battery, sync, ownership, firmware, capacity, warranty, and activity without a card for every row.
- [ ] Restyle Firmware Update Sheet states—checking, low battery, up to date, ready, updating, success, failure—without altering timing or reducer/provider contracts.
- [ ] Keep destructive unlink confirmation, device name, native back behavior, and `usePreventRemove`/dismiss fallback behavior intact.
- [ ] Verify each state at compact width, large text, light/dark, Reduce Motion, screen reader, and Android system Back where available.
- [ ] Run device tests, changed-file lint, TypeScript, and route smoke checks.
- [ ] Commit only separable pairing/detail/firmware hunks with message `feat: refresh SSP device operations`.

---

### Task 10: Refresh Live Tracking and Firmware-Integrated Surfaces

**Files:**

- Modify: `src/features/tracker/FirmwareTrackerScreen.tsx`
- Modify: presentation-only tracker components if they already exist under `src/features/tracker/`
- Modify: `src/app/(coach)/device/firmware.tsx` only if its thin wrapper needs brand-safe chrome
- Modify: `src/app/(player)/device/firmware.tsx` only if its thin wrapper needs brand-safe chrome
- Modify: focused tracker source/behavior tests under `src/features/tracker/`
- Do not modify protocol/service files unless a pre-existing test proves a UI integration defect requires it

**Preserved contracts:** Foreground location only, existing BLE request/result matching, current API adapters, backend UUIDs separate from 16-bit firmware session IDs, and honest hardware-pending state.

- [ ] Write failing presentation/source assertions for visible live/idle/connecting/offline/failure states, elapsed context, connection quality, one primary start/stop action, disabled unavailable actions, and Reduce Motion.
- [ ] Run existing tracker protocol/sync tests plus the new focused UI contract and confirm RED only on presentation expectations.
- [ ] Recompose the tracker screen so live state, elapsed context, connection quality, and primary action precede secondary telemetry.
- [ ] Make recording unmistakable with icon, label, and exact brand red as a non-text/live emphasis; do not rely on colour alone.
- [ ] Keep phone-GPS assistance explicitly user-triggered and preserve foreground-location constraints.
- [ ] Preserve every current loading/error/retry path and avoid changing BLE/API calls while restyling their presentation.
- [ ] Verify idle, requesting permission, connecting, live, stopping, upload pending, disconnected, failure, and recovery states.
- [ ] Run protocol/sync/API-adapter tests, changed-file lint, TypeScript, and Expo export.
- [ ] Record real SSP-S1 verification as hardware-pending unless it is actually completed on a native development build.
- [ ] Commit only separable tracker presentation hunks with message `feat: refresh SSP live tracking UI`.

---

### Task 11: Run the System-Wide Impeccable Audit and Finish Review

**Files:**

- Create: `DESIGN.md`
- Create: `docs/superpowers/specs/2026-08-11-system-wide-brand-ui-refresh-walkthrough.md`
- Modify: any in-scope UI file only when a reproduced audit issue requires the smallest shared fix
- Modify: this plan to mark verified completion and record open gates

- [ ] Start the app from a clean Metro cache and enumerate every route in the approved scope for both roles.
- [ ] Run Impeccable audit on the full native surface, then its finish reviewer after fixes. Treat review findings as evidence to verify, not automatic edits.
- [ ] Inspect one representative state from every screen family in light and dark at 320, 375, 390, and 430 pt; include an expanded/tablet window where practical.
- [ ] Repeat the representative matrix at largest supported font scaling and with Reduce Motion enabled.
- [ ] Verify iOS safe areas, native tabs/stacks/sheets, Dynamic Type, keyboard states, screen-reader labels/order, and 44 pt minimum targets.
- [ ] Verify Android status/navigation/cutout/keyboard insets, system/predictive Back where available, screen-reader semantics, and 48 dp minimum targets.
- [ ] Inspect loading, empty, ready, live, connecting/syncing, disconnected, attention, completed, failed/retry, and disabled/unavailable states wherever applicable.
- [ ] Activate every visible control and record its real effect or deliberate disabled/informational state.
- [ ] Run one batched visual fix pass, then one confirmation pass; avoid endless isolated polish loops.
- [ ] Create `DESIGN.md` from the implementation: palette, Lato roles, spacing, radii, component grammar, chart rules, logo rules, light/dark behavior, and native adaptation.
- [ ] Write the walkthrough report with route/state evidence, screenshots, commands, results, baseline failures, hardware-pending checks, and any remaining risk.

**Final automated gate:**

```bash
node --test $(find src -name '*.test.mjs' -print)
npx vitest run
npx tsc --noEmit
npx eslint \
  src/theme.tsx \
  src/app \
  src/components/dashboard \
  src/components/onboarding \
  src/components/get-started \
  src/features/devices \
  src/features/tracker
npx expo export --platform web
git diff --check
git status --short
```

- [ ] Record exact pass/fail/timeout counts; separate changed-file issues from repository baseline issues.
- [ ] Inspect `git diff` and `git diff --cached` for unrelated changes, raw legacy green, Figtree, modified logo binaries, false controls, and accidental contract changes.
- [ ] If all separable scoped changes are verified, commit final audit fixes/docs with message `docs: verify SSP system-wide UI refresh`.
- [ ] Do not mark the task complete until Coach and Player visual evidence is balanced and all non-hardware acceptance criteria are either passed or explicitly documented as open.

## Execution Notes

### Approved Inputs

- [x] Whole application scope approved.
- [x] Coach and Player priority approved as equal.
- [x] Performance and device emphasis approved as an equal blend.
- [x] Official SSP brand standards approved as binding.
- [x] “Premium sports application, played straight” selected.
- [x] Catapult Vector and Strava selected as quality references.
- [x] Written design specification approved on 2026-08-11.
- [ ] High-fidelity Coach/Player composition selected: _pending Task 1_.

### Baseline and Task Results

Add dated entries here during implementation. Each entry must include task, changed files, focused command results, visual evidence paths, commit hash or `not committed — overlapping user work`, and open gates.
