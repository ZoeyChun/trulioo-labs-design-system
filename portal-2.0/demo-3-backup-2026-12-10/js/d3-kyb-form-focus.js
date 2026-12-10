/* Demo 3 — the AI chat and the manual form take turns.

   The two ways to verify a business must not run at once. When the manual form
   opens, the chat panel is blocked: open, it says why and offers the way back;
   minimised, it says the same once opened.

     park    the manual form opened: the thread and composer give way to a card
     resume  "Verify with AI chat" — starts the verification over in the chat
             from the business name and country entered, clearing the form (a
             form typed into asks first)
     unpark  the form closed, a report opened, or a fresh verification began

   Parking is a view state, not a session one: nothing here changes what is
   being verified, only who is doing it. */
(function () {
  "use strict";

  var S = window.D3KybSession;
  var shell = document.querySelector(".d1-shell");
  if (!S || !shell) return;

  var ATTR = "data-d3-form-focus";
  var ASKBAR_PARKED = "Using the manual form";
  var parked = false;

  function panel() {
    return document.querySelector("[data-d3-chat-pane]");
  }

  /* The manual form is open: that, and only that, is the cue — the landing
     search field alone is still the chat's to answer. */
  function formOpen() {
    var host = document.getElementById("vb-prefill");
    return !!(host && !host.hidden && host.offsetParent !== null);
  }

  /* ---- has the form been changed since it arrived? ----

     Not "is there text in it": pre-fill puts plenty of text in. What matters is
     whether any field differs from what pre-fill delivered, which also catches
     a pre-filled value the user corrected. Every field is stamped with what it
     arrived as — the ones inside the collapsed accordion too, so opening it
     later cannot read as a change. */

  function formFields() {
    var host = document.getElementById("vb-prefill");
    if (!host) return [];
    return Array.prototype.slice.call(host.querySelectorAll("input.tds-text-input__native, textarea"));
  }

  var stamped = false;

  function stamp() {
    formFields().forEach(function (el) { el.setAttribute("data-d3-arrived", el.value); });
    stamped = true;
  }

  function dirty() {
    /* Before the form has been stamped there is nothing to compare against, and
       a form the user has not reached yet cannot have been changed. */
    if (!stamped) return false;
    return formFields().some(function (el) {
      var arrived = el.getAttribute("data-d3-arrived");
      /* No stamp means the field appeared later (another PSC block): it arrived
         empty, so anything in it was typed. */
      return arrived === null ? el.value !== "" : el.value !== arrived;
    });
  }

  /* Pre-fill fills the form before revealing it, so the reveal is the moment
     its delivered values are the ones to remember. Stamped synchronously —
     a rAF here lets a quick Resume read every pre-filled value as a change. */
  var prefillHost = document.getElementById("vb-prefill");
  if (prefillHost && window.MutationObserver) {
    new window.MutationObserver(function () {
      if (prefillHost.hidden) {
        stamped = false;
        unpark();
      } else {
        stamp();
        park();
      }
    }).observe(prefillHost, { attributes: true, attributeFilter: ["hidden"] });
  }

  /* ---- the parked card, mounted into the panel once ---- */

  var CARD =
    '<div class="d3-formfocus" data-d3-formfocus>' +
    '<div class="d3-formfocus__card">' +
    '<span class="d3-formfocus__icon" aria-hidden="true">' +
    '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m14.5 7.5 3 3"/></svg></span>' +
    '<p class="d3-formfocus__title">You’re using the manual form</p>' +
    '<p class="d3-formfocus__note">It looks like you’re verifying this business with the manual form. Keep following the form, or come back here to verify with AI chat — I’ll start from the business name and country you entered.</p>' +
    '<button type="button" class="tds-btn tds-btn--md tds-btn--secondary" data-d3-formfocus-resume>Verify with AI chat</button>' +
    "</div></div>";

  function mountCard() {
    var pane = panel();
    if (!pane || pane.querySelector("[data-d3-formfocus]")) return;
    var body = pane.querySelector(".d3-chat-pane__body");
    if (body) body.insertAdjacentHTML("beforeend", CARD);
  }

  /* ---- "changes will be lost" ---- */

  var DIALOG =
    '<div class="tds-dialog tds-dialog--center tds-dialog--sm d3-formfocus-dialog" data-d3-formfocus-dialog role="presentation" hidden>' +
    '<div class="tds-dialog__backdrop">' +
    '<div class="tds-dialog__panel" role="dialog" aria-modal="true" aria-labelledby="d3-formfocus-dlg-t">' +
    '<header class="tds-dialog__header"><div class="tds-dialog__header-row">' +
    '<h2 class="tds-dialog__title" id="d3-formfocus-dlg-t">Switch to AI chat?</h2>' +
    "</div></header>" +
    '<div class="tds-dialog__body"><p class="tds-dialog__text">You’ve filled in details that haven’t been submitted yet. Switching to AI chat starts the verification over from the business name and country; the other details will be lost.</p></div>' +
    '<footer class="tds-dialog__footer"><div class="tds-dialog__footer-row"><div class="tds-dialog__footer-actions">' +
    '<button type="button" class="tds-btn tds-btn--md tds-btn--secondary" data-d3-formfocus-keep>Keep filling it in</button>' +
    '<button type="button" class="tds-btn tds-btn--md tds-btn--danger" data-d3-formfocus-discard>Discard and chat</button>' +
    "</div></div></footer>" +
    "</div></div></div>";

  function dialog() {
    var dlg = document.querySelector("[data-d3-formfocus-dialog]");
    if (!dlg) {
      document.body.insertAdjacentHTML("beforeend", DIALOG);
      dlg = document.querySelector("[data-d3-formfocus-dialog]");
    }
    return dlg;
  }

  function askConfirm() {
    var dlg = dialog();
    dlg.hidden = false;
    document.body.classList.add("tds-dialog-open");
    window.requestAnimationFrame(function () {
      dlg.classList.add("tds-dialog--open");
      var keep = dlg.querySelector("[data-d3-formfocus-keep]");
      if (keep) try { keep.focus(); } catch (e) {}
    });
  }

  function closeConfirm() {
    var dlg = document.querySelector("[data-d3-formfocus-dialog]");
    if (!dlg) return;
    dlg.classList.remove("tds-dialog--open");
    dlg.hidden = true;
    document.body.classList.remove("tds-dialog-open");
  }

  /* ---- state ---- */

  /* What the ask bar said before the panel was blocked, so it can say it again. */
  var askbarBefore = "";

  function paintAskbar() {
    var text = document.querySelector("[data-d3-askbar-text]");
    if (!text) return;
    if (parked) {
      if (text.textContent !== ASKBAR_PARKED) askbarBefore = text.textContent;
      text.textContent = ASKBAR_PARKED;
    } else if (text.textContent === ASKBAR_PARKED) {
      text.textContent = askbarBefore || "Ask about business verification";
    }
  }

  /* Parked there is no conversation to expand into, so the control goes quiet —
     really disabled, not just dimmed, since CSS alone still leaves it clickable
     by keyboard. */
  function paintExpand() {
    var btn = document.querySelector("[data-d3-chat-expand]");
    if (!btn) return;
    btn.disabled = parked;
    btn.setAttribute("aria-disabled", parked ? "true" : "false");
  }

  function paint() {
    shell.setAttribute(ATTR, parked ? "on" : "off");
    if (parked) mountCard();
    paintExpand();
    paintAskbar();
  }

  function park() {
    if (parked || !formOpen()) return;
    parked = true;
    if (!stamped && prefillHost && !prefillHost.hidden) stamp();
    /* The panel stays as it is: open, it now shows why it is blocked; minimised,
       it shows the same once opened. */
    paint();
    window.setTimeout(paintAskbar, 0);
  }

  /* Leaving the form behind: TruAI takes the verification from the top. The
     session reset empties the fields but leaves the form standing, so clear the
     landing too — otherwise the chat comes back over a blank, half-open form. */
  function resume() {
    /* The business name and country already entered go to the chat; the reset
       below empties everything else. */
    var q = document.getElementById("vb-q");
    var st = S.get();
    var name = String((q && q.value) || (st.profile && st.profile.name) || "").trim();
    var c = S.country ? S.country(st.country || (S.savedCountry && S.savedCountry())) : null;
    parked = false;
    paint();
    S.reset("reset");
    if (window.D3KybManualSearch && window.D3KybManualSearch.resetForm) window.D3KybManualSearch.resetForm();
    if (window.D3Nav) window.D3Nav.openChatPanel();
    if (name && window.D3KybAgent && window.D3KybAgent.handOverFromForm) {
      window.setTimeout(function () {
        window.D3KybAgent.handOverFromForm(name, c && c.cc, c && c.name);
      }, 250);
    }
  }

  /* The form is gone (report opened, moved away, pre-fill switched off): the
     panel has no reason to stay parked. */
  function unpark() {
    if (!parked) return;
    parked = false;
    paint();
  }

  document.addEventListener("click", function (event) {
    var t = event.target;
    if (!t || !t.closest) return;

    if (t.closest("[data-d3-formfocus-keep]")) {
      closeConfirm();
      return;
    }
    if (t.closest("[data-d3-formfocus-discard]")) {
      closeConfirm();
      resume();
      return;
    }
    if (t.closest("[data-d3-formfocus-resume]")) {
      if (dirty()) askConfirm();
      else resume();
      return;
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    var dlg = document.querySelector("[data-d3-formfocus-dialog]");
    if (dlg && !dlg.hidden) {
      event.stopPropagation();
      closeConfirm();
    }
  });

  document.addEventListener("d3-chat:open", paintAskbar);
  document.addEventListener("d3-chat:close", function () { window.setTimeout(paintAskbar, 0); });

  /* A fresh verification ends the parked state. */
  document.addEventListener(S.EVENT, function (event) {
    var src = (event.detail && event.detail.source) || "";
    if (src === "reset" || src === "config") unpark();
  });
  /* The report replaces the form; so does navigating away. */
  document.addEventListener("d3-view:home", unpark);
  document.addEventListener("d3-view:agents", unpark);
  document.addEventListener("d3-kyb:report-open", unpark);
  /* Submitting the form runs the verification like any other: the report
     replaces the form, and the chat takes over again to show the progress and
     the result card. verify-ui-ready is the moment the report is on screen. */
  document.addEventListener("d3-kyb:verify-ui-ready", unpark);

  paint();

  window.D3KybFormFocus = {
    park: park,
    resume: resume,
    unpark: unpark,
    isParked: function () { return parked; },
    isDirty: dirty,
    stamp: stamp
  };
})();
