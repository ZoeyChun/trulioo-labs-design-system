/* Demo 3 — single panel, option 2 (index-in-chat.html): the report sits inside the chat
   (loaded after js/single-panel.js, which holds everything the options share).

   The workspace node (it holds the report) is moved into the chat thread when a verification
   finishes (d3-kyb:report-ready) or when a report is opened from Recent transactions / Chats,
   and back to the Manual form tab otherwise. View report sends it to the right panel and the
   chat keeps a compact card. The node is moved, never cloned, so every Demo 3 listener keeps
   working. */
(function () {
  "use strict";

  var SP = window.SinglePanel;
  if (!SP) return;
  var shell = SP.shell;
  var ws = SP.ws;
  var thread = SP.thread;
  var anchorTo = SP.anchorTo;

  var pendingPop = false;
  var popped = false; /* View report was pressed: the report is on the right, not in the chat */
  var wsHome = ws.parentNode; /* Demo 3's right-hand workspace slot */
  var wsHomeNext = ws.nextSibling;

  function reportBlock() {
    var blocks = thread.querySelectorAll(".d1-block");
    for (var i = blocks.length - 1; i >= 0; i--) {
      if (blocks[i].querySelector("[data-d1-co]") && blocks[i].parentNode === thread) return blocks[i];
    }
    return null;
  }

  /* With the report on the right the chat keeps a compact card: business name, verdict tag,
     and a secondary "Viewing" button (already open, so it takes no hover or press). */
  function compactCards() {
    Array.prototype.forEach.call(thread.querySelectorAll(".d1-report-ready"), function (card) {
      var host = card.querySelector(".d1-report-ready__card");
      var name = host && host.querySelector(".d1-report-ready__name");
      var btn = host && host.querySelector(":scope > [data-d3-report-open]");
      if (!name || !btn) return;
      if (!host.querySelector(".sp-cc__title")) {
        var src = card.querySelector(".d3-rc__verdict .d1-tag") || ws.querySelector(".d3-workspace__biz .d1-tag");
        var title = document.createElement("div");
        title.className = "sp-cc__title";
        name.parentNode.insertBefore(title, name);
        title.appendChild(name);
        if (src) {
          var tag = src.cloneNode(true);
          tag.removeAttribute("id");
          title.appendChild(tag);
        }
        /* Entity block (name + verdict, address under it) and the Viewing button, per the
           Figma "Verification result card". */
        var entity = document.createElement("div");
        entity.className = "sp-cc__entity";
        entity.appendChild(title);
        var addr = card.querySelector(".d1-report-ready__addr");
        if (addr) entity.appendChild(addr);
        host.insertBefore(entity, host.firstChild);
        host.appendChild(btn);
      }
      btn.textContent = "Viewing";
      btn.className = "sp-cc__viewing";
      btn.setAttribute("aria-current", "true");
      card.classList.add("sp-compact");
    });
  }

  /* The report is no longer on the right (its tab was closed, or the chat went back to the
     landing): the compact card offers it again with a primary "View" button. */
  function offerView() {
    Array.prototype.forEach.call(thread.querySelectorAll(".d1-report-ready.sp-compact [data-d3-report-open]"), function (btn) {
      btn.textContent = "View";
      btn.className = "tds-btn tds-btn--primary tds-btn--md";
      btn.removeAttribute("aria-current");
    });
  }

  function place() {
    var surface = ws.getAttribute("data-d3-kyb-surface");
    /* View on the card asks for the right-hand panel before Demo 3 has opened the report. */
    if (surface === "report") pendingPop = false;
    else if (!pendingPop) popped = false;
    var report = surface === "report" && !SP.revealing;
    var full = shell.getAttribute("data-d3-chat-size") === "full";
    if (report && popped && !full) {
      /* Split: the report goes to Demo 3's right-hand slot, the chat keeps its report card. */
      ws.classList.remove("sp-in-thread");
      if (ws.parentNode !== wsHome) wsHome.insertBefore(ws, wsHomeNext && wsHomeNext.parentNode === wsHome ? wsHomeNext : null);
      shell.setAttribute("data-sp-split", "");
      compactCards();
      window.setTimeout(function () {
        window.dispatchEvent(new Event("resize"));
      }, 120);
      return;
    }
    /* Chat expanded to full width while the report is "on the right": the report comes back
       into the chat (with its header buttons); the split attribute stays so the chat can be
       shrunk back to the split. */
    if (!(report && popped && full)) shell.removeAttribute("data-sp-split");
    if (!popped) offerView();
    if (report) {
      if (ws.parentNode !== thread) {
        var anchor = reportBlock();
        ws.classList.add("sp-in-thread"); /* before the move, so it lays out once */
        if (anchor && anchor.nextSibling) thread.insertBefore(ws, anchor.nextSibling);
        else thread.appendChild(ws);
        fixCopy();
        /* The report opens on its summary (title, verdict, one-line summary). */
        anchorTo(reportBlock() || ws);
        window.setTimeout(function () {
          window.dispatchEvent(new Event("resize"));
        }, 120);
      }
    } else if (ws.parentNode !== SP.manualPanel) {
      ws.classList.remove("sp-in-thread");
      SP.manualPanel.appendChild(ws);
    }
  }

  /* View report (header of the report in the chat, or the report card Demo 3 shows in the
     chat once the report is on the right) puts the report on the right. */
  document.addEventListener(
    "click",
    function (event) {
      var t = event.target;
      if (!t || !t.closest) return;
      var pop = t.closest("[data-sp-pop]");
      if (pop || t.closest(".d1-report-ready__card [data-d3-report-open]")) {
        popped = true;
        pendingPop = true;
        place();
        /* The report gets a tab on the right (js/report-tabs.js listens for the card's button). */
        if (pop) {
          var open = thread.querySelector(".d1-report-ready__card [data-d3-report-open]");
          if (open) open.click();
        }
        if (shell.getAttribute("data-d3-chat-size") === "full") {
          var expand = document.querySelector("[data-d3-chat-expand]");
          if (expand) expand.click();
        }
      }
    },
    true
  );

  /* Seeded copy points at "the right"; there is no right any more. */
  function fixCopy() {
    Array.prototype.forEach.call(thread.querySelectorAll(".d1-ai p, .d1-block p"), function (p) {
      var t = p.textContent;
      if (/on the right/.test(t)) p.textContent = t.replace(/is on the right/g, "is below").replace(/on the right/g, "below");
    });
  }

  /* The thread is also serialized by js/d3-chat-history.js (innerHTML). Keep the
     live workspace out of that snapshot, and survive a restore that rewrites the thread. */
  function guardThreadHtml() {
    var desc = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML");
    if (!desc) return;
    Object.defineProperty(thread, "innerHTML", {
      configurable: true,
      get: function () {
        if (ws.parentNode !== thread) return desc.get.call(thread);
        var copy = thread.cloneNode(true);
        var live = copy.querySelector("[data-d3-workspace]");
        if (live) live.remove();
        return desc.get.call(copy);
      },
      set: function (html) {
        desc.set.call(thread, html);
        window.setTimeout(place, 0);
      }
    });
  }

  function watch() {
    new MutationObserver(place).observe(shell, { attributes: true, attributeFilter: ["data-d3-chat-size"] });
    new MutationObserver(place).observe(ws, { attributes: true, attributeFilter: ["data-d3-kyb-surface"] });
    /* A seeded chat (Recent transactions) rewrites the thread right after the report opens. */
    new MutationObserver(function () {
      if (ws.getAttribute("data-d3-kyb-surface") === "report" && ws.parentNode !== thread) place();
    }).observe(thread, { childList: true });
  }

  /* KYB in the side menu is the KYB landing (title, country, recent transactions), as it is
     without a conversation. Demo 3 would bring the running conversation back instead (the
     thread carries on across pages, js/d3-chat-history.js) and leave the chat layout behind
     the landing. So a click here starts a new chat the way the chat's own New chat button
     does: the conversation goes into Chats and the landing is clean. The Chats icon keeps its
     "ongoing" dot (data-sp-parked) until the Chats menu is opened, so the conversation can be
     found again. It runs before the page switches, so the conversation is stored as it is
     (report open) and comes back that way from Chats. Only Demo 3's chat history handles this
     click: the page handlers for New chat stay out (the Transactions one would reset the
     table filters). */
  function swallow(e) {
    e.stopPropagation();
  }
  document.addEventListener(
    "click",
    function (event) {
      var t = event.target;
      if (!t.closest) return;
      if (t.closest("[data-d3-nav='messages'], .d3-chat-row")) {
        shell.removeAttribute("data-sp-parked");
        return;
      }
      if (!t.closest("[data-d3-nav='kyb']") || !thread.querySelector(".d1-user")) return;
      var fresh = document.querySelector("[data-d3-chat-new]");
      if (!fresh) return;
      fresh.addEventListener("click", swallow, { once: true });
      /* The conversation is a KYB one even when the click comes from Transactions: store it as
         such (Chats then reopens it on KYB with its report), not as a Transactions chat. */
      var view = shell.getAttribute("data-d3-view");
      var mode = shell.getAttribute("data-d3-chat-mode");
      var away = view !== "chat" || mode !== "kyb";
      if (away) {
        shell.setAttribute("data-d3-view", "chat");
        shell.setAttribute("data-d3-chat-mode", "kyb");
      }
      fresh.click();
      if (away) {
        shell.setAttribute("data-d3-view", view);
        if (mode === null) shell.removeAttribute("data-d3-chat-mode");
        else shell.setAttribute("data-d3-chat-mode", mode);
      }
      shell.setAttribute("data-sp-parked", "");
    },
    true
  );

  /* ---- KYB landing and Transactions: surfaces 16px, controls 8px (css/single-panel-in-chat.css) ---- */

  /* Transactions is a same-origin iframe (shared embed): inject a style tag so it matches. */
  function styleTransactions(frame) {
    try {
      var d = frame.contentDocument;
      if (!d || !d.head || d.getElementById("sp-radius")) return;
      var st = d.createElement("style");
      st.id = "sp-radius";
      st.textContent = [
        ".tds-btn,.tds-select__field{border-radius:var(--radius-lg)!important}",
        /* search + date: same field as the KYB business search */
        ".tds-text-input__field,.tds-date-picker__field{min-height:56px!important;border-radius:var(--radius-2xl)!important;border-color:var(--border-subtle)!important;box-shadow:none!important}",
        ".tds-text-input__field{padding-block:0!important;padding-inline:var(--spacing-16)!important}",
        ".ut-tx-search__submit{border-radius:9999px!important}",
        ".tds-date-picker__field{padding-inline:var(--spacing-16)!important}",
        ".tds-text-input__field:focus-within,.tds-date-picker__field:focus-within{border-color:var(--border-focus)!important}",
        /* table card */
        ".tds-data-table-container{border-radius:var(--radius-2xl)}",
        ".th-tx .ut-tx-table tr>:first-child{padding-left:var(--spacing-16)!important}",
        ".th-tx .ut-tx-table tr>:last-child{padding-right:var(--spacing-16)!important}",
        ".th-tx .ut-tx-table tbody td{height:var(--spacing-48,48px)!important}",
        /* page inset 24/24/32 (was 40/24/48) */
        ".d3-tx-embed__main{padding:var(--spacing-24) var(--spacing-24) var(--spacing-32)!important}",
        ".th-tx__title{font-size:2.25rem!important;line-height:2.75rem!important}"
      ].join("");
      d.head.appendChild(st);
    } catch (e) {}
  }

  function watchTransactionsFrame() {
    document.querySelectorAll('iframe[src*="transactions-preview/embed"]').forEach(function (f) {
      styleTransactions(f);
      if (!f.__spRadius) {
        f.__spRadius = 1;
        f.addEventListener("load", function () {
          styleTransactions(f);
        });
      }
    });
  }

  /* KYB recent transactions: same clock icon, title and "View all" link as Home's card */
  function unifyRecent() {
    var title = document.querySelector(".d3-kyb-recent__title");
    var home = document.querySelector(".d1-brief__card--activity .d1-brief__label svg");
    if (title && home && !title.querySelector("svg")) title.insertBefore(home.cloneNode(true), title.firstChild);
    if (title) {
      var n = Array.prototype.filter.call(title.childNodes, function (x) {
        return x.nodeType === 3 && x.textContent.trim();
      })[0];
      if (n) n.textContent = "Recent Transactions";
    }
    var all = document.querySelector(".d3-kyb-recent__viewall");
    if (all && !all.__sp) {
      all.__sp = 1;
      all.textContent = "View all transactions";
      if (home) {
        all.insertAdjacentHTML(
          "beforeend",
          '<svg class="d3-fa-line" viewBox="0 0 16 16" fill="none" aria-hidden="true" width="16" height="16"><path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M3 8h10m0 0-3.5-3.5M13 8l-3.5 3.5"/></svg>'
        );
      }
    }
  }

  /* Status tags use the same tds-tag (small) as Home */
  function retagRecent() {
    document.querySelectorAll(".d3-kyb-recent__card .d1-tag").forEach(function (tag) {
      var kind = /--negative/.test(tag.className) ? "negative" : /--positive/.test(tag.className) ? "positive" : "intermediate";
      tag.className = "tds-tag tds-tag--sm tds-tag--" + kind;
    });
  }

  function styleKyb() {
    watchTransactionsFrame();
    document.addEventListener("d3-view:transactions", function () {
      window.setTimeout(watchTransactionsFrame, 0);
      window.setTimeout(watchTransactionsFrame, 600);
    });
    retagRecent();
    unifyRecent();
  }

  SP.start({
    place: place,
    init: function () {
      guardThreadHtml();
      styleKyb();
    },
    onReportReady: function () {
      place();
    },
    watch: watch
  });
})();
