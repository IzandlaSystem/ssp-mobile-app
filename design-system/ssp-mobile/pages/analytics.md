# Analytics Page Contract

This page contract overrides `../MASTER.md` for Coach and Player Analytics.

## Time series

- Time-series cards are full width on phones; do not place two analytical
  charts side by side in the phone viewport.
- Reserve plot margins for exactly three numbered y-axis labels and 4–7
  legible x-axis labels. Add horizontal grid lines aligned to y labels.
- Every chart exposes a visible unit in its title, metadata, axis labels, or
  value formatting. Its accessibility label summarizes the selected range,
  minimum, maximum, and latest value.
- Render a smooth path with clamped control points. The curve must not visibly
  overshoot the data range; empty, one-point, flat, and negative datasets must
  not emit invalid geometry.
- Range controls visibly update all local mock series, x labels, and metadata
  for Day, Week, and Month. If a range cannot change visible data, render it
  non-interactive rather than selected-looking.

## Bars and feedback

- Bar charts show a readable value label for every bar, including percentage
  units where applicable; do not rely on bar length or green alone.
- Player coach feedback is one divided, newest-first card with three local
  entries. Each entry has coach identity, absolute date, optional session
  context, and note body. It has no social or persistence affordances.

## Review conditions

No axis label, unit, value label, or chart content may clip at 320–430 pt
widths, large Dynamic Type, either appearance, or above the system tab bar.
Charts remain static when reduced motion is enabled unless a meaningful motion
alternative is supplied.

Exercise Day, Week, and Month and confirm each selection updates every series,
x label, and metadata; inspect each chart’s accessible range/minimum/maximum/
latest summary and focus semantics. Add focused pure assertions for empty,
single-point, flat, negative, and normal data: generated geometry contains no
`NaN`/`Infinity`, and smooth paths do not overshoot their data range.
