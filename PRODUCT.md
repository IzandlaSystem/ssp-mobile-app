# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

SSP serves coaches and athletes with equal product priority. Coaches use it to
understand team performance, manage athletes and devices, and act on training
signals. Athletes use it to understand personal performance, follow training
context, and operate their assigned SSP device.

## Product Purpose

SSP is a mobile performance and device-operations companion for SSP-S1 sports
trackers. It gives coaches and athletes one place to review performance,
operate tracking sessions, manage device state, and maintain field-ready
hardware. Success means both roles can understand what matters now and complete
the next relevant action without moving between separate tools.

## Positioning

SSP treats sports-performance insight and tracker operations as one connected
workflow. Performance dashboards, live tracking, device management, and
firmware maintenance have equal product weight rather than appearing as
separate products.

## Operating Context

The app is used around training and match activity, including field conditions
where attention is limited and connectivity or hardware state may be imperfect.
It supports role-specific Coach and Player navigation while sharing the same
device, tracking, session, and account foundations.

## Capabilities and Constraints

- Preserve the existing Expo Router, React Native, Gluestack UI v5, and
  NativeWind architecture.
- Keep Coach and Player experiences equal in visual quality and task priority.
- Keep performance and device-operation workflows equally prominent.
- Preserve existing product behavior and truthful UI states while changing the
  visual system.
- Support iOS and Android native conventions rather than forcing one platform's
  interaction model onto the other.
- Maintain light and dark appearance, safe areas, Dynamic Type or font scaling,
  reduced motion, screen-reader support, and minimum native touch targets.
- Do not imply backend, Bluetooth, firmware, or persistence capabilities that
  are not implemented and verified.

## Brand Commitments

The official Steele Athletic Training Centre / SSP graphic standards are
binding for the refresh.

- Approved brand colours: red `#FF0000`, blue `#003399`, and grey `#B2B2B2`.
- Approved type family: Lato Light, Lato Normal, and Lato Black.
- Preserve the supplied SSP triquetra mark and its proportions. Do not stretch,
  rotate, recolour, crop, or add effects.
- Use only approved full-colour, single-colour, black, or accessibility-safe
  reversed logo treatments.
- Play the premium sports-app category straight: familiar native hierarchy,
  readable performance data, conventional controls, and restrained brand
  expression rather than an experimental visual metaphor.
- Use Catapult Vector as the quality reference for real-time performance
  decisions and visible device confidence. Use Strava as the quality reference
  for activity-first hierarchy, progress, history, and drill-down clarity. Do
  not copy either product's proprietary assets, wording, navigation, or brand
  colours.
- Source files currently live in the `codex/ssp-brand-dark-mode` worktree:
  `Graphic Advertising Standards Guideline.pdf`, `SATC.pdf`,
  `SSP Sign Main.pdf`, and `assets/brand/ssp-mark.png`.

## Evidence on Hand

- Existing Coach and Player routes, dashboards, analytics, session history,
  tracking, device management, firmware, onboarding, authentication, and
  profile/settings surfaces in `src/`.
- Existing semantic theme implementation in `global.css` and `src/theme.tsx`.
- Existing Gluestack UI v5 component library in `components/ui/`.
- Official brand PDFs and an extracted transparent SSP mark in the
  `codex/ssp-brand-dark-mode` worktree.
- Existing design and validation records under `design-system/ssp-mobile/` and
  `docs/superpowers/`.

## Product Principles

1. Performance insight and device operation belong in one coherent workflow.
2. Coach and Player experiences receive equal care, clarity, and capability.
3. The next meaningful action should be obvious under field conditions.
4. UI claims must remain truthful to current app, API, BLE, and firmware state.
5. Brand expression must strengthen native usability, not compete with it.

## Accessibility & Inclusion

Design and implementation must meet WCAG AA contrast where applicable and
native iOS/Android accessibility expectations. Information may not rely on
colour alone. Controls must remain usable with screen readers, reduced motion,
large text, safe-area insets, and minimum 44 pt iOS / 48 dp Android targets.
