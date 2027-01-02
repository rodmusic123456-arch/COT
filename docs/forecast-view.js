/*
 * Forecast page: the coming week's trades, in two labelled lists.
 *   List 1: command centre calls (pair score at or above the neutral line).
 *   List 2: momentum fade list (trades against momentum).
 * Reads P.forecast (built by src/forecast.js). Uses the page's helpers (esc) and state (P).
 * Everything is written in full words (Blaze's standing preference: no abbreviations; pair symbols excepted).
 */
(function () {
  'use strict';

  const F = () => (typeof P !== 'undefined' && P && P.forecast) || null;
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const BANDS = ['High', 'Medium', 'Low'];
  const BAND_COL = { High: '#58c26d', Medium: '#e8a33d', Low: 'var(--mut)' };

  const dn = k => { const p = String(k).slice(0, 10).split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); };
  const fd = k => {
    if (!k) return '–';
    const d = new Date(dn(k));
    return DAYS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  };
  const num = v => v === null || v === undefined || !isFinite(v) ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1);
  const sideWord = s => s === 'Buy' ? '<span class="pos">Buy</span>' : '<span class="neg">Sell</span>';
  const band = b => '<span class="scstrong" style="background:transparent;color:' + BAND_COL[b] + ';border:1px solid ' + BAND_COL[b] + '">' + b.toUpperCase() + '</span>';

  function status(f) {
    return '<div class="panel" style="border-color:#3a4a5f"><h2 style="margin-bottom:4px">Coming week’s forecast</h2>' +
      '<div class="mut">Possible trades for the coming week, from the latest Commitments of Traders report. Updates on every data run, including Saturday mornings.</div>' +
      '<div class="kpis" style="margin-top:10px">' +
      '<div class="kpi"><div class="v" style="font-size:18px">' + esc(fd(f.cotDate)) + '</div><div class="l">REPORT DATA DATE</div></div>' +
      '<div class="kpi"><div class="v" style="font-size:18px">' + esc(fd(f.priceDate)) + '</div><div class="l">LATEST PRICE DATE</div></div>' +
      '<div class="kpi"><div class="v" style="font-size:18px">' + esc(f.calls.length) + '</div><div class="l">COMMAND CENTRE CALLS</div></div>' +
      '<div class="kpi"><div class="v" style="font-size:18px">' + esc(f.fade.length) + '</div><div class="l">MOMENTUM FADE PICKS</div></div>' +
      '</div></div>';
  }

  function notice(f) {
    const awaiting = /AWAITING/i.test(f.dataStatus || '');
    const head = awaiting ? 'The next report is not out yet.' : 'Based on the latest report.';
    const run = f.tradesRun
      ? 'Its trades have already run, so until the next report is published, treat these as the current setups for reference rather than a fresh week’s plan.'
      : 'Its trades are still open.';
    return '<div class="warn"><b>' + head + '</b> These setups come from the report dated ' + esc(fd(f.cotDate)) + ', the latest one in the system. ' +
      run + ' The lists are replaced when the next report is added. These are research outputs, not trade instructions or financial advice.</div>';
  }

  function byBand(items, cols) {
    return BANDS.map(b => {
      const rows = items.filter(i => i.priority === b);
      const body = rows.length
        ? '<div class="sctw"><table><tr><th>PAIR</th><th>TRADE</th>' + cols.head + '</tr>' +
          rows.map(i => '<tr class="click" data-go="pair:' + esc(i.pair) + '"><td><b>' + esc(i.pair) + '</b></td><td>' + sideWord(i.side) + ' ' + esc(i.pair) + '</td>' + cols.cell(i) + '</tr>').join('') +
          '</table></div>'
        : '<div class="mut small">None in this band.</div>';
      return '<h3 style="margin:14px 0 6px">' + band(b) + ' <span class="small mut">' + esc(cols.bandText[b]) + '</span></h3>' + body;
    }).join('');
  }

  function callsPanel(f) {
    const cols = {
      head: '<th class="scn">PAIR SCORE</th><th>CURRENCY GROUP</th>',
      cell: i => '<td class="scn"><b>' + num(i.score) + '</b></td><td class="small">' + esc(i.group) + '</td>',
      bandText: f.priorities.calls
    };
    return '<div class="panel"><h2>List 1 · Command centre calls</h2>' +
      '<div class="small mut" style="margin-bottom:6px">Every pair whose pair score is at least ' + f.neutral + ' either way. A positive score means the base currency is stronger, so buy the pair; a negative score means sell it.</div>' +
      (f.calls.length ? byBand(f.calls, cols) : '<div class="mut">No command centre calls in this report.</div>') + '</div>';
  }

  function fadePanel(f) {
    const cols = {
      head: '<th class="scn">MOMENTUM DIVERGENCE</th><th>WHY</th>',
      cell: i => '<td class="scn"><b>' + num(i.momentum) + '</b></td><td class="small">Momentum has run hard ' + (i.momentum > 0 ? 'up' : 'down') + ', so the trade goes against it.</td>',
      bandText: f.priorities.fade
    };
    return '<div class="panel"><h2>List 2 · Momentum fade list</h2>' +
      '<div class="small mut" style="margin-bottom:6px">Pairs where momentum has moved beyond ' + f.fadeMomentum + ' either way. The trade runs against that momentum for about one week. Gold, silver and oil are left out.</div>' +
      (f.fade.length ? byBand(f.fade, cols) : '<div class="mut">No pairs on the momentum fade list in this report.</div>') + '</div>';
  }

  function page() {
    const f = F();
    if (!f) return '<div class="warn">The forecast file (forecast.json) has not been built yet.</div>';
    return status(f) + notice(f) + callsPanel(f) + fadePanel(f);
  }

  window.ForecastView = { page: page };
})();
