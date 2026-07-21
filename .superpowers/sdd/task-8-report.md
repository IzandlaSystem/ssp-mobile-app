# Task 8 Report: Device Management Visual QA

## Status

DONE_WITH_CONCERNS — iPhone base flows pass, but the adaptive/accessibility gate
is incomplete. Android Coach pairing, dialogs, Player scope, dark mode, reduced
motion, keyboard avoidance, and representative TalkBack focus traversal now have
device evidence. Android `font_scale=1.30` and cold direct-entry back fallback
remain incomplete because Expo Go stayed on the SSP splash for those launches.

## Devices and runtime

- iPhone 17 simulator, iOS 26.4, Expo on Metro port 8092.
- Pixel 9 emulator, Android 17/API 37, 1080x2424 at density 420, Expo Go on
  Metro port 8092.
- Android clean cycle: force-stop Expo Go, clear/restart Metro, relaunch
  `exp://127.0.0.1:8092`, wait for the 4,333-module bundle, then launch the raw
  `(coach)/device` deep link. Metro `/json/list` showed the Pixel attached and
  the rendered SSP Coach dashboard replaced the Expo shell.
- Application identifiers and Expo configuration were not changed.

## Observed defects and fixes

| Screen | Platform | Actual before fix | Correction |
| --- | --- | --- | --- |
| Coach Details | Android | Disconnect rendered a redbox: `Invalid accessibility role value: status` | Replaced unsupported `status` roles with `text` plus `accessibilityLiveRegion="polite"`; final cleared-bundle retest changed Disconnect to Connect without a redbox |
| Device rows/details | TypeScript | Feature-owned native props/imports produced diagnostics | Removed unsupported icon accessibility props and `accessibilityDescribedBy`; retained the Node test runner's required `.ts` runtime import with a narrow `@ts-expect-error` |
| Coach Details | Android | `Pending sync` collided with its value and badge icons touched labels | Previously fixed wrapping and badge spacing |
| Player Hub | iOS dark | Bulk-preview title had insufficient semantic contrast | Previously changed to the semantic foreground colour |

The new source contract was observed failing before the accessibility/native-prop
fixes and passing afterwards.

## Visual QA Results

- iPhone 17 simulator: **base flows PASS; adaptive/accessibility gate incomplete** — Coach/Player Hub, pairing, Details actions/dialogs, Player scope, direct back, light/dark, maximum Dynamic Type, and rename layout were visually inspected. Computer Use exposed meaningful AX labels, but spoken VoiceOver traversal was not captured.
- Android Pixel 9, Android 17/API 37: **base flows PASS except cold direct-entry back fallback** — Coach pairing completed and added `SSP-S1 0068` to the Hub; assignment and unlink dialogs were inspected and cancelled; Player Hub showed exactly two device rows with no assignment text/control, and Player Details exposed no assignment control.
- Light/dark: **PASS** — stable iOS and Android app content was captured in dark mode; Android was restored to night mode `no`.
- Largest text: **incomplete** — iOS maximum accessibility size passed; Android `font_scale=1.30` remained on the SSP splash despite the one allowed clean cycle and explicit root/Player relaunch, then was restored to `1.0`.
- VoiceOver/TalkBack: **incomplete** — Android TalkBack was enabled as a bound spoken/haptic/audible service and representative Details/Hub traversal moved accessibility focus to the Expo window; UIAutomator recorded the row/action labels. Spoken audio was not captured, so this is not called PASS. TalkBack and its temporary notification permission were disabled/restored.
- Reduced motion: **PASS** — stable Android Player Hub content was captured with all three animation scales `0`, then restored to `null/1.0/1.0`; iOS had already passed.
- Keyboard behavior: **PASS** — Android rename kept the field plus Cancel/Save visible above the emulator keyboard surface; iOS rename had already passed.
- Landscape: **not supported by the committed app configuration** — `app.json` sets `"orientation": "portrait"`, so rotation cannot provide a landscape inspection.
- Direct-route back fallback: **PASS on iOS; incomplete on Android** — a cold Android detail deep link stayed blank/splash; the app recovered only after launching the Expo root URL and then the role route, so no direct-back result was inferred.
- Remaining device-feature defects: none reproduced after the scoped Android role fix; remaining concerns are verification gaps, not inferred passes.

## Settings restoration

Restored and confirmed after testing:

- iOS: appearance `light`, content size `large`, reduced motion `0`.
- Android: night mode `no`, font scale `1.0`, animator scale `null`, transition
  scale `1.0`, window animation scale `1.0`, accelerometer rotation `1`, user
  rotation `0`, accessibility `0`, enabled services `null`.
- Android Accessibility Suite notification permission was restored to
  `granted=false` after the temporary TalkBack traversal.

## Automated verification

- FAIL — `npx tsc --noEmit --pretty false`; captured output is in
  `/tmp/task-8-tsc.txt`. Device Management diagnostics are cleared. Remaining
  diagnostics are outside the scoped feature in `components/ui/avatar/index.tsx`,
  `components/ui/badge/index.tsx`, `components/ui/date-time-picker/index.tsx`,
  `components/ui/modal/index.tsx`, `components/ui/select/select-actionsheet.tsx`,
  `components/ui/spinner/index.tsx`,
  `src/components/dashboard/charts/TimeSeriesChart.tsx`, and
  `src/components/dashboard/SessionHistorySection.tsx`.
- PASS — final Device Management attribution after relocating the narrow import
  suppression: `/tmp/task-8-tsc-final.txt` contains no
  `src/features/devices` diagnostic. The global command exited `2` only for the
  same out-of-scope Gluestack/dashboard paths listed above.
- PASS — the tightened single-line import/suppression source contract was
  observed RED before the fix and GREEN afterwards.
- PASS — focused device/truth suite: 46/46 tests.
- PASS — ESLint on the six touched Device Management source/test files.
- PASS — `npx expo export --platform web`.
- PASS — `git diff --check` (run after report/plan edits).
- Note — the focused Node suite emitted the existing package-module-type
  performance warning; tests exited 0.

## Evidence

- Directory: `.superpowers/sdd/screenshots/task-8-device-management/`
- Clean Android attachment: `android-reattach-rendered-2.png`
- Android Coach Hub: `android-coach-hub-clean.png`
- Android pairing: `android-pair-step1.png`, `android-pair-step2.png`,
  `android-pair-step3.png`, `android-pair-keyboard.png`
- Android accessibility failure/fix: `android-details-disconnected.png`,
  `android-details-disconnect-fixed.png`
- Android adaptive attempt: `android-player-dark-large-reduced.png`
- Android completed pairing/new row: `android-final-pair-complete.png`,
  `android-final-new-hub-row.png`
- Android Coach dialogs: `android-final-assignment-dialog.png`,
  `android-final-unlink-dialog.png`
- Android Player scope/details: `android-final-player-hub.png`,
  `android-final-player-detail.png`
- Android dark/reduced motion: `android-final-dark.png`,
  `android-final-reduced-motion-stable.png`
- Android large-text limitation: `android-final-font-130.png`
- Android rename keyboard: `android-final-rename-keyboard.png`
- Android TalkBack: `android-final-talkback-enabled.png`,
  `android-final-talkback-hub-traversal.png`; service state is captured in
  `/tmp/android-final-talkback-dumpsys.txt`
- iOS Coach/Player/adaptive evidence: `ios-coach-hub-light.png`,
  `ios-pair-complete.png`, `ios-direct-coach-detail.png`,
  `ios-player-hub-dark-after.png`, `ios-player-hub-largest-text.png`,
  `ios-rename-keyboard-light.png`
