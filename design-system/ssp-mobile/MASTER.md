# SSP Mobile Design System

Page contracts in `design-system/ssp-mobile/pages/` override this file.

## Foundations

Use the semantic tokens already implemented in `global.css`; do not introduce a
second palette or hard-code red/brand alternatives in app UI.

| Semantic role | Light | Dark |
| --- | --- | --- |
| Primary / ring | green `#22C55E` | green `#22C55E` |
| Background | slate `#F8FAFC` | slate `#0F172A` |
| Card / popover | white `#FFFFFF` | slate `#1E293B` |
| Secondary / muted surface | slate `#F1F5F9` | slate `#1E293B` / `#334155` |
| Foreground | slate `#0F172A` | slate `#F8FAFC` |
| Muted foreground | slate `#64748B` | slate `#94A3B8` |
| Border / input | slate `#E2E8F0` | slate `#334155` |
| Destructive | red `#EF4444` | red `#F87171` |

- Use NativeWind semantic classes such as `bg-background`, `bg-card`,
  `bg-muted`, `text-foreground`, `text-muted-foreground`, `text-primary`, and
  `border-border`. Use green for meaningful emphasis, never as the only status
  signal.
- Figtree is the heading and body family. Values may be bold; labels remain
  readable at the user’s Dynamic Type setting.
- Prefer Gluestack UI v5 primitives and built-in props, then semantic-token
  `className` values. No new UI or chart dependency.
- Use the existing spacing scale: 8, 12, 16, 24 px for dense dashboard gaps;
  screen padding is 16 or 20 px. Cards are normally `rounded-2xl border
  border-border bg-card`.

## Platform and accessibility contract

- Support light and dark appearance, Dynamic Type, reduced motion, and safe
  areas. Content must not sit behind system UI or the tab bar.
- Interactive targets are at least 44 pt on iOS and 48 dp on Android. Icon-only
  controls require an accessible label and hit area meeting the same minimum.
- Respect reduced motion: no essential information may depend on animation.
  Motion, when used, is brief (150–300 ms) and decorative.
- Text and controls must remain distinguishable with high contrast in both
  themes. Do not communicate state by color alone.

## Navigation and interaction truth

- Each role exposes exactly four platform-native bottom tabs. Coach: Home,
  Analytics, Squad, Profile. Player: Home, Analytics, Trainer, Profile.
  Detail routes are push screens, never hidden tab slots.
- Use Expo Router NativeTabs for the system tab bar; use SF Symbols on iOS and
  Material Symbols on Android. In-content icons use Lucide through Gluestack
  `Icon`.
- Every visible control must do one of three things: change visible local
  state/data, navigate to its named destination, or render as visually
  non-interactive information. Never show an enabled-looking control that does
  none of these.
- Local mock interactions must update the affected content and expose the
  selected state accessibly. Deferred backend behavior is shown as information
  or a clearly disabled/explanatory control, not simulated success.

## Acceptance review

- Verify iOS and Android tab bars contain exactly four evenly distributed,
  labeled routes per role; no label truncation or hidden-detail gaps.
- Verify 320, 375, 390, and 430 pt phone widths; largest Dynamic Type; both
  themes; reduced motion; and safe-area/tab-bar clearance.
- Exercise each visible control: confirm its stated local state/data change or
  named navigation, or confirm it is visually non-interactive. Inspect
  screen-reader labels, roles, focus order, and chart summaries.
- Add focused pure assertions for chart geometry using empty, single, flat,
  negative, and normal series; paths must contain no `NaN`/`Infinity` and
  smooth curves must remain within the data range.
- Do not add APIs, BLE, Supabase, persistence, or live chart behavior to satisfy
  this visual contract.
