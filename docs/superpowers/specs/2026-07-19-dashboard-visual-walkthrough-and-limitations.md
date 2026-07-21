# SSP Dashboards — Visual Walkthrough + Limitation Fixes (Handoff)

> **Audience:** a follow-on agent (vision-capable — can capture and read simulator
> screenshots) that verifies the coach + player dashboard skeletons visually and then
> fixes the accepted limitations below.
>
> **Companion doc:** `docs/superpowers/specs/2026-07-19-dashboard-ui-design.md`
> (authoritative design spec — IA, tokens, per-screen mock values).
> **Status of the build:** all 8 phases (0–8) are implemented and pass code-level
> verification (`tsc` clean, Metro bundle healthy, all route bundles HTTP 200). What
> was **not** done by the build agent: the on-simulator visual walkthrough (the build
> model can't read images) and the four "accepted limitations" carried to this doc.

## 0. Ground rules & baseline (read first)

- **Repo:** `/Users/nduzi/Documents/IzandlaSystems/SSP-Mobile-App`, branch
  `codex/phase0-contracts`. Stack: Expo SDK 56 / RN 0.85 / expo-router (typedRoutes) /
  NativeWind v5 / gluestack-ui v5. See `CLAUDE.md`.
- **`@` alias → project root at runtime, NOT `src/`.** gluestack: `@/components/ui/*`;
  `src/` modules use **relative** imports. Don't break this.
- **Design system is fixed:** dark-tech slate + green CTA `#22C55E`. **No new accent
  hues.** Tokens in `global.css`: `bg-background/card/muted`, `text-foreground/
  muted-foreground/primary`, `border-border`, `bg-primary/10`, `text-destructive`,
  `bg-destructive/10`. Card pattern: `rounded-2xl border border-border bg-card p-4`.
- **`tsc` baseline you MUST preserve:** `npx tsc --noEmit` reports exactly **8 errors,
  all in `components/ui/{avatar,badge,date-time-picker,modal,select/select-actionsheet}`**.
  These are pre-existing gluestack generator union errors and are **acceptable**. Any
  error in `src/` or `app/` is a regression you introduced — fix it.
- **Stray Metro warning:** a Metro server may be running on **port 8081 that is NOT this
  app** (it bundles a `@legendapp/motion` example project). Do **not** trust 8081.
  Start your own server (below) and verify the bundle contains this app's code.
- **No screenshots were taken during the build** — that's the gap you're closing.

## 1. Start the app on the simulator

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Mobile-App

# Start a FRESH dev server on a known-free port (do not reuse 8081).
CI=1 npx expo start --port 8084 --clear    # background, non-interactive

# Or, interactively (lets you press `i` to open the iOS sim):
npx expo start
```

Boot the iPhone 17 simulator and open the app:

```bash
# List available simulators, find "iPhone 17":
xcrun simctl list devices available | grep -i "iphone 17"

# Boot it (replace <UDID>):
xcrun simctl boot <UDID> && open -a Simulator

# Then from the Expo prompt press `i`, or:
npx expo start --ios
```

> The app is UI-only (no BLE this pass), so Expo Go is fine — no dev-client build
> needed. If Expo Go complains, fall back to `npx expo run:ios` (builds a dev client).

**Sanity-check the bundle is actually ours** (the build agent was fooled by a stray
server once):

```bash
curl -s "http://localhost:8084/src/app/(coach)/squad.bundle?platform=ios&dev=true&minify=false" \
  -o /tmp/squad.js && grep -c "Set Goals" /tmp/squad.js   # expect > 0
```

## 2. Entry flow & the role switcher

1. First launch → **onboarding** (3-page carousel: Connect / Track / Maintain). Finish
   it (sets `onboarding-complete` in AsyncStorage).
2. → **get-started** flow. Pick a role. `handleAccountSubmit` persists the role
   (`src/lib/session.ts`, AsyncStorage key `user-role`) and `router.replace`s to
   `/(coach)/home` or `/(player)/dashboard`.
   - Dev shortcut: set `EXPO_PUBLIC_FORCE_ONBOARDING=true` in `.env.local` to always
     land on onboarding. To skip onboarding entirely for fast iteration, set the
     `onboarding-complete` AsyncStorage flag from JS or just complete it once.
3. **To switch role without re-onboarding:** Profile tab → **Developer** section →
   `DevRoleSwitcher` (`src/components/dashboard/DevRoleSwitcher.tsx`). It writes the
   other role and `router.replace`s to the other app group. Use this to exercise both
   IAs in one session.

## 3. Theme & reduce-motion toggles (iOS simulator)

**Light/dark** — the app follows `Appearance.getColorScheme()` (mapped from the OS
appearance by NativeWind). Toggle via the simulator (cleanest, no in-app button needed):

```bash
xcrun simctl ui booted appearance light
xcrun simctl ui booted appearance dark
```

(There is also a `useTheme().toggle()` in `src/theme.tsx` if you want to add a temporary
in-app toggle button, but the simctl command is enough for verification.)

**Reduce Motion** — the entrance staggers and the `DashboardScreen` header `FadeIn` are
gated by `AccessibilityInfo.isReduceMotionEnabled()` via `ReduceMotionProvider`
(`src/components/get-started/motion.tsx`). Toggle via:

```bash
xcrun simctl ui booted reduce_motion on     # recent Xcode; if unsupported, use Settings
xcrun simctl ui booted reduce_motion off
```

Fallback via Settings: Simulator app → **Settings → Accessibility → Motion → Reduce
Motion** (on/off). Confirm with reduce-motion ON that **no entrance animations play**
on any screen (headers included — this was the Phase-8 structural fix; see limitation
verification in §5).

## 4. Visual walkthrough — capture & check every screen

**Capture method** (you can read images — the build agent couldn't):

```bash
xcrun simctl io booted screenshot /tmp/shot-<name>.png
# then open/Read the PNG and evaluate it
```

For each screen below, capture **light + dark** (and reduce-motion ON for at least the
two home screens), and check: layout/overflow on a 390pt-wide screen, contrast, chart
legibility, tab-bar behavior, and that the **expected mock values** render. Report any
glitch with the screenshot path + a one-line description.

### Coach (4 tabs)
| Screen | Route | Expected content | What to check |
|---|---|---|---|
| Home | `(coach)/home` | Header "Good morning, Coach" / "Izandla Academy"; **PowerScoreRing 87, +4**; 2×2 targets (Weekly Load 2,840/3,200; Distance 412/480; Intensity 78/85; Recovery 82/100); 6 StatCards (Total Distance 412km, Top Speed 31.4, Sprints 218, Max Accel 7.2, Training Load 2,840, **Active Players 10** — derived, not 16); Next session card | Ring renders, target bars fill proportionally, StatCard grid is 2-col, "Active Players" shows **10** |
| Analytics | `(coach)/analytics` | Time-range tabs Day/Week/Month (default Week); Training Load area chart; 2-up Avg Intensity + **Daily Distance** line charts; Workload distribution bars (Low/Med/High/Max, ordinal — **not** sorted desc); Top performers leaderboard | Tabs are 44px tall, area/line/bar charts legible in both themes, zones keep Low→Max order |
| Squad | `(coach)/squad` | Header "Squad"/"Izandla Academy U21"; action bar (Set Goals outline button → modal; Start/Stop Session toggle); summary strip "**10 active** · avg load 2,710 AU"; position chips All/GK/DEF/MID/FWD; selectable player list (12 rows) | Set Goals modal opens with 4 target rows + Save & **Cancel**; Start→Stop toggles to destructive red with a live dot; chips filter the list; tapping a row highlights it (border + `bg-primary/5`) |
| Profile | `(coach)/profile` | Avatar "CS" + "Coach Sipho" + **solid green "Coach" badge** + "Izandla Academy"; Details group (Email/Phone/Team/Org); Settings group (Device/Team/Organisation chevrons); Developer + role switcher; **Sign out** (ghost, `bg-destructive/10` tint) | Role badge is **solid green with dark text** (not outline green-on-white); Sign-out has a faint red tint |
| Device | `(coach)/device` (push) | Header "Device" with back chevron; Paired SSP-S1 rows; Sync now; **Units km/mi Switch** (toggle works); Check for updates | **Tab bar hidden**; back returns to Profile; Switch toggles and label flips km/mi |
| Team | `(coach)/team` (push) | Team details (name, season 2026, roster 16, default goal 3,200 AU, position groups) | Tab bar hidden; back works |
| Organisation | `(coach)/organisation` (push) | Org details (Izandla Academy, 24 members, role Coach); Manage billing / 24 members chevrons | Tab bar hidden; back works |

### Player (4 tabs) — switch via Profile → Developer → role switcher
| Screen | Route | Expected content | What to check |
|---|---|---|---|
| Dashboard | `(player)/dashboard` | Header "Hi, Siya" / "Izandla Academy U21"; **PowerScoreRing 79, +2**; 2×2 targets (Distance 38/50, Load 2,310/2,800, Intensity 80/85, Recovery 88/100); 6 StatCards (Distance 38km, Top Speed 29.1, Training Load 2,310, Avg Intensity 80%, Calories 2,480, Active Time 84min); Today's plan card **with a CalendarClock icon chip** | Parity with Coach Home's richness; today's-plan card has the icon chip (Phase-8 fix) |
| Analytics | `(player)/analytics` | Same chart layout as coach + a **Coach feedback** card (mock note signed "— Coach Sipho") | Feedback card renders; charts legible |
| Trainer | `(player)/trainer` | Today's session hero (icon chip); assigned exercises (4 rows: Sprint intervals 4×400m @90%, Plyometric box jumps 3×12 @75%, Agility ladder 5min @60%, Recovery jog 10min @40%) each with an intensity bar; assigned-coach card (avatar "CS", Coach Sipho, next session "Tomorrow · 16:00"); weekly-goal card (Distance 38/50) | Intensity bars fill to the %; assigned-coach avatar initials legible on green tint |
| Profile | `(player)/profile` | Avatar "SK" + "Siya Kolisi" + **solid green "Player" badge** + "Izandla Academy U21"; Details (email **siya.kolisi@izandla.co.za**, phone, team, org); Settings chevrons; role switcher; Sign out | Same contrast checks as coach profile |
| Device / Team / Organisation | `(player)/{device,team,organisation}` (push) | Mirror coach detail screens; player team has an extra **"Position: Midfielder"** row; org role = "Player" | Tab bar hidden; back works |

### Cross-cutting checks
- **Tab bar:** native bottom bar, `bg-card`, top border, active tint green `#22C55E`,
  inactive muted. Hidden on all 6 push screens; restored on back.
- **Reduce Motion ON:** re-capture Coach Home, Player Dashboard, Coach Squad, both
  Analytics — confirm **no entrance animation** (cards appear instantly, headers don't
  slide/fade). This validates the Phase-8 `DashboardScreen` header-in-provider fix.
- **Reduce Motion OFF:** confirm the staggered entrance plays (0/0.08/0.16/0.24/0.32
  cadence).
- **No console errors / red box** on any screen (tail Metro logs).

### Report format
Produce a table: `Screen | Light | Dark | Reduce-Motion | Issues`. Mark each ✅ / ❌
with a one-line note + screenshot path for any ❌. End with a go/no-go.

---

## 5. Fixing the accepted limitations

These four were deliberately deferred during the build. Fix them after the walkthrough
(if the walkthrough finds nothing higher-priority). After each fix: `npx tsc --noEmit`
(must stay at the 8 acceptable errors) + re-bundle + re-capture the affected screen.

### Limitation 1 — gluestack `TabsIndicator` motion ignores OS reduce-motion

**Where:** the generated `components/ui/tabs/*` (used by the time-range tabs on both
Analytics screens). The indicator slides between triggers with a layout animation that
doesn't consult `AccessibilityInfo.isReduceMotionEnabled()`.

**Context:** the time-range tabs are **visual-only mock** (no Day/Week/Month logic). So
the indicator motion is purely cosmetic.

**Fix options (pick one):**

- **(A) Surgical patch to the generated indicator (recommended if keeping gluestack Tabs).**
  In `components/ui/tabs/tabs-indicator.tsx`, gate the indicator's layout/position
  animation on reduce-motion. The generated component uses a `Motion.View` (or reanimated
  layout animation) for the slide. Read `useReduceMotion()` from
  `src/components/get-started/motion.tsx` (or call
  `AccessibilityInfo.isReduceMotionEnabled()` directly) and, when enabled, set the
  transition duration to `0` (or render a static `Box` at the active trigger's layout
  instead of animating). Keep the indicator visible — just don't animate it.
  - **Caveat:** `components/ui/*` are gluestack-generated and *could* be regenerated
    (overwriting your patch). The project hasn't regenerated them (the 8 pre-existing
    tsc errors live in those files and have been left as-is), so a documented patch is
    acceptable. Add a `// PATCHED: reduce-motion guard — re-apply if regenerated`
    comment so a future regen surfaces it.
- **(B) Replace gluestack Tabs with a custom segmented control (recommended if you want
  zero gluestack-internal motion).** Reuse the chip pattern from
  `(coach)/squad.tsx` position filters (custom `Pressable`s with
  `accessibilityRole="tab"`/`accessibilityState={{ selected }}` and a static
  `bg-primary` highlight on the active one — no animated indicator at all). Apply to
  both `(coach)/analytics.tsx` and `(player)/analytics.tsx`. Loses the gluestack `Tabs`
  a11y semantics, so add `accessibilityRole="tablist"` on the container and
  `accessibilityLabel="Time range"`. More code, but no gluestack-internal motion to
  fight.

**Verify:** reduce-motion ON → tapping Day/Week/Month moves the highlight **instantly**
(no slide). Reduce-motion OFF → slide still plays (if option A) or instant always
(option B). Both themes.

### Limitation 2 — Stop-Session live-dot light-mode contrast (~3.4:1)

**Where:** `(coach)/squad.tsx`, the Stop-Session destructive button's 8px live dot
(`bg-background` on the red `#EF4444` button). It already **passes the 3:1 non-text
graphical-object threshold** — this is optional polish, not an AA failure.

**Fix (optional):** make the dot read more clearly as a "live" indicator in light mode.
Pick one:
- Use pure white `bg-primary-foreground` (or a `#FFFFFF` class) — the standard
  "recording" dot, slightly higher contrast than `bg-background`.
- Keep `bg-background` but add a 1px ring: `border border-destructive` (or
  `border-2 border-background`) so the dot has definition against the red.
- Replace the dot with a tiny `Icon as={Activity}` in `text-background` (icon is
  semantically clearer than a bare dot).

**Verify:** light mode — the dot is clearly visible on the red button. Dark mode —
unchanged/fine.

### Limitation 3 — `InfoRow` / `SettingsRow` leading-icon-chip duplication

**Where:** `src/components/dashboard/InfoRow.tsx` and `SettingsRow.tsx` both build the
same `HStack` + `h-8 w-8 rounded-lg bg-primary/10` icon chip + label. Copy-pasted; if one
drifts the other can mismatch.

**Fix:** extract a shared `RowLeading` subcomponent (icon chip + label) used by both.

```tsx
// src/components/dashboard/RowLeading.tsx
import type { ComponentType } from "react";
import { HStack } from "@/components/ui/hstack";
import { Box } from "@/components/ui/box";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

export function RowLeading({
  icon,
  label,
}: {
  icon?: ComponentType<{ size?: string | number; className?: string }>;
  label: string;
}) {
  return (
    <HStack className="flex-1 items-center gap-3">
      {icon ? (
        <Box className="h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
          <Icon as={icon} size="sm" className="text-primary" />
        </Box>
      ) : null}
      <Text size="md" className="text-foreground">
        {label}
      </Text>
    </HStack>
  );
}
```

Then refactor `InfoRow` and `SettingsRow` to render `<RowLeading icon={icon} label={label} />`
in their leading slot, keeping each row's trailing (value vs. chevron/switch) as-is. Add
`RowLeading` to the barrel (`src/components/dashboard/index.ts`).

**Verify:** the Device/Team/Organisation detail screens and both Profile screens render
identically to before (visual diff should be zero). Both themes.

### Limitation 4 — `MOCK_PLAYER_PROFILE` vs `MOCK_PLAYER_PROFILE_DETAILS` split

**Where:** `src/components/dashboard/mock-data.ts` has a lean
`MOCK_PLAYER_PROFILE` (`{ name: "Siya", team }` — used by the Dashboard greeting) and a
fuller `MOCK_PLAYER_PROFILE_DETAILS` (`{ name: "Siya Kolisi", initials, role, email,
phone, team, organisation }` — used by the Player Profile screen). Two sources of truth
for the same person; the greeting uses the first name, the profile uses the full name.

**Fix (recommended — unify):** make `MOCK_PLAYER_PROFILE` the full
`MockPlayerProfileDetails` object (one source of truth), and have the Dashboard greeting
derive the first name:

```tsx
// in (player)/dashboard.tsx header:
<ScreenHeader title={`Hi, ${MOCK_PLAYER_PROFILE.name.split(" ")[0]}`} subtitle={MOCK_PLAYER_PROFILE.team} />
```

Delete the lean type/constant and update the one Dashboard import. Confirm the greeting
still shows "Hi, Siya" and the Profile shows "Siya Kolisi".

**Alternative (if you'd rather keep them separate):** add a clear comment on both
constants explaining the split (greeting = first-name display, profile = full record)
so a future reader doesn't "fix" the duplication by accident.

**Verify:** Player Dashboard greeting = "Hi, Siya"; Player Profile = "Siya Kolisi" with
`siya.kolisi@izandla.co.za`. No duplicate `Role`/profile types.

### Optional Low items (do only if time permits)
- **Leaderboard rank-1 badge** (`LeaderboardRow.tsx`): rank 1 is always green, ranks 2+
  neutral. If it reads as over-emphasis in either theme, make rank 1 a subtle outline
  variant (or a small medal icon) instead of solid green. Pure judgment call — leave it
  if it looks fine in the walkthrough.
- **`MockStat.icon` typing** (`mock-data.ts` / `StatCard`): if the icon field is typed
  loosely, tighten it to the lucide icon-component type. Only if it's currently `any`.

## 6. When you're done

- Re-run `npx tsc --noEmit` → must be the same 8 acceptable errors, zero in `src/`/`app/`.
- Re-bundle (fresh server) → all route bundles HTTP 200, no transform errors in the
  Metro log.
- Re-capture any screen you changed, in light + dark.
- Update this doc's top status line (or the companion design spec) if you changed a
  primitive contract (e.g., `RowLeading` added to `src/components/dashboard/`).
- Report: walkthrough pass/fail table + which limitations you fixed (with option
  chosen) + verification results.

## 7. Out of scope (do NOT pull in)

Real data, BLE, Supabase auth, session start/stop logic, goal persistence, player
drill-down navigation, chart interactivity/tooltips, a real chart library. The
dashboards remain **mock-data skeletons** — these limitations are polish, not features.