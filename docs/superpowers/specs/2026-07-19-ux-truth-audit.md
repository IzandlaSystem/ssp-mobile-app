# UX Truth and Accessibility Audit — 2026-07-19

Scope: source audit of onboarding, get-started, coach/player tabs and detail
screens, role switching, modals, filters, and back navigation. The Mac was
locked during this task, so the live VoiceOver, Dynamic Type, theme, safe-area,
and 44/48 target matrix remains open for Task 9.

## Per-control inventory

Identical repeated controls are grouped only when they share the same handler
and disposition.

| Route/area | Control(s) | Disposition and observable result |
| --- | --- | --- |
| Onboarding | Horizontal swipe; three page dots; Next | Functional local page selection; active dot/page changes and reduced-motion disables animated scrolling. |
| Onboarding | Skip | Functional local navigation to the final onboarding page. |
| Onboarding | Get Started; Log in | Functional named navigation to Get Started or Authentication; onboarding completion is persisted. |
| Get Started header | Back | Functional: previous local step, then router back at the first step. |
| Role step | Player; Coach cards | Functional local selection; Player opens Player Type, Coach opens invitation guidance. |
| Player Type | Individual; Through an organisation | Functional local selection; route branches to Personal Details or Organisation. |
| Organisation | Organisation select; Continue | Functional local state; Continue is disabled until selection, then advances or opens invite explanation. |
| Invite-only modal | Close icon; Choose another | Functional close actions returning to organisation selection. |
| Personal Details | Name, surname, date picker, location; Next | Functional validated local form state; Next remains disabled until required text is present and validates date before advancing. |
| Physical Profile | Height, weight; ten sport chips; Next | Functional local form/selected state; Next disabled until at least one sport is selected. |
| Preview Access | Username, email, password, password visibility; Open preview | Truthful local demo; validation changes visible error/disabled state, and Open preview persists only role then opens its dashboard. Copy states no account is created/saved. |
| Coach invitation | Email us | Functional guarded `mailto:` action. Unsupported/rejected links display an Alert containing the address. Header Back remains the sole back action. |
| Authentication | Back | Functional named back/fallback navigation and explicit 48-point minimum. |
| Authentication | Email, password, password visibility; Remember me switch | Functional local preview state. Remember me exposes one labeled native Switch, not nested controls. |
| Authentication | Sign in; Apple; Google | Explicitly disabled, labeled unavailable, and supported by visible preview explanation. |
| Authentication | Password reset; account registration | Non-interactive explanatory text, not controls. |
| Native coach tabs | Home; Analytics; Squad; Profile | Functional Expo Router native tab navigation. Live even-width/platform inspection deferred. |
| Native player tabs | Home; Analytics; Trainer; Profile | Functional Expo Router native tab navigation. Live even-width/platform inspection deferred. |
| Coach Home | Profile icon | Functional named navigation to Coach Profile. All summary/session/goal cards are information. |
| Player Home | Summary, Today's Plan, weekly goals, metrics | Intentionally non-interactive information. |
| Coach Analytics | Day; Week; Month | Functional selected range updates team chart datasets, axis labels, latest values, and metadata. |
| Player Analytics | Day; Week; Month | Functional selected range updates player chart datasets, axis labels, latest values, and metadata. |
| Player feedback | Dated feed entries | Intentionally non-interactive information, newest first. |
| Coach Squad | View Goals | Functional modal open action; label and modal content are explicitly read-only. |
| Weekly Goals modal | Header close; Close button | Functional close actions; no edit/save affordance. Close has explicit 48-point minimum. |
| Coach Squad | Start/Stop Session | Truthful local demo state with visible label change and accessibility announcement; no persistence claim. |
| Coach Squad | All/GK/DEF/MID/FWD filters | Functional local list filtering with accessible selected state. |
| Coach Squad | Player rows | Functional local selection with accessible selected state; no drill-down claim. |
| Coach Profile | Device; Team; Organisation | Functional named detail navigation. |
| Player Profile | Device; Team; Organisation | Functional named detail navigation. |
| Both Profiles | Developer role switch | Functional persisted local role change and named tab-root replacement. |
| Both Profiles | Sign out | Explicitly disabled with accessibility label and visible auth explanation. |
| Both Device details | Back; units switch | Functional router back and local km/mi label/state change. |
| Both Device details | Sync now; Check for updates | Non-interactive `InfoRow` values reading “Not connected”; no chevron or press handler. |
| Both Team details | Back | Functional router back; all team rows are information. |
| Both Organisation details | Back | Functional router back. |
| Both Organisation details | Manage billing; Members directory | Non-interactive `InfoRow` values reading “Not connected”; no chevron or press handler. |

## Exact fixes

- Replaced eight haptic-only device/organisation actions with non-interactive
  `InfoRow` status rows.
- Changed Set Goals/Save into truthful View Goals/Close read-only behavior.
- Disabled and explained auth-dependent sign-in, OAuth, reset, registration,
  and profile sign-out actions.
- Relabeled local onboarding completion from account creation to opening an app
  preview, with explicit no-account/no-save copy.
- Guarded coach invitation email with `canOpenURL`, awaited open, and a visible
  fallback Alert containing the address; removed its inert duplicate back.
- Removed nested checkbox/Pressable semantics around Remember me so the native
  Switch is its single labeled control.
- Applied explicit 48-point minimum height to enabled controls changed here.
- Added focused source contract tests for exact control blocks and behaviors.

## Commit scope note

Before Task 8, several current implementation files were untracked in the
shared dirty worktree. Editing and explicitly staging the Task 8 versions made
Git record those whole files as newly added in `b641ec4`, even though most of
their contents predated this audit. The commit used an explicit path list and
did not stage unrelated deleted, generated, skill, asset, or configuration
changes. Review of Task 8 should therefore use the exact-file behavior tests
and commit history as well as raw added-line counts.

## Deferred backend behavior

| Behavior | Current treatment | Future enabling condition |
| --- | --- | --- |
| Supabase sign-in/OAuth/reset/registration/sign-out | Disabled or informational with explicit preview copy | Auth client, error/loading states, and verified destinations exist. |
| BLE sync and firmware update check | Non-interactive “Not connected” rows | Device connection and real operation status exist. |
| Billing and members directory | Non-interactive “Not connected” rows | Named route/API and authorization exist. |
| Goal editing/persistence | Read-only weekly goals modal | Editable fields, validation, and persistence exist. |
| Real session control | Local demo state only | Session backend/device contract is implemented. |
| Player drill-down | Row selection only | A named player-detail route exists. |

## Live limitations left open

- iOS/Android screen-reader focus order and announcements.
- Largest Dynamic Type, 320/375/390/430 widths, landscape, light/dark, and
  reduced-motion visual verification.
- 44 pt iOS / 48 dp Android target measurement and native-tab safe-area
  clearance.
- Physical-device confirmation that a configured mail composer opens; the
  unsupported/rejection fallback is covered by source contract checks.
