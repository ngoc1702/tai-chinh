/* Matchwise front end: local times, odds format, filters, mobile menu, tip form. */
(function () {
  'use strict';
  var all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  // Kick-off times in the visitor's own time zone.
  var fmt;
  try { fmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) {}
  if (fmt) all('.js-time').forEach(function (t) { t.textContent = fmt.format(new Date(+t.dataset.ts * 1000)); });

  // Odds format: decimal / American / fractional.
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function conv(d, f) {
    if (f === 'us') return d >= 2 ? '+' + Math.round((d - 1) * 100) : '-' + Math.round(100 / (d - 1));
    if (f === 'frac') {
      var n = Math.round((d - 1) * 100), g = gcd(n, 100);
      return (n / g) + '/' + (100 / g);
    }
    return d.toFixed(2);
  }
  var sel = document.querySelector('.js-oddsfmt');
  function applyOdds(f) { all('.js-odds').forEach(function (o) { o.textContent = conv(parseFloat(o.dataset.dec), f); }); }
  var saved = store.get('mw_odds') || 'dec';
  if (sel) {
    sel.value = saved;
    sel.addEventListener('change', function () { store.set('mw_odds', sel.value); applyOdds(sel.value); });
  }
  if (saved !== 'dec') applyOdds(saved);

  // Sport filter chips on the homepage rail.
  all('.js-filter').forEach(function (bar) {
    var target = document.querySelector(bar.dataset.target);
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || !target) return;
      all('button', bar).forEach(function (x) { x.classList.toggle('is-on', x === b); });
      all('[data-sport]', target).forEach(function (c) { c.hidden = !!b.dataset.f && c.dataset.sport !== b.dataset.f; });
      target.scrollLeft = 0;
    });
  });

  // Mobile menu.
  var drawer = document.querySelector('.drawer');
  all('.js-nav').forEach(function (b) { b.addEventListener('click', function () { drawer.hidden = false; }); });
  if (drawer) drawer.addEventListener('click', function (e) {
    if (e.target === drawer || e.target.closest('.js-nav-close')) drawer.hidden = true;
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer) drawer.hidden = true; });

  // Tip form: picks follow the chosen match and market.
  var form = document.querySelector('.js-tipform');
  if (form) {
    var match = form.querySelector('.js-match'), market = form.querySelector('.js-market'),
        picks = form.querySelector('.js-picks'), lineL = form.querySelector('.js-line'),
        line = lineL.querySelector('input'), custom = form.querySelector('.js-custom'),
        customIn = custom.querySelector('input'), newm = form.querySelector('.js-newmatch'),
        stake = form.querySelector('.js-stake'), out = form.querySelector('.js-stakeout');
    var teams = function () {
      if (match.value === 'new') return { home: form.elements.home.value || 'Home', away: form.elements.away.value || 'Away' };
      var o = match.selectedOptions[0];
      return { home: (o && o.dataset.home) || 'Home', away: (o && o.dataset.away) || 'Away' };
    };
    var fmtLine = function (n) { return (n > 0 ? '+' : '') + n; };
    var render = function () {
      var opt = market.selectedOptions[0], t = teams(), l = parseFloat(line.value) || 0,
          map = JSON.parse(opt.dataset.picks), checked = form.querySelector('input[name=pick]:checked'),
          cur = checked ? checked.value : null;
      lineL.hidden = !opt.dataset.line;
      line.required = !!opt.dataset.line;
      custom.hidden = market.value !== 'other';
      customIn.required = market.value === 'other';
      picks.innerHTML = '';
      Object.keys(map).forEach(function (k, i) {
        var txt = map[k].replace('%home%', t.home).replace('%away%', t.away)
          .replace('%line%', market.value === 'total' ? (line.value || 'X') : fmtLine(l))
          .replace('%rline%', fmtLine(-l)).replace('%custom%', customIn.value || 'Custom selection');
        var lab = document.createElement('label'), inp = document.createElement('input');
        inp.type = 'radio'; inp.name = 'pick'; inp.value = k; inp.required = true;
        inp.checked = cur && map[cur] ? cur === k : i === 0;
        lab.appendChild(inp); lab.appendChild(document.createTextNode(txt));
        picks.appendChild(lab);
      });
    };
    match.addEventListener('change', function () {
      newm.hidden = match.value !== 'new';
      all('input', newm).forEach(function (i) { i.required = match.value === 'new' && i.name !== 'league'; });
      render();
    });
    [market, line, form.elements.home, form.elements.away, customIn].forEach(function (el) { el.addEventListener('input', render); });
    stake.addEventListener('input', function () { out.textContent = stake.value; });
    if (match.value === 'new') match.dispatchEvent(new Event('change'));
    render();
  }
})();
