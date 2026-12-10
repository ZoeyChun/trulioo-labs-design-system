# Homepage, post-MVP

**Subject:** [`demo-3/index.html`](../index.html) → `data-d3-view="home"`, Home 4
(globe) skin.
**Live:** <https://zoeychun.github.io/trulioo-labs-design-system/portal-2.0/demo-3/index.html>
**Status:** superseded in part. The *Adaptive workspace* brief picked the
direction — see [`02-adaptive-homepage-modular-cards.md`](02-adaptive-homepage-modular-cards.md).
Kept because §1 (the baseline), §2 (the gaps) and §6 (open questions) are
still the reference for what Home does today and what it doesn't answer.

---

## 1. What's on screen today

Returning user, 1440×1024, Home 4:

1. **Dark hero**, full-bleed, roughly the top 40% of the fold. Rotating dot
   globe canvas, the TruAI orb, `Welcome back, Jane.`
2. **Composer** at the centre of the globe. Placeholder rotates every 2.4s
   through nine phrases (`js/d3-home-placeholder.js`), plus the disclaimer
   line.
3. **Three briefing cards** below the fold edge (`css/briefing.css`), fixed
   slots in fixed order:
   - **Alert** — one headline + one paragraph + one "Investigate…" button that
     hands a canned prompt to TruAI.
   - **Verification Summary** — `47`, a trend tag, and three counts: Flagged
     12 / Pending Review 6 / Approved 29.
   - **Recent Transactions** — the three newest rows of
     `window.UT_TRANSACTIONS`, each row a direct link into Transactions.
4. **Left rail** — Chats, Home, KYB Verification, Transactions, Labs,
   Settings, Account.

A first-time user gets a different middle section instead: three "Try demo"
cards (`.d1-demos`). That's an onboarding surface, and it disappears forever
after the first visit.

## 2. What the baseline doesn't do

These are the gaps the options below are answering. Worth agreeing on *these*
before arguing about *those*.

| # | Gap | Evidence on screen |
|---|---|---|
| G1 | **Nothing is personal.** Every account sees the same three cards in the same order. | Fixed slots, hard-coded order in the markup. |
| G2 | **Numbers aren't doors.** "Pending Review 6" is the one thing on the page that implies work waiting for Jane, and it isn't clickable. | `.d1-brief__rows dd` is plain text. |
| G3 | **No resumption.** Nothing says what Jane left unfinished — no in-flight verification, no open thread. Chats exist, but only behind a rail icon. | Chats dock is closed by default. |
| G4 | **The composer only accepts prose.** No scope, no attachment, no command, no entity reference. | Single textarea. |
| G5 | **No account health.** You cannot tell from Home whether you're in sandbox or production, how much of the package is consumed, or whether a data source is degraded. | Absent. |
| G6 | **The hero costs a full fold, every visit, forever.** It's the right first impression and the wrong 200th. | Fixed hero height. |
| G7 | **Claims arrive without evidence.** "successes increased by 60% yesterday" — against what window, from which segment, how fresh? | One sentence, no drill-through. |
| G8 | **Single-player.** No assignment, no handoff, no sense that anyone else is in the account. | Absent. |

---

## 3. Themes and options

Each option names the trade-off. Lift is relative to this prototype, not to
production.

### Theme A — Make the briefing earn its slot (G1, G7)

> The three cards are a layout, not a point of view. Post-MVP the question is
> whether TruAI decides what Jane sees.

- **A1 · Same slots, smarter content.** Keep three fixed cards; let ranking
  choose *what goes in each*. Lowest lift, lowest risk, and keeps the page
  visually stable day to day.
  *Cost:* the shape still implies "alert + summary + recent" is always the
  right triplet.

- **A2 · Ranked stack.** Drop fixed slots. N cards ordered by urgency, each
  carrying a small "why this is here" line (*12 BC-registered entities, vs. a
  7-day average of 8*). Add a quiet-day empty state — a page that can say
  "nothing needs you today" is more trustworthy than one that always finds
  three things.
  *Cost:* layout moves between visits; needs a real ranking rule or it's
  theatre.

- **A3 · Narrative briefing.** The cards collapse into a short written
  paragraph in Jane's own vocabulary, with the numbers as inline drill-downs.
  Most "agentic", most on-brand for TruAI.
  *Cost:* prose is slow to scan, and wrong prose reads as a lie in a way a
  wrong number doesn't.

- **A4 · Narrative + evidence drawer.** A3's paragraph, but every claim opens
  the chart/rows behind it in the existing drawer. Directly answers G7.
  *Cost:* highest lift of the four; needs the drawer to accept briefing
  content, not just reports.

> **Note.** A2's "why this is here" line and A4's evidence drawer are the two
> cheapest ways to buy trust. Whichever option wins, keep one of them.

### Theme B — Resumption and the work queue (G2, G3)

- **B1 · "Pick up where you left off" strip.** A thin row directly under the
  hero: last 3 threads + any in-flight verification, with its stage. Cheapest
  real answer to G3 — `js/d3-kyb-resume.js` already tracks the state.
  *Cost:* one more horizontal band competing with the briefing.

- **B2 · Decision inbox.** Promote "Pending Review" from a number to a list.
  Items awaiting *Jane's* judgement, each with an approve/escalate action
  inline. This is the single biggest change to what the page is *for* —
  briefing → worklist.
  *Cost:* needs a real review model. Changes Home's identity; worth doing on
  purpose, not by drift.

- **B3 · Pinned entities.** Jane stars businesses she's tracking; they get a
  compact row on Home with current status and any change since last visit.
  *Cost:* only pays off for accounts with repeat subjects — may be a narrow
  segment.

- **B4 · Do nothing on Home; fix the Chats dock.** Argue resumption belongs in
  the rail, not the homepage, and make the dock open by default with better
  thread titles.
  *Cost:* leaves the homepage blind to in-flight work. Listed because it's the
  honest counter-argument to B1–B3.

### Theme C — The composer grows up (G4)

- **C1 · Scope pill.** A chip to the left of the caret — *All · KYB · KYC ·
  Transactions · this entity* — that constrains the ask. Makes the one input
  address four products without a mode switch.
  *Cost:* another control in the hero's quietest moment.

- **C2 · Commands.** `/verify`, `/report`, `/compare`, `@entity`. Power-user
  speed, and a discoverable menu of what TruAI can actually do — which the
  rotating placeholder is currently doing badly.
  *Cost:* teaches a syntax; needs a menu on `/` or it's invisible.

- **C3 · Attachment-first.** Drop a CSV of businesses, or a document, straight
  onto the composer → bulk verification. Opens batch work, which the portal
  has no entry point for today.
  *Cost:* implies a batch results surface that doesn't exist yet.

- **C4 · Suggested follow-ons.** Replace the rotating placeholder with 2–3
  static chips derived from *this account's* briefing ("Why did BC entities
  fail?"). The rotation is motion without information; chips are information
  without motion.
  *Cost:* loses the hero's ambient life — may need the globe to carry more.

> C1 and C4 are additive. C2 and C3 each imply a new surface elsewhere.

### Theme D — Account health (G5)

- **D1 · Status strip.** One quiet line in the hero: environment, package
  consumption, data-source health. Visible always, costs ~24px.
  *Cost:* puts operational noise in the most emotional part of the page.

- **D2 · Fourth briefing card, conditional.** Health appears as a card only
  when something is off (quota 80%+, source degraded, sandbox keys in use).
  Silent when healthy.
  *Cost:* "you only see it when it's broken" means nobody learns where it is.

- **D3 · Environment badge only.** Sandbox vs. production, nothing else, next
  to the account avatar. Minimal, and solves the single highest-consequence
  confusion.
  *Cost:* leaves quota and source health unaddressed.

### Theme E — Hero economics (G6)

- **E1 · Visit-count decay.** Full hero for the first N sessions, then it
  compacts to a slim band with the composer. The globe becomes a reward for
  new users and stops taxing veterans.
  *Cost:* the page a customer demos is not the page they use — awkward in
  sales.

- **E2 · Once per day.** Full hero on the first session of a day, compact
  after. Keeps the moment, kills the repetition.
  *Cost:* unpredictable for anyone who opens the portal twice before coffee.

- **E3 · Scroll-collapse.** Hero shrinks to a sticky composer bar on scroll,
  expands at the top. No state, no rules, fully reversible by the user.
  *Cost:* motion cost on every scroll; the globe canvas has to tolerate
  resize.

- **E4 · Density toggle.** An explicit user setting: *Welcome* vs. *Dashboard*.
  Honest, boring, and the only one that never surprises anyone.
  *Cost:* a setting is a decision we're handing back to the user.

### Theme F — Team (G8)

- **F1 · Assigned to me.** A filter on B2's inbox. Only meaningful if B2 wins.
- **F2 · Account activity.** "Marcus cleared 4 reviews this morning" as a
  briefing card. Cheap awareness, no new interaction model.
- **F3 · Shareable threads.** Hand a TruAI conversation to a colleague with
  its context intact. The most valuable of the three and the furthest from
  anything in the prototype today.

### Theme G — Let the globe mean something

The dot globe is decorative. Post-MVP it could carry the one piece of
information no card does: *where*.

- **G-1 · Live verification geography.** Dots brighten over countries with
  activity in the last 24h. Ambient, no reading required.
- **G-2 · Spin to the anomaly.** The globe settles on whichever region drove
  today's headline, and the alert card references it.
- **G-3 · Leave it decorative.** It's a brand moment; data-driven chrome ages
  badly and breaks on quiet days.

> `js/d3-kyb-map-search.js` already runs a real Leaflet map elsewhere in the
> flow, so "where" is not a new idea in this product — only new to Home.

---

## 4. Three coherent directions

The themes above are a menu; these are three ways to order from it. They are
not ranked.

### Direction 1 — "The briefing gets smart"
`A2 + A-evidence + C4 + D2`

Home stays a briefing. It just stops being the same briefing for everyone,
and starts showing its work. Lowest structural risk; no new surfaces needed.
**Fails if** we can't articulate a ranking rule — then it's A1 with extra
steps.

### Direction 2 — "Home becomes the worklist"
`B2 + B1 + F1 + E1 + C1`

The homepage stops being a summary and becomes the place work is claimed and
cleared. The briefing demotes to a single card at the top. Biggest change in
what Home *is*, and the one most likely to be what daily users actually want.
**Fails if** the account has no review workflow — then the inbox is empty and
Home is worse than before.

### Direction 3 — "The composer is the product"
`C1 + C2 + C3 + E3 + A3`

Everything collapses toward the input. Hero compacts on scroll, cards become a
narrative under a persistent composer, and the composer gains scope, commands,
and attachments. Most distinctly agentic; furthest from a conventional portal.
**Fails if** users don't trust prose over numbers — and the briefing is the one
place they currently get numbers.

---

## 5. Suggested first slice

If we only build one thing to test: **B1 (resumption strip) + A2's "why this
is here" line**.

Reasoning — they're the two cheapest changes that alter what Jane *does* on
the page rather than how it looks, they're compatible with all three
directions above, and they'd tell us which direction has legs: if people click
resumption, Direction 2 is right; if they click the evidence line, Direction 1
is.

## 6. Open questions

1. **Who is Home for?** The daily operator, or the executive checking in
   weekly? Direction 2 and Direction 1 answer differently, and we've never
   written the answer down.
2. **Is there a review queue in the real product?** B2 and F1 are vapour
   without it.
3. **Does the first-run demo surface (`.d1-demos`) come back?** Right now it's
   a one-shot. A "demo mode" that stays reachable may matter more for sales
   than anything in §3.
4. **Does Home survive the workspace idea?** `kyb-workspace/` argues the
   portal could be TruAI-plus-canvas with no rail. If that wins, this whole
   document is moot — worth resolving before building.
5. **How stale can the briefing be?** Every option in Theme A implies a
   freshness guarantee we haven't discussed.
