# ADS 2026 gaps found exporting Demo 3 to Figma

Recorded 25 Nov 2026, while exporting the Demo 3 prototype into
`Portal-2.0-Design---2026` (`qtvqgc1fWEw0znhl4b8xPF`).

**Method.** Every value below was measured from the running prototype
(`portal-2.0/demo-3/`, served locally at 1440×1024) by reading computed styles off
the live DOM, then compared against the published **Trulioo ADS - 2026** library —
the only library subscribed to the Portal file.

Pages produced: `Demo 3 — Flows (dev export)` and `Transactions`.

## Local components retired in favour of ADS

| was | now | fit |
|---|---|---|
| `D3/Check chip` | `Tag` positive/small | 1px — component deleted |
| `Product pill` | `Tag` positive/medium | 257×24 vs dev 263×26 |
| City chip count badge | `CounterLabel` secondary/default/small | colours exact; 14×16 vs 16×16 |
| `Progress track` + hand-drawn label | `ProgressBar` lg | track and colours exact; see §6 |

Still local, and why: TruAI panel chrome, orb, user bubble, composer, business
match row, activity row, and the city filter chip's outer pill (§2).

---

## 1. Type ramp

188 text nodes were bound to ADS text styles with no visual change, because dev
matched the ramp exactly: `label/md`, `label/sm`, `label/lg`,
`label/sm-uppercase`, `body/sm`, `body/xs`, `heading/xs`, `heading/sm`,
`heading/xl`, `display/sm`.

The following **do not exist in the ramp**, so those nodes still carry raw values.
Left raw deliberately, to keep the exported frames pixel-accurate to dev.

| dev spec | nodes | nearest ADS style | delta | where |
|---|---:|---|---|---|
| Inter Regular 14/18 | 73 | `body/sm` 14/22 | lh −4 | transactions table body, result card |
| Inter Regular 14/18 + 0.28 ls | 15 | `body/sm` 14/22 | lh −4, ls +0.28 | country codes |
| Inter **Semi Bold** 12/16 | 18 | `label/sm` (Medium 12/16) | weight 600 vs 500 | risk labels, scores |
| Inter Medium 12/18 | 12 | `label/sm` 12/16 | lh +2 | activity rows |
| Inter Semi Bold 16/20 | 11 | `heading/sm` 16/24 | lh −4 | "Summary" heading |
| Inter Medium 14/20 | 7 | `label/md` 14/18 | lh +2 | report tabs |
| Inter Regular 12/16 | 7 | `body/xs` 12/18 | lh −2 | composer disclaimer |
| Inter Semi Bold 14/18 | 5 | `heading/xs` 14/20 | lh −2 | "Everything is ready…" lead |
| Inter Semi Bold **15**/20 | 5 | — | 15px absent | transactions stat values |
| Inter Medium **11**/16 + 0.4 ls | 5 | — | 11px absent | transactions stat labels |
| Inter Regular **15**/22 | 3 | — | 15px absent | KYB landing lede |
| Inter Semi Bold 16/22 | 3 | `label/lg` (Medium 16/22) | weight | result card entity name |
| Inter Semi Bold **28**/32 | 2 | — | 28px absent | BRH score number |

**Headline:** the ramp has no 14/18 body style. Dev runs a tighter line-height
than the system defines, and that single gap accounts for 88 of the 155 unbound
nodes.

**Page titles.** Dev sets Tobias 32/40. `display/sm` is Tobias **36/44**. Both
exported pages use `display/sm`, so their titles are 4px larger than dev.

Sizes absent from the ramp entirely: **11, 15, 28**.

---

## 2. Tag has no icon property

`Tag` (`936ee6a02227b139d077df239200d7b43d0a4464`) exposes only `Label`,
`LeadingVisual`, `Dismiss`, `Variant`, `size`. Its leading visual is a hard-coded
`face-smile` FontAwesome ligature with no way to change the glyph.

Consequences in the export:

- The "checks reported" chips need a check mark. Tag matches dev to **1px**
  (131/90/159 × 20 against 132/91/160 × 20) with identical fill, text colour and
  radius — but the icon slot had to be set to 0 opacity with a check SVG laid
  over it.
- The "In Progress" tags in the transactions table are ~12px narrower than dev,
  because dev's carry a leading icon that cannot be reproduced.

Adding an icon property — an `INSTANCE_SWAP`, or a text property passed through to
the nested FontAwesome instance — would remove the overlay workaround.

Note: Font Awesome Pro renders in Figma but cannot be loaded by the plugin API, so
ligature text on these components cannot be set programmatically at all. This is
also why `Button.leadingIcon` could not be set on the report action buttons.

### Tag has no counter slot

The city filter chip is a pill containing a label **and** a count. Tag has no
trailing-counter slot, so Tag + CounterLabel can only sit side by side — the count
lands outside the pill border, which is not what the chip does. Only the count
badge was replaced; the pill is still local.

If a counter slot were added, Tag would be close but not exact:

| | dev chip | `Tag` large |
|---|---|---|
| height | 36 | 34 |
| label | 14/Medium `#526660` | 14/Medium `#526660` — exact |
| border | `#dde2de` | `#dde2de` — exact |
| fill | white | `#f4f6f4` (neutral-02) |

### CounterLabel cannot be driven by a parent text property

Binding the wrapping component's `Count` text property through to the nested
`CounterLabel` was rejected by `componentPropertyReferences`. The count is
currently a static override.

---

## 3. SideNav active state

The rail's active item is baked into the component. Exporting a second screen
(Transactions) required overriding fills and icon colours on the instance to move
the active pill off KYB Verification.

Worth exposing as a property if more portal screens get exported.

---

## 4. The Portal file's Demo 3 rail is stale

`SideNav - new` (`1274:15593`) in the Portal file is a **dark** rail with
home/grid/history icons. Dev's rail is **white**, with Chats · Home · KYB
Verification · Transactions · Labs, a divider under Chats, and a dark active pill.

The export builds the dev rail as a local component rather than reusing that frame.

---

## 5. No Announcement/Alert equivalent found in ADS 2026

Dev's confirmation card is `tds-announcement--info`. A scoped search of ADS 2026
returned no Announcement or Alert component, so the card was built as a local
frame using DS colour variables with ADS `Button` instances inside.

`data/component-tracker.yaml` lists Announcement as `figmaStatus: Done`
(`866:13118`) — worth reconciling.

---

## 6. ProgressBar progress is stepped, and its percentage is not settable

`ProgressBar` (`e304be4cb31bbaa08ee350125a0a9dfe3f8c5439`) matches dev precisely at
`size=lg`: an 8px track, `#dde2de` rail, `#004c45` active fill, `#3d8b5e` success
fill. Its `showLabel` / `showPercentage` booleans also reproduce dev's label row,
so the hand-drawn label and track were both removed.

Two limits:

- **`progress` is a variant** — `0% | 25% | 50% | 75% | success | error`. Dev runs
  arbitrary values (the running state is 67%, a 240px fill of 393px). Getting an
  exact value meant picking `75%` and resizing the inner fill rectangle by hand.
- **The percentage text follows the variant**, with no text property. Showing 67%
  meant overriding the text node directly.

An arbitrary-percentage input — a number property, or at minimum a settable
percentage string — would make this component usable for real progress values
rather than quarter steps.

Also: the `status=success` variant adds a status icon that dev's completed row has
no equivalent for; it was hidden on the instance.

---

## 7. The business search control is not a SearchBar

Dev's KYB search is a single pill — `vb-search-field`, 600×56, white, 1px
`border/subtle`, radius 16 — containing a country select, a 1×20 divider, and a
search input. ADS `SearchBar` is a plain single-field control, so the first pass
wrongly built this as a separate select box plus a SearchBar sitting beside it.

It is now a local component, `D3/Business search field`, whose parts land exactly
on dev's offsets (select at 11, divider at 73, input at 80). It uses ADS
`CountryFlag` and `caret` inside.

A country-prefixed SearchBar variant would cover this.

---

## Colour: no gaps

Every colour measured in the prototype resolved to an existing ADS token —
`#172d2d` → `text/default`, `#004c45` → `interactive/default`,
`#eaf7f0` → `surface/positive`, `#f4f6f4` → `surface/neutral-02`,
`#dde2de` → `border/subtle`, and so on. Nothing hardcoded.

---

## 8. Form atoms — found while exporting Option 3 (manual form)

ADS 2026 composes a form field from atoms rather than shipping an assembled
input. Three of the four work; the fourth cannot be instantiated at all.

| atom | key | usable | note |
|---|---|---|---|
| `Stepper` | `5aad2941…` | yes | `direction` × `steps` 2–10; item `state` = incomplete/current/completed/error/disabled/skeleton |
| `TextInputValue` | `2d9d9847…` | yes | the value text only (37×22) |
| `FieldValidation` | `aa6fe62f…` | yes | `variant=success` is exactly dev's "Pre-filled" row |
| `FieldLabel` | `3d263631…` | **no** | see below |

### FieldLabel is authored in SF Pro Text

`FieldLabel` contains text in **SF Pro Text Semibold**. That family is not
installed (only `SF Pro` is), so `createInstance()` throws
`unloaded font "SF Pro Text Semibold"` and the component cannot be placed at
all. It is also the wrong family — every other ADS component in this export
uses Inter. Field labels in the exported frames are therefore plain Inter text
plus a red asterisk.

### There is no assembled text input

The bordered 275×40 control is still a local frame: ADS offers the label, the
value and the validation row, but nothing that draws the input itself. Dev's
pre-filled state (`tds-text-input--success`, 1px `#6fb38a`) has no component to
carry it.

### Stepper does not number its own steps

Both items of a 2-step `Stepper` render a badge reading **1**. The number is a
`step-label` text inside the item's icon instance and has to be set by hand per
step. A component that knows it has N steps should number them.

### DropdownPanel has no footer slot

`DropdownPanel` (`740d082c…`) fits the business-match list well — `variant=text`,
`count=5`, with each `NavItem` carrying `showDescription` for the country line
and `state=selected` for the active row. But dev's list ends with
"Showing 5 of 1284 matches — keep typing to refine", and the component exposes
only `showHeader` / `showHeaderLink`. That footer is a local frame.
