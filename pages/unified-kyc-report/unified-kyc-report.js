/* Unified KYC Report — tab switching, signal-group accordions, "N more" reveals.
   Static reference behaviour only. */
(function () {
  'use strict';

  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"][data-tab]'));
  var panels = {};
  tabs.forEach(function (t) { panels[t.dataset.tab] = document.getElementById(t.getAttribute('aria-controls')); });

  function activate(name, focus) {
    if (!panels[name]) { name = 'overview'; }
    tabs.forEach(function (t) {
      var on = t.dataset.tab === name;
      t.classList.toggle('tds-tab-item--active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (on && focus) { t.focus(); }
    });
    Object.keys(panels).forEach(function (k) { panels[k].hidden = k !== name; });
    if (name === 'device' && window.ScoreGauge) { window.ScoreGauge.renderAll(panels[name]); }
    try { history.replaceState(null, '', '#' + name); } catch (e) { /* file:// or sandboxed */ }
  }

  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { activate(t.dataset.tab); });
    t.addEventListener('keydown', function (e) {
      var next = null;
      var vis = tabs.filter(function (x) { return !x.hidden; });
      var vi = vis.indexOf(t);
      if (e.key === 'ArrowRight') { next = vis[(vi + 1) % vis.length]; }
      else if (e.key === 'ArrowLeft') { next = vis[(vi - 1 + vis.length) % vis.length]; }
      else if (e.key === 'Home') { next = vis[0]; }
      else if (e.key === 'End') { next = vis[vis.length - 1]; }
      if (next) { e.preventDefault(); activate(next.dataset.tab, true); }
    });
  });

  document.addEventListener('click', function (e) {
    var go = e.target.closest('[data-goto]');
    if (go) { activate(go.dataset.goto); window.scrollTo({ top: 0 }); return; }

    var accHead = e.target.closest('.tds-accordion__header');
    if (accHead) {
      var acc = accHead.closest('.tds-accordion');
      var isOpen = acc.classList.toggle('tds-accordion--expanded');
      accHead.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      return;
    }

    var head = e.target.closest('.ukr-group__head');
    if (head) {
      var group = head.parentElement;
      var open = group.classList.toggle('is-open');
      head.setAttribute('aria-expanded', open ? 'true' : 'false');
      return;
    }

    var more = e.target.closest('[data-more], [data-more-list]');
    if (more) {
      window.ukrToggleMore(more);
      return;
    }

    var jump = e.target.closest('[data-ukr-jump]');
    if (jump) {
      var target = document.getElementById(jump.dataset.ukrJump);
      if (target) {
        target.classList.add('is-open');
        target.querySelector('.ukr-group__head').setAttribute('aria-expanded', 'true');
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    var expandAll = e.target.closest('[data-expand-all]');
    if (expandAll) {
      var scope = expandAll.closest('.ukr-main');
      var groups = Array.prototype.filter.call(scope.querySelectorAll('.ukr-group'), function (g) { return !g.closest('[hidden]'); });
      var anyClosed = groups.some( function (g) { return !g.classList.contains('is-open'); });
      groups.forEach(function (g) {
        g.classList.toggle('is-open', anyClosed);
        g.querySelector('.ukr-group__head').setAttribute('aria-expanded', anyClosed ? 'true' : 'false');
        if (anyClosed) { window.ukrRevealRows(g); }
      });
      if (!anyClosed) { window.ukrApplyRowCap(scope); }
      expandAll.querySelector('[data-expand-label]').textContent = anyClosed ? 'Collapse All' : 'Expand All';
      return;
    }

    var docBtn = e.target.closest('.ukr-doc-list button');
    if (docBtn) {
      docBtn.closest('.ukr-doc-list').querySelectorAll('button').forEach(function (b) { b.removeAttribute('aria-current'); });
      docBtn.setAttribute('aria-current', 'true');
      // Swap every document-specific block (images, summary, details, signals); client details are shared.
      var kind = docBtn.dataset.docSelect;
      document.querySelectorAll('#panel-document [data-doc]').forEach(function (el) { el.hidden = el.dataset.doc !== kind; });
      var toggle = document.querySelector('#panel-document [data-expand-label]');
      if (toggle) { toggle.textContent = 'Expand All'; }
      if (window.ukrRefreshSignals) { window.ukrRefreshSignals(); }
      return;
    }

    var copy = e.target.closest('[data-copy]');
    if (copy && navigator.clipboard) {
      navigator.clipboard.writeText(copy.dataset.copy).catch(function () {});
    }
  });

  activate((location.hash || '').replace('#', '') || 'overview');
})();

/* Raw Data modal — sample payloads per source, tab switching and copy */
(function () {
  'use strict';

  var sources = ['Citizen', 'Consumer', 'Credit Agency'];
  function match(v) { return { Input: v, Citizen: 'Match', Consumer: 'Match', CreditAgency: 'Match' }; }

  var data = {
    eid: {
      Provider: 'iDIN', Bank: 'ING', Status: 'Completed', SchemeAssuranceLevel: 'Substantial',
      Identity: {
        FullName: 'Jane Doe', DateOfBirth: '1989-08-03', Gender: 'Female',
        Address: '910 Government Street, Victoria BC V8W 3Y8', Nationality: 'Canada',
        EmailAddress: 'jane.doe@example.com', PhoneNumber: '+1 250 555 0142'
      }
    },
    docs: {
      Documents: [
        { Type: 'DriversLicense', Country: 'Canada', JurisdictionCode: 'CA-BC', DocumentNumber: '1234568', DateOfIssue: '2017-11-30', DateOfExpiry: '2025-11-30', SignalsChecked: 40, Failed: 0 },
        { Type: 'Passport', Country: 'Canada', JurisdictionCode: 'CA', DocumentNumber: 'GA123456', DateOfIssue: '2021-03-15', DateOfExpiry: '2031-03-15', SignalsChecked: 39, Failed: 0 },
        { Type: 'NationalIdCard', Country: 'Canada', JurisdictionCode: 'CA', DocumentNumber: '7745329018', DateOfIssue: '2022-06-20', DateOfExpiry: '2032-06-20', SignalsChecked: 41, Failed: 0 }
      ]
    },
    device: {
      DeviceId: '3045489E05849546', CreatedAt: '2026-07-05T15:30:00Z', RiskScore: 17, RiskLevel: 'Low',
      DeviceInformation: { Language: 'en-US', Timezone: 'UTC-07', Battery: '23%', FirstSeen: '2026-02-06T05:47:53Z' },
      RiskIndicators: ['Trusted browser and operating system', 'Stable location and timezone', 'No shared-device activity'],
      RiskOutputs: [
        { Signal: 'Device risk score', Result: '17 / 100', Insight: 'Low risk' },
        { Signal: 'Browser and OS integrity', Result: 'Trusted', Insight: 'No Risk' },
        { Signal: 'Emulator or virtual machine', Result: 'Not detected', Insight: 'No Risk' },
        { Signal: 'Remote access software', Result: 'Not detected', Insight: 'No Risk' }
      ]
    },
    kyc: {
      Summary: { Status: 'Match', OverallMatch: true },
      OmittedDatasources: [
        { Source: 'Citizen', Reason: 'Error 4001: Missing required field MobileNumber' },
        { Source: 'Credit Agency', Reason: 'Error 4001: Missing required field MobileNumber' },
        { Source: 'Electoral Roll', Reason: 'Error 4001: Missing required field MobileNumber' },
        { Source: 'Global Phone Directory', Reason: 'Error 4001: Missing required field MobileNumber' }
      ],
      MatchSignals: {
        Name: { FirstName: match('Jane'), MiddleName: { Input: null, Citizen: 'Missing', Consumer: 'Missing', CreditAgency: 'Missing' }, LastName: match('Doe') },
        DateOfBirth: { DayOfBirth: match('03'), MonthOfBirth: match('08'), YearOfBirth: match('1989') },
        Address: {
          StreetNumber: match('910'), StreetName: match('Government Street'), City: match('Victoria'),
          Province: match('BC'), PostalCode: match('V8W 3Y8'), Country: match('Canada')
        },
        Phone: { PhoneNumber: { Input: '+1 250 555 0142', Citizen: 'Match', Consumer: 'Missing', CreditAgency: 'Match' } }
      }
    }
  };

  var dialog = document.getElementById('ukr-raw-dialog');
  if (!dialog) { return; }
  var code = document.getElementById('ukr-raw-code');
  var tabs = dialog.querySelectorAll('[data-raw-tab]');
  var current = 'kyc';

  function show(key) {
    current = key;
    tabs.forEach(function (t) {
      var on = t.dataset.rawTab === key;
      t.classList.toggle('tds-tab-item--active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    code.textContent = JSON.stringify(data[key], null, 2);
    code.scrollTop = 0;
  }

  tabs.forEach(function (t) { t.addEventListener('click', function () { show(t.dataset.rawTab); }); });

  var copyBtn = dialog.querySelector('[data-raw-copy]');
  var copyLabel = dialog.querySelector('[data-raw-copy-label]');
  copyBtn.addEventListener('click', function () {
    var done = function () {
      copyLabel.textContent = 'Copied';
      setTimeout(function () { copyLabel.textContent = 'Copy'; }, 1500);
    };
    if (navigator.clipboard) { navigator.clipboard.writeText(code.textContent).then(done, function () {}); }
  });

  document.querySelector('[data-dialog-open="ukr-raw-dialog"]').addEventListener('click', function () { show(current); });
  show(current);
})();

/* Image viewer modal — opened by any expand button; zoom, pan, reset and a thumbnail strip
   for images that belong together (front / back of a document). */
(function () {
  'use strict';

  var dialog = document.getElementById('ukr-viewer-dialog');
  if (!dialog) { return; }

  var MIN = 1, MAX = 4, STEP = 0.5;
  var titleEl = document.getElementById('ukr-viewer-title');
  var stage = document.getElementById('ukr-viewer-stage');
  var img = document.getElementById('ukr-viewer-img');
  var thumbs = document.getElementById('ukr-viewer-thumbs');
  var zoomIn = dialog.querySelector('[data-viewer-zoom="in"]');
  var zoomOut = dialog.querySelector('[data-viewer-zoom="out"]');
  var zoomReset = dialog.querySelector('[data-viewer-zoom="reset"]');

  var items = [], index = 0, scale = 1, tx = 0, ty = 0;

  function sentence(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  function clampPan() {
    var maxX = Math.max(0, (img.offsetWidth * scale - stage.clientWidth) / 2);
    var maxY = Math.max(0, (img.offsetHeight * scale - stage.clientHeight) / 2);
    tx = Math.min(maxX, Math.max(-maxX, tx));
    ty = Math.min(maxY, Math.max(-maxY, ty));
  }

  function apply() {
    if (scale <= MIN) { scale = MIN; tx = 0; ty = 0; }
    clampPan();
    img.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')';
    stage.classList.toggle('is-zoomed', scale > MIN);
    zoomIn.disabled = scale >= MAX;
    zoomOut.disabled = scale <= MIN;
    zoomReset.disabled = scale === MIN;
  }

  function setScale(next) { scale = Math.min(MAX, Math.max(MIN, next)); apply(); }

  function show(i) {
    index = i;
    var it = items[i];
    titleEl.textContent = it.title;
    img.src = it.src;
    img.alt = it.alt || it.title;
    scale = 1; tx = 0; ty = 0;
    apply();
    Array.prototype.forEach.call(thumbs.children, function (b, n) { b.setAttribute('aria-selected', n === i ? 'true' : 'false'); });
  }

  function build(btn) {
    var card = btn.closest('.ukr-img-card');
    items = [];
    var start = 0;
    if (btn.hasAttribute('data-viewer-faces')) {
      // Any tile in the matched-faces grid (or "+N more") opens a slideshow of every matched face.
      var grid = btn.closest('.ukr-faces');
      var tiles = grid.querySelectorAll('.ukr-face:not(.ukr-face--more)');
      var moreBtn = grid.querySelector('[data-viewer-extra]');
      var srcs = Array.prototype.map.call(tiles, function (f) { return f.querySelector('img').getAttribute('src'); })
        .concat(moreBtn ? (moreBtn.dataset.viewerExtra || '').split(',').filter(Boolean) : []);
      srcs.forEach(function (s, n) {
        items.push({ title: 'Matched face ' + (n + 1), src: s, alt: 'Matched face ' + (n + 1) });
      });
      var at = Array.prototype.indexOf.call(tiles, btn);
      start = at > -1 ? at : Math.min(tiles.length, items.length - 1);
    } else if (card) {
      var cards = card.parentElement.querySelectorAll(':scope > .ukr-img-card');
      Array.prototype.forEach.call(cards, function (c, n) {
        var im = c.querySelector('img');
        var bar = c.querySelector('.ukr-img-card__bar');
        items.push({ title: bar.firstChild.textContent.trim(), src: im.dataset.viewerSrc || im.getAttribute('src'), alt: im.alt });
        if (c === card) { start = n; }
      });
    } else {
      var im2 = btn.parentElement.querySelector('img');
      items.push({ title: sentence((btn.getAttribute('aria-label') || 'Image').replace(/^Expand\s+/i, '')), src: im2.dataset.viewerSrc || im2.getAttribute('src'), alt: im2.alt });
    }
    thumbs.innerHTML = '';
    if (items.length > 1) {
      items.forEach(function (it, n) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ukr-viewer__thumb';
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-label', it.title);
        var t = document.createElement('img');
        t.src = it.src; t.alt = '';
        b.appendChild(t);
        b.addEventListener('click', function () { show(n); });
        thumbs.appendChild(b);
      });
    }
    show(start);
  }

  // Capture phase: populate before the dialog component opens the modal.
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-viewer]');
    if (btn) { build(btn); }
  }, true);

  zoomIn.addEventListener('click', function () { setScale(scale + STEP); });
  zoomOut.addEventListener('click', function () { setScale(scale - STEP); });
  zoomReset.addEventListener('click', function () { setScale(MIN); });

  stage.addEventListener('wheel', function (e) {
    e.preventDefault();
    setScale(scale + (e.deltaY < 0 ? STEP : -STEP) / 2);
  }, { passive: false });

  stage.addEventListener('dblclick', function () { setScale(scale > MIN ? MIN : 2); });

  var drag = null;
  stage.addEventListener('pointerdown', function (e) {
    if (scale <= MIN) { return; }
    drag = { x: e.clientX - tx, y: e.clientY - ty };
    stage.classList.add('is-dragging');
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', function (e) {
    if (!drag) { return; }
    tx = e.clientX - drag.x; ty = e.clientY - drag.y;
    apply();
  });
  function endDrag() { drag = null; stage.classList.remove('is-dragging'); }
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  document.addEventListener('keydown', function (e) {
    if (dialog.hidden) { return; }
    if (e.key === '+' || e.key === '=') { setScale(scale + STEP); }
    else if (e.key === '-') { setScale(scale - STEP); }
    else if (e.key === '0') { setScale(MIN); }
    else if (e.key === 'ArrowRight' && items.length > 1) { show((index + 1) % items.length); }
    else if (e.key === 'ArrowLeft' && items.length > 1) { show((index - 1 + items.length) % items.length); }
  });
})();


/* Signal row cap — every signal group shows its first CAP rows and folds the rest behind "N More".
   Applies the same way whether the group opens by default or the reader opens it. Re-splits after a sort so the
   cap always follows the current order; "Expand All" reveals the folded rows. */
(function () {
  'use strict';

  var CAP = 5;

  function parts(g) {
    var body = g.querySelector('.ukr-group__body');
    var table = body && body.querySelector('table.ukr-sig-table');
    return table ? { body: body, table: table } : null;
  }

  // Put every row back in the first tbody, in source order, and drop the fold.
  function merge(g) {
    var p = parts(g);
    if (!p) { return; }
    var main = p.table.tBodies[0];
    Array.prototype.forEach.call(main.rows, function (r, i) { if (r.dataset.i === undefined) { r.dataset.i = i; } });
    Array.prototype.slice.call(p.table.querySelectorAll('tbody.ukr-extra')).forEach(function (ex) {
      Array.prototype.slice.call(ex.rows).forEach(function (r) {
        if (r.dataset.i === undefined) { r.dataset.i = main.rows.length; }
        main.appendChild(r);
      });
      ex.remove();
    });
    Array.prototype.forEach.call(p.body.querySelectorAll(':scope > .ukr-more[data-more]'), function (m) { m.remove(); });
  }

  function split(g) {
    var p = parts(g);
    if (!p) { return; }
    var rows = Array.prototype.slice.call(p.table.tBodies[0].rows).filter(function (r) { return r.hasAttribute('data-result'); });
    if (rows.length <= CAP) { return; }
    var extra = document.createElement('tbody');
    extra.className = 'ukr-extra';
    extra.hidden = true;
    rows.slice(CAP).forEach(function (r) { extra.appendChild(r); });
    p.table.appendChild(extra);
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ukr-more';
    b.setAttribute('data-more', '');
    b.innerHTML = '<svg width="12" height="12" aria-hidden="true"><use href="#i-plus"/></svg><span>' + (rows.length - CAP) + ' More</span>';
    p.body.appendChild(b);
  }

  function groupsIn(root) { return Array.prototype.slice.call((root || document).querySelectorAll('.ukr-group')); }

  window.ukrUncapRows = function (root) { groupsIn(root).forEach(merge); };
  window.ukrApplyRowCap = function (root) { groupsIn(root).forEach(function (g) { merge(g); split(g); }); };
  // "+ N more" and "Show less" are one button: it flips the folded rows and its own label.
  function setMore(btn, expanded) {
    var label = btn.querySelector('span');
    var icon = btn.querySelector('use');
    if (!btn.dataset.label) { btn.dataset.label = label.textContent; }
    Array.prototype.forEach.call(btn.parentElement.querySelectorAll('.ukr-extra'), function (el) { el.hidden = !expanded; });
    label.textContent = expanded ? 'Show less' : btn.dataset.label;
    icon.setAttribute('href', expanded ? '#i-minus-plain' : '#i-plus');
    btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  }
  window.ukrToggleMore = function (btn) { setMore(btn, btn.getAttribute('aria-expanded') !== 'true'); };
  window.ukrRevealRows = function (g) {
    Array.prototype.forEach.call(g.querySelectorAll('.ukr-more[data-more]'), function (m) { setMore(m, true); });
  };

  // Risk Indicators (a plain list, not an accordion) follow the same cap.
  function capLists(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll('ul.ukr-indicators'), function (ul) {
      var items = Array.prototype.slice.call(ul.children);
      var host = ul.parentElement;
      Array.prototype.forEach.call(host.querySelectorAll(':scope > .ukr-more[data-more-list]'), function (m) { m.remove(); });
      items.forEach(function (li, i) {
        li.classList.toggle('ukr-extra', i >= CAP);
        li.hidden = i >= CAP;
      });
      if (items.length <= CAP) { return; }
      var n = items.length - CAP;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ukr-more';
      b.style.marginLeft = '0';
      b.setAttribute('data-more-list', '');
      b.innerHTML = '<svg width="12" height="12" aria-hidden="true"><use href="#i-plus"/></svg><span>' + n + ' more indicator' + (n === 1 ? '' : 's') + '</span>';
      ul.insertAdjacentElement('afterend', b);
    });
  }

  window.ukrApplyRowCap(document);
  capLists(document);
})();


/* Signals toolbar — Filter and Sort built from the TDS FilterButton / SortButton / DropdownPanel.
   dropdown-panel.js owns open, close and positioning; this wires what the menu items do. */
(function () {
  'use strict';

  var DEFAULT_SORT = 'severity-desc';

  function scopeOf(menu) { return menu.closest('.ukr-main'); }
  function containers(scope) { return Array.prototype.slice.call(scope.querySelectorAll('.ukr-signals')); }
  function labelOf(item) { return item.querySelector('.tds-action-list-item__label').textContent; }

  function state(scope) {
    if (!scope.__ukr) {
      scope.__ukr = { filter: [] };
      // Remember the source order so Clear can restore it.
      containers(scope).forEach(function (c) {
        Array.prototype.forEach.call(c.children, function (g, i) { g.dataset.i = i; });
        c.querySelectorAll('tbody').forEach(function (tb) {
          Array.prototype.forEach.call(tb.rows, function (r, i) { if (r.dataset.i === undefined) { r.dataset.i = i; } });
        });
      });
      var empty = document.createElement('p');
      empty.className = 'ukr-empty';
      empty.hidden = true;
      empty.textContent = 'No signals match this filter.';
      scope.appendChild(empty);
      scope.__ukr.empty = empty;
    }
    return scope.__ukr;
  }

  function refresh(scope) {
    var st = state(scope), f = st.filter, none = f.length === 0, any = false;
    scope.classList.toggle('ukr-filtering', !none);
    containers(scope).forEach(function (c) {
      var live = !c.closest('[hidden]');
      c.querySelectorAll('.ukr-group').forEach(function (g) {
        var shown = 0;
        g.querySelectorAll('tr[data-result]').forEach(function (r) {
          var ok = none || f.indexOf(r.dataset.result) !== -1;
          r.hidden = !ok;
          if (ok) { shown++; }
        });
        g.hidden = !none && shown === 0;
        if (!none && shown > 0) {
          g.classList.add('is-open');
          g.querySelector('.ukr-group__head').setAttribute('aria-expanded', 'true');
        }
        if (!g.hidden && live) { any = true; }
      });
    });
    st.empty.hidden = any;
  }
  window.ukrRefreshSignals = function () {
    document.querySelectorAll('.ukr-main').forEach(function (s) { if (s.__ukr) { refresh(s); } });
  };

  function groupName(g) {
    return Array.prototype.filter.call(g.querySelector('.ukr-group__head').childNodes, function (n) { return n.nodeType === 3; })
      .map(function (n) { return n.textContent; }).join('').trim().toLowerCase();
  }
  function groupSeverity(g) {
    return Array.prototype.reduce.call(g.querySelectorAll('tr[data-severity]'), function (m, r) { return Math.max(m, +r.dataset.severity); }, 0);
  }
  function rowName(r) { return (r.cells[0].querySelector('b') || r.cells[0]).textContent.trim().toLowerCase(); }
  function bySource(a, b) { return (+a.dataset.i) - (+b.dataset.i); }

  function sortScope(scope, mode) {
    window.ukrUncapRows(scope);
    containers(scope).forEach(function (c) {
      var groups = Array.prototype.filter.call(c.children, function (g) { return g.classList.contains('ukr-group'); });
      groups.sort(function (a, b) {
        if (mode === 'name') { return groupName(a).localeCompare(groupName(b)) || bySource(a, b); }
        if (mode === 'severity-asc') { return (groupSeverity(a) - groupSeverity(b)) || bySource(a, b); }
        if (mode === 'severity-desc') { return (groupSeverity(b) - groupSeverity(a)) || bySource(a, b); }
        return bySource(a, b);
      }).forEach(function (g) { c.appendChild(g); });
      c.querySelectorAll('tbody').forEach(function (tb) {
        Array.prototype.slice.call(tb.rows).sort(function (a, b) {
          if (mode === 'name') { return rowName(a).localeCompare(rowName(b)) || bySource(a, b); }
          if (mode === 'severity-asc') { return (+a.dataset.severity - +b.dataset.severity) || bySource(a, b); }
          if (mode === 'severity-desc') { return (+b.dataset.severity - +a.dataset.severity) || bySource(a, b); }
          return bySource(a, b);
        }).forEach(function (r) { tb.appendChild(r); });
      });
    });
    window.ukrApplyRowCap(scope);
  }

  function check(items, value) {
    items.forEach(function (it) {
      var on = it.dataset.ukrFilter === value || it.dataset.ukrSort === value;
      it.setAttribute('aria-checked', on ? 'true' : 'false');
      it.classList.toggle('tds-action-list-item--selected', on);
    });
  }

  // Filter is multi-select: every ticked status shows; nothing ticked shows everything.
  document.querySelectorAll('[data-ukr-filter-menu]').forEach(function (menu) {
    var scope = scopeOf(menu), boxes = Array.prototype.slice.call(menu.querySelectorAll('input[data-ukr-filter]'));
    var label = menu.querySelector('[data-ukr-filter-label]');
    var counter = menu.querySelector('[data-ukr-filter-count]');
    function sync() {
      var on = boxes.filter(function (b) { return b.checked; });
      state(scope).filter = on.map(function (b) { return b.dataset.ukrFilter; });
      menu.classList.toggle('tds-filter-button--selected', on.length > 0);
      menu.classList.toggle('tds-filter-button--multi', on.length > 1);
      label.textContent = on.length ? labelOf(on[0].closest('label')) : '';
      counter.textContent = on.length > 1 ? '+' + (on.length - 1) : '';
      refresh(scope);
    }
    boxes.forEach(function (b) { b.addEventListener('change', sync); });
    menu.__ukrReset = function () { boxes.forEach(function (b) { b.checked = false; }); sync(); };
  });

  document.querySelectorAll('[data-ukr-sort-menu]').forEach(function (menu) {
    var scope = scopeOf(menu), items = Array.prototype.slice.call(menu.querySelectorAll('[data-ukr-sort]'));
    var label = menu.querySelector('[data-ukr-sort-label]');
    state(scope);
    items.forEach(function (it) {
      it.addEventListener('click', function () {
        var v = it.dataset.ukrSort;
        check(items, v);
        menu.classList.toggle('tds-sort-button--selected', v !== DEFAULT_SORT);
        label.textContent = labelOf(it);
        sortScope(scope, v);
      });
    });
    // The clear (x) button restores the source order and the default selection.
    menu.__ukrReset = function () {
      check(items, DEFAULT_SORT);
      label.textContent = '';
      sortScope(scope, 'original');
    };
  });

  // dropdown-panel.js resets the button's own state, then fires these events on the menu.
  document.addEventListener('tds-filter-clear', function (e) {
    var m = e.target.closest('[data-ukr-filter-menu]');
    if (m && m.__ukrReset) { m.__ukrReset(); }
  });
  document.addEventListener('tds-sort-clear', function (e) {
    var m = e.target.closest('[data-ukr-sort-menu]');
    if (m && m.__ukrReset) { m.__ukrReset(); }
  });

  if (window.TdsDropdownPanel) { window.TdsDropdownPanel.initMenus(document); }
})();


/* Report states — variants from the Tweaks menu, and the skeleton → loaded / no data / error flow.
   One attribute pair on <main class="ukr-page"> (data-variant, data-state) drives all the CSS. */
(function () {
  'use strict';

  var page = document.querySelector('.ukr-page');
  if (!page) { return; }

  var LOAD_MS = 1400;
  var live = page.querySelector('[data-ukr-live]');
  var tag = page.querySelector('[data-ukr-tag]');
  var hero = page.querySelector('[data-ukr-hero]');
  var heroTitle = page.querySelector('[data-ukr-verdict-title]');
  var reasons = page.querySelector('[data-ukr-reasons]');
  var photo = page.querySelector('[data-ukr-photo]');
  var tweaks = page.querySelector('[data-ukr-tweaks]');
  var actions = page.querySelectorAll('.ukr-head__actions button');

  function reason(ok, text) {
    return '<li><i class="fa-regular ' + (ok ? 'fa-circle-check ukr-pos' : 'fa-circle-xmark ukr-neg') + '" style="font-size:16px" aria-hidden="true"></i>' + text + '</li>';
  }

  var FAILED = [
    reason(false, 'Face match of 41% is below the 80% acceptance threshold.'),
    reason(false, 'Liveness check failed. Possible presentation attack detected.'),
    reason(true, 'Document is valid and not expired.')
  ].join('');

  // The loaded Overview verdict, captured once, is the "verified" variant.
  var heroNote = document.createElement('p');
  heroNote.className = 'ukr-hero__note';
  heroTitle.insertAdjacentElement('afterend', heroNote);

  var VARIANTS = {
    'verified': { label: 'Verified', state: 'ready', tag: ['tds-tag--positive', 'Verified'], title: 'Verified', reasons: reasons.innerHTML, hero: '', photo: 'assets/face-portrait.png', doc: false },
    'review': { label: 'Review', state: 'ready', tag: ['tds-tag--intermediate', 'Review'], title: 'Review', reasons: FAILED, hero: 'ukr-hero__verdict--review', photo: 'assets/license-front.png', doc: true },
    'not-verified': { label: 'Not Verified', state: 'ready', tag: ['tds-tag--negative', 'Not Verified'], title: 'Not Verified', reasons: FAILED, hero: 'ukr-hero__verdict--negative', photo: 'assets/face-portrait.png', doc: false },
    // Scenarios: a service with no data (not used, or not completed) has its tab hidden, as in CPortal and Labs.
    'only-docv': { label: 'Scenario 1: DocV only', state: 'ready', tag: ['tds-tag--positive', 'Verified'], title: 'Verified', reasons: reasons.innerHTML, hero: '', photo: 'assets/face-portrait.png', doc: false, hideTabs: ['eid', 'device'] },
    'partial': { label: 'Scenario 2: KYC Docs abandoned, DI error', state: 'ready', tag: ['tds-tag--positive', 'Verified'], title: 'Verified', reasons: reasons.innerHTML, hero: '', photo: 'assets/face-portrait.png', doc: false, hideTabs: ['document', 'biometrics', 'device', 'insights'],
      // Overview evidence cards that show a status instead of a result (no "View" link), plus their order
      evidence: {
        document: { eyebrow: 'KYC Docs', icon: 'arrow-right-from-bracket', title: 'Abandoned', desc: 'Transaction was not competed', order: 2 },
        device: { eyebrow: 'Device Intelligence', icon: 'circle-exclamation', title: 'Error', desc: 'Transaction was not competed', negative: true, order: 3 },
        kyc: { order: 1 }
      } },
    'no-data': { label: 'No data', state: 'empty', title: 'No verification data', note: 'Results appear here once this transaction has been run.' },
    'error': { label: 'Error', state: 'error', title: 'Something went wrong', note: 'We couldn’t load this report. Try again later.' }
  };

  /* ---------- Per-panel state bodies ---------- */

  function bones(n, cls) { var s = ''; for (var i = 0; i < n; i++) { s += '<span class="ukr-bone ' + (cls || '') + '"></span>'; } return s; }
  function bone(w, h, extra) { return '<span class="ukr-bone ' + (extra || '') + '" style="width:' + w + ';height:' + (h || '12px') + '"></span>'; }
  function row(wl, wr) { return '<div class="ukr-sk-row">' + bone(wl, '12px') + bone(wr, '12px') + '</div>'; }

  function overviewSkeleton() {
    var reasonsSk = '';
    [88, 96, 74].forEach(function (w) { reasonsSk += '<div class="ukr-sk-reason"><span class="ukr-bone ukr-bone--circle"></span>' + bone(w + '%', '12px') + '</div>'; });
    var ev = '';
    for (var i = 0; i < 5; i++) {
      ev += '<div class="ukr-sk-ev"><span class="ukr-bone ukr-bone--icon"></span><div class="ukr-sk-ev__text">' + bone('64px', '10px') + bone('70%', '16px') + bone('90%', '10px') + '</div>' + bone('64px', '24px') + '</div>';
    }
    return '<div class="ukr-sk" aria-hidden="true">'
      + '<div class="ukr-hero">'
      +   '<div class="ukr-sk-verdict"><div class="ukr-sk-photo"><span class="ukr-bone ukr-bone--fill"></span></div>'
      +   '<div class="ukr-sk-body">' + bone('150px', '28px') + '<div>' + reasonsSk + '</div></div></div>'
      +   '<div class="ukr-hero__aside"><div class="ukr-card"><div class="ukr-sk-rows">' + bone('96px', '10px') + bone('70%', '14px') + bone('96px', '10px') + bone('60%', '14px') + bone('96px', '10px') + bone('85%', '14px') + '</div></div>'
      +   '<div class="ukr-card"><div class="ukr-sk-rows">' + bone('80px', '10px') + '<div class="ukr-sk-row">' + bone('48px', '20px') + bone('90px', '8px', 'ukr-bone--pill') + bone('64px', '20px', 'ukr-bone--pill') + '</div></div></div></div>'
      + '</div>'
      + bone('300px', '24px')
      + '<div class="ukr-evidence">' + ev + '</div>'
      + '<div class="ukr-card ukr-sk-table">' + bone('160px', '20px') + row('18%', '12%') + row('22%', '30%') + row('16%', '24%') + row('28%', '34%') + '</div>'
      + '</div>';
  }

  function genericSkeleton() {
    var side = '<div class="ukr-card"><div class="ukr-sk-rows">' + bone('120px', '16px') + row('40%', '30%') + row('34%', '36%') + row('44%', '24%') + '</div></div>';
    var groups = '';
    for (var i = 0; i < 4; i++) {
      groups += '<div class="ukr-sk-group">' + bone('180px', '14px') + row('46%', '12%') + row('52%', '12%') + '</div>';
    }
    return '<div class="ukr-sk" aria-hidden="true"><div class="ukr-cols"><aside class="ukr-side">' + side + side + '</aside><div class="ukr-main"><div class="ukr-card">' + bone('96px', '20px') + groups + '</div></div></div></div>';
  }

  Array.prototype.forEach.call(page.querySelectorAll('.ukr-panel'), function (panel) {
    var key = panel.id.replace('panel-', '');
    var wrap = document.createElement('div');
    wrap.className = 'ukr-state ukr-state--loading';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = key === 'overview' ? overviewSkeleton() : genericSkeleton();
    // The skeleton carries its own layout; unwrap so its children sit directly in the panel's flow.
    panel.appendChild(wrap);
  });

  /* ---------- No data / error: the dashed box goes inside each existing container ---------- */

  function hollowHtml(cls) {
    return '<div class="ukr-hollow ukr-hollow--empty ' + cls + '"><p class="ukr-state__title">No data to show</p><p class="ukr-state__note">Results appear here once this transaction has been run.</p></div>'
         + '<div class="ukr-hollow ukr-hollow--error ' + cls + '"><p class="ukr-state__title">Something went wrong</p><p class="ukr-state__note">We couldn’t load this section. Try again later.</p></div>';
  }

  Array.prototype.forEach.call(page.querySelectorAll('.ukr-panel'), function (panel) {
    // Cards with a title: the box replaces everything under the title
    Array.prototype.forEach.call(panel.querySelectorAll('.ukr-card'), function (card) {
      if (card.matches('details, .ukr-risk-card') || card.closest('.ukr-hero__aside')) { return; }
      var title = card.querySelector(':scope > .ukr-card__title, :scope > .ukr-h2');
      if (!title) { return; }
      card.classList.add('ukr-hollow-host');
      title.insertAdjacentHTML('afterend', hollowHtml(''));
    });
    // Overview evidence cards sit under their own heading
    var ev = panel.querySelector('.ukr-evidence');
    if (ev) { ev.insertAdjacentHTML('afterend', hollowHtml('ukr-hollow--block')); }
    // Main-column content (signal groups, tables, indicators): the box follows its section heading
    Array.prototype.forEach.call(panel.querySelectorAll('.ukr-main :is(.ukr-signals, .ukr-table, .ukr-indicators)'), function (blk) {
      blk.insertAdjacentHTML('afterend', hollowHtml('ukr-hollow--block'));
      // Per-document signal blocks carry data-doc; the box must follow the document switcher too.
      if (blk.dataset.doc) {
        [blk.nextElementSibling, blk.nextElementSibling.nextElementSibling].forEach(function (h) {
          h.dataset.doc = blk.dataset.doc;
          h.hidden = blk.hidden;
        });
      }
    });
  });

  /* ---------- Variants ---------- */

  function paintVariant(v) {
    if (v.state !== 'ready') {
      // Same container as the verdict, in neutral grey, carrying the headline
      hero.className = 'ukr-hero__verdict ukr-hero__verdict--neutral';
      heroTitle.textContent = v.title;
      heroNote.textContent = v.note;
      return;
    }
    tag.className = 'tds-tag tds-tag--md ' + v.tag[0];
    tag.textContent = v.tag[1];
    heroTitle.textContent = v.title;
    reasons.innerHTML = v.reasons;
    hero.className = 'ukr-hero__verdict' + (v.hero ? ' ' + v.hero : '');
    photo.src = v.photo;
    photo.alt = v.doc ? 'Submitted document for Jane Doe' : 'Captured selfie of Jane Doe';
    photo.classList.toggle('ukr-portrait--doc', v.doc);
    photo.classList.toggle('ukr-portrait--grey', !v.doc);
  }

  var timer = null;

  // Hide the tabs (and the Overview evidence cards that link to them) for services without data.
  function applyTabs(hide, evidence) {
    hide = hide || [];
    evidence = evidence || {};
    Array.prototype.forEach.call(document.querySelectorAll('[role="tab"][data-tab]'), function (t) {
      t.hidden = hide.indexOf(t.dataset.tab) !== -1;
    });
    Array.prototype.forEach.call(page.querySelectorAll('.ukr-ev'), function (ev) {
      var goBtn = ev.querySelector('[data-goto]');
      var key = ev.dataset.ukrEv || (goBtn && goBtn.dataset.goto);
      if (key && !ev.dataset.ukrEv) { ev.dataset.ukrEv = key; ev.__orig = ev.innerHTML; }
      var st = evidence[key];
      ev.hidden = hide.indexOf(key) !== -1 && !(st && st.title);
      ev.style.order = st && st.order ? st.order : '';
      if (ev.__orig !== undefined) { ev.innerHTML = ev.__orig; }
      if (st && st.title) {
        ev.querySelector('.ukr-ev__eyebrow').textContent = st.eyebrow;
        var h = ev.querySelector('.ukr-ev__title');
        h.className = 'ukr-ev__title ukr-ev__title--status' + (st.negative ? ' ukr-ev__title--negative' : '');
        h.innerHTML = '<i class="fa7 fa7-regular" aria-hidden="true">' + st.icon + '</i>' + st.title;
        ev.querySelector('.ukr-ev__desc').textContent = st.desc;
        var act = ev.querySelector('[data-goto]');
        if (act) { act.parentNode.remove(); }
      }
    });
    // If the open tab just disappeared, fall back to Overview.
    var active = document.querySelector('[role="tab"].tds-tab-item--active');
    if (active && active.hidden) { active.click(); document.getElementById('tab-overview').click(); }
  }

  function setState(state) {
    page.dataset.state = state;
    if (state === 'loading') { page.setAttribute('aria-busy', 'true'); } else { page.removeAttribute('aria-busy'); }
    Array.prototype.forEach.call(actions, function (b) { b.disabled = state !== 'ready'; });
    if (live) {
      live.textContent = state === 'loading' ? 'Loading report…' : state === 'empty' ? 'No data to show.' : state === 'error' ? 'The report is unavailable.' : 'Report updated.';
    }
  }

  function show(key, withLoad) {
    var v = VARIANTS[key];
    if (!v) { return; }
    clearTimeout(timer);
    page.dataset.variant = key;
    paintVariant(v);
    applyTabs(v.hideTabs, v.evidence);
    if (tweaks) {
      tweaks.querySelector('[data-ukr-tweaks-label]').textContent = v.label;
      Array.prototype.forEach.call(tweaks.querySelectorAll('[data-ukr-variant]'), function (it) {
        var on = it.dataset.ukrVariant === key;
        it.setAttribute('aria-checked', on ? 'true' : 'false');
        it.classList.toggle('tds-action-list-item--selected', on);
      });
    }
    if (!withLoad) { setState(v.state); return; }
    setState('loading');
    timer = setTimeout(function () {
      setState(v.state);
      // Replay the device gauge if the Device Intelligence tab is the one now showing.
      var dev = document.getElementById('panel-device');
      if (v.state === 'ready' && dev && !dev.hidden && window.ScoreGauge) { window.ScoreGauge.renderAll(dev); }
    }, LOAD_MS);
  }

  if (tweaks) {
    Array.prototype.forEach.call(tweaks.querySelectorAll('[data-ukr-variant]'), function (it) {
      it.addEventListener('click', function () { show(it.dataset.ukrVariant, true); });
    });
  }

  // First paint is the skeleton (data-state="loading" in the markup); the verified report lands after LOAD_MS.
  show('verified', true);

  if (window.TdsDropdownPanel) { window.TdsDropdownPanel.initMenus(document); }
})();
