# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

SSP Mobile App — an Expo companion app for SSP-S1 devices (Nordic Thingy:91X / nRF9151). Talks to firmware over BLE GATT for live sensor streaming, session history, firmware diagnostics, and OTA DFU. The repo also carries the firmware-side protocol specs (see `docs/superpowers/specs/`).

> **Working tree is mid-rebuild.** Branch `codex/phase0-contracts` is a from-scratch rewrite. The current working tree contains only a clean onboarding → auth scaffold (see *Current state*). The prior BLE companion app — `src/app/{tracking,history,maintenance,test-runner,diagnostics}.tsx`, `src/services/{ble.tsx,dfuService.ts,nrf91DfuService.ts,testRunner.ts,testCases.ts}`, and `src/components/ui/*` custom components — still exists in `HEAD` but is **deleted in the working tree** (uncommitted). When asked to work on BLE/DFU/tracking features, check `git show HEAD:<path>` and the design docs first; those files are the source of truth for the intended architecture until they are restored/re-implemented.

### Current state (working tree)

A minimal Expo Router scaffold:
- `src/app/index.tsx` — entry gate. Reads `isOnboardingComplete()` (AsyncStorage) and `router.replace`s to `/onboarding` or `/auth`. `EXPO_PUBLIC_FORCE_ONBOARDING=true` always routes to onboarding (dev-only).
- `src/app/onboarding.tsx` — 3-page carousel (Connect / Track / Maintain) with haptics + reduced-motion handling; sets the onboarding-complete flag on finish.
- `src/app/auth.tsx` — **UI only.** Sign-in form + Apple/Google OAuth buttons. All handlers are `TODO(supabase)` placeholders awaiting the Supabase auth client.
- `src/app/_layout.tsx` — root layout: loads Figtree fonts, holds splash visible until fonts ready, wraps app in `ThemeProvider` → `SafeAreaProvider` → `GluestackUIProvider`, renders a `Stack` with `slide_from_right` animation and no headers.
- `src/theme.tsx` — `ThemeProvider` + `useTheme()` exposing `mode: "light" | "dark" | "system"`, persisted to AsyncStorage key `theme-mode`. `toggle()` flips light↔dark (system → dark on first press).
- `src/lib/onboarding.ts` — AsyncStorage flag (`onboarding-complete`).
- `src/components/onboarding/` — `OnboardingPage`, `ProgressDots`.
- `global.css` (repo root) — design tokens for light/dark. **SSP design system: dark-tech slate + green CTA `#22C55E`.** Tokens are space-separated RGB triples consumed by NativeWind (`bg-primary`, `text-foreground`, etc.). Dark overrides live under `@media (prefers-color-scheme: dark)`; NativeWind maps that to `Appearance.getColorScheme()` on native.

## Stack

- **Expo SDK 56**, React Native 0.85, React 19, TypeScript (strict).
- **expo-router** (file-based routing, `typedRoutes: true` in `app.json`).
- **NativeWind v5** (Tailwind v4 via `@tailwindcss/postcss` + `react-native-css`). Config: `metro.config.js` (`withNativewind`, `inlineRem: 16`), `postcss.config.mjs`, `babel.config.js` (`nativewind/babel`). `src/declarations.d.ts` allows side-effect CSS imports.
- **gluestack-ui v5** (`@gluestack-ui/core`) — generated components live in `components/ui/*` (repo root, not `src/`). Provider at `components/ui/gluestack-ui-provider` calls `Appearance.setColorScheme(mode)` from the theme.
- **@legendapp/motion** for animations, **lucide-react-native** for icons, **@react-native-async-storage/async-storage** for persistence, **Figtree** font.

## Commands

```bash
npx expo start          # dev server (foreground)
CI=1 npx expo start    # background dev server (non-interactive; --non-interactive is not supported)
npx expo run:ios        # native dev-client build+run (required for BLE — expo-go can't do BLE)
npx expo run:android
npm run lint           # expo lint
npx tsc --noEmit       # typecheck
```

No test runner is configured (no Jest/Vitest). The `2026-06-21-mobile-app-test-runner-*.md` docs describe an **in-app** firmware test runner (a screen), not a unit test suite.

## Conventions & gotchas

- **`@` alias resolves to the project root at runtime, not `src/`.** `babel.config.js` maps `@` → `./`. Use `@/components/ui/...` and `@/global.css` for root-level imports; use **relative** imports (`../theme`, `../lib/onboarding`) for `src/` modules. (tsconfig also lists `./src/*`, but the runtime root mapping wins — don't rely on `@/` reaching into `src/`.)
- **Typed routes regenerate only after a bundle.** New `src/app/*` routes fail `tsc` until a dev server bundle regenerates `.expo/types/router.d.ts`. Run the dev server once after adding routes before trusting typecheck.
- **`.npmrc` has `legacy-peer-deps=true`** — keep it; the SDK 56 / RN 0.85 peer-dep graph needs it.
- **Env vars** (`EXPO_PUBLIC_*`, read at build time): `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `EXPO_PUBLIC_FORCE_ONBOARDING`. Copy `.env.example` → `.env.local` (gitignored). Supabase client is not yet installed/wired.
- **global npm cache** has had root-owned files in this environment; `.npm/.npm-cache` is gitignored as a workaround. If `npm install` fails with EACCES, `sudo chown -R $(whoami) ~/.npm` is the known fix.
- Design system contrast: both palettes keep body/secondary text ≥ 4.5:1. The accent green `#22C55E` is the CTA color; do not introduce competing accent hues.

## Tooling

- **gluestack MCP server** (`.mcp.json`) provides component metadata/docs — use it when adding or modifying gluestack components rather than guessing props.
- **UI/UX skills** (`ui-ux-pro-max`, `design-system`, `gluestack-ui-v5`, etc.) are managed via `skills-lock.json` and live under `.agents/skills/` and `.claude/skills/`.
- Design specs and implementation plans live in `docs/superpowers/specs/` and `docs/superpowers/plans/`, plus dated top-level `2026-06-*.md` files. The BLE protocol alignment spec (`docs/superpowers/specs/2026-06-23-ble-protocol-alignment-design.md`) is the authoritative GATT characteristic reference (Service UUID, characteristics 0x03–0x08, session streaming/deletion, live data, DFU control).

## Architecture (intended, from design docs)

The prior (and intended) app is a 5-tab BLE companion:

```
UI layer (expo-router screens)  →  State (React contexts: BleContext, TestRunnerContext)
                                  →  Service layer (ble.tsx singleton, testRunner.ts, dfuService.ts / nrf91DfuService.ts)
                                  →  Hardware: Thingy:91X GATT (BLE)
```

- BLE access goes through a single `bleManager`/`ble.tsx` singleton; screens consume it via context, never instantiating `BleManager` directly.
- Sequential BLE operations only (no parallel GATT commands); per-test timeouts default 5s (notification-rate tests 6s).
- DFU flows target the nRF9151 relay and the dual-chip OTA selector (see commit `dc3e24a`). DFU trigger tests run last and are gated behind a confirmation dialog.
- The in-app test runner validates implemented firmware features only (Device Status, Session START/STOP, A-GPS Inject, DFU Control) — placeholder firmware features are skipped.