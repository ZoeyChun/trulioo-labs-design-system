# Adaptive workspace · 1 — Customizable homepage with modular cards

**Programme goal.** *Create a workspace that adapts to how each user works and
supports transaction review, follow-up work, and self-service.*

**This file covers item 1 of 3.** Items 2 (adjustable transaction views) and 3
(named chat sessions) are referenced only where they share a mechanism.

**Status:** three directions on the table. Nothing picked.

---

## 1. Locked and free

| | |
|---|---|
| **Locked — the hero** | The dark band, the dot globe, the orb, `Welcome back, {name}.`, the composer and its disclaimer. Untouched by anything here. |
| **Locked — the look-and-feel** | Card chrome (`--radius-2xl`, `--surface-neutral-01`, 1px inset border, 24px padding), the type ramp, the token palette, the alert card's `--surface-selected` treatment, the rail, the chat dock, the drawer. A new card must be indistinguishable in *style* from the three that exist. |
| **Free — the grid** | Column count, row compositions, how many rows, and what occupies them. |

**The default is the proof.** A user who skips onboarding gets today's homepage
content — spike alert, verification summary, recent transactions — at today's
proportions. Customization is what happens *after* someone asks for it.

---

## 2. What the platform does

> *"There's no making decisions at this point. The platform is mostly for
> running and viewing/following up."*

The code agrees. Across the portal the action verbs are **Continue**, **Copy
Transaction ID**, **Download Transaction**, and resume-an-incomplete-run
(`js/d3-kyb-resume.js`). There is no approve, reject or escalate anywhere in
it. So there is no decision queue on this homepage, and no card that asks a
user to rule on anything.

### The three verbs

Everything on this homepage is one of:

| Verb | Means | Already in the portal |
|---|---|---|
| **Run** | Start a verification, or resume one you didn't finish. | The composer; `d3-kyb-resume.js` (`d3-kyb-incomplete`) |
| **View** | Open a result, a report, a figure, an export. | Transactions, the report drawer, Download Transaction |
| **Follow up** | Come back to something in flight, late, or worth a second look. | `d3-kyb-pending.js` — Brightwater's 24-hour case and its "ready" notification |

These three verbs organise the catalogue in §6.3. They come from what the
product does rather than from what the personas want, which is why they're a
safer skeleton than grouping by topic.

### What this means for manual reviewers

Manual reviewers do review work — but if the platform can't take their
decision, the decision happens in *their* system, not ours. Their homepage is
therefore about **throughput**, not judgement: what did I run, what's still
running, what came back.

That's coherent, buildable today, and it needs fewer cards than a decision
queue would have.

---

## 3. The personas

From *Personas Analysis*. Developers and integration engineers are **out of
scope per the brief**. Each persona is referred to by its full name throughout
this document.

### Manual reviewers

Front-line risk operators and contracted/offshore review teams — L1 teams in
Vietnam, contracted teams for PayPal and Airbnb. **In daily, long sessions.**

> *"They rely on fast, single-screen profile views."*

**From Home:** throughput — what I ran, what's still running, what came back.

**Constraint that shapes the mechanism:** high-security environments. Personal
phones locked in boxes, no 2FA app, paper MFA codes printed daily. Locked-down
and plausibly **shared** machines — which is why layout and in-flight work must
persist per user account rather than per browser (§6.5). That's a correctness
requirement, not a nicety.

### Compliance officers

Compliance leads, risk officers and legal auditors. **In sporadically**, to
verify regulatory adherence, test retention-policy rules (3-day and 90-day data
purges), review field-level match logic, and monitor user access history.

**From Home:** what changed since last time. Retention and purge status, audit
trails, exports.

### Business stakeholders

Product managers, business analysts, operations managers and compliance leaders
— none of whom touch API code. **In periodically.** Evaluating product
capability, exploring country coverage and required input fields in Data Source
Guides, testing match rules with test entities.

**From Home:** self-service analytics — spend, pass rates, latency — *to avoid
relying on manual exports*. Country coverage.

### User administrators

Corporate IT, security administrators and HR leads. **In as needed.** Managing
employee accounts, setting role permissions, configuring SSO, executing
offboarding checklists.

**From Home:** account lifecycle, and visibility of who has access to what.

---

## 4. The errand-driven majority

> *API-first enterprise clients are **~98% of total volume**. Their teams
> "rarely log into the portal post-onboarding except for password resets,
> transaction searches, audit reviews, or downloading PDF reports."*
> Portal-only manual-review clients are **~2%**.

By volume the portal's visitor is **infrequent and errand-driven** — they came
for one specific thing. Two consequences that survive into every direction
below:

- **"What changed since you were last here" beats "what is true now."**
- **The errand needs a path.** Transaction search, audit review and PDF
  download are three of the four named reasons anyone logs in.

> Stated fairly: volume is not time-in-product. Manual reviewers are 2% of
> volume but probably most of the *hours* spent in the portal. Both deserve a
> layout — which is the argument for personas rather than one tuned default.

---

## 5. The onboarding form

Three questions, asked **once** at first sign-in. Skippable, re-runnable later
from Settings, and never asked again.

**Q1 — What brings you to the portal most often?** *(required)*

| Answer | Starting layout |
|---|---|
| Running verifications and following up on results | **Manual reviewers** |
| Checking we're meeting compliance and retention policy | **Compliance officers** |
| Understanding performance, spend and coverage | **Business stakeholders** |
| Managing who has access | **User administrators** |

**Q2 — How often will you be here?**

| Answer | Effect |
|---|---|
| Most days | Run and follow-up first; live figures |
| A few times a month | Mixed |
| Only when I need something specific | **"Since your last visit" takes slot 1**, search promoted |

Q2 cuts across persona and is what serves the errand-driven majority from §4 —
a sporadic manual reviewer and a daily one want different first slots.

**Q3 — What do you need to walk away with?** *(multi-select)*

- Results I can act on elsewhere → follow-up cards
- A report or export for someone else → export and audit-trail cards
- An answer about coverage or capability → Data Source Guide, test entities
- Confidence that nothing's broken → summary and health cards

### Skip

Skip renders **today's homepage content, unchanged**. It is the generic
default — no admin configuration, no org template. It happens to be the
**business stakeholders** layout, which is a fact worth knowing rather than a
coincidence to hide.

---

## 6. Common baseline

Shared by all three directions.

### 6.1 The grid: 24 columns

The grid is free to change, but it has one hard requirement: **it must be able
to express today's row**, or the default stops being today's page.

Today's row is bespoke — `1.44fr 1fr 1fr` at `min(1214px, 100% − 64px)` with a
16px gap, giving roughly **495 / 344 / 344**. A 12-column grid cannot produce
it: 344px falls between span-3 (292px) and span-4 (394px).

**24 columns can.** At 1214px with 16px gutters a column is 35.25px, and:

| Composition | Widths | What it is |
|---|---|---|
| **10 + 7 + 7** | 496 / 343 / 343 | **Today's row** |
| 8 + 8 + 8 | 394 each | Thirds |
| 12 + 12 | 599 each | Halves |
| 6 + 6 + 6 + 6 | 291.5 each | Quarters |
| 16 + 8 | 804 / 394 | Two-thirds + third |
| 24 | 1214 | Full width |

> **Flag for a ruling.** 10/7/7 lands within ~2px of today's bespoke values
> (496.5 vs 494.8, 342.75 vs 343.6). Visually identical, but not byte-identical.
> If the default must be *exactly* `1.44fr 1fr 1fr`, keep that one row
> hard-coded and use 24 columns only for everything else — it costs one special
> case.

**Alternative, if 24 columns reads as over-engineered:** skip columns entirely
and offer a short list of **named row templates** (today's, thirds, halves,
quarters). Less expressive, nothing to learn, and the default is exact by
construction.

**Responsive:** inherited from `briefing.css`. No new breakpoints.

### 6.2 Card anatomy

Unchanged in style from the three cards that exist — written down so new ones
match rather than drift.

```
┌──────────────────────────────────────┐
│  ◇ LABEL              Updated 09:14  │   header: label + last updated
│                                      │
│  ‹ body ›                            │   body: one of six types
│                                      │
│  ▸ one action                        │   footer: run · view · follow up
└──────────────────────────────────────┘
```

**Last updated is mandatory on every card.** Direction C needs it most: a slot
that reorders itself has to say when it last reconsidered.

**Body types:**

| Type | Shape | Status |
|---|---|---|
| `narrative` | 1–2 sentences + inline drill-downs | Exists — spike alert |
| `stat` | Big number, trend tag, ≤3 sub-counts | Exists — verification summary |
| `list` | Entity + status + time rows, each a link | Exists — recent transactions |
| `meter` | Progress + threshold + headroom | New |
| `chart` | One series, no axis chrome below half-width | New |
| `digest` | Dated delta list — what moved since you left | New |

There is deliberately no type with inline decision controls — see §2.

**States:** `loading · ready · empty · stale · error · needs-setup`. The empty
state carries the most weight — a follow-up card with nothing in it should say
*"Nothing waiting on you"* with confidence, not render an empty table.

### 6.3 The catalogue

Twenty-seven cards, organised by the three verbs. **Bold = exists today.**

#### Follow up

| Card | Body | For | Backing |
|---|---|---|---|
| Since your last visit | `digest` | Compliance officers · all | §4 — the errand-driven visitor |
| Still running | `list` | Manual reviewers · Compliance officers | `d3-kyb-pending.js` — Brightwater's 24h case |
| Came back while you were away | `list` | Manual reviewers | The pending "ready" notification |
| Pick up where you left off | `list` | Manual reviewers | `d3-kyb-resume.js` (`d3-kyb-incomplete`) |
| Worth a second look | `list` | Manual reviewers | 3 `Not Verified`, 2 `High Risk`, 3 `Medium Risk` |
| Open sessions | `list` | all | **Item 3** — named chats land here |

#### Run

| Card | Body | For | Backing |
|---|---|---|---|
| Start a verification | `list` | Manual reviewers | Recent subjects + the composer |
| Run from a saved view | `list` | all | **Item 2** |
| Test entities | `list` | Business stakeholders | *"testing match rules using test entities"* |

#### View — results

| Card | Body | For | Backing |
|---|---|---|---|
| **Spike alert** | **`narrative`** | Business stakeholders | `.d1-brief__card--alert` |
| **Verification summary** | **`stat`** | Business stakeholders | 47 / 12 / 6 / 29 |
| **Recent transactions** | **`list`** | all | Newest 3 of `UT_TRANSACTIONS` |
| Reports you opened recently | `list` | Compliance officers · Business stakeholders | The report drawer |
| Exports & downloads | `list` | Compliance officers | Download Transaction |

#### View — analytics and self-service

| Card | Body | For | Backing |
|---|---|---|---|
| Pass rate trend | `chart` | Business stakeholders | Named explicitly in research |
| Spend & consumption | `meter` | Business stakeholders | Named explicitly in research |
| Latency | `chart` | Business stakeholders | Named explicitly in research |
| By country | `chart` | Business stakeholders | 12 countries; US 4, UK 2 |
| By product | `stat` | Business stakeholders | Essentials 6 · Insights 5 · Complete 5 |
| Country coverage | `list` | Business stakeholders | Data Source Guides |

#### Compliance and administration

| Card | Body | For | Backing |
|---|---|---|---|
| Retention & purge status | `meter` | Compliance officers | 3-day / 90-day purge verification |
| Audit trail | `list` | Compliance officers | Research |
| Access & permission changes | `list` | Compliance officers · User administrators | User access history |
| Pending access requests | `list` | User administrators | New |
| Offboarding checklist | `list` | User administrators | Research |
| Users & roles | `stat` | User administrators | `organization-admin/` |
| Authentication health | `stat` | User administrators | SSO + the paper-MFA problem in §3 |

### 6.5 Ownership and persistence

Two settled facts that the catalogue depends on:

**A verification is owned by the user account that started it.** So "my" is a
real scope on this page rather than a figure of speech, and three cards are
unambiguous: **Pick up where you left off** shows your unfinished runs, not a
colleague's; **Came back while you were away** means away from *your* session;
**Still running** means the runs you started.

**Layout is stored per user account, not per browser.** Shared workstations are
a documented reality for manual reviewers (§3), so a layout that lived in the
browser would hand one reviewer's workspace to the next shift.

> The same applies to in-flight work, which today lives in `sessionStorage`.
> See [`02a-open-questions.md`](02a-open-questions.md).

### 6.4 Starting layouts

What the form produces. All on today's composition — `10 + 7 + 7`.

| Persona | Wide (10) | 7 | 7 |
|---|---|---|---|
| **Manual reviewers** | Still running | Pick up where you left off | Came back while you were away |
| **Compliance officers** | Since your last visit | Retention & purge | Audit trail |
| **Business stakeholders** *(= default)* | Spike alert | Verification summary | Recent transactions |
| **User administrators** | Offboarding checklist | Pending access requests | Users & roles |
| *Q2 = sporadic* | Since your last visit | *persona slot 1* | *persona slot 2* |

---

## 7. Prior art — nine customization flows

Source: **Customization/Widget Flows** in `Portal-2.0-Design---2026`
(`2806:123544`) — nine products, sixty-five screens, captured via Mobbin.

| Product | Flow | Steps |
|---|---|---|
| Xero | Editing widgets | 7 |
| Twenty | Adding a widget (chart) | 10 |
| Steep | Adding a widget | 7 |
| Revolut Business | Adding a widget | 6 |
| Base44 | Customizing a dashboard | 4 |
| Whop | Editing widgets | 9 |
| Shopify | Customizing analytics view | 10 |
| QuickBooks | Adding widgets | 6 |
| Aboard | Adding a widget | 6 |

### 7.0 Read these with one caveat

**Eight of the nine are products where the dashboard *is* the product.** Xero,
Shopify, QuickBooks, Base44 and Twenty all exist to show you numbers you
arranged. Our homepage is a *briefing* in front of a verification tool — the
anti-goal in §1 is precisely that it must not become a dashboard builder.

So these are a source of *mechanics*, not of *ambition*. Copy the interactions;
don't inherit the premise that more widgets is better.

---

### 7.1 Five patterns worth taking

#### 1. The empty slot is the entry point — QuickBooks

QuickBooks puts a **dashed tile with a `+` inline in the grid**, sitting in
sequence with the real cards. No hover chrome on existing cards, no edit mode
to enter, no toolbar. The affordance is a card-shaped hole where a card could
go.

> **This resolves the affordance problem in §1.** We were choosing between
> Settings-only (invisible) and hover-reveal `⋯` (touches the look-and-feel).
> An empty slot is a third option: visible, discoverable, and it adds nothing
> to the cards themselves. It costs one slot of space and no existing pixels.

#### 2. Two-pane picker: list left, live preview right — Aboard, Steep

Aboard's modal is titled with a question — *"Which widget would you like to
add?"* — with a scrollable icon list on the left and, on the right, the
selected widget **rendered live** with a one-line description and its **size
variants in a carousel**. You pick the size by looking at it.

Steep does the same in a single column: a large live preview on top, the
configuration beneath it.

> **This answers a problem §6.1 creates.** A card that renders in both a span-10
> and a span-7 slot ships two compositions. Asking someone to choose "wide or
> standard" in the abstract is a worse question than showing them both.

#### 3. Group the catalogue — QuickBooks

QuickBooks's panel is *"Select widgets for your dashboard"*, grouped into
sections (an overview group, Smart suggestions, then *All insights* — Sales,
Accounts payable, Accounts receivable, Bank accounts, Cash flow, Expenses,
Profit & loss…). Base44 and Xero use flat lists, which is fine at five items
and would not be at twenty-seven.

> **Our groups already exist:** the three verbs from §2. Follow up · Run ·
> View. The picker should use them as its section headings.

#### 4. Suggestions that explain themselves — QuickBooks

A **Smart suggestions** block sits in the grid with a link reading **"Why am I
seeing these suggestions?"**. Opening a suggestion gives a modal with a
thumbnail of the real widget, its name, a plain-language description — *"See
how much you're owed from unpaid invoices based on how old they are"* — and two
buttons: **Dismiss** and **Add to dashboard**.

> **This is the propose-don't-act model, shipped.** Direction C's urgency
> model and any behavioural adaptation should follow it exactly: a suggestion
> is a card-shaped offer with a reason attached and a per-item dismiss — never
> a silent rearrangement.

#### 5. Preview before commit — Steep, Revolut, Aboard, Twenty

Every one of these renders the widget with plausible data *before* it's added.
Revolut shows a preview card with a **Customise** affordance beside it. Twenty
updates its preview live as you change the chart's configuration — bar to
donut — in a persistent side panel.

> Our catalogue has twenty-seven entries whose names (*"Worth a second look"*,
> *"Since your last visit"*) don't fully convey what they are. A preview is the
> difference between a list of labels and a list of cards.

---

### 7.2 Two patterns to leave alone

#### Free drag-and-resize — Shopify, Whop

Both let you drag cards to arbitrary positions with placeholder drop targets,
and Shopify adds corner resize handles. It's the most expressive model on
display and the most expensive: a grid that permits holes, a responsive story
for every arrangement, and a lot of state.

> This is `GR3` from the earlier grid options, and the argument against it
> hasn't changed. Direction B's ordered auto-flow gets most of the value for a
> fraction of the cost.

#### Chart builders — Twenty, Shopify

Twenty spends ten screens letting a user author a chart from scratch: source,
grouping, chart type, colours. Shopify opens a metric search field and builds a
view from it.

> **Not our model.** Our cards are *prebuilt*, each tied to a named persona
> need and a real data source. We are offering a catalogue, not a query
> builder. The moment a user configures what a card *measures*, every card
> needs an empty state, an error state and a validation story.

---

### 7.3 Commit models

| Model | Who | Trade-off |
|---|---|---|
| **Live apply, no save** | Base44 | Fewest steps; nothing to undo and no preview of the whole before you commit |
| **Modal with Save** | Xero, Steep | Clear transaction; a modal hides the page you're editing |
| **Panel with Cancel / Save** | QuickBooks | Panel leaves the grid visible while you work — best of the three |
| **Immediate add** | Aboard, Revolut | Right for *adding* one thing; wrong for bulk show/hide |

> **Recommendation: a side panel with the grid still visible, Cancel and Save.**
> It's QuickBooks's model and it suits ours — the whole point of §1 is that the
> page stays recognisable, which a full-screen modal defeats.

---

### 7.4 What this changes here

Concrete edits this study argues for, rather than a mood board:

| Finding | Change |
|---|---|
| Empty slot as entry point | A third affordance option in §1 — visible, and it touches no existing pixels |
| Two-pane picker with live preview | How the swap in §8 and the library in Direction B should be built |
| Grouped catalogue | The picker's sections are the three verbs from §2 |
| Suggestions carry a reason + dismiss | The required shape for Direction C's urgency model |
| Preview before commit | Add to the prototype in §9 — a catalogue of labels tests badly |
| Side panel, not modal | Keeps the page visible, which §1 requires |
| "Last updated 16 minutes ago" on QuickBooks cards | Independent confirmation of §6.2's freshness stamp |

---

## 8. Three directions

Same baseline, three answers to *what customization actually is*.

### A · Fixed Three

**One row, forever. Customization means choosing what's in it** — and, now that
the grid is free, choosing the row's composition.

The form picks the cards. Settings → Home layout swaps one. Nothing is ever
added; the page cannot grow.

- **The idea:** constraint as the feature. Home can never decay into a
  dashboard, and every user's Home is the same *height*, which keeps demos,
  screenshots and support honest.
- **Good:** smallest change that satisfies the brief. Ships first. Because
  there are no decisions to make (§2), three cards may genuinely be enough for
  manual reviewers.
- **Bad:** compliance officers and business stakeholders both have more than
  three cards they'd plausibly want. One row is a hard ceiling on "adapts to
  how each user works."
- **Test it answers:** is three enough, and what do people swap *to*?

### B · Below the Fold — *recommended*

**Row one is the persona's three cards at today's composition. Everything else
lives beneath it**, in rows of any composition the user builds.

The hero and row one are identical for everyone. Scroll past them and you find
whatever that user added. "Add card" appears only at the end of the grid,
inside an edit mode entered from Settings.

- **The idea:** the unchanged page is the *cover*; personalization is what's
  underneath. First impression never varies across users or demos — what sales
  shows is what everyone has. Depth is opt-in and literally below the fold.
- **Good:** room for compliance officers and business stakeholders without
  touching the hero. The flexible grid pays off here and nowhere else.
  Strongest platform for items 2 and 3 — saved views and named sessions both
  arrive as rows.
- **Bad:** largest surface — edit mode, card library, persistence, row
  composition. A Home with six rows is a dashboard wearing a briefing's
  clothes; we'd need a cap.
- **Test it answers:** do people go below the fold at all, and how many rows is
  too many?

### C · Standing Orders

**The slots stay. What fills them changes by situation.** You customize the
*rules*, not the layout. Any slot can be **pinned** to hold one card
permanently.

Because there are no decisions (§2), urgency is not a judgement call. It's
three observable states the portal already tracks — **this came back**, **this
is still running**, **you never finished this**.

- **The idea:** standing orders rather than furniture arrangement. *"Always
  show me what's still running. Fill the rest with whatever matters today."*
  The only direction where a sporadic user's Home is right without them
  configuring anything — which, per §4, is most of them.
- **Good:** serves the errand-driven majority without asking them to work for
  it. Pinning is one teachable concept. No edit mode, no library, no drag.
- **Bad:** a page that differs between visits is a page you can't learn. Demos
  become non-deterministic. Pinning needs hover chrome on the card — the one
  place any direction touches the look-and-feel.
- **Test it answers:** will people accept a homepage that changes on its own,
  if they can pin what matters?

### Comparison

| | A · Fixed Three | B · Below the Fold | C · Standing Orders |
|---|---|---|---|
| Hero untouched | ✓ | ✓ | ✓ |
| Look-and-feel untouched | ✓ | ✓ | pin needs hover chrome |
| Skip = today's page | ✓ | ✓ | ✓ |
| Uses the flexible grid | a little | **fully** | a little |
| Serves manual reviewers | ✓ | ✓ | ✓ |
| Serves compliance officers / business stakeholders | ✗ | ✓ | partly |
| Serves the errand-driven majority | ✗ | partly | ✓ |
| Page is learnable | ✓ best | ✓ | ✗ |
| Concept | swap | compose | rules |
| Platform for items 2 & 3 | weak | **strong** | medium |
| Principal risk | too small | scope creep | unpredictability |

**B and C compose.** Row one on standing orders, rows beneath under manual
control — the system owns the fold, the user owns the depth. Largest of the
four possibilities, and arguably the most complete answer to the brief.

---

## 9. First prototype

One lab page, `home-7/`. All three directions share §6, so this build is the
same whichever one we pick — it's what has to exist before A, B or C can be
told apart.

### 9.1 What you'd see

```
┌────────────────────────────────────────────────────────────┐
│                                                            │
│   ████  hero — dark band, globe, composer    UNCHANGED     │
│                                                            │
├────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐  ┌───────────┐  ┌───────────┐        │
│  │                  │  │           │  │           │        │
│  │   span 10        │  │  span 7   │  │  span 7   │        │
│  │                  │  │           │  │           │        │
│  └──────────────────┘  └───────────┘  └───────────┘        │
│                                   Settings → Home layout   │
└────────────────────────────────────────────────────────────┘
```

One hero, one row, three cards, and a way to change them. Which three depends
on what you answered in the form — or, if you skipped it, they're today's.

### 9.2 Three phases

| | Build | Why it's first |
|---|---|---|
| **1** | **The onboarding form** — three questions, a skip, and the four starting layouts from §6.4. | The only piece testable on its own. Every direction needs it, and it's the half of the brief ("adapts to how each user works") that nothing else delivers. |
| **2** | **Four new cards**, one per persona, drawn below. | Proves the card spec holds across three body types the portal has never rendered. |
| **3** | **The swap** — pick a slot, pick a replacement. Direction A's interaction. | The cheapest customization that can be put in front of a person. If nobody swaps, B and C are both in trouble. |

### 9.3 The four cards, concretely

Each uses a different body type, and each belongs to a different persona — so
four cards cover the whole spec rather than four variations of one idea.

**Still running** · `list` · manual reviewers
> Brightwater Holdings Ltd — submitted 09:02, up to 24 hours
> Meridian Trading GmbH — running, 2 min
> Kestrel Freight GmbH — running, 6 min
> *Follow up on 3 runs →*

Backed by the real pending case in `d3-kyb-pending.js`. The one card that
proves follow-up works, and the only one with live state.

**Since your last visit** · `digest` · compliance officers
> **3 verifications completed** — Tue
> **90-day purge ran** — Mon, 1,284 records
> **2 people given portal access** — Fri
> *View the full log →*

A body type the portal has never rendered. For the errand-driven majority
(§4), this is the card that replaces reading a dashboard.

**Spend & consumption** · `meter` · business stakeholders
> Package4_KYB_Watchlist
> ▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░ 68%
> 3,400 of 5,000 · renews in 12 days
> *See usage breakdown →*

The self-service ask, named explicitly in the research. Proves a progress
body can live in a 7-column slot.

**Offboarding checklist** · `list` · user administrators
> Dana Whitfield — 3 of 5 steps done
> Ruben Alvarez — not started
> *Open offboarding →*

Keeps administrators in the test. Without it, three of the four personas are
represented and one is a guess.

### 9.4 Deliberately not in it

Naming this now stops the prototype growing into Direction B by accident.

- **No drag-and-drop**, and no card library. Swapping is from a list.
- **No rows below the fold** — that's Direction B, and it needs this first.
- **No urgency model and no pinning** — that's Direction C.
- **No new look-and-feel.** New cards reuse the existing chrome exactly (§1).
- **Only the four cards above**, plus the three that exist. Not the other
  twenty.

### 9.5 What it answers

| Question | What to watch |
|---|---|
| **Does the existing card style hold across three new body types?** | Whether `digest`, `meter` and a live `list` look like they belong beside the spike alert — or whether the 7-column slot is too narrow for any of them. |
| **Does a three-question form put people somewhere they recognise?** | Whether people accept the layout they land on, or immediately reach for the swap. Either is a result; silence is the one outcome that tells us nothing. |

If both answer yes, Directions B and C are worth costing. If the form lands
people badly, the problem is the questions in §5 — not the grid, and not the
directions.
