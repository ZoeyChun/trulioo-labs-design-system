/* Demo 3 — single panel: report tabs on the right (loaded after js/single-panel.js).

   Every report opened from the chat (View on a summary card) or from Recent transactions
   gets a tab at the top of the right panel, so several reports can stay open side by side.
   There is still one workspace: a tab does not hold its own copy of the report, it remembers
   how to open it (the View button of its card, or the Recent transactions card) and clicks
   that again, so Demo 3's own code shows the report exactly as it would the first time.
   Closing the active tab opens its neighbour; closing the last one leaves the report. */
(function () {
  "use strict";

  var ws = document.querySelector("[data-d3-workspace]");
  var detail = ws && ws.querySelector("[data-d3-kyb-detail]");
  if (!ws || !detail) return;

  var shell = document.querySelector(".d1-shell");
  var tabs = []; /* { key, name, status, source } */
  var activeKey = null;

  var strip = document.createElement("div");
  strip.className = "sp-tabs";
  strip.setAttribute("role", "tablist");
  strip.setAttribute("aria-label", "Open reports");
  detail.insertBefore(strip, detail.firstChild);

  var ICON =
    '<svg class="sp-tab__icon" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
    '<path d="M4 1.75h5.5L12.25 4.5v9.75H4V1.75Z" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/>' +
    '<path d="M9.25 1.75v3h3M6 8h4.25M6 10.5h4.25" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CLOSE =
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
    '<path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

  function find(key) {
    for (var i = 0; i < tabs.length; i += 1) if (tabs[i].key === key) return i;
    return -1;
  }

  /* A card that left the page (new chat, another conversation) takes its tab with it. */
  function prune() {
    tabs = tabs.filter(function (t) {
      return t.source.isConnected;
    });
    if (find(activeKey) < 0) activeKey = tabs.length ? tabs[tabs.length - 1].key : null;
  }

  /* The card whose report is on screen says "Viewing" instead of "View report". */
  function markViewing() {
    var cur = null;
    /* With the chat at full size the report is not on screen: the card offers it again. */
    var full = shell && shell.getAttribute("data-d3-chat-size") === "full";
    for (var i = 0; i < tabs.length; i += 1) if (tabs[i].key === activeKey && !full) cur = tabs[i].source;
    Array.prototype.forEach.call(document.querySelectorAll("[data-d3-report-open]"), function (b) {
      var on = b === cur;
      b.classList.toggle("is-viewing", on);
      b.classList.toggle("tds-btn--primary", !on);
      b.classList.toggle("tds-btn--secondary", on);
      if (on) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
  }

  function render() {
    prune();
    markViewing();
    strip.hidden = !tabs.length;
    strip.innerHTML = "";
    tabs.forEach(function (t) {
      var on = t.key === activeKey;
      var el = document.createElement("div");
      el.className = "sp-tab" + (on ? " is-active" : "");
      el.setAttribute("role", "tab");
      el.setAttribute("aria-selected", on ? "true" : "false");
      el.setAttribute("data-sp-tab", t.key);
      el.tabIndex = on ? 0 : -1;
      el.title = t.name + (t.status ? " (" + t.status + ")" : "");
      el.innerHTML = ICON + '<span class="sp-tab__label"></span>';
      /* The same business verified twice: "Name", "Name (2)". */
      var nth = tabs.filter(function (o) { return o.name === t.name; }).indexOf(t) + 1;
      el.querySelector(".sp-tab__label").textContent = nth > 1 ? t.name + " (" + nth + ")" : t.name;
      var x = document.createElement("button");
      x.type = "button";
      x.className = "sp-tab__close";
      x.setAttribute("data-sp-tab-close", t.key);
      x.setAttribute("aria-label", "Close " + t.name);
      x.innerHTML = CLOSE;
      el.appendChild(x);
      strip.appendChild(el);
    });
  }

  function add(key, name, status, source) {
    var i = find(key);
    if (i < 0) tabs.push({ key: key, name: name, status: status, source: source });
    else {
      tabs[i].source = source;
      if (name) tabs[i].name = name;
    }
    activeKey = key;
    render();
  }

  function close(key) {
    var i = find(key);
    if (i < 0) return;
    var wasActive = key === activeKey;
    tabs.splice(i, 1);
    if (!tabs.length) {
      activeKey = null;
      render();
      var R = window.D3KybResume;
      if (R && R.leaveReport) R.leaveReport();
      return;
    }
    if (wasActive) {
      var next = tabs[Math.min(i, tabs.length - 1)];
      activeKey = next.key;
      render();
      next.source.click();
    } else render();
  }

  /* View on a summary card, or a Recent transactions card, opens a report: give it a tab. */
  document.addEventListener(
    "click",
    function (event) {
      var t = event.target;
      if (!t || !t.closest) return;
      var btn = t.closest(".d1-report-ready__card button[data-d3-report-open]");
      if (btn) {
        var card = btn.closest(".d1-report-ready__card");
        var nameEl = card.querySelector(".d1-report-ready__name");
        var tag = card.querySelector(".d1-tag");
        add(
          btn.getAttribute("data-d3-report-open"),
          nameEl ? nameEl.textContent.trim() : "Report",
          tag ? tag.textContent.trim() : "",
          btn
        );
        return;
      }
      var recent = t.closest("[data-d3-kyb-recent-card]");
      if (recent) {
        add(
          "recent:" + recent.getAttribute("data-biz") + ":" + recent.getAttribute("data-txid"),
          recent.getAttribute("data-biz") || "Report",
          recent.getAttribute("data-status") || "",
          recent
        );
      }
    },
    true
  );

  /* Tab strip: select and close. */
  strip.addEventListener("click", function (event) {
    var x = event.target.closest("[data-sp-tab-close]");
    if (x) {
      event.stopPropagation();
      close(x.getAttribute("data-sp-tab-close"));
      return;
    }
    var el = event.target.closest("[data-sp-tab]");
    if (!el) return;
    var i = find(el.getAttribute("data-sp-tab"));
    if (i < 0 || tabs[i].key === activeKey) return;
    activeKey = tabs[i].key;
    render();
    tabs[i].source.click();
  });

  strip.addEventListener("keydown", function (event) {
    var el = event.target.closest && event.target.closest("[data-sp-tab]");
    if (!el) return;
    if (event.key === "Enter" || event.key === " ") {
      if (event.target.closest("[data-sp-tab-close]")) return;
      event.preventDefault();
      el.click();
    } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      var list = Array.prototype.slice.call(strip.querySelectorAll("[data-sp-tab]"));
      var n = list[list.indexOf(el) + (event.key === "ArrowRight" ? 1 : -1)];
      if (n) {
        n.focus();
        n.click();
      }
    }
  });

  /* A report that closes some other way (Start new chat, leaving KYB) ends the tabs. */
  new MutationObserver(function () {
    if (ws.getAttribute("data-d3-kyb-surface") !== "report" && tabs.length) {
      tabs = [];
      activeKey = null;
      render();
    }
  }).observe(ws, { attributes: true, attributeFilter: ["data-d3-kyb-surface"] });

  if (shell) {
    new MutationObserver(markViewing).observe(shell, { attributes: true, attributeFilter: ["data-d3-chat-size"] });
  }

  render();
})();
