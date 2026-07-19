# Premium GPS Density Heatmap Design

## Context

The session detail screen currently draws each mock GPS sample as a separate
semi-transparent coloured circle. The result looks like disconnected markers,
not a credible movement-density visualization. It also makes overlaps muddy,
uses a legend that does not faithfully match the rendered colours, and gives
pitch markings and heat data equal visual weight.

This design replaces that renderer with the approved **Smooth sports-science
density** direction. It applies to both Coach and Player session details because
they share `FootballPitchHeatmap`.

## Goals

- Make movement concentration readable at a glance.
- Render continuous density fields rather than visible point markers.
- Preserve a crisp, regulation-style football pitch above the heat layer.
- Use the current mock samples now and accept normalized SportTracker GPS
  samples later without changing the component contract.
- Keep the result responsive, accessible, and consistent across iOS and Android.
- Reuse the installed `react-native-svg` dependency and current Gluestack card
  system.

## Selected visual direction

The approved direction is a premium sports-science heatmap:

- A deep green landscape pitch with subtle alternating grass bands.
- Smooth, overlapping density kernels clipped to the playable pitch.
- A continuous visual scale from cyan through green, yellow, orange, and red.
- Small pale peak cores only where normalized activity is highest.
- White pitch markings drawn after the heat layer so the field remains legible.
- No visible GPS dots, connecting route, or hard contour boundaries.

The heatmap must not imply an exact travelled route. The sparse mock data
represents weighted activity samples, and future raw GPS samples will contribute
to the same density field.

## Rendering architecture

`FootballPitchHeatmap` remains the public component. Density preparation moves
into a small pure helper so the visual component only composes the card and SVG.

The helper will:

1. Discard coordinates or intensities that are not finite.
2. Clamp normalized `x`, `y`, and intensity values to the `0...1` range.
3. Calculate a local density weight for each sample from nearby samples using a
   fixed football-pitch bandwidth.
4. Normalize all resulting weights against the strongest area in the session.
5. Return render-ready kernels with position, radius, opacity, and intensity
   band.

The SVG will render each prepared kernel as layered radial gradients rather than
flat circles. Broad cyan/green halos establish the low-density field, yellow and
orange layers describe stronger activity, and compact red/peak layers identify
the highest concentration. Natural alpha overlap creates a continuous surface.
All layers are clipped to the rounded pitch boundary.

The pitch geometry, density preparation, and visual scale use normalized
coordinates, so the renderer is independent of device pixels and future GPS
sample counts. No map tiles, geocoding, or new graphics dependency is required.

## Data flow

The session detail route resolves a `MockTrainingSession` and passes it to
`FootballPitchHeatmap` as it does today. The component passes
`session.gpsPoints` to the density helper and renders the returned kernels.

The existing `GpsHeatPoint` shape remains:

```ts
type GpsHeatPoint = {
  x: number;
  y: number;
  intensity: number;
};
```

For mock sessions, `x` and `y` are normalized pitch positions and `intensity` is
the sample weight. When SportTracker data is connected, the ingestion layer will
normalize GPS positions into the same pitch-relative contract before this UI
receives them. Coordinate projection and pitch calibration remain outside the
heatmap component.

## Card and legend

The existing full-width card remains in the session detail flow. It contains:

- Title: `GPS activity`
- Subtitle: `Relative movement density across the pitch`
- A landscape pitch that uses the available card width without horizontal
  scrolling
- A continuous gradient legend labelled `Lower density` and `Peak density`
- A short text insight describing the dominant activity zone

The legend uses the exact same five-stop colour sequence as the SVG. Gluestack
semantic tokens continue to style card surfaces, borders, and typography. Raw
colour values are isolated to `react-native-svg`, which cannot consume the
NativeWind semantic classes used by the surrounding UI.

## Accessibility

The SVG remains a single accessible image rather than exposing hundreds of
decorative density layers. Its label identifies the session, dominant pitch
third, and relative peak intensity. Decorative SVG children are hidden from the
accessibility tree.

Colour is not the only signal: the visible insight and spoken summary describe
the dominant area, and the legend explicitly names both ends of the scale.
There is no required gesture, hover state, or animation. The static renderer
respects reduced-motion settings automatically.

## Empty and invalid data

- With no valid samples, the card keeps its height and shows a restrained
  `GPS density unavailable` message instead of an empty pitch.
- Invalid samples are ignored rather than crashing SVG rendering.
- A session with one valid sample renders one soft low-confidence density area;
  it does not invent a route or additional locations.

## Performance

Density preparation is deterministic and memoized by the session point array.
The renderer uses the existing SVG dependency and a bounded number of gradient
layers. If future raw sessions contain very large GPS streams, sampling or
aggregation must happen in the ingestion layer before reaching this component.
This design does not add runtime animation or continuous recomputation.

## Testing and verification

Focused tests cover:

- Invalid and out-of-range samples are filtered or clamped.
- Density values normalize to `0...1`.
- Nearby samples produce stronger density than isolated samples.
- Empty and single-sample inputs remain stable.
- The source uses radial gradients, clipping, matching legend endpoints, and
  the accessible heatmap summary.

Manual verification covers Coach and Player session details on iPhone 17 and
Android in light and dark appearance. Review checks include pitch proportions,
gradient smoothness, crisp field markings, 320-point layouts, Dynamic Type,
legend fidelity, scrolling, and absence of SVG render warnings.

The completion gate is the focused tests, ESLint, `npx tsc --noEmit`, and a
simulator visual comparison against the approved option-A companion mockup.

## Out of scope

- Live SportTracker ingestion or GPS recording
- GPS-to-pitch calibration and coordinate projection
- Exact route replay, time scrubbing, animation, or playback controls
- Player-by-player heatmap switching in the Coach view
- Map tiles, satellite imagery, venue geocoding, export, or sharing
- New charting, canvas, or GPU-rendering dependencies
