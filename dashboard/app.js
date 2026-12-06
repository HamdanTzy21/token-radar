// Token Radar's dashboard. It reads window.RADAR (written beside dashboard/ by main.ts) and renders
// the ranked board with search, category/chain filters, a watchlist toggle and sorting; a per-protocol
// detail panel with the model's own inputs and the protocol's farm plan; a live-token view that shows
// the comparables the model is anchored to; and a method page. No network: every byte it shows is in
// data.js. No external links: the page never leaves the snapshot.
(function () {
  'use strict';

  var D = window.RADAR;
  var rows = D.rows;
  var PAGE = 50;
  var state = { q: '', cat: '', chain: '', wl: false, sort: 'rank', page: 0, sel: null };

  function $(id) { return document.getElementById(id); }
  function money(n) {
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + n;
  }
  function pct(n) {
    if (n === null || n === undefined) return '—';
    var s = (n > 0 ? '+' : '') + n.toFixed(1) + '%';
    return '<span class="' + (n > 0 ? 'up' : n < 0 ? 'down' : '') + '">' + s + '</span>';
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ---- header stats ----
  var top = rows[0];
  $('stats').innerHTML =
    '<div class="stat"><b>' + D.board_size + '</b><span>protocols ranked</span></div>' +
    '<div class="stat"><b>' + D.watchlist_size + '</b><span>watchlist</span></div>' +
    '<div class="stat"><b>' + D.early_size + '</b><span>early finds</span></div>' +
    '<div class="stat"><b>' + money(top ? top.implied_value_usd : 0) + '</b><span>top implied value</span></div>';
  $('foot').textContent = 'Snapshot as of ' + D.as_of + ' · ' + D.source + ' · Model ' + D.model_version +
    ' · Implied values are this radar\u2019s own claim, not a prediction that a token will launch.';

  // ---- filters ----
  var cats = {}, chains = {};
  rows.forEach(function (r) {
    if (r.category) cats[r.category] = 1;
    r.chains.forEach(function (c) { chains[c] = 1; });
  });
  Object.keys(cats).sort().forEach(function (c) {
    $('cat').appendChild(new Option(c, c));
  });
  Object.keys(chains).sort().forEach(function (c) {
    $('chain').appendChild(new Option(c, c));
  });

  function filtered() {
    var q = state.q.trim().toLowerCase();
    var list = rows.filter(function (r) {
      if (state.wl && !r.watchlist) return false;
      if (state.cat && r.category !== state.cat) return false;
      if (state.chain && r.chains.indexOf(state.chain) < 0) return false;
      if (q && r.name.toLowerCase().indexOf(q) < 0 && r.slug.indexOf(q) < 0) return false;
      return true;
    });
    var key = state.sort;
    list.sort(function (a, b) {
      if (key === 'value') return b.implied_value_usd - a.implied_value_usd;
      if (key === 'tvl') return b.tvl_usd - a.tvl_usd;
      if (key === 'growth') return (b.change_7d || 0) - (a.change_7d || 0);
      if (key === 'age') return (b.age_days || 0) - (a.age_days || 0);
      return a.rank - b.rank;
    });
    return list;
  }

  function render() {
    var list = filtered();
    var pages = Math.max(1, Math.ceil(list.length / PAGE));
    if (state.page >= pages) state.page = pages - 1;
    var slice = list.slice(state.page * PAGE, state.page * PAGE + PAGE);
    $('count').textContent = list.length + ' of ' + rows.length + ' protocols · page ' + (state.page + 1) + ' of ' + pages;
    $('page').textContent = 'Page ' + (state.page + 1) + ' / ' + pages;
    $('prev').disabled = state.page === 0;
    $('next').disabled = state.page >= pages - 1;
    $('rows').innerHTML = slice.map(function (r) {
      return '<tr data-slug="' + esc(r.slug) + '"' + (state.sel === r.slug ? ' class="sel"' : '') + '>' +
        '<td>' + r.rank + '</td>' +
        '<td><b>' + esc(r.name) + '</b>' + (r.watchlist ? '<span class="badge">WATCHLIST</span>' : '') + '<br><span style="color:var(--muted);font-size:12px">' + esc(r.slug) + '</span></td>' +
        '<td>' + esc(r.category || '—') + '</td>' +
        '<td>' + esc(r.chains.slice(0, 2).join(', ')) + (r.chains.length > 2 ? ' +' + (r.chains.length - 2) : '') + '</td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num">' + pct(r.change_7d) + '</td>' +
        '<td class="num"><b>' + money(r.implied_value_usd) + '</b></td></tr>';
    }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('#rows tr'), function (tr) {
      tr.addEventListener('click', function () { showDetail(tr.getAttribute('data-slug')); });
    });
  }

  function showDetail(slug) {
    var r = null;
    for (var i = 0; i < rows.length; i++) if (rows[i].slug === slug) r = rows[i];
    if (!r) return;
    state.sel = slug;
    var age = r.age_days === null ? 'unknown' : r.age_days + ' days';
    var steps = r.farm_steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    $('detail').innerHTML =
      '<h2>' + esc(r.name) + '</h2>' +
      '<p class="meta">Rank #' + r.rank + ' · ' + esc(r.category || 'Uncategorised') + ' · ' + esc(r.chains.join(', ')) +
      ' · listed ' + esc(r.listed_at || 'unknown') + '</p>' +
      '<p>Implied value<br><span class="big">' + money(r.implied_value_usd) + '</span></p>' +
      '<h3>How the value is built</h3><dl>' +
      '<dt>TVL</dt><dd>' + money(r.tvl_usd) + '</dd>' +
      '<dt>Category multiple</dt><dd>×' + r.base_multiple.toFixed(3) + '</dd>' +
      '<dt>7-day growth</dt><dd>' + (r.change_7d === null ? '—' : (r.change_7d > 0 ? '+' : '') + r.change_7d.toFixed(1) + '%') + ' → ×' + r.growth_multiplier.toFixed(2) + '</dd>' +
      '<dt>Age (' + age + ')</dt><dd>×' + r.maturity_multiplier.toFixed(2) + '</dd>' +
      '<dt>Chain breadth (' + r.chains.length + ' chains)</dt><dd>×' + r.breadth_multiplier.toFixed(2) + '</dd>' +
      '</dl>' +
      '<p class="meta">The category multiple is the median market-cap-to-TVL ratio of live-token protocols in the same category, in this snapshot. No token is recorded for this protocol.</p>' +
      '<h3>Farm plan</h3><ol>' + steps + '</ol>';
    render();
  }

  // ---- live tokens ----
  $('liveRows').innerHTML = D.live.map(function (p) {
    return '<tr><td><b>' + esc(p.name) + '</b></td><td>' + esc(p.category || '—') + '</td>' +
      '<td class="num">' + money(p.tvl_usd) + '</td><td class="num">' + money(p.mcap_usd || 0) + '</td>' +
      '<td class="num">' + (p.mcap_tvl_ratio === null ? '—' : p.mcap_tvl_ratio.toFixed(3)) + '</td></tr>';
  }).join('');

  // ---- method ----
  var multRows = Object.keys(D.category_multiples).sort().map(function (c) {
    return '<tr><td>' + esc(c) + '</td><td class="num">' + D.category_multiples[c].toFixed(3) + '</td></tr>';
  }).join('');
  $('method').innerHTML =
    '<p class="lede">Implied value = TVL × category multiple × growth × maturity × breadth. Every factor comes from the snapshot itself; no protocol name is special-cased.</p>' +
    '<p><b>1. Comparables anchor.</b> The base multiple for a category is the median market-cap-to-TVL ratio of the live-token protocols in that category, in this snapshot. Categories with fewer than 4 live tokens use the snapshot-wide median of ' + D.overall_multiple.toFixed(3) + '. Multiples are clamped to 0.05–1.00.</p>' +
    '<table><thead><tr><th>Category</th><th class="num">Multiple</th></tr></thead><tbody>' + multRows + '</tbody></table>' +
    '<p><b>2. Momentum.</b> Seven-day TVL change, clamped to −60%…+120%, weighted 0.6: growth × (1 + growth × 0.6).</p>' +
    '<p><b>3. Maturity.</b> Age since first tracked: 0.70 + min(age, 1460 days) / 1460 × 0.30. Unknown age counts as 365 days. A protocol that has run for years with no token is worth more than a fresh one at the same TVL.</p>' +
    '<p><b>4. Breadth.</b> Each extra chain adds 2%, up to 5 extra chains: multi-chain reach is worth more.</p>' +
    '<p><b>What is excluded.</b> Exchanges, bridges and wrapped or staked products are never ranked on their own — they are not protocols waiting on a launch. Every watchlist protocol is ranked regardless, and ' + D.early_size + ' pre-token protocols below the $50M floor are ranked too: the watchlist is a floor, never a ceiling.</p>' +
    '<p><b>What this is not.</b> An implied value is the radar\u2019s own claim about what a token would be worth if the protocol\u2019s record stayed as it is. It does not predict whether or when a token is issued.</p>';

  // ---- wiring ----
  $('q').addEventListener('input', function () { state.q = this.value; state.page = 0; render(); });
  $('cat').addEventListener('change', function () { state.cat = this.value; state.page = 0; render(); });
  $('chain').addEventListener('change', function () { state.chain = this.value; state.page = 0; render(); });
  $('wl').addEventListener('change', function () { state.wl = this.checked; state.page = 0; render(); });
  $('sort').addEventListener('change', function () { state.sort = this.value; state.page = 0; render(); });
  $('prev').addEventListener('click', function () { if (state.page > 0) { state.page--; render(); } });
  $('next').addEventListener('click', function () { state.page++; render(); });
  Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (b) {
    b.addEventListener('click', function () {
      Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (x) { x.classList.remove('on'); });
      b.classList.add('on');
      var v = b.getAttribute('data-view');
      $('view-board').hidden = v !== 'board';
      $('view-live').hidden = v !== 'live';
      $('view-method').hidden = v !== 'method';
    });
  });

  render();
})();
