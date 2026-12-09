/* Demo 3 — single panel, option 3: the result card in the chat (loaded after js/single-panel.js).

   A finished run ends with one compact card (Figma "Verification result card"): business
   name, verdict tag, "Business Verification Report is ready", and a View button. There is no
   summary or Overview in the chat. View opens the report on the right (js/single-panel.js
   handles the split) and the button reads "Viewing" (js/report-tabs.js toggles .is-viewing).
   The card is Demo 3's own report-ready card, restyled; its View button keeps
   data-d3-report-open so every Demo 3 listener keeps working. */
(function () {
  "use strict";

  var thread = document.querySelector("[data-d1-thread]");
  if (!thread) return;

  function verdictTag(card) {
    var t = card.querySelector(".d3-rc__verdict .d1-tag");
    if (!t) {
      var res = document.querySelector("[data-d3-kyb-resume]");
      t = res && res.querySelector(".d3-workspace__biz .d1-tag");
    }
    if (!t || !t.textContent.trim() || /verifying/i.test(t.textContent)) return null;
    return t;
  }

  function build(card, src) {
    var host = card.querySelector(".d1-report-ready__card") || card;
    var name = host.querySelector(".d1-report-ready__name");
    var view = host.querySelector(":scope > [data-d3-report-open]");
    if (!name || !view) return;

    var entity = document.createElement("div");
    entity.className = "sp3__entity";
    var title = document.createElement("div");
    title.className = "sp3__title";
    name.parentNode.insertBefore(entity, name);
    entity.appendChild(title);
    title.appendChild(name);
    var tag = document.createElement("span");
    tag.className = String(src.className);
    tag.textContent = src.textContent.trim();
    title.appendChild(tag);
    var sub = document.createElement("p");
    sub.className = "sp3__sub";
    sub.textContent = "Business Verification Report is ready";
    entity.appendChild(sub);
    host.insertBefore(entity, host.firstChild);

    /* Arrow only, and it never changes: the card reads the same whether the report is
       closed, opening or on screen. */
    view.innerHTML =
      '<svg class="sp3__arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' +
      '<path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    view.setAttribute("aria-label", "View report");
    host.appendChild(view);
    card.classList.add("sp3");
  }

  /* The whole card is the target: a click anywhere on it is a click on its View button. */
  thread.addEventListener("click", function (event) {
    var card = event.target.closest && event.target.closest(".d1-report-ready.sp3");
    if (!card || event.target.closest("button, a")) return;
    var btn = card.querySelector("[data-d3-report-open]");
    if (btn) btn.click();
  });

  /* A finished run opens the report by itself. The card eases in, rests for a beat with a
     soft highlight (it is about to be used), then the report slides in. Skipped if the
     person already opened it, or the card was removed. */
  var SETTLE_MS = 900;
  var OPEN_MS = 1700;
  function autoOpen(card) {
    function live() {
      var btn = card.querySelector("[data-d3-report-open]");
      return btn && document.contains(card) && !card.hasAttribute("data-sp3-opened") ? btn : null;
    }
    card.addEventListener("click", function () { card.setAttribute("data-sp3-opened", ""); card.classList.remove("is-opening"); });
    window.setTimeout(function () { if (live()) card.classList.add("is-opening"); }, SETTLE_MS);
    window.setTimeout(function () {
      var btn = live();
      if (!btn) return;
      card.classList.remove("is-opening");
      btn.click();
    }, OPEN_MS);
  }

  function enhance(node) {
    if (!node.querySelector) return;
    var card = node.matches && node.matches(".d1-report-ready") ? node : node.querySelector(".d1-report-ready");
    if (!card || card.hasAttribute("data-sp3")) return;
    card.setAttribute("data-sp3", "");
    if (card.classList.contains("sp3")) return;
    if (card.parentNode && card.parentNode.hasAttribute("data-d3-pending-msg")) return; /* "in progress" keeps its own card */
    var tries = 0;
    (function fill() {
      var src = verdictTag(card);
      if (!src && tries < 30) {
        tries += 1;
        window.setTimeout(fill, 300);
        return;
      }
      if (src) {
        build(card, src);
        autoOpen(card);
      }
    })();
  }

  new MutationObserver(function (list) {
    list.forEach(function (m) {
      Array.prototype.forEach.call(m.addedNodes, function (n) {
        if (n.nodeType === 1) enhance(n);
      });
    });
  }).observe(thread, { childList: true });

  Array.prototype.forEach.call(thread.querySelectorAll(".d1-report-ready"), enhance);
})();
