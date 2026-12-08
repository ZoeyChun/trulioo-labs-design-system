/* Demo 3 — hybrid variants (2, 3, 4). Loaded after single-panel.js.

   The chat stays one canvas. A finished verification shows a compact copy of the full report
   in the chat (same tabs, each tab's content cut down), and the full report opens in a panel
   on the right. The three variants differ in how the two work together:
     2  Linked views   split view. "Open full report" shows the same tab in the panel and the
                       two stay in step: change the tab in either and the other follows.
                       One tab per report across the top of the panel.
                       The compact tabs are cropped with a fade.
     3  Key facts      split view. Each compact tab holds only the high-level facts and ends in a
                       prominent "Open full report" button; any section also opens that tab in
                       the panel. No syncing. An index (dropdown, prev / next) moves between reports.
     4  Slide-over     the full report slides over the chat. The compact report is a small window
                       that scrolls inside, can be collapsed to one line (many reports pile up), and
                       every report is pinned as a chip under the chat header.

   One conversation can hold several reports. They are the report cards Demo 3 already adds to
   the thread (data-d3-report-open remembers what each opens); the compact copies are snapshots
   of the report's own panels taken when it is ready. */
(function () {
  "use strict";

  var SP = window.SP;
  var VARIANT = document.documentElement.getAttribute("data-sp-variant") || "2";
  var shell = document.querySelector(".d1-shell");
  var pane = document.querySelector("[data-d3-chat-pane]");
  var canvas = pane && pane.parentNode;
  if (!SP || !shell || !pane || !canvas) return;

  var thread = SP.thread;
  var ws = SP.ws;
  var activeRid = "";
  var isOpen = false;

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ---- Side panel ------------------------------------------------------- */

  var side = document.createElement("aside");
  side.className = "sp-side";
  side.setAttribute("data-sp-side", "");
  side.setAttribute("aria-label", "Full report");
  side.hidden = true;
  side.innerHTML =
    '<div class="sp-side__head">' +
    '<div class="sp-side__nav" data-sp-nav></div>' +
    '<button type="button" class="tds-icon-btn tds-icon-btn--sm tds-icon-btn--invisible tds-icon-btn--circular sp-side__close" aria-label="Close full report" data-sp-close>' +
    '<i class="fa-solid fa-xmark" aria-hidden="true"></i></button>' +
    "</div>" +
    '<div class="sp-side__body" data-sp-body></div>';
  pane.insertAdjacentElement("afterend", side);

  var nav = side.querySelector("[data-sp-nav]");
  var body = side.querySelector("[data-sp-body]");

  var scrim = null;
  if (VARIANT === "4") {
    scrim = document.createElement("div");
    scrim.className = "sp-scrim";
    scrim.hidden = true;
    canvas.appendChild(scrim);
    scrim.addEventListener("click", function () { setOpen(false); });
  }

  window.SPSide = { body: body, open: function () { setOpen(true); }, close: function () { setOpen(false); } };
  SP.place(); /* the report may already be waiting */

  function setOpen(open) {
    if (open === isOpen) return;
    isOpen = open;
    side.hidden = !open;
    if (scrim) scrim.hidden = !open;
    shell.setAttribute("data-sp-panel", open ? "open" : "closed");
    renderNav();
    if (typeof markLive === "function") markLive();
    /* Maps and charts in the report size themselves once the panel has a width. */
    [60, 260, 520].forEach(function (ms) {
      window.setTimeout(function () { window.dispatchEvent(new Event("resize")); }, ms);
    });
  }
  shell.setAttribute("data-sp-panel", "closed");

  side.querySelector("[data-sp-close]").addEventListener("click", function () { setOpen(false); });

  /* ---- Reports in this conversation (read from the cards in the thread) -- */

  function text(root, sel) {
    var el = root && root.querySelector(sel);
    return el ? el.textContent.replace(/\s+/g, " ").trim() : "";
  }

  function reports() {
    var list = [];
    Array.prototype.forEach.call(thread.querySelectorAll(".d1-report-ready [data-d3-report-open]"), function (btn) {
      var card = btn.closest(".d1-report-ready");
      var block = btn.closest(".d1-block") || card;
      var status = text(block, "[data-d1-report-tag]") || text(card, ".d3-rc__verdict .d1-tag") || "Verified";
      list.push({
        rid: btn.getAttribute("data-d3-report-open"),
        name: text(card, "[data-d1-report-ready-name]") || text(block, "[data-d1-co]") || "Report",
        reg: text(card, "[data-d1-report-ready-reg]"),
        status: status,
        bad: /not verified|flagged|review/i.test(status),
        score: text(card, ".d3-rc__score-num"),
        label: text(card, ".d3-rc__score-label"),
        btn: btn,
        block: block
      });
    });
    /* The same business can be verified twice in one chat: tell the copies apart. */
    var seen = {};
    list.forEach(function (r) {
      seen[r.name] = (seen[r.name] || 0) + 1;
      r.n = seen[r.name];
    });
    list.forEach(function (r) {
      if (seen[r.name] > 1) r.name = r.name + " (" + r.n + ")";
    });
    return list;
  }

  function indexOfActive(list) {
    for (var i = 0; i < list.length; i++) if (list[i].rid === activeRid) return i;
    return list.length ? list.length - 1 : -1;
  }

  function show(rid) {
    var r = reports().filter(function (x) { return x.rid === rid; })[0];
    if (!r) return;
    activeRid = rid;
    setOpen(true);
    /* Demo 3's own handler brings that report into the workspace. */
    r.btn.click();
    renderNav();
  }

  /* ---- Navigators ------------------------------------------------------- */

  function dot(r) {
    return '<span class="sp-dot' + (r.bad ? " sp-dot--bad" : "") + '" aria-hidden="true"></span>';
  }

  function tag(r) {
    return '<span class="d1-tag ' + (r.bad ? "d1-tag--negative" : "d1-tag--positive") + '">' + esc(r.status) + "</span>";
  }

  function renderTabs(list, at) {
    nav.innerHTML =
      '<div class="sp-tabs" role="tablist" aria-label="Reports in this chat">' +
      list.map(function (r, i) {
        return (
          '<button type="button" role="tab" class="sp-tabs__tab' + (i === at ? " is-on" : "") + '" aria-selected="' + (i === at) + '" data-sp-rid="' + esc(r.rid) + '" title="' + esc(r.name) + '">' +
          dot(r) + '<span class="sp-tabs__name">' + esc(r.name) + "</span></button>"
        );
      }).join("") +
      "</div>";
  }

  var menuOpen = false;

  function renderIndex(list, at) {
    var r = list[at];
    nav.innerHTML =
      '<div class="sp-index">' +
      '<button type="button" class="sp-index__current" aria-haspopup="listbox" aria-expanded="' + menuOpen + '" data-sp-index-toggle>' +
      '<span class="sp-index__count">Report ' + (at + 1) + " of " + list.length + "</span>" +
      '<b class="sp-index__name">' + esc(r.name) + "</b>" + tag(r) +
      '<i class="fa-solid fa-chevron-down sp-index__caret" aria-hidden="true"></i></button>' +
      '<div class="sp-index__pager">' +
      '<button type="button" class="tds-icon-btn tds-icon-btn--sm tds-icon-btn--invisible tds-icon-btn--circular" aria-label="Previous report" data-sp-step="-1"' + (at <= 0 ? " disabled" : "") + '><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>' +
      '<button type="button" class="tds-icon-btn tds-icon-btn--sm tds-icon-btn--invisible tds-icon-btn--circular" aria-label="Next report" data-sp-step="1"' + (at >= list.length - 1 ? " disabled" : "") + '><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>' +
      "</div>" +
      '<div class="sp-index__menu" role="listbox" aria-label="Reports in this chat"' + (menuOpen ? "" : " hidden") + ">" +
      '<p class="sp-index__title">Reports in this chat</p>' +
      list.map(function (x, i) {
        return (
          '<button type="button" role="option" class="sp-index__item' + (i === at ? " is-on" : "") + '" aria-selected="' + (i === at) + '" data-sp-rid="' + esc(x.rid) + '">' +
          '<span class="sp-index__num">' + (i + 1) + "</span>" +
          '<span class="sp-index__main"><b>' + esc(x.name) + "</b>" + (x.reg ? "<small>" + esc(x.reg) + "</small>" : "") + "</span>" +
          tag(x) +
          (x.score ? '<span class="sp-index__score">' + esc(x.score) + "</span>" : "") +
          "</button>"
        );
      }).join("") +
      "</div></div>";
  }

  function renderPager(list, at) {
    var r = list[at];
    nav.innerHTML =
      '<div class="sp-pager">' +
      '<span class="sp-pager__kicker">Full report</span>' +
      '<b class="sp-pager__name">' + esc(r.name) + "</b>" + tag(r) +
      '<span class="sp-pager__steps">' +
      '<button type="button" class="tds-icon-btn tds-icon-btn--sm tds-icon-btn--invisible tds-icon-btn--circular" aria-label="Previous report" data-sp-step="-1"' + (at <= 0 ? " disabled" : "") + '><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>' +
      '<span class="sp-pager__count">' + (at + 1) + " / " + list.length + "</span>" +
      '<button type="button" class="tds-icon-btn tds-icon-btn--sm tds-icon-btn--invisible tds-icon-btn--circular" aria-label="Next report" data-sp-step="1"' + (at >= list.length - 1 ? " disabled" : "") + '><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>' +
      "</span></div>";
  }

  /* Variant 4: the reports stay pinned under the chat header, panel open or not. */
  var chipbar = null;
  if (VARIANT === "4") {
    chipbar = document.createElement("div");
    chipbar.className = "sp-chipbar";
    chipbar.hidden = true;
    var head = pane.querySelector(".d3-chat-pane__head");
    if (head) head.insertAdjacentElement("afterend", chipbar);
    else pane.insertBefore(chipbar, pane.firstChild);
  }

  function renderChips(list, at) {
    if (!chipbar) return;
    chipbar.hidden = !list.length;
    chipbar.innerHTML =
      '<span class="sp-chipbar__label"><i class="fa-regular fa-file-lines" aria-hidden="true"></i>Reports</span>' +
      list.map(function (r, i) {
        var on = isOpen && i === at;
        return (
          '<button type="button" class="sp-chip' + (on ? " is-on" : "") + '" data-sp-rid="' + esc(r.rid) + '" title="Open the full report for ' + esc(r.name) + '">' +
          dot(r) + '<span class="sp-chip__name">' + esc(r.name) + "</span>" +
          (r.score ? '<span class="sp-chip__score">' + esc(r.score) + "</span>" : "") +
          "</button>"
        );
      }).join("");
  }

  function renderNav() {
    var list = reports();
    var at = indexOfActive(list);
    if (!list.length) {
      nav.innerHTML = '<span class="sp-pager__kicker">Full report</span>';
      renderChips(list, at);
      return;
    }
    if (VARIANT === "2") renderTabs(list, at);
    else if (VARIANT === "3") renderIndex(list, at);
    else renderPager(list, at);
    renderChips(list, at);
  }

  document.addEventListener("click", function (e) {
    var pick = e.target.closest && e.target.closest("[data-sp-rid]");
    if (pick && (side.contains(pick) || (chipbar && chipbar.contains(pick)))) {
      menuOpen = false;
      show(pick.getAttribute("data-sp-rid"));
      return;
    }
    var step = e.target.closest && e.target.closest("[data-sp-step]");
    if (step && side.contains(step)) {
      var list = reports();
      var next = list[indexOfActive(list) + parseInt(step.getAttribute("data-sp-step"), 10)];
      if (next) show(next.rid);
      return;
    }
    var tog = e.target.closest && e.target.closest("[data-sp-index-toggle]");
    if (tog) {
      menuOpen = !menuOpen;
      renderNav();
      return;
    }
    if (menuOpen && !(e.target.closest && e.target.closest(".sp-index"))) {
      menuOpen = false;
      renderNav();
    }
  });

  /* "View" on a report card in the chat opens the panel (Demo 3's handler fills it). */
  document.addEventListener(
    "click",
    function (e) {
      var btn = e.target.closest && e.target.closest(".d1-report-ready__card button");
      if (!btn || !thread.contains(btn)) return;
      var rid = btn.getAttribute("data-d3-report-open");
      if (rid) activeRid = rid;
      setOpen(true);
      renderNav();
    },
    true
  );

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen && !(e.target.closest && e.target.closest("dialog, [role=dialog]"))) setOpen(false);
  });

  /* ---- Keeping the lists current ---------------------------------------- */

  new MutationObserver(function (muts) {
    var fresh = false;
    muts.forEach(function (m) {
      Array.prototype.forEach.call(m.addedNodes, function (n) {
        if (n.nodeType !== 1) return;
        if ((n.matches && n.matches("[data-d3-report-open]")) || (n.querySelector && n.querySelector("[data-d3-report-open]"))) fresh = true;
      });
    });
    if (!fresh) return;
    var list = reports();
    if (list.length) {
      /* A verification that just finished is the one the workspace holds. */
      activeRid = list[list.length - 1].rid;
      var block = list[list.length - 1].block;
      if (block && SP.anchorTo) SP.anchorTo(block);
    }
    renderNav();
    if (list.length) {
      var freshRid = list[list.length - 1].rid;
      window.setTimeout(function () { buildCompact(freshRid); }, 3800);
    }
    /* The score and checks fill in a beat after the card appears. */
    [400, 1200, 2600].forEach(function (ms) { window.setTimeout(renderNav, ms); });
  }).observe(thread, { childList: true, subtree: true });

  /* A report opened from somewhere else (Recent transactions, a saved chat) has no card in
     the thread to press, so the panel opens by itself. When the surface leaves the report
     (new chat, back to the form) the panel closes. */
  new MutationObserver(function () {
    var surface = ws.getAttribute("data-d3-kyb-surface");
    if (surface === "report") {
      if (!SP.isRevealing() && !isOpen) {
        window.setTimeout(function () {
          if (ws.getAttribute("data-d3-kyb-surface") === "report" && !SP.isRevealing() && ws.parentNode === body && !isOpen && !freshCardSoon) setOpen(true);
        }, 80);
      }
    } else {
      activeRid = "";
      setOpen(false);
      renderNav();
    }
  }).observe(ws, { attributes: true, attributeFilter: ["data-d3-kyb-surface"] });

  /* A finishing verification flips the surface to "report" a moment before its card is
     added; that must not pop the panel open. */
  var freshCardSoon = false;
  document.addEventListener("d3-kyb:report-ready", function () {
    freshCardSoon = true;
    window.setTimeout(function () { freshCardSoon = false; }, 2500);
  });

  /* ---- Compact report in the chat ----------------------------------------
     A snapshot of the report's own panels, one per tab, cut down by CSS (hybrid.css). It is
     a picture: ids and Demo 3's data hooks are stripped so no script mistakes it for the live
     report, and its content is inert. Tabs and the open / drill-down controls are ours. */

  function wait(ms) {
    return new Promise(function (r) { window.setTimeout(r, ms); });
  }

  function liveTabs() {
    return Array.prototype.filter.call(ws.querySelectorAll(".d3-kyb-tabs__item"), function (t) { return !t.hidden; }).map(function (t) {
      return { id: t.getAttribute("data-d3-kyb-tab"), label: t.textContent.trim() };
    });
  }

  function liveActiveTab() {
    var t = ws.querySelector(".d3-kyb-tabs__item.is-active");
    return t ? t.getAttribute("data-d3-kyb-tab") : "findings";
  }

  function livePanel(id) {
    return ws.querySelector('[data-d3-kyb-panel="' + id + '"]');
  }

  function filled(p) {
    return !!p && p.textContent.replace(/\s+/g, " ").trim().length > 20;
  }

  function sanitize(root) {
    Array.prototype.forEach.call(root.querySelectorAll(".d3-kyb-hero, .leaflet-container, canvas, iframe, video, script, style"), function (n) { n.remove(); });
    var all = [root].concat(Array.prototype.slice.call(root.querySelectorAll("*")));
    all.forEach(function (el) {
      Array.prototype.slice.call(el.attributes).forEach(function (a) {
        if (a.name === "id" || /^data-(d3|d1|kf|tds)/.test(a.name) || a.name === "aria-controls" || a.name === "aria-labelledby" || a.name === "for") {
          el.removeAttribute(a.name);
        }
      });
      if (el.tagName === "BUTTON" || el.tagName === "A" || el.tagName === "INPUT") el.setAttribute("tabindex", "-1");
    });
    root.removeAttribute("hidden");
    return root;
  }

  var MORE = {
    "2": function (label) { return "Open " + label + " in the full report"; },
    "3": function (label) { return "View all " + label; },
    "4": function (label) { return "Expand " + label; }
  };

  function crHtml(rep, tabs, panels, meta) {
    var head =
      '<div class="sp-cr__head">' +
      '<div class="sp-cr__id"><b class="sp-cr__name">' + esc(rep.name) + "</b>" + tag(rep) +
      (meta ? '<span class="sp-cr__meta">' + esc(meta) + "</span>" : "") + "</div>" +
      '<div class="sp-cr__actions">' +
      (VARIANT === "2"
        ? '<span class="sp-cr__live"><i class="fa-solid fa-circle" aria-hidden="true"></i>Showing in panel</span>' +
          '<button type="button" class="tds-btn tds-btn--secondary tds-btn--sm" data-sp-open>Open full report <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></button>'
        : "") +
      (VARIANT === "3" ? '<span class="sp-cr__hint">Select any section to open it in the full report</span>' : "") +
      (VARIANT === "4"
        ? '<button type="button" class="tds-btn tds-btn--secondary tds-btn--sm" data-sp-open>Expand <i class="fa-solid fa-up-right-and-down-left-from-center" aria-hidden="true"></i></button>' +
          '<button type="button" class="tds-icon-btn tds-icon-btn--sm tds-icon-btn--invisible tds-icon-btn--circular" aria-label="Collapse report" aria-expanded="true" data-sp-collapse><i class="fa-solid fa-chevron-up" aria-hidden="true"></i></button>'
        : "") +
      "</div></div>";
    var tabbar =
      '<div class="sp-cr__tabs" role="tablist" aria-label="Report sections">' +
      tabs.map(function (t, i) {
        return '<button type="button" role="tab" class="sp-cr__tab' + (i === 0 ? " is-on" : "") + '" aria-selected="' + (i === 0) + '" data-sp-tab="' + esc(t.id) + '">' + esc(t.label) + "</button>";
      }).join("") + "</div>";
    var body = tabs.map(function (t, i) {
      var foot = "";
      if (VARIANT === "2") {
        foot =
          '<div class="sp-cr__fade" aria-hidden="true"></div>' +
          '<button type="button" class="sp-cr__more" data-sp-more="' + esc(t.id) + '">' + esc(MORE["2"](t.label)) + ' <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button>';
      } else if (VARIANT === "3") {
        foot =
          '<div class="sp-cr__cta">' +
          '<button type="button" class="tds-btn tds-btn--primary tds-btn--md" data-sp-more="' + esc(t.id) + '">Open full report <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button>' +
          '<span class="sp-cr__cta-note">Key facts only. The full ' + esc(t.label) + " tab has everything.</span></div>";
      }
      return (
        '<div class="sp-cr__panel" role="tabpanel" data-sp-pane="' + esc(t.id) + '"' + (i === 0 ? "" : " hidden") + ">" +
        '<div class="sp-cr__content" data-sp-content><div class="sp-cr__resume is-live"><div class="sp-cr__body"></div></div></div>' +
        foot +
        "</div>"
      );
    }).join("");
    return (
      head + tabbar + '<div class="sp-cr__panels">' + body + "</div>" +
      (VARIANT === "4"
        ? '<div class="sp-cr__scrollhint"><i class="fa-solid fa-arrows-up-down" aria-hidden="true"></i>Scroll inside to read the whole report, or expand it</div>'
        : "")
    );
  }

  /* The report's styles are written for a node inside .d3-workspace > .d3-kyb-resume. The
     compact copies sit in the chat, so the same rules are re-aimed at their own wrappers. */
  var scopedDone = false;

  function ensureScopedCss() {
    if (scopedDone) return;
    scopedDone = true;
    var MAP = [
      ["d3-workspace", "sp-cr__content"],
      ["d3-kyb-resume__body", "sp-cr__body"],
      ["d3-kyb-resume", "sp-cr__resume"]
    ];
    function conv(sel) {
      var s2 = sel;
      var changed = false;
      MAP.forEach(function (m) {
        var re = new RegExp("\\." + m[0] + "(?![\\w-])", "g");
        if (new RegExp("\\." + m[0] + "(?![\\w-])").test(s2)) {
          changed = true;
          s2 = s2.replace(re, "." + m[1]);
        }
      });
      if (!changed) return null;
      var last = s2.trim().split(/[\s>+~]+/).pop();
      if (/^\.(sp-cr__content|sp-cr__resume|sp-cr__body)([.:\[#].*)?$/.test(last)) return null;
      return s2;
    }
    function walk(rules) {
      var texts = [];
      Array.prototype.forEach.call(rules, function (rule) {
        if (rule.type === 1) {
          var sels = /\(/.test(rule.selectorText) ? [rule.selectorText] : rule.selectorText.split(",");
          var cv = sels.map(conv).filter(Boolean);
          if (cv.length) texts.push(cv.join(",") + "{" + rule.style.cssText + "}");
        } else if (rule.type === 4) {
          var inner = walk(rule.cssRules);
          if (inner) texts.push("@media " + rule.conditionText + "{" + inner + "}");
        } else if (rule.type === 12) {
          var inner2 = walk(rule.cssRules);
          if (inner2) texts.push("@supports " + rule.conditionText + "{" + inner2 + "}");
        }
      });
      return texts.join("\n");
    }
    var css = "";
    Array.prototype.forEach.call(document.styleSheets, function (sheet) {
      try {
        css += walk(sheet.cssRules) + "\n";
      } catch (e) {}
    });
    var st = document.createElement("style");
    st.setAttribute("data-sp-ws-copy", "");
    st.textContent = css;
    document.head.appendChild(st);
  }

  var building = {};

  async function buildCompact(rid) {
    if (building[rid] || thread.querySelector('[data-sp-cr="' + rid + '"]')) return;
    var rep = reports().filter(function (x) { return x.rid === rid; })[0];
    if (!rep || !rep.block.isConnected) return;
    building[rid] = true;
    try {
      ensureScopedCss();
      var tabs = liveTabs();
      if (!tabs.length) return;
      var R = window.D3KybReport;
      var restore = liveActiveTab();
      /* A tab nobody has opened yet is empty (Business Risk Horizon): open it once, unseen. */
      var empty = tabs.filter(function (t) { return !filled(livePanel(t.id)); });
      if (empty.length && R && R.selectTab && !isOpen) {
        for (var i = 0; i < empty.length; i++) {
          R.selectTab(empty[i].id, { silent: true });
          await wait(420);
        }
        R.selectTab(restore, { silent: true });
        await wait(80);
      }
      var panels = {};
      tabs.forEach(function (t) {
        var p = livePanel(t.id);
        if (filled(p)) panels[t.id] = sanitize(p.cloneNode(true));
      });
      tabs = tabs.filter(function (t) { return panels[t.id]; });
      if (!tabs.length) return;
      var meta = Array.prototype.map.call(ws.querySelectorAll(".d3-workspace__meta dd"), function (d) { return d.textContent.replace(/\s+/g, " ").trim(); })
        .filter(Boolean).slice(0, 3);
      var cr = document.createElement("section");
      cr.className = "sp-cr";
      cr.setAttribute("data-sp-cr", rid);
      cr.setAttribute("aria-label", "Verification report: " + rep.name);
      cr.innerHTML = crHtml(rep, tabs, panels, meta.join(" · "));
      tabs.forEach(function (t) {
        var host = cr.querySelector('[data-sp-pane="' + t.id + '"] .sp-cr__body');
        var node = panels[t.id];
        node.classList.add("sp-cr__snap");
        node.setAttribute("inert", "");
        host.appendChild(node);
      });
      rep.block.insertAdjacentElement("afterend", cr);
      if (SP.anchorTo) SP.anchorTo(rep.block);
      markLive();
    } finally {
      building[rid] = false;
    }
  }

  function crFor(rid) {
    return thread.querySelector('[data-sp-cr="' + rid + '"]');
  }

  function setCrTab(cr, id) {
    if (!cr || !cr.querySelector('[data-sp-pane="' + id + '"]')) return;
    Array.prototype.forEach.call(cr.querySelectorAll("[data-sp-tab]"), function (b) {
      var on = b.getAttribute("data-sp-tab") === id;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-selected", String(on));
    });
    Array.prototype.forEach.call(cr.querySelectorAll("[data-sp-pane]"), function (p) {
      p.hidden = p.getAttribute("data-sp-pane") !== id;
    });
  }

  function crTab(cr) {
    var b = cr && cr.querySelector(".sp-cr__tab.is-on");
    return b ? b.getAttribute("data-sp-tab") : "findings";
  }

  /* Open report rid in the panel, on a given tab. */
  function openAt(rid, tabId) {
    var rep = reports().filter(function (x) { return x.rid === rid; })[0];
    if (!rep) return;
    activeRid = rid;
    setOpen(true);
    rep.btn.click();
    renderNav();
    markLive();
    var R = window.D3KybReport;
    if (tabId && R && R.selectTab) {
      [0, 200, 650].forEach(function (ms) {
        window.setTimeout(function () {
          if (activeRid === rid) R.selectTab(tabId, { silent: true });
        }, ms);
      });
    }
  }

  /* 2: the compact report and the panel are two views of one report; mark which is live. */
  function markLive() {
    Array.prototype.forEach.call(thread.querySelectorAll("[data-sp-cr]"), function (cr) {
      cr.classList.toggle("is-live", VARIANT === "2" && isOpen && cr.getAttribute("data-sp-cr") === activeRid);
    });
  }

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var cr = t.closest("[data-sp-cr]");
    if (!cr || !thread.contains(cr)) return;
    var rid = cr.getAttribute("data-sp-cr");

    var tab = t.closest("[data-sp-tab]");
    if (tab) {
      var id = tab.getAttribute("data-sp-tab");
      setCrTab(cr, id);
      /* 2: linked, so the panel follows when it is showing this report. */
      var R = window.D3KybReport;
      if (VARIANT === "2" && isOpen && rid === activeRid && R && R.selectTab) R.selectTab(id, { silent: true });
      return;
    }
    var col = t.closest("[data-sp-collapse]");
    if (col) {
      var c = cr.classList.toggle("is-collapsed");
      col.setAttribute("aria-expanded", String(!c));
      col.setAttribute("aria-label", c ? "Expand report" : "Collapse report");
      return;
    }
    if (t.closest("[data-sp-open]")) {
      openAt(rid, crTab(cr));
      return;
    }
    var more = t.closest("[data-sp-more]");
    if (more) {
      openAt(rid, more.getAttribute("data-sp-more"));
      return;
    }
    /* 3: any section of the compact report opens that tab in the panel. */
    if (VARIANT === "3" && t.closest(".sp-cr__panel")) openAt(rid, crTab(cr));
  });

  /* 2: the tab chosen in the panel is mirrored on the compact report. */
  if (VARIANT === "2") {
    new MutationObserver(function () {
      if (!isOpen || !activeRid) return;
      setCrTab(crFor(activeRid), liveActiveTab());
    }).observe(ws, { attributes: true, subtree: true, attributeFilter: ["class"] });
  }

  renderNav();
})();