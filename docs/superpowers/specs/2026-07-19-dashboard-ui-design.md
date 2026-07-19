# SSP Mobile Dashboard and Analytics Visual Contract

> Scope: local/mock UI only. This is the implementation source of truth for
> dashboard, analytics, feedback, navigation, and interaction fidelity.

## Shared foundation

Follow `design-system/ssp-mobile/MASTER.md` and `global.css`: Figtree with the
existing semantic slate surfaces and green `#22C55E` primary/ring. Use
Gluestack UI v5 and NativeWind v5 semantic tokens; do not add hues, UI/chart
libraries, APIs, BLE, Supabase, or persistence.

All dashboard and analytics screens support light/dark appearance, Dynamic
Type, reduced motion, and safe areas. Interactive targets are at least 44 pt
on iOS and 48 dp on Android, with labels and screen-reader names.

## Native information architecture

Exactly four platform-native bottom tabs appear for each role:

| Role | Tabs |
| --- | --- |
| Coach | Home, Analytics, Squad, Profile |
| Player | Home, Analytics, Trainer, Profile |

Use Expo Router NativeTabs with system icons (SF Symbols on iOS, Material
Symbols on Android); detail screens push above the tab bar. Do not reserve tab
slots for detail routes or imitate a system tab bar with custom UI.

## Dashboard hierarchy

### Coach Home

First-viewport priority is greeting/context, team summary hero, and next
session context; team health, weekly goals, and secondary metrics follow in
that order as content flows. The hero states team score plus active-player,
average-load, and attention context. The next-session card is the primary
action area and only offers truthful actions. Do not require all content to fit
in one viewport or use fixed-height clipping at 320 pt or largest Dynamic Type.

### Player Home

First-viewport priority is greeting/team, personal summary hero, and Today’s
Plan context; weekly goals and compact personal metrics follow as content
flows. Today’s Plan answers what the player does next; lower metrics only add
a distinct decision signal. Do not require all content to fit in one viewport
or use fixed-height clipping at 320 pt or largest Dynamic Type.

The reusable dashboard details are specified by
`design-system/ssp-mobile/pages/dashboard.md`.

## Analytics and feedback

Analytics range controls have day/week/month local mock datasets. Selecting a
range updates every affected series, x labels, and card metadata. Time-series
and bar requirements are specified by
`design-system/ssp-mobile/pages/analytics.md`.

Coach feedback is a newest-first local feed of three realistic ISO-dated
entries. Each entry shows coach identity, optional session context, an absolute
date, and the note body. Use one containing card with dividers; do not add
likes, replies, unread state, pagination, or persistence.

## Truth and verification rules

A visible control must change visible state/data, navigate to the named
destination, or render visually non-interactive. Mock controls may demonstrate
local behavior but must not imply a backend side effect. Never use enabled
styling for a control that has no destination or state change.

Before visual acceptance, check both roles for four native tabs, no tab-label
truncation, 44 pt/48 dp targets, safe-area clearance, both themes, largest
Dynamic Type, reduced motion, and chart labels/units that remain visible.

Also exercise every visible control and confirm its local state/data update,
named navigation, or non-interactive treatment; select each analytics range
and confirm all series, x labels, and metadata update. Inspect screen-reader
labels, roles, focus order, and chart range/minimum/maximum/latest summaries.
Add focused pure chart assertions for empty, single, flat, negative, and normal
series: no path may contain `NaN`/`Infinity` or overshoot its data range.
