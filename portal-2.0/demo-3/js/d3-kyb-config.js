/* Demo 3 — Settings → Configuration.

   One place to choose how KYB verifications run: the package, whether to use
   Business Finder, and the add-ons that package offers. Saved (in this browser),
   the choices are used for every verification, so TruAI and the manual search
   no longer ask them one by one — they show the saved setup in a single line
   with an Edit button.

   The product list is built to grow (KYB now; KYC and more packages later). */
(function () {
  "use strict";

  var host = document.querySelector("[data-d3-config]");
  var S = window.D3KybSession;
  if (!host || !S) return;

  var PRODUCTS = [{ id: "kyb", label: "KYB" }];
  var product = "kyb";
  var draft = null; // { package, country, finder, addons }
  var touched = false; // add-ons changed by hand in this draft
  var locked = false; // a saved configuration is shown read-only until Edit

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadDraft() {
    var cfg = S.savedConfig();
    touched = !!cfg;
    draft = cfg
      ? { package: cfg.package, country: S.savedCountry(), finder: true, addons: cfg.addons.slice() }
      : { package: "insights", country: S.savedCountry(), finder: true, addons: S.defaultAddons ? S.defaultAddons("insights") : [] };
  }

  function offered() {
    return S.addonsFor(draft.package);
  }

  function prune() {
    var ids = offered().map(function (a) { return a.id; });
    draft.addons = draft.addons.filter(function (id) { return ids.indexOf(id) !== -1; });
  }

  function countrySelect() {
    var cur = S.country(draft.country) || S.countries[0];
    var items = S.countries
      .map(function (c) {
        return '<div class="tds-action-list-item' + (c.cc === cur.cc ? " tds-action-list-item--selected" : "") + '" role="option" data-value="' + esc(c.name) + '" data-country-code="' + c.cc + '">' +
          '<span class="tds-action-list-item__leading-visual" aria-hidden="true"><span class="fi fi-' + c.cc + '"></span></span>' +
          '<span class="tds-action-list-item__label">' + esc(c.name) + "</span></div>";
      })
      .join("");
    return (
      '<div class="tds-select tds-select--interactive d3-cfg__country" data-menu-type="flag" data-d3-cfg-country>' +
      '<button type="button" class="tds-select__trigger tds-select__trigger--lg" aria-haspopup="listbox" aria-expanded="false" aria-label="Country, ' + esc(cur.name) + '">' +
      '<span class="tds-select__country-flag" aria-hidden="true"><span class="fi fi-' + cur.cc + '"></span></span>' +
      '<span class="tds-select__value">' + esc(cur.name) + "</span>" +
      '<span class="tds-select__trailing-group"><span class="tds-caret tds-caret--default" aria-hidden="true"><svg viewBox="0 0 8 11" fill="currentColor"><path d="M4 0l3.5 4h-7L4 0z"/><path d="M4 11L.5 7h7L4 11z"/></svg></span></span></button>' +
      '<div class="tds-select__menu" role="listbox" aria-label="Country" hidden><div class="tds-dropdown-panel">' + items + "</div></div></div>"
    );
  }

  var LEVEL_NOTE = {
    essentials: "Existence & BRN",
    insights: "First-level UBO & directors",
    complete: "Deep hierarchy & multi-tier traversal"
  };

  function packageCards() {
    return S.packages
      .map(function (p) {
        var on = p.id === draft.package;
        return (
          '<div class="tds-radio-card' + (on ? " tds-radio-card--selected" : "") + '" role="radio" tabindex="0" aria-checked="' + (on ? "true" : "false") + '" data-d3-cfg-package="' + p.id + '">' +
          '<input type="radio" class="tds-radio" name="d3-cfg-package" tabindex="-1"' + (on ? " checked" : "") + ' aria-hidden="true">' +
          '<span class="tds-radio-card__content">' +
          '<span class="tds-radio-card__label-row"><span class="tds-radio-card__label">' + esc(p.name) + "</span>" +
          (p.recommended ? ' <span class="tds-tag tds-tag--sm tds-tag--positive">Default</span>' : "") + "</span>" +
          '<span class="tds-radio-card__description">' + esc(S.levelNote(p.id) || p.tagline) + "</span>" +
          "</span></div>"
        );
      })
      .join("");
  }

  function checkRow(a) {
    var on = draft.addons.indexOf(a.id) !== -1;
    return (
      '<label class="d3-cfg__check">' +
      '<input type="checkbox" class="tds-checkbox" data-d3-cfg-addon="' + a.id + '"' + (on ? " checked" : "") + ">" +
      '<span class="d3-cfg__check-text"><span class="d3-cfg__check-name">' + esc(a.name) + "</span>" +
      (a.note ? '<span class="d3-cfg__check-note">' + esc(a.note) + "</span>" : "") + "</span></label>"
    );
  }

  function addonRows() {
    var list = offered();
    if (!list.length) {
      return '<p class="d3-cfg__empty">' + esc(S.package(draft.package).name) + " has no add-ons.</p>";
    }
    return list.map(checkRow).join("");
  }

  function sameAsSaved(saved) {
    return saved.package === draft.package && saved.country === draft.country && saved.finder === draft.finder &&
      JSON.stringify(saved.addons.slice().sort()) === JSON.stringify(draft.addons.slice().sort());
  }

  function summary() {
    var pk = S.package(draft.package);
    var parts = [S.country(draft.country).name, pk.name, draft.finder ? "Business Finder" : "Manual entry"];
    parts.push(draft.addons.length ? draft.addons.map(function (id) { return S.addon(id).short; }).join(" + ") : "No add-ons");
    return parts.join(" · ");
  }

  function render() {
    var saved = S.savedConfig();
    var tabs = PRODUCTS.map(function (p) {
      return '<button type="button" class="d3-cfg__tab' + (p.id === product ? " is-active" : "") + '" role="tab" aria-selected="' + (p.id === product ? "true" : "false") + '">' + esc(p.label) + "</button>";
    }).join("");

    host.innerHTML =
      '<div class="d3-cfg">' +
      '<header class="d3-cfg__head"><h1 class="d3-cfg__title">Configuration</h1>' +
      '<p class="d3-cfg__sub">Choose how verifications run. Once saved, TruAI and the search use this setup and stop asking step by step.</p></header>' +
      '<div class="d3-cfg__tabs" role="tablist" aria-label="Product">' + tabs + "</div>" +
      '<section class="d3-cfg__card' + (locked ? " is-locked" : "") + '" aria-label="KYB configuration">' +
      '<div class="d3-cfg__block"><h2 class="d3-cfg__h">Country</h2>' +
      '<p class="d3-cfg__hint">Where the businesses you verify are registered. The search starts here.</p>' +
      countrySelect() + "</div>" +
      '<hr class="d3-cfg__rule">' +
      '<div class="d3-cfg__block"><h2 class="d3-cfg__h">Select Verification Level</h2>' +
      '<p class="d3-cfg__hint">How deep every KYB verification goes.</p>' +
      '<div class="d3-cfg__cards" role="radiogroup" aria-label="Product">' + packageCards() + "</div></div>" +
      '<hr class="d3-cfg__rule">' +
      '<div class="d3-cfg__block"><h2 class="d3-cfg__h">Add-ons</h2>' +
      '<p class="d3-cfg__hint">Offered add-ons depend on the verification level.</p>' +
      '<div class="d3-cfg__checks">' + addonRows() + "</div></div>" +
      '<div class="d3-cfg__foot"><span class="d3-cfg__status"><b>' + (locked ? "Saved" : saved ? "Editing" : "Not saved") + "</b>" +
      '<span class="d3-cfg__summary">' + esc(summary()) + "</span></span>" +
      '<span class="d3-cfg__actions">' +
      (locked
        ? '<button type="button" class="tds-btn tds-btn--md tds-btn--secondary" data-d3-cfg-edit>Edit</button>'
        : '<button type="button" class="tds-btn tds-btn--md tds-btn--primary" data-d3-cfg-save>Save configuration</button>' +
          (saved
            ? '<button type="button" class="tds-btn tds-btn--md tds-btn--invisible" data-d3-cfg-cancel>Cancel</button>' +
              '<button type="button" class="tds-btn tds-btn--md tds-btn--invisible" data-d3-cfg-clear>Clear saved configuration</button>'
            : "")) +
      "</span></div>" +
      "</section></div>";
    if (window.TdsInteractiveSelect) window.TdsInteractiveSelect.init(host);
    if (locked) {
      Array.prototype.forEach.call(host.querySelectorAll(".d3-cfg__card input"), function (i) { i.disabled = true; });
    }
  }

  function save() {
    prune();
    S.saveConfig({ package: draft.package, country: draft.country, finder: draft.finder, addons: draft.addons });
    /* The next verification starts from this. */
    S.reset("config");
    S.set({ country: draft.country }, "config");
    locked = true;
    render();
    document.dispatchEvent(new CustomEvent("d3-kyb:config-change"));
  }

  host.addEventListener("click", function (event) {
    var t = event.target;
    if (!t.closest) return;
    if (locked && (t.closest("[data-d3-cfg-package]") || t.closest("[data-d3-cfg-finder]") || t.closest("input[data-d3-cfg-addon]"))) return;
    var card = t.closest("[data-d3-cfg-package]");
    if (card) {
      draft.package = card.getAttribute("data-d3-cfg-package");
      if (!touched) draft.addons = S.defaultAddons ? S.defaultAddons(draft.package) : [];
      prune();
      render();
      return;
    }
    if (t.closest("[data-d3-cfg-finder]")) {
      draft.finder = !draft.finder;
      render();
      return;
    }
    var add = t.closest("input[data-d3-cfg-addon]");
    if (add) {
      var id = add.getAttribute("data-d3-cfg-addon");
      touched = true;
      draft.addons = draft.addons.filter(function (x) { return x !== id; });
      if (add.checked) draft.addons.push(id);
      render();
      return;
    }
    if (t.closest("[data-d3-cfg-save]")) {
      save();
      return;
    }
    if (t.closest("[data-d3-cfg-edit]")) {
      locked = false;
      render();
      return;
    }
    if (t.closest("[data-d3-cfg-clear]")) {
      S.clearConfig();
      S.reset("config");
      loadDraft();
      S.set({ country: draft.country }, "config");
      locked = false;
      render();
      document.dispatchEvent(new CustomEvent("d3-kyb:config-change"));
      return;
    }
    if (t.closest("[data-d3-cfg-cancel]")) {
      loadDraft();
      locked = true;
      render();
    }
  });

  host.addEventListener("tds-select:change", function (event) {
    var item = event.detail && event.detail.item;
    if (!item || locked || !event.target.closest("[data-d3-cfg-country]")) return;
    draft.country = item.getAttribute("data-country-code");
    S.saveCountry(draft.country);
    S.set({ country: draft.country }, "config");
    render();
  });

  host.addEventListener("keydown", function (event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    var t = event.target;
    if (t.closest && (t.closest("[data-d3-cfg-package]") || t.closest("[data-d3-cfg-finder]"))) {
      event.preventDefault();
      t.click();
    }
  });

  function open() {
    loadDraft();
    locked = !!S.savedConfig();
    render();
  }

  /* ---- the manual search form: show the saved setup as one line + Edit ---- */
  var editing = false;

  /* The level this account starts from: the saved configuration, else the one
     the product marks Default. */
  function defaultLevel() {
    var saved = S.savedConfig();
    if (saved) return saved.package;
    var rec = S.packages.filter(function (p) { return p.recommended; })[0];
    return rec ? rec.id : S.packages[0].id;
  }

  /* Whether what the form will run is still the default setup, level and
     package both. Edited and left unsaved, it is applied, not default. */
  function onDefaults() {
    var id = S.get().package;
    if (id !== defaultLevel()) return false;
    var P = window.D3KybPackage;
    return !P || P.subAccount(id) === P.subDefault(id);
  }

  /* The manual form starts with the default configuration (package + sub-account) already
     chosen, as one line with Edit. Edit opens the choices; Done folds them back. */
  function syncSaved() {
    var line = document.querySelector("[data-d3-kyb-saved]");
    var prefill = document.getElementById("vb-prefill");
    if (!line || !prefill) return;
    line.hidden = editing;
    prefill.classList.toggle("vb-prefill--saved", !editing);
    var text = line.querySelector("[data-d3-saved-text]");
    var label = line.querySelector("[data-d3-saved-label]");
    var P = window.D3KybPackage;
    var id = S.get().package;
    if (text) text.textContent = S.package(id).name + (P ? " · " + P.subAccount(id) : "");
    if (label) label.textContent = onDefaults() ? "Default configuration" : "Applied configuration";
  }

  document.addEventListener("click", function (event) {
    var t = event.target.closest && event.target.closest("[data-d3-saved-edit], [data-d3-saved-done]");
    if (!t) return;
    editing = t.hasAttribute("data-d3-saved-edit");
    syncSaved();
  });
  document.addEventListener("d3-kyb:subaccount-change", syncSaved);

  /* A fresh verification (New verification, a new saved setup) goes back to the line. */
  document.addEventListener("d3-kyb:session-change", function (event) {
    var src = (event.detail && event.detail.source) || "";
    if (src === "reset" || src === "config") editing = false;
    syncSaved();
  });
  document.addEventListener("d3-kyb:config-change", function () { editing = false; syncSaved(); });

  window.D3Config = { open: open };
  loadDraft();
  locked = !!S.savedConfig();
  render();
  syncSaved();
  /* A saved country is where the search starts. */
  S.set({ country: S.savedCountry() }, "config");
})();
