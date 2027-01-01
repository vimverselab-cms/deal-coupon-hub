/* ============================================================
   TEARLINE — shared module (window.Hub)
   Helpers, dates and deal status, savings maths, wallet store,
   theme, toasts, overlays, tabs, the stub renderer, tear-to-copy
   and the site chrome (header, menu, footer, WhatsApp bubble).
   Loaded after config.js and data.js on every page.
   ============================================================ */
(function () {
  'use strict';

  var CFG = window.CONFIG || {};
  var DATA = window.DATA || {};
  var KEYS = CFG.storageKeys || {};
  var LIM = CFG.limits || {};
  var DAY = 86400000;

  /* ---------------- tiny helpers ---------------- */
  function esc(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (raw === null || raw === undefined || raw === '') return fallback;
      var parsed = JSON.parse(raw);
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch (err) { return fallback; }
  }
  function write(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); return true; } catch (err) { return false; }
  }
  function remove(key) { try { window.localStorage.removeItem(key); } catch (err) { /* private mode */ } }
  function pad(n) { return String(n).padStart(2, '0'); }
  function num(n) {
    var v = Math.round(Number(n) || 0);
    try { return v.toLocaleString(CFG.numberLocale || 'en-IN'); } catch (err) { return String(v); }
  }
  function money(n) { return (CFG.currency || '৳') + num(n); }
  function ref() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < 4; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
    var d = new Date();
    return (CFG.refPrefix || 'DC') + '-' + String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + s;
  }
  function waUrl(message, number) {
    var n = String(number || CFG.whatsappNumber || '').replace(/\D/g, '');
    return 'https://wa.me/' + n + (message ? '?text=' + encodeURIComponent(message) : '');
  }
  function photo(id, width) {
    if (!id) return '/assets/img/fallback.svg';
    if (/^https?:|^\//.test(id)) return id;
    return 'https://images.unsplash.com/' + id + '?w=' + (width || 900) + '&q=80&auto=format&fit=crop';
  }
  function param(name) { try { return new URLSearchParams(window.location.search).get(name); } catch (err) { return null; } }
  function icons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') { try { window.lucide.createIcons(); } catch (err) { /* ignore */ } }
  }
  function reduced() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  function clip(s, max) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > max ? s.slice(0, max - 1).trim() + '…' : s; }

  /* ---------------- dates ---------------- */
  function today() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function addDays(date, n) { var d = new Date(date.getTime()); d.setDate(d.getDate() + n); return d; }
  function parseIso(iso) {
    var p = String(iso || '').split('-');
    if (p.length !== 3) return null;
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return isNaN(d.getTime()) ? null : d;
  }
  function isoDay(date) { return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()); }
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtDate(date, withDay) {
    if (!date) return '';
    if (typeof date === 'string') date = parseIso(date);
    if (!date) return '';
    return (withDay ? WD[date.getDay()] + ' ' : '') + date.getDate() + ' ' + MO[date.getMonth()] + ' ' + date.getFullYear();
  }
  function daysBetween(a, b) { return Math.round((b.getTime() - a.getTime()) / DAY); }

  /* ---------------- lookups ---------------- */
  function list(name) { return Array.isArray(DATA[name]) ? DATA[name] : []; }
  function find(name, id) { var l = list(name); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function deal(id) { return find('deals', id); }
  function merchant(id) { return find('merchants', id); }
  function category(id) { return find('categories', id); }
  function area(id) { var a = find('areas', id); return a ? a.name : (id || ''); }
  function areasText(ids) { return (ids || []).map(area).join(', '); }

  /* ---------------- deal status ---------------- */
  function dealDates(d) {
    var t = today();
    var start = d.starts ? parseIso(d.starts) : addDays(t, typeof d.startsInDays === 'number' ? d.startsInDays : -(d.addedDaysAgo || 0));
    var end = d.ends ? parseIso(d.ends) : addDays(t, typeof d.endsInDays === 'number' ? d.endsInDays : 30);
    return { start: start || t, end: end || addDays(t, 30) };
  }
  /** key: active | upcoming | expired · ending: active and ends within limits.endingSoonDays */
  function status(d) {
    var t = today(), dd = dealDates(d);
    var left = daysBetween(t, dd.end), startsIn = daysBetween(t, dd.start);
    var key = left < 0 ? 'expired' : (startsIn > 0 ? 'upcoming' : 'active');
    var ending = key === 'active' && left <= (LIM.endingSoonDays || 3);
    var label;
    if (key === 'expired') label = 'Expired ' + fmtDate(dd.end);
    else if (key === 'upcoming') label = 'Starts ' + fmtDate(dd.start, true);
    else if (left === 0) label = 'Ends today';
    else if (left === 1) label = 'Ends tomorrow';
    else if (ending) label = 'Ends in ' + left + ' days';
    else label = 'Valid till ' + fmtDate(dd.end);
    var isNew = key === 'active' && typeof d.addedDaysAgo === 'number' && d.addedDaysAgo <= (LIM.newDays || 7);
    return { key: key, ending: ending, daysLeft: left, startsIn: startsIn, label: label, start: dd.start, end: dd.end, isNew: isNew };
  }
  function typeLabel(d) { return d.type === 'code' ? 'Online code' : (d.type === 'instore' ? 'In-store voucher' : 'No code needed'); }
  function valueParts(d) {
    if (d.style === 'percent') return { big: d.value + '%', small: 'OFF' };
    if (d.style === 'flat') return { big: money(d.value), small: 'OFF' };
    if (d.style === 'bogo') return { big: d.badge || '1+1', small: 'DEAL' };
    return { big: 'FREE', small: 'EXTRA' };
  }
  function valueText(d) {
    if (d.style === 'percent') return d.value + '% off' + (d.cap ? ' (up to ' + money(d.cap) + ')' : '');
    if (d.style === 'flat') return money(d.value) + ' off';
    if (d.style === 'bogo') return (d.badge || '1+1') + ' (worth ' + money(d.worth) + ')';
    return 'Free extra (worth ' + money(d.worth) + ')';
  }
  /** Highest saving a deal can give, for "up to" sums and sorting. */
  function maxSaving(d) {
    if (d.style === 'percent') return d.cap || Math.round((d.minSpend || 1000) * d.value / 100);
    if (d.style === 'flat') return d.value || 0;
    return d.worth || 0;
  }
  /** Savings on a bill. Returns { ok, saving, pay, reason }. */
  function saving(d, bill) {
    bill = Math.max(0, Math.round(Number(bill) || 0));
    if (!bill) return { ok: false, saving: 0, pay: 0, reason: 'empty' };
    if (d.minSpend && bill < d.minSpend) return { ok: false, saving: 0, pay: bill, reason: 'min', short: d.minSpend - bill };
    var s = 0, capped = false;
    if (d.style === 'percent') {
      s = Math.round(bill * d.value / 100);
      if (d.cap && s > d.cap) { s = d.cap; capped = true; }
    } else if (d.style === 'flat') {
      s = Math.min(d.value, bill);
    } else {
      return { ok: true, saving: d.worth || 0, pay: bill, reason: 'extra' };
    }
    return { ok: true, saving: s, pay: bill - s, capped: capped, reason: '' };
  }
  function haystack(d) {
    var m = merchant(d.merchant) || {}, c = category(d.category) || {};
    return [d.title, d.blurb, m.name, c.name, (d.tags || []).join(' '), areasText(d.areas), d.code || ''].join(' ').toLowerCase();
  }
  function matches(d, q) {
    q = String(q || '').toLowerCase().replace(/[’']/g, '\u2019').trim();
    if (!q) return true;
    var h = haystack(d).replace(/[’']/g, '\u2019');
    return q.split(/\s+/).every(function (w) { return h.indexOf(w) !== -1 || h.indexOf(w.replace(/\u2019/g, '')) !== -1; });
  }

  /* ---------------- wallet store ---------------- */
  var listeners = [];
  function loadWallet() {
    var raw = read(KEYS.wallet, null);
    var items = raw && Array.isArray(raw.items) ? raw.items : [];
    var seen = {};
    return items.filter(function (it) {
      if (!it || typeof it.id !== 'string' || seen[it.id] || !deal(it.id)) return false;
      seen[it.id] = true; return true;
    }).map(function (it) { return { id: it.id, savedAt: String(it.savedAt || ''), used: !!it.used }; });
  }
  var walletItems = loadWallet();
  function persistWallet() { write(KEYS.wallet, { v: 1, items: walletItems }); emit(); }
  function emit() {
    updateBadges();
    listeners.forEach(function (fn) { try { fn(walletItems.slice()); } catch (err) { /* ignore */ } });
  }
  function idx(id) { for (var i = 0; i < walletItems.length; i++) if (walletItems[i].id === id) return i; return -1; }
  var wallet = {
    list: function () { return walletItems.slice(); },
    has: function (id) { return idx(id) !== -1; },
    count: function () { return walletItems.length; },
    add: function (id) { if (!deal(id) || idx(id) !== -1) return false; walletItems.unshift({ id: id, savedAt: new Date().toISOString(), used: false }); persistWallet(); return true; },
    remove: function (id) { var i = idx(id); if (i === -1) return false; walletItems.splice(i, 1); persistWallet(); return true; },
    toggle: function (id) { return wallet.has(id) ? (wallet.remove(id), false) : wallet.add(id); },
    setUsed: function (id, used) { var i = idx(id); if (i === -1) return; walletItems[i].used = !!used; persistWallet(); },
    clear: function () { walletItems = []; persistWallet(); },
    onChange: function (fn) { if (typeof fn === 'function') listeners.push(fn); }
  };
  window.addEventListener('storage', function (e) {
    if (e.key === KEYS.wallet) { walletItems = loadWallet(); emit(); syncSaveButtons(); }
  });

  /* recently viewed */
  function recent() { var r = read(KEYS.recent, []); return Array.isArray(r) ? r.filter(function (id) { return typeof id === 'string' && deal(id); }) : []; }
  function pushRecent(id) {
    if (!deal(id)) return;
    var r = recent().filter(function (x) { return x !== id; });
    r.unshift(id);
    write(KEYS.recent, r.slice(0, LIM.recentMax || 6));
  }

  /* ---------------- theme ---------------- */
  var THEME_KEY = KEYS.theme || 'dc.theme.v1';
  function currentTheme() { return document.documentElement.classList.contains('dark') ? 'dark' : 'light'; }
  function setMetaTheme() {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', currentTheme() === 'dark' ? '#16130F' : '#FFF4D6');
  }
  function syncThemeButtons() {
    var dark = currentTheme() === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
      btn.setAttribute('title', dark ? 'Light theme' : 'Dark theme');
    });
    document.querySelectorAll('[data-logo]').forEach(function (img) {
      img.setAttribute('src', dark ? '/assets/img/logo-dark.svg' : '/assets/img/logo-light.svg');
    });
  }
  function applyTheme(mode, persist) {
    var root = document.documentElement;
    if (!reduced()) root.classList.add('theme-fading');
    root.classList.toggle('dark', mode === 'dark');
    if (persist) { try { window.localStorage.setItem(THEME_KEY, mode); } catch (err) { /* ignore */ } }
    setMetaTheme(); syncThemeButtons();
    clearTimeout(applyTheme.t);
    applyTheme.t = setTimeout(function () { root.classList.remove('theme-fading'); }, 320);
  }
  function initTheme() {
    var saved = null;
    try { saved = window.localStorage.getItem(THEME_KEY); } catch (err) { /* ignore */ }
    var mode = saved === 'dark' || saved === 'light' ? saved : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', mode === 'dark');
    setMetaTheme();
    if (!saved && window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var on = function (e) { var still = null; try { still = window.localStorage.getItem(THEME_KEY); } catch (err) { /* ignore */ } if (!still) applyTheme(e.matches ? 'dark' : 'light', false); };
      if (mq.addEventListener) mq.addEventListener('change', on); else if (mq.addListener) mq.addListener(on);
    }
  }

  /* ---------------- toast ---------------- */
  var toastTimer;
  function toast(message, kind) {
    var el = document.getElementById('toast');
    if (!el) return;
    var icon = kind === 'error' ? 'alert-triangle' : (kind === 'info' ? 'info' : 'scissors');
    el.innerHTML = '<i data-lucide="' + icon + '" class="h-4 w-4 shrink-0" aria-hidden="true"></i><span>' + esc(message) + '</span>';
    el.className = 'toast is-on' + (kind === 'error' ? ' is-error' : '');
    icons();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast'; }, 3200);
  }

  /* ---------------- clipboard ---------------- */
  function copyText(text, okMsg) {
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.className = 'sr-only';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand && document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) toast(okMsg || 'Copied'); else toast('Copy blocked — the code is shown, select it to copy', 'error');
      } catch (err) { toast('Copy blocked — the code is shown, select it to copy', 'error'); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || 'Copied'); }, fallback);
    } else fallback();
  }

  /* ---------------- overlays ---------------- */
  var stack = [];
  function focusables(c) {
    return Array.prototype.slice.call(c.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      .filter(function (el) { return !el.closest('[hidden]'); });
  }
  function openOverlay(id, trigger) {
    var panel = document.getElementById(id);
    if (!panel) return;
    for (var i = 0; i < stack.length; i++) if (stack[i].id === id) return;
    stack.push({ id: id, panel: panel, trigger: trigger || document.activeElement });
    panel.hidden = false;
    panel.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    document.querySelectorAll('[data-open="' + id + '"]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    window.requestAnimationFrame(function () {
      panel.classList.add('is-open');
      var target = panel.querySelector('[data-autofocus]') || focusables(panel)[0] || panel;
      try { target.focus({ preventScroll: true }); } catch (err) { target.focus(); }
    });
    document.dispatchEvent(new CustomEvent('overlay:opened', { detail: { id: id } }));
  }
  function closeOverlay(id) {
    if (!stack.length) return;
    var index = stack.length - 1;
    if (id) { index = -1; for (var i = stack.length - 1; i >= 0; i--) if (stack[i].id === id) { index = i; break; } if (index < 0) return; }
    var entry = stack.splice(index, 1)[0];
    entry.panel.classList.remove('is-open');
    entry.panel.setAttribute('aria-hidden', 'true');
    document.querySelectorAll('[data-open="' + entry.id + '"]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    setTimeout(function () { if (!entry.panel.classList.contains('is-open')) entry.panel.hidden = true; }, 240);
    if (!stack.length) document.body.classList.remove('is-locked');
    var t = entry.trigger;
    if (t && typeof t.focus === 'function' && document.contains(t)) { try { t.focus({ preventScroll: true }); } catch (err) { t.focus(); } }
    document.dispatchEvent(new CustomEvent('overlay:closed', { detail: { id: entry.id } }));
  }
  document.addEventListener('keydown', function (e) {
    if (!stack.length) return;
    var top = stack[stack.length - 1];
    if (e.key === 'Escape') { e.preventDefault(); closeOverlay(); return; }
    if (e.key !== 'Tab') return;
    var l = focusables(top.panel);
    if (!l.length) { e.preventDefault(); return; }
    var first = l[0], last = l[l.length - 1];
    if (e.shiftKey && (document.activeElement === first || !top.panel.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ---------------- number tick ---------------- */
  function tick(el, text) {
    if (!el) return;
    if (el.textContent === text) return;
    el.textContent = text;
    if (reduced()) return;
    el.classList.remove('is-ticking');
    void el.offsetWidth;
    el.classList.add('is-ticking');
  }

  /* ---------------- tabs (roving, punched marker) ---------------- */
  function tabs(root, onSelect) {
    if (!root) return null;
    var btns = function () { return Array.prototype.slice.call(root.querySelectorAll('[role="tab"]')); };
    var marker = root.querySelector('.tab-punch');
    function place(btn) {
      if (!marker || !btn) return;
      var x = btn.offsetLeft + btn.offsetWidth / 2 - 6;
      marker.style.transform = 'translateX(' + x + 'px)';
    }
    function select(id, focus, silent) {
      var target = null;
      btns().forEach(function (b) {
        var on = b.getAttribute('data-tab') === id;
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.setAttribute('tabindex', on ? '0' : '-1');
        b.classList.toggle('is-active', on);
        if (on) target = b;
      });
      if (!target) return;
      place(target);
      if (focus) target.focus();
      if (!silent && target.scrollIntoView && root.scrollWidth > root.clientWidth) {
        try { target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); } catch (err) { /* ignore */ }
      }
      if (!silent && onSelect) onSelect(id);
    }
    root.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[role="tab"]');
      if (b && root.contains(b)) select(b.getAttribute('data-tab'), false);
    });
    root.addEventListener('keydown', function (e) {
      var l = btns(), i = l.indexOf(document.activeElement);
      if (i === -1) return;
      var n = null;
      if (e.key === 'ArrowRight') n = l[(i + 1) % l.length];
      else if (e.key === 'ArrowLeft') n = l[(i - 1 + l.length) % l.length];
      else if (e.key === 'Home') n = l[0];
      else if (e.key === 'End') n = l[l.length - 1];
      if (n) { e.preventDefault(); select(n.getAttribute('data-tab'), true); }
    });
    window.addEventListener('resize', debounce(function () { place(root.querySelector('[aria-selected="true"]')); }, 120));
    return { select: select };
  }
  function tabButtons(active) {
    var cats = [{ id: 'all', short: 'All deals', icon: 'ticket' }].concat(list('categories'));
    return cats.map(function (c) {
      var on = c.id === active;
      return '<button type="button" role="tab" class="cat-tab' + (on ? ' is-active' : '') + '" data-tab="' + esc(c.id) + '" aria-selected="' + on + '" tabindex="' + (on ? 0 : -1) + '">' +
        '<i data-lucide="' + esc(c.icon) + '" class="h-4 w-4" aria-hidden="true"></i><span>' + esc(c.short || c.name) + '</span></button>';
    }).join('') + '<span class="tab-punch" aria-hidden="true"></span>';
  }

  /* ---------------- monogram + stub renderer ---------------- */
  function monogram(m, size) {
    if (!m) return '';
    return '<span class="mono-tag' + (size ? ' mono-tag--' + size : '') + '" style="--m:' + esc(m.color || '#1D1A16') + '" aria-hidden="true">' + esc(m.initials || m.name.slice(0, 2)) + '</span>';
  }
  var revealed = {};
  function masked(code) { code = String(code || ''); return code.length <= 3 ? '•••' : code.slice(0, Math.max(2, code.length - 4)) + '••••'.slice(0, Math.min(4, code.length - 2)); }
  function saveButton(d, extra) {
    var on = wallet.has(d.id);
    return '<button type="button" class="save-btn ' + (extra || '') + (on ? ' is-on' : '') + '" data-save="' + esc(d.id) + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Remove from wallet: ' : 'Save to wallet: ') + esc(d.title) + '">' +
      '<span class="punch-ring" aria-hidden="true"></span><i data-lucide="' + (on ? 'bookmark-check' : 'bookmark-plus') + '" class="h-4 w-4" aria-hidden="true"></i><span class="save-label" data-cms-skip>' + (on ? 'Saved' : 'Save') + '</span></button>';
  }
  /** opts: { size: 'sm'|'md'|'lg', showCode: bool, link: bool (title links to deal), noSave: bool, merchant: object (preview), preview: bool } */
  function stub(d, opts) {
    opts = opts || {};
    var m = opts.merchant || merchant(d.merchant) || { name: '', initials: '', color: '#1D1A16' };
    var st = status(d), v = valueParts(d);
    var cls = 'stub stub--' + (opts.size || 'md') + ' stub--' + d.type + (st.key === 'expired' ? ' is-expired' : '') + (st.key === 'upcoming' ? ' is-upcoming' : '');
    var show = opts.showCode || revealed[d.id];
    var chips = '';
    if (st.key === 'expired') chips += '<span class="chip chip-dim">Expired</span>';
    else if (st.key === 'upcoming') chips += '<span class="chip chip-soon"><i data-lucide="calendar-clock" class="h-3.5 w-3.5" aria-hidden="true"></i>Starts soon</span>';
    else if (st.ending) chips += '<span class="chip chip-hot"><i data-lucide="timer" class="h-3.5 w-3.5" aria-hidden="true"></i>' + esc(st.label) + '</span>';
    if (d.featured && st.key !== 'expired') chips += '<span class="chip chip-feat">Featured</span>';
    if (st.isNew && !st.ending) chips += '<span class="chip chip-new">New</span>';
    var title = opts.link === false ? esc(d.title) : '<a href="/deal?id=' + encodeURIComponent(d.id) + '" class="stub-link">' + esc(d.title) + '</a>';
    var end;
    if (st.key === 'expired') {
      end = '<span class="stamp">Expired</span><p class="stub-end-note">No longer valid</p>';
    } else if (d.type === 'nocode') {
      end = '<p class="stub-codebox stub-codebox--plain"><span class="code-label">No code</span><span class="code-text">' + (d.type === 'nocode' && d.areas.indexOf('online') !== -1 && d.areas.length === 1 ? 'Auto-applied' : 'Show this deal') + '</span></p>' +
        '<a href="/deal?id=' + encodeURIComponent(d.id) + '" class="btn btn-ink btn-sm w-full justify-center">How to get it</a>';
    } else {
      var disabled = st.key === 'upcoming';
      end = '<p class="stub-codebox" data-codebox="' + esc(d.id) + '"><span class="code-label">' + (d.type === 'instore' ? 'Voucher' : 'Code') + '</span><span class="code-text" data-code-text data-cms-skip>' + esc(show ? d.code : masked(d.code)) + '</span></p>' +
        '<button type="button" class="btn btn-primary btn-sm w-full justify-center" data-copy-code="' + esc(d.id) + '"' + (disabled ? ' disabled aria-disabled="true"' : '') + '>' +
        '<i data-lucide="scissors" class="h-4 w-4" aria-hidden="true"></i><span>' + (disabled ? 'Not yet' : (show ? 'Copy again' : 'Tear & copy')) + '</span></button>';
    }
    if (opts.preview) {
      end = '<p class="stub-codebox"><span class="code-label">' + (d.type === 'nocode' ? 'No code' : (d.type === 'instore' ? 'Voucher' : 'Code')) + '</span><span class="code-text">' + esc(d.type === 'nocode' ? 'Show this deal' : (d.code || 'YOURCODE')) + '</span></p>' +
        '<span class="btn btn-primary btn-sm w-full justify-center" aria-hidden="true"><i data-lucide="scissors" class="h-4 w-4"></i><span>Tear &amp; copy</span></span>';
    }
    var meta = [typeLabel(d), areasText(d.areas)];
    if (d.minSpend) meta.push('Min ' + money(d.minSpend));
    return '<article class="' + cls + '" data-stub="' + esc(d.id) + '">' +
      '<div class="stub-in">' +
        '<div class="stub-value"><span class="stub-big">' + esc(v.big) + '</span><span class="stub-small">' + esc(v.small) + '</span><span class="stub-kind">' + esc(typeLabel(d)) + '</span></div>' +
        '<div class="stub-body">' +
          '<p class="stub-merchant">' + monogram(m) + '<span>' + esc(m.name) + '</span></p>' +
          '<h3 class="stub-title">' + title + '</h3>' +
          (opts.size === 'sm' ? '' : '<p class="stub-meta">' + esc(meta.slice(1).join(' · ')) + '</p>') +
          '<div class="stub-foot"><span class="stub-valid">' + esc(st.label) + '</span>' + (opts.size === 'sm' ? '' : chips) + '</div>' +
        '</div>' +
        '<div class="stub-tear" aria-hidden="true"><span class="tear-label">✂</span></div>' +
        '<div class="stub-end">' + end + (opts.noSave ? '' : saveButton(d, 'mt-2 w-full justify-center')) + '</div>' +
      '</div>' +
    '</article>';
  }

  function syncSaveButtons() {
    document.querySelectorAll('[data-save]').forEach(function (b) {
      var id = b.getAttribute('data-save'), on = wallet.has(id), d = deal(id);
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (d) b.setAttribute('aria-label', (on ? 'Remove from wallet: ' : 'Save to wallet: ') + d.title);
      var lab = b.querySelector('.save-label');
      if (lab) lab.textContent = on ? 'Saved' : (b.getAttribute('data-save-text') || 'Save');
      var ic = b.querySelector('[data-lucide], svg');
      if (ic) { var i = document.createElement('i'); i.setAttribute('data-lucide', on ? 'bookmark-check' : 'bookmark-plus'); i.setAttribute('class', 'h-4 w-4'); i.setAttribute('aria-hidden', 'true'); ic.parentNode.replaceChild(i, ic); }
    });
    icons();
  }

  /** Tear the stub, reveal and copy the code. */
  function tearCopy(id, trigger) {
    var d = deal(id);
    if (!d || !d.code) return;
    var st = status(d);
    if (st.key === 'expired') { toast('This deal has expired', 'error'); return; }
    if (st.key === 'upcoming') { toast('This code works from ' + fmtDate(st.start), 'info'); return; }
    revealed[id] = true;
    document.querySelectorAll('[data-codebox="' + id + '"] [data-code-text]').forEach(function (el) { el.textContent = d.code; });
    document.querySelectorAll('[data-copy-code="' + id + '"] span').forEach(function (el) { el.textContent = el.getAttribute('data-again') || 'Copy again'; });
    var host = trigger && trigger.closest ? trigger.closest('.stub, .tear-host') : null;
    if (host && !reduced()) {
      host.classList.remove('is-torn'); void host.offsetWidth; host.classList.add('is-torn');
      setTimeout(function () { host.classList.remove('is-torn'); }, 1400);
    } else if (host) {
      host.classList.add('is-revealed');
    }
    copyText(d.code, 'Code ' + d.code + ' copied');
    var live = document.getElementById('copy-live');
    if (live) live.textContent = 'Code ' + d.code + ' copied for ' + d.title;
    document.dispatchEvent(new CustomEvent('deal:copied', { detail: { id: id } }));
  }

  /* ---------------- delegated clicks ---------------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var opener = t.closest('[data-open]');
    if (opener) { e.preventDefault(); openOverlay(opener.getAttribute('data-open'), opener); return; }
    var closer = t.closest('[data-close]');
    if (closer) {
      if (closer.tagName === 'A' && closer.getAttribute('href') && closer.getAttribute('href').charAt(0) !== '#') { closeOverlay(closer.getAttribute('data-close') || undefined); return; }
      e.preventDefault(); closeOverlay(closer.getAttribute('data-close') || undefined); return;
    }
    var tog = t.closest('[data-theme-toggle]');
    if (tog) { e.preventDefault(); applyTheme(currentTheme() === 'dark' ? 'light' : 'dark', true); return; }
    var cc = t.closest('[data-copy-code]');
    if (cc) { e.preventDefault(); if (!cc.disabled) tearCopy(cc.getAttribute('data-copy-code'), cc); return; }
    var sv = t.closest('[data-save]');
    if (sv) {
      e.preventDefault();
      var id = sv.getAttribute('data-save'), d = deal(id);
      if (!d) return;
      var added = wallet.toggle(id);
      syncSaveButtons();
      if (added && !reduced()) { sv.classList.remove('is-punched'); void sv.offsetWidth; sv.classList.add('is-punched'); }
      toast(added ? 'Saved to your wallet' : 'Removed from your wallet', added ? 'success' : 'info');
      return;
    }
    var cp = t.closest('[data-copy]');
    if (cp) { e.preventDefault(); copyText(cp.getAttribute('data-copy'), cp.getAttribute('data-copy-msg') || 'Copied'); }
  });

  /* ---------------- chrome ---------------- */
  var NAV = [
    { key: 'deals', label: 'Deals', href: '/deals' },
    { key: 'categories', label: 'Categories', href: '/#categories' },
    { key: 'ending', label: 'Ending soon', href: '/#ending' },
    { key: 'advertise', label: 'For merchants', href: '/advertise' }
  ];
  function logo() {
    return '<img data-logo src="/assets/img/logo-light.svg" alt="' + esc(CFG.brandName) + '" width="152" height="36" class="brand-logo" onerror="this.onerror=null;this.src=\'/assets/img/favicon.svg\'">';
  }
  function themeButton(extra) {
    return '<button type="button" class="icon-btn ' + (extra || '') + '" data-theme-toggle aria-pressed="false" aria-label="Switch theme">' +
      '<span class="theme-ico theme-ico-moon" aria-hidden="true"><i data-lucide="moon" class="h-[18px] w-[18px]"></i></span>' +
      '<span class="theme-ico theme-ico-sun" aria-hidden="true"><i data-lucide="sun" class="h-[18px] w-[18px]"></i></span></button>';
  }
  function walletLink(page, extra) {
    var on = page === 'wallet';
    return '<a href="/wallet" class="wallet-link ' + (extra || '') + (on ? ' is-active' : '') + '"' + (on ? ' aria-current="page"' : '') + '>' +
      '<i data-lucide="wallet" class="h-[18px] w-[18px]" aria-hidden="true"></i><span>Wallet</span>' +
      '<span class="count-badge" data-wallet-count data-cms-skip aria-label="saved coupons">0</span></a>';
  }
  function renderHeader(page) {
    var host = document.getElementById('site-header');
    if (!host) return;
    host.innerHTML =
      '<a href="#main" class="skip-link">Skip to content</a>' +
      '<header class="site-header" data-header>' +
        '<div class="perf-edge" aria-hidden="true"></div>' +
        '<div class="container flex h-[72px] items-center justify-between gap-3">' +
          '<a href="/" class="brand-link" aria-label="' + esc(CFG.brandName) + ' — home">' + logo() + '</a>' +
          '<nav class="hidden items-center gap-1 lg:flex" aria-label="Main">' +
            NAV.map(function (n) {
              var on = n.key === page;
              return '<a href="' + n.href + '" class="nav-link' + (on ? ' is-active' : '') + '"' + (on ? ' aria-current="page"' : '') + '>' + esc(n.label) + '</a>';
            }).join('') +
          '</nav>' +
          '<div class="flex items-center gap-2">' +
            walletLink(page, 'hidden sm:inline-flex') +
            themeButton('hidden sm:inline-flex') +
            '<a href="/advertise#builder" class="btn btn-primary btn-sm hidden md:inline-flex">List your deal</a>' +
            '<a href="/wallet" class="icon-btn sm:hidden relative" aria-label="Wallet"><i data-lucide="wallet" class="h-5 w-5" aria-hidden="true"></i><span class="count-badge count-badge--dot" data-wallet-count data-cms-skip>0</span></a>' +
            '<button type="button" class="icon-btn lg:hidden" data-open="mobile-menu" aria-controls="mobile-menu" aria-expanded="false" aria-label="Open menu"><i data-lucide="menu" class="h-5 w-5" aria-hidden="true"></i></button>' +
          '</div>' +
        '</div>' +
      '</header>' + renderDrawer(page);
  }
  function renderDrawer(page) {
    var links = NAV.concat([
      { key: 'wallet', label: 'My wallet', href: '/wallet' },
      { key: 'policy', label: 'Policies', href: '/policy' }
    ]);
    return '<div class="overlay" id="mobile-menu" hidden aria-hidden="true" role="dialog" aria-modal="true" aria-label="Site menu">' +
      '<div class="overlay-scrim" data-close="mobile-menu"></div>' +
      '<div class="drawer">' +
        '<div class="flex items-center justify-between"><span class="mono-label">✂ Menu</span>' +
          '<button type="button" class="icon-btn" data-close="mobile-menu" data-autofocus aria-label="Close menu"><i data-lucide="x" class="h-5 w-5" aria-hidden="true"></i></button></div>' +
        '<nav class="mt-6 flex flex-col" aria-label="Mobile">' +
          links.map(function (n, i) {
            var on = n.key === page;
            return '<a href="' + n.href + '" class="drawer-link' + (on ? ' is-active' : '') + '" data-close="mobile-menu"' + (on ? ' aria-current="page"' : '') + '><span class="drawer-num">' + pad(i + 1) + '</span><span class="flex-1">' + esc(n.label) + '</span><i data-lucide="arrow-up-right" class="h-4 w-4" aria-hidden="true"></i></a>';
          }).join('') +
        '</nav>' +
        '<div class="mt-auto grid gap-3 pt-8">' +
          '<div class="drawer-theme"><div><p class="text-sm font-semibold">Appearance</p><p class="text-xs text-muted">Butter paper or night market</p></div>' + themeButton('') + '</div>' +
          '<a href="/advertise#builder" class="btn btn-primary w-full justify-center" data-close="mobile-menu">List your deal</a>' +
          '<a href="' + esc(waUrl(CFG.whatsappHello)) + '" target="_blank" rel="noopener" class="btn btn-ghost w-full justify-center"><i data-lucide="message-circle" class="h-4 w-4" aria-hidden="true"></i>WhatsApp us</a>' +
          '<p class="mono-note">' + esc(CFG.hours || '') + '</p>' +
        '</div>' +
      '</div></div>';
  }
  function social(href, icon, label) {
    return '<a href="' + esc(href || '#') + '" class="social-btn" aria-label="' + esc(label) + '" target="_blank" rel="noopener"><i data-lucide="' + icon + '" class="h-4 w-4" aria-hidden="true"></i></a>';
  }
  function renderFooter() {
    var host = document.getElementById('site-footer');
    if (!host) return;
    var s = CFG.social || {};
    host.innerHTML =
      '<footer class="site-footer">' +
        '<div class="perf-edge perf-edge--top" aria-hidden="true"></div>' +
        '<div class="container">' +
          '<div class="footer-cta">' +
            '<div class="min-w-0"><p class="mono-label mono-label--light">✂ Tear here</p>' +
              '<p class="footer-cta-title">Got a counter, a kitchen or a checkout?<br class="hidden sm:block"> Put your offer on a stub.</p></div>' +
            '<div class="flex flex-wrap gap-3">' +
              '<a href="/advertise#builder" class="btn btn-butter">Build a listing<i data-lucide="arrow-right" class="h-4 w-4" aria-hidden="true"></i></a>' +
              '<a href="' + esc(waUrl('Assalamu alaikum, I would like to list a deal on ' + CFG.brandName + '.', CFG.salesWhatsapp)) + '" target="_blank" rel="noopener" class="btn btn-outline-light"><i data-lucide="message-circle" class="h-4 w-4" aria-hidden="true"></i>Talk to sales</a>' +
            '</div>' +
          '</div>' +
          '<div class="footer-grid">' +
            '<div class="footer-brand">' +
              '<a href="/" class="inline-flex" aria-label="' + esc(CFG.brandName) + ' — home"><img src="/assets/img/logo-dark.svg" alt="' + esc(CFG.brandName) + '" width="152" height="36" class="brand-logo" onerror="this.onerror=null;this.src=\'/assets/img/favicon.svg\'"></a>' +
              '<p class="footer-blurb">Codes, vouchers and offers from local shops in Dhaka, Chattogram and online, on one honest board. We never take payments: you pay the shop, after the discount.</p>' +
              '<div class="mt-5 flex gap-2">' + social(s.facebook, 'facebook', 'Facebook') + social(s.instagram, 'instagram', 'Instagram') + social(s.youtube, 'youtube', 'YouTube') + '</div>' +
            '</div>' +
            '<div><h2 class="footer-head">Browse</h2><ul class="footer-list">' +
              list('categories').map(function (c) { return '<li><a href="/deals?cat=' + encodeURIComponent(c.id) + '">' + esc(c.name) + '</a></li>'; }).join('') +
            '</ul></div>' +
            '<div><h2 class="footer-head">Help</h2><ul class="footer-list">' +
              '<li><a href="/#how">How it works</a></li><li><a href="/#faq">Questions</a></li><li><a href="/wallet">My wallet</a></li>' +
              '<li><a href="/policy#disclaimer">Deal accuracy</a></li><li><a href="/policy#privacy">Privacy</a></li><li><a href="/policy#terms">Terms of use</a></li>' +
            '</ul></div>' +
            '<div><h2 class="footer-head">Merchants</h2><ul class="footer-list">' +
              '<li><a href="/advertise">Packages</a></li><li><a href="/advertise#builder">Build a listing</a></li><li><a href="/policy#listing">Listing terms</a></li><li><a href="/#merchants">Shops on the board</a></li>' +
            '</ul></div>' +
            '<div class="footer-visit"><h2 class="footer-head">Desk</h2><address class="not-italic">' +
              '<p class="footer-line"><i data-lucide="map-pin" class="h-4 w-4" aria-hidden="true"></i><span>' + esc(CFG.address) + '</span></p>' +
              '<p class="footer-line"><i data-lucide="phone" class="h-4 w-4" aria-hidden="true"></i><a href="tel:' + esc(CFG.phoneHref) + '">' + esc(CFG.phone) + '</a></p>' +
              '<p class="footer-line"><i data-lucide="mail" class="h-4 w-4" aria-hidden="true"></i><a href="mailto:' + esc(CFG.email) + '">' + esc(CFG.email) + '</a></p>' +
              '<p class="footer-line"><i data-lucide="clock" class="h-4 w-4" aria-hidden="true"></i><span>' + esc(CFG.hours) + '</span></p>' +
            '</address></div>' +
          '</div>' +
          '<div class="footer-bottom">' +
            '<p>© ' + new Date().getFullYear() + ' ' + esc(CFG.brandName) + '. Sample theme: every shop, code and price shown is fictional.</p>' +
            '<p class="flex flex-wrap items-center gap-4"><a href="/policy">Policies</a><a href="/deals">All deals</a><a href="#main" class="inline-flex items-center gap-1">Back to top<i data-lucide="arrow-up" class="h-3.5 w-3.5" aria-hidden="true"></i></a></p>' +
          '</div>' +
        '</div>' +
      '</footer>' +
      '<a href="' + esc(waUrl(CFG.whatsappHello)) + '" target="_blank" rel="noopener" class="wa-bubble" aria-label="Chat with ' + esc(CFG.brandName) + ' on WhatsApp"><i data-lucide="message-circle" class="h-6 w-6" aria-hidden="true"></i><span class="wa-bubble-label">WhatsApp</span></a>' +
      '<div id="toast" class="toast" role="status" aria-live="polite"></div>' +
      '<p id="copy-live" class="sr-only" aria-live="polite"></p>';
  }
  function updateBadges() {
    var n = walletItems.length;
    document.querySelectorAll('[data-wallet-count]').forEach(function (el) {
      el.textContent = String(n);
      el.classList.toggle('is-empty', n === 0);
      if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', n + ' saved coupon' + (n === 1 ? '' : 's'));
    });
  }
  function initHeaderScroll() {
    var h = document.querySelector('[data-header]');
    if (!h) return;
    var on = function () { h.classList.toggle('is-scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', on, { passive: true }); on();
  }
  function initReveal() {
    var els = document.querySelectorAll('[data-reveal]');
    if (!els.length) return;
    if (!('IntersectionObserver' in window) || reduced()) { els.forEach(function (el) { el.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
  }
  function initFaq() {
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-faq]');
      if (!b) return;
      var open = b.getAttribute('aria-expanded') === 'true';
      b.setAttribute('aria-expanded', open ? 'false' : 'true');
      var p = document.getElementById(b.getAttribute('aria-controls'));
      if (p) p.hidden = open;
    });
  }
  function faqHtml(items) {
    return (items || []).map(function (f, i) {
      return '<div class="faq-item"><h3><button type="button" class="faq-q" data-faq aria-expanded="false" aria-controls="faq-' + i + '"><span>' + esc(f.q) + '</span><i data-lucide="plus" class="faq-icon h-5 w-5" aria-hidden="true"></i></button></h3>' +
        '<div class="faq-a" id="faq-' + i + '" hidden><p>' + esc(f.a) + '</p></div></div>';
    }).join('');
  }
  /** Shows a form's errors: inline per field and one summary box. errs: [{ field, msg }] */
  function showErrors(form, box, errs) {
    form.querySelectorAll('.field-error').forEach(function (el) { el.textContent = ''; el.hidden = true; });
    form.querySelectorAll('[aria-invalid="true"]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
    if (!errs.length) { if (box) { box.hidden = true; box.innerHTML = ''; } return; }
    errs.forEach(function (er) {
      var f = form.querySelector('[name="' + er.field + '"]');
      if (f) f.setAttribute('aria-invalid', 'true');
      var slot = form.querySelector('[data-error-for="' + er.field + '"]');
      if (slot) { slot.textContent = er.msg; slot.hidden = false; }
    });
    if (box) {
      box.innerHTML = '<p class="font-semibold"><i data-lucide="alert-triangle" class="mr-1 inline h-4 w-4 align-[-2px]" aria-hidden="true"></i>Please fix ' + errs.length + ' thing' + (errs.length > 1 ? 's' : '') + ':</p><ul>' +
        errs.map(function (er) { return '<li><a href="#f-' + esc(er.field) + '" data-jump="' + esc(er.field) + '">' + esc(er.msg) + '</a></li>'; }).join('') + '</ul>';
      box.hidden = false;
      icons();
      try { box.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' }); } catch (err) { /* ignore */ }
      box.focus();
    }
  }
  document.addEventListener('click', function (e) {
    var j = e.target.closest && e.target.closest('[data-jump]');
    if (!j) return;
    var f = document.querySelector('[name="' + j.getAttribute('data-jump') + '"]');
    if (f) { e.preventDefault(); f.focus(); }
  });
  function validPhone(v) { return /^01[3-9]\d{8}$/.test(String(v || '').replace(/[\s-]/g, '').replace(/^\+?88/, '')); }
  function normPhone(v) { return String(v || '').replace(/[\s-]/g, '').replace(/^\+?88/, ''); }

  /* ---------------- boot ---------------- */
  initTheme();
  var page = document.body.getAttribute('data-page') || '';
  var navKey = page === 'deal' ? 'deals' : (page === 'index' ? '' : page);
  renderHeader(navKey);
  renderFooter();
  syncThemeButtons();
  updateBadges();
  initHeaderScroll();
  initFaq();
  icons();

  window.Hub = {
    esc: esc, read: read, write: write, remove: remove, money: money, num: num, ref: ref, waUrl: waUrl, photo: photo,
    param: param, icons: icons, reduced: reduced, debounce: debounce, clip: clip, pad: pad,
    today: today, addDays: addDays, parseIso: parseIso, isoDay: isoDay, fmtDate: fmtDate, daysBetween: daysBetween,
    list: list, deal: deal, merchant: merchant, category: category, area: area, areasText: areasText,
    status: status, dealDates: dealDates, typeLabel: typeLabel, valueParts: valueParts, valueText: valueText,
    maxSaving: maxSaving, saving: saving, matches: matches,
    wallet: wallet, recent: recent, pushRecent: pushRecent,
    toast: toast, copyText: copyText, openOverlay: openOverlay, closeOverlay: closeOverlay, tick: tick,
    tabs: tabs, tabButtons: tabButtons, monogram: monogram, stub: stub, saveButton: saveButton, syncSaveButtons: syncSaveButtons,
    tearCopy: tearCopy, faqHtml: faqHtml, initReveal: initReveal, showErrors: showErrors, validPhone: validPhone, normPhone: normPhone,
    CFG: CFG, DATA: DATA, KEYS: KEYS, LIM: LIM
  };
})();
