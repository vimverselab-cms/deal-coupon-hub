/* ============================================================
   TEARLINE — all deals
   Category tabs, search, type/area/style filters, ending-this-week,
   show-expired, sort, merchant band (?store=), URL + local sync.
   ============================================================ */
(function () {
  'use strict';
  var H = window.Hub;
  if (!H) return;
  var esc = H.esc;
  var deals = H.list('deals');
  var DEFAULTS = { cat: 'all', q: '', type: '', area: '', style: '', sort: 'ending', week: false, expired: false, store: '' };
  var VALID = { type: ['', 'code', 'instore', 'nocode'], style: ['', 'percent', 'flat', 'bogo', 'freebie'], sort: ['ending', 'saving', 'newest', 'az'] };

  var el = {
    form: document.getElementById('filters'), q: document.getElementById('f-q'), type: document.getElementById('f-type'),
    area: document.getElementById('f-area'), style: document.getElementById('f-style'), sort: document.getElementById('f-sort'),
    week: document.getElementById('f-week'), expired: document.getElementById('f-expired'), reset: document.getElementById('f-reset'),
    tabs: document.getElementById('deal-tabs'), count: document.getElementById('result-count'), chips: document.getElementById('active-chips'),
    grid: document.getElementById('deal-grid'), empty: document.getElementById('deal-empty'), band: document.getElementById('store-band')
  };
  if (!el.grid) return;

  if (el.area) {
    el.area.innerHTML = '<option value="">All areas</option>' + H.list('areas').map(function (a) {
      return '<option value="' + esc(a.id) + '">' + esc(a.city === 'Dhaka' ? a.name + ', Dhaka' : a.name) + '</option>';
    }).join('');
  }

  /* ---------- state from URL, else saved filters ---------- */
  function clean(s) {
    var o = {};
    Object.keys(DEFAULTS).forEach(function (k) { o[k] = s && s[k] !== undefined && s[k] !== null ? s[k] : DEFAULTS[k]; });
    o.q = String(o.q || '').slice(0, 80);
    if (o.cat !== 'all' && !H.category(o.cat)) o.cat = 'all';
    if (o.area && !H.list('areas').some(function (a) { return a.id === o.area; })) o.area = '';
    ['type', 'style', 'sort'].forEach(function (k) { if (VALID[k].indexOf(o[k]) === -1) o[k] = DEFAULTS[k]; });
    o.week = o.week === true || o.week === '1' || o.week === 'true';
    o.expired = o.expired === true || o.expired === '1' || o.expired === 'true';
    o.store = o.store && H.merchant(o.store) ? o.store : '';
    return o;
  }
  var params;
  try { params = new URLSearchParams(window.location.search); } catch (err) { params = null; }
  var badStore = params && params.get('store') && !H.merchant(params.get('store'));
  var fromUrl = {}, hasUrl = false;
  if (params) Object.keys(DEFAULTS).forEach(function (k) { var v = params.get(k); if (v !== null) { fromUrl[k] = v; hasUrl = true; } });
  var state = hasUrl ? clean(fromUrl) : clean(H.read(H.KEYS.filters, {}));
  if (!hasUrl) state.store = '';

  function save() {
    var s = {}; Object.keys(state).forEach(function (k) { if (k !== 'store' && k !== 'q') s[k] = state[k]; });
    H.write(H.KEYS.filters, s);
  }
  function syncUrl() {
    var p = new URLSearchParams();
    Object.keys(DEFAULTS).forEach(function (k) {
      var v = state[k];
      if (v === DEFAULTS[k] || v === '' || v === false) return;
      p.set(k, v === true ? '1' : v);
    });
    var qs = p.toString();
    try { window.history.replaceState(null, '', '/deals' + (qs ? '?' + qs : '')); } catch (err) { /* file:// */ }
  }
  function toForm() {
    if (el.q) el.q.value = state.q;
    if (el.type) el.type.value = state.type;
    if (el.area) el.area.value = state.area;
    if (el.style) el.style.value = state.style;
    if (el.sort) el.sort.value = state.sort;
    if (el.week) el.week.checked = state.week;
    if (el.expired) el.expired.checked = state.expired;
  }

  /* ---------- merchant band ---------- */
  function drawBand() {
    if (!el.band) return;
    if (badStore && !state.store) {
      el.band.hidden = false;
      el.band.innerHTML = '<div class="error-box" role="status"><p class="font-semibold">That shop is not on the board.</p><p class="mt-1 text-sm">The link may be old. Showing all deals instead.</p></div>';
      return;
    }
    var m = state.store ? H.merchant(state.store) : null;
    if (!m) { el.band.hidden = true; el.band.innerHTML = ''; return; }
    var cat = H.category(m.category);
    el.band.hidden = false;
    el.band.innerHTML = '<div class="panel merchant-band">' + H.monogram(m, 'lg') +
      '<div class="min-w-0"><p class="mono-label">' + esc(cat ? cat.name : '') + ' · since ' + esc(m.since) + '</p><h2 class="h-card mt-1 !text-[1.7rem]">' + esc(m.name) + '</h2>' +
      '<p class="mt-2 text-soft">' + esc(m.about) + '</p>' +
      '<p class="mono-note mt-3"><i data-lucide="map-pin" class="mr-1 inline h-4 w-4 align-[-3px]" aria-hidden="true"></i>' + esc(H.areasText(m.areas)) +
      ' &nbsp;·&nbsp; <i data-lucide="clock" class="mr-1 inline h-4 w-4 align-[-3px]" aria-hidden="true"></i>' + esc(m.hours) + (m.online ? ' &nbsp;·&nbsp; sells online' : '') + '</p>' +
      '<p class="mono-note mt-1">Sample merchant profile</p></div>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-clear-store><i data-lucide="x" class="h-4 w-4" aria-hidden="true"></i>All shops</button></div>';
  }

  /* ---------- filtering ---------- */
  function filtered() {
    var out = deals.filter(function (d) {
      var st = H.status(d);
      if (!state.expired && st.key === 'expired') return false;
      if (state.cat !== 'all' && d.category !== state.cat) return false;
      if (state.store && d.merchant !== state.store) return false;
      if (state.type && d.type !== state.type) return false;
      if (state.style && d.style !== state.style) return false;
      if (state.area && (d.areas || []).indexOf(state.area) === -1) return false;
      if (state.week && !(st.key === 'active' && st.daysLeft <= 7)) return false;
      if (state.q && !H.matches(d, state.q)) return false;
      return true;
    });
    var rank = function (d) { var k = H.status(d).key; return k === 'active' ? 0 : (k === 'upcoming' ? 1 : 2); };
    out.sort(function (a, b) {
      var ra = rank(a), rb = rank(b);
      if (ra !== rb) return ra - rb;
      if (state.sort === 'saving') return H.maxSaving(b) - H.maxSaving(a);
      if (state.sort === 'newest') return (a.addedDaysAgo || 0) - (b.addedDaysAgo || 0);
      if (state.sort === 'az') return a.title.localeCompare(b.title);
      return H.status(a).daysLeft - H.status(b).daysLeft;
    });
    return out;
  }
  function chip(key, label) {
    return '<button type="button" class="x-chip" data-chip="' + esc(key) + '" aria-label="Remove filter: ' + esc(label) + '">' + esc(label) + '<i data-lucide="x" class="h-3.5 w-3.5" aria-hidden="true"></i></button>';
  }
  var TYPE = { code: 'Online code', instore: 'In-store voucher', nocode: 'No code needed' };
  var STYLE = { percent: 'Percent off', flat: 'Flat taka off', bogo: 'Buy one, get one', freebie: 'Free extra' };
  function render() {
    var list = filtered();
    var cat = H.category(state.cat), m = H.merchant(state.store);
    if (el.count) el.count.textContent = list.length + ' deal' + (list.length === 1 ? '' : 's') + (cat ? ' in ' + cat.name : '') + (m ? ' from ' + m.name : '') + (state.q ? ' for “' + state.q + '”' : '');
    var chips = [];
    if (state.q) chips.push(chip('q', '“' + state.q + '”'));
    if (m) chips.push(chip('store', m.name));
    if (state.type) chips.push(chip('type', TYPE[state.type]));
    if (state.area) chips.push(chip('area', H.area(state.area)));
    if (state.style) chips.push(chip('style', STYLE[state.style]));
    if (state.week) chips.push(chip('week', 'Ending this week'));
    if (state.expired) chips.push(chip('expired', 'Showing expired'));
    if (el.chips) el.chips.innerHTML = chips.join('');
    el.grid.innerHTML = list.map(function (d) { return H.stub(d); }).join('');
    el.grid.classList.remove('stagger'); void el.grid.offsetWidth; el.grid.classList.add('stagger');
    el.grid.hidden = !list.length;
    if (el.empty) {
      el.empty.hidden = !!list.length;
      var sug = document.getElementById('empty-suggest');
      if (sug && !list.length) {
        sug.innerHTML = H.list('categories').filter(function (c) { return c.id !== state.cat; }).slice(0, 5).map(function (c) {
          return '<a class="quick-chip" href="/deals?cat=' + encodeURIComponent(c.id) + '">' + esc(c.name) + '</a>';
        }).join('');
      }
    }
    drawBand();
    syncUrl(); save();
    H.icons();
  }

  /* ---------- tabs ---------- */
  var tabApi = null;
  if (el.tabs) {
    el.tabs.innerHTML = H.tabButtons(state.cat);
    el.tabs.querySelectorAll('[role="tab"]').forEach(function (b) { b.setAttribute('aria-controls', 'deal-grid'); });
    tabApi = H.tabs(el.tabs, function (id) { state.cat = id; render(); });
    tabApi.select(state.cat, false, true);
  }

  /* ---------- events ---------- */
  var onSearch = H.debounce(function () { state.q = el.q.value.trim().slice(0, 80); render(); }, 180);
  if (el.q) el.q.addEventListener('input', onSearch);
  if (el.form) el.form.addEventListener('submit', function (e) { e.preventDefault(); state.q = el.q ? el.q.value.trim() : ''; render(); });
  [['type', 'type'], ['area', 'area'], ['style', 'style'], ['sort', 'sort']].forEach(function (p) {
    var f = el[p[0]]; if (f) f.addEventListener('change', function () { state[p[1]] = f.value; render(); });
  });
  if (el.week) el.week.addEventListener('change', function () { state.week = el.week.checked; render(); });
  if (el.expired) el.expired.addEventListener('change', function () { state.expired = el.expired.checked; render(); });
  function resetAll() {
    state = clean({}); badStore = false; toForm();
    if (tabApi) tabApi.select('all', false, true);
    render();
    H.toast('Filters cleared', 'info');
  }
  if (el.reset) el.reset.addEventListener('click', resetAll);
  var er = document.getElementById('empty-reset'); if (er) er.addEventListener('click', resetAll);
  document.addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('[data-chip]');
    if (c) {
      var k = c.getAttribute('data-chip');
      state[k] = DEFAULTS[k]; toForm(); render();
      if (el.q && k === 'q') el.q.focus();
      return;
    }
    if (e.target.closest && e.target.closest('[data-clear-store]')) { state.store = ''; badStore = false; render(); }
  });

  toForm();
  render();
})();
