/* Demo 3 — single panel: the result card in the chat (loaded after js/d3-kyb-result-card.js).

   The card is the report's Overview, shown in the chat: a header (business name, verdict
   tag, View report) with the Overview card itself below it (risk score, key findings,
   entity facts beside them). No tabs. View report opens the full report on the right, which has no
   Overview page of its own (js/single-panel.js).

   The Overview is copied from the report view once it has painted, so the card and the
   report read the same data. It is a snapshot: nothing in it is live, and the "+N" tags in
   the entity facts open the report on the section that lists every value. */
(function () {
  "use strict";

  var thread = document.querySelector("[data-d1-thread]");
  if (!thread) return;

  /* ---- Read the report -------------------------------------------------- */

  function readReport() {
    var res = document.querySelector("[data-d3-kyb-resume]");
    if (!res) return null;
    var tag = res.querySelector(".d3-workspace__biz .d1-tag");
    var panel = res.querySelector('[data-d3-kyb-panel="findings"]');
    var hero = panel && panel.querySelector(".d3h-card--hero");
    if (!tag || !hero || !hero.querySelector(".d3h-bullets li")) return null;
    if (!tag.textContent.trim() || /verifying/i.test(tag.textContent)) return null;
    if (panel.dataset.kfState && panel.dataset.kfState !== "ready") return null;
    return {
      tagClass: String(tag.className).replace(/.*d1-tag--/, "d1-tag d1-tag--").split(" ").slice(0, 2).join(" "),
      tagText: tag.textContent.trim(),
      hero: hero
    };
  }

  /* A copy of the Overview card with its own ids, so nothing in the page answers to two elements. */
  function copyOverview(hero) {
    var copy = hero.cloneNode(true);
    /* The gauge animates up to its score; a copy taken mid-animation would freeze there.
       Empty it and let the gauge component draw it again once it is in the card. */
    Array.prototype.forEach.call(copy.querySelectorAll(".d3h-hero__gauge"), function (g) {
      g.innerHTML = "";
    });
    var ids = {};
    Array.prototype.forEach.call(copy.querySelectorAll("[id]"), function (el) {
      ids[el.id] = el.id + "-sp";
      el.id = el.id + "-sp";
    });
    if (Object.keys(ids).length) {
      Array.prototype.forEach.call(copy.querySelectorAll("*"), function (el) {
        Array.prototype.forEach.call(el.attributes, function (a) {
          var v = a.value;
          Object.keys(ids).forEach(function (id) {
            v = v.split("url(#" + id + ")").join("url(#" + ids[id] + ")");
            if (v === "#" + id) v = "#" + ids[id];
          });
          if (v !== a.value) el.setAttribute(a.name, v);
        });
      });
    }
    var wrap = document.createElement("div");
    wrap.className = "sp-ov d3-rp d3-rp--summary";
    var panel = document.createElement("div");
    panel.className = "kyb-panel";
    var page = document.createElement("div");
    page.className = "kyb-summary-page";
    page.appendChild(copy);
    panel.appendChild(page);
    wrap.appendChild(panel);
    return wrap;
  }

  /* ---- Build ------------------------------------------------------------ */

  function build(card, data) {
    var host = card.querySelector(".d1-report-ready__card") || card;
    var name = host.querySelector(".d1-report-ready__name");
    var meta = host.querySelector(".d1-report-ready__meta");
    var view = host.querySelector(":scope > [data-d3-report-open]");

    var head = document.createElement("div");
    head.className = "sp-rc__head";
    host.insertBefore(head, meta || host.firstChild);

    /* The verdict sits beside the business name. */
    if (name) {
      var title = document.createElement("div");
      title.className = "sp-rc__title";
      name.parentNode.insertBefore(title, name);
      title.appendChild(name);
      var tag = document.createElement("span");
      tag.className = data.tagClass;
      tag.textContent = data.tagText;
      title.appendChild(tag);
    }
    if (meta) head.appendChild(meta);
    if (view) {
      view.innerHTML =
        '<span class="sp-rc__lbl sp-rc__lbl--view">View report <svg class="sp-rc__arrow" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
        '<span class="sp-rc__lbl sp-rc__lbl--viewing">Viewing</span>';
      head.appendChild(view);
    }

    var overview = copyOverview(data.hero);
    host.appendChild(accordion(card, overview));
    if (window.ScoreGauge) window.ScoreGauge.renderAll(overview);
    var tone = (String(data.hero.className).match(/d3h-card--tone-(\w+)/) || [])[1] || "positive";
    card.setAttribute("data-sp-tone", tone);
    card.classList.add("sp-rc-card");
    syncCard(card);
  }

  /* ---- Accordion --------------------------------------------------------

     The summary in the chat is always collapsible, under a "Verification summary" row. It is
     open while the chat has the canvas (full view) and folds when a report opens beside it,
     where it would only repeat the report's Overview (height and fade animate, CSS only).
     It opens again by itself when the chat is full view again (maximized, or the report tab
     closed). A hand toggle is kept until the report panel opens or closes. */

  var shell = document.querySelector(".d1-shell");
  var uid = 0;

  function accordion(card, overview) {
    var id = "sp-acc-" + (uid += 1);
    var acc = document.createElement("div");
    acc.className = "sp-acc";
    acc.innerHTML =
      '<div class="sp-acc__bar"><div class="sp-acc__bar-in">' +
      '<div role="button" tabindex="0" class="sp-acc__btn" aria-expanded="true" aria-controls="' + id + '">' +
      '<span class="sp-acc__label">Verification summary</span>' +
      '<svg class="sp-acc__caret" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
      '<path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      "</div></div></div>" +
      '<div class="sp-acc__panel" id="' + id + '"><div class="sp-acc__panel-in"></div></div>';
    acc.querySelector(".sp-acc__panel-in").appendChild(overview);
    return acc;
  }

  function reportOpen() {
    return !!shell && shell.hasAttribute("data-sp-split") && shell.getAttribute("data-d3-chat-size") !== "full";
  }

  function syncCard(card) {
    var open = reportOpen();
    var user = card.getAttribute("data-sp-user"); /* "open" | "closed" | null */
    /* Report open: folded unless opened by hand. No report beside the chat: open unless
       closed by hand. Either way the row is always there. */
    var folded = open ? user !== "open" : user === "closed";
    card.classList.toggle("sp-acc-on", open);
    card.classList.toggle("sp-acc-folded", folded);
    var btn = card.querySelector(".sp-acc__btn");
    if (btn) btn.setAttribute("aria-expanded", folded ? "false" : "true");
    var panel = card.querySelector(".sp-acc__panel");
    if (panel) {
      if (folded) panel.setAttribute("inert", "");
      else panel.removeAttribute("inert");
    }
  }

  var wasOpen = false;
  function syncAll() {
    var open = reportOpen();
    var cards = thread.querySelectorAll(".sp-rc-card");
    if (open !== wasOpen) {
      wasOpen = open;
      Array.prototype.forEach.call(cards, function (c) { c.removeAttribute("data-sp-user"); });
    }
    Array.prototype.forEach.call(cards, syncCard);
  }

  if (shell) {
    new MutationObserver(syncAll).observe(shell, {
      attributes: true,
      attributeFilter: ["data-sp-split", "data-d3-chat-size"]
    });
  }

  /* The row is a div[role=button], not a <button>: Demo 3 treats every <button> inside the
     report card as "View" and would open the report when the summary is toggled. */
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    var btn = event.target.closest && event.target.closest(".sp-acc__btn");
    if (!btn) return;
    event.preventDefault();
    btn.click();
  });

  document.addEventListener("click", function (event) {
    var btn = event.target.closest && event.target.closest(".sp-acc__btn");
    if (!btn) return;
    var card = btn.closest(".sp-rc-card");
    if (!card) return;
    var folded = card.classList.contains("sp-acc-folded");
    card.setAttribute("data-sp-user", folded ? "open" : "closed");
    syncCard(card);
  });

  function enhance(node) {
    if (!node.querySelector) return;
    var card = node.matches && node.matches(".d1-report-ready") ? node : node.querySelector(".d1-report-ready");
    if (!card || card.hasAttribute("data-sp-rc")) return;
    card.setAttribute("data-sp-rc", "");
    if (card.querySelector(".sp-ov")) return; /* restored from history */
    if (card.parentNode && card.parentNode.hasAttribute("data-d3-pending-msg")) return; /* "in progress" keeps its own card */
    var tries = 0;
    (function fill() {
      var data = readReport();
      if (!data && tries < 30) {
        tries += 1;
        window.setTimeout(fill, 300);
        return;
      }
      if (data) build(card, data);
    })();
  }

  new MutationObserver(function (list) {
    list.forEach(function (m) {
      Array.prototype.forEach.call(m.addedNodes, function (n) {
        if (n.nodeType === 1) enhance(n);
      });
    });
  }).observe(thread, { childList: true });

  /* "+N" on the copied facts: the report must be open before its handler scrolls to the
     section, so open it first (the handler itself runs right after, on the same click). */
  document.addEventListener(
    "click",
    function (event) {
      var tag = event.target.closest && event.target.closest(".sp-ov [data-d3-more]");
      if (!tag) return;
      var card = tag.closest(".sp-rc-card");
      var view = card && card.querySelector(".d1-report-ready__card [data-d3-report-open]");
      if (view) view.click();
    },
    true
  );

  Array.prototype.forEach.call(thread.querySelectorAll(".d1-report-ready"), enhance);
})();
