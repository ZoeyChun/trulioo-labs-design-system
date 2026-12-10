/* Demo 3 — single panel, options 1 and 3: the report opens on the right (loaded after
   js/single-panel.js, which holds everything the options share).

   A finished verification ends with the summary card and its View button in the chat. View
   (or opening a report from Recent transactions / Chats) switches to Demo 3's split: chat on
   the left, the report in the workspace on the right (data-sp-split on the shell). The
   workspace node is moved between the landing and its Demo 3 home, never cloned, so every
   Demo 3 listener keeps working. */
(function () {
  "use strict";

  var SP = window.SinglePanel;
  if (!SP) return;
  var shell = SP.shell;
  var ws = SP.ws;

  var held = false; /* the run finished; the report waits for View on the summary card */
  var wsHome = ws.parentNode; /* Demo 3's right-hand workspace slot */
  var wsHomeNext = ws.nextSibling;

  /* Report open (and not held back by a run that just finished): split view, the workspace
     goes back to Demo 3's right-hand slot. Otherwise it waits inside the landing. */
  function place() {
    var surface = ws.getAttribute("data-d3-kyb-surface");
    if (surface !== "report") held = false;
    var split = surface === "report" && !SP.revealing && !held;
    if (split) {
      if (ws.parentNode !== wsHome) wsHome.insertBefore(ws, wsHomeNext && wsHomeNext.parentNode === wsHome ? wsHomeNext : null);
      shell.setAttribute("data-sp-split", "");
      window.setTimeout(function () {
        window.dispatchEvent(new Event("resize"));
      }, 120);
    } else {
      shell.removeAttribute("data-sp-split");
      if (ws.parentNode !== SP.manualPanel) SP.manualPanel.appendChild(ws);
    }
  }

  /* View on the summary card opens the report on the right. Runs before Demo 3's own
     handler, which does nothing when the report is already the active surface. */
  document.addEventListener(
    "click",
    function (event) {
      if (!event.target.closest || !event.target.closest(".d1-report-ready__card button")) return;
      held = false;
      place();
      /* View from the full chat: back to the split, so the report is seen. */
      if (shell.getAttribute("data-d3-chat-size") === "full") {
        var expand = document.querySelector("[data-d3-chat-expand]");
        if (expand) expand.click();
      }
    },
    true
  );

  SP.start({
    place: place,
    onReportReady: function () {
      held = true;
      place();
    },
    watch: function () {
      new MutationObserver(place).observe(ws, { attributes: true, attributeFilter: ["data-d3-kyb-surface"] });
    }
  });
})();
