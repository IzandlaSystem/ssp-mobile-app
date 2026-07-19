# Analytics Session History Design

**Date:** 2026-07-19  
**Status:** Approved for implementation planning

## Goal

Add truthful, mock-backed SportTracker session history to Coach and Player
Analytics. Users can expand a session list, open a dedicated detail page, and
move through sessions chronologically with Previous and Next controls.

This phase does not sync BLE, GPS, Supabase, or live tracker data. The UI must
describe the records as local session history without claiming that a real
device sync occurred.

## Experience

### Analytics session section

- Coach and Player Analytics each receive a full-width `Sessions` section near
  the bottom of the screen, before Top performers or Coach feedback.
- The section header shows the number of recorded sessions and toggles the list
  open or closed with an accessible chevron control.
- Each row shows session name, calendar date, start time, duration, venue,
  intensity, and a disclosure icon.
- A row press pushes the appropriate role-specific detail route and preserves
  native back navigation.
- The collapsed and expanded states are local UI state and need not persist.

### Session detail

- The top control row contains `Previous` and `Next` buttons. These are the two
  requested session-navigation controls, not Analytics view toggles.
- Previous moves to the immediately earlier session; Next moves to the
  immediately later session. The unavailable direction is visibly and
  accessibly disabled at either end of the history.
- The page presents, in order:
  1. Session identity, type, date, start time, end time, and duration.
  2. Football-pitch GPS heatmap with a low-to-high intensity legend and a text
     summary for assistive technology.
  3. Venue and coach information.
  4. Soccer performance metrics.
- Coach details show squad aggregates and attendance. Player details show the
  selected athlete's metrics from the same session.
- An unknown session ID renders a `Session unavailable` state with a working
  back action.

## Metrics

The mock records provide soccer-relevant measurements where applicable:

- Total distance
- Training load
- Average speed and maximum speed
- Sprint count
- High-speed running distance
- Accelerations and decelerations
- Average and maximum heart rate
- Work-to-rest ratio
- Coach view: attendance and team-average/peak values
- Player view: the athlete's individual values

Values use explicit units and must not imply precision beyond the mock data.

## Data contract

One shared, chronologically ordered mock dataset is the source of truth. Each
session contains:

- Stable ID and timestamps
- Name, session type, coach, and venue
- Intensity and attendance
- Normalized GPS density points with coordinates and intensity
- Team metric values
- Player metric values

Adjacent-session navigation is derived from the sorted dataset rather than
stored as duplicated IDs. Timestamps must be valid ISO values, end after start,
and produce the displayed duration. GPS coordinates and density values remain
inside normalized pitch bounds.

## Component and route structure

Shared Gluestack-based components keep the two roles consistent:

- `SessionsSection` owns expansion and renders the session rows.
- `SessionRow` presents the tappable summary with a minimum platform touch
  target and accessible label.
- `SessionDetailScreen` owns session lookup, chronological navigation, role
  metric selection, and the unavailable state.
- `FootballPitchHeatmap` renders pitch markings and density spots with the
  existing `react-native-svg` dependency.

Coach and Player detail routes remain thin wrappers that select the role and
pass the route ID to the shared detail screen. No new dependency is required.

## Visual system

- Reuse the SSP semantic tokens, Figtree typography, card radius, borders,
  spacing scale, safe-area treatment, and current DashboardScreen patterns.
- Use Gluestack components and compound component conventions instead of raw
  React Native primitives where an existing component is available.
- Use Lucide icons already present in the project; no emoji or custom icon set.
- Touch targets are at least 44 pt on iOS and 48 dp on Android with at least
  8 px spacing between adjacent controls.
- The heatmap may use colour intensity visually, but its legend and accessible
  summary must also communicate the distribution. Colour is not the only cue.
- Support light/dark appearance, Dynamic Type, reduced motion, and 320-430 pt
  phone widths without horizontal scrolling or tab-bar overlap.

## Testing and verification

Focused tests cover:

- Session timestamps and chronological ordering
- Previous/Next results and first/last boundaries
- Correct role-specific metric selection
- Duration consistency
- GPS point coordinates and intensities remaining within pitch bounds

Manual simulator verification covers both Coach and Player flows on iPhone 17
and Android:

- Expand and collapse the Sessions section
- Open every session row
- Navigate Previous and Next through the complete ordered history
- Confirm boundary buttons disable correctly
- Confirm native back behavior
- Inspect heatmap, legend, metrics, text scaling, safe areas, and bottom-tab
  clearance in light and dark appearance

The existing TypeScript, lint, unit-test, protocol-test, and Expo web-export
checks remain the completion baseline. Pre-existing generator errors must be
reported separately rather than attributed to this feature.

## Out of scope

- Live SportTracker ingestion
- BLE/GPS recording changes
- Supabase schema or persistence
- Map tiles, venue geocoding, or route replay
- Session editing, deletion, sharing, filtering, or exporting
- Player-by-player drill-down inside the Coach detail page
