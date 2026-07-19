# Native Navigation, Dashboard, and Analytics Modernization Plan

> **For agentic workers:** REQUIRED SUB-SKILL: use `subagent-driven-development` to execute this plan task-by-task. Every checkbox is a durable resume point; start at the first unchecked item and do not repeat completed work.

**Goal:** Give the coach and player experiences genuinely native iOS/Android bottom navigation, modern role-specific dashboards, readable smooth charts with numbered axes, and a dated coach-feedback feed, while correcting misleading UX affordances found in the walkthrough.

**Architecture:** Replace JavaScript tabs with Expo Router SDK 56 `NativeTabs` and move detail routes behind role-level stacks so only four routes participate in each tab bar. Consolidate the duplicated SVG charts into one accessible time-series primitive, and modernize both dashboards with a small set of shared Gluestack primitives plus role-specific composition. Keep all data local/mock for this pass, but every visible filter and control must truthfully change local UI state or be presented as non-interactive information.

**Tech Stack:** Expo SDK 56, React Native 0.85, Expo Router 56, `expo-router/unstable-native-tabs`, TypeScript, Gluestack UI v5, NativeWind v5/Tailwind v4, `react-native-svg`, Figtree, Lucide (in-content icons), iOS Simulator / Android Emulator.

## Global Constraints

- Preserve the existing slate + green semantic token system in `global.css`; do not adopt the stale red palette in `design-system/ssp-mobile/MASTER.md`.
- Use Gluestack components and their built-in props first, then semantic-token `className` values. No new UI library.
- Native tab icons use SF Symbols on iOS and Material Symbols on Android through `NativeTabs.Trigger.Icon`; in-content icons remain Lucide through Gluestack `Icon`.
- Keep four stable tabs per role. iOS and Android receive their platform system tab bars, not a custom imitation.
- Keep touch targets at least 44pt on iOS and 48dp on Android, with labels and screen-reader names.
- Support light/dark mode, Dynamic Type, reduced motion, and safe areas.
- Use the existing mock-data layer. Do not add APIs, BLE work, Supabase work, persistence, or a chart dependency.
- Ponytail rule: reuse existing data and components, delete duplicate chart code, and avoid abstractions with only one consumer.
- Do not alter unrelated user changes in the current dirty worktree.

## Current Baseline and Resume Ledger

- [x] Read `2026-07-19-dashboard-visual-walkthrough-report.md` and both dashboard specs.
- [x] Consult the local Gluestack MCP in order: metadata, component selection, full docs.
- [x] Run UI/UX Pro Max searches for dashboard, native navigation, charts, feedback/feed, and React Native.
- [x] Inspect the live iPhone 17 simulator.
- [x] Run `npx tsc --noEmit`: passes with zero errors on 2026-07-19.
- [x] Run `npm run lint`: baseline is 74 errors and 81 warnings, mainly generated Gluestack files; one existing source error is in `src/app/index.tsx`.
- [x] User approves this plan.
- [x] Implementation branch/worktree strategy is confirmed without disturbing existing changes: work in place on `codex/phase0-contracts` because the required dashboard baseline is uncommitted and would not exist in a fresh worktree.
- [x] Task 1 — lock visual contracts and UX truth rules.
- [x] Task 2 — migrate both role navigators to native tabs (`DONE_WITH_CONCERNS`; Android and hands-on interaction gates remain open).
- [x] Task 3 — implement modern shared dashboard primitives.
- [x] Task 4 — modernize coach home (code review passed; live responsive visual matrix remains in Task 9).
- [x] Task 5 — modernize player dashboard (code review passed; responsive visual matrix remains in Task 9).
- [x] Task 6 — rebuild analytics charts and make range controls truthful (code/tests/review pass; live visual matrix remains in Task 9).
- [x] Task 7 — turn coach feedback into a dated feed.
- [x] Task 8 — complete source-level UX truth and accessibility audit (live platform matrix remains Task 9).
- [ ] Task 9 — debugger pass, visual walkthrough, and handoff report (`IMPLEMENTATION PREVIEW PASS`; release gates below remain open).

## Evidence From the Initial Visual Inspection

| Finding | Evidence | Planned correction |
|---|---|---|
| Four tabs occupy only the left portion of the bar | iPhone 17 live screenshots; hidden detail screens still have `tabBarButton: () => null` slots | Separate tab routes from push/detail routes and use native triggers only for the four tabs |
| Navigation is React Navigation JS tabs, not platform native tabs | Both role `_layout.tsx` files import `Tabs` from `expo-router` | Use SDK 56 native tabs with SF Symbols/Material Symbols |
| Player “Dashboard” label truncates | `/tmp/ssp-plan-player-dashboard2.png` | Native four-item distribution plus shorter visible label “Home” if needed |
| Status-bar content is white in light/system mode | `/tmp/ssp-plan-coach-home.png` and analytics screenshots | Resolve `system` mode through `useColorScheme()` before setting `StatusBar.style` |
| Dashboard hierarchy is repetitive and stale | Large ring followed by four target cards and six nearly identical metric cards | Smaller summary hero, unified goal list, compact metric strip, role-specific next-action card |
| Charts are rough and lack usable axes | `/tmp/ssp-plan-coach-analytics.png` and current `Polyline` implementation | Smooth SVG path, three numbered y ticks, weekday/date x labels, grid lines, accessible summary |
| Analytics range tabs are a false affordance | Code comment says the indicator moves but charts do not change | Provide day/week/month mock series and update labels/meta when range changes |
| Settings gear opens Profile | `src/app/(coach)/home.tsx` | Replace with a truthful profile/avatar affordance or route to a real settings destination |
| Coach feedback has no chronology | Player analytics renders one undated string | Newest-first feed entries with coach identity, relative label, and absolute date |
| Expo dev-menu gear obscures content during captures | Live screenshots | Hide/dismiss the overlay for final evidence; it is not app UI |

## Chosen Direction and Alternatives

**Recommended: platform-native tabs + focused dashboard refresh.** Use `NativeTabs`, role stacks, and shared Gluestack summary/goal components. This directly meets native iOS/Android behavior and fixes the spacing bug at its routing source. Trade-off: Expo marks Native Tabs alpha, so the task includes a navigation smoke-test gate before dashboard work.

Alternatives considered:

1. Keep JavaScript tabs and remove the hidden slot buttons. Lowest migration risk, but it does not satisfy the request for genuine platform-native tab bars.
2. Build a custom Gluestack tab bar with platform conditionals. Maximum visual control, but it recreates native behavior, accessibility, safe-area logic, and back-stack semantics. Rejected as unnecessary complexity.

## Agent Orchestration

### Orchestrator agent

- Owns this checklist, assigns one bounded task at a time, and never writes feature code.
- Before dispatch, records allowed files, expected output, baseline command, and screenshot routes.
- Reviews every returned diff for scope, semantic tokens, Gluestack usage, and overlap with existing user changes.
- Runs the integration gate after each task and marks checkboxes only after evidence exists.
- Serializes tasks that touch `mock-data.ts`, dashboard barrel exports, or route layouts.

### Coding agents

- **Navigation coder:** Task 2 only; route moves, native-tab layouts, typed links, status bar/theme integration.
- **Dashboard coder:** Tasks 3–5 sequentially; shared primitives first, then coach, then player.
- **Analytics coder:** Tasks 6–7 sequentially; chart primitive, range datasets, feedback feed.
- Each coder receives only its task section, current relevant files, and the global constraints. It must return changed files, commands run, results, and remaining risks.
- A coding agent must not “clean up” unrelated generated Gluestack code or the existing lint backlog.

### Debugger agent

- Enters after each coding task and again for Task 9.
- Diagnoses before patching: reproduce, isolate root cause, identify the smallest shared fix, then verify.
- Owns type-check, targeted lint, Metro bundle, deep-link/back-stack tests, both themes, reduced motion, Dynamic Type, and screenshots.
- Treats existing full-lint failures as baseline. Any new touched-file error or TypeScript error blocks completion.

### Safe parallelism

- Navigation research and visual-baseline cataloguing may run in parallel.
- Coach and player screen edits may run in parallel only after shared primitives are frozen and only if they do not both edit `mock-data.ts` or barrel files.
- Analytics charts and feedback feed are sequential because both touch player analytics and mock data.
- Final debugging is always after integration, never parallel with writers.

---

### Task 1: Lock Visual Contracts and UX Truth Rules

**Files:**

- Modify: `docs/superpowers/specs/2026-07-19-dashboard-ui-design.md`
- Modify: `design-system/ssp-mobile/MASTER.md`
- Create: `design-system/ssp-mobile/pages/dashboard.md`
- Create: `design-system/ssp-mobile/pages/analytics.md`

**Produces:** One non-contradictory green/slate source of truth, explicit role hierarchy, chart axis rules, feed rules, and native navigation acceptance criteria.

- [ ] Update `MASTER.md` to match the implemented Figtree + slate/green tokens; remove the stale red/Plus Jakarta/landing-page guidance.
- [ ] Add dashboard page overrides: compact 144–160pt score hero, one goals container rather than four separate cards, at most four primary KPI tiles above the fold, role-specific next action.
- [ ] Add analytics page overrides: full-width time-series cards on phones, 3 y-axis labels, 4–7 x-axis labels, visible units, smooth non-overshooting path, value labels for bars.
- [ ] Record truth rules: a control either changes state/data, navigates to the named destination, or renders visually non-interactive.
- [ ] Review for placeholders, contradictory colors, and requirements that cannot be visually verified.
- [ ] Commit only these design documents.

### Task 2: Migrate Coach and Player Navigation to Native Tabs

**Files:**

- Modify: `src/app/(coach)/_layout.tsx`
- Create: `src/app/(coach)/(tabs)/_layout.tsx`
- Move: `src/app/(coach)/{home,analytics,squad,profile}.tsx` → `src/app/(coach)/(tabs)/`
- Modify: `src/app/(player)/_layout.tsx`
- Create: `src/app/(player)/(tabs)/_layout.tsx`
- Move: `src/app/(player)/{dashboard,analytics,trainer,profile}.tsx` → `src/app/(player)/(tabs)/`
- Modify: `src/app/_layout.tsx`
- Modify: typed route calls in `src/app/index.tsx`, `src/app/get-started.tsx`, `src/components/dashboard/DevRoleSwitcher.tsx`, and moved screens.

**Interfaces:**

- Role layout produces a native `Stack` containing `(tabs)` and the three existing push/detail screens.
- Tab layout produces exactly four `NativeTabs.Trigger` items.

- [x] Add the role-level stack shell so Device, Team, and Organisation push above the tabs with native back behavior.
- [x] Add `NativeTabs` using `tintColor="#22C55E"`, `labelVisibilityMode="labeled"`, `disableTransparentOnScrollEdge`, and four static triggers.
- [ ] Use paired SF Symbols and Material Symbols, for example:

```tsx
<NativeTabs.Trigger name="home">
  <NativeTabs.Trigger.Icon
    sf={{ default: "house", selected: "house.fill" }}
    md={{ default: "home", selected: "home" }}
  />
  <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
</NativeTabs.Trigger>
```

- [x] Keep “Home” as the player tab label while the screen heading remains “Hi, Siya”; this avoids a long truncated navigation label.
- [x] Update moved-screen relative imports and group-qualified typed routes.
- [x] Resolve `StatusBar` style against the actual system color scheme instead of treating `mode === "system"` as dark.
- [ ] Run `npx expo start --clear` once to regenerate typed routes, then `npx tsc --noEmit`.
- [ ] Deep-link every tab and detail screen, verify hardware/software back, reselect-to-root, scroll-to-top, and no blank white flash.
- [ ] Capture iPhone 17 light/dark screenshots and one Android screenshot before proceeding. If native tabs fail this gate, stop and present the stable JavaScript-tabs fallback rather than silently switching.
- [x] Commit the navigation migration.

Task 2 gate note: fresh Expo routing and all 14 iPhone routes passed in light/dark. Full-project TypeScript stalls in generated Gluestack modal typing (`checkCrossProductUnion` ~104k); scoped strict navigation TypeScript passes. No Android target or iOS interaction automation is installed, so those release checks remain intentionally unchecked.

### Task 3: Implement Modern Shared Dashboard Primitives

**Files:**

- Create: `src/components/dashboard/PerformanceSummaryCard.tsx`
- Create: `src/components/dashboard/GoalProgressList.tsx`
- Create: `src/components/dashboard/MetricStrip.tsx`
- Modify: `src/components/dashboard/PowerScoreRing.tsx`
- Modify: `src/components/dashboard/index.ts`

**Interfaces:**

```ts
type PerformanceSummaryCardProps = {
  score: number;
  delta: number;
  label: string;
  status: string;
  supportingMetric: { label: string; value: string };
};

type GoalProgressItem = {
  id: string;
  label: string;
  value: number;
  target: number;
  unit?: string;
};
```

- [x] Write pure helper checks for percentage clamping and summary accessibility text.
- [x] Build a compact horizontal summary card using Gluestack `Card`, `HStack`, `VStack`, `Heading`, `Text`, and `Badge`; reuse the existing ring at a smaller size.
- [x] Build one goals card that maps four compact labeled progress rows; keep numerical values visible and do not rely on green alone.
- [x] Build a compact metric strip for two to four high-priority metrics; support text scaling without fixed-height clipping.
- [x] Use semantic tokens only; keep SVG hex values isolated to SVG props where class tokens cannot apply.
- [x] Export the three primitives and run targeted lint plus TypeScript.
- [x] Commit the shared primitives before screen composition.

### Task 4: Modernize Coach Home

**Files:**

- Modify: `src/app/(coach)/(tabs)/home.tsx`
- Modify: `src/components/dashboard/mock-data.ts`

**Above-the-fold order:** greeting/context → team summary hero → team health strip → weekly goals → next session → secondary metrics.

- [x] Replace the oversized standalone ring and four separate target cards with `PerformanceSummaryCard` and `GoalProgressList`.
- [x] Show actionable coach context: active players, average load, and an attention count derived from existing roster/status values.
- [x] Make the next-session card visually primary and add only truthful actions; do not add a CTA that has no destination.
- [x] Move lower-priority team metrics below the first viewport and reduce repeated card chrome.
- [x] Replace the misleading settings gear with a labeled profile/avatar affordance or remove it.
- [ ] Verify 320/375/390/430pt widths, largest text, light/dark, and reduce motion.
- [x] Commit coach home independently.

### Task 5: Modernize Player Dashboard

**Files:**

- Modify: `src/app/(player)/(tabs)/dashboard.tsx`
- Modify: `src/components/dashboard/mock-data.ts` only if Task 4 did not already add the required shared shape.

**Above-the-fold order:** greeting/team → personal summary hero → today’s plan → weekly goals → compact personal metrics.

- [x] Use the shared summary, goal list, and metric strip while keeping role-specific wording and hierarchy.
- [x] Promote Today’s Plan above the long metric list so the dashboard answers “what should I do next?”
- [x] Reduce duplicated values between goals and metrics; retain only metrics that add a distinct decision signal.
- [x] Keep the screen useful without fabricated interactivity.
- [ ] Verify the same responsive/accessibility matrix as Task 4.
- [x] Commit player dashboard independently.

### Task 6: Rebuild Analytics Charts and Make Range Controls Truthful

**Files:**

- Create: `src/components/dashboard/charts/TimeSeriesChart.tsx`
- Delete: `src/components/dashboard/charts/LineChartMock.tsx`
- Delete: `src/components/dashboard/charts/AreaChartMock.tsx`
- Modify: `src/components/dashboard/charts/index.ts`
- Modify: `src/components/dashboard/index.ts`
- Modify: `src/components/dashboard/mock-data.ts`
- Modify: `src/app/(coach)/(tabs)/analytics.tsx`
- Modify: `src/app/(player)/(tabs)/analytics.tsx`

**Interfaces:**

```ts
type TimeSeriesPoint = { label: string; value: number };
type TimeSeriesChartProps = {
  data: TimeSeriesPoint[];
  unit: string;
  variant?: "line" | "area";
  height?: number;
  valueFormatter?: (value: number) => string;
};
```

- [x] Add small pure tests/checks for empty, one-point, flat, negative, and normal series; path output must contain no `NaN`/`Infinity`.
- [x] Generate a smooth cubic path with clamped control points so the curve does not visibly overshoot its data range.
- [x] Render three numbered y ticks, horizontal grid lines, and 4–7 x labels inside a reserved plot margin.
- [x] Add an accessibility label summarizing range, minimum, maximum, and latest value.
- [x] Replace the cramped two-up phone charts with full-width cards. Keep bar value labels visible.
- [x] Change mock analytics data to `{ day, week, month }` datasets and make the selected range update all series, x labels, and card metadata.
- [x] Preserve reduced-motion behavior; charts are static unless a meaningful transition is introduced.
- [ ] Run helper checks, targeted lint, TypeScript, and visual comparisons in both themes. (Helper/lint/export pass; live theme comparison remains Task 9.)
- [x] Commit chart work as one independently testable unit.

### Task 7: Turn Coach Feedback Into a Dated Feed

**Files:**

- Create: `src/components/dashboard/CoachFeedbackFeed.tsx`
- Modify: `src/components/dashboard/mock-data.ts`
- Modify: `src/components/dashboard/index.ts`
- Modify: `src/app/(player)/(tabs)/analytics.tsx`

**Interfaces:**

```ts
type CoachFeedback = {
  id: string;
  coachName: string;
  coachInitials: string;
  body: string;
  createdAt: string; // ISO 8601
  sessionLabel?: string;
};
```

- [x] Replace the single string with three realistic ISO-dated entries, sorted newest first in data.
- [x] Render a compact feed with avatar/fallback initials, coach name, session context, absolute date, and note body.
- [x] Use one containing card with dividers instead of a separate floating card for every note.
- [x] Do not add likes, replies, unread state, pagination, or persistence in this pass.
- [ ] Verify long copy, Dynamic Type, dark mode, and date ordering.
- [x] Commit the feedback feed.

### Task 8: App-Wide UX Truth and Accessibility Audit

**Files:** only screens/components where a reproduced issue is found. Record each edit in the checklist before changing it.

- [ ] Walk onboarding, get-started, every coach tab/detail, every player tab/detail, role switching, modals, filters, and back navigation.
- [x] Inventory every tappable affordance as: functional, local-demo but truthful, disabled/explanatory, or misleading.
- [x] Fix only high-confidence misleading cases in scope: dead buttons, wrong destinations, non-changing filters, incorrect labels, or controls hidden by safe areas.
- [ ] Check press feedback, accessibility labels/roles, focus order, 44/48 minimum targets, contrast, text scaling, reduce motion, and content behind the native bar.
- [x] Keep a “deferred UX findings” table for real backend behaviors rather than simulating success.
- [x] Commit only reproduced, scoped fixes.

### Task 9: Debugger Pass, Visual Walkthrough, and Handoff

**Files:**

- Create: `docs/superpowers/specs/2026-07-19-ui-modernization-walkthrough-report.md`
- Modify implementation files only for reproduced regressions.

- [ ] Run `npx tsc --noEmit`; expected: zero errors.
- [ ] Run ESLint on touched `src/` files; expected: zero errors and zero warnings.
- [x] Run full `npm run lint`, compare against the recorded baseline, and confirm no new failures. Do not expand scope to generated-component cleanup.
- [x] Restart Metro with a known port and `--clear`; deep-link every route and confirm bundles load without transform errors.
- [ ] Verify iPhone 17 plus a 375pt iPhone, light/dark, reduced motion, and largest Dynamic Type.
- [ ] Verify one Android phone: Material native tab bar, back button, safe area/navigation bar, 48dp targets, light/dark.
- [ ] Capture before/after screenshots for both dashboards, both analytics screens, feedback feed, both role tab bars, and at least one push/detail route.
- [ ] Confirm there is no tab truncation, uneven distribution, chart clipping, curve overshoot, hidden axis label, or content behind system UI.
- [x] Write the walkthrough report with pass/fail table, screenshot paths, baseline-lint comparison, deferred UX findings, and known NativeTabs alpha risk.
- [ ] Orchestrator reviews the final diff and marks this plan complete only when all gates pass.

## Verification Commands

```bash
npx tsc --noEmit
npx eslint 'src/app/(coach)/**/*.{ts,tsx}' 'src/app/(player)/**/*.{ts,tsx}' 'src/components/dashboard/**/*.{ts,tsx}'
npm run lint
xcrun simctl io booted screenshot /tmp/ssp-<role>-<screen>-<theme>.png
```

For Android, use the configured emulator through `npx expo start --android` or the existing development build; do not claim Android-native completion from iOS evidence alone.

## Definition of Done

- Exactly four evenly distributed, platform-native tab items render for each role on iOS and Android.
- Role detail screens push above tabs and back navigation is predictable.
- Coach and player dashboards have distinct, action-oriented hierarchy and materially less repetitive card chrome.
- Every time-series chart has readable numeric axes, meaningful x labels, visible units, and a smooth bounded curve.
- Day/Week/Month changes the displayed mock data and labels.
- Coach feedback is a newest-first dated feed.
- Misleading in-scope affordances found during the walk-through are corrected or explicitly deferred.
- TypeScript and touched-file lint are clean; the existing full-lint backlog does not increase.
- Final visual evidence covers iOS and Android, light/dark, small/large text, and reduced motion.
