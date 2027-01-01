/* ============================================================
   TEARLINE — for merchants (/advertise)
   Package cards, add-ons, the listing builder with a live stub
   preview and a receipt-style quote (package × weeks, add-ons,
   multi-week discount, VAT), draft saved locally, WhatsApp hand-off.
   ============================================================ */
(function () {
  'use strict';
  var H = window.Hub;
  if (!H) return;
  var esc = H.esc, CFG = H.CFG, LIM = H.LIM, KEYS = H.KEYS;
  var PKGS = CFG.packages || [];
  var ADDONS = CFG.addons || [];
  var DISC = CFG.multiWeekDiscount || { fromWeeks: 4, rate: 0 };
  var VAT = typeof CFG.vatRate === 'number' ? CFG.vatRate : 0.15;
  var MAX_WEEKS = LIM.maxWeeks || 8;
  var LEAD = LIM.listingLeadDays || 2;
  var HEAD_MAX = LIM.headlineMax || 60;
  var NOTE_MAX = LIM.noteMax || 240;
  var TYPES = { code: 'Online code', instore: 'In-store voucher', nocode: 'No code needed' };
  var STYLES = { percent: 'Percent off', flat: 'Flat taka off', bogo: 'Buy one, get one', freebie: 'Free extra' };

  function pkg(id) { for (var i = 0; i < PKGS.length; i++) if (PKGS[i].id === id) return PKGS[i]; return PKGS[0]; }
  function addon(id) { for (var i = 0; i < ADDONS.length; i++) if (ADDONS[i].id === id) return ADDONS[i]; return null; }
  function setText(id, v) { var e = document.getElementById(id); if (e) e.textContent = v; }
  function pct(r) { return Math.round(r * 100) + '%'; }

  setText('adv-weeks', '1–' + MAX_WEEKS);
  setText('adv-lead', String(LEAD));

  /* ---------- quote maths (exported for tests) ---------- */
  function quote(s) {
    var p = pkg(s.pkg), weeks = Math.min(MAX_WEEKS, Math.max(1, Math.round(Number(s.weeks) || 1)));
    var base = p.perWeek * weeks;
    var lines = [{ label: p.name + ' × ' + weeks + ' wk', amount: base }];
    var addTotal = 0;
    (s.addons || []).forEach(function (id) {
      var a = addon(id); if (!a) return;
      var amt = a.once ? a.once : a.perWeek * weeks;
      addTotal += amt;
      lines.push({ label: a.name + (a.once ? ' (one-off)' : ' × ' + weeks + ' wk'), amount: amt });
    });
    var discount = weeks >= DISC.fromWeeks ? Math.round(base * DISC.rate) : 0;
    var subtotal = base + addTotal - discount;
    var vat = Math.round(subtotal * VAT);
    return { weeks: weeks, pkg: p, base: base, addons: addTotal, lines: lines, discount: discount, subtotal: subtotal, vat: vat, total: subtotal + vat };
  }
  H.listingQuote = quote;

  /* ---------- package + add-on cards ---------- */
  var pkgGrid = document.getElementById('pkg-grid');
  if (pkgGrid) {
    pkgGrid.innerHTML = PKGS.map(function (p, i) {
      var hot = i === 1;
      return '<article class="pkg' + (hot ? ' pkg--hot' : '') + '">' + (hot ? '<span class="pkg-flag stamp">Most picked</span>' : '') +
        '<p class="mono-label' + (hot ? ' mono-label--light' : '') + '">' + String(i + 1).padStart(2, '0') + ' · ' + esc(p.name) + '</p>' +
        '<p class="pkg-price">' + esc(H.money(p.perWeek)) + '<span class="mono-note' + (hot ? ' text-muted' : '') + '"> /week</span></p>' +
        '<p class="' + (hot ? 'text-muted' : 'text-soft') + '">' + esc(p.blurb || '') + '</p>' +
        '<ul>' + (p.includes || []).map(function (x) { return '<li><i data-lucide="check" class="mt-1 h-4 w-4 shrink-0" aria-hidden="true"></i><span>' + esc(x) + '</span></li>'; }).join('') + '</ul>' +
        '<a href="#builder" class="btn ' + (hot ? 'btn-butter' : 'btn-ink') + ' mt-auto justify-center" data-pick-pkg="' + esc(p.id) + '">Choose ' + esc(p.name) + '</a>' +
        '<p class="mono-note' + (hot ? ' text-muted' : '') + '">Sample rate, excl. VAT</p></article>';
    }).join('');
  }
  var addonList = document.getElementById('addon-list');
  if (addonList) {
    addonList.innerHTML = ADDONS.map(function (a) {
      return '<p class="leader"><span>' + esc(a.name) + '</span><span>' + esc(H.money(a.once || a.perWeek)) + (a.once ? ' once' : ' /wk') + '</span></p>';
    }).join('');
  }
  setText('discount-note', DISC.rate ? pct(DISC.rate) + ' off the package for ' + DISC.fromWeeks + ' weeks or more. VAT ' + pct(VAT) + ' is added to the total.' : 'VAT ' + pct(VAT) + ' is added to the total.');

  /* ---------- builder ---------- */
  var form = document.getElementById('listing-form');
  if (!form) return;
  var F = function (n) { return form.querySelector('[name="' + n + '"]'); };
  var fld = { business: F('business'), contact: F('contact'), phone: F('phone'), email: F('email'), category: F('category'),
    headline: F('headline'), style: F('style'), value: F('value'), minSpend: F('minSpend'), code: F('code'), start: F('start'),
    weeks: F('weeks'), note: F('note'), consent: F('consent') };
  var areaBox = document.getElementById('f-areas');
  var pkgBox = document.getElementById('f-packages');
  var addBox = document.getElementById('f-addons');
  var errBox = document.getElementById('listing-errors');
  var success = document.getElementById('listing-success');
  var sticky = document.getElementById('listing-sticky');
  var state = { areas: [], pkg: (PKGS[1] || PKGS[0] || {}).id, addons: [], weeks: 2 };

  fld.category.innerHTML = '<option value="">Choose a category</option>' + H.list('categories').map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>'; }).join('');
  areaBox.innerHTML = H.list('areas').map(function (a) {
    return '<button type="button" class="toggle-chip" data-area="' + esc(a.id) + '" aria-pressed="false">' + esc(a.name) + '</button>';
  }).join('');
  pkgBox.innerHTML = PKGS.map(function (p) {
    return '<label class="choice"><input type="radio" name="pkg" value="' + esc(p.id) + '"><span class="choice-body"><span class="choice-tick" aria-hidden="true"><i data-lucide="check" class="h-4 w-4"></i></span>' +
      '<span class="font-display font-semibold">' + esc(p.name) + '</span><span class="mono-note">' + esc(H.money(p.perWeek)) + ' /week</span></span></label>';
  }).join('');
  addBox.innerHTML = ADDONS.map(function (a) {
    return '<label class="claim-pick"><input type="checkbox" name="addon" value="' + esc(a.id) + '"><span class="min-w-0 flex-1 font-display font-semibold">' + esc(a.name) + '</span>' +
      '<span class="mono-note">' + esc(H.money(a.once || a.perWeek)) + ' ' + esc(a.once ? 'one-off' : 'per week') + '</span></label>';
  }).join('');

  var minStart = H.addDays(H.today(), LEAD);
  fld.start.min = H.isoDay(minStart);
  fld.start.max = H.isoDay(H.addDays(H.today(), 180));
  setText('start-hint', 'Earliest ' + H.fmtDate(minStart, true) + ', so the team can check the offer.');

  /* draft */
  function restore() {
    var d = H.read(KEYS.listing, null);
    if (!d || typeof d !== 'object') { fld.start.value = H.isoDay(H.addDays(minStart, 1)); return; }
    ['business', 'contact', 'phone', 'email', 'headline', 'value', 'minSpend', 'code', 'note', 'start'].forEach(function (k) { if (typeof d[k] === 'string') fld[k].value = d[k].slice(0, 240); });
    if (d.category && H.category(d.category)) fld.category.value = d.category;
    if (STYLES[d.style]) fld.style.value = d.style;
    if (TYPES[d.type]) { var r = form.querySelector('input[name="type"][value="' + d.type + '"]'); if (r) r.checked = true; }
    if (Array.isArray(d.areas)) state.areas = d.areas.filter(function (a) { return H.list('areas').some(function (x) { return x.id === a; }); });
    if (d.pkg && PKGS.some(function (p) { return p.id === d.pkg; })) state.pkg = d.pkg;
    if (Array.isArray(d.addons)) state.addons = d.addons.filter(addon);
    var w = Math.round(Number(d.weeks)); if (w >= 1 && w <= MAX_WEEKS) state.weeks = w;
  }
  function save() {
    H.write(KEYS.listing, {
      business: fld.business.value, contact: fld.contact.value, phone: fld.phone.value, email: fld.email.value, category: fld.category.value,
      headline: fld.headline.value, style: fld.style.value, value: fld.value.value, minSpend: fld.minSpend.value, code: fld.code.value,
      start: fld.start.value, note: fld.note.value, type: typeVal(), areas: state.areas, pkg: state.pkg, addons: state.addons, weeks: state.weeks
    });
  }
  function typeVal() { var r = form.querySelector('input[name="type"]:checked'); return r ? r.value : 'code'; }

  function syncControls() {
    areaBox.querySelectorAll('[data-area]').forEach(function (b) { b.setAttribute('aria-pressed', state.areas.indexOf(b.getAttribute('data-area')) !== -1 ? 'true' : 'false'); });
    document.getElementById('f-areas-value').value = state.areas.join(',');
    pkgBox.querySelectorAll('input[name="pkg"]').forEach(function (r) { r.checked = r.value === state.pkg; });
    addBox.querySelectorAll('input[name="addon"]').forEach(function (c) { c.checked = state.addons.indexOf(c.value) !== -1; });
    fld.weeks.value = String(state.weeks);
    setText('weeks-out', String(state.weeks));
    form.querySelectorAll('[data-weeks]').forEach(function (b) {
      var dir = Number(b.getAttribute('data-weeks'));
      b.disabled = (dir < 0 && state.weeks <= 1) || (dir > 0 && state.weeks >= MAX_WEEKS);
    });
    var sd = H.parseIso(fld.start.value);
    setText('weeks-end', sd ? 'Ends ' + H.fmtDate(H.addDays(sd, state.weeks * 7 - 1)) : '');
    var st = fld.style.value;
    setText('value-label', st === 'percent' ? 'Percent off' : st === 'flat' ? 'Taka off' : st === 'bogo' ? 'Offer, e.g. 1+1 or 2+1' : 'What is free?');
    fld.value.setAttribute('inputmode', st === 'percent' || st === 'flat' ? 'numeric' : 'text');
    fld.value.setAttribute('placeholder', st === 'percent' ? 'e.g. 20' : st === 'flat' ? 'e.g. 300' : st === 'bogo' ? 'e.g. 1+1' : 'e.g. free dessert');
    setText('value-hint', st === 'percent' ? 'Between 5 and 90.' : st === 'flat' ? 'At least ' + H.money(50) + '.' : '');
    document.getElementById('code-field').hidden = typeVal() === 'nocode';
    var hc = document.getElementById('headline-counter');
    if (hc) { hc.textContent = fld.headline.value.length + ' / ' + HEAD_MAX; hc.classList.toggle('is-over', fld.headline.value.length >= HEAD_MAX); }
    var nc = document.getElementById('lnote-counter');
    if (nc) { nc.textContent = fld.note.value.length + ' / ' + NOTE_MAX; nc.classList.toggle('is-over', fld.note.value.length >= NOTE_MAX); }
  }

  function valueText() {
    var st = fld.style.value, v = fld.value.value.trim();
    if (!v) return '';
    if (st === 'percent') return v + '% off';
    if (st === 'flat') return H.money(Number(v)) + ' off';
    return v;
  }
  function previewDeal() {
    var st = fld.style.value, v = fld.value.value.trim(), n = Number(v);
    var sd = H.parseIso(fld.start.value) || minStart;
    var t = H.today();
    var d = {
      id: 'preview', merchant: 'preview', category: fld.category.value || 'food', type: typeVal(),
      title: fld.headline.value.trim() || 'Your offer headline goes here', style: st,
      value: st === 'percent' ? (n > 0 ? n : 20) : (n > 0 ? n : 300), badge: st === 'bogo' ? (v ? H.clip(v, 6) : '1+1') : undefined,
      worth: 0, minSpend: Number(fld.minSpend.value) > 0 ? Number(fld.minSpend.value) : 0,
      code: (fld.code.value.trim().toUpperCase() || 'YOURCODE').slice(0, 14),
      areas: state.areas.length ? state.areas : ['online'],
      startsInDays: H.daysBetween(t, sd), endsInDays: H.daysBetween(t, sd) + state.weeks * 7 - 1
    };
    var name = fld.business.value.trim() || 'Your shop';
    var initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join('') || 'YS';
    return { d: d, m: { name: name, initials: initials, color: '#B5462A' } };
  }
  function drawPreview() {
    var host = document.getElementById('listing-preview');
    if (!host) return;
    var p = previewDeal();
    host.innerHTML = H.stub(p.d, { size: 'md', link: false, noSave: true, preview: true, merchant: p.m });
  }
  function drawQuote() {
    var q = quote(state);
    var host = document.getElementById('quote-lines');
    setText('quote-date', H.fmtDate(H.today(), true));
    if (host) {
      host.innerHTML = q.lines.map(function (l) { return '<p class="leader"><span>' + esc(l.label) + '</span><span>' + esc(H.money(l.amount)) + '</span></p>'; }).join('') +
        (q.discount ? '<p class="leader leader--minus"><span>' + esc(DISC.fromWeeks + '+ weeks (' + pct(DISC.rate) + ' off package)') + '</span><span>−' + esc(H.money(q.discount)) + '</span></p>' :
          (DISC.rate ? '<p class="mono-note py-1">Book ' + DISC.fromWeeks + '+ weeks for ' + pct(DISC.rate) + ' off the package.</p>' : '')) +
        '<p class="leader"><span>Subtotal</span><span>' + esc(H.money(q.subtotal)) + '</span></p>' +
        '<p class="leader"><span>VAT ' + esc(pct(VAT)) + '</span><span>' + esc(H.money(q.vat)) + '</span></p>' +
        '<p class="leader leader--total"><span>Total</span><span data-quote-total></span></p>';
      H.tick(host.querySelector('[data-quote-total]'), H.money(q.total));
    }
    if (sticky) {
      sticky.innerHTML = '<span class="flex-1"><span class="block font-display font-bold" data-cms-skip>' + esc(H.money(q.total)) + '</span><span class="mono-note">' + esc(q.pkg.name + ' · ' + q.weeks + ' wk · incl. VAT') + '</span></span>' +
        '<a href="#builder" class="btn btn-primary btn-sm"><i data-lucide="message-circle" class="h-4 w-4" aria-hidden="true"></i>Send request</a>';
      document.body.classList.add('has-sticky');
    }
  }
  function update(persist) { syncControls(); drawPreview(); drawQuote(); if (persist) save(); H.icons(); }

  areaBox.addEventListener('click', function (e) {
    var b = e.target.closest('[data-area]'); if (!b) return;
    var id = b.getAttribute('data-area'), i = state.areas.indexOf(id);
    if (i === -1) state.areas.push(id); else state.areas.splice(i, 1);
    update(true);
  });
  form.addEventListener('click', function (e) {
    var b = e.target.closest('[data-weeks]'); if (!b) return;
    state.weeks = Math.min(MAX_WEEKS, Math.max(1, state.weeks + Number(b.getAttribute('data-weeks'))));
    update(true);
  });
  form.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'pkg') state.pkg = t.value;
    if (t.name === 'addon') {
      var i = state.addons.indexOf(t.value);
      if (t.checked && i === -1) state.addons.push(t.value); else if (!t.checked && i !== -1) state.addons.splice(i, 1);
    }
    update(true);
  });
  form.addEventListener('input', function () { update(true); });
  document.addEventListener('click', function (e) {
    var p = e.target.closest && e.target.closest('[data-pick-pkg]');
    if (p) { state.pkg = p.getAttribute('data-pick-pkg'); update(true); H.toast(pkg(state.pkg).name + ' selected in the builder', 'info'); }
  });

  /* ---------- validation + send ---------- */
  function validate() {
    var errs = [];
    if (fld.business.value.trim().length < 2) errs.push({ field: 'business', msg: 'Enter your business name.' });
    if (fld.contact.value.trim().length < 2) errs.push({ field: 'contact', msg: 'Enter a contact person.' });
    var ph = fld.phone.value.trim();
    if (!ph) errs.push({ field: 'phone', msg: 'Enter a mobile number.' });
    else if (!H.validPhone(ph)) errs.push({ field: 'phone', msg: 'Use an 11-digit Bangladesh mobile number, like 01712345678.' });
    var em = fld.email.value.trim();
    if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) errs.push({ field: 'email', msg: 'Check the email address, or leave it empty.' });
    if (!fld.category.value) errs.push({ field: 'category', msg: 'Choose a category.' });
    if (!state.areas.length) errs.push({ field: 'areas', msg: 'Choose at least one area (or Online).' });
    var hl = fld.headline.value.trim();
    if (hl.length < 8) errs.push({ field: 'headline', msg: 'Write an offer headline of at least 8 characters.' });
    else if (hl.length > HEAD_MAX) errs.push({ field: 'headline', msg: 'Keep the headline to ' + HEAD_MAX + ' characters.' });
    var st = fld.style.value, v = fld.value.value.trim(), n = Number(v);
    if (!v) errs.push({ field: 'value', msg: 'Enter the value of the offer.' });
    else if (st === 'percent' && !(n >= 5 && n <= 90 && Math.round(n) === n)) errs.push({ field: 'value', msg: 'Percent off is a whole number from 5 to 90.' });
    else if (st === 'flat' && !(n >= 50 && Math.round(n) === n)) errs.push({ field: 'value', msg: 'Taka off is a whole number of at least 50.' });
    var ms = fld.minSpend.value.trim();
    if (ms && !(Number(ms) >= 0)) errs.push({ field: 'minSpend', msg: 'Minimum spend is an amount in taka, or leave it empty.' });
    else if (ms && st === 'flat' && n && Number(ms) && Number(ms) < n) errs.push({ field: 'minSpend', msg: 'Minimum spend should be more than the taka off.' });
    var code = fld.code.value.trim();
    if (code && typeVal() !== 'nocode' && !/^[A-Za-z0-9-]{4,14}$/.test(code)) errs.push({ field: 'code', msg: 'Codes use 4–14 letters, digits or dashes.' });
    var sd = H.parseIso(fld.start.value);
    if (!sd) errs.push({ field: 'start', msg: 'Pick a start date.' });
    else if (sd < minStart) errs.push({ field: 'start', msg: 'The earliest start is ' + H.fmtDate(minStart) + '.' });
    else if (sd > H.addDays(H.today(), 180)) errs.push({ field: 'start', msg: 'Pick a start date within the next six months.' });
    if (!fld.consent.checked) errs.push({ field: 'consent', msg: 'Tick the box to confirm this is a listing request.' });
    return errs;
  }
  function message(ref) {
    var q = quote(state);
    var cat = H.category(fld.category.value);
    var line = function (parts) { return parts.filter(Boolean).join(' · '); };
    var ms = Number(fld.minSpend.value) > 0 ? 'Min spend: ' + H.money(Number(fld.minSpend.value)) : '';
    var code = typeVal() !== 'nocode' && fld.code.value.trim() ? 'Code: ' + fld.code.value.trim().toUpperCase() : '';
    var addNames = state.addons.map(addon).filter(Boolean).map(function (a) { return a.name; });
    var lines = [
      '📣 DEAL LISTING REQUEST — Ref: ' + ref,
      line(['🏪 Business: ' + H.clip(fld.business.value, 60), 'Category: ' + (cat ? cat.name : ''), 'Areas: ' + H.areasText(state.areas)]),
      line(['👤 Contact: ' + H.clip(fld.contact.value, 60), '📞 ' + H.normPhone(fld.phone.value), fld.email.value.trim() ? '✉️ ' + fld.email.value.trim() : '']),
      line(['🏷️ Offer: ' + H.clip(fld.headline.value, HEAD_MAX), 'Type: ' + TYPES[typeVal()], 'Value: ' + valueText(), ms, code]),
      line(['🗓️ Starts: ' + H.fmtDate(H.parseIso(fld.start.value), true), 'Weeks: ' + q.weeks]),
      line(['📦 Package: ' + q.pkg.name, addNames.length ? '➕ Add-ons: ' + addNames.join(', ') : '']),
      '💰 Quote (sample rates): ' + H.money(q.subtotal) + ' + VAT ' + H.money(q.vat) + ' = ' + H.money(q.total) + (q.discount ? ' (incl. ' + H.money(q.discount) + ' multi-week discount)' : '')
    ];
    var note = H.clip(fld.note.value, NOTE_MAX);
    var msg = lines.concat(note ? ['📝 Note: ' + note] : []).join('\n');
    while (encodeURIComponent(msg).length > 1800 && note.length > 20) {
      note = H.clip(note, Math.floor(note.length * 0.7));
      msg = lines.concat(['📝 Note: ' + note]).join('\n');
    }
    return msg;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var errs = validate();
    H.showErrors(form, errBox, errs);
    if (errs.length) return;
    var ref = H.ref();
    var msg = message(ref);
    var url = H.waUrl(msg, CFG.salesWhatsapp || CFG.whatsappNumber);
    window.open(url, '_blank', 'noopener');
    setText('listing-ref', ref);
    setText('listing-msg', msg);
    var open = document.getElementById('listing-open'); if (open) open.setAttribute('href', url);
    success.setAttribute('data-msg', msg);
    form.hidden = true; success.hidden = false;
    try { success.scrollIntoView({ behavior: H.reduced() ? 'auto' : 'smooth', block: 'start' }); } catch (err) { /* ignore */ }
    success.focus();
    H.toast('WhatsApp opened with listing ' + ref, 'info');
  });
  document.addEventListener('click', function (e) {
    var j = e.target.closest && e.target.closest('[data-jump="areas"]');
    if (j) { var b = areaBox.querySelector('button'); if (b) { e.preventDefault(); b.focus(); } }
  });
  var copy = document.getElementById('listing-copy');
  if (copy) copy.addEventListener('click', function () { H.copyText(success.getAttribute('data-msg') || '', 'Message copied'); });
  var edit = document.getElementById('listing-edit');
  if (edit) edit.addEventListener('click', function () { success.hidden = true; form.hidden = false; fld.business.focus(); });
  var reset = document.getElementById('listing-reset');
  if (reset) reset.addEventListener('click', function () {
    form.reset(); H.remove(KEYS.listing);
    state = { areas: [], pkg: (PKGS[1] || PKGS[0] || {}).id, addons: [], weeks: 2 };
    fld.start.value = H.isoDay(H.addDays(minStart, 1));
    H.showErrors(form, errBox, []);
    update(false);
    H.toast('Builder cleared', 'info');
  });

  restore();
  update(false);
})();
