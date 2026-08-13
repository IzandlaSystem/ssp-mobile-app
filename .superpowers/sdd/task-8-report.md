# Task 8 Report — Device Hub

## Result

Implemented a bounded Device Hub refresh without changing Gluestack UI, routes,
dependencies, authentication, or device contracts.

- Added one deterministic, role-scoped priority selector: add when empty, update
  when eligible firmware exists, sync when eligible, a disabled review state
  when existing trackers need attention, and a disabled busy state while a Demo
  operation runs.
- Added a Coach/Player readiness summary with connected and pending-upload counts.
- Preserved Coach organisation inventory and Player-owned inventory through the
  existing `selectVisibleDevices` path.
- Kept secondary Demo operations behind the existing disclosure and retained
  visible progress, partial-failure, failure, retry, recovery, and empty states.
- Clarified the boundary between simulated inventory/actions and the existing
  live hardware connection flow.
- Expanded each inventory row into a stable name/model/serial/status hierarchy
  with icon-and-label connection/update states, battery, pending uploads, session
  capacity, firmware, last contact, assignment, operation, and attention detail.
- Kept all interactive rows and buttons at the existing 48 dp minimum.
- Kept the empty Hub to one enabled Add action, made live firmware connection a
  secondary outlined action, and added an explicit optional loading state. The
  synchronous Demo provider uses the default `isLoading=false`; no network load
  is implied.
- Aligned each row's screen-reader label with its visible model, pending uploads,
  remaining/total session capacity, firmware/update version, and Last contact.

## TDD evidence

RED was observed in two bounded cycles. The review-fix cycle produced 4 expected
failures for disconnected priority truth, loading/empty singularity, the review
state source contract, and complete row facts.

GREEN:

```text
node --test src/features/devices/device-state.test.mjs src/features/devices/device-ui-source.test.mjs
69 tests, 69 passed, 0 failed
```

Node emitted the repository's existing module-type warning; no test failed.

## Verification

```text
npx eslint src/features/devices/DeviceHubScreen.tsx src/features/devices/components/DemoModeBanner.tsx src/features/devices/components/DeviceStatusBadge.tsx src/features/devices/components/DeviceRow.tsx src/features/devices/components/SessionCapacity.tsx src/features/devices/device-state.ts
exit 0

npx tsc --noEmit
exit 0

git diff --check
exit 0
```

Native screenshots/navigation smoke were not run in this bounded pass.

## Commit decision

No commit. The Task 8 files overlap pre-existing shared-tree work, notably the
live `onOpenFirmware` Hub/route wiring and Task 7 `sessionCleared`/`clearDevices`
contract. Those hunks were preserved and are not attributed to Task 8.
