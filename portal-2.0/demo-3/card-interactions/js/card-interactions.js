/* ============================================================
   Demo 3 — home card interactions lab.

   Four ways to add, remove and move the briefing cards, switchable on
   one page so the same cards can be tried each way. Drawn from the nine
   competitor flows in Figma Portal-2.0-Design---2026 → 2806:123544.

   The rule the whole file obeys: a card must look identical whichever
   option put it on the page. Options add chrome AROUND cards — never to
   them — because the card look-and-feel is locked (explorations/02 §1).

   Option C · Inline      no mode; a dashed "+" tile in the grid; per-card ⋯
   Option A · Drawer      one list owning both visibility and order
   Option B · Edit mode   on-canvas drag + stepped resize, Cancel/Save
   Option D · Ask         the composer proposes a card; you accept or dismiss
   ============================================================ */

(function () {
  "use strict";

  /* ---------------------------------------------------------------
     The catalogue
     --------------------------------------------------------------- */

  /* Eight cards across the three verbs from 02 §2 — Run · View · Follow
     up — which are also the picker's section headings.

     No card carries a width. Every card asks for the same share of the
     row and the layout divides what is there, so three cards are thirds,
     two are halves and one is the whole row — balanced at any count,
     with nothing hard-coded. A card gets a width of its own only when
     someone sets one with option B's stepper. */
  var CARDS = [
    { id: "insight",     name: "Spike alert",          verb: "View",
      desc: "A single sentence naming the biggest change since yesterday." },
    { id: "summary",     name: "Verification summary", verb: "View",
      desc: "Yesterday's run count, with the flagged / pending / approved split." },
    { id: "activity",    name: "Recent transactions",  verb: "View",
      desc: "The three most recent verifications and how each one landed." },
    { id: "running",     name: "Still running",        verb: "Follow up",
      desc: "Runs you started that haven't come back yet, longest wait first." },
    { id: "digest",      name: "Since your last visit", verb: "Follow up",
      desc: "What happened while you were away, newest first." },
    { id: "offboarding", name: "Offboarding checklist", verb: "Follow up",
      desc: "People being offboarded and how far their checklist has got." },
    { id: "spend",       name: "Spend & consumption",  verb: "View",
      desc: "How much of the package this period has used, and when it renews." },
    { id: "start",       name: "Start a verification", verb: "Run",
      desc: "Recent subjects, one click from running them again." }
  ];

  var VERBS = ["Follow up", "Run", "View"];

  /* A line saying what the group is for. The group rows used to list the
     cards inside them, which made three rows read as a dense index of
     eight names — and the carousel behind each group then had nothing
     left to show you. A sentence says what you would come here for; the
     cards themselves are the next step's job. */
  var VERB_BLURB = {
    "Follow up": "What is waiting on you since your last visit",
    Run: "Start a verification without leaving the homepage",
    View: "How verifications, transactions and spend are doing"
  };

  /* Three sizes, after Apple's widgets: one unit, two units, and the
     whole row — and, as on Apple, the largest is the one that also
     changes height. Size is a shape, not just a width.

       Small   8 of 24  — a third of the row. Today's card.
       Medium  16       — two thirds. A small fits beside it.
       Large   24       — the full row, and double height.

     They tile exactly: three smalls, a medium beside a small, or one
     large. Small is the default, so the untouched page is three smalls,
     which is today's row. */
  var SIZES = [
    { key: "small",  label: "Small",  span: 8,  tall: false },
    { key: "medium", label: "Medium", span: 16, tall: false },
    { key: "large",  label: "Large",  span: 24, tall: true }
  ];
  var DEFAULT_SIZE = "small";

  function sizeDef(key) {
    for (var i = 0; i < SIZES.length; i++) if (SIZES[i].key === key) return SIZES[i];
    return SIZES[0];
  }

  var DEFAULT_ORDER = ["insight", "summary", "activity"];

  var HINTS = {
    C: "No mode. The dashed tile adds a card; ⋯ removes, moves and resizes it.",
    A: "No mode. One list owns what shows, the order, and the size.",
    B: "Customize flips an edit mode: drag a card, or set its size on the card."
  };

  /* ---------------------------------------------------------------
     State
     --------------------------------------------------------------- */

  var state = {
    option: "C",
    order: DEFAULT_ORDER.slice(),
    sizes: {},                 /* id -> "small" | "medium" | "large" */
    editing: false,            /* option B */
    draft: null                /* options A and B hold a draft while open */
  };

  var undo = null;             /* { label, restore } */
  var undoTimer = null;

  function byId(id) {
    for (var i = 0; i < CARDS.length; i++) if (CARDS[i].id === id) return CARDS[i];
    return null;
  }

  function sizeOf(id) {
    return state.sizes[id] || DEFAULT_SIZE;
  }

  function spanOf(id) {
    return sizeDef(sizeOf(id)).span;
  }

  function snapshot() {
    return { order: state.order.slice(), sizes: JSON.parse(JSON.stringify(state.sizes)) };
  }

  function restore(snap) {
    state.order = snap.order.slice();
    state.sizes = JSON.parse(JSON.stringify(snap.sizes));
    render();
  }

  /* ---------------------------------------------------------------
     DOM handles
     --------------------------------------------------------------- */

  var grid, bar, hint, picker, pickerList, previewStage, previewName, previewDesc;
  var drawer, drawerList, snack, snackText;
  var wizard, wizardRow, wizardStrip, wizardPreview, wizardDots, wizardName, wizardSizes;
  var wizardPickPane, wizardShowPane, wizardList, wizardSearch, wizardTitle, wizardAdd;
  var entryBtn = null;
  var entryRow = null;
  var entryAdd = null;
  var wizardPick = null;
  var pickerChoice = null;
  var pickerInsertAt = null;

  /* ---------------------------------------------------------------
     Rendering
     --------------------------------------------------------------- */

  function cardNode(id) {
    var tpl = document.querySelector('[data-ci-card="' + id + '"]');
    var el = tpl.content.firstElementChild.cloneNode(true);
    el.dataset.ciId = id;
    el.dataset.d1Card = id;
    return el;
  }

  /* ---- layout ---------------------------------------------------

     Every row fills the container and, by default, every card in a row is
     the same width. Cards are dealt into as few rows as will hold them at
     three per row, as evenly as possible — four cards go 2 + 2 rather
     than 3 + 1 — and each row's 24 columns are split equally between its
     cards. Nothing is hard-coded per card, so the row stays balanced at
     any count.

     Option B's stepper is the one thing that can make a card wider than
     its neighbours. As soon as any card has a width of its own the row
     falls back to packing by what each card asked for, so a deliberate
     size is never silently equalised away.
     --------------------------------------------------------------- */

  var COLS = 24;
  var MIN_SPAN = 8;   /* a small — nothing narrower exists */

  /* Cards are packed into rows at exactly the size each one is set to,
     and the tile is packed with them.

     Sizes are absolute, not a share of the row. They were relative until
     Full existed — a lone card was stretched to fill its row — but that
     made Full indistinguishable from "happens to be alone", and setting
     one card to Full silently blew up its neighbour too. The sizes tile
     by design (four smalls, three mediums, two larges, a large beside two
     smalls, or one full), so the ordinary cases still land on exactly 24.
     A deliberate mix that does not tile leaves the row short, which is
     honest feedback and what Shopify's grid does too.

     The add tile is the one exception: it is a filler, not a card, so it
     absorbs whatever its row has left over. */
  function layout(cards, tile) {
    var rows = packIntoRows(cards);

    if (tile) {
      /* The tile is packed after the cards, not with them, so it can take
         whatever the last row has left rather than being pushed to a row
         of its own by its own nominal width. Three smalls leave six
         columns; the tile should use them. */
      var last = rows[rows.length - 1];
      var used = last ? last.reduce(function (sum, it) { return sum + it.span; }, 0) : COLS;
      if (last && COLS - used >= MIN_SPAN) last.push(tile);
      else rows.push([tile]);
    }

    rows.forEach(function (row) { fillRow(row, tile); });
    return rows;
  }

  function fillRow(row, tile) {
    var used = 0;
    row.forEach(function (it) {
      if (it === tile) return;
      it.out = it.span;
      used += it.out;
    });

    /* The tile takes exactly what is left — it has to be clamped as well
       as grown, or three smalls plus a nominally medium tile overflow the
       row and the tile wraps to one of its own. */
    if (tile && row.indexOf(tile) >= 0) {
      tile.out = Math.max(MIN_SPAN, COLS - used);
    }
  }

  function packIntoRows(items) {
    var rows = [];
    var row = [];
    var total = 0;

    items.forEach(function (it) {
      if (row.length && total + it.span > COLS) {
        rows.push(row);
        row = [];
        total = 0;
      }
      row.push(it);
      total += it.span;
    });
    if (row.length) rows.push(row);
    return rows;
  }

  /* ---- rendering ------------------------------------------------- */

  function render() {
    drawEntry();
    var focused = document.activeElement;
    var focusId = focused && focused.closest
      ? (focused.closest("[data-ci-id]") || {}).dataset
      : null;
    focusId = focusId && focusId.ciId;

    grid.innerHTML = "";

    /* The add tile is laid out with the cards, not after them —
       QuickBooks puts its dashed tile in the grid in sequence with the
       real cards, and 02 §7.1 picked that as the entry point because it
       is visible and costs no pixels on the cards themselves. */
    /* Option B used to put the dashed tile in the grid while editing; it
       now has a real Add card button in the row under the cards, so the
       tile is C's alone — which is also what makes C's version mean
       something, since there the tile's position is the insert point. */
    var showTile = state.option === "C";
    var cards = state.order.map(function (id) {
      return { id: id, span: spanOf(id) };
    });
    var tile = showTile ? { id: null, span: sizeDef(DEFAULT_SIZE).span } : null;

    var items = [];
    layout(cards, tile).forEach(function (row) {
      row.forEach(function (it) { items.push(it); });
    });

    items.forEach(function (it) {
      var el = it.id ? cardNode(it.id) : addTile();
      el.style.gridColumn = "span " + it.out;
      if (it.id) el.dataset.ciSize = sizeOf(it.id);
      if (it.out >= 16) el.classList.add("is-wide");
      if (it.id) decorate(el, it.id, state.order.indexOf(it.id));
      grid.appendChild(el);
    });

    grid.style.gridTemplateColumns = "repeat(" + COLS + ", minmax(0, 1fr))";
    grid.dataset.ciLayout = "packed";
    measureGrid();

    /* Deliberately NOT data-ci-option: the switcher's buttons carry that,
       and a body carrying it too makes closest("[data-ci-option]") match
       on every click anywhere in the page. */
    document.body.dataset.ciMode = state.option;
    document.body.dataset.ciEditing = state.editing ? "true" : "false";

    if (focusId) {
      var again = grid.querySelector('[data-ci-id="' + focusId + '"]');
      if (again) {
        var btn = again.querySelector("[data-ci-menu], [data-ci-remove]");
        if (btn) btn.focus();
      }
    }
  }

  /* Per-option chrome, added to the card wrapper and never to its body. */
  function decorate(el, id, index) {
    el.setAttribute("aria-label", byId(id).name);

    if (state.option === "C") {
      el.appendChild(menuFor(id, index));
    }

    if (state.option === "B" && state.editing) {
      /* Whop's badge-swap: one glyph in the card's own corner, so
         entering the mode shifts nothing. */
      el.appendChild(removeBadge(id));
      el.appendChild(sizeStepper(id));
      el.setAttribute("draggable", "true");
      el.setAttribute("tabindex", "0");
      el.dataset.ciDraggable = "true";
      el.setAttribute("aria-roledescription", "Draggable card");
      el.setAttribute("aria-describedby", "ci-drag-help");
    }
  }

  function icon(d, extra) {
    return '<svg class="d3-fa-line" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
      '<path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="' + d + '"/>' +
      (extra || "") + "</svg>";
  }

  var I_MORE  = "M4 8h.01M8 8h.01M12 8h.01";
  var I_LEFT  = "M9.5 4 5.5 8l4 4";
  var I_RIGHT = "M6.5 4l4 4-4 4";
  var I_TRASH = "M3.5 4.5h9M6.5 4.5V3h3v1.5M5 4.5l.5 8h5l.5-8";
  var I_MINUS = "M5 8h6";
  var I_PLUS  = "M8 5v6M5 8h6";
  var I_TICK  = "M3.5 8.5 6.5 11.5 12.5 5";

  function menuFor(id, index) {
    var wrap = document.createElement("div");
    wrap.className = "ci-cardmenu tds-button-menu";
    wrap.innerHTML =
      '<button type="button" class="tds-icon-btn tds-icon-btn--sm tds-icon-btn--secondary ci-cardmenu__btn"' +
      ' data-ci-menu="' + id + '" aria-haspopup="menu" aria-expanded="false" aria-label="Card options">' +
      '<span class="tds-icon-btn__icon">' + icon(I_MORE) + "</span></button>" +
      '<div class="tds-dropdown-panel ci-cardmenu__panel" role="menu" hidden data-ci-menu-panel="' + id + '">' +
        item(I_LEFT,  "Move left",  'data-ci-move="' + id + '" data-ci-dir="-1"', index === 0) +
        item(I_RIGHT, "Move right", 'data-ci-move="' + id + '" data-ci-dir="1"', index === state.order.length - 1) +
        item(I_TRASH, "Remove",     'data-ci-remove="' + id + '"', false, "ci-cardmenu__danger") +
        '<div class="ci-cardmenu__rule" role="separator"></div>' +
        '<p class="ci-cardmenu__group">Size</p>' +
        sizeMenuItems(id) +
      "</div>";
    return wrap;
  }

  /* Option C keeps size where its other card actions already are: named
     rows in the ⋯ menu, with a tick on the current one. No chrome on the
     card at all, which is the whole premise of the no-mode option. */
  function sizeMenuItems(id) {
    var now = sizeOf(id);
    return SIZES.map(function (sz) {
      return '<button type="button" class="tds-action-list-item ci-cardmenu__size" role="menuitemradio"' +
        ' aria-checked="' + (sz.key === now) + '" data-ci-size="' + id + '" data-ci-size-key="' + sz.key + '">' +
        '<span class="tds-action-list-item__leading-visual" aria-hidden="true">' +
          (sz.key === now ? icon(I_TICK) : "") + "</span>" +
        '<span class="tds-action-list-item__label">' + sz.label + "</span></button>";
    }).join("");
  }

  function item(d, label, attrs, disabled, extraClass) {
    return '<button type="button" class="tds-action-list-item ' + (extraClass || "") + '" role="menuitem" ' +
      attrs + (disabled ? " disabled" : "") + ">" +
      '<span class="tds-action-list-item__leading-visual" aria-hidden="true">' + icon(d) + "</span>" +
      '<span class="tds-action-list-item__label">' + label + "</span></button>";
  }

  function removeBadge(id) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "ci-badge";
    b.dataset.ciRemove = id;
    b.setAttribute("aria-label", "Remove " + byId(id).name);
    b.innerHTML = icon(I_MINUS);
    return b;
  }

  /* Option B puts the choice on the card itself: a compact S / M / L / F
     pill in the corner, the current size filled. Xero's "Make larger"
     affordance, but absolute and four-way rather than a relative step, so
     the card says what size it is as well as letting you change it. */
  function sizeStepper(id) {
    var now = sizeOf(id);
    var wrap = document.createElement("div");
    wrap.className = "ci-size";
    wrap.setAttribute("role", "group");
    wrap.setAttribute("aria-label", "Size of " + byId(id).name);
    wrap.innerHTML = SIZES.map(function (sz) {
      return '<button type="button" class="ci-size__btn' + (sz.key === now ? " is-on" : "") + '"' +
        ' data-ci-size="' + id + '" data-ci-size-key="' + sz.key + '"' +
        ' aria-pressed="' + (sz.key === now) + '" title="' + sz.label + '">' +
        sz.label.charAt(0) + "</button>";
    }).join("");
    return wrap;
  }

  function addTile() {
    var t = document.createElement("button");
    t.type = "button";
    t.className = "d1-brief__card ci-addtile";
    t.dataset.ciAdd = "end";
    t.innerHTML =
      '<span class="ci-addtile__plus" aria-hidden="true">' + icon(I_PLUS) + "</span>" +
      '<span class="ci-addtile__label">Add a card</span>';
    return t;
  }


  /* How wide the row collapses is a question about the row, not the
     window. A viewport media query gets it wrong the moment option A's
     drawer takes 360px off the portal: the window is still 1280 but the
     cards have 790 to share. So the breakpoint is measured on the grid
     itself and published as an attribute for the CSS to key off. */
  function measureGrid() {
    var w = grid.clientWidth;
    grid.dataset.ciWidth = w >= 1000 ? "wide" : w >= 620 ? "mid" : "narrow";
  }

  /* ---------------------------------------------------------------
     Mutations — every destructive one is undoable, which is the single
     thing all nine competitor flows are missing.
     --------------------------------------------------------------- */

  function addCard(id, at) {
    var before = snapshot();
    var index = (at === null || at === undefined) ? state.order.length : at;
    state.order.splice(index, 0, id);
    render();

    /* A card that has just arrived passes through loading, as
       card-states/ defines, so adding reads as fetching not appearing. */
    var el = grid.querySelector('[data-ci-id="' + id + '"]');
    if (el) {
      el.dataset.d1CardState = "loading";
      el.setAttribute("aria-busy", "true");
      setTimeout(function () {
        el.dataset.d1CardState = "ready";
        el.removeAttribute("aria-busy");
      }, 420);
    }
    offerUndo(byId(id).name + " added", before);
  }

  function removeCard(id) {
    var before = snapshot();
    var i = state.order.indexOf(id);
    if (i < 0) return;
    state.order.splice(i, 1);
    delete state.sizes[id];
    render();
    offerUndo(byId(id).name + " removed", before);
  }

  function moveCard(id, dir) {
    var i = state.order.indexOf(id);
    var j = i + dir;
    if (i < 0 || j < 0 || j >= state.order.length) return;
    var before = snapshot();
    state.order.splice(j, 0, state.order.splice(i, 1)[0]);
    render();
    offerUndo(byId(id).name + " moved", before);
  }

  function setSize(id, key) {
    if (sizeOf(id) === key) return;
    state.sizes[id] = key;
    render();
  }

  /* ---------------------------------------------------------------
     Undo
     --------------------------------------------------------------- */

  function offerUndo(label, before) {
    undo = { label: label, before: before };
    snackText.textContent = label;
    snack.hidden = false;
    clearTimeout(undoTimer);
    undoTimer = setTimeout(hideUndo, 6000);
  }

  function hideUndo() {
    snack.hidden = true;
    undo = null;
  }

  /* ---------------------------------------------------------------
     The picker — shared by A, B and C
     --------------------------------------------------------------- */

  function available() {
    return CARDS.filter(function (c) { return state.order.indexOf(c.id) < 0; });
  }

  function openPicker(at) {
    pickerInsertAt = (at === "end" || at === undefined) ? null : at;
    var list = available();
    pickerList.innerHTML = "";

    if (!list.length) {
      pickerList.innerHTML = '<p class="ci-picker__none">Every card is already on your home.</p>';
      previewStage.innerHTML = "";
      previewName.textContent = "";
      previewDesc.textContent = "";
    } else {
      VERBS.forEach(function (verb) {
        var inVerb = list.filter(function (c) { return c.verb === verb; });
        if (!inVerb.length) return;
        var h = document.createElement("p");
        h.className = "ci-picker__group";
        h.textContent = verb;
        pickerList.appendChild(h);
        inVerb.forEach(function (c) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "tds-action-list-item tds-action-list-item--sm ci-picker__item";
          b.dataset.ciPick = c.id;
          b.innerHTML = '<span class="tds-action-list-item__label">' + c.name + "</span>";
          b.setAttribute("role", "option");
          pickerList.appendChild(b);
        });
      });
      choose(list[0].id);
    }

    picker.hidden = false;
    document.body.classList.add("tds-dialog-open");
    requestAnimationFrame(function () { picker.classList.add("tds-dialog--open"); });
  }

  /* Revolut, Aboard and Steep all preview the real card rather than a
     name in a list, and 02 §7.1 asks for the same: "A preview is the
     difference between a list of labels and a list of cards." */
  function choose(id) {
    pickerChoice = id;
    var card = byId(id);
    previewStage.innerHTML = "";
    previewStage.appendChild(cardNode(id));
    previewName.textContent = card.name;
    previewDesc.textContent = card.desc;
    Array.prototype.forEach.call(pickerList.querySelectorAll("[data-ci-pick]"), function (b) {
      var on = b.dataset.ciPick === id;
      b.classList.toggle("tds-action-list-item--selected", on);
      /* aria-selected is what the component's own rule keys off, and it
         tells a screen reader which row the preview belongs to. */
      b.setAttribute("aria-selected", String(on));
    });
  }

  function closePicker() {
    picker.classList.remove("tds-dialog--open");
    document.body.classList.remove("tds-dialog-open");
    setTimeout(function () { picker.hidden = true; }, 180);
  }

  /* ---------------------------------------------------------------
     Option B — the add wizard

     Steep's "New widget" modal: a live preview with a chevron either
     side, where the arrows step the size and the dots say where you are
     in the set, and the settings sit underneath. Size is chosen as part
     of adding here rather than afterwards, which is also how Aboard and
     Revolut do it — you pick the card and its width in one gesture.
     --------------------------------------------------------------- */

  function openWizard() {
    if (!available().length) return;
    wizardPick = { verb: null, id: null, size: DEFAULT_SIZE };
    wizardSearch.value = "";
    drawWizard();
    wizard.hidden = false;
    document.body.classList.add("tds-dialog-open");
    requestAnimationFrame(function () {
      wizard.classList.add("tds-dialog--open");
      /* The panel, not the search field: opening on a focused empty
         input made the loudest thing in the dialog a box you probably
         do not need with three groups in front of you — and focusing
         the first group instead reads as if it were already chosen.
         Focus still lands inside the dialog, so Tab starts here. */
      var panel = wizard.querySelector(".tds-dialog__panel");
      (panel || wizardSearch).focus();
    });
  }

  /* Everything still addable, in the chosen group. */
  function groupCards(verb) {
    return available().filter(function (c) { return c.verb === verb; });
  }

  function drawWizard() {
    if (wizardPick.verb) drawWizardCard();
    else drawWizardGroups();
  }

  /* ---- step 1 ---- */

  function drawWizardGroups() {
    wizardPickPane.hidden = false;
    wizardShowPane.hidden = true;
    wizardAdd.disabled = true;
    wizardTitle.textContent = "Add a card";

    var q = wizardSearch.value.trim().toLowerCase();
    var rows = "";

    VERBS.forEach(function (verb) {
      var inVerb = groupCards(verb);
      if (!inVerb.length) return;
      var hits = q
        ? inVerb.filter(function (c) { return c.name.toLowerCase().indexOf(q) >= 0; })
        : [];
      /* With a search running, a group earns its row by having a match
         in it — and the matches are listed under it, so you can go
         straight to the card instead of to the group it lives in. */
      if (q && !hits.length && verb.toLowerCase().indexOf(q) < 0) return;

      rows +=
        '<button type="button" class="ci-wizard__item" role="listitem" data-ci-wizard-group="' + verb + '">' +
          '<span class="ci-wizard__item-text">' +
            '<span class="ci-wizard__item-top">' +
              '<span class="ci-wizard__item-name">' + verb + "</span>" +
              '<span class="ci-wizard__item-count">' + inVerb.length +
                (inVerb.length === 1 ? " card" : " cards") + "</span>" +
            "</span>" +
            /* What the group is for, not what is in it. */
            '<span class="ci-wizard__item-sub">' + (VERB_BLURB[verb] || "") + "</span>" +
          "</span>" +
          '<span class="ci-wizard__item-go" aria-hidden="true">' + icon(I_RIGHT) + "</span>" +
        "</button>";

      hits.forEach(function (c) {
        rows +=
          '<button type="button" class="ci-wizard__item ci-wizard__item--sub" role="listitem"' +
          ' data-ci-wizard-group="' + verb + '" data-ci-wizard-jump="' + c.id + '">' +
            '<span class="ci-wizard__item-name">' + c.name + "</span>" +
            '<span class="ci-wizard__item-go" aria-hidden="true">' + icon(I_RIGHT) + "</span>" +
          "</button>";
      });
    });

    wizardList.innerHTML = rows ||
      '<p class="ci-wizard__none">Nothing matches “' + wizardSearch.value.trim() + "”.</p>";
  }

  /* ---- step 2 ---- */

  function drawWizardCard() {
    var list = groupCards(wizardPick.verb);
    if (!list.length) { wizardPick.verb = null; drawWizardGroups(); return; }
    if (!byId(wizardPick.id) || byId(wizardPick.id).verb !== wizardPick.verb) {
      wizardPick.id = list[0].id;
    }

    wizardPickPane.hidden = true;
    wizardShowPane.hidden = false;
    wizardAdd.disabled = false;
    wizardTitle.textContent = wizardPick.verb;

    var at = indexOfId(list, wizardPick.id);
    var def = sizeDef(wizardPick.size);

    wizardName.textContent = byId(wizardPick.id).name;

    /* The preview takes the share of the row its size asks for, so the
       choice reads as width rather than as a word. */
    wizardPreview.style.width = (def.span / COLS * 100) + "%";
    wizardPreview.innerHTML = "";
    wizardPreview.appendChild(cardNode(wizardPick.id));
    scaleWizard();

    /* The arrows and dots move through the group's cards. Size is its own
       control below, where it can be read and set in one place rather
       than inferred from how wide the preview happens to be. */
    wizardDots.innerHTML = list.map(function (c, i) {
      return '<button type="button" class="ci-wizard__dot' + (i === at ? " is-on" : "") + '"' +
        ' role="tab" aria-selected="' + (i === at) + '" data-ci-wizard-go="' + c.id + '"' +
        ' title="' + c.name + '"><span class="d1-visually-hidden">' + c.name + "</span></button>";
    }).join("");

    wizardSizes.innerHTML = SIZES.map(function (sz) {
      var on = sz.key === wizardPick.size;
      return '<button type="button" class="tds-segmented-control__item' +
        (on ? " tds-segmented-control__item--selected" : "") + '"' +
        ' aria-pressed="' + on + '" data-ci-wizard-size="' + sz.key + '">' +
        '<span class="tds-segmented-control__label">' + sz.label + "</span></button>";
    }).join("");

    wizard.querySelector("[data-ci-wizard-step='-1']").disabled = at <= 0;
    wizard.querySelector("[data-ci-wizard-step='1']").disabled = at >= list.length - 1;
  }

  function indexOfId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return i;
    return 0;
  }

  /* The stage is a fixed box and the scaled strip is centred in it. The
     row used to take its height from whatever card was showing, so the
     dialog grew and shrank as you stepped through a group — and a short
     card sat against the top of the stage. */
  function scaleWizard() {
    var box = wizardRow.getBoundingClientRect();
    var availW = box.width - 32;              /* the stage's own padding */
    var availH = box.height - 32;
    if (availW <= 0 || availH <= 0) return;   /* dialog not laid out yet */

    var rowW = (grid && grid.clientWidth) || 1214;
    var stripH = wizardStrip.scrollHeight || 1;
    /* Fit on both axes, so a tall card shrinks rather than clipping. */
    var scale = Math.min(1, availW / rowW, availH / stripH);

    wizardStrip.style.setProperty("--ci-row-w", rowW + "px");
    wizardStrip.style.setProperty("--ci-row-scale", scale);
    wizardStrip.style.setProperty("--ci-row-dx", Math.round((availW - rowW * scale) / 2) + "px");
    wizardStrip.style.setProperty("--ci-row-dy", Math.round((availH - stripH * scale) / 2) + "px");
  }

  /* The arrows step through the group now, not through the sizes. */
  function stepWizard(by) {
    var list = groupCards(wizardPick.verb);
    var at = indexOfId(list, wizardPick.id) + by;
    if (at < 0 || at >= list.length) return;
    wizardPick.id = list[at].id;
    drawWizardCard();
  }

  function closeWizard() {
    wizard.classList.remove("tds-dialog--open");
    document.body.classList.remove("tds-dialog-open");
    setTimeout(function () { wizard.hidden = true; }, 180);
  }

  /* ---------------------------------------------------------------
     Option A — the manifest drawer
     --------------------------------------------------------------- */

  function openDrawer() {
    state.draft = snapshot();
    drawRows();
    drawer.hidden = false;
    /* Not data-ci-drawer: the drawer element already uses that name, and a
       body carrying it too makes querySelector("[data-ci-drawer]") return
       the body instead. Same footgun as data-ci-option on the body. */
    document.body.dataset.ciDrawerOpen = "true";
  }

  function closeDrawer() {
    drawer.hidden = true;
    delete document.body.dataset.ciDrawerOpen;
  }

  /* One list for both visibility and order (Base44), grouped by the
     three verbs (QuickBooks). Order is only meaningful for the cards
     that are on, so those sort to the top in their current order. */
  function drawRows() {
    drawerList.innerHTML = "";
    var on = state.order.map(byId);
    var off = CARDS.filter(function (c) { return state.order.indexOf(c.id) < 0; });

    drawerList.appendChild(groupLabel("On your home"));
    if (!on.length) {
      var none = document.createElement("p");
      none.className = "ci-drawer__none";
      none.textContent = "Nothing on your home yet.";
      drawerList.appendChild(none);
    }
    on.forEach(function (c, i) { drawerList.appendChild(drawerRow(c, true, i)); });

    /* A rule between what you have and what you could have. The two row
       styles already differ, but the list reads as one continuous stack
       without a break in it, and the verb headings alone did not say
       "everything below here is off". */
    var any = false;
    VERBS.forEach(function (verb) {
      var inVerb = off.filter(function (c) { return c.verb === verb; });
      if (!inVerb.length) return;
      if (!any) {
        any = true;
        var rule = document.createElement("div");
        rule.className = "ci-drawer__rule";
        rule.setAttribute("role", "separator");
        drawerList.appendChild(rule);
      }
      drawerList.appendChild(groupLabel(verb));
      inVerb.forEach(function (c) { drawerList.appendChild(drawerRow(c, false, -1)); });
    });
  }

  function groupLabel(text) {
    var p = document.createElement("p");
    p.className = "ci-drawer__group";
    p.textContent = text;
    return p;
  }

  /* Two different objects, not one row in two states. A card that is on
     your home is a solid, bordered, grabbable thing carrying its own
     size control; one that is not is a flat line of text you can click
     to add. The old row said "added" with a tick alone, which read as a
     filter checklist rather than as the home you are assembling. */
  function drawerRow(card, on, index) {
    if (!on) {
      var add = document.createElement("button");
      add.type = "button";
      add.className = "ci-row ci-row--off";
      add.dataset.ciRow = card.id;
      add.dataset.ciToggle = card.id;
      add.setAttribute("aria-label", "Add " + card.name + " to your home");
      add.innerHTML =
        '<span class="ci-row__name">' + card.name + "</span>" +
        '<span class="ci-row__add" aria-hidden="true">' + icon(I_PLUS) + "</span>";
      return add;
    }

    var row = document.createElement("div");
    row.className = "ci-row ci-row--on";
    row.dataset.ciRow = card.id;
    row.dataset.ciRowIndex = index;
    row.setAttribute("draggable", "true");
    /* Reordering is a drag, so the row itself has to be reachable and
       movable from the keyboard — the split-pane divider precedent in
       document-verification puts arrow keys on the same handle it drags. */
    row.tabIndex = 0;
    row.setAttribute("role", "listitem");
    row.setAttribute("aria-label",
      card.name + ", " + (index + 1) + " of " + state.order.length +
      ". Press the up or down arrow key to move it.");
    row.innerHTML =
      '<span class="ci-row__grip" aria-hidden="true"><svg viewBox="0 0 16 16" fill="currentColor">' +
        '<circle cx="6" cy="4" r="1"/><circle cx="10" cy="4" r="1"/><circle cx="6" cy="8" r="1"/>' +
        '<circle cx="10" cy="8" r="1"/><circle cx="6" cy="12" r="1"/><circle cx="10" cy="12" r="1"/></svg></span>' +
      '<span class="ci-row__name">' + card.name + "</span>" +
      sizeBars(card.id) +
      '<button type="button" class="ci-row__drop" data-ci-toggle="' + card.id + '"' +
      ' aria-label="Take ' + card.name + ' off your home">' + icon(I_MINUS) + "</button>";
    return row;
  }

  /* Option A shows size as width itself: three bars of increasing width,
     the current one filled. The drawer already owns what shows and the
     order it shows in, so size joins the same row — and a picture of the
     width reads faster in a list than the words Small, Medium, Large. */
  function sizeBars(id) {
    var now = sizeOf(id);
    return '<span class="ci-bars" role="group" aria-label="Size">' +
      SIZES.map(function (sz) {
        return '<button type="button" class="ci-bars__btn' + (sz.key === now ? " is-on" : "") + '"' +
          ' data-ci-size="' + id + '" data-ci-size-key="' + sz.key + '"' +
          ' aria-pressed="' + (sz.key === now) + '" title="' + sz.label + '">' +
          '<span class="ci-bars__bar ci-bars__bar--' + sz.key + '"></span>' +
          '<span class="d1-visually-hidden">' + sz.label + "</span></button>";
      }).join("") + "</span>";
  }

  /* Reordering is the drag itself — no ↑↓ buttons. Two controls for one
     job made the row busy, and the grip was then decorative: it claimed
     a drag the list never actually listened for. */
  var rowDragId = null;

  function onRowDragStart(e) {
    var row = e.target.closest(".ci-row--on");
    if (!row) return;
    rowDragId = row.dataset.ciRow;
    row.classList.add("is-dragging");
    e.dataTransfer.effectAllowed = "move";
    try { e.dataTransfer.setData("text/plain", rowDragId); } catch (err) {}
  }

  function onRowDragOver(e) {
    if (!rowDragId) return;
    var row = e.target.closest(".ci-row--on");
    if (!row) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    clearRowMarks();
    if (row.dataset.ciRow === rowDragId) return;
    /* Above or below the row's midpoint, so the last position is
       reachable — insert-before alone cannot land after the final row. */
    var box = row.getBoundingClientRect();
    row.classList.add(e.clientY > box.top + box.height / 2 ? "is-dropafter" : "is-dropbefore");
  }

  function onRowDrop(e) {
    if (!rowDragId) return;
    var row = e.target.closest(".ci-row--on");
    var after = !!(row && row.classList.contains("is-dropafter"));
    var moved = rowDragId;
    clearRowMarks();
    if (!row || row.dataset.ciRow === moved) return;
    e.preventDefault();
    var from = state.order.indexOf(moved);
    if (from < 0) return;
    state.order.splice(from, 1);
    var at = state.order.indexOf(row.dataset.ciRow) + (after ? 1 : 0);
    state.order.splice(at, 0, moved);
    render();
    drawRows();
    focusRow(moved);
  }

  function onRowDragEnd() {
    rowDragId = null;
    clearRowMarks();
    Array.prototype.forEach.call(drawerList.querySelectorAll(".is-dragging"), function (el) {
      el.classList.remove("is-dragging");
    });
  }

  function clearRowMarks() {
    Array.prototype.forEach.call(drawerList.querySelectorAll(".is-dropbefore, .is-dropafter"), function (el) {
      el.classList.remove("is-dropbefore", "is-dropafter");
    });
  }

  function onRowKey(e) {
    var row = e.target.closest && e.target.closest(".ci-row--on");
    if (!row) return;
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    var id = row.dataset.ciRow;
    var i = state.order.indexOf(id);
    var j = i + (e.key === "ArrowUp" ? -1 : 1);
    if (i < 0 || j < 0 || j >= state.order.length) return;
    /* Not moveCard(): that raises an Undo snackbar, which is right on the
       live grid and wrong inside a drawer that already has Cancel. */
    state.order.splice(j, 0, state.order.splice(i, 1)[0]);
    render();
    drawRows();
    focusRow(id);
  }

  /* drawRows() rebuilds the list, so the row you just moved is a new
     element — without this the focus falls back to <body> and the next
     arrow key does nothing. */
  function focusRow(id) {
    var el = drawerList.querySelector('.ci-row--on[data-ci-row="' + id + '"]');
    if (el) el.focus();
  }

  /* ---------------------------------------------------------------
     Option B — edit mode
     --------------------------------------------------------------- */

  /* No draft and no Cancel: the mode changes the home as you work, and
     Done just leaves it. Cancel / Save asked you to hold a second, hidden
     version of your home in your head while you edited the visible one —
     and it was the second way back from a removal the Undo snackbar
     already covers. Whop and Xero both end their mode this way. */
  function enterEdit() {
    state.editing = true;
    render();
  }

  function exitEdit() {
    state.editing = false;
    render();
  }



  /* ---------------------------------------------------------------
     Option B — dragging
     --------------------------------------------------------------- */

  var dragId = null;

  function onDragStart(e) {
    var card = e.target.closest("[data-ci-draggable]");
    if (!card) return;
    dragId = card.dataset.ciId;
    card.classList.add("is-dragging");
    e.dataTransfer.effectAllowed = "move";
    try { e.dataTransfer.setData("text/plain", dragId); } catch (err) {}
  }

  function onDragOver(e) {
    if (!dragId) return;
    var over = e.target.closest("[data-ci-id]");
    if (!over || over.dataset.ciId === dragId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    clearDropMarks();
    over.classList.add("is-dropbefore");
  }

  function onDrop(e) {
    if (!dragId) return;
    var over = e.target.closest("[data-ci-id]");
    clearDropMarks();
    if (!over || over.dataset.ciId === dragId) return;
    e.preventDefault();
    var from = state.order.indexOf(dragId);
    var to = state.order.indexOf(over.dataset.ciId);
    if (from < 0 || to < 0) return;
    state.order.splice(to, 0, state.order.splice(from, 1)[0]);
    render();
  }

  function onDragEnd() {
    dragId = null;
    clearDropMarks();
    Array.prototype.forEach.call(grid.querySelectorAll(".is-dragging"), function (el) {
      el.classList.remove("is-dragging");
    });
  }

  function clearDropMarks() {
    Array.prototype.forEach.call(grid.querySelectorAll(".is-dropbefore"), function (el) {
      el.classList.remove("is-dropbefore");
    });
  }

  /* The repo's one pointer-drag precedent — the split-pane divider in
     transactions/document-verification — carries an arrow-key fallback on
     the same handle. Drag here does too: nothing is pointer-only. */
  function onCardKey(e) {
    if (!(state.option === "B" && state.editing)) return;
    var card = e.target.closest("[data-ci-draggable]");
    if (!card) return;
    var id = card.dataset.ciId;
    if (e.key === "ArrowLeft")  { e.preventDefault(); moveCard(id, -1); }
    if (e.key === "ArrowRight") { e.preventDefault(); moveCard(id, 1); }
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); removeCard(id); }
  }

  /* The two options that need an entry point get a different one, which
     is the point of the page — you are comparing models, not skins.

     A opens a panel, so its entry is a real secondary button sitting at
     the end of the row it acts on, flush with the last card's right
     edge: a named, committing action.

     B flips the page into a mode and then shows its own save bar, so its
     entry stays the quiet inline link it was — a second solid button
     above the cards would promise the same weight as A's and then be
     replaced by chrome a moment later. */
  var ENTRY_ICON = icon("M3 5h10M3 11h10",
    '<circle cx="6" cy="5" r="1.6" fill="var(--surface-neutral-01,#fff)" stroke="currentColor" stroke-width="1.5"/>' +
    '<circle cx="10" cy="11" r="1.6" fill="var(--surface-neutral-01,#fff)" stroke="currentColor" stroke-width="1.5"/>');

  function drawEntry() {
    if (!entryBtn) return;
    /* One button, two jobs: in edit mode the Customize button becomes
       Done in place, so the mode is entered and left from the same spot
       instead of growing a second group of controls. */
    if (state.editing) {
      entryBtn.className = "tds-btn tds-btn--primary tds-btn--md ci-entry";
      entryBtn.innerHTML = "Done";
      entryBtn.removeAttribute("data-ci-customize");
      entryBtn.setAttribute("data-ci-edit-done", "");
    } else {
      entryBtn.className = "tds-btn tds-btn--secondary tds-btn--md ci-entry";
      entryBtn.innerHTML =
        '<span class="tds-btn__leading-icon" aria-hidden="true">' + ENTRY_ICON + "</span>" +
        (state.option === "A" ? "Customize home" : "Customize");
      entryBtn.removeAttribute("data-ci-edit-done");
      entryBtn.setAttribute("data-ci-customize", "");
    }
    /* Add card belongs to the mode, not to the resting page: at rest
       there is one button to find, and everything you can change appears
       together once you are in. A adds from inside its drawer and C from
       the tile in the grid, so neither wants this button at all. */
    entryAdd.hidden = !(state.option === "B" && state.editing);
  }

  /* ---------------------------------------------------------------
     Option switching
     --------------------------------------------------------------- */

  function setOption(opt) {
    if (state.editing) exitEdit();
    closeDrawer();
    state.option = opt;
    hint.textContent = HINTS[opt];
    Array.prototype.forEach.call(document.querySelectorAll("[data-ci-option]"), function (b) {
      var on = b.dataset.ciOption === opt;
      b.classList.toggle("tds-segmented-control__item--selected", on);
      b.setAttribute("aria-pressed", String(on));
    });
    render();
  }

  function closeMenus() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-ci-menu-panel]"), function (p) {
      p.hidden = true;
      p.classList.remove("is-up");
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-ci-menu]"), function (b) {
      b.setAttribute("aria-expanded", "false");
    });
  }

  /* ---------------------------------------------------------------
     Wiring
     --------------------------------------------------------------- */

  function wire() {
    document.addEventListener("click", function (e) {
      var t = e.target;

      var opt = t.closest("[data-ci-option]");
      if (opt) { setOption(opt.dataset.ciOption); return; }

      if (t.closest("[data-ci-reset]")) {
        state.order = DEFAULT_ORDER.slice();
        state.sizes = {};
        hideUndo();
        if (state.editing) exitEdit();
        closeDrawer();
        render();
        return;
      }

      /* --- per-card menu --- */
      var menuBtn = t.closest("[data-ci-menu]");
      if (menuBtn) {
        var panel = document.querySelector('[data-ci-menu-panel="' + menuBtn.dataset.ciMenu + '"]');
        var open = panel && panel.hidden === false;
        closeMenus();
        if (panel && !open) {
          panel.hidden = false;
          menuBtn.setAttribute("aria-expanded", "true");
          /* DropdownPanel's own JS flips a portaled panel to fit the
             viewport; this one is positioned in the card, so do the same
             by hand — a card low on the page opened a menu that ran off
             the bottom. */
          var box = panel.getBoundingClientRect();
          if (box.bottom > window.innerHeight - 8) panel.classList.add("is-up");
        }
        return;
      }

      var mv = t.closest("[data-ci-move]");
      if (mv) { closeMenus(); moveCard(mv.dataset.ciMove, Number(mv.dataset.ciDir)); return; }

      var rm = t.closest("[data-ci-remove]");
      if (rm) { closeMenus(); removeCard(rm.dataset.ciRemove); return; }

      var sz = t.closest("[data-ci-size]");
      if (sz) {
        closeMenus();
        setSize(sz.dataset.ciSize, sz.dataset.ciSizeKey);
        if (state.option === "A" && !drawer.hidden) drawRows();
        return;
      }

      /* --- picker --- */
      var addBtn = t.closest("[data-ci-add]");
      if (addBtn) {
        /* Edit mode gets Steep's preview-and-arrows modal; the other two
           share the two-pane picker. */
        if (state.option === "B") openWizard();
        else openPicker(addBtn.dataset.ciAdd);
        return;
      }
      var pick = t.closest("[data-ci-pick]");
      if (pick) { choose(pick.dataset.ciPick); return; }
      if (t.closest("[data-ci-picker-close]")) { closePicker(); return; }

      var step = t.closest("[data-ci-wizard-step]");
      if (step) { stepWizard(Number(step.dataset.ciWizardStep)); return; }

      var group = t.closest("[data-ci-wizard-group]");
      if (group) {
        wizardPick.verb = group.dataset.ciWizardGroup;
        /* A search hit goes straight to its own card; a group row starts
           at the first card in the group. */
        wizardPick.id = group.dataset.ciWizardJump || null;
        drawWizard();
        return;
      }

      var go = t.closest("[data-ci-wizard-go]");
      if (go) { wizardPick.id = go.dataset.ciWizardGo; drawWizardCard(); return; }

      var size = t.closest("[data-ci-wizard-size]");
      if (size) { wizardPick.size = size.dataset.ciWizardSize; drawWizardCard(); return; }

      if (t.closest("[data-ci-wizard-back]")) {
        wizardPick.verb = null;
        drawWizard();
        return;
      }

      if (t.closest("[data-ci-wizard-close]")) { closeWizard(); return; }

      if (t.closest("[data-ci-wizard-add]")) {
        state.sizes[wizardPick.id] = wizardPick.size;
        addCard(wizardPick.id, null);
        closeWizard();
        return;
      }
      if (t.closest("[data-ci-picker-add]")) {
        if (pickerChoice) addCard(pickerChoice, pickerInsertAt);
        closePicker();
        return;
      }

      /* --- option A drawer --- */
      if (t.closest("[data-ci-customize]")) {
        if (state.option === "A") openDrawer();
        else if (state.option === "B") enterEdit();
        return;
      }
      if (t.closest("[data-ci-drawer-close]") || t.closest("[data-ci-drawer-cancel]")) {
        if (state.draft) restore(state.draft);
        state.draft = null;
        closeDrawer();
        return;
      }
      if (t.closest("[data-ci-drawer-save]")) { state.draft = null; closeDrawer(); return; }

      var tog = t.closest("[data-ci-toggle]");
      if (tog) {
        var id = tog.dataset.ciToggle;
        if (state.order.indexOf(id) < 0) state.order.push(id);
        else {
          state.order.splice(state.order.indexOf(id), 1);
          delete state.sizes[id];
        }
        render();
        drawRows();
        return;
      }

      /* --- option B save bar --- */
      if (t.closest("[data-ci-edit-done]")) { exitEdit(); return; }

      /* --- undo --- */
      if (t.closest("[data-ci-undo]")) {
        if (undo) restore(undo.before);
        hideUndo();
        return;
      }

      if (!t.closest(".ci-cardmenu")) closeMenus();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeMenus();
        if (picker && !picker.hidden) closePicker();
        if (wizard && !wizard.hidden) {
          if (wizardPick && wizardPick.verb) { wizardPick.verb = null; drawWizard(); }
          else closeWizard();
        }
        if (drawer && !drawer.hidden) { if (state.draft) restore(state.draft); closeDrawer(); }
      }
      onCardKey(e);
    });

    wizardSearch.addEventListener("input", function () {
      if (!wizardPick.verb) drawWizardGroups();
    });

    drawerList.addEventListener("dragstart", onRowDragStart);
    drawerList.addEventListener("dragover", onRowDragOver);
    drawerList.addEventListener("drop", onRowDrop);
    drawerList.addEventListener("dragend", onRowDragEnd);
    drawerList.addEventListener("keydown", onRowKey);

    grid.addEventListener("dragstart", onDragStart);
    grid.addEventListener("dragover", onDragOver);
    grid.addEventListener("drop", onDrop);
    grid.addEventListener("dragend", onDragEnd);

    /* Option A and B both need an entry point that is not a card. It
       lives beside the briefing rather than in Settings, because 02 §1
       ruled Settings-only "invisible". */
    entryRow = document.createElement("div");
    entryRow.className = "ci-entry-row";

    entryAdd = document.createElement("button");
    entryAdd.type = "button";
    entryAdd.className = "tds-btn tds-btn--secondary tds-btn--md ci-entry-add";
    entryAdd.setAttribute("data-ci-add", "");
    entryAdd.innerHTML =
      '<span class="tds-btn__leading-icon" aria-hidden="true">' + icon(I_PLUS) + "</span>Add card";

    entryBtn = document.createElement("button");
    entryBtn.type = "button";
    entryBtn.setAttribute("data-ci-customize", "");

    entryRow.appendChild(entryAdd);
    entryRow.appendChild(entryBtn);
    /* Under the cards, not above them: both buttons are what you reach
       for once you have looked at your home and decided to change it. */
    grid.parentNode.insertBefore(entryRow, grid.nextSibling);
    drawEntry();

  }

  /* ---------------------------------------------------------------
     Boot
     --------------------------------------------------------------- */

  function boot() {
    grid = document.querySelector("[data-ci-grid]");
    if (!grid) return;
    bar = document.querySelector("[data-ci-bar]");
    hint = document.querySelector("[data-ci-hint]");
    picker = document.getElementById("ci-picker");
    pickerList = document.querySelector("[data-ci-picker-list]");
    previewStage = document.querySelector("[data-ci-preview-stage]");
    previewName = document.querySelector("[data-ci-preview-name]");
    previewDesc = document.querySelector("[data-ci-preview-desc]");
    drawer = document.querySelector("[data-ci-drawer]");
    drawerList = document.querySelector("[data-ci-drawer-list]");
    snack = document.querySelector("[data-ci-snack]");
    snackText = document.querySelector("[data-ci-snack-text]");
    wizard = document.getElementById("ci-wizard");
    wizardRow = document.querySelector("[data-ci-wizard-row]");
    wizardStrip = document.querySelector("[data-ci-wizard-strip]");
    wizardPreview = document.querySelector("[data-ci-wizard-preview]");
    wizardDots = document.querySelector("[data-ci-wizard-dots]");
    wizardName = document.querySelector("[data-ci-wizard-name]");
    wizardSizes = document.querySelector("[data-ci-wizard-sizes]");
    wizardPickPane = document.querySelector("[data-ci-wizard-pick]");
    wizardShowPane = document.querySelector("[data-ci-wizard-show]");
    wizardList = document.querySelector("[data-ci-wizard-list]");
    wizardSearch = document.querySelector("[data-ci-wizard-search]");
    wizardTitle = document.querySelector("[data-ci-wizard-title]");
    wizardAdd = document.querySelector("[data-ci-wizard-add]");

    var help = document.createElement("p");
    help.id = "ci-drag-help";
    help.className = "d1-visually-hidden";
    help.textContent = "Drag to reorder, or use the left and right arrow keys. Delete removes the card.";
    document.body.appendChild(help);

    hint.textContent = HINTS[state.option];
    wire();
    render();

    /* Catches the window resizing and the drawer opening alike. */
    if (window.ResizeObserver) {
      new ResizeObserver(measureGrid).observe(grid);
      /* The stage takes the height the dialog has left over, which is
         only final once the dialog has laid out — measuring at draw time
         alone left the preview a few pixels off centre. */
      new ResizeObserver(scaleWizard).observe(wizardRow);
    } else {
      window.addEventListener("resize", measureGrid);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
