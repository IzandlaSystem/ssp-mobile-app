# SSP System-Wide Brand UI Refresh Design

> **Date:** 2026-08-11
> **Status:** Section-approved; pending written-spec review
> **Product record:** `PRODUCT.md`
> **Design mode:** Operate
> **Direction:** Premium sports application, played straight
> **Quality references:** Catapult Vector and Strava

## Goal

Refresh every user-facing SSP Mobile App surface so the product feels like one
premium, native sports-performance and device-operations application. Preserve
the current React Native, Expo Router, Gluestack UI v5, NativeWind, role logic,
navigation, data flow, and truthful feature state.

The result must give Coach and Player experiences equal visual quality and give
performance insight and device operation equal product weight.

## Approved Scope

The refresh covers the complete experience:

- entry routing, onboarding, get-started, and authentication;
- Coach Home, Analytics, Squad, and Profile tabs;
- Player Home, Analytics, Trainer, and Profile tabs;
- session history and session-detail surfaces;
- tracking and live-session surfaces;
- device hub, pairing, device details, and firmware surfaces;
- team and organisation surfaces;
- profile, theme, account, and local-session actions;
- shared navigation, headings, cards, rows, charts, inputs, buttons, states,
  and feedback patterns.

## Fixed Constraints

- Keep Gluestack UI v5 as the UI framework.
- Keep NativeWind v5 and CSS-first semantic tokens.
- Keep Expo Router and the existing route structure.
- Keep exactly four native bottom tabs per role:
  - Coach: Home, Analytics, Squad, Profile.
  - Player: Home, Analytics, Trainer, Profile.
- Preserve existing behavior, data sources, BLE/API contracts, and role rules.
- Do not add social features because Strava is a quality reference.
- Do not imitate Catapult or Strava assets, wording, navigation, or colours.
- Do not show enabled controls for unavailable behavior.
- Preserve unrelated uncommitted work in the current checkout.

## Product and Reference Interpretation

### Catapult Vector

Use Catapult as the quality bar for professional performance density and
operational confidence:

- surface current athlete metrics quickly;
- show device, upload, sync, and connection state clearly;
- prioritize real-time decisions during sessions;
- make attention and recovery paths explicit;
- keep dense information scannable under field conditions.

### Strava

Use Strava as the quality bar for familiar activity hierarchy and momentum:

- lead with the current or most relevant activity context;
- make progress summaries easy to scan;
- keep activity history searchable and chronological;
- provide straightforward detail drill-down;
- use conventional native interaction patterns.

### SSP's Distinction

SSP combines both reference strengths. Performance evidence and the device that
produces it belong in one connected workflow for both Coach and Player users.

## Brand System

The official Steele Athletic Training Centre / SSP standards are binding.

### Source Assets

The authoritative files currently live in the existing
`codex/ssp-brand-dark-mode` worktree:

- `Graphic Advertising Standards Guideline.pdf`;
- `SATC.pdf`;
- `SSP Sign Main.pdf`;
- `assets/brand/ssp-mark.png`.

Implementation must copy approved runtime assets into the main app checkout.
Runtime code must not import across worktrees.

### Logo

- Use the supplied SSP triquetra mark without redrawing it.
- Preserve proportions and internal letter placement.
- Do not stretch, rotate, crop, recolour, outline, shadow, or animate the mark.
- Use approved full-colour, single-colour, black, or accessible reversed
  treatments only.
- Reserve the full Steele Athletic Training Centre lockup for onboarding,
  authentication, about, or other contexts where the full name is useful.
- Use the compact SSP mark for app chrome and small identity moments.

### Typography

- Replace Figtree with Lato as the branded application family.
- Use Lato Light only at display sizes where contrast and rendering remain
  strong.
- Use Lato Normal for body copy and data labels.
- Use Lato Black for key headings, major values, and decisive actions.
- Preserve platform font scaling and semantic text roles. Do not use fixed
  heights that clip large text.
- Use tabular numerals for performance values where the available font variant
  supports them.

### Colour Strategy

The official colours anchor the system:

| Brand role | Value | Use |
| --- | --- | --- |
| SSP blue | `#003399` | Primary light-mode actions, active navigation, key charts, large fields |
| SSP red | `#FF0000` | Logo, live/record emphasis, large graphic moments, non-text attention |
| SSP grey | `#B2B2B2` | Borders, inactive graphics, secondary structure |

Semantic accessibility variants are permitted where the exact brand colour
cannot meet contrast requirements:

| Semantic role | Light | Dark | Constraint |
| --- | --- | --- | --- |
| Background | `#F8FAFC` | `#071225` | Quiet app canvas |
| Card | `#FFFFFF` | `#0D1B33` | Primary content surface |
| Foreground | `#111827` | `#F8FAFC` | Main text |
| Muted foreground | `#5B6470` | `#B2BAC7` | At least WCAG AA for normal text |
| Primary | `#003399` | `#7FA6FF` | Dark mode uses an accessible blue derivative |
| Destructive text/action | `#C70000` | `#FF6B6B` | Exact red remains available for large non-text brand moments |
| Border | `#D7DAE0` | `#2E456C` | Visible without creating a boxed grid |

Verified contrast examples:

- white on `#003399`: 10.86:1;
- white on exact `#FF0000`: 4.00:1, so it is not used for normal-sized button
  text;
- white on `#C70000`: 6.13:1;
- `#5B6470` on `#F8FAFC`: 5.73:1;
- `#B2BAC7` on `#071225`: 9.57:1.

No green accent remains in the refreshed system. Success state must use an
accessible semantic treatment that combines icon and label and does not
compete with the SSP brand palette.

## Component Architecture

Use the smallest shared layer that can enforce consistency:

1. **Semantic tokens:** Update `global.css` and `src/theme.tsx` so CSS-driven
   Gluestack styling and non-className SVG/chart consumers resolve the same
   light/dark roles.
2. **Existing Gluestack primitives:** Keep the generated components under
   `components/ui/`. Prefer component props, then semantic `className` values.
3. **Existing shared product components:** Restyle the current dashboard,
   settings, device, and onboarding components before creating anything new.
4. **Minimal new variants:** Add a variant only when the same approved treatment
   recurs across multiple screens. Do not introduce a parallel component
   library or one-off design-system abstraction.

### Shared Visual Grammar

- Top-level screens use a strong title/context area, one dominant summary, and
  a clear next action.
- Cards use restrained borders and tonal contrast. Avoid a dense mosaic of
  unrelated rounded cards.
- Rows use consistent leading icons, primary/secondary copy, trailing state,
  and minimum native touch targets.
- Charts use SSP blue for primary series and SSP red only for a meaningful
  comparison, threshold, live state, or attention condition.
- Buttons use filled primary, tonal/secondary, outline, text, and destructive
  roles. Avoid custom button shapes per screen.
- Status never relies on colour alone; pair colour with icon, copy, and state.
- Empty, loading, disabled, offline, syncing, and error treatments use the same
  language across screen families.

## Screen-Family Contracts

### 1. Entry, Onboarding, Get Started, and Authentication

- Replace generic security/device imagery with the official SSP mark and
  product-relevant performance/device visuals.
- Explain the combined performance-and-device value in concise steps.
- Keep the current route logic and authentication behavior.
- Keep primary and secondary actions visually distinct and reachable with
  keyboard, screen reader, and large text.
- Motion is brief and decorative; Reduce Motion uses crossfades or no motion.

### 2. Coach and Player Home

Use the same hierarchy and finish for both roles:

1. role and current context;
2. dominant performance/readiness summary;
3. device connection, battery, sync, or attention state;
4. next session or today's plan;
5. goals and recent activity.

Coach content remains team-oriented and Player content remains personal. A
Player screen is not a reduced-quality Coach screen, and a Coach screen is not
an enlarged Player screen.

### 3. Analytics, History, and Session Details

- Keep range controls conventional and visibly selected.
- Show units, current value, comparison context, and time range near the chart.
- Preserve numeric axes where they aid interpretation.
- Provide accessible chart summaries including minimum, maximum, latest, and
  overall direction when the data supports them.
- Keep chronological history easy to scan and drill into.
- Do not invent benchmarks, readiness interpretations, or AI summaries.

### 4. Tracking and Live Sessions

- Put live state, elapsed context, connection quality, and the primary
  start/stop action before secondary telemetry.
- Make recording/live state unmistakable without using colour alone.
- Preserve reduced-motion behavior and foreground-location constraints.
- Keep unsupported or unavailable hardware actions explanatory and disabled.

### 5. Devices, Pairing, Details, and Firmware

- Lead with device identity and current connection/operational state.
- Show battery, sync, ownership, firmware, and last-contact facts in a stable
  status structure.
- Give pairing, retry, disconnect, update, or assist actions one clear priority
  at a time.
- Keep Coach organisation inventory and Player account-scoped ownership
  truthful to current role behavior.
- Preserve existing navigation protections and native back behavior.

### 6. Squad, Trainer, Team, and Organisation

- Use native searchable/list-based composition rather than dashboard cards.
- Rows expose identity, role/context, and one meaningful status.
- Filters and actions remain close to the list they affect.
- Missing, empty, and unavailable organisation states explain the next valid
  action without simulating backend success.

### 7. Profile and Settings

- Use native grouped settings patterns.
- Keep theme, account, device, organisation, and local-session actions in
  predictable sections.
- Preserve the shared Coach/Player logout implementation.
- Destructive actions use the accessible semantic destructive token in both
  appearances.

## Platform Adaptation

### iOS

- Keep native tab and stack behavior, safe areas, sheets, alerts, switches, and
  edge-swipe back.
- Use 44 by 44 pt minimum targets.
- Follow Dynamic Type and Reduce Motion.
- Keep top-level navigation familiar to iPhone users.

### Android

- Keep system Back and predictive Back behavior.
- Apply status, navigation, cutout, and keyboard insets.
- Use 48 by 48 dp minimum targets with adequate separation.
- Use Material-appropriate control behavior and adapt navigation for expanded
  windows when the existing Expo Router support allows it safely.

Brand expression lives in tokens, typography, imagery, charts, and deliberate
content emphasis. It must not replace native interaction conventions.

## State and Error Model

Relevant surfaces must distinguish:

- initial loading;
- empty but valid;
- ready/idle;
- active/live;
- connecting or syncing;
- disconnected/offline;
- attention required;
- completed/success;
- failed with retry;
- disabled because a capability is unavailable.

Errors state what happened, whether user data or device state is safe, and the
next valid action. Local cleanup failure must not block navigation where the
existing flow intentionally uses best-effort cleanup.

## Motion

- Use native navigation transitions.
- Use 150-300 ms transitions for local state changes when motion is enabled.
- Use motion to clarify selection, progress, connection, and completion.
- Do not use continuous decorative animation, parallax, or glowing telemetry.
- Reduce Motion uses crossfade or immediate state changes.

## Data and Behavior Boundaries

- UI components consume current hooks, providers, route params, and data
  adapters without changing their contracts.
- Existing backend UUIDs remain separate from firmware session identifiers.
- Existing BLE and session lifecycle behavior remains unchanged.
- Visual controls must navigate, change visible local state/data, invoke an
  implemented operation, or render as non-interactive information.
- Mock data remains clearly local/demo data where that is the current product
  truth.

## Validation Strategy

### Automated

- Run focused behavior tests for changed screen families.
- Run existing Vitest and legacy Node suites.
- Run TypeScript and report timeouts or baseline diagnostics honestly.
- Run changed-file ESLint and report repository-wide baseline separately.
- Run Expo web export and relevant native exports.
- Run `git diff --check` for the scoped changes.

### Visual and Interaction Matrix

Verify Coach and Player flows across:

- light and dark appearance;
- 320, 375, 390, and 430 pt compact phone widths;
- at least one expanded/tablet window where practical;
- default and largest supported font scaling;
- Reduce Motion enabled and disabled;
- iOS and Android native navigation;
- keyboard-visible form states;
- loading, empty, disconnected, syncing, attention, failure, and recovery;
- screen-reader labels, roles, values, focus order, and chart summaries;
- every visible control's real behavior.

Use one batched visual inspection pass, fix material issues together, and run
one confirmation pass. Open hardware-dependent verification remains explicitly
hardware-pending until tested with an SSP-S1 device.

## Out of Scope

- Replacing Gluestack UI v5, NativeWind, or Expo Router.
- Changing API, Supabase, BLE, firmware, or database contracts for visual
  convenience.
- Adding social feeds, kudos, challenges, subscriptions, AI coaching, or other
  Catapult/Strava features.
- Changing Coach/Player provisioning or permissions.
- Rebuilding navigation information architecture beyond platform adaptation.
- Adding a new chart library when the existing SVG implementation is adequate.
- Claiming clean integration, deployment readiness, or hardware proof from
  scoped UI tests alone.

## Acceptance Criteria

The design is complete when:

1. every route family uses the approved SSP brand system;
2. Coach and Player experiences have equal hierarchy and finish;
3. performance and device state are both visible where they affect the next
   decision;
4. Gluestack remains the UI framework and shared components carry the system;
5. light/dark, large text, reduced motion, safe areas, and touch targets pass
   the defined matrix;
6. every visible action remains truthful and functional;
7. the official mark and brand colours are used correctly;
8. scoped automated checks and visual review pass, with integration and
   hardware gates reported separately.
