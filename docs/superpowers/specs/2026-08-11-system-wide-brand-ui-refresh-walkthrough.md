# SSP System-Wide Brand UI Refresh Walkthrough

> Date: 2026-08-12  
> Branch: `codex/phase0-contracts`  
> Evidence status: static audit plus a representative iPhone 17 / Android 17 emulator matrix complete; full route/control, expanded-window, keyboard, and SSP-S1 hardware proof remain open

## Outcome

The shared tree implements one SSP visual grammar across the approved Coach and Player scope without replacing Gluestack UI v5, NativeWind, Expo Router, or either role's four-tab native navigation. The current implementation gives performance and device readiness equal prominence, uses the official SSP palette and byte-identical mark, and distinguishes operational states with copy and icons rather than colour alone.

This is not a native visual-completion claim. A follow-up pass booted iOS 26.4 on iPhone 17 and Android 17 on the `SSP_Pixel_9` AVD, rebuilt both development clients, started clean Metro, and captured representative Coach/Player, light/dark, large-text, Reduce Motion, screen-reader, safe-area, and Back evidence. No physical Android/iOS phone or real SSP-S1 was attached. The pass found release-blocking native issues described below, so the native gate is now **run and failed**, not merely absent. Approved Impeccable comps remain design references only.

## Implemented Design Contract

- Official runtime asset: `assets/brand/ssp-mark.png`; Task 2 recorded SHA-256 `285d48c68c00ec1060f4cc0c0cd0c4694bada2522766c0ccb9c4eec9995bd3f5`, matching the source asset.
- Typography: Lato 300/400/700/900 loaded at the root; shared `Text`, `Heading`, and `ButtonText` resolve the application roles.
- Light roles: background `#F8FAFC`, card `#FFFFFF`, foreground `#111827`, muted foreground `#5B6470`, primary `#003399`, destructive `#C70000`, border `#D7DAE0`.
- Dark roles: background `#071225`, card `#0D1B33`, foreground `#F8FAFC`, muted foreground `#B2BAC7`, primary `#7FA6FF`, destructive `#FF6B6B`, border `#2E456C`.
- Exact brand red `#FF0000` is limited to the supplied mark and the non-text recording dot. Native tab tint uses approved `#003399`; charts resolve equivalent semantic values through `SEMANTIC_COLORS`.
- Shared controls use a 48 dp minimum action height, restrained 8/12/16 px corner hierarchy, semantic borders, and minimal elevation.
- Root and dashboard shells preserve status bar resolution, safe areas, native stacks/tabs, keyboard avoidance where used, and Reduce Motion handling.

Durable implementation guidance is recorded in root `DESIGN.md`; `.impeccable/design.json` carries the Impeccable sidecar metadata.

## Route and State Coverage

The table enumerates the complete approved route tree from current source. “Static” means the route, state branch, action wiring, and focused contracts were inspected or tested without a running native target.

| Family | Routes | Implemented states and real effects | Evidence |
| --- | --- | --- | --- |
| Entry | `/` | Onboarding incomplete; forgotten/local sign-out; missing session; API role refresh with persisted fallback; Coach/Player replacement; identity-only loading | Static source plus entry/auth contracts |
| Onboarding | `/onboarding` | Three device/performance/firmware pages; paging; selected dots; Skip-to-last; Get started; Log in; Reduce Motion; development-only main-app bypass | Static source plus 20/20 Task 4 focused/relevant tests |
| Get started | `/get-started` | Coach contact branch; Player individual/organisation branches; organisation selection; personal, physical, sport, and preview-account validation; Back; keyboard; local-preview role route | Static source plus Task 4 contracts |
| Authentication | `/auth` | Missing-field error; password reveal; remember-session switch; in-flight duplicate guard; submitting; Supabase/API error recovery; role-specific replacement; production registration/reset unavailable copy | Static source plus Task 4 contracts |
| Coach top level | `/(coach)/(tabs)/home`, `analytics`, `squad`, `profile` | Team performance then organisation-device readiness; day/week/month analytics; history loading/error/empty/rows; squad search/position filters/no-result; API profile fallback/error; grouped settings; confirmed local logout | Static source and Tasks 3–7 contracts |
| Player top level | `/(player)/(tabs)/dashboard`, `analytics`, `trainer`, `profile` | Personal performance then owned-device readiness; day/week/month analytics and feedback; exercise search/no-result; assigned coach/plan/goals; API profile fallback/error; grouped settings; confirmed local logout | Static source and Tasks 3–7 contracts |
| Session detail | `/(coach)/session/[id]`, `/(player)/session/[id]` | API loading, error/missing, role-appropriate metrics, date/time/duration/venue scan line, finite charts, GPS empty/density, Previous/Next boundaries, Back | Static source plus 26/26 Task 6 review suite |
| Coach context | `/(coach)/team`, `/(coach)/organisation` | Read-only team/organisation facts; missing/unavailable copy; next valid administrator action without simulated mutation | Static source plus Task 7 contracts |
| Player context | `/(player)/team`, `/(player)/organisation` | Read-only membership facts; missing/unavailable copy; next valid administrator action without simulated mutation | Static source plus Task 7 contracts |
| Device Hub | `/(coach)/device`, `/(player)/device` | Loading; empty; role-scoped inventory; connected/pending summary; add/update/sync/review/busy priority; Demo disclosure; partial/failure/retry; live-hardware connection action; device row drill-down | Static source plus 69/69 Task 8 focused tests |
| Pairing | both `device/add` routes | Discovery intro; scanning; empty; failure/rescan; selection; identity/ownership confirmation; validation; add; cancel; protected leave/discard flow; Demo/live disclosure | Static source plus device-operation contracts |
| Device detail | both `device/[id]` routes | Missing device fallback; identity and grouped facts; role-aware assignment; rename; sync/update busy/success/failure/retry; unlink confirmation; Back/dismiss fallback | Static source plus 72/72 Task 9 focused tests |
| Firmware sheet | shared from both device families | Checking; unavailable; available; updating progress; progressbar min/max/now; success; rejected update failure; retry/close; duplicate-run and stale-completion guards | Static source plus Task 9 TDD/review cycles |
| Live tracker | both `device/firmware` routes | Development-build disclosure; offline; scanning; connecting; ready; requesting phone location; recording live; elapsed/connection quality; stopping; downloading; uploading; failure/retry; disabled blocked sessions/devices; notices | Static source, 5/5 tracker UI tests, and 10/10 protocol/sync/API-adapter tests |

### Shared state semantics

- Device readiness selector precedence is firmware update, low battery, pending uploads, disconnected, then ready. The public `syncing` presentation exists, but the selector does not invent an active sync state from pending uploads.
- Session history sorts API results newest-first and keeps loading, error, confirmed-empty, and populated states distinct.
- Time-series charts expose selected range, unit, latest value, latest-versus-previous comparison, and accessible minimum/maximum/latest/direction summaries.
- Heat density uses semantic primary-to-destructive colour with peak density stated in text; no legacy green/yellow/orange heat palette remains.
- Tracker backend UUIDs remain separate from firmware numeric session IDs. Phone GPS assistance remains foreground and user-triggered.

## Visible Control Review

Static tracing found real handlers or deliberate disabled/informational presentation for the approved actions:

- Native tab, stack, Back, Home readiness, session-detail, device, team, and organisation navigation uses existing Expo Router destinations.
- Onboarding and auth controls mutate visible/persisted local state or call implemented Supabase/API behavior. Demo-only entry and role-switch controls are now guarded by `__DEV__` in the current tree.
- Dashboard range tabs, squad filters, trainer search, history disclosure, goal dialog, theme selection, and logout confirmation change visible state or run existing local behavior.
- Device actions invoke the existing Demo provider or live tracker flow; busy/review/unavailable branches disable the action and explain why.
- Firmware and tracker retries call existing operations; blocked discovered/ready-session pressables expose native and accessibility disabled state.

No production-visible developer role switcher, production auth bypass, undersized auth switch, or legacy green avatar fallback remains in the current static source after the Task 11 audit corrections. The parent also corrected the chart/heatmap resolved-scheme paths, Session History badge props, and firmware update refs/variants found by the integrated TypeScript pass. The post-correction Node suite passed; native proof remains open.

## Static Impeccable Native Audit

### Platform conformance verdict

**Pass for the representative native shell after one focused correction pass.** Coach and Player Home use native tabs, platform icons, safe areas, semantic summaries, and clear hierarchy on iPhone 17 and Pixel 9. The reproduced maximum-text, Android system-theme, direct-route Back, and Device-row compression defects now pass. Physical-device, expanded-window, keyboard, full route/control, and spoken-traversal proof remain open.

### Audit health score

| Dimension | Score | Static finding |
| --- | ---: | --- |
| Accessibility | 3/4 | Maximum-text Player Home is readable with a complete grouped VoiceOver summary; spoken-audio traversal remains unavailable. |
| Performance | 3/4 | Pure geometry/selectors and bounded motion are lean; history (up to 100 API sessions), squad, trainer, and device inventories render mapped rows inside shared ScrollViews rather than virtualized lists. |
| Appearance & theming | 4/4 | iOS and Android system appearance now switch the existing Gluestack semantic token surface together. |
| Platform conformance | 4/4 | Native tabs/safe areas pass and cold Android direct-route Back returns to the role Home anchor. |
| Adaptivity | 3/4 | Maximum Dynamic Type and narrow Device rows pass; expanded/tablet, landscape, multi-window, and keyboard coverage remain open. |
| **Total** | **17/20** | **Good implementation with explicit remaining coverage gaps.** |

### Prioritized findings

The native follow-up reproduced no P0. Its three P1 defects and one P2 gap were corrected together without changing Gluestack or adding dependencies.

1. **[P1] Maximum Dynamic Type breaks Player Home.** Location: `src/components/dashboard/PerformanceSummaryCard.tsx:36-74` and the Home composition. Evidence: `ios-player-home-dark-xxxl-text.png`. Impact: the heading and summary split into oversized fragments, the score extends below the viewport, and the native tab bar overlays content; users at the largest accessibility size cannot scan or operate the screen reliably. Recommendation: use `$impeccable adapt` to introduce large-text stacking and content-sized rows, then confirm both roles.
2. **[P1] Android OS dark mode does not propagate to Gluestack surfaces.** Location: `components/ui/gluestack-ui-provider/index.tsx:17-25` and `global.css:35-56`. Evidence: `android-player-home-dark-stable.png`, `android-coach-home-dark-stable.png`, and `android-dark-confirmation.png`; system bars enter dark appearance while SSP surfaces remain light (or remain a stale onboarding transition). Impact: Android users selecting system Dark theme get inconsistent appearance and contrast semantics. Recommendation: use `$impeccable adapt` to connect resolved Android appearance to the NativeWind/Gluestack token selector without changing frameworks.
3. **[P1] Android direct-route Back escapes to onboarding.** Location: `src/app/(coach)/device.tsx:15-19` and `src/app/(player)/device.tsx:15-19`. Evidence: `android-player-device.png` followed by `android-system-back.png`. Impact: a notification/deep-link entry can return the user to onboarding instead of the role Home/Profile fallback, breaking task continuity. Recommendation: use `$impeccable harden` to make direct-entry history deterministic and retest predictive/system Back.
4. **[P2] iOS Device row header compresses the device name beside badges.** Location: `src/features/devices/components/DeviceRow.tsx:73-79`. Evidence: `ios-player-device.png`. Impact: “Sipho Match Unit” wraps almost one character per line at default text size, making inventory scanning needlessly difficult. Recommendation: use `$impeccable adapt` to place badges on a separate wrapping row when horizontal space is insufficient.
5. **[P2] Potentially long lists are not virtualized.** Locations: session history (API limit 100), Coach Squad, Player Trainer, and Device Hub inventory. Impact: larger production datasets may increase render time and memory. Recommendation: use `$impeccable optimize` only after production-sized measurement.
6. **[P2] Expanded-window and keyboard matrices remain unproved.** Phone portrait was exercised; tablet/large-window, split/multi-window, foldable, and representative keyboard/IME states were not completed. Recommendation: run `$impeccable adapt` after the P1 phone defects are fixed.

### Focused correction verification

- Maximum iOS text: **PASS** — stacked summary, bounded display typography, complete grouped VoiceOver label, and 112 pt tab-screen bottom clearance. Evidence: `ios-player-home-dark-xxxl-text-fixed-clean.png`.
- Android system Dark mode: **PASS** — `Appearance.setColorScheme("unspecified")` restores OS following and the full semantic surface switches. Evidence: `android-player-home-dark-fixed-clean.png`.
- Android cold deep-link Back: **PASS** — both role stacks use `(tabs)` as `initialRouteName`; Device Hub system Back returned to Coach Home. Evidence: `android-direct-device-back-fixed-v2.png` and XML.
- Device-row wrapping: **PASS** — name occupies a dedicated line and badges occupy the following row on iOS and Android. Evidence: `ios-player-device-row-fixed-v2.png` and `android-direct-device-fixed-v3.png`.

### Positive findings

- Coach and Player use parallel four-tab architecture and equivalent Home/Analytics/Profile finish, with role-specific content rather than copied labels.
- The Gluestack compound conventions are followed for touched buttons, inputs, forms, and icons; semantic colours dominate the in-scope source.
- Live, attention, disconnected, disabled, loading, empty, failure, and success treatments do not rely on colour alone.
- Shared components solve repeated layout and status meaning once; no parallel UI framework, chart library, or speculative backend/device state was introduced.
- The official mark remains the only runtime raster asset required by the approved comps.

## Automated Evidence by Task

These results are the exact completed checkpoints recorded in Tasks 2–10. They are not a substitute for a fresh final repository gate after all overlapping working-tree changes.

| Task | Recorded evidence | Commit status |
| --- | --- | --- |
| 1 — compositions | Six paired variants plus approved Coach/Player A+C blend; independent visual review reported no blocking issue | Not committed by plan; generated references remain under `.impeccable/mocks/` |
| 2 — brand foundation | Brand contract 4/4; Vitest 15/15; legacy Node 93/93; ESLint, TypeScript, web export, and diff checks passed | `a500175` |
| 3 — shared grammar | Focused 16/16; full 113/113; ESLint and TypeScript passed; review fixes covered 48×48 targets and icon-plus-text status | `d778155`, `89f2815` |
| 4 — entry/auth | Focused/relevant 20/20; changed-file ESLint, TypeScript, and diff checks passed | No commit: `index.tsx` and `auth.tsx` overlap user-owned auth/session work |
| 5 — Home | Focused 42/42; ESLint, TypeScript, and diff checks passed; independent review approved aligned/state-driven readiness rows | `7004f43`, `9432d38` |
| 6 — analytics/history | Initial focused 25/25; review suite 26/26; changed-file ESLint, TypeScript, and diff checks passed | No commit: analytics routes, detail/history source files overlap API/session work |
| 7 — lists/profile/settings | Focused logout/device/source/feedback 46/46; changed-file ESLint, TypeScript, and diff checks passed | No commit: profile/source tests overlap user API/auth work |
| 8 — Device Hub | Device state/source tests 69/69; changed-file ESLint, TypeScript, and diff checks passed | No commit: device files overlap live-firmware and Task 7 reset work |
| 9 — device operations | Device state/source tests 72/72; changed-file ESLint, TypeScript, and diff checks passed | No commit: source test contains Task 8/user-owned hunks |
| 10 — live tracker | Tracker UI 5/5; protocol/sync/API adapter 10/10; changed-file ESLint, web export (4,291 modules), and diff check passed | No commit: tracker tree pre-existed as untracked user work; fresh Task 10 TypeScript remained open |

Known non-UI dependency evidence: Task 2 `npm install` reported 22 audit findings (9 moderate, 13 high). No automatic audit fix was run because it is outside this visual refresh and may be breaking.

## Native Runtime Matrix — 2026-08-12

Targets and builds:

- iPhone 17 simulator, iOS 26.4, native development build: build succeeded with 0 errors and one duplicate-library warning.
- `SSP_Pixel_9` AVD, Android 17, API 37 image, native development build: Gradle `BUILD SUCCESSFUL` (373 actionable tasks).
- Clean Metro cache on port 8081; iOS and Android native bundles both completed. Initial Android attach failed because localhost resolved to an IPv6-only listener; restarting Metro with `--lan` fixed the environment issue.
- No physical phone was connected. Emulator/simulator evidence is not physical-device or SSP-S1 proof.

| Check | iOS 26.4 — iPhone 17 | Android 17 — Pixel 9 AVD |
| --- | --- | --- |
| Coach Home, light | PASS — balanced hierarchy, safe area, native tabs | PASS — balanced hierarchy, 48 dp tab targets |
| Player Home, light | PASS at default text | PASS at default text |
| Dark appearance | PASS — semantic dark roles switch | **FAIL** — system bars switch but Gluestack surfaces remain light/stale |
| Large text | **FAIL** at `accessibility-extra-extra-extra-large` on Player Home | PASS on representative onboarding at font scale `1.3`; dashboard large text not completed |
| Screen reader | PARTIAL — VoiceOver enabled; Computer Use AX tree exposes headings, grouped summaries, progress values, buttons, and tabs; spoken audio not captured | PARTIAL — TalkBack bound with spoken/haptic/audible feedback types; UIAutomator exposes labels and bounds; spoken audio/traversal recording not captured |
| Reduce Motion | PASS at setting/provider level — iOS preference enabled and source listener verified | PASS at setting/provider level — animation scales `0/0/0`; source listener verified |
| Safe/status/navigation insets | PASS on representative Home/Onboarding/Device Hub | PASS on representative Home/Onboarding/Device Hub |
| Device Hub layout | **FAIL** — device name severely compressed beside status badges | PASS at default text on the inspected viewport |
| Direct-route system Back | Direct Device Hub opened and native Back affordance rendered; edge-swipe traversal not recorded | **FAIL** — Device Hub system Back returned to onboarding |
| Keyboard / expanded / full route matrix | OPEN | OPEN |

Focused rerun after fixes: iOS maximum text **PASS**; iOS/Android Device-row wrapping **PASS**; Android system Dark mode **PASS**; Android cold deep-link system Back **PASS**. The original table is retained as reproduction history.

Representative running-app evidence is under `.superpowers/sdd/screenshots/task-11-native-matrix/`, notably:

- `ios-coach-home-light.png`, `ios-coach-home-dark.png`, `ios-player-home-light.png`, `ios-player-home-dark.png`
- `android-coach-home-light.png`, `android-player-home-light.png`
- `ios-player-home-dark-xxxl-text.png`
- `ios-player-device.png`, `android-player-device.png`, `android-system-back.png`
- `android-player-home-dark-stable.png`, `android-coach-home-dark-stable.png`
- `android-talkback-onboarding.xml` plus representative UIAutomator trees

The pass restored both targets after testing: iOS light/large/VoiceOver off/Reduce Motion off; Android light/font scale 1.0/TalkBack off/animation scales 1.0/1.0/default.

## Original Task 11 Environment Evidence

Fresh read-only probe on 2026-08-12:

```text
xcrun simctl list devices booted
== Devices ==
-- iOS 26.4 --

adb devices
List of devices attached

Metro ports 8081, 8082, 8083, 8084: not listening
```

Therefore the following Task 11 gates are open:

- app start from a clean Metro cache;
- Coach/Player route traversal on iOS and Android;
- light/dark at 320, 375, 390, and 430 pt plus expanded/tablet window;
- largest supported font scaling and Reduce Motion;
- safe areas, keyboard, status/navigation/cutout insets, native/predictive Back;
- spoken VoiceOver/TalkBack labels, traversal, focus order, and live-region behavior;
- activation of every control in a running build;
- one batched visual correction pass and one confirmation pass;
- real SSP-S1 BLE, foreground GPS assistance, recording, download, upload, firmware, reconnect, and post-reset identity proof.

No runtime screenshots were produced. The approved files `.impeccable/mocks/coach-home-approved.png` and `.impeccable/mocks/player-home-approved.png` are composition references only and must not be listed as running-app evidence.

## Final Automated Gate Status

The integrated Task 11 gate produced the following evidence:

- Full Node source/behavior suite after the final Task 11 corrections: **149/149 passed**.
- Vitest: **15/15 passed**.
- Full requested ESLint scope: **exit 0**.
- Expo web export: **exit 0; 4,291 modules bundled**.
- `git diff --check`: **clean**.
- TypeScript: the first full run surfaced generated Gluestack diagnostics plus task-owned diagnostics in TimeSeries/Heatmap scheme resolution, Session History badge props, and firmware refs/variants. The task-owned diagnostics were corrected. The final fresh `npx tsc --noEmit` completed with **exit 2** on nine diagnostics across six generated Gluestack component files outside this correction scope (`avatar`, `badge`, `date-time-picker`, `modal`, `select`, and `spinner`). None point to the four corrected surfaces.

For reproducibility, the plan's complete command set is:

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

The generated-component TypeScript baseline and remaining native/hardware gates must still be resolved before a release-complete claim.

## Repository and Release Risks

- The checkout is intentionally dirty. Tasks 4 and 6–10 remain verified no-commit checkpoints because refresh hunks overlap user-owned auth, API, session, device, BLE, firmware, provider, or test work.
- Only Tasks 2, 3, and 5 have separable implementation commits. A clean checkout at `HEAD` does not contain the entire approved refresh.
- The untracked tracker/API/hook baseline and overlapping route files must be preserved; broad staging would absorb unrelated work.
- Web export proves bundle generation, not native interaction, Bluetooth, background behavior, or real hardware readiness.
- Real SSP-S1 proof remains hardware-pending. A successful UI or mocked Demo operation must not be reported as firmware, BLE, upload, or boot verification.
- Production release remains blocked on the incomplete native matrix, generated-component TypeScript baseline, and hardware-appropriate tracker proof even though Node, Vitest, touched-file ESLint, web export, and diff checks pass.

## Recommended Finish Order

1. Resolve the nine generated-component TypeScript diagnostics or establish them as an accepted dependency baseline.
2. Start clean Metro/native development builds and run one complete iOS/Android route/state matrix.
3. Use `$impeccable adapt` for confirmed compact, large-text, inset, Back, or expanded-window defects.
4. Use `$impeccable optimize` only if production-sized list measurements show a real rendering problem.
5. Run one `$impeccable polish` batch, one confirmation pass, then repeat the audit.
6. Validate the tracker on a real SSP-S1 and report UI, BLE/API integration, firmware update, and post-reset boot identity as separate evidence.
