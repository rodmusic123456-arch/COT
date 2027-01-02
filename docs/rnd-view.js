/*
 * Research and Development (R&D) page: the Stretch Fade trial.
 * Reads P.rnd (built by src/rnd.js). Uses the page's helpers (esc) and state (P, S).
 * Everything is written in full words (Blaze's standing preference: no abbreviations; pair symbols excepted).
 */
(function () {
  'use strict';

  const R = () => (typeof P !== 'undefined' && P && P.rnd) || null;
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dn = k => { const p = String(k).slice(0, 10).split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); };
  const fd = (k, wd, yr) => { if (!k) return '–'; const d = new Date(dn(k)); return (wd ? DAYS[d.getUTCDay()] + ' ' : '') + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + (yr ? ' ' + d.getUTCFullYear() : ''); };
  const pct = (v, dp) => v === null || v === undefined || !isFinite(v) ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(dp === undefined ? 2 : dp) + '%';
  const num = (v, dp) => v === null || v === undefined || !isFinite(v) ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(dp === undefined ? 1 : dp);
  const hitCol = h => h === null || h === undefined ? 'var(--mut)' : h >= 55 ? '#58c26d' : h <= 45 ? '#f0624d' : '#e8a33d';
  const avgCol = v => v > 0 ? '#58c26d' : v < 0 ? '#f0624d' : 'var(--mut)';
  const dirWord = d => d > 0 ? '<span class="pos">▲ Buy (expecting up)</span>' : '<span class="neg">▼ Sell (expecting down)</span>';
  const CCY = { USD: 'the US dollar', EUR: 'the euro', GBP: 'the British pound', JPY: 'the Japanese yen', CHF: 'the Swiss franc', CAD: 'the Canadian dollar', AUD: 'the Australian dollar', NZD: 'the New Zealand dollar' };
  const cname = c => CCY[c] || c;
  const kpi = (v, l, c, sub) => '<div class="kpi"><div class="v"' + (c ? ' style="color:' + c + '"' : '') + '>' + v + '</div><div class="l">' + l + '</div>' + (sub ? '<div class="small mut">' + sub + '</div>' : '') + '</div>';
  const hitTxt = s => s && s.n ? Math.round(s.hit) + '%' : '–';
  const statusWord = s => ({ final: 'Finished', running: 'Running', pending: 'Starts at the next close', nodata: 'No price data' })[s] || s;

  function pickPanel(r) {
    const c = r.current;
    if (!c) return '<div class="panel"><h2>This week’s pick</h2><div class="mut">No pick: no currency pair has positioning and price stretched the same way.</div></div>';
    const legs = c.pair.split('/');
    const why = 'Speculators are positioned ' + (c.score > 0 ? 'for ' + cname(legs[0]) + ' against ' + cname(legs[1]) : 'for ' + cname(legs[1]) + ' against ' + cname(legs[0])) +
      ' (pair score ' + num(c.score) + '), and the price has already moved ' + (c.move4 > 0 ? 'up' : 'down') + ' ' + pct(Math.abs(c.move4)).replace('+', '') +
      ' over the 4 weeks to ' + fd(c.refDate, true) + '. Both are stretched the same way, more than any other pair, so the strategy trades against them.';
    const top = '<div class="sctw"><table><tr><th>PAIR</th><th class="scn">PAIR SCORE</th><th class="scn">4-WEEK PRICE MOVE</th><th class="scn">STRETCH</th><th>SAME WAY?</th></tr>' +
      c.top.map(t => '<tr class="click" data-go="pair:' + esc(t.pair) + '"><td><b>' + esc(t.pair) + '</b>' + (t.pair === c.pair ? ' <span class="scstrong">THE PICK</span>' : '') + '</td><td class="scn">' + num(t.score) + '</td><td class="scn">' + pct(t.move4) + '</td><td class="scn"><b>' + num(t.stretch, 2) + '</b></td><td>' + (t.agree ? 'Yes' : '<span class="mut">No, skipped</span>') + '</td></tr>').join('') + '</table></div>';
    return '<div class="panel"><h2>' + (c.status === 'final' ? 'Latest pick (finished; the next one comes with the next report)' : 'This week’s pick') + ' · from the report of ' + esc(fd(c.week, true, true)) + ' (released ' + esc(fd(c.release, true)) + ')</h2>' +
      '<div class="rdpick"><div class="rdpair">' + esc(c.pair) + '</div><div class="rddir">' + dirWord(c.dir) + '</div>' +
      '<div class="small mut">One trade, held for one week from the first close after the release, the same timing as the scorecard.' + (c.status ? ' Status: <b>' + esc(statusWord(c.status)) + '</b>' + (c.move !== null && c.move !== undefined ? ', ' + pct(c.move * c.dir) + ' for the trade so far' : '') + '.' : '') + (c.recorded ? '' : ' <b>Provisional</b> until the release-day close is in.') + '</div></div>' +
      '<p style="margin:10px 0 6px">' + esc(why) + '</p>' +
      '<h3>The most stretched pairs this week</h3>' + top +
      '<div class="small mut" style="margin-top:6px">Stretch = pair score ÷ ' + r.scoreSd + ' + 4-week price move ÷ ' + r.moveSd + '% (each divided by its usual size in 2022 to 2024, so they count equally). Gold, silver and oil are left out.</div></div>';
  }

  function summary(r) {
    const a = r.inSample.rnd, b = r.outSample.rnd, all = r.all.rnd;
    return '<div class="panel"><h2>Track record · one trade a week since January 2022</h2><div class="kpis">' +
      kpi(hitTxt(a), 'RIGHT, 2022 TO 2024', hitCol(a.hit), a.won + ' of ' + a.n + ' weeks · the rule was chosen on these years') +
      kpi(hitTxt(b), 'RIGHT, 2025 TO 2026', hitCol(b.hit), b.won + ' of ' + b.n + ' weeks · a fair test: the rule never saw these') +
      kpi(pct(all.avg), 'AVERAGE MOVE PER TRADE', avgCol(all.avg), 'gains minus losses, before trading costs') +
      kpi(Math.round(r.all.calls.hit) + '%', 'COMMAND CENTRE CALLS, SAME PERIOD', hitCol(r.all.calls.hit), 'average ' + pct(r.all.calls.avg) + ' per call') +
      kpi(pct(r.maxDrawdown), 'WORST DROP FROM A PEAK', '#e8a33d', 'adding up the weekly moves') +
      kpi(r.longestLosingRun + ' weeks', 'LONGEST LOSING RUN', null, '') +
      kpi(hitTxt(r.recent.w13), 'LAST 13 WEEKS', hitCol(r.recent.w13.hit), r.recent.w13.won + ' of ' + r.recent.w13.n + ' · average ' + pct(r.recent.w13.avg)) +
      kpi(hitTxt(r.recent.w52), 'LAST 52 WEEKS', hitCol(r.recent.w52.hit), r.recent.w52.won + ' of ' + r.recent.w52.n + ' · average ' + pct(r.recent.w52.avg)) +
      '</div>' + curve(r) + '</div>';
  }

  function curve(r) {
    const pts = r.curve;
    if (pts.length < 2) return '';
    const W = 900, H = 170, pad = 28;
    const ys = pts.map(p => p[1]), lo = Math.min(0, ...ys), hi = Math.max(...ys);
    const x = i => pad + i / (pts.length - 1) * (W - pad * 2), y = v => H - pad - (v - lo) / (hi - lo || 1) * (H - pad * 2);
    const path = pts.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join(' ');
    const split = pts.findIndex(p => p[0] >= r.split);
    const yrs = pts.map((p, i) => [p[0].slice(0, 4), i]).filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0]);
    return '<h3 style="margin-top:14px">Adding up every weekly result (percent, before costs)</h3><svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block">' +
      (split > 0 ? '<rect x="' + x(split) + '" y="' + (pad - 10) + '" width="' + (W - pad - x(split)) + '" height="' + (H - pad * 2 + 10) + '" fill="#1a2230"/><text x="' + (x(split) + 6) + '" y="' + (pad - 0) + '" fill="#8b98a8" font-size="11">2025 to 2026: the fair test</text>' : '') +
      '<line x1="' + pad + '" x2="' + (W - pad) + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="#263140"/>' +
      yrs.map(p => '<text x="' + x(p[1]) + '" y="' + (H - 8) + '" fill="#8b98a8" font-size="11">' + p[0] + '</text>').join('') +
      '<path d="' + path + '" fill="none" stroke="#6ea8fe" stroke-width="2"/>' +
      '<text x="' + (W - pad) + '" y="' + (y(ys[ys.length - 1]) - 6) + '" fill="#e6edf3" font-size="12" text-anchor="end">' + pct(ys[ys.length - 1], 1) + '</text></svg>';
  }

  function years(r) {
    const cell = s => s && s.n ? '<b style="color:' + hitCol(s.hit) + '">' + Math.round(s.hit) + '%</b> <span class="small" style="color:' + avgCol(s.avg) + '">' + pct(s.avg) + '</span>' : '–';
    const rows = r.compare.map(c => '<tr><td><b>' + c.year + '</b>' + (c.year >= r.split ? ' <span class="small mut">fair test</span>' : '') + '</td><td>' + cell(c.rnd) + ' <span class="small mut">' + c.rnd.n + ' weeks</span></td><td>' + cell(c.calls) + '</td><td>' + cell(c.fade) + '</td></tr>').join('');
    return '<div class="panel"><h2>Year by year · share right and average move per trade</h2><div class="sctw"><table><tr><th>YEAR</th><th>STRETCH FADE (ONE A WEEK)</th><th>COMMAND CENTRE CALLS</th><th>MOMENTUM FADE LIST</th></tr>' + rows + '</table></div>' +
      '<div class="small mut" style="margin-top:6px">Foreign-exchange pairs only for all three, so they are compared like for like. The command centre calls and the fade list make many trades a week on overlapping currencies; the Stretch Fade makes one.</div></div>';
  }

  function rule() {
    return '<div class="panel"><h2>How the Stretch Fade works</h2><ol style="margin:4px 0 0 18px;line-height:1.6">' +
      '<li>After each weekly Commitments of Traders report, take every foreign-exchange pair’s command centre pair score and its price move over the last 4 weeks, up to the close on the release day.</li>' +
      '<li>Scale each by its usual size, add them, and find the pair where both have run hardest in the same direction: speculators crowded on one side and price already stretched that way.</li>' +
      '<li>Trade <b>against</b> that one pair for one week. Crowded positioning plus a stretched price has tended to snap back.</li></ol>' +
      '<div class="note" style="margin-top:10px">Why it is different from the current calls: the command centre follows the positioning, and that has been right less than half the time. The research found the positioning works better read the other way round, and works best when the price has already moved with it.</div></div>';
  }

  function tested(r) {
    const tag = t => t === 'chosen' ? '<span class="scstrong" style="background:#1f3a27;color:#58c26d">CHOSEN</span>' : t === 'promising' ? '<span class="scstrong" style="background:#3a2f1a;color:#e8a33d">PROMISING</span>' : t === 'reference' ? '<span class="scstrong">TODAY</span>' : '<span class="scstrong" style="background:#2a1d1d;color:#f0624d">REJECTED</span>';
    const c = (h, a) => '<b style="color:' + hitCol(h) + '">' + h + '%</b> <span class="small" style="color:' + avgCol(a) + '">' + pct(a) + '</span>';
    return '<div class="panel"><h2>What was tested · foreign-exchange pairs, one-week hold</h2><div class="sctw"><table><tr><th>IDEA</th><th></th><th>2022 TO 2024</th><th>2025 TO 2026</th><th>VERDICT</th></tr>' +
      r.tested.map(t => '<tr><td>' + esc(t[0]) + '</td><td>' + tag(t[1]) + '</td><td>' + c(t[2], t[3]) + '</td><td>' + c(t[4], t[5]) + '</td><td class="small">' + esc(t[6]) + '</td></tr>').join('') + '</table></div>' +
      '<div class="small mut" style="margin-top:6px">Each idea was tuned on 2022 to 2024 only and then checked on 2025 to 2026. About forty variations were tried in all; the chosen rule was the best on 2022 to 2024, and the whole family of “fade the most stretched pair” rules was right 53% to 61% of the time, so the result does not hang on one lucky setting.</div></div>';
  }

  function outside(r) {
    if (!r.outside) return '';
    return '<div class="panel"><h2>Ideas from outside research · sifted</h2><div class="sctw"><table><tr><th>IDEA</th><th>SOURCE</th><th>WHAT IT FOUND</th><th>WHAT IT MEANS FOR US</th></tr>' +
      r.outside.map(o => '<tr><td><b>' + esc(o[0]) + '</b></td><td class="small">' + esc(o[1]) + '</td><td class="small">' + esc(o[2]) + '</td><td class="small">' + esc(o[3]) + '</td></tr>').join('') + '</table></div></div>';
  }

  function history(r) {
    const all = S.rdAll;
    const list = r.history.slice().reverse();
    const shown = all ? list : list.slice(0, 26);
    const rows = shown.map(h => { const v = h.move === null ? null : h.move * h.dir;
      return '<tr class="click" data-go="pair:' + esc(h.pair) + '"><td>' + esc(fd(h.week, false, true)) + '</td><td><b>' + esc(h.pair) + '</b></td><td>' + dirWord(h.dir) + '</td><td class="scn">' + num(h.score) + '</td><td class="scn">' + pct(h.move4) + '</td><td class="scn"><b style="color:' + avgCol(v) + '">' + pct(v) + '</b></td><td class="small">' + esc(statusWord(h.status)) + (h.rebuilt ? ' <span class="mut">· rebuilt from history</span>' : '') + '</td></tr>'; }).join('');
    return '<div class="panel"><h2>Every pick · newest first</h2><div class="sctw"><table><tr><th>REPORT</th><th>PAIR</th><th>TRADE</th><th class="scn">PAIR SCORE</th><th class="scn">4-WEEK PRICE MOVE</th><th class="scn">RESULT</th><th>STATUS</th></tr>' + rows + '</table></div>' +
      '<div style="margin-top:8px"><button class="btn" data-rd="all">' + (all ? 'SHOW THE LAST 26 WEEKS' : 'SHOW ALL ' + list.length + ' WEEKS') + '</button></div></div>';
  }

  function caveats(r) {
    return '<div class="warn"><b>Trial only: nothing here changes the command centre calls, the momentum fade list or the scorecard.</b> ' +
      'These are research results, not trade signals and not financial advice. Check every pick with your own chart analysis. ' +
      'Results are before spreads and costs. Every pick so far is rebuilt from history with the same rule; live recording starts with the next report, and at one trade a week it takes months to confirm. ' +
      'It can lose for several weeks in a row (longest run so far: ' + r.longestLosingRun + ' weeks), and a long one-way trend, like the dollar rally of late 2026, works against it.</div>';
  }

  function page() {
    const r = R();
    if (!r) return '<div class="warn">The research file (rnd.json) has not been built yet.</div>';
    return '<div class="panel" style="border-color:#3a4a5f"><h2 style="margin-bottom:4px">Research and Development (R&amp;D) · Stretch Fade trial</h2>' +
      '<div class="mut">A new strategy tested on five years of data: one higher-quality trade a week, chosen by a fixed rule.</div></div>' +
      caveats(r) + pickPanel(r) + summary(r) + '<div class="row r2">' + years(r) + rule() + '</div>' + tested(r) + outside(r) + history(r);
  }

  function click(t) {
    const b = t.closest('[data-rd]');
    if (b) { S.rdAll = !S.rdAll; render(); return true; }
    return false;
  }

  window.RndView = { page: page, click: click };
})();
