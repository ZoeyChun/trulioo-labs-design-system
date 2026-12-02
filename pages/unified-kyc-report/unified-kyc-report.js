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
      if (e.key === 'ArrowRight') { next = tabs[(i + 1) % tabs.length]; }
      else if (e.key === 'ArrowLeft') { next = tabs[(i - 1 + tabs.length) % tabs.length]; }
      else if (e.key === 'Home') { next = tabs[0]; }
      else if (e.key === 'End') { next = tabs[tabs.length - 1]; }
      if (next) { e.preventDefault(); activate(next.dataset.tab, true); }
    });
  });

  document.addEventListener('click', function (e) {
    var go = e.target.closest('[data-goto]');
    if (go) { activate(go.dataset.goto); window.scrollTo({ top: 0 }); return; }

    var head = e.target.closest('.ukr-group__head');
    if (head) {
      var group = head.parentElement;
      var open = group.classList.toggle('is-open');
      head.setAttribute('aria-expanded', open ? 'true' : 'false');
      return;
    }

    var more = e.target.closest('[data-more]');
    if (more) {
      var extra = more.parentElement.querySelector('.ukr-extra');
      if (extra) { extra.hidden = false; }
      more.remove();
      return;
    }

    var moreList = e.target.closest('[data-more-list]');
    if (moreList) {
      moreList.parentElement.querySelectorAll('.ukr-extra').forEach(function (el) { el.hidden = false; });
      moreList.remove();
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
      });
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
      // "+N more" on the matched-faces grid: slideshow of every matched face.
      var faces = btn.parentElement.querySelectorAll('.ukr-face:not(.ukr-face--more) img');
      var srcs = Array.prototype.map.call(faces, function (f) { return f.getAttribute('src'); })
        .concat((btn.dataset.viewerExtra || '').split(',').filter(Boolean));
      srcs.forEach(function (s, n) {
        items.push({ title: 'Matched face ' + (n + 1), src: s, alt: 'Matched face ' + (n + 1) });
      });
      start = Math.min(faces.length, items.length - 1);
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
      scope.__ukr = { filter: 'all' };
      // Remember the source order so Clear can restore it.
      containers(scope).forEach(function (c) {
        Array.prototype.forEach.call(c.children, function (g, i) { g.dataset.i = i; });
        c.querySelectorAll('tbody').forEach(function (tb) {
          Array.prototype.forEach.call(tb.rows, function (r, i) { r.dataset.i = i; });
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
    var st = state(scope), f = st.filter, any = false;
    scope.classList.toggle('ukr-filtering', f !== 'all');
    containers(scope).forEach(function (c) {
      var live = !c.closest('[hidden]');
      c.querySelectorAll('.ukr-group').forEach(function (g) {
        var shown = 0;
        g.querySelectorAll('tr[data-result]').forEach(function (r) {
          var ok = f === 'all' || r.dataset.result === f;
          r.hidden = !ok;
          if (ok) { shown++; }
        });
        g.hidden = f !== 'all' && shown === 0;
        if (f !== 'all' && shown > 0) {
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
  }

  function check(items, value) {
    items.forEach(function (it) {
      var on = it.dataset.ukrFilter === value || it.dataset.ukrSort === value;
      it.setAttribute('aria-checked', on ? 'true' : 'false');
      it.classList.toggle('tds-action-list-item--selected', on);
    });
  }

  document.querySelectorAll('[data-ukr-filter-menu]').forEach(function (menu) {
    var scope = scopeOf(menu), items = Array.prototype.slice.call(menu.querySelectorAll('[data-ukr-filter]'));
    var label = menu.querySelector('[data-ukr-filter-label]');
    function set(value, text) {
      state(scope).filter = value;
      check(items, value);
      menu.classList.toggle('tds-filter-button--selected', value !== 'all');
      label.textContent = value === 'all' ? '' : text;
      refresh(scope);
    }
    items.forEach(function (it) { it.addEventListener('click', function () { set(it.dataset.ukrFilter, labelOf(it)); }); });
    menu.__ukrReset = function () { set('all', ''); };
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
