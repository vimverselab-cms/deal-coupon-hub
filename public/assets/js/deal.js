/* ============================================================
   TEARLINE — deal page (/deal?id=…)
   Large stub with tear-to-copy, how to redeem, terms, merchant,
   savings calculator, report dialog, similar + recently viewed.
   ============================================================ */
(function () {
  'use strict';
  var H = window.Hub;
  if (!H) return;
  var esc = H.esc, CFG = H.CFG;
  var id = H.param('id');
  var d = id ? H.deal(id) : null;
  var found = document.getElementById('deal-found');
  var missing = document.getElementById('deal-missing');
  var crumb = document.getElementById('crumb-name');

  if (!d) {
    if (missing) missing.hidden = false;
    if (crumb) crumb.textContent = 'Not found';
    document.title = 'Deal not found | ' + CFG.brandName;
    H.icons();
    return;
  }

  var m = H.merchant(d.merchant) || { name: '', areas: [] };
  var cat = H.category(d.category);
  var st = H.status(d);
  document.title = d.title + ' — ' + m.name + ' | ' + CFG.brandName;
  var md = document.querySelector('meta[name="description"]');
  if (md) md.setAttribute('content', d.title + ' at ' + m.name + ' (' + H.areasText(d.areas) + '). ' + st.label + '. Sample deal on ' + CFG.brandName + '.');
  if (crumb) crumb.textContent = d.title;
  if (found) found.hidden = false;
  ['deal-body', 'similar-wrap'].forEach(function (x) { var e = document.getElementById(x); if (e) e.hidden = false; });

  /* ---------- hero ---------- */
  var badges = document.getElementById('deal-badges');
  if (badges) {
    var b = [];
    if (cat) b.push('<a class="quick-chip" href="/deals?cat=' + encodeURIComponent(cat.id) + '"><i data-lucide="' + esc(cat.icon) + '" class="mr-1.5 h-4 w-4" aria-hidden="true"></i>' + esc(cat.name) + '</a>');
    b.push('<span class="chip ' + (st.key === 'expired' ? 'chip-dim' : st.key === 'upcoming' ? 'chip-soon' : st.ending ? 'chip-hot' : 'chip-new') + '">' + esc(st.label) + '</span>');
    if (d.days) b.push('<span class="chip chip-sample">' + esc(d.days) + '</span>');
    b.push('<span class="chip chip-sample">Sample</span>');
    badges.innerHTML = b.join('');
  }
  var hero = document.getElementById('deal-hero');
  if (hero) hero.innerHTML = H.stub(d, { size: 'lg', link: false });

  /* ---------- how to redeem ---------- */
  var steps;
  if (st.key === 'expired') steps = ['This deal ended on ' + H.fmtDate(st.end) + ' and can no longer be used.', 'Browse the board for a live deal from ' + m.name + ' or a similar shop.'];
  else if (d.type === 'code') steps = ['Press “Tear & copy” to reveal and copy the code ' + (st.key === 'upcoming' ? '(from ' + H.fmtDate(st.start) + ')' : '') + '.', 'Open ' + m.name + '’s own website or app and add what you want to your cart' + (d.minSpend ? ' (at least ' + H.money(d.minSpend) + ')' : '') + '.', 'Paste the code in the promo box at checkout and check the new total before you pay.'];
  else if (d.type === 'instore') steps = ['Save the voucher to your wallet, or tear it to see the code.', 'Visit ' + m.name + ' in ' + H.areasText(d.areas) + (d.days ? ' (' + d.days + ')' : '') + '.', 'Show the voucher code at the counter before you order or pay' + (d.minSpend ? '; the bill must be at least ' + H.money(d.minSpend) : '') + '.', 'For busy days, send a voucher claim from your wallet so the shop expects you.'];
  else steps = ['No code is needed.', d.areas.length === 1 && d.areas[0] === 'online' ? 'Order on ' + m.name + '’s own website or app; the offer is applied at checkout.' : 'Show this page or mention the deal at ' + m.name + ' when you order.', 'Check the bill or checkout shows the free extra before you pay.'];
  var ht = document.getElementById('howto');
  if (ht) ht.innerHTML = steps.map(function (s) { return '<li><span class="pt-2">' + esc(s) + '</span></li>'; }).join('');

  /* ---------- terms ---------- */
  var terms = document.getElementById('terms');
  if (terms) {
    var rows = [
      ['badge-percent', 'Value', H.valueText(d)],
      ['receipt', 'Minimum spend', d.minSpend ? H.money(d.minSpend) : 'None'],
      ['calendar', 'Valid', (st.key === 'upcoming' ? 'From ' + H.fmtDate(st.start, true) + ' to ' : 'Until ') + H.fmtDate(st.end, true)],
      ['map-pin', 'Where', H.areasText(d.areas)],
      ['ticket', 'Type', H.typeLabel(d) + (d.code ? ' · code ' + (st.key === 'expired' ? d.code + ' (expired)' : 'shown when torn') : '')]
    ];
    if (d.days) rows.push(['clock', 'Days', d.days]);
    (d.terms || []).forEach(function (t) { rows.push(['check', '', t]); });
    terms.innerHTML = rows.map(function (r) {
      return '<li><i data-lucide="' + r[0] + '" class="mt-0.5 h-5 w-5 shrink-0 text-primary-ink" aria-hidden="true"></i><span>' + (r[1] ? '<strong class="font-display">' + esc(r[1]) + ':</strong> ' : '') + esc(r[2]) + '</span></li>';
    }).join('');
  }

  /* ---------- merchant ---------- */
  var about = document.getElementById('about');
  if (about) {
    var others = H.list('deals').filter(function (x) { return x.merchant === m.id && x.id !== d.id && H.status(x).key !== 'expired'; }).length;
    about.innerHTML = '<div class="flex items-start gap-4">' + H.monogram(m, 'lg') + '<div class="min-w-0"><p class="h-card">' + esc(m.name) + '</p>' +
      '<p class="mt-2 text-soft">' + esc(m.about) + '</p>' +
      '<p class="mono-note mt-3">' + esc(H.areasText(m.areas)) + ' · ' + esc(m.hours) + '</p>' +
      '<a class="link-arrow mt-4" href="/deals?store=' + encodeURIComponent(m.id) + '">All deals from this shop' + (others ? ' (' + (others + 1) + ')' : '') + '<i data-lucide="arrow-right" class="h-4 w-4" aria-hidden="true"></i></a></div></div>';
  }

  /* ---------- photo ---------- */
  var ph = document.getElementById('deal-photo');
  var img = d.image || (cat && cat.image);
  if (ph) {
    if (img) ph.innerHTML = '<img src="' + esc(H.photo(img, 900)) + '" alt="' + esc((cat ? cat.name + ': ' : '') + d.blurb) + '" width="900" height="675" loading="lazy" onerror="this.onerror=null;this.src=\'/assets/img/fallback.svg\'">';
    else ph.hidden = true;
  }

  /* ---------- calculator ---------- */
  var bill = document.getElementById('calc-bill');
  var out = document.getElementById('calc-out');
  var hint = document.getElementById('calc-hint');
  var quick = document.getElementById('calc-quick');
  var calcForm = document.getElementById('calc-form');
  function calc() {
    if (!out) return;
    if (d.style === 'bogo' || d.style === 'freebie') {
      out.innerHTML = '<span class="mono-note">Extra worth about</span><span class="calc-big" data-calc-big>' + esc(H.money(d.worth)) + '</span>' +
        '<span class="text-sm text-soft">' + (d.style === 'bogo' ? 'You get ' + esc(d.badge || '1+1') + ' on the items in the terms. Your bill is for the items you pay for.' : 'A free extra on top of what you pay for' + (d.minSpend ? ', on bills from ' + esc(H.money(d.minSpend)) : '') + '.') + '</span>';
      return;
    }
    var v = bill ? Number(bill.value) : 0;
    var r = H.saving(d, v);
    if (r.reason === 'empty') { out.innerHTML = '<span class="mono-note">Type your bill to see the saving.</span><span class="calc-big" data-calc-big>' + esc(H.money(0)) + '</span>'; return; }
    if (r.reason === 'min') {
      out.innerHTML = '<span class="mono-note">Not yet</span><span class="calc-big !text-[1.5rem] !text-primary-ink">Add ' + esc(H.money(r.short)) + ' more</span><span class="text-sm text-soft">This deal starts at a bill of ' + esc(H.money(d.minSpend)) + '.</span>';
      return;
    }
    out.innerHTML = '<span class="mono-note">You save</span><span class="calc-big" data-calc-big></span>' +
      '<span class="text-sm text-soft">You pay <strong>' + esc(H.money(r.pay)) + '</strong> instead of ' + esc(H.money(v)) + (r.capped ? ' · capped at ' + esc(H.money(d.cap)) : '') + '</span>';
    H.tick(out.querySelector('[data-calc-big]'), H.money(r.saving));
    if (st.key !== 'active') out.insertAdjacentHTML('beforeend', '<span class="text-sm font-semibold text-primary-ink">' + esc(st.key === 'expired' ? 'This deal has expired.' : 'Usable from ' + H.fmtDate(st.start) + '.') + '</span>');
  }
  if (d.style === 'bogo' || d.style === 'freebie') { if (calcForm) calcForm.hidden = true; }
  else {
    if (hint) hint.textContent = d.minSpend ? 'Minimum bill ' + H.money(d.minSpend) + (d.cap ? ' · saving capped at ' + H.money(d.cap) : '') : (d.cap ? 'Saving capped at ' + H.money(d.cap) : '');
    if (quick) {
      var base = d.minSpend || 1000;
      var picks = [base, Math.round(base * 1.6 / 100) * 100, Math.round(base * 3 / 100) * 100];
      quick.innerHTML = picks.map(function (p) { return '<button type="button" class="toggle-chip" data-bill="' + p + '" aria-pressed="false">' + esc(H.money(p)) + '</button>'; }).join('');
      quick.addEventListener('click', function (e) {
        var bt = e.target.closest('[data-bill]'); if (!bt || !bill) return;
        bill.value = bt.getAttribute('data-bill');
        quick.querySelectorAll('[data-bill]').forEach(function (x) { x.setAttribute('aria-pressed', x === bt ? 'true' : 'false'); });
        calc();
      });
    }
    if (bill) bill.addEventListener('input', function () {
      if (Number(bill.value) < 0) bill.value = '';
      if (quick) quick.querySelectorAll('[data-bill]').forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-bill') === bill.value ? 'true' : 'false'); });
      calc();
    });
  }
  calc();

  /* ---------- similar + recent ---------- */
  var sim = document.getElementById('similar');
  if (sim) {
    var pool = H.list('deals').filter(function (x) { return x.id !== d.id && H.status(x).key !== 'expired'; });
    var same = pool.filter(function (x) { return x.category === d.category && x.merchant !== d.merchant; });
    var mine = pool.filter(function (x) { return x.merchant === d.merchant; });
    var rest = pool.filter(function (x) { return same.indexOf(x) === -1 && mine.indexOf(x) === -1 && x.featured; });
    var pick = same.concat(mine, rest).slice(0, 4);
    sim.innerHTML = pick.map(function (x) { return H.stub(x); }).join('');
    var more = document.getElementById('similar-more');
    if (more && cat) { more.setAttribute('href', '/deals?cat=' + encodeURIComponent(cat.id)); more.textContent = 'All ' + cat.name.toLowerCase() + ' deals'; }
  }
  var rec = H.recent().filter(function (x) { return x !== d.id; }).slice(0, 5);
  var recWrap = document.getElementById('recent-wrap');
  var recHost = document.getElementById('recent');
  if (recWrap && recHost && rec.length) {
    recWrap.hidden = false;
    recHost.innerHTML = rec.map(function (x) { return H.stub(H.deal(x), { size: 'sm' }); }).join('');
  }
  H.pushRecent(d.id);

  /* ---------- sticky bar ---------- */
  var bar = document.getElementById('deal-sticky');
  if (bar) {
    var primary;
    if (st.key === 'expired') primary = '<span class="stamp !text-xs">Expired</span><a href="/deals?cat=' + encodeURIComponent(d.category) + '" class="btn btn-ink btn-sm flex-1 justify-center">Find a live deal</a>';
    else if (d.code) primary = '<button type="button" class="btn btn-primary btn-sm flex-1 justify-center" data-copy-code="' + esc(d.id) + '"' + (st.key === 'upcoming' ? ' disabled' : '') + '><i data-lucide="scissors" class="h-4 w-4" aria-hidden="true"></i><span data-again="Copy again">' + (st.key === 'upcoming' ? 'Starts ' + esc(H.fmtDate(st.start)) : 'Tear & copy') + '</span></button>';
    else primary = '<span class="mono-note flex-1">No code needed</span>';
    bar.innerHTML = primary + H.saveButton(d, 'shrink-0');
    document.body.classList.add('has-sticky');
    var heroEl = document.getElementById('deal-hero');
    if ('IntersectionObserver' in window && heroEl) {
      var io = new IntersectionObserver(function (en) { bar.classList.toggle('is-on', !en[0].isIntersecting); });
      io.observe(heroEl);
    } else bar.classList.add('is-on');
  }

  /* ---------- report dialog ---------- */
  var rf = document.getElementById('report-form');
  var rd = document.getElementById('report-deal');
  if (rd) rd.textContent = d.title + ' · ' + m.name + (d.code ? ' · code ' + d.code : '');
  var note = document.getElementById('f-note');
  var counter = document.getElementById('report-counter');
  var max = (H.LIM.noteMax || 240);
  if (note && counter) note.addEventListener('input', function () { counter.textContent = note.value.length + ' / ' + max; counter.classList.toggle('is-over', note.value.length >= max); });
  if (rf) {
    rf.addEventListener('submit', function (e) {
      e.preventDefault();
      var issue = rf.querySelector('input[name="issue"]:checked');
      if (!issue) { H.showErrors(rf, null, [{ field: 'issue', msg: 'Choose what went wrong.' }]); var f = rf.querySelector('input[name="issue"]'); if (f) f.focus(); return; }
      H.showErrors(rf, null, []);
      var lines = ['⚠️ CODE PROBLEM — ' + d.title + ' (' + d.id + (d.code ? ', code ' + d.code : '') + ')', '🏪 Shop: ' + m.name + ' · ' + H.areasText(d.areas), '❗ Issue: ' + issue.value];
      var n = note ? H.clip(note.value, max) : '';
      if (n) lines.push('📝 Note: ' + n);
      window.open(H.waUrl(lines.join('\n')), '_blank', 'noopener');
      H.closeOverlay('report-dialog');
      rf.reset(); if (counter) counter.textContent = '0 / ' + max;
      H.toast('WhatsApp opened with your report', 'info');
    });
  }

  H.syncSaveButtons();
  H.icons();
})();
