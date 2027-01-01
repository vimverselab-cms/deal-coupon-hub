/* ============================================================
   TEARLINE — wallet (/wallet)
   Saved coupons grouped by state, estimated-savings slip, mark
   used / remove / clear, and the in-store voucher claim form that
   hands off to WhatsApp (reference DC-YYMMDD-XXXX).
   ============================================================ */
(function () {
  'use strict';
  var H = window.Hub;
  if (!H) return;
  var esc = H.esc, CFG = H.CFG, LIM = H.LIM, KEYS = H.KEYS;
  var MAX_DEALS = LIM.maxClaimDeals || 6;
  var WINDOW = LIM.claimWindowDays || 14;
  var NOTE_MAX = LIM.noteMax || 240;

  var el = {
    groups: document.getElementById('wallet-groups'),
    empty: document.getElementById('wallet-empty'),
    count: document.getElementById('wallet-count'),
    receipt: document.getElementById('wallet-receipt'),
    rDate: document.getElementById('receipt-date'),
    clear: document.getElementById('wallet-clear'),
    form: document.getElementById('claim-form'),
    none: document.getElementById('claim-none'),
    picks: document.getElementById('claim-picks'),
    errors: document.getElementById('claim-errors'),
    success: document.getElementById('claim-success'),
    sticky: document.getElementById('wallet-sticky'),
    recentClaims: document.getElementById('claims-recent')
  };
  if (!el.groups) return;

  /* ---------- helpers ---------- */
  function entries() {
    return H.wallet.list().map(function (it) { var d = H.deal(it.id); return d ? { item: it, deal: d, st: H.status(d) } : null; }).filter(Boolean);
  }
  function groupOf(e) {
    if (e.st.key === 'expired') return 'expired';
    if (e.item.used) return 'used';
    if (e.st.ending) return 'ending';
    return 'active';
  }
  var GROUPS = [
    { id: 'active', title: 'Active', icon: 'ticket-check', note: 'Ready to copy or show at the counter.' },
    { id: 'ending', title: 'Ending in ' + (LIM.endingSoonDays || 3) + ' days', icon: 'timer', note: 'Use these first.' },
    { id: 'used', title: 'Used', icon: 'check-check', note: 'Marked used by you on this device.' },
    { id: 'expired', title: 'Expired', icon: 'archive', note: 'No longer valid. Remove them when you like.' }
  ];
  function claimable(e) { return e.deal.type === 'instore' && e.st.key !== 'expired' && !e.item.used; }
  function dealLine(d) { var m = H.merchant(d.merchant); return (m ? m.name + ' — ' : '') + d.title; }

  /* ---------- wallet list ---------- */
  function row(e) {
    var d = e.deal, used = e.item.used, exp = e.st.key === 'expired';
    var actions = [];
    if (!exp && d.code && e.st.key === 'active') actions.push('<button type="button" class="mini-btn" data-copy-code="' + esc(d.id) + '"><i data-lucide="scissors" class="h-4 w-4" aria-hidden="true"></i><span>Copy code</span></button>');
    if (!exp) actions.push('<button type="button" class="mini-btn" data-used="' + esc(d.id) + '" aria-pressed="' + used + '"><i data-lucide="' + (used ? 'rotate-ccw' : 'check') + '" class="h-4 w-4" aria-hidden="true"></i><span>' + (used ? 'Mark unused' : 'Mark used') + '</span></button>');
    actions.push('<a class="mini-btn" href="/deal?id=' + encodeURIComponent(d.id) + '"><i data-lucide="file-text" class="h-4 w-4" aria-hidden="true"></i><span>Terms</span></a>');
    actions.push('<button type="button" class="mini-btn" data-remove="' + esc(d.id) + '" aria-label="Remove from wallet: ' + esc(d.title) + '"><i data-lucide="x" class="h-4 w-4" aria-hidden="true"></i><span>Remove</span></button>');
    return '<div class="wallet-row tear-host' + (used ? ' is-used' : '') + '">' + H.stub(d, { size: 'sm', noSave: true }) +
      '<div class="wallet-actions">' + actions.join('') + '</div></div>';
  }
  function drawList() {
    var list = entries();
    var n = list.length;
    if (el.count) el.count.textContent = n ? n + ' saved coupon' + (n === 1 ? '' : 's') + ' on this device' : 'Nothing saved yet';
    if (el.empty) el.empty.hidden = !!n;
    if (el.clear) el.clear.hidden = !n;
    el.groups.innerHTML = GROUPS.map(function (g) {
      var items = list.filter(function (e) { return groupOf(e) === g.id; });
      if (g.id === 'active' || g.id === 'ending') items.sort(function (a, b) { return a.st.daysLeft - b.st.daysLeft; });
      if (!items.length) return '';
      return '<section class="wallet-group" aria-labelledby="wg-' + g.id + '">' +
        '<div class="group-head"><i data-lucide="' + g.icon + '" class="h-5 w-5 text-primary-ink" aria-hidden="true"></i>' +
        '<h2 class="h-card" id="wg-' + g.id + '">' + esc(g.title) + ' <span class="mono-note">(' + items.length + ')</span></h2><span class="line" aria-hidden="true"></span>' +
        '<span class="mono-note hidden md:inline">' + esc(g.note) + '</span></div>' +
        '<div class="stub-grid stub-grid--2">' + items.map(row).join('') + '</div></section>';
    }).join('');
  }

  /* ---------- savings slip ---------- */
  function drawReceipt() {
    if (el.rDate) el.rDate.textContent = H.fmtDate(H.today(), true);
    if (!el.receipt) return;
    var live = entries().filter(function (e) { return e.st.key !== 'expired' && !e.item.used; });
    if (!live.length) {
      el.receipt.innerHTML = '<p class="leader"><span>Saved and unused</span><span>0</span></p><p class="leader leader--total"><span>Could save up to</span><span>' + esc(H.money(0)) + '</span></p>';
      return;
    }
    var total = 0;
    var lines = live.slice(0, 6).map(function (e) {
      var s = H.maxSaving(e.deal); total += s;
      var m = H.merchant(e.deal.merchant);
      return '<p class="leader leader--minus"><span class="truncate">' + esc(m ? m.name : e.deal.title) + '</span><span>' + esc(H.money(s)) + '</span></p>';
    });
    live.slice(6).forEach(function (e) { total += H.maxSaving(e.deal); });
    if (live.length > 6) lines.push('<p class="leader"><span>+ ' + (live.length - 6) + ' more</span><span>…</span></p>');
    el.receipt.innerHTML = lines.join('') +
      '<p class="leader leader--total"><span>Could save up to</span><span data-slip-total>' + esc(H.money(total)) + '</span></p>' +
      '<p class="mono-note mt-2">Flat values, caps and the worth of free extras, added up.</p>';
  }

  /* ---------- claim form ---------- */
  var f = el.form;
  var fields = f ? {
    name: f.querySelector('[name="name"]'), phone: f.querySelector('[name="phone"]'), area: f.querySelector('[name="area"]'),
    date: f.querySelector('[name="date"]'), party: f.querySelector('[name="party"]'), note: f.querySelector('[name="note"]'),
    consent: f.querySelector('[name="consent"]')
  } : {};
  var dateHint = document.getElementById('date-hint');
  var counter = document.getElementById('cnote-counter');
  var draft = H.read(KEYS.claimDraft, {}) || {};
  var picked = Array.isArray(draft.deals) ? draft.deals.slice() : [];

  if (fields.area) {
    fields.area.innerHTML = '<option value="">Choose your area</option>' + H.list('areas').filter(function (a) { return a.id !== 'online'; }).map(function (a) {
      return '<option value="' + esc(a.id) + '">' + esc(a.city === 'Dhaka' ? a.name + ', Dhaka' : a.name) + '</option>';
    }).join('');
  }
  function restoreDraft() {
    if (!f) return;
    ['name', 'phone', 'area', 'party', 'note'].forEach(function (k) { if (fields[k] && typeof draft[k] === 'string') fields[k].value = draft[k]; });
    if (fields.area && fields.area.value && !H.list('areas').some(function (a) { return a.id === fields.area.value; })) fields.area.value = '';
    if (fields.date && typeof draft.date === 'string') fields.date.value = draft.date;
    updateCounter();
  }
  function saveDraft() {
    if (!f) return;
    H.write(KEYS.claimDraft, {
      deals: picked, name: fields.name.value, phone: fields.phone.value, area: fields.area.value,
      date: fields.date.value, party: fields.party.value, note: fields.note.value, touched: !!draft.touched
    });
  }
  function updateCounter() {
    if (!counter || !fields.note) return;
    var l = fields.note.value.length;
    counter.textContent = l + ' / ' + NOTE_MAX;
    counter.classList.toggle('is-over', l >= NOTE_MAX);
  }
  /** Visit window for the chosen deals: today (or the latest start) … min(today + window, earliest end). */
  function visitWindow(list) {
    var t = H.today(), min = t, max = H.addDays(t, WINDOW);
    list.forEach(function (d) {
      var st = H.status(d);
      if (st.start > min) min = st.start;
      if (st.end < max) max = st.end;
    });
    return { min: min, max: max };
  }
  function pickedDeals() { return picked.map(H.deal).filter(function (d) { return d && H.status(d).key !== 'expired' && d.type === 'instore'; }); }
  function drawPicks() {
    if (!f) return;
    var avail = entries().filter(claimable);
    picked = picked.filter(function (id) { return avail.some(function (e) { return e.deal.id === id; }); });
    if (!avail.length) { f.hidden = true; if (el.none) el.none.hidden = false; return; }
    if (el.none) el.none.hidden = true;
    if (!el.success || el.success.hidden) f.hidden = false;
    if (!picked.length && !draft.touched) picked = avail.slice(0, MAX_DEALS).map(function (e) { return e.deal.id; });
    el.picks.innerHTML = avail.map(function (e) {
      var d = e.deal, m = H.merchant(d.merchant) || {};
      var on = picked.indexOf(d.id) !== -1;
      return '<label class="claim-pick"><input type="checkbox" name="pick" value="' + esc(d.id) + '"' + (on ? ' checked' : '') + '>' +
        H.monogram(m) + '<span class="min-w-0 flex-1"><span class="block font-display font-semibold leading-tight">' + esc(d.title) + '</span>' +
        '<span class="mono-note">' + esc(m.name || '') + ' · ' + esc(e.st.label) + '</span></span>' +
        '<span class="font-display font-bold text-primary-ink">' + esc(H.valueParts(d).big) + '</span></label>';
    }).join('');
    syncPickLimit();
    updateWindow();
  }
  function syncPickLimit() {
    if (!el.picks) return;
    var full = picked.length >= MAX_DEALS;
    el.picks.querySelectorAll('input[name="pick"]').forEach(function (cb) { cb.disabled = full && !cb.checked; });
  }
  function hasFood() { return pickedDeals().some(function (d) { return d.category === 'food'; }); }
  function updateWindow() {
    if (!fields.date) return;
    var w = visitWindow(pickedDeals());
    fields.date.min = H.isoDay(w.min);
    fields.date.max = H.isoDay(w.max);
    if (dateHint) dateHint.textContent = w.max < w.min ? 'The chosen vouchers have no common day. Pick fewer.' : 'Between ' + H.fmtDate(w.min, true) + ' and ' + H.fmtDate(w.max, true) + '.';
    var partyField = fields.party && fields.party.closest('.field');
    if (partyField) partyField.hidden = !hasFood();
  }
  if (el.picks) {
    el.picks.addEventListener('change', function (e) {
      var cb = e.target;
      if (!cb || cb.name !== 'pick') return;
      var i = picked.indexOf(cb.value);
      if (cb.checked && i === -1) {
        if (picked.length >= MAX_DEALS) { cb.checked = false; H.toast('Up to ' + MAX_DEALS + ' vouchers per claim', 'error'); return; }
        picked.push(cb.value);
      } else if (!cb.checked && i !== -1) picked.splice(i, 1);
      draft.touched = true;
      syncPickLimit(); updateWindow(); saveDraft(); drawSticky();
    });
  }

  function validate() {
    var errs = [];
    var list = pickedDeals();
    if (!list.length) errs.push({ field: 'deals', msg: 'Choose at least one voucher to claim.' });
    else if (list.length > MAX_DEALS) errs.push({ field: 'deals', msg: 'Choose up to ' + MAX_DEALS + ' vouchers.' });
    var name = fields.name.value.trim();
    if (name.length < 2) errs.push({ field: 'name', msg: 'Enter your name (at least 2 letters).' });
    var ph = fields.phone.value.trim();
    if (!ph) errs.push({ field: 'phone', msg: 'Enter your mobile number.' });
    else if (!H.validPhone(ph)) errs.push({ field: 'phone', msg: 'Use an 11-digit Bangladesh mobile number, like 01712345678.' });
    if (!fields.area.value) errs.push({ field: 'area', msg: 'Choose your area.' });
    var dv = fields.date.value, day = dv ? H.parseIso(dv) : null;
    if (!day) errs.push({ field: 'date', msg: 'Pick the day you plan to visit.' });
    else if (list.length) {
      var w = visitWindow(list);
      if (w.max < w.min) errs.push({ field: 'date', msg: 'These vouchers have no common valid day. Claim fewer at once.' });
      else if (day < w.min || day > w.max) errs.push({ field: 'date', msg: 'Pick a day between ' + H.fmtDate(w.min) + ' and ' + H.fmtDate(w.max) + '.' });
    }
    var pv = fields.party.value.trim();
    if (pv && hasFood()) { var pn = Number(pv); if (!(pn >= 1 && pn <= 30 && Math.round(pn) === pn)) errs.push({ field: 'party', msg: 'Party size is a whole number from 1 to 30.' }); }
    if (!fields.consent.checked) errs.push({ field: 'consent', msg: 'Tick the box to confirm you understand this is a request.' });
    return errs;
  }
  function buildMessage(ref, list) {
    var area = H.area(fields.area.value);
    var day = H.parseIso(fields.date.value);
    var party = hasFood() ? fields.party.value.trim() : '';
    var line3 = ['📍 Area: ' + area, '🗓️ Visit: ' + H.fmtDate(day, true)];
    if (party) line3.push('👥 Party: ' + party);
    var lines = [
      '🎟️ VOUCHER CLAIM REQUEST — Ref: ' + ref,
      '👤 Name: ' + H.clip(fields.name.value, 60) + ' · 📞 ' + H.normPhone(fields.phone.value),
      line3.join(' · '),
      '🧾 Deals:'
    ];
    list.forEach(function (d, i) {
      var st = H.status(d);
      lines.push((i + 1) + '. ' + dealLine(d) + ' (code ' + d.code + ', till ' + H.fmtDate(st.end) + ')');
    });
    var note = H.clip(fields.note.value, NOTE_MAX);
    if (note) lines.push('📝 Note: ' + note);
    lines.push('Please confirm these vouchers with the merchants.');
    var msg = lines.join('\n');
    /* keep the encoded text short: trim the note first */
    while (encodeURIComponent(msg).length > 1800 && note.length > 20) {
      note = H.clip(note, Math.floor(note.length * 0.7));
      lines = lines.filter(function (l) { return l.indexOf('📝 Note: ') !== 0; });
      lines.splice(lines.length - 1, 0, '📝 Note: ' + note);
      msg = lines.join('\n');
    }
    return msg;
  }
  var lastUrl = '';
  function logClaim(ref, count) {
    var log = H.read(KEYS.claims, []);
    if (!Array.isArray(log)) log = [];
    log = log.filter(function (c) { return c && typeof c.ref === 'string'; });
    log.unshift({ ref: ref, at: new Date().toISOString(), deals: count });
    H.write(KEYS.claims, log.slice(0, LIM.claimsKept || 10));
    drawRecentClaims();
  }
  function drawRecentClaims() {
    if (!el.recentClaims) return;
    var log = H.read(KEYS.claims, []);
    log = Array.isArray(log) ? log.filter(function (c) { return c && typeof c.ref === 'string'; }) : [];
    if (!log.length) { el.recentClaims.hidden = true; el.recentClaims.innerHTML = ''; return; }
    el.recentClaims.hidden = false;
    el.recentClaims.innerHTML = '<div class="receipt"><div class="receipt-head"><p class="font-bold tracking-[.2em]">YOUR CLAIMS</p><p class="mono-note">Last ' + log.length + ' on this device</p></div>' +
      log.map(function (c) {
        var d = new Date(c.at);
        var when = isNaN(d.getTime()) ? '' : H.fmtDate(d);
        return '<p class="leader"><span>' + esc(c.ref) + '</span><span>' + esc(when) + '</span></p>';
      }).join('') + '</div>';
  }

  if (f) {
    restoreDraft();
    f.addEventListener('input', function (e) {
      if (e.target === fields.note) updateCounter();
      if (e.target && e.target.name !== 'pick') saveDraft();
    });
    f.addEventListener('change', function (e) { if (e.target && e.target.name !== 'pick') saveDraft(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var errs = validate();
      H.showErrors(f, el.errors, errs);
      if (errs.length) return;
      var list = pickedDeals();
      var ref = H.ref();
      var msg = buildMessage(ref, list);
      lastUrl = H.waUrl(msg);
      window.open(lastUrl, '_blank', 'noopener');
      logClaim(ref, list.length);
      document.getElementById('claim-ref').textContent = ref;
      document.getElementById('claim-msg').textContent = msg;
      var open = document.getElementById('claim-open');
      if (open) open.setAttribute('href', lastUrl);
      el.success.setAttribute('data-msg', msg);
      f.hidden = true;
      el.success.hidden = false;
      try { el.success.scrollIntoView({ behavior: H.reduced() ? 'auto' : 'smooth', block: 'start' }); } catch (err) { /* ignore */ }
      el.success.focus();
      H.remove(KEYS.claimDraft);
      draft = {};
      H.toast('WhatsApp opened with claim ' + ref, 'info');
      drawSticky();
      H.icons();
    });
  }
  var copyBtn = document.getElementById('claim-copy');
  if (copyBtn) copyBtn.addEventListener('click', function () { H.copyText(el.success.getAttribute('data-msg') || '', 'Message copied'); });
  var editBtn = document.getElementById('claim-edit');
  if (editBtn) editBtn.addEventListener('click', function () {
    el.success.hidden = true;
    if (f) { f.hidden = false; saveDraft(); if (fields.name) fields.name.focus(); }
    drawSticky();
  });

  /* ---------- sticky bar ---------- */
  function drawSticky() {
    if (!el.sticky) return;
    var n = H.wallet.count();
    var formOn = f && !f.hidden;
    el.sticky.innerHTML = '<span class="flex-1"><span class="block font-display font-bold">' + n + ' saved</span><span class="mono-note">' + (formOn ? picked.length + ' to claim' : 'on this device') + '</span></span>' +
      (formOn ? '<a href="#claim" class="btn btn-primary btn-sm"><i data-lucide="message-circle" class="h-4 w-4" aria-hidden="true"></i>Send claim</a>'
              : '<a href="/deals" class="btn btn-ink btn-sm">Find deals</a>');
    el.sticky.classList.add('is-on');
    document.body.classList.add('has-sticky');
    H.icons();
  }

  /* ---------- actions ---------- */
  document.addEventListener('click', function (e) {
    var u = e.target.closest && e.target.closest('[data-used]');
    if (u) {
      var id = u.getAttribute('data-used'), it = H.wallet.list().filter(function (x) { return x.id === id; })[0];
      if (it) { H.wallet.setUsed(id, !it.used); H.toast(!it.used ? 'Marked as used' : 'Moved back to active', 'info'); }
      return;
    }
    var r = e.target.closest && e.target.closest('[data-remove]');
    if (r) { H.wallet.remove(r.getAttribute('data-remove')); H.toast('Removed from your wallet', 'info'); return; }
    var j = e.target.closest && e.target.closest('[data-jump="deals"]');
    if (j && el.picks) { var first = el.picks.querySelector('input[name="pick"]'); if (first) { e.preventDefault(); first.focus(); } }
  });
  var confirmBtn = document.getElementById('confirm-clear');
  if (el.clear) el.clear.addEventListener('click', function () { H.openOverlay('clear-dialog', el.clear); });
  if (confirmBtn) confirmBtn.addEventListener('click', function () {
    H.wallet.clear();
    H.remove(KEYS.claimDraft);
    picked = []; draft = {};
    H.closeOverlay('clear-dialog');
    H.toast('Wallet cleared', 'info');
  });

  function all() { drawList(); drawReceipt(); drawPicks(); drawSticky(); H.icons(); }
  H.wallet.onChange(all);
  drawRecentClaims();
  all();
})();
