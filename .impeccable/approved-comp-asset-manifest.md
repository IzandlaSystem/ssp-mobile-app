# Approved Home Comp Asset Manifest

## Decision

No new raster media is required. The approved Home comps are implementation references, not runtime image assets. During Task 2, copy the official mark byte-identically from `.worktrees/ssp-brand-dark-mode/assets/brand/ssp-mark.png`; do not redraw, crop, recolour, or process it.

| Visible ingredient | Classification | Implementation decision |
| --- | --- | --- |
| SSP triquetra mark | Existing project asset | Source: `.worktrees/ssp-brand-dark-mode/assets/brand/ssp-mark.png`; PNG, 512 x 512 px, RGBA transparency. Preserve full square canvas and proportions; render responsively without crop/effects. |
| Role greeting, organisation/context, scores, labels, dates, session/activity and goal values | Semantic Gluestack code | `Heading`/`Text` and truthful provider-backed values; screenshot values are directional only, not product truth. |
| White canvas, deep-blue performance hero, grouped readiness/list surfaces, next-session surface, goal/activity columns, dividers, progress tracks, spacing, corners and type hierarchy | Semantic Gluestack code | Existing Gluestack primitives and semantic theme tokens; no flattened card/image backgrounds. |
| Performance trend, people, check/status, target, tracker/device, battery, upload, calendar, activity, dumbbell, boot, lightning, chevrons, profile and tab symbols | Lucide/native icon | `lucide-react-native` is already installed; use native tab icons where the existing Expo Router tab system supplies them. Keep the red attention dot as semantic styling, paired with copy/icon. |
| Circular calendar tile and pale icon discs | SVG/chart code | Compose circle backgrounds in layout and place semantic calendar/icon vectors inside; no raster tile. |
| Goal progress bars | SVG/chart code | Draw with layout views or SVG using real available metrics; not a screenshot asset. |
| Device connected indicator and attention dot | Semantic Gluestack code | Tokenised blue/red circles plus accessible status text; no media. |
| System status bar and home indicator | Native platform chrome | Not application content; leave to iOS/Android. |
| Decorative hero score-ring/dot treatment | Accepted omission | Explicitly do not literalize; omit rather than manufacture decorative raster/SVG. |
| Dark-mode preview banner | Accepted omission | Explicitly out of application content scope. |

## Produce Items

None. Therefore no new path, dimensions, format, crop, or transparency specification applies.

## Final Verdict

Faithful implementation needs one existing transparent PNG (the official SSP mark) and semantic/native code for every other visible ingredient. Do not generate or add raster imagery.
