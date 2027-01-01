/* ============================================================
   TEARLINE — home page
   Hero fan + search suggestions, facts, category tabs, category
   cards, ending-soon rail, merchant strip, deal alerts and FAQ.
   ============================================================ */
(function () {
  'use strict';
  var H = window.Hub;
  if (!H) return;
  var esc = H.esc, CFG = H.CFG;
  var deals = H.list('deals');
  function live(d) { return H.status(d).key !== 'expired'; }
  function active(d) { return H.status(d).key === 'active'; }

  /* ---------- hero fan ---------- */
  var fan = document.getElementById('hero-fan');
  if (fan) {
    var heroes = deals.filter(function (d) { return d.hero && live(d); });
    if (heroes.length < 4) heroes = heroes.concat(deals.filter(function (d) { return d.featured && live(d) && !d.hero; })).slice(0, 4);
    fan.innerHTML = heroes.slice(0, 4).map(function (d) {
      return '<div class="fan-card" role="listitem"><div class="fan-bob">' + H.stub(d, { size: 'md' }) + '</div></div>';
    }).join('');
  }

  /* ---------- quick chips ---------- */
  var qc = document.getElementById('quick-chips');
  if (qc) {
    qc.innerHTML = (H.DATA.popularSearches || []).map(function (q) {
      return '<a class="quick-chip" href="/deals?q=' + encodeURIComponent(q) + '">' + esc(q) + '</a>';
    }).join('');
  }

  /* ---------- search suggestions (combobox) ---------- */
  var form = document.getElementById('hero-search');
  var input = document.getElementById('hero-q');
  var box = document.getElementById('hero-suggest');
  var items = [], cursor = -1;
  function hl(text, q) {
    var t = String(text), i = t.toLowerCase().indexOf(q.toLowerCase());
    if (!q || i === -1) return esc(t);
    return esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + q.length)) + '</mark>' + esc(t.slice(i + q.length));
  }
  function suggest(q) {
    q = q.trim();
    items = [];
    if (q.length < 2) return;
    var ql = q.toLowerCase();
    H.list('categories').forEach(function (c) {
      if (c.name.toLowerCase().indexOf(ql) !== -1) items.push({ kind: 'Category', label: c.name, icon: c.icon, href: '/deals?cat=' + encodeURIComponent(c.id) });
    });
    H.list('merchants').forEach(function (m) {
      if (m.name.toLowerCase().indexOf(ql) !== -1) items.push({ kind: 'Shop', label: m.name, mono: m, href: '/deals?store=' + encodeURIComponent(m.id) });
    });
    deals.filter(function (d) { return live(d) && H.matches(d, q); }).slice(0, 6).forEach(function (d) {
      items.push({ kind: H.valueParts(d).big + ' ' + H.valueParts(d).small, label: d.title, icon: 'ticket', href: '/deal?id=' + encodeURIComponent(d.id) });
    });
    items = items.slice(0, 8);
    items.push({ kind: 'Search', label: 'See all results for “' + q + '”', icon: 'search', href: '/deals?q=' + encodeURIComponent(q), all: true });
  }
  function draw() {
    if (!box || !input) return;
    var q = input.value.trim();
    if (!items.length) { box.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); return; }
    box.innerHTML = items.map(function (it, i) {
      var ico = it.mono ? H.monogram(it.mono) : '<span class="s-ico"><i data-lucide="' + esc(it.icon) + '" class="h-4 w-4" aria-hidden="true"></i></span>';
      return '<li role="option" id="sg-' + i + '" data-href="' + esc(it.href) + '" aria-selected="' + (i === cursor) + '">' + ico +
        '<span class="min-w-0 flex-1 truncate">' + (it.all ? esc(it.label) : hl(it.label, q)) + '</span><span class="s-kind">' + esc(it.kind) + '</span></li>';
    }).join('');
    box.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    if (cursor >= 0) input.setAttribute('aria-activedescendant', 'sg-' + cursor); else input.removeAttribute('aria-activedescendant');
    H.icons();
  }
  function go(href) { if (href) window.location.href = href; }
  if (input && box) {
    input.addEventListener('input', function () { cursor = -1; suggest(input.value); draw(); });
    input.addEventListener('focus', function () { if (input.value.trim().length >= 2) { suggest(input.value); draw(); } });
    input.addEventListener('keydown', function (e) {
      if (box.hidden || !items.length) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); cursor = (cursor + 1) % items.length; draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); cursor = cursor <= 0 ? items.length - 1 : cursor - 1; draw(); }
      else if (e.key === 'Enter' && cursor >= 0) { e.preventDefault(); go(items[cursor].href); }
      else if (e.key === 'Escape') { e.preventDefault(); items = []; cursor = -1; draw(); }
    });
    box.addEventListener('mousedown', function (e) {
      var li = e.target.closest('[data-href]');
      if (li) { e.preventDefault(); go(li.getAttribute('data-href')); }
    });
    document.addEventListener('click', function (e) { if (form && !form.contains(e.target)) { items = []; draw(); } });
  }
  if (form) {
    form.addEventListener('submit', function (e) {
      if (input && !input.value.trim()) { e.preventDefault(); go('/deals'); }
    });
  }

  /* ---------- facts ---------- */
  function setText(id, v) { var el = document.getElementById(id); if (el) el.textContent = v; }
  setText('fact-live', String(deals.filter(active).length));
  setText('fact-shops', String(H.list('merchants').length));
  setText('fact-areas', String(H.list('areas').filter(function (a) { return a.id !== 'online'; }).length));
  setText('fact-codes', String(deals.filter(function (d) { return d.type === 'code' && active(d); }).length));
  var pk = (CFG.packages || [])[0];
  if (pk) setText('biz-from', H.money(pk.perWeek));

  /* ---------- category tabs ---------- */
  var tabsHost = document.getElementById('cat-tabs');
  var panel = document.getElementById('cat-panel');
  function sortFeatured(a, b) {
    var fa = a.featured ? 0 : 1, fb = b.featured ? 0 : 1;
    if (fa !== fb) return fa - fb;
    return H.status(a).daysLeft - H.status(b).daysLeft;
  }
  function showCat(id) {
    if (!panel) return;
    var pool = deals.filter(function (d) { return active(d) && (id === 'all' || d.category === id); }).sort(sortFeatured);
    var cat = H.category(id);
    panel.setAttribute('aria-labelledby', 'tab-' + id);
    panel.innerHTML = pool.length
      ? '<div class="stub-grid stub-grid--2 stagger">' + pool.slice(0, 6).map(function (d) { return H.stub(d); }).join('') + '</div>'
      : '<div class="empty"><p class="h-card">No live deals in this counter right now.</p><p class="mono-note mt-2">Check back soon, or browse everything.</p></div>';
    var count = document.getElementById('cat-count');
    if (count) count.textContent = 'Showing ' + Math.min(6, pool.length) + ' of ' + pool.length + ' live deal' + (pool.length === 1 ? '' : 's') + (cat ? ' in ' + cat.name : '');
    var more = document.getElementById('cat-more');
    if (more) {
      more.setAttribute('href', id === 'all' ? '/deals' : '/deals?cat=' + encodeURIComponent(id));
      more.textContent = cat ? 'See all in ' + cat.name : 'See all deals';
    }
    H.icons();
  }
  if (tabsHost) {
    tabsHost.innerHTML = H.tabButtons('all');
    tabsHost.querySelectorAll('[role="tab"]').forEach(function (b) {
      b.id = 'tab-' + b.getAttribute('data-tab');
      b.setAttribute('aria-controls', 'cat-panel');
    });
    var t = H.tabs(tabsHost, showCat);
    t.select('all', false, true);
    showCat('all');
  }

  /* ---------- category cards ---------- */
  var cards = document.getElementById('cat-cards');
  if (cards) {
    cards.innerHTML = H.list('categories').map(function (c) {
      var n = deals.filter(function (d) { return d.category === c.id && active(d); }).length;
      return '<a class="cat-card" href="/deals?cat=' + encodeURIComponent(c.id) + '">' +
        '<img src="' + esc(H.photo(c.image, 600)) + '" alt="' + esc(c.name) + ' — ' + esc(c.blurb) + '" width="600" height="450" loading="lazy" onerror="this.onerror=null;this.src=\'/assets/img/fallback.svg\'">' +
        '<span class="cat-card-body"><span class="h-card block">' + esc(c.name) + '</span><span class="count">' + n + ' live deal' + (n === 1 ? '' : 's') + '</span></span></a>';
    }).join('');
  }

  /* ---------- ending soon ---------- */
  var rail = document.getElementById('ending-rail');
  if (rail) {
    var ending = deals.filter(function (d) { return H.status(d).ending; }).sort(function (a, b) { return H.status(a).daysLeft - H.status(b).daysLeft; });
    rail.innerHTML = ending.length
      ? ending.map(function (d) { return H.stub(d); }).join('')
      : '<div class="empty"><p class="h-card">Nothing ends in the next few days.</p></div>';
    document.querySelectorAll('[data-rail]').forEach(function (b) {
      b.addEventListener('click', function () {
        var dir = b.getAttribute('data-rail') === 'next' ? 1 : -1;
        try { rail.scrollBy({ left: dir * Math.max(300, rail.clientWidth * 0.8), behavior: H.reduced() ? 'auto' : 'smooth' }); } catch (err) { rail.scrollLeft += dir * 320; }
      });
    });
  }

  /* ---------- merchants ---------- */
  var strip = document.getElementById('merchant-strip');
  if (strip) {
    strip.innerHTML = H.list('merchants').map(function (m) {
      var n = deals.filter(function (d) { return d.merchant === m.id && live(d); }).length;
      return '<a class="merchant-pill" href="/deals?store=' + encodeURIComponent(m.id) + '">' + H.monogram(m) +
        '<span class="flex flex-col leading-tight"><span>' + esc(m.name) + '</span><small>' + n + ' deal' + (n === 1 ? '' : 's') + ' · ' + esc(m.online ? 'online' : H.area(m.areas[0])) + '</small></span></a>';
    }).join('');
  }

  /* ---------- deal alerts ---------- */
  var alertCats = document.getElementById('alert-cats');
  var alertArea = document.getElementById('alert-area');
  var saved = H.read(H.KEYS.alerts, {}) || {};
  var chosen = Array.isArray(saved.cats) ? saved.cats.filter(function (id) { return H.category(id); }) : [];
  if (alertCats) {
    alertCats.innerHTML = H.list('categories').map(function (c) {
      var on = chosen.indexOf(c.id) !== -1;
      return '<button type="button" class="toggle-chip" data-alert-cat="' + esc(c.id) + '" aria-pressed="' + on + '"><i data-lucide="' + esc(c.icon) + '" class="h-4 w-4" aria-hidden="true"></i>' + esc(c.short) + '</button>';
    }).join('');
    alertCats.addEventListener('click', function (e) {
      var b = e.target.closest('[data-alert-cat]');
      if (!b) return;
      var id = b.getAttribute('data-alert-cat'), i = chosen.indexOf(id);
      if (i === -1) chosen.push(id); else chosen.splice(i, 1);
      b.setAttribute('aria-pressed', i === -1 ? 'true' : 'false');
      H.write(H.KEYS.alerts, { cats: chosen, area: alertArea ? alertArea.value : '' });
      var er = document.getElementById('alert-error'); if (er) er.hidden = true;
    });
  }
  if (alertArea) {
    alertArea.innerHTML = '<option value="">Anywhere in Bangladesh</option>' + H.list('areas').map(function (a) {
      return '<option value="' + esc(a.id) + '">' + esc(a.city === 'Dhaka' ? a.name + ', Dhaka' : a.name) + '</option>';
    }).join('');
    if (saved.area && H.list('areas').some(function (a) { return a.id === saved.area; })) alertArea.value = saved.area;
    alertArea.addEventListener('change', function () { H.write(H.KEYS.alerts, { cats: chosen, area: alertArea.value }); });
  }
  var alertBtn = document.getElementById('alert-send');
  if (alertBtn) {
    alertBtn.addEventListener('click', function () {
      var er = document.getElementById('alert-error');
      if (!chosen.length) {
        if (er) { er.textContent = 'Pick at least one category for your alerts.'; er.hidden = false; }
        var first = alertCats && alertCats.querySelector('button'); if (first) first.focus();
        return;
      }
      var names = H.list('categories').filter(function (c) { return chosen.indexOf(c.id) !== -1; }).map(function (c) { return c.name; });
      var msg = '🔔 Please add me to ' + CFG.brandName + ' deal alerts' +
        '\nCategories: ' + names.join(', ') +
        (alertArea && alertArea.value ? '\nArea: ' + H.area(alertArea.value) : '\nArea: anywhere');
      window.open(H.waUrl(msg), '_blank', 'noopener');
      H.toast('WhatsApp opened with your alert request', 'info');
    });
  }

  /* ---------- FAQ ---------- */
  var faq = document.getElementById('faq-list');
  if (faq) faq.innerHTML = H.faqHtml(H.DATA.faqs);

  H.syncSaveButtons();
  H.initReveal();
  H.icons();
})();
