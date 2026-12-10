/* Demo 3 — Home card states.
   Page chrome: clones the three card templates into one row per state.

   setCardState() below is the part meant to be copied into the product.
   Everything else here exists to build the page. */

(function () {
  "use strict";

  var CARDS = ["insight", "summary", "activity"];

  var STATES = [
    { key: "ready", title: "Loaded" },
    { key: "loading", title: "Loading" },
    { key: "empty", title: "No data" },
    { key: "error", title: "Error" }
  ];

  /* The labels a screen reader hears when a card changes state. */
  var NAMES = {
    insight: "Insight",
    summary: "Verification Summary",
    activity: "Recent Transactions"
  };

  /* ---------------------------------------------------------------
     The product-side helper. One attribute drives the CSS; aria-busy
     and the live region are the only extras.
     --------------------------------------------------------------- */
  function setCardState(card, state) {
    card.dataset.d1CardState = state;

    if (state === "loading") {
      card.setAttribute("aria-busy", "true");
    } else {
      card.removeAttribute("aria-busy");
    }

    var live = card.querySelector("[data-d1-card-live]");
    if (!live) return;

    var name = NAMES[card.dataset.d1Card] || "Card";
    live.textContent =
      state === "loading" ? "Loading " + name + "…" :
      state === "empty" ? name + ": no data to show." :
      state === "error" ? name + " is unavailable." :
      name + " updated.";
  }

  /* ---------------------------------------------------------------
     Page build
     --------------------------------------------------------------- */

  function cloneCard(name, state) {
    var tpl = document.querySelector('[data-pg-template="' + name + '"]');
    var card = tpl.content.firstElementChild.cloneNode(true);
    setCardState(card, state);

    /* Reference copies. Their live regions are silenced so four rows do
       not all announce themselves at load. No state offers a control:
       a backend failure is not something the reader can act on. */
    card.querySelectorAll("[role='status']").forEach(function (el) {
      el.removeAttribute("role");
    });
    var live = card.querySelector("[data-d1-card-live]");
    if (live) live.remove();
    card.querySelectorAll(".d1-brief__go").forEach(function (el) {
      el.setAttribute("tabindex", "-1");
    });

    return card;
  }

  function buildMatrix() {
    var host = document.querySelector("[data-pg-matrix]");

    STATES.forEach(function (state) {
      var section = document.createElement("section");

      var title = document.createElement("h2");
      title.className = "pg-label";
      title.textContent = state.title;
      section.appendChild(title);

      var row = document.createElement("div");
      row.className = "pg-cards";
      CARDS.forEach(function (name) {
        row.appendChild(cloneCard(name, state.key));
      });
      section.appendChild(row);

      if (state.note) {
        var note = document.createElement("p");
        note.className = "pg-note";
        note.textContent = state.note;
        section.appendChild(note);
      }

      host.appendChild(section);
    });

    return host;
  }

  document.addEventListener("DOMContentLoaded", function () {
    buildMatrix();
  });
})();
