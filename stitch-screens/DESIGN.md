---
name: Kinetic Technical
colors:
  surface: '#131314'
  surface-dim: '#131314'
  surface-bright: '#3a393a'
  surface-container-lowest: '#0e0e0f'
  surface-container-low: '#1c1b1c'
  surface-container: '#201f20'
  surface-container-high: '#2a2a2b'
  surface-container-highest: '#353436'
  on-surface: '#e5e2e3'
  on-surface-variant: '#bac9cc'
  inverse-surface: '#e5e2e3'
  inverse-on-surface: '#313031'
  outline: '#849396'
  outline-variant: '#3b494c'
  surface-tint: '#00daf3'
  primary: '#c3f5ff'
  on-primary: '#00363d'
  primary-container: '#00e5ff'
  on-primary-container: '#00626e'
  inverse-primary: '#006875'
  secondary: '#c4c6d1'
  on-secondary: '#2d3039'
  secondary-container: '#444650'
  on-secondary-container: '#b3b5c0'
  tertiary: '#c3ff77'
  on-tertiary: '#1f3700'
  tertiary-container: '#93e700'
  on-tertiary-container: '#3d6300'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#9cf0ff'
  primary-fixed-dim: '#00daf3'
  on-primary-fixed: '#001f24'
  on-primary-fixed-variant: '#004f58'
  secondary-fixed: '#e0e2ed'
  secondary-fixed-dim: '#c4c6d1'
  on-secondary-fixed: '#181b24'
  on-secondary-fixed-variant: '#444650'
  tertiary-fixed: '#a0fb00'
  tertiary-fixed-dim: '#8cdc00'
  on-tertiary-fixed: '#102000'
  on-tertiary-fixed-variant: '#304f00'
  background: '#131314'
  on-background: '#e5e2e3'
  surface-variant: '#353436'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '800'
    lineHeight: '1.1'
    letterSpacing: -0.04em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  title-md:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: '1.4'
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.5'
  label-technical:
    fontFamily: monospace
    fontSize: 12px
    fontWeight: '500'
    lineHeight: '1'
    letterSpacing: 0.05em
  stats-xl:
    fontFamily: Inter
    fontSize: 40px
    fontWeight: '800'
    lineHeight: '1'
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  container-margin: 20px
  gutter: 16px
---

## Brand & Style
The brand personality is high-octane, precise, and uncompromising. This design system is built for elite athletes and data-driven fitness enthusiasts who view their performance through a technical lens. 

The aesthetic merges **Minimalism** with **Modern-Technical** influences. It avoids unnecessary decoration, focusing instead on data clarity and high-contrast signaling. The emotional response should be one of focus, urgency, and professional-grade reliability. Visuals are inspired by automotive telemetry and aerospace instrumentation—engineered rather than decorated.

## Colors
The palette is built on a "Total Dark" foundation to minimize eye strain during high-intensity workouts and to make data "pop" with maximum luminance.

- **Background:** Deep space near-black charcoal (#0A0A0B) provides the infinite canvas.
- **Surface:** Deep Navy (#14171F) defines the containers. Every surface element must utilize a 1px border of the primary color at 15% opacity to maintain structure without breaking the dark immersion.
- **Accent/Action:** Electric Blue (#00E5FF) is reserved for primary actions, progress indicators, and active states.
- **Feedback:** Neon Green (#A3FF00) denotes successful completion or "in-zone" performance, while Warning Red/Orange (#FF3B30) is strictly for alerts or exceeded limits.

## Typography
The design system exclusively uses **Inter** to ensure maximum legibility at high speeds. 

For technical data, raw logs, and timestamped labels, use a **monospaced styling** (leveraging Inter’s tabular numbers or a system monospace fallback). This reinforces the "performance instrument" feel. 
- Use **Heavy weights (700-800)** for primary metrics and headlines to create a strong visual hierarchy.
- Use **Tabular Numbers** (`tnum`) for all numerical data displays to prevent layout jitter during real-time data updates.
- All technical labels should be uppercase with slight letter spacing for a "HUD" (Heads-Up Display) effect.

## Layout & Spacing
The layout follows a **Fluid Grid** model with high density. The rhythm is based on a **4px baseline grid**, reflecting the "precise" nature of the brand.

- **Desktop:** 12-column grid, 24px gutters.
- **Mobile:** 4-column grid, 16px gutters, 20px side margins.
- **Alignment:** Content should feel locked to the grid. Use heavy horizontal rules (1px, 10% white) to separate technical data sections.
- **Density:** High. Prioritize information density over expansive white space to allow athletes to see multiple metrics at a single glance.

## Elevation & Depth
In this dark environment, depth is communicated through **Tonal Layering** and **Ghost Outlines** rather than traditional shadows.

- **Level 0 (Background):** #0A0A0B.
- **Level 1 (Cards/Containers):** #14171F.
- **Level 2 (Modals/Popovers):** #1C202B with a more pronounced 1px solid border (#00E5FF at 30% opacity).
- **Interactive Depth:** No drop shadows are used. Instead, use "Glow" effects (Outer Glow) using the Primary color (#00E5FF) only for active states or critical alerts to simulate light emission from a screen.

## Shapes
The shape language is rigid and disciplined. A **strict 4px border-radius** is applied to all interactive components. 

This sharpness emphasizes the "engineered" feel of the app, distancing it from soft, consumer-grade lifestyle apps. 
- **Buttons/Inputs:** 4px radius.
- **Cards:** 4px radius.
- **Progress Bars:** Flat ends (0px) or 2px radius for a more technical look.
- **Icons:** Use sharp or slightly softened (1px corner) geometric iconography.

## Components
- **Buttons:** 
  - *Primary:* Solid #00E5FF with Black text. 4px radius.
  - *Secondary:* Transparent with 1px #00E5FF border (100% opacity) and #00E5FF text.
- **Technical Chips:** Small, 4px radius, #14171F background with monospaced uppercase text. Used for status tags (e.g., "GPS: LOCKED").
- **Inputs:** Dark background (#0A0A0B), 1px border (#00E5FF at 15%), 4px radius. On focus, the border becomes 100% #00E5FF with a subtle outer glow.
- **Data Cards:** #14171F surface, 1px border (#00E5FF at 15%). Title is monospaced uppercase; large metric is bold Inter.
- **Progress Bars:** Background #1C202B, fill color #00E5FF or #A3FF00. Segmented bars are preferred for a more "telemetry" look.
- **Checkboxes/Radios:** Square (4px radius). When checked, they are solid #00E5FF with a "check" or "dot" in the background color.
