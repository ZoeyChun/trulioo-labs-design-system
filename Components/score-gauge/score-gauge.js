/**
 * ScoreGauge — vanilla JS port of Components/score-gauge (ScoreGauge.tsx).
 * Score + badge render as HTML overlays (Safari-safe); arc stays in SVG.
 * Renders into elements with data-score, data-risk, data-label (optional data-max, data-show-percent, data-size=lg|md|sm).
 */
(function (global) {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var SVG_W = 227;
  var SVG_H = 180;
  var CX = 113.526;
  var CY = 121.53;
  var R_OUTER = 95.53;
  var R_INNER = 76.43;
  var R_DARK = R_OUTER - 5;
  var POINTER_R = 73;
  var START = 160;
  var SWEEP = 220;
  var DURATION = 1400;
  // Size variants (Figma Risk Gauge). Large = default 227x180 canvas; the arc
  // scales by frame width: Medium 122/196, Small 80/196.
  var SCALE = { lg: 1, md: 122 / 196, sm: 80 / 196 };

  /* Token bindings — read from CSS at render time so the gauge follows the
     active theme. Second arg is a fallback hex for environments without CSS. */
  var TOKENS = {
    track:   ["--surface-neutral-03", "#e8ede8"],
    pointer: ["--interactive-default", "#004c45"],
    halo:    ["--surface-neutral-01", "#ffffff"]
  };

  var PAL_TOKENS = {
    high:   { fill: "--surface-negative",     border: "--border-negative",     tag: "--text-negative"     },
    medium: { fill: "--surface-intermediate", border: "--border-intermediate", tag: "--text-intermediate" },
    low:    { fill: "--surface-positive",     border: "--border-positive",     tag: "--text-positive"     },
    basic:  { fill: "--surface-neutral-02",   border: "--border-subtle",       tag: "--text-caption"      }
  };

  var PAL_FALLBACK = {
    high:   { fill: "#fff1f1", border: "#db2b2b", tag: "#ba151d" },
    medium: { fill: "#fff4db", border: "#d8a13b", tag: "#775516" },
    low:    { fill: "#eaf7f0", border: "#6fb38a", tag: "#166534" },
    basic:  { fill: "#f4f6f4", border: "#dde2de", tag: "#617269" }
  };

  function readVar(el, name, fallback) {
    try {
      var v = getComputedStyle(el).getPropertyValue(name).trim();
      return v || fallback;
    } catch (e) { return fallback; }
  }

  function resolveTokens(host) {
    var out = {};
    Object.keys(TOKENS).forEach(function (k) {
      out[k] = readVar(host, TOKENS[k][0], TOKENS[k][1]);
    });
    return out;
  }

  function resolvePal(host, key) {
    var t = PAL_TOKENS[key] || PAL_TOKENS.high;
    var f = PAL_FALLBACK[key] || PAL_FALLBACK.high;
    return {
      fill:   readVar(host, t.fill,   f.fill),
      border: readVar(host, t.border, f.border),
      tag:    readVar(host, t.tag,    f.tag)
    };
  }

  function polar(deg, r) {
    var a = (deg * Math.PI) / 180;
    return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
  }

  function sector(s, e, rO, rI) {
    var sweep = ((e - s) % 360 + 360) % 360;
    if (sweep < 0.05) return "";
    var lg = sweep > 180 ? 1 : 0;
    var o1 = polar(s, rO);
    var o2 = polar(e, rO);
    var i2 = polar(e, rI);
    var i1 = polar(s, rI);
    return (
      "M" + o1[0] + " " + o1[1] +
      " A" + rO + " " + rO + " 0 " + lg + " 1 " + o2[0] + " " + o2[1] +
      " L" + i2[0] + " " + i2[1] +
      " A" + rI + " " + rI + " 0 " + lg + " 0 " + i1[0] + " " + i1[1] + " Z"
    );
  }

  function mk(tag, attrs, parent) {
    var el = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) {
      el.setAttribute(k, String(attrs[k]));
    });
    if (parent) parent.appendChild(el);
    return el;
  }

  function render(container) {
    var score = parseFloat(container.getAttribute("data-score") || "") || 0;
    var max = parseFloat(container.getAttribute("data-max") || "") || 100;
    var pal = resolvePal(container, container.getAttribute("data-risk") || "");
    var tokens = resolveTokens(container);
    var label = container.getAttribute("data-label") || "";
    var showPercent = container.getAttribute("data-show-percent") !== "false";
    var hideScore = container.getAttribute("data-hide-score") === "true";
    var size = container.getAttribute("data-size") || "lg";
    if (!SCALE[size]) size = "lg";
    var k = SCALE[size];
    container.innerHTML = "";

    var root = document.createElement("div");
    root.className =
      "score-gauge" +
      (size !== "lg" ? " score-gauge--" + size : "") +
      (hideScore ? " score-gauge--label-only" : "");
    container.appendChild(root);

    var svg = mk(
      "svg",
      {
        class: "score-gauge__chart",
        width: SVG_W * k,
        height: SVG_H * k,
        viewBox: "0 0 " + SVG_W + " " + SVG_H,
        overflow: "visible",
        "aria-hidden": "true"
      },
      null
    );
    root.appendChild(svg);

    mk("path", { d: sector(START, START + SWEEP, R_OUTER, R_INNER), fill: tokens.track }, svg);
    var fl = mk("path", { fill: pal.fill, d: "" }, svg);
    var fd = mk("path", { fill: pal.border, d: "" }, svg);
    var pw = mk(
      "polygon",
      {
        points: "0,-12 8.5,6.5 -8.5,6.5",
        fill: tokens.halo,
        stroke: tokens.halo,
        "stroke-width": 4,
        "stroke-linejoin": "round"
      },
      svg
    );
    var pg = mk(
      "polygon",
      {
        points: "0,-7 7,5.5 -7,5.5",
        fill: tokens.pointer,
        "stroke-linejoin": "round"
      },
      svg
    );

    var center = document.createElement("div");
    center.className = "score-gauge__center";

    var scoreValue = null;
    if (!hideScore) {
      var scoreRow = document.createElement("div");
      scoreRow.className = "score-gauge__score";
      scoreRow.setAttribute("aria-hidden", "true");
      scoreValue = document.createElement("span");
      scoreValue.className = "score-gauge__value";
      scoreValue.textContent = "0";
      scoreRow.appendChild(scoreValue);
      if (showPercent) {
        var scorePercent = document.createElement("span");
        scorePercent.className = "score-gauge__percent";
        scorePercent.textContent = "%";
        scoreRow.appendChild(scorePercent);
      }
      center.appendChild(scoreRow);
    }

    var badge = document.createElement("span");
    if (hideScore) {
      badge.className = "score-gauge__label-text";
      badge.textContent = label;
    } else if (label) {
      badge.className = "score-gauge__badge";
      badge.textContent = label;
      badge.style.backgroundColor = pal.fill;
      badge.style.borderColor = pal.border;
      badge.style.color = pal.tag;
    }
    if (label) center.appendChild(badge);
    root.appendChild(center);

    var t0 = null;
    function anim(now) {
      if (t0 === null) t0 = now;
      var raw = Math.min((now - t0) / DURATION, 1);
      var v = score * (1 - Math.pow(1 - raw, 4));
      var showPointer = v > 0.3 || (score === 0 && raw >= 1);
      if (showPointer) {
        var fillValue = score === 0 ? 0 : v;
        var end = START + (fillValue / max) * SWEEP;
        fl.setAttribute("d", sector(START, end, R_OUTER, R_INNER));
        fd.setAttribute("d", sector(START, end, R_OUTER, R_DARK));
        var p = polar(end, POINTER_R);
        var tf = "translate(" + p[0] + "," + p[1] + ") rotate(" + (end + 90) + ")";
        pw.setAttribute("transform", tf);
        pg.setAttribute("transform", tf);
        pw.style.display = "";
        pg.style.display = "";
      } else {
        fl.setAttribute("d", "");
        fd.setAttribute("d", "");
        pw.style.display = "none";
        pg.style.display = "none";
      }
      if (scoreValue) scoreValue.textContent = String(Math.round(v));
      if (raw < 1) requestAnimationFrame(anim);
    }
    requestAnimationFrame(anim);
  }

  function renderAll(root) {
    (root || document).querySelectorAll(".dv-di-gauge[data-score], .score-gauge-host[data-score]").forEach(render);
  }

  /* Re-render all mounted gauges when the active theme flips, so hex paint
     values resolved from CSS variables stay in sync. */
  function watchTheme() {
    if (typeof MutationObserver === "undefined" || typeof document === "undefined") return;
    var obs = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        if (muts[i].attributeName === "data-theme" || muts[i].attributeName === "class") {
          renderAll(document);
          return;
        }
      }
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
    try {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      (mq.addEventListener || mq.addListener).call(mq, "change", function () { renderAll(document); });
    } catch (e) {}
  }
  if (typeof document !== "undefined") watchTheme();

  global.ScoreGauge = {
    render: render,
    renderAll: renderAll
  };
})(typeof window !== "undefined" ? window : this);
