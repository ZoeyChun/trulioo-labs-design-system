# Demo 3 — Home card interactions

Three ways to **add, remove, move and resize** the briefing cards, on one copy
of the homepage, switchable so the same cards can be tried each way.

Sibling of [`../card-states/`](../card-states/): that lab is the cards'
**states**, this one is their **interactions**.

| | |
|--|--|
| Open | `card-interactions.html` (no sign-in) |
| Local | `http://127.0.0.1:8765/portal-2.0/demo-3/card-interactions.html` |
| Live | `zoeychun.github.io/trulioo-labs-design-system/portal-2.0/demo-3/card-interactions.html` |
| Page | `../card-interactions.html` — a fork of `index.html` at the demo-3 root, so every relative path works unchanged |
| Owned CSS | `card-interactions/css/card-interactions.css` |
| Owned JS | `card-interactions/js/card-interactions.js` |
| Shared | `demo-3/css/` and `demo-3/js/`, exactly as `index.html` uses them |
| Research | Figma `Portal-2.0-Design---2026` → `2806:123544` (Customization/Widget Flows), nine competitor flows |
| Prior art | [`../explorations/02-adaptive-homepage-modular-cards.md`](../explorations/02-adaptive-homepage-modular-cards.md) |

## The three options

Switch with the strip across the top of the window. All three act on the same
eight cards and share one picker and one undo.

| | Entry | Add | Remove | Move | Resize | Commit |
|---|---|---|---|---|---|---|
| **C · Inline** | none — nothing changes mode | Dashed `+` tile **in the grid**; click it and that position is where the card lands | `⋯` → Remove | `⋯` → Move left / Move right | `⋯` → Small / Medium / Large, ticked | Live, with Undo |
| **A · Drawer** | `Customize home` — a secondary button under the row, right-aligned | Click a row under its verb | `−` on the row | **Drag the row** (↑ / ↓ on a focused row) | Three bars in the row, widest filled | Cancel / Save, grid reflows live behind |
| **B · Edit mode** | `Customize` button under the row flips the mode | `Add card` appears beside `Done` once you are in → **group list, then a preview-and-arrows carousel** through that group, with size chosen as part of adding | `−` badge on the card | Drag the card, or ← / → on a focused card | S / M / L pill on the card, and the arrows in the add modal | Live, with Undo — `Customize` becomes `Done` in place |

## Two ways to add

- **B's `Add card` belongs to the mode.** At rest the row holds one button, so
  there is one thing to find; everything you can change — the `−` badges, the
  size steppers, `Add card` — appears together once you are in, and leaves
  together on `Done`. The dashed tile is C's alone, where it earns its keep:
  there the tile's position in the grid *is* the insert point, which a button
  at the end of the row cannot express.
- **C uses a two-pane picker** — the catalogue grouped by verb on the left, a
  live preview of the selected card on the right. Size is not asked about; the
  card arrives at small and is resized afterwards.
- **A adds from the drawer's own list** — the cards you have not taken sit
  under their verb below the ones you have, and clicking one adds it. The
  drawer is already the catalogue, so opening a dialog on top of it would ask
  you to choose from a list in front of a list.
- **B has its own modal**, modelled on Steep's *New widget* but with a step in
  front of it: a searchable list of the three groups, then a live preview with a
  chevron either side and dots for where you are in that group. **The arrows
  step through the group's cards**; size is a segmented control under the
  preview, beside the card's name. Steep opens straight onto the carousel, which
  works for seven widgets and stops working at thirty — the group list keeps the
  carousel short enough to be worth stepping through. Searching matches card
  names and lists the hits under their group, so a card you can name is two
  clicks away rather than a step-through.

  **A group row says what the group is for, not what is in it** — a line of
  copy and a count, not the card names. Listing the names turned three rows
  into an index of every card in the lab, and left the carousel behind each
  group with nothing to tell you. The three rows then share out the body
  between them instead of stacking at the top of a fixed 400px box, which was
  leaving the bottom third of the dialog empty; focus opens on the panel
  rather than the search field, so the first thing you see is the choice and
  not a lit-up empty input.

  The preview is a real card at its real size inside a strip standing for a
  whole row, then scaled down to fit the dialog. Laying it out at dialog width
  instead would squeeze the card's contents, and a Small card would read as
  cramped rather than small. The stage is a fixed box and the card is centred
  in it on both axes, so stepping through a group moves nothing but the card —
  measured at 33 / 67 / 100% of the stage for Small / Medium / Large.

  Both steps share one 400px body, matching the Inline picker's, so the dialog
  never resizes under the pointer, and both use the design system's own dialog
  chrome — title left, dismiss right, actions in a footer — rather than the
  Cancel / title / Add bar the modal carried before, which read as a different
  product.

## Three ways to pick a size

Deliberately different, so there is something to choose between:

- **C — named rows in the card's own `⋯` menu**, with a tick on the current one.
  Costs no chrome on the card at all, which is the premise of the no-mode
  option, but you cannot see a card's size without opening its menu.
- **A — three bars in the drawer row**, the current one filled. A picture of
  the width reads faster down a list than the words, and the one list now owns
  visibility, order *and* size.
- **B — a segmented Small / Medium / Large under the preview in the add
  modal**, plus an S / M / L pill in the card's
  corner for changing it later. The only option that asks about size while you
  are adding, and the only one where a card says what size it is without being
  asked — at the cost of chrome on every card while the mode is on.

**What a size means.** Three sizes, after Apple's widgets — and, as on Apple,
**a size is a shape rather than a width**, with the largest the one that also
changes height.

| | Columns of 24 | Height | Per row |
|---|---|---|---|
| **Small** | 8 — a third | hugs content, one unit minimum | three |
| **Medium** | 16 — two thirds | hugs content, one unit minimum | one, with a small beside it |
| **Large** | 24 — the full row | hugs content | one |

They tile exactly: three smalls, a medium beside a small, or one large. Small
is the default, so the untouched page is three smalls — today's row.

Two consequences, both deliberate:

- **Size sets the width and a floor on the height, not the height itself.**
  Every card is at least one unit tall, so a card left alone in its row cannot
  quietly shrink to its content and read as smaller than the size it is set to.
  Above that floor it hugs what it has to show.
- **A Large card earns its height by showing more**, the way Apple's widgets do.
  Rows marked `data-ci-more` stay out of the way until a card is Large: Recent
  Transactions goes from three rows to six and grows to about 440px; the summary
  gains three more figures and reaches about 400. A card with nothing extra to
  show — Spike alert is one sentence — simply stays at the floor rather than
  stranding a long run of empty space under itself.

## What each option borrows, and from whom

- **C** — QuickBooks' dashed tile sitting inside the grid as a real card. §7.1
  of the exploration doc picked this as the entry point because it is visible
  and costs nothing on the cards themselves.
- **A** — Base44's single list owning **both visibility and order**, so you drag
  a row instead of a card; grouped by the three verbs as QuickBooks groups its
  panel; Cancel / Save because §7.3 picked the panel-with-save model. A card
  that is on your home is drawn as a solid bordered row with a grip and its own
  size control; one that is not is a flat line of text with a `+`. Base44 and
  Xero both say "added" with a tick in an otherwise identical row, which reads
  as a filter checklist rather than as the home you are assembling.
- **B** — Whop's badge-swap (a glyph in the card's own corner, no layout shift),
  Shopify's dashed drop target, Whop and Xero's `Done`-only mode, and **a
  three-way size control in place of Shopify's corner resize handles**. Named sizes mean the
  grid can never end up with a hole, which is §7.2's whole objection to free
  resize; Xero's hover "Make larger" pill is the nearest competitor, though it
  steps relatively rather than naming the size.
**Undo is in every option**, because not one of the nine competitor flows has
it. Whop, Aboard and Shopify all delete on a single click with no confirm and no
way back; Base44 escapes only by accident of using checkboxes.

That includes **inside B's edit mode**, which is why the mode needs no Cancel:
the snackbar is the way back from a removal, and a draft would have been a
second one. B's entry becomes `Done` in place rather than growing a Cancel /
Save pair beside it, so the mode is entered and left from the same spot. Whop
and Xero both end their edit mode this way.

## What is deliberately not here

- **Free resize by dragging a card edge** (Shopify, Whop). §7.2 rejects it and
  Xero's stepped pill gets the same result without the cost.
- **A chart builder** (Twenty spends ten screens on one). §7.2: our cards are
  prebuilt — "a catalogue, not a query builder".
- **Last-updated stamps**, which §6.2 makes mandatory on every card. The three
  cards that ship today do not have them, and adding them to new cards only
  would make the new ones look foreign. That belongs with the card-anatomy work,
  not here.
- **Persistence.** Everything resets on reload. §6.5 wants layout stored per
  user account, not per browser; faking it in `localStorage` would model the
  wrong thing.
- **Rows below the fold, pinning, the full 27-card catalogue.**

## The card set

Eight cards across all three verbs. The three that ship today, plus five — four
of which already have styled mockups in the exploration HTML, so no card body
was invented twice.

| Card | Body | Verb | Source |
|---|---|---|---|
| Spike alert | narrative | View | On the homepage today |
| Verification summary | stat | View | On the homepage today |
| Recent transactions | list | View | On the homepage today |
| Still running | list | Follow up | Mockup in the 02 HTML |
| Since your last visit | digest | Follow up | Mockup in the 02 HTML |
| Offboarding checklist | list + pips | Follow up | Mockup in the 02 HTML |
| Spend & consumption | meter | View | Mockup in the 02 HTML |
| Start a verification | list | Run | New — gives Run a member |

## How it is built

- Cards render from an array; every body is a `<template>` at the foot of
  `card-interactions.html`, as `card-states/` does.
- **No option restyles `.d1-brief__card`.** Every control is chrome added around
  the card, so a card looks identical whichever option put it there, and
  identical to the same card on `index.html`. The look-and-feel is locked (§1).
- **No card carries a width.** Every card asks for the same share of the row, so
  a row of three is 8 + 8 + 8 of the 24-column grid from §6.1, a row of two is
  12 + 12, and a lone card takes all 24. Cards fill rows of three and the last
  row divides whatever is left, so every full row is the same width as every
  other full row — spreading four cards as 2 + 2 instead would put two 541px
  cards above three 355px ones, balanced within a row but not across the page.
- **Every row lands on exactly 24** and sits flush to both edges of the grid's
  content box at any card count.
- **The add tile is placed after the cards, never among them.** It is an
  affordance, not a card: counting it in the balance turned the homepage's row
  of three into two rows of two. It joins the last row when there is room and
  takes a full-width row of its own when there is not.
- **Every card carries a size**, defaulting to medium, and the row packs by
  those sizes then hands any spare columns back in proportion so it still fills.
  All-medium is the common case and tiles exactly: 8 + 8 + 8.
- **The collapse is measured on the grid, not the window.** A `ResizeObserver`
  publishes `data-ci-width` (wide / mid / narrow) and the CSS keys off that. A
  viewport media query gets it wrong the moment option A's drawer takes 360px
  off the portal: the window is still 1280 but the cards have 810 to share.
- The homepage's own row is `1.44fr 1fr 1fr` — a wider insight card. Equal
  thirds is a deliberate departure: it is what keeps the row balanced at every
  count without a hard-coded width anywhere. §6.1 already flags the grid
  question for a ruling.
- A card that has just been added passes through `loading` → `ready` using
  `css/d3-brief-states.css`, so adding reads as fetching rather than appearing.
- Every drag has a keyboard path: ← / → move a focused card in option B,
  Delete removes it; ↑ / ↓ move a focused row in the drawer. That follows the
  repo's one existing pointer-drag precedent, the split-pane divider in
  `transactions/document-verification/`, which carries arrow keys on the same
  handle. The drawer's keyboard move deliberately does *not* raise the Undo
  snackbar the grid's does — the drawer already has Cancel.

## Six things worth knowing before extending this

1. **The brief lives in a zero-height container inside a viewport-locked
   shell.** `.d1-main`, `.d1-slot` and `.d1-home` are all `height: 100%` with
   `padding: … !important` already set, and `.d1-work` / `.d1-chat` measure 0px —
   the row simply spills past the fold. Padding, margins and spacer elements all
   fail to buy clearance under a bottom-docked bar. The lab chrome is therefore
   a **strip across the top of the window**, with the portal sized to
   `calc(100vh - 52px)` below it, so nothing the lab adds can sit on the hero,
   a card or the composer.
2. **Two design-system bugs sit in `action-list-item.css`.** Its base rule
   `button.tds-action-list-item` scores (0,1,1) and outranks every modifier at
   (0,1,0) — so on a `<button>`, which is what an action list item nearly always
   is, neither `--selected` (background) nor `--sm` (font size) has any effect.
   This page works around both; the component is where it should be fixed.
3. **Never put a lab attribute on `<body>` that an element also uses as a
   hook.** `data-ci-option` on the body made `closest("[data-ci-option]")` match
   on every click in the page and swallowed the whole delegated handler;
   `data-ci-drawer` on the body made `querySelector` return the body instead of
   the drawer. The body flags are `data-ci-mode` and `data-ci-drawer-open` for
   exactly that reason.
4. **`d3-home-4.css` re-sets the stage's padding and the grid's top margin**
   with an `html[data-d3-home-layout="4"]` prefix and `!important`, so any
   override needs that prefix too — and enough specificity to beat it, since
   `!important` ties are settled on specificity. The Customize row's rule is
   the worked example.
5. **`d3-home-refresh.js` and `d3-home-recent.js` rewrite the cards at runtime**
   on `index.html` — the headline, the positive trend, the transaction rows.
   Those edits are baked into the templates here instead, so what renders does
   not depend on script order.
6. **A class-level `display` outranks the `hidden` attribute.** Every element
   this lab shows has to switch itself back off with `[hidden] { display: none }`.

Two pre-existing bugs recorded in [`../card-states/README.md`](../card-states/README.md)
still apply: briefing.css's flush first transaction row never takes effect, and
`d3-home-refresh.css` hides every `<p>` inside the alert card on layouts 4–6.

## Open question — does a card always have enough to say at Large?

The cards that carry a list use Large well — Recent Transactions simply shows
six rows instead of three. The ones that do not are thinner: Spike alert is a
single sentence and Spend & consumption is one meter, so at Large they are
merely wide, with nothing more to say.

Apple's answer is that a widget declares which sizes it supports, and the
largest is offered only where there is something to put in it. Worth deciding
whether every card here should offer all three sizes, or whether the catalogue
should say which sizes each card is good at.
