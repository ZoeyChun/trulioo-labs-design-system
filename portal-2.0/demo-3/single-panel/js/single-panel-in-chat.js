/* Demo 3 — single panel variant (loaded last, after every Demo 3 script).

   One canvas for KYB. This file does three things and changes nothing else:
   1. KYB landing. The empty chat holds the KYB workspace landing (title, country +
      search field, recent transactions) above the floating composer.
   2. Report in the chat. The workspace node (it holds the report) is moved into the
      chat thread when a verification finishes (d3-kyb:report-ready) or when a report
      is opened from Recent transactions / Chats, and back to the Manual form tab
      otherwise. The node is moved, never cloned, so every Demo 3 listener keeps working.
   3. Housekeeping: Escape no longer minimizes the chat, and the "manual form blocks the
      chat" parking is dropped (the tabs replace it). */
(function () {
  "use strict";

  var shell = document.querySelector(".d1-shell");
  var ws = document.querySelector("[data-d3-workspace]");
  var thread = document.querySelector("[data-d1-thread]");
  var pane = document.querySelector("[data-d3-chat-pane]");
  var empty = pane && pane.querySelector(".d3-chat-pane__empty");
  if (!shell || !ws || !thread || !pane || !empty) return;

  var revealing = false; /* a verification is running: the report waits for report-ready */
  var manualPanel;
  var pendingPop = false;
  var popped = false; /* View report was pressed: the report is on the right, not in the chat */
  var wsHome = ws.parentNode; /* Demo 3's right-hand workspace slot */
  var wsHomeNext = ws.nextSibling;

  function inKybChat() {
    return (
      shell.getAttribute("data-d3-view") === "chat" &&
      shell.getAttribute("data-d3-chat-mode") === "kyb" &&
      (!shell.hasAttribute("data-sp-split") || shell.getAttribute("data-d3-chat-size") === "full")
    );
  }

  /* ---- 1. KYB landing ---------------------------------------------------

     The empty chat is the KYB landing: the workspace landing (title, search, recent
     transactions) fills it, with the floating composer below. The TruAI hello and the
     suggestion cards are removed. */

  function buildLanding() {
    Array.prototype.slice.call(empty.querySelectorAll("[data-d3-prompt-set]")).forEach(function (set) {
      set.remove();
    });
    manualPanel = document.createElement("div");
    manualPanel.className = "sp-panel";
    manualPanel.setAttribute("data-sp-panel", "landing");
    empty.appendChild(manualPanel);
    /* The demo-only Pre-fill switch lives at the panel's top right, above the header fade. */
    var prefill = ws.querySelector(".d3-demo-prefill");
    if (prefill) pane.appendChild(prefill);
  }

  /* ---- Composer: at the end of the scroll content ------------------------

     The composer is moved into whichever area scrolls (the landing, or the thread once a
     conversation is under way) so it is part of the canvas; CSS makes it stick to the
     viewport bottom only while its own spot is below the fold. Outside the KYB chat
     it goes back where Demo 3 put it. */

  var composer = pane.querySelector("[data-d3-chat-composer]");
  var composerHome = composer && composer.parentNode;

  function hostComposer() {
    if (!composer) return;
    var host = composerHome;
    if (inKybChat() && shell.getAttribute("data-d3-chat") === "open") {
      host = pane.classList.contains("is-active") ? scroller : empty;
    }
    if (composer.parentNode === host) return;
    var focused = composer.contains(document.activeElement) ? document.activeElement : null;
    host.appendChild(composer);
    if (host === composerHome) {
      /* Outside the KYB chat nothing floats: Demo 3's own layout. */
      endMark.remove();
      composer.classList.remove("sp-floating");
    } else {
      host.appendChild(endMark); /* stays right after the composer */
    }
    if (focused && focused.focus) focused.focus({ preventScroll: true });
  }

  /* "AI can make mistakes" belongs to the composer in its own place, not to the floating
     copy. A 1px mark follows the composer in the flow; sticky never moves it, so while it
     is on screen the composer is where it belongs, and when it is below the fold the
     composer is floating. The note is hidden (not removed) so nothing shifts. */
  var endMark = document.createElement("div");
  endMark.className = "sp-composer-end";
  endMark.setAttribute("aria-hidden", "true");

  function watchFloating() {
    if (!composer || !window.IntersectionObserver) return;
    var note = composer.querySelector(".d1-composer__note");
    function noteHeight() {
      if (!note) return 0;
      var cs = getComputedStyle(note);
      return Math.round(note.offsetHeight + parseFloat(cs.marginTop || 0) + parseFloat(cs.marginBottom || 0));
    }
    new IntersectionObserver(function (entries) {
      var seen = entries[entries.length - 1].isIntersecting;
      composer.style.setProperty("--sp-note-h", noteHeight() + "px");
      composer.classList.toggle("sp-floating", !seen);
    }).observe(endMark);
  }

  function watchComposer() {
    var mo = new MutationObserver(hostComposer);
    mo.observe(pane, { attributes: true, attributeFilter: ["class"] });
    mo.observe(shell, { attributes: true, attributeFilter: ["data-d3-view", "data-d3-chat-mode", "data-d3-chat"] });
    hostComposer();
    watchFloating();
  }

  /* ---- 2. The workspace lives where the screen needs it ----------------- */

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
    var report = surface === "report" && !revealing;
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
    } else if (ws.parentNode !== manualPanel) {
      ws.classList.remove("sp-in-thread");
      manualPanel.appendChild(ws);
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

  /* ---- Scroll: every response opens at its top ---------------------------

     Demo 3 scrolls the thread to the bottom from many places (stick() in several
     files, and js/d3-chat-follow.js easing to the end). In this variant a response
     is read from its top, so those "go to the end" requests are ignored in the KYB
     chat, and each new response is anchored to the top instead. The anchor is held
     while the content settles (skeletons, progressive fields), then released; any
     wheel / touch / key input releases it at once. */

  var scroller = document.querySelector("[data-d3-chat-thread]");
  var OFFSET = 36; /* clears the feathered top edge of the thread */
  var anchor = null;
  var topDesc = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop");

  function setTop(v) {
    topDesc.set.call(scroller, v);
  }

  function guardScroll() {
    if (!scroller || !topDesc) return;
    function isToEnd(v) {
      var max = scroller.scrollHeight - scroller.clientHeight;
      return inKybChat() && max > 0 && v >= max - 2;
    }
    Object.defineProperty(scroller, "scrollTop", {
      configurable: true,
      get: function () {
        return topDesc.get.call(scroller);
      },
      set: function (v) {
        if (isToEnd(v)) return;
        topDesc.set.call(scroller, v);
      }
    });
    var scrollTo = scroller.scrollTo;
    scroller.scrollTo = function (a, b) {
      var top = a && typeof a === "object" ? a.top : b;
      if (typeof top === "number" && isToEnd(top)) return;
      return scrollTo.apply(scroller, arguments);
    };
  }

  /* Where does the view go for the response being written?
       taller than the canvas  -> its top edge goes to the top (read it from the start)
       otherwise               -> nothing to position: the chat just ends at the bottom
     A response that starts short and grows is followed to the end until it outgrows the
     canvas; at that moment it jumps to its top once and stays there. */
  var pinnedTop = false;

  function layout() {
    if (!anchor || !anchor.isConnected || !inKybChat() || released) return;
    var sr = scroller.getBoundingClientRect();
    var at = anchor.getBoundingClientRect().top - sr.top + scroller.scrollTop;
    var end = thread.getBoundingClientRect().bottom - sr.top + scroller.scrollTop;
    var composerH = composer ? composer.offsetHeight + 12 : 96;
    var tall = end - at > scroller.clientHeight - composerH - OFFSET;
    if (tall) {
      pinnedTop = true;
      setTop(Math.max(0, at - OFFSET));
    } else if (!pinnedTop) {
      setTop(Math.max(0, scroller.scrollHeight - scroller.clientHeight));
    }
  }

  /* Evaluate once per response after the enter animation has settled (it moves the node
     a few px), again a beat later, and as the response grows (only until it is pinned).
     Never re-snap continuously: that fights the content as it grows. */
  var anchorToken = 0;
  var released = false;

  function anchorTo(el) {
    anchor = el;
    released = false;
    pinnedTop = false;
    var token = ++anchorToken;
    function again() {
      if (token === anchorToken) layout();
    }
    window.requestAnimationFrame(again);
    [260, 700].forEach(function (ms) {
      window.setTimeout(again, ms);
    });
  }

  function release() {
    released = true;
  }

  function watchScroll() {
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach(function (n) {
      scroller.addEventListener(n, release, true);
    });
    /* A growing response is followed until it outgrows the canvas. */
    if (window.ResizeObserver) {
      new ResizeObserver(function () {
        if (!pinnedTop) layout();
      }).observe(thread);
    }
    var awaiting = false;
    function skip(n) {
      return n.matches && n.matches(".d1-thinking, [data-d3-kyb-next], .d1-follow, .d3-workspace");
    }
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        Array.prototype.forEach.call(m.addedNodes, function (n) {
          if (n.nodeType !== 1 || n === ws || n.contains(ws) || !inKybChat()) return;
          var user = (n.matches && n.matches(".d1-user")) || (n.querySelector && n.querySelector(".d1-user"));
          if (user) {
            awaiting = true;
            anchorTo(n);
          } else if (awaiting && !skip(n)) {
            awaiting = false;
            anchorTo(n);
          }
        });
      });
    }).observe(thread, { childList: true });
  }

  /* Seeded copy points at "the right"; there is no right any more. */
  function fixCopy() {
    Array.prototype.forEach.call(thread.querySelectorAll(".d1-ai p, .d1-block p"), function (p) {
      var t = p.textContent;
      if (/on the right/.test(t)) p.textContent = t.replace(/is on the right/g, "is below").replace(/on the right/g, "below");
    });
  }

  /* A verification run holds the report back until it is finished. */
  function wrapReveal() {
    var R = window.D3KybReport;
    if (!R || R.__spWrapped) return;
    R.__spWrapped = true;
    var reveal = R.reveal;
    R.reveal = function () {
      revealing = true;
      place();
      return reveal.apply(this, arguments);
    };
    var abort = R.abort;
    if (abort) {
      R.abort = function () {
        revealing = false;
        return abort.apply(this, arguments);
      };
    }
  }

  document.addEventListener("d3-kyb:report-ready", function () {
    revealing = false;
    place();
  });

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

  /* ---- 3. Housekeeping ------------------------------------------------- */

  /* Escape minimizes the chat in Demo 3; this variant has no minimized state. */
  document.addEventListener(
    "keydown",
    function (event) {
      if (event.key !== "Escape" || !inKybChat()) return;
      if (document.querySelector(".tds-select--open, .tds-combobox--open, [role='dialog']:not([hidden])")) return;
      event.stopImmediatePropagation();
    },
    true
  );

  /* The tabs replace "the chat is blocked while the manual form is open". */
  new MutationObserver(function () {
    if (shell.hasAttribute("data-d3-form-focus")) shell.removeAttribute("data-d3-form-focus");
  }).observe(shell, { attributes: true, attributeFilter: ["data-d3-form-focus"] });

  /* This variant has no sign-in step: "Sign out" just returns to the home page
     (auth-gate.js would send it to sign-in/ relative to this folder, a 404). */
  document.addEventListener(
    "click",
    function (event) {
      if (!event.target.closest || !event.target.closest("[data-d1-signout]")) return;
      event.stopImmediatePropagation();
      event.preventDefault();
      if (window.D3Nav && window.D3Nav.goHome) window.D3Nav.goHome();
    },
    true
  );

  /* Sidebar: a verification started from Home belongs to Chats; only chats that start in
     the KYB menu (landing, manual form) light up KYB. */
  var kybNav = document.querySelector("[data-d3-nav='kyb']");
  var chatsNav = document.querySelector("[data-d3-nav='messages']");
  var fromKybMenu = false;
  var navOrigin = ""; /* "kyb" | "home" | "" */

  function applyNav() {
    if (!kybNav || !chatsNav) return;
    var inChat = shell.getAttribute("data-d3-view") === "chat" && shell.getAttribute("data-d3-chat-mode") === "kyb";
    if (!inChat) { navOrigin = ""; chatsNav.classList.remove("sp-home-active"); return; }
    if (navOrigin !== "home") return;
    if (kybNav.classList.contains("is-active")) {
      kybNav.classList.remove("is-active");
      kybNav.removeAttribute("aria-current");
    }
    if (!chatsNav.classList.contains("is-active")) chatsNav.classList.add("is-active");
    chatsNav.classList.add("sp-home-active");
  }

  if (kybNav && chatsNav) {
    kybNav.addEventListener("click", function () { fromKybMenu = true; navOrigin = "kyb"; }, true);
    document.addEventListener("d3-view:kyb", function () {
      if (fromKybMenu) navOrigin = "kyb";
      else if (!navOrigin) navOrigin = "home";
      fromKybMenu = false;
      applyNav();
    });
    new MutationObserver(applyNav).observe(kybNav, { attributes: true, attributeFilter: ["class"] });
    new MutationObserver(function () {
      applyNav();
      /* Leaving the chat hands the Chats highlight back to the dock. */
      if (shell.getAttribute("data-d3-view") !== "chat" && chatsNav.classList.contains("sp-home-active")) {
        chatsNav.classList.remove("is-active", "sp-home-active");
      }
    }).observe(shell, { attributes: true, attributeFilter: ["data-d3-view", "data-d3-chat-mode"] });
  }

  /* Transactions: the chat stays minimized (floating ask bar) on the landing and after a
     transaction is opened. */
  function minimizeTxChat() {
    if (shell.getAttribute("data-d3-view") !== "transactions") return;
    if (shell.getAttribute("data-d3-chat") === "open" && window.D3Nav && window.D3Nav.closeChatPanel) {
      window.D3Nav.closeChatPanel();
    }
  }

  document.addEventListener("d3-view:transactions", function () {
    minimizeTxChat();
    window.setTimeout(minimizeTxChat, 120);
  });
  document.addEventListener("d1-drawer:open", function () {
    [0, 150, 500].forEach(function (ms) { window.setTimeout(minimizeTxChat, ms); });
  });

  /* A transaction's report opens on Overview. The embedded report jumps to Business Risk
     Horizon on its own for a horizon-only run; "brh=both" keeps the score in the report
     but leaves the opening tab alone, so there is no switch to undo. */
  document.querySelectorAll("[data-d1-drawer-view='report'] .d1-tx__frame").forEach(function (f) {
    var set = f.setAttribute;
    f.setAttribute = function (name, value) {
      if (name === "src" && typeof value === "string" && value.indexOf("embed=report") !== -1) {
        var u = new URL(value, document.baseURI);
        var brh = u.searchParams.get("brh") || "";
        if (brh === "on" || (!brh && /horizon/i.test(u.searchParams.get("product") || ""))) {
          u.searchParams.set("brh", "both");
          value = value.split("?")[0] + u.search;
        }
      }
      return set.call(this, name, value);
    };
  });

  buildLanding();
  guardScroll();
  watchComposer();
  watchScroll();
  guardThreadHtml();
  wrapReveal();
  watch();
  place();
})();
