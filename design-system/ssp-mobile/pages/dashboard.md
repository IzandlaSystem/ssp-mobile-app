# Dashboard Page Contract

This page contract overrides `../MASTER.md` for Coach Home and Player Home.

## Hierarchy and density

- Use one compact performance summary hero, 144–160 pt high. It combines the
  score/ring, score change, and role-specific context; it is not a standalone,
  oversized ring.
- Use one goals container with four compact labeled progress rows. Each row
  shows its current value, target, and unit; do not use four separate goal
  cards or green alone to indicate progress.
- Prioritize the summary and role-specific next-action context earliest in the
  first viewport; goals and metrics may flow below it. Show at most four
  primary KPI tiles before secondary metrics and avoid duplicated values.
- Preserve flexible vertical content rather than fixed heights so Dynamic Type
  can expand labels and values without clipping. Do not require the greeting,
  hero, action, goals, and metrics to fit together at 320 pt or largest Dynamic
  Type.

## Role-specific next action

| Role | Required next-action emphasis |
| --- | --- |
| Coach | Next session: date, focus, and squad context; actions only when they navigate or update visible local state. |
| Player | Today’s plan: session title, duration, and focus; it precedes the long metric list. |

Use compact card chrome and 16–20 px screen padding. The hero, goal container,
and action card must remain clear in light/dark themes and above the native tab
bar safe area.
