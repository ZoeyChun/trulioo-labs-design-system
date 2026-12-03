# Demo 3 — Home card states

The three briefing cards under the home hero — Insight, Verification Summary and
Recent Transactions — pulled out of `index.html` so the dev team can see what each
one does while it is **loading**, when there is **no data**, and when **data is not
available**.

The page is designs only: one labelled row per state, cards sitting directly on the
page with no container around them. No prose.

Four rows: Loaded, Loading, No data, Error.

| | |
|--|--|
| Open | `card-states/index.html` |
| Shareable | <https://claude.ai/code/artifact/733d90f9-0125-4059-95d2-46a1e7f4f19e> — self-contained copy, same CSS |
| Live | `zoeychun.github.io/trulioo-labs-design-system/portal-2.0/demo-3/card-states/` |
| State CSS | [`../css/d3-brief-states.css`](../css/d3-brief-states.css) — the deliverable |
| Loaded card CSS | [`../css/briefing.css`](../css/briefing.css) — unchanged |
| Card markup | the three `<template>` blocks at the bottom of `card-states/index.html` |
| Page chrome | `card-states/index.html` `<style>` + `card-states.js` — page only, not for the product |

The cards on this page are the real markup under the real CSS. The page sets
`data-d3-home-layout="4"` on `<html>` and loads `css/d3-home-refresh.css`, so what
renders is the Home 4 treatment that ships today, not a mock of it.

## The API

One attribute on the card drives all four states:

```html
<article class="d1-brief__card d1-brief__card--summary"
         data-d1-card="summary"
         data-d1-card-state="loading">
```

| Value | Meaning |
|---|---|
| `ready` (or absent) | Resolved with rows — the card `briefing.css` already draws |
| `loading` | Request in flight |
| `empty` | Resolved, returned nothing |
| `error` | The backend call failed — it is down or unreachable |

**The error state offers no action.** Per the dev note: the UI queries the backend
for what these cards show, and if the backend is down there is nothing the user
can do about it. So the copy is deliberately generic — "Something went wrong",
matching the existing error pages — and there is no Retry anywhere. All three
cards say the same sentence; the card's own label says which one failed.

**No data and error share one box.** Both are states with nothing to show, so both
use the dashed `.d1-brief__empty` placeholder at the same size and position, and
only the words differ. The Announcement component is no longer used by these
cards at all.

The card carries all four bodies at once and the CSS picks one. There is no second
card to keep in sync. `setCardState()` in `card-states.js` is the whole of the JS
side — the attribute, `aria-busy`, and one polite live region.

## What was decided, and why

- **All four states are the same height.** The card is a two-row grid — one row
  for the body, one for the foot — and every body is dealt into the same cell,
  every foot element into the other. Each row is then as tall as its tallest
  occupant, so the card does not resize when its state changes. No magic number,
  and it holds at any width as the copy rewraps.
- **Switching is by `visibility`, not `display`.** A hidden body has to keep
  claiming its cell or the row collapses to whatever is showing and the card
  resizes again. `visibility: hidden` still takes it out of the tab order and off
  the accessibility tree.
- **The foot row is the action link's own line.** `--d1-brief-foot: 16px`,
  declared once and used both by the grid row and by the no-data box that reaches
  past it. Nothing taller ever sits there now that no state carries a button, so
  the loaded card is the same height it is in production.
- **The grid needs an explicit stretching column.** `.d1-brief__card` still carries
  `justify-content: space-between` from `briefing.css`, where it was a flex value.
  On a grid that stops a single implicit `auto` track from filling the card, so
  every body sizes to its own content and sits in a column narrower than the card
  — invisible at narrow card widths, obvious at wide ones. `grid-template-columns:
  minmax(0, 1fr)` fixes it; `minmax(0, …)` rather than plain `1fr` so the data
  table's min-content width cannot push the column wider than the card either.
- **No data and error both run to the card's edge.** Neither has an action to
  offer, so the box takes
  the whole region rather than stopping above an empty foot row. It reaches down
  with a negative bottom margin instead of spanning both grid rows: the bodies are
  what size row 1, so a body that spans stops sizing it and the card loses the gap
  and the foot off its height.
- **The label row is real in every state.** "Verification Summary" and "Recent
  Transactions" render as text even while loading — the heading is what tells the
  user *which* card is empty or broken. The Insight card has no label, so its
  skeleton stands in for the headline instead.
- **Nothing-to-show states stay quiet.** Both `empty` and `error` get a dashed
  box, grey text, no icon, no colour and no action — the same treatment the KYB
  report gives an empty signal category (`.kyb-signal-category__empty`). Neither
  is the user's to fix, so neither shouts.
- **The Insight card speaks in its own headline type.** It has no label row and no
  small body copy — it is a headline. So its empty and error states write a
  sentence at the same 28px the loaded card uses, rather than borrowing the data
  cards' dashed box. The type is `.d1-brief__card--alert h2`; the state CSS
  redeclares none of it.
- **Nothing here is new invention.** The shimmer is the report's shimmer, the
  dashed box is `.kyb-signal-category__empty`'s treatment.

## Borrowed patterns

| This file | Comes from |
|---|---|
| Shimmer gradient + 1.2s sweep | `[data-d3-field].is-skeleton` / `@keyframes d3-kyb-skel` in `css/d3-workspace.css` |
| Bone classes on a shared base | `.d3kf-sk` in `css/d3-kyb-findings.css` |
| Dashed "nothing here" box | `.kyb-signal-category__empty` in `css/d3-kyb-report-panels.css` |
| Reduced-motion fallback | `@media (prefers-reduced-motion)` in `css/d3-kyb-findings.css` |

## Dropping it into Home

1. Add `<link rel="stylesheet" href="css/d3-brief-states.css?v=1">` to `index.html`
   after `css/briefing.css`.
2. Wrap each card's existing body in `<div class="d1-brief__ready">`. The wrapper
   inherits `.d1-brief__stack`'s own rhythm, so this changes nothing visually.
3. Paste the three state bodies out of the `<template>` blocks at the bottom of
   `card-states/index.html`.
4. Set `data-d1-card-state` as each request resolves.

## Two things found on the way

- **`briefing.css`'s flush first row never takes effect.** The rule
  `.d1-brief__tx-table tr:first-child td { padding-top: 0 }` scores (0,2,2) and is
  outranked by `.d1-brief__tx-table.tds-data-table--compact .tds-data-table__text-cell`
  at (0,3,0) a few lines above it, so the first Recent Transactions row keeps its
  16px top padding. The skeleton here matches what actually renders, not what that
  rule intends. Worth deciding which one is wanted before anyone "fixes" it.
- **Home 4–6 hide every `<p>` inside the Insight card** (`d3-home-refresh.css`, the
  headline-only treatment). That rule reaches the state bodies too, whose copy is
  all paragraphs, so `d3-brief-states.css` carries one rule to climb back over it.
  Anything added to that card in future needs the same care.
