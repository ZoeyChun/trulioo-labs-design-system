/* Demo 3 — TruAI steps back while the form is being filled in.

   With pre-fill on, the manual form is the user's own job: TruAI has nothing to
   add until they are done. So touching the search field parks the panel.

     park    the chat minimises to the ask bar, which reads "Continue chatting"
     parked  re-opening the panel shows why it is quiet, and the way back
     resume  hands the verification back to TruAI — which clears the form, so a
             form the user has typed into asks first

   Parking is a view state, not a session one: nothing here changes what is
   being verified, only who is doing it. */
(function () {
  "use strict";

  var S = window.D3KybSession;
  var shell = document.querySelector(".d1-shell");
  if (!S || !shell) return;

  var ATTR = "data-d3-form-focus";
  var ASKBAR_PARKED = "Continue chatting";
  var parked = false;

  function panel() {
    return document.querySelector("[data-d3-chat-pane]");
  }

  /* The search surface is on screen: the landing field, or the form under it. */
  function onForm() {
    var lookup = document.getElementById("vb-lookup");
    return !!(lookup && lookup.offsetParent !== null);
  }

  function prefillOn() {
    return document.documentElement.getAttribute("data-d3-prefill") !== "off";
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
      if (prefillHost.hidden) stamped = false;
      else stamp();
    }).observe(prefillHost, { attributes: true, attributeFilter: ["hidden"] });
  }

  /* ---- the parked card, mounted into the panel once ---- */

  var CARD =
    '<div class="d3-formfocus" data-d3-formfocus>' +
    '<div class="d3-formfocus__card">' +
    '<span class="d3-formfocus__icon" aria-hidden="true">' +
    '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m14.5 7.5 3 3"/></svg></span>' +
    '<p class="d3-formfocus__title">You’re filling this one in</p>' +
    '<p class="d3-formfocus__note">TruAI is standing by while you enter the details yourself. Hand it back whenever you like — it starts the verification over, so anything typed here goes with it.</p>' +
    '<button type="button" class="tds-btn tds-btn--md tds-btn--secondary" data-d3-formfocus-resume>Resume chatting</button>' +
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
    '<h2 class="tds-dialog__title" id="d3-formfocus-dlg-t">Hand this back to TruAI?</h2>' +
    "</div></header>" +
    '<div class="tds-dialog__body"><p class="tds-dialog__text">You’ve filled in details that haven’t been submitted yet. Resuming the chat starts the verification over, and those changes will be lost.</p></div>' +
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

  function paintAskbar() {
    var text = document.querySelector("[data-d3-askbar-text]");
    if (text && parked) text.textContent = ASKBAR_PARKED;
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
    if (parked || !prefillOn() || !onForm()) return;
    parked = true;
    if (!stamped && prefillHost && !prefillHost.hidden) stamp();
    paint();
    /* Minimised, the ask bar is the way back in. */
    if (shell.getAttribute("data-d3-chat") === "open" && window.D3Nav) window.D3Nav.closeChatPanel();
    window.setTimeout(paintAskbar, 0);
  }

  /* Leaving the form behind: TruAI takes the verification from the top. The
     session reset empties the fields but leaves the form standing, so clear the
     landing too — otherwise the chat comes back over a blank, half-open form. */
  function resume() {
    parked = false;
    paint();
    S.reset("reset");
    if (window.D3KybManualSearch && window.D3KybManualSearch.resetForm) window.D3KybManualSearch.resetForm();
    if (window.D3Nav) window.D3Nav.openChatPanel();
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
    /* Reaching for the search field, or anything in the form, is the cue. */
    if (t.closest("#vb-search-field, #vb-prefill")) park();
  });

  /* Tabbing into the field counts as reaching for it too. */
  document.addEventListener("focusin", function (event) {
    var t = event.target;
    if (t && t.closest && t.closest("#vb-search-field, #vb-prefill")) park();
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

  /* A fresh verification, or pre-fill switched off, ends the parked state. */
  document.addEventListener("d3-demo:prefill-change", function (event) {
    if (!(event.detail && event.detail.on)) unpark();
  });
  document.addEventListener(S.EVENT, function (event) {
    var src = (event.detail && event.detail.source) || "";
    if (src === "reset" || src === "config") unpark();
  });
  /* The report replaces the form; so does navigating away. */
  document.addEventListener("d3-view:home", unpark);
  document.addEventListener("d3-view:agents", unpark);
  document.addEventListener("d3-kyb:report-open", unpark);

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
