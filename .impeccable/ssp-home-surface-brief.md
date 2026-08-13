# SSP Coach and Player Home Surface Brief

## Scope and Mode

- Operate-mode north star for both role Home screens and the shared component grammar that follows from them.
- Approved on 2026-08-12 as the blend of composition A's hierarchy and composition C's readiness rows.
- Coach comp: `.impeccable/mocks/coach-home-approved.png`.
- Player comp: `.impeccable/mocks/player-home-approved.png`.

## Job and Composition

- First answer: how performance is tracking now.
- Second answer: whether the devices producing that evidence are field-ready.
- Third answer: what session or plan comes next.
- Then expose goals and recent activity without crowding the first decision.

## Component Grammar

| Ingredient | Commitment | Implementation medium |
| --- | --- | --- |
| Identity | Compact supplied SSP mark plus role greeting/context | Existing PNG asset plus semantic Gluestack layout |
| Performance hero | One dominant deep-blue field; large value, supporting facts, icon+label status | Gluestack Card/Text/Heading/Icon, semantic tokens |
| Readiness | One white grouped surface with aligned rows and 1px dividers | New shared `DeviceReadinessCard` composed from existing Gluestack primitives |
| Attention | SSP red only as a small non-text dot, always paired with copy/icon | Semantic/native styling |
| Next plan/session | One full-width native row with date, title, context and truthful action | Existing Gluestack row/card grammar |
| Goals/activity | Compact lists with modest progress/identity graphics | Existing dashboard components and Lucide icons |
| Navigation | Existing four native tabs per role | Expo Router NativeTabs |

## Visual Contract

- Lato Normal for body/data labels and Lato Black for major values/headings.
- Card corners remain 12–16px; row groups use restrained borders and minimal elevation.
- SSP blue `#003399` is the dominant light-mode action/data field; exact red `#FF0000` is non-text attention/live emphasis only.
- Canvas is quiet `#F8FAFC`; aligned rows and open space replace a dense card mosaic.
- Coach and Player use the same scale, finish, spacing rhythm, and device prominence with role-appropriate content.

## Do Not Literalize

- Generated decorative score rings.
- Dark-mode preview banners inside application content.
- Invented generated values, activity destinations, status science, or copy not supported by the existing data/providers.
- Generated split columns at widths or font scales where they would compromise readability; implementation remains responsive and accessible.

## Unresolved

- Final runtime screenshots may tune spacing and grouping within the approved topology, but may not replace it.
