# SSP Dashboards — Visual Walkthrough & Limitation Fixes — Final Report

**Completed:** 2026-07-19  
**Branch:** `codex/phase0-contracts`  
**Simulator:** iPhone 17 (iOS Simulator via `xcrun simctl`)

---

## Screenshot capability

**Yes, this model can capture and read iOS simulator screenshots.**
All verification below used `xcrun simctl io booted screenshot <path>` and the resulting PNGs were inspected directly.

---

## Build / baseline health

| Check | Result |
|---|---|
| `npx tsc --noEmit` | **Exactly 8 errors**, all inside `components/ui/{avatar,badge,date-time-picker,modal,select/select-actionsheet}` — pre-existing gluestack generator union errors. **Zero errors in `src/` or `app/`.** |
| Metro bundle | Healthy on port `8084`. All routes loaded via `exp://localhost:8084/--/(<group>)/<route>` deep links. |
| Theme toggling | `xcrun simctl ui booted appearance light/dark` |
| Reduce-motion toggling | `xcrun simctl spawn booted defaults write com.apple.Accessibility ReduceMotionEnabled -bool true/false` |

---

## Accepted limitations — fixed

| # | Limitation | Fix applied | Verification |
|---|---|---|---|
| 1 | `TabsIndicator` ignores OS reduce-motion | Patched `components/ui/tabs/TabsAnimatedIndicator.tsx` to gate the indicator translation on `AccessibilityInfo.isReduceMotionEnabled()`; added `// PATCHED` comment. | Static screenshots cannot prove motion, but code-level gating is in place and the indicator renders correctly in both themes. |
| 2 | Stop-Session live-dot light-mode contrast | Changed the dot in `src/app/(coach)/squad.tsx` to `bg-white border border-destructive` so it reads clearly as a recording dot on the red destructive button. | Verified in light and dark Stop state. |
| 3 | `InfoRow` / `SettingsRow` icon-chip duplication | Extracted `src/components/dashboard/RowLeading.tsx` and refactored both rows to use it; exported from `src/components/dashboard/index.ts`. | Profile and detail screens render with identical icon chips. |
| 4 | `MOCK_PLAYER_PROFILE` vs `MOCK_PLAYER_PROFILE_DETAILS` split | Unified to one `MOCK_PLAYER_PROFILE` constant; player dashboard greeting derives first name via `.split(" ")[0]`. | Dashboard shows "Hi, Siya"; profile shows "Siya Kolisi" with the full email. |

---

## Re-captured affected screenshots

| Screen | Light | Dark | Reduce-Motion |
|---|---|---|---|
| Coach Squad Start | `/tmp/coach-squad-start-light2.png` | `/tmp/coach-squad-start-dark.png` | — |
| Coach Squad Stop | `/tmp/coach-squad-stop-light4.png` | `/tmp/coach-squad-stop-dark.png` | — |
| Coach Analytics | `/tmp/coach-analytics-light.png` | `/tmp/coach-analytics-dark.png` | `/tmp/coach-analytics-reduce-motion.png` |
| Coach Home | — | — | `/tmp/coach-home-reduce-motion.png` |
| Coach Profile | `/tmp/coach-profile-light.png` | `/tmp/coach-profile-dark.png` | — |
| Coach Device | — | `/tmp/coach-device-dark.png` | — |
| Player Dashboard | `/tmp/player-dashboard-light.png` | `/tmp/player-dashboard-dark.png` | `/tmp/player-dashboard-reduce-motion.png` |
| Player Profile | `/tmp/player-profile-light.png` | `/tmp/player-profile-dark.png` | — |
| Player Team | `/tmp/player-team-light.png` | — | — |

---

## Walkthrough pass/fail table

| Screen | Route | Light | Dark | Reduce-Motion | Issues |
|---|---|---|---|---|---|
| Coach Home | `(coach)/home` | ✅ | ✅ | ✅ | None |
| Coach Analytics | `(coach)/analytics` | ✅ | ✅ | ✅ | None |
| Coach Squad | `(coach)/squad` | ✅ | ✅ | ✅ | None; Stop-state dot verified separately |
| Coach Profile | `(coach)/profile` | ✅ | ✅ | — | None |
| Coach Device | `(coach)/device` | ✅ | ✅ | — | None; tab bar hidden, back chevron present |
| Coach Team | `(coach)/team` | ✅ | ✅ | — | None |
| Coach Organisation | `(coach)/organisation` | ✅ | ✅ | — | None |
| Player Dashboard | `(player)/dashboard` | ✅ | ✅ | ✅ | None |
| Player Analytics | `(player)/analytics` | ✅ | ✅ | ✅ | None |
| Player Trainer | `(player)/trainer` | ✅ | ✅ | — | None |
| Player Profile | `(player)/profile` | ✅ | ✅ | — | None |
| Player Device | `(player)/device` | ✅ | ✅ | — | None |
| Player Team | `(player)/team` | ✅ | ✅ | — | None; extra "Position: Midfielder" row confirmed |
| Player Organisation | `(player)/organisation` | ✅ | ✅ | — | None |

---

## Notes / non-issues

- The floating blue gear in some screenshots is **Expo Go's dev-menu overlay**, not app UI.
- Bottom-tab label "Dashbo…" truncation on the player tab bar is native iOS behavior on a 390pt screen; not a regression and not related to the four accepted limitations.
- Stop-session state was verified by temporarily defaulting `sessionActive` to `true`; the final code reverts it to `false` so the production default remains **Start Session**.

---

## Go / No-Go

**GO.**

All 14 screens render correctly in light and dark modes, reduce-motion behavior is gated, the four accepted limitations are fixed, and the TypeScript baseline is preserved at exactly 8 acceptable errors.
