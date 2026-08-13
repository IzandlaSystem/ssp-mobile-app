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

- [x] Use Impeccable's native visualize workflow to render three portrait compositions for Coach Home and three parallel compositions for Player Home.
- [x] Keep all six compositions within the selected “premium sports application, played straight” direction and official SSP palette.
- [x] Hold content hierarchy constant across the three choices: current context, performance summary, device readiness, next session/today plan, goals/recent activity.
- [x] Vary composition and emphasis only; do not introduce new product features or unsupported data.
- [x] Include the exact unmodified SSP mark, Lato hierarchy, light-mode base, and a dark-mode inset/detail in each composition set.
- [x] Write the sidecar JSON prompt and source references for every composition.
- [x] Present Coach and Player sets together so equal quality can be judged directly.
- [x] Record the user's selected/combined composition in **Execution Notes**.
- [x] Stop and revise the compositions if the user does not approve them; do not infer approval from silence.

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

- [x] Write the failing brand contract test first. It must assert the approved token values, Lato package/imports, no Figtree import, no legacy green primary/ring values, both native tab tints, the runtime logo asset, and minimum button target classes.
- [x] Run `node --test src/components/dashboard/brand-contract.test.mjs`.
- [x] Confirm RED because the current source still uses Figtree and `#22C55E` / `34 197 94`.
- [x] Copy the approved binary asset from `.worktrees/ssp-brand-dark-mode/assets/brand/ssp-mark.png` to `assets/brand/ssp-mark.png`; compare checksums so the mark is unchanged.
- [x] Replace `@expo-google-fonts/figtree` with `@expo-google-fonts/lato`; load `Lato_300Light`, `Lato_400Regular`, `Lato_700Bold`, and `Lato_900Black` in `src/app/_layout.tsx`.
- [x] Map `font-body`, `font-heading`, and `font-sans` to the loaded Lato faces through the Tailwind v4 theme instead of adding per-screen `fontFamily` styles.
- [x] Replace light/dark semantic tokens in `global.css` with the approved values. Use `#FF0000` only for non-text brand/live moments; use the accessible semantic destructive tokens for text/actions.
- [x] Extend `SEMANTIC_COLORS` exactly once for chart/SVG/native consumers and keep it aligned with CSS values.
- [x] Change both role-native-tab tints from green to the resolved SSP primary colour without replacing `NativeTabs`.
- [x] Normalize existing Gluestack Button/Card/Text/Heading base styling only where a repeated system-wide rule belongs: Lato roles, 48 dp default action height, restrained radius, semantic focus ring, and no hardcoded palette.
- [x] Run `node --test src/components/dashboard/brand-contract.test.mjs` and confirm GREEN.
- [x] Run `npx tsc --noEmit` with a bounded timeout; report a timeout or baseline error rather than silently treating it as a pass.
- [x] Inspect `git diff -- package.json package-lock.json` and preserve all pre-existing dependency/config changes.
- [x] Commit only separable brand-foundation hunks with message `feat: establish SSP brand UI foundation`.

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

- [x] Add failing helper/source assertions for semantic backgrounds, brand-resolved SVG colours, accessible summary labels, 48 dp interactive rows/buttons, and absence of legacy green constants.
- [x] Run the focused dashboard helper and truth tests; confirm RED on the new expectations.
- [x] Make `DashboardScreen` consume the resolved semantic background from `SEMANTIC_COLORS`; keep safe-area and scrolling behavior intact.
- [x] Restyle headers and section headers around role/context, concise titles, and one clear trailing action; do not add a new header abstraction.
- [x] Update the performance summary, goals, metric strip, stat/target cards, list rows, settings groups/rows, and empty state to use the approved spacing, border, radius, icon, and type hierarchy.
- [x] Replace `PowerScoreRing` hardcoded green/track constants with resolved theme colours and preserve its accessibility label.
- [x] Ensure every status treatment combines icon/text with colour and every text container can grow at large font scale.
- [x] Remove one-off shadows, gradients, glow, glass, excessive nested cards, and decorative rounding from touched shared components.
- [x] Run focused tests and changed-file ESLint.
- [ ] Render one representative shared-component harness or existing Home route in light/dark at 320 and 430 pt before proceeding. _Open: no simulator/device/Metro process was available during the bounded Task 3 check; carry into the integrated visual matrix._
- [x] Commit only separable shared-grammar hunks with message `feat: unify SSP shared UI grammar`.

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

- [x] Write the failing onboarding brand/truth test: approved logo asset is used, legacy generic hero/icon treatment is absent, primary/secondary actions remain wired, form labels/errors remain accessible, and reduced-motion logic remains present.
- [x] Run `node --test src/components/onboarding/onboarding-brand-source.test.mjs` and confirm RED.
- [x] Use the official mark in entry/auth identity moments without altering or over-repeating it.
- [x] Rewrite only vague or generic presentation copy needed to explain SSP's combined performance/device value; retain all legal/auth/product truth.
- [x] Restyle onboarding pages, progress, role choices, form fields, validation, and actions using the shared Lato/token grammar.
- [x] Keep keyboard avoidance, form focus order, password visibility, loading/disabled states, and error recovery intact.
- [x] Keep motion between 150–300 ms when enabled; use crossfade/immediate transitions under Reduce Motion.
- [ ] Verify both role branches, invalid/valid form states, keyboard visible, 320/430 pt widths, light/dark, and largest supported font scale. _Open: no booted native target was available during the bounded check; carry into the integrated visual matrix._
- [x] Run the focused onboarding test, existing auth tests if present, changed-file lint, and TypeScript.
- [x] Commit only separable entry/onboarding/auth hunks with message `feat: refresh SSP entry and onboarding`. _Approved no-commit checkpoint: `index.tsx` and `auth.tsx` overlap user-owned auth/session hunks, so no atomic task commit was safe._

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

- [x] Write failing behavior tests for zero devices, connected/ready, syncing or pending uploads, disconnected, low battery, and firmware-attention precedence.
- [x] Run `node --test src/features/devices/device-state.test.mjs` and confirm RED only on the new readiness cases.
- [x] Implement `selectDeviceReadiness` as a pure selector over the current provider data; do not add persistence, polling, BLE, or API calls.
- [x] Build `DeviceReadinessCard` from existing Gluestack Card/HStack/VStack/Text/Icon/Button primitives. It accepts readiness plus an existing Device Hub route and does not own navigation or data.
- [x] Compose Coach Home in this order: role/context, team performance summary, organisation device readiness, next session, goals, recent/secondary metrics.
- [x] Compose Player Home in this order: role/context, personal performance summary, owned-device readiness, today's plan, goals, recent/secondary metrics.
- [x] Use the same component quality and spacing rhythm for both roles while retaining team-oriented versus personal content.
- [x] Ensure device states show connection, battery, pending upload/sync, and attention text without relying on colour.
- [x] Keep all existing mock/current data clearly truthful; do not invent readiness science or benchmarks.
- [x] Verify every Home action and both Device Hub routes.
- [x] Run device-state, dashboard helper, and UX-truth tests; run changed-file lint and TypeScript.
- [ ] Capture paired Coach/Player Home screenshots in light/dark at 320, 390, and 430 pt plus largest text. _Open: no booted simulator or Metro listener was available during the bounded check; carry into integrated visual matrix._
- [x] Commit only separable Home/readiness hunks with message `feat: balance SSP home performance and device readiness`.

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

- [x] Update failing tests first for SSP chart colours, accessible min/max/latest/direction summaries, selected range state, visible units, chronological rows, and truthful session drill-down.
- [x] Run the chart geometry, heatmap density, session-history, and source tests; confirm RED on only the new visual contract.
- [x] Restyle range controls as conventional selected controls with adequate targets and no false affordance.
- [x] Place unit, current value, comparison context, and selected range close to each chart.
- [x] Use SSP blue for primary series and reserve SSP red for a meaningful threshold/comparison/attention role.
- [x] Replace the green/yellow/orange heatmap palette with a tested blue-to-red density scale that remains legible over the pitch and does not imply unsupported zones.
- [x] Preserve numeric axes, geometry, screen-reader summaries, and reduce-motion behavior.
- [x] Restyle chronological history and session details for fast scanning; preserve previous/next/back behavior and backend UUID/firmware ID separation.
- [x] Verify empty, one-point, repeated-value, missing-session, and long-unit/large-text states through focused contracts; native large-text evidence remains open.
- [x] Run all focused analytics/session tests, changed-file lint, TypeScript, and a web route smoke export.
- [ ] Capture Coach/Player analytics and one session detail in light/dark at compact and expanded widths.
- [ ] Commit only separable analytics/history hunks with message `feat: refresh SSP analytics and session history`. No commit: required files overlap preserved user-owned API/session work.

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

- [x] Add failing contract assertions for native list/group composition, search/filter truth, shared logout usage, semantic destructive styling, and no enabled unavailable organisation/team actions.
- [x] Run the focused source and coach-feedback tests and confirm RED on the new expectations.
- [x] Replace dashboard-like mosaics with searchable/list-based composition for Squad and Trainer.
- [x] Standardize identity rows around one meaningful status and no false detail action.
- [x] Restyle Team and Organisation as stable information/list surfaces; explain unavailable state and the next valid action without simulating backend success.
- [x] Restyle both Profile tabs with the same grouped settings grammar and preserve account/device/organisation/local-session behavior.
- [x] Confirm local logout uses one shared confirmed implementation and cleanup failures cannot block intended navigation.
- [ ] Verify search/filter empty states, role scope, destructive confirmation, light/dark, large text, and screen-reader ordering. Static state/a11y contracts pass; native runtime matrix remains open.
- [x] Run focused tests, changed-file lint, TypeScript, and route smoke checks.
- [ ] Commit only separable people/settings hunks with message `feat: refresh SSP people and settings surfaces`. No commit: shared source tests and profile files overlap preserved user-owned API/auth work.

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

- [x] Add failing device UI assertions for stable identity/status structure, icon+label states, role-scoped inventory, clear Demo truth, 48 dp rows, and visible empty/loading/operation states.
- [x] Run `node --test src/features/devices/device-state.test.mjs src/features/devices/device-ui-source.test.mjs` and confirm RED on the new UI contract.
- [x] Lead Device Hub with role-accurate scope and operational summary, then use native list rows for inventory.
- [x] Show identity, connection, battery, pending uploads/session capacity, firmware attention, and last contact in a stable row hierarchy.
- [x] Give only one clear priority to add/sync/update/review as current state requires; keep unsupported operations explanatory.
- [x] Preserve Coach organisation inventory and Player-owned device visibility exactly.
- [x] Keep Demo labeling wherever operations remain simulated and live labeling wherever current providers genuinely perform work.
- [x] Verify no-device, loading, disconnected, syncing, attention, operation-failure, and recovery states through focused contracts.
- [ ] Run focused tests, changed-file lint, TypeScript, and native navigation smoke checks. Tests, lint, and TypeScript pass; native smoke remains open.
- [ ] Capture paired Coach/Player Hub screens in light/dark and large text.
- [ ] Commit only separable Hub/component hunks with message `feat: refresh SSP device hub`. No commit: Hub/state files overlap preserved live-firmware and Task 7 session-reset work.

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

- [x] Add failing expectations for pairing-step semantics, selected/discovered state, validation, retry, stable detail facts, low-battery update blocking, progress, success, failure, and protected back navigation.
- [x] Run the device state/UI tests and confirm RED on the missing firmware failure contract.
- [x] Verify the existing calm native pairing flow: discovery, selection/identity, ownership/confirmation, outcome.
- [x] Preserve scan timing, Demo/live truth, validation, retry, and role-specific assignment behavior.
- [x] Verify Device Details leads with identity and grouped operational facts for battery, sync, ownership, firmware, capacity, warranty, and activity.
- [x] Complete Firmware Update Sheet states—checking, low battery, up to date, ready, updating, success, failure—without altering timing or reducer/provider contracts.
- [x] Keep destructive unlink confirmation, device name, native back behavior, and `usePreventRemove`/dismiss fallback behavior intact.
- [ ] Verify each state at compact width, large text, light/dark, Reduce Motion, screen reader, and Android system Back where available. Static contracts pass; native runtime matrix remains open.
- [x] Run device tests, changed-file lint, TypeScript, and route smoke checks.
- [ ] Commit only separable pairing/detail/firmware hunks with message `feat: refresh SSP device operations`. No commit: shared device source test overlaps Task 8/user-owned work.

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

- [x] Write failing presentation/source assertions for visible live/idle/connecting/offline/failure states, elapsed context, connection quality, one primary start/stop action, disabled unavailable actions, and Reduce Motion.
- [x] Run existing tracker protocol/sync tests plus the new focused UI contract and confirm RED only on presentation expectations.
- [x] Recompose the tracker screen so live state, elapsed context, connection quality, and primary action precede secondary telemetry.
- [x] Make recording unmistakable with icon, label, and exact brand red as a non-text/live emphasis; do not rely on colour alone.
- [x] Keep phone-GPS assistance explicitly user-triggered and preserve foreground-location constraints.
- [x] Preserve every current loading/error/retry path and avoid changing BLE/API calls while restyling their presentation.
- [x] Verify idle, requesting permission, connecting, live, stopping, uploading, disconnected, failure, and recovery states through focused contracts.
- [ ] Run protocol/sync/API-adapter tests, changed-file lint, TypeScript, and Expo export. Tests, lint, and export pass; fresh Task 10 TypeScript remains open after a redundant run stalled.
- [x] Record real SSP-S1 verification as hardware-pending; no native hardware proof was completed.
- [ ] Commit only separable tracker presentation hunks with message `feat: refresh SSP live tracking UI`. No commit: the tracker tree pre-existed as untracked user-owned work.

---

### Task 11: Run the System-Wide Impeccable Audit and Finish Review

**Files:**

- Create: `DESIGN.md`
- Create: `docs/superpowers/specs/2026-08-11-system-wide-brand-ui-refresh-walkthrough.md`
- Modify: any in-scope UI file only when a reproduced audit issue requires the smallest shared fix
- Modify: this plan to mark verified completion and record open gates

- [ ] Start the app from a clean Metro cache and enumerate every route in the approved scope for both roles. Routes enumerated statically; no simulator/Android target was available for native start.
- [ ] Run Impeccable audit on the full native surface, then its finish reviewer after fixes. Static audit and fixes complete at 15/20; native finish review remains open.
- [ ] Inspect one representative state from every screen family in light and dark at 320, 375, 390, and 430 pt; include an expanded/tablet window where practical.
- [x] Repeat the representative matrix at largest supported font scaling and with Reduce Motion enabled. iOS maximum Dynamic Type passes after the focused correction; Android representative font scale 1.3 passed onboarding.
- [ ] Verify iOS safe areas, native tabs/stacks/sheets, Dynamic Type, keyboard states, screen-reader labels/order, and 44 pt minimum targets. Representative safe-area/tab/AX labels and maximum Dynamic Type pass; keyboard and spoken order remain open.
- [ ] Verify Android status/navigation/cutout/keyboard insets, system/predictive Back where available, screen-reader semantics, and 48 dp minimum targets. Representative insets/labels/targets and cold direct-route system Back pass; keyboard/predictive gesture remain open.
- [ ] Inspect loading, empty, ready, live, connecting/syncing, disconnected, attention, completed, failed/retry, and disabled/unavailable states wherever applicable.
- [ ] Activate every visible control and record its real effect or deliberate disabled/informational state.
- [ ] Run one batched visual fix pass, then one confirmation pass; avoid endless isolated polish loops.
- [x] Create `DESIGN.md` from the implementation: palette, Lato roles, spacing, radii, component grammar, chart rules, logo rules, light/dark behavior, and native adaptation.
- [x] Write the walkthrough report with route/state evidence, screenshots, commands, results, baseline failures, hardware-pending checks, and any remaining risk.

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

- [x] Record exact pass/fail/timeout counts; separate changed-file issues from repository baseline issues.
- [x] Inspect `git diff` and `git diff --cached` for unrelated changes, raw legacy green, Figtree, modified logo binaries, false controls, and accidental contract changes.
- [ ] If all separable scoped changes are verified, commit final audit fixes/docs with message `docs: verify SSP system-wide UI refresh`.
- [x] Do not mark the task complete until Coach and Player visual evidence is balanced and all non-hardware acceptance criteria are either passed or explicitly documented as open. Open native-coverage, generated-component TypeScript baseline, and hardware gates are documented; Task 11 remains `DONE_WITH_CONCERNS`, not release-complete.

## Execution Notes

### Approved Inputs

- [x] Whole application scope approved.
- [x] Coach and Player priority approved as equal.
- [x] Performance and device emphasis approved as an equal blend.
- [x] Official SSP brand standards approved as binding.
- [x] “Premium sports application, played straight” selected.
- [x] Catapult Vector and Strava selected as quality references.
- [x] Written design specification approved on 2026-08-11.
- [x] High-fidelity Coach/Player composition selected: A's dominant hierarchy blended with C's aligned readiness rows, approved 2026-08-12. Approved north stars: `.impeccable/mocks/coach-home-approved.png` and `.impeccable/mocks/player-home-approved.png`.

### Baseline and Task Results

Add dated entries here during implementation. Each entry must include task, changed files, focused command results, visual evidence paths, commit hash or `not committed — overlapping user work`, and open gates.

- 2026-08-12 — Task 1 complete. Generated three paired Coach/Player composition options and recorded prompt sidecars. User approved the recommended blend: A hierarchy plus C readiness rows. Resolved north stars and implementation inventory live under `.impeccable/`; generated values remain directional rather than product truth. Commit: not committed — the plan explicitly keeps generated visual choices uncommitted unless requested.
- 2026-08-12 — Pre-implementation dirty baseline captured before Task 2. Modified tracked paths: `.env.example`, `app.json`, this plan, `package-lock.json`, `package.json`, Coach Analytics/Profile/layout/device routes, Player Analytics/Profile/layout/device routes, `src/app/auth.tsx`, `src/app/index.tsx`, `SessionDetailScreen.tsx`, dashboard session-history/UX-truth tests, `DeviceHubScreen.tsx`, and `src/lib/session.ts`. Existing untracked paths: installed Impeccable files under `.agents/`, `.claude/`, `.codex/`, `.impeccable/`; both role firmware routes; `src/features/tracker/`; `src/hooks/`; API/Supabase adapter and test files; `tmp/`; and `vitest.config.ts`. Preserve all unrelated hunks.
- 2026-08-12 — Task 2 complete. Commit `a500175`. Exact SSP mark checksum matched; Lato and approved semantic tokens installed; four-tab native navigation preserved. Contract 4/4, Vitest 15/15, legacy 93/93, ESLint, TypeScript, web export and diff checks pass. Independent review: spec compliant and quality approved, no findings. Existing npm audit findings and native visual validation remain open final gates.
- 2026-08-12 — Task 3 complete with runtime visual gate open. Commits `d778155` and `89f2815`. Focused 16/16, full 113/113, ESLint and TypeScript pass. Review initially found incomplete 48×48 targets and an iconless trend badge; TDD fixes added both-dimension targets, icon+text+colour semantics, and regression coverage. Re-review approved with no remaining code findings. Representative 320/430 light/dark capture remains open.
- 2026-08-12 — Task 4 complete as a verified no-commit checkpoint. Focused/relevant 20/20, changed-file ESLint, TypeScript and diff checks pass. Review fixes removed an unsupported provisioning claim, guarded concurrent keyboard/button sign-in, and removed a duplicate SSP screen-reader announcement; re-review approved. No commit was made because presentation changes in `index.tsx` and `auth.tsx` overlap user-owned auth/session work. Native role/state/keyboard/light-dark/large-text matrix remains open.
- 2026-08-12 — Task 5 complete with visual matrix open. Commits `7004f43` and `9432d38`. Pure readiness precedence is firmware, low battery, pending uploads, disconnected, ready; no unsupported syncing claim. Coach/Player use equal performance → readiness → plan → goals → secondary composition and truthful role-scoped Device Hub actions. Review fixes aligned icon/label/trailing-value rows and made status icon/text/semantic colour state-driven. Focused 42/42, ESLint, TypeScript and diff checks pass; re-review approved. Native light/dark 320/390/430 and largest-text screenshots remain open.
- 2026-08-12 — Task 11 representative native matrix run. iOS 26.4 iPhone 17 and Android 17 `SSP_Pixel_9` native development builds succeeded; clean Metro bundled both. Coach/Player default-text Home hierarchy, phone safe areas, native tabs, representative AX labels, Android UIAutomator labels/48 dp bounds, and Reduce Motion setting/provider wiring passed. Release findings: P1 iOS maximum Dynamic Type clipping/overlap, P1 Android system Dark mode not reaching Gluestack surfaces, P1 Android direct Device Hub Back returning to onboarding, and P2 iOS Device row name compression beside badges. Evidence: `.superpowers/sdd/screenshots/task-11-native-matrix/`. No UI source fix was made in this audit-only pass; physical-device, full route/control, keyboard, expanded-window, spoken-audio, and SSP-S1 gates remain open.
- 2026-08-12 — Task 11 native correction pass complete as an uncommitted dirty-tree checkpoint. The four reproduced defects pass together: iOS maximum text uses responsive stacking, bounded visual scaling, and native-tab scroll clearance; Android system mode clears the app override with `unspecified`; role stacks anchor deep links at `(tabs)`; Device badges moved below the full-width name. Native evidence is in `.superpowers/sdd/screenshots/task-11-native-matrix/*fixed*`. Verified gates: Vitest 15/15, legacy Node 149/149, touched-file ESLint exit 0, web export 4,291 modules, and `git diff --check` clean. Full TypeScript now completes with exit 2 on nine diagnostics in six generated Gluestack component files outside this correction scope; repository-wide lint remains red on 73 pre-existing generated UI-kit errors. No physical device was attached; physical-device/SSP-S1, expanded-window, keyboard, full route/control, and spoken-audio gates remain open.
