---
name: SSP Mobile App
description: A native sports-performance and SSP-S1 device-operations system for coaches and players.
colors:
  brand-blue: "#003399"
  brand-red: "#FF0000"
  brand-grey: "#B2B2B2"
  light-background: "#F8FAFC"
  light-card: "#FFFFFF"
  light-foreground: "#111827"
  light-muted-foreground: "#5B6470"
  light-primary: "#003399"
  light-destructive: "#C70000"
  light-border: "#D7DAE0"
  dark-background: "#071225"
  dark-card: "#0D1B33"
  dark-foreground: "#F8FAFC"
  dark-muted-foreground: "#B2BAC7"
  dark-primary: "#7FA6FF"
  dark-destructive: "#FF6B6B"
  dark-border: "#2E456C"
typography:
  display:
    fontFamily: "Lato_300Light"
    fontWeight: 300
  body:
    fontFamily: "Lato_400Regular"
    fontWeight: 400
  body-bold:
    fontFamily: "Lato_700Bold"
    fontWeight: 700
  heading:
    fontFamily: "Lato_900Black"
    fontWeight: 900
rounded:
  control: "8px"
  card: "12px"
  feature: "16px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.light-primary}"
    textColor: "{colors.light-card}"
    rounded: "{rounded.control}"
    padding: "8px 16px"
    height: "48px"
  card-default:
    backgroundColor: "{colors.light-card}"
    textColor: "{colors.light-foreground}"
    rounded: "{rounded.card}"
    padding: "16px"
---

## Overview

SSP is an operate-mode native application. It gives performance evidence and the SSP-S1 device producing that evidence equal product weight, with equal visual finish for Coach and Player roles. The implemented direction is a premium sports application played straight: familiar native navigation, direct hierarchy, readable data, restrained brand expression, and truthful operational states.

The approved Home north stars blend composition A's dominant hierarchy with composition C's aligned readiness rows. Catapult Vector informs performance density and device confidence; Strava informs activity-first hierarchy and chronological drill-down. Do not copy either product's assets, language, navigation, or colours.

## Colors

CSS-driven Gluestack surfaces use semantic roles from `global.css`; SVG and native APIs resolve the matching values from `SEMANTIC_COLORS` in `src/theme.tsx`. Light and dark roles are first-class rather than inverted after the fact.

- Use `primary` for actions, active navigation, primary data, and large performance fields.
- Use `destructive` for readable error and destructive text/actions.
- Reserve exact brand red `#FF0000` for the official mark and non-text live/recording emphasis. Never use it for normal-size white text.
- Use `background`, `card`, `foreground`, `muted-foreground`, and `border` for ordinary structure. Do not introduce numbered, neutral, arbitrary, or legacy green palette utilities.
- Status must combine icon and text with colour. Success does not introduce a competing green accent.

## Typography

Lato is the application family on web, iOS, and Android. Use Lato Normal for body copy and data labels, Lato Bold for emphasis, and Lato Black for headings, major values, and decisive actions. Lato Light is limited to spacious display moments where contrast remains strong.

Use the existing Gluestack `Text` and `Heading` size props so native font scaling remains active. Allow labels and values to wrap; avoid fixed content heights and truncation for operational facts.

## Layout

Top-level screens use `DashboardScreen`: safe-area canvas, one vertical scroll, 16 px horizontal padding, 24 px bottom padding, and a scrolling title/context header. Tab screens apply the top safe area because the native tab bar owns the bottom inset; pushed screens apply top and bottom edges.

Use this decision order for both roles: current context, one dominant performance summary, device readiness, next session or plan, then goals/history/secondary metrics. Lists and grouped settings use aligned leading icon, growable copy, and trailing value/state. Prefer 4, 8, 12, 16, and 24 px spacing. Compact content wraps instead of shrinking below legibility.

iOS and Android retain native tabs, stacks, sheets, alerts, switches, safe areas, keyboard handling, system Back, and platform icon mappings. Interactive targets are at least 48 dp in the shared implementation, satisfying the stricter Android baseline and the 44 pt iOS baseline. Expanded-window behavior must be verified at runtime before release.

## Elevation & Depth

The system is primarily flat and tonal. Cards use a one-pixel semantic border, card/background contrast, and at most the shared subtle `shadow-xs`; performance fields use solid primary colour. Avoid gradients, glow, glass, deep stacked shadows, and decorative telemetry effects.

## Shapes

Buttons use restrained 8 px corners. Standard grouped cards use 12 px corners; feature summaries may use 16 px corners. Fully rounded shapes are reserved for progress tracks, small status dots, avatars, and icon buttons—not every container.

## Components

### Navigation and screen chrome

- Keep exactly four `NativeTabs` destinations per role: Coach Home, Analytics, Squad, Profile; Player Home, Analytics, Trainer, Profile.
- `ScreenHeader` supplies title/context plus optional 48 dp back or trailing actions. Do not create a second navigation system.

### Buttons, fields, and rows

- Use the existing Gluestack compound components: `ButtonText`, `InputSlot` around `InputIcon`, and `FormControl` labels/errors.
- Filled primary is the main action; outline, secondary, ghost, link, and destructive variants carry their existing semantic meaning.
- Shared rows are at least 48 dp tall, keep text growable, and expose labels, roles, selected/disabled states, or progress values to assistive technology.

### Cards and summaries

- `PerformanceSummaryCard` is the dominant primary field, not a decorative score ring.
- `DeviceReadinessCard` uses aligned connection, battery, pending-upload, and status rows with one real Device Hub action.
- Settings and information use grouped rows; empty, loading, failure, retry, disabled, and unavailable states remain visually and verbally distinct.

### Charts and activity history

- Use resolved semantic SSP blue for primary series. Use resolved destructive red only for meaningful comparison, peak density, live, or attention states.
- Every time-series chart shows the selected range, unit, latest value, and a visible latest-versus-previous comparison. Its accessible summary includes minimum, maximum, latest, and direction when supported.
- Heat density runs from semantic primary to destructive and labels peak meaning. Keep numeric axes finite and histories newest-first; never invent benchmarks or readiness science.

### Logo and imagery

- Use `assets/brand/ssp-mark.png` without crop, redraw, recolour, rotation, shadow, animation, or aspect-ratio change.
- Generated approved comps are directional references, not runtime imagery or evidence of the running app.

### Motion

Local motion is brief (roughly 160–220 ms in the implementation) and limited to entrance, selection, progress, and completion feedback. `ReduceMotionProvider` removes or replaces movement with static/immediate state changes. Do not add continuous decorative animation.

## Do's and Don'ts

### Do

- **Do** keep Coach and Player hierarchy, density, spacing, and device prominence equally finished.
- **Do** keep every visible action wired to implemented navigation/state/operations or clearly disabled and explanatory.
- **Do** preserve backend UUIDs separately from firmware numeric session identifiers.
- **Do** expose connection, sync, battery, firmware, failure, retry, and live states with icon plus copy.
- **Do** verify light/dark, compact/expanded widths, large text, screen readers, Reduce Motion, keyboard/insets, and native Back on running iOS and Android builds.

### Don't

- **Don't** replace Gluestack UI v5, NativeWind, Expo Router, or the native tab architecture.
- **Don't** add a parallel design system, chart library, social feature, unsupported backend/device behavior, or enabled placeholder control.
- **Don't** bring back Figtree, legacy green, arbitrary palette utilities, decorative score rings, generated screenshot values, gradients, glow, or glass.
- **Don't** treat web export, source tests, approved comps, simulator checks, or mocked device states as real SSP-S1 hardware proof.
