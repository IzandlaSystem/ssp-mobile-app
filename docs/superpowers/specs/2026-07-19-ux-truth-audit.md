# UX Truth and Accessibility Audit — 2026-07-19

Scope: source audit of onboarding, get-started, coach/player tabs and detail
screens, role switching, modals, filters, and back navigation. The Mac was
locked during this task, so the live VoiceOver, Dynamic Type, theme, safe-area,
and 44/48 target matrix remains open for Task 9.

## Control inventory

| Area | Visible controls | Disposition |
| --- | --- | --- |
| Onboarding | Skip, page dots, Next, Get Started, Log in, horizontal paging | Functional navigation/local page state; reduced-motion path exists. |
| Get started: role/type | Player/Coach and Individual/Organisation cards, Back | Functional local step navigation with button roles and labels. |
| Organisation step | Select, Continue, modal close/Choose another | Functional local selection and explanatory invite-only modal. |
| Personal/physical steps | Inputs, date picker, sport chips, Next | Functional local form state; selected/error state exposed. |
| Preview access step | Inputs, password visibility, Open preview | Truthful local demo after copy fix; opens role dashboard and explicitly says no account is created/saved. |
| Coach invitation | Email us | Functional `mailto:` action after fix; redundant inert Go back action removed (screen Back remains). |
| Authentication | Back, form preview, Remember me, password visibility | Back and local state controls functional. Sign-in, OAuth, reset, registration, and profile sign-out are disabled/explanatory until auth exists. |
| Native role tabs | Four labeled coach tabs; four labeled player tabs | Functional Expo Router native navigation. Live even-width/platform check deferred. |
| Coach Home | Profile icon | Functional named navigation to Profile. Summary/session/goals are information. |
| Player Home/Trainer | Dashboard summaries, plan, exercises, coach, goals | Intentionally non-interactive information. |
| Analytics (both roles) | Day/Week/Month | Functional: range changes every chart dataset, labels, and metadata. |
| Player feedback | Feed entries | Intentionally non-interactive dated information. |
| Coach Squad | View Goals, demo session toggle, position filters, player rows, modal close | Functional local state. Goals are now explicitly read-only; filters/selection expose selected state. Session remains local demo, not persistence. |
| Profiles | Device, Team, Organisation, developer role switch | Functional named navigation/local role change. Sign out disabled/explained. |
| Device details | Back, units switch, sync/update rows | Back and units are functional local state. Sync/update converted from haptic-only controls to “Not connected” information. |
| Team details | Back | Functional. Remaining content is information. |
| Organisation details | Back, billing/members rows | Back functional. Backend-only rows converted from haptic-only controls to “Not connected” information. |
| Modals | Invite modal and weekly-goals modal close actions | Functional close actions; no control claims an unimplemented save. |

## Exact fixes

- Replaced eight haptic-only device/organisation actions with non-interactive
  `InfoRow` status rows.
- Changed Set Goals/Save into truthful View Goals/Close read-only behavior.
- Disabled and explained auth-dependent sign-in, OAuth, reset, registration,
  and profile sign-out actions.
- Relabeled local onboarding completion from account creation to opening an app
  preview, with explicit no-account/no-save copy.
- Wired coach invitation email to `mailto:` and removed its inert duplicate
  back button.
- Added a focused source contract test guarding these truth treatments.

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
- External mail composer availability/error behavior on a physical device.
