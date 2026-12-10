# Open questions — companion to `02-adaptive-homepage-modular-cards.md`

Split out of the main document so it reads as a design proposal rather than a
decision log. Nothing here is lost; it just isn't shown.

---

## Settled

| Question | Answer | Where it now lives in the main doc |
|---|---|---|
| Can decisions be made from Home? | **No** — run, view, follow up only | §2, and the catalogue's three verbs |
| Is a verification owned by a user? | **Yes — owned by the user account** | §6.5 |
| Is layout stored per user account? | **Yes** | §6.5 |
| Who owns the default layout? | **Nobody** — one generic default | §5 |
| Can the form be skipped? | **Yes, asked once** | §5 |
| Freshness? | **Yes — last-updated per card** | §6.2 |

---

## Consequences still worth tracking

### The `sessionStorage` gap

Today `d3-kyb-incomplete` lives in `sessionStorage`, so "mine" means *this
browser tab*. That breaks the moment the shared workstations described in §3
are real — two reviewers on one machine would inherit each other's unfinished
work.

Per-user server-side storage is the same requirement as per-user layout
persistence. **The two should be built together.**

### Personal view vs. account-wide view

Ownership settles what "my" means, but not whether these cards should *also*
offer an account-wide view — *"everything Pacific Ridge Financial has
running"* beside *"everything I have running"*.

Compliance officers plausibly want the former; manual reviewers almost
certainly want the latter. Affects **Still running**, **Pick up where you left
off** and **Came back while you were away**.

---

## Still open

### Where do the cards live if the canvas treatment spreads?

`kyb-workspace/` is a layout lab for the KYB work surface — TruAI docked left,
a dotted canvas right, content on a centred 600px sheet. It keeps the rail in
full (Home included) and is generated from `index.html` by `build.mjs`, so it
tracks the main page rather than forking away from it.

> Note: `01-homepage-post-mvp.md` describes this fork as having no rail. That
> is incorrect and should be ignored.

If that canvas treatment graduates from the KYB surface to the rest of the
portal, the cards don't disappear — but their container changes from
`.d1-main` to a centred sheet on a dot canvas, which constrains width and
therefore the grid in §6.1.

**Worth deciding before building Direction B**, which is the one that invests
most in row composition. A and C are largely indifferent to it.
