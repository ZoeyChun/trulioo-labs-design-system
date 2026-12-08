/* Demo 3 — layout variant switcher ("Tweaks", top right). Always loaded.
   Switching reloads the page: each variant lays the whole KYB chat out differently, so the
   conversation starts over. The choice is kept in localStorage ("sp-variant"). */
(function () {
  "use strict";

  var VARIANTS = [
    { id: "1", name: "Single canvas", desc: "The full report opens inside the chat" },
    { id: "2", name: "Hybrid A · Report tabs", desc: "Compact tabbed report in chat, linked to the side panel; a tab per report" },
    { id: "3", name: "Hybrid B · Report index", desc: "Compact tabbed report in chat; any section drills into the panel; report index" },
    { id: "4", name: "Hybrid C · Slide-over", desc: "Collapsible compact report in chat; full report slides over; reports pinned in the header" },
    { id: "5", name: "Split view (original)", desc: "Full report in the side panel; minimal card in chat" }
  ];

  var current = document.documentElement.getAttribute("data-sp-variant") || "1";
  var cur = VARIANTS.filter(function (v) { return v.id === current; })[0] || VARIANTS[0];

  var root = document.createElement("div");
  root.className = "sp-tweak";
  root.innerHTML =
    '<button type="button" class="sp-tweak__btn" aria-haspopup="listbox" aria-expanded="false">' +
    '<span class="sp-tweak__label"></span>' +
    '<i class="fa-solid fa-chevron-down sp-tweak__caret" aria-hidden="true"></i></button>' +
    '<div class="sp-tweak__menu" role="listbox" aria-label="Layout variant" hidden></div>';
  document.body.appendChild(root);

  var btn = root.querySelector(".sp-tweak__btn");
  var menu = root.querySelector(".sp-tweak__menu");
  root.querySelector(".sp-tweak__label").textContent = "Variant " + cur.id;

  menu.innerHTML = VARIANTS.map(function (v) {
    return (
      '<button type="button" role="option" class="sp-tweak__opt' + (v.id === current ? " is-on" : "") + '" data-sp-variant-pick="' + v.id + '" aria-selected="' + (v.id === current) + '">' +
      '<span class="sp-tweak__num">' + v.id + "</span>" +
      '<span class="sp-tweak__txt"><b>' + v.name + "</b><small>" + v.desc + "</small></span>" +
      (v.id === current ? '<i class="fa-solid fa-check sp-tweak__check" aria-hidden="true"></i>' : "") +
      "</button>"
    );
  }).join("");

  function setOpen(open) {
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    root.classList.toggle("is-open", open);
  }

  btn.addEventListener("click", function (e) {
    e.stopPropagation();
    setOpen(menu.hidden);
  });
  document.addEventListener("click", function (e) {
    if (!root.contains(e.target)) setOpen(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !menu.hidden) setOpen(false);
  }, true);

  menu.addEventListener("click", function (e) {
    var opt = e.target.closest("[data-sp-variant-pick]");
    if (!opt) return;
    var id = opt.getAttribute("data-sp-variant-pick");
    if (id === current) { setOpen(false); return; }
    try { localStorage.setItem("sp-variant", id); } catch (err) {}
    var url = new URL(location.href);
    url.searchParams.delete("variant");
    location.replace(url.toString());
  });
})();
