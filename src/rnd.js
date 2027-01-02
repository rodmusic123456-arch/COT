'use strict';

/*
 * Research and Development (R&D): the "Stretch Fade" strategy (trial, added January 2027).
 *
 * Research (research branch, research/rnd/): every Commitments of Traders reading tested as a contrarian or
 * trend signal, alone and combined, rules chosen on 2022-2024 and checked on 2025-2026. The strongest result:
 * every week, trade AGAINST the single currency pair that is most stretched, where the speculators' positioning
 * (the command centre pair score) and the price (the 4-week move up to the release-day close) have both run hard
 * the same way.
 *
 *   stretch = score / SCORE_SD + 4-week price move % / MOVE_SD      (both scaled by their 2022-2024 spread)
 *   pick    = the foreign-exchange pair with the largest |stretch| whose score and price move point the same way
 *   trade   = against the stretch (stretch > 0: sell; stretch < 0: buy), one week, same entry and exit as the scorecard
 *
 * The scale constants were fixed on 2022-2024 data and are never re-fitted, so the 2025-2026 record stays a fair test.
 * Picks are recorded in data/rnd_picks.json the first time they are final (the release-day close is known) and never
 * change afterwards. Weeks from before recording started are rebuilt with the same rule from the data available then.
 * It does not change the command centre calls, the momentum fade list or the scorecard.
 */

const path = require('path');
const cfg = require('./config');
const E = require('./engine');
const scorecard = require('./scorecard');
const { readJSON, writeJSON } = require('./util');

const FILE = path.join(cfg.DATA_DIR, 'rnd_picks.json');
const SCORE_SD = 27.93;   // spread of the pair score, foreign-exchange pairs, 2022-2024
const MOVE_SD = 2.30;     // spread of the 4-week price move %, foreign-exchange pairs, 2022-2024
const EXCLUDE = /^(XAU|XAG|WTI|Brent)\//;
const SPLIT = '2025';     // rules chosen before this year; later weeks are out-of-sample
const leg = c => (c === 'USD' ? 'Dollar Index' : c);

// Every pair's score for every weekly report: { week: { pair: score } }.
function allScores(histories) {
  const names = Object.keys(histories);
  const keys = histories[names[0]].map(r => r.dateKey).filter(k => names.every(n => histories[n].some(r => r.dateKey === k)));
  const idx = {};
  names.forEach(n => { idx[n] = {}; histories[n].forEach((r, i) => { idx[n][r.dateKey] = i; }); });
  const out = {};
  keys.forEach(function (wk) {
    if (names.some(n => idx[n][wk] < E.BACKTEST_WARMUP_WEEKS)) return;
    const m = {};
    names.forEach(n => { m[n] = E.computeCOTMetricsAt(histories[n], idx[n][wk]); });
    const s = {};
    E.PAIR_LIST.forEach(function (p) {
      if (EXCLUDE.test(p[0])) return;
      const r = E.scoreCOTPair(E.backtestComponent(m[leg(p[1])]), E.backtestComponent(m[leg(p[2])]));
      if (isFinite(r.relativeScore)) s[p[0]] = r.relativeScore;
    });
    out[wk] = s;
  });
  return out;
}

// 4-week price move to the release-day close: last close on or before the release day, against 20 closes earlier.
function move4(series, wk) {
  if (!series || !series.d) return null;
  const rel = E.cotDayToKey(E.cotDayNumber(wk) + 3);
  let i = -1;
  for (let j = 0; j < series.d.length && series.d[j] <= rel; j++) i = j;
  if (i < 20) return null;
  return { move: (series.c[i] / series.c[i - 20] - 1) * 100, refDate: series.d[i] };
}

function pickFor(wk, scores, priceStore) {
  const cands = [];
  Object.keys(scores).forEach(function (pair) {
    const m = move4(priceStore[pair], wk);
    if (!m) return;
    const s = scores[pair];
    const st = s / SCORE_SD + m.move / MOVE_SD;
    cands.push({ pair: pair, score: E.cotRound(s, 1), move4: E.cotRound(m.move, 2), stretch: E.cotRound(st, 2), refDate: m.refDate, agree: Math.sign(s) === Math.sign(m.move) });
  });
  cands.sort((a, b) => Math.abs(b.stretch) - Math.abs(a.stretch));
  const p = cands.find(c => c.agree);
  return { pick: p ? Object.assign({ dir: p.stretch > 0 ? -1 : 1 }, p) : null, top: cands.slice(0, 6) };
}

// The pick is final once the release-day close is in (or two days after the release day, for a holiday).
function isFinal(wk, pick, now) {
  const rel = E.cotDayToKey(E.cotDayNumber(wk) + 3);
  const lastWeekday = E.cotDayToKey(E.cotDayNumber(rel) - ({ 0: 2, 6: 1 }[new Date(rel + 'T12:00:00Z').getUTCDay()] || 0));
  return pick.refDate >= lastWeekday || now.getTime() > Date.parse(rel + 'T00:00:00Z') + 2 * 86400000;
}

function stat(list) {
  const v = list.filter(x => x.move !== null && x.status === 'final').map(x => x.move * x.dir);
  if (!v.length) return { n: 0, won: 0, hit: null, avg: null };
  const won = v.filter(x => x > 0).length;
  return { n: v.length, won: won, hit: E.cotRound(won / v.length * 100, 1), avg: E.cotRound(v.reduce((a, b) => a + b, 0) / v.length, 3) };
}

// Same per-week measure for the command centre calls and the fade list, from the scorecard (average of the week's calls).
function listStat(weeks, key, filt) {
  const v = [];
  let wn = 0, wh = 0;
  weeks.filter(filt).forEach(function (w) {
    const c = (w[key] || []).filter(x => x[5] !== null && x[8] === 'final' && !EXCLUDE.test(x[0])).map(x => x[5] * x[2]);
    if (!c.length) return;
    v.push.apply(v, c);
    wn++; if (c.reduce((a, b) => a + b, 0) > 0) wh++;
  });
  if (!v.length) return { n: 0, hit: null, avg: null, weeks: 0, weekHit: null };
  return { n: v.length, hit: E.cotRound(v.filter(x => x > 0).length / v.length * 100, 1), avg: E.cotRound(v.reduce((a, b) => a + b, 0) / v.length, 3), weeks: wn, weekHit: E.cotRound(wh / wn * 100, 1) };
}

// What was tested (research branch, research/rnd/s1.js to s3.js, 2 January 2027). Foreign-exchange pairs, one-week hold.
// hit = share right, avg = average move per trade in %, before costs. In = 2022-2024, out = 2025-2026.
const TESTED = [
  ['Command centre calls (today\u2019s model, score beyond \u00b120)', 'reference', 46, -0.09, 47, -0.05, 'Right less than half the time in four of five years.'],
  ['Momentum fade list (trial since November 2026)', 'reference', 55, 0.11, 52, 0.05, 'Better than the calls in most years, but only a small edge and weak in 2025.'],
  ['Command centre calls turned the other way round', 'promising', 54, 0.09, 53, 0.05, 'The model\u2019s score works better as a contrarian signal than as a forecast.'],
  ['Fade extreme positioning alone', 'no', 55, 0.12, 51, 0.03, 'Worked in 2023 and 2024 only.'],
  ['Follow acceleration', 'no', 53, 0.07, 55, 0.05, 'Inconsistent by year.'],
  ['Fade the last week\u2019s price move', 'no', 52, 0.06, 58, 0.20, 'Lost money in 2024; the good result is mostly 2025 and 2026.'],
  ['Fade the 4-week price move', 'no', 53, 0.05, 55, 0.10, 'Small and inconsistent on its own.'],
  ['All contrarian signals combined, every stretched pair traded', 'no', 57, 0.19, 56, 0.10, 'Better, but many overlapping trades on the same currencies.'],
  ['Most stretched pair by positioning score alone, one a week', 'no', 57, 0.16, 52, 0.15, 'Weaker out-of-sample.'],
  ['Most stretched pair by price alone, one a week', 'no', 56, 0.07, 61, 0.20, 'Weak in 2023 and 2024.'],
  ['Second most stretched pair (runner-up)', 'no', 50, -0.01, 58, 0.07, 'No edge in 2022 to 2024: only the top pick carries the effect.'],
  ['Only trade when the stretch is extra large', 'no', 58, 0.18, 55, 0.02, 'Fewer trades and no better.'],
  ['Stretch Fade, only when the stretch runs against the 13-week trend', 'promising', 60, 0.17, 77, 0.46, 'Idea from the trend research below. No better in 2022 to 2024, so not adopted; very strong since (35 weeks). Watching.'],
  ['Stretch Fade, only when the 14-day relative strength index confirms overbought or oversold', 'no', 57, 0.15, 61, 0.26, 'Mean-reversion confirmation in the style of Karen Foo. Picks without the confirmation did as well or better, so it filters out good trades.'],
  ['Fade daily relative strength index extremes on their own (below 30 buy, above 70 sell)', 'no', 53, 0.06, 57, 0.12, 'Lost money in 2022 and 2024.'],
  ['Stretch Fade, only in calmer (low-volatility) pairs', 'no', 64, 0.23, 66, 0.24, 'Better in only two of five years.'],
  ['STRETCH FADE: most stretched pair by positioning and price together, one a week', 'chosen', 60, 0.25, 63, 0.21, 'Won more than it lost in all five years; above the best of 200 random-pick runs (57.9%).']
];

// Ideas from outside research (January 2027): [idea, source, what it found, verdict for us].
const OUTSIDE = [
  ['The US dollar in the two days before Federal Reserve decisions', 'Karnaukh, Norwegian School of Economics working paper (1994 to 2015)', 'The dollar rose about 0.20% in the two days before rate rises that markets expected, and fell about 0.32% before expected cuts; a simple strategy earned a Sharpe ratio of about 0.9 before costs.', 'Diamond, but needs market-implied rate expectations we do not yet collect. Worth adding to the data feed and testing.'],
  ['Hedge funds unwinding currency positions after stock-market falls', 'Kremens, University of Washington working paper (2010 to 2017)', 'Trading against hedge funds\u2019 position changes paid only after weeks when the S&P 500 fell; after falls of more than 3% it earned about 0.3% to 0.4% a week, but on just 18 weeks.', 'Interesting but rare. Needs stock index prices in the data feed. Watch.'],
  ['Short-term currency momentum (1 to 4 weeks)', 'Raza and others, Journal of International Money and Finance (63 currencies)', 'Found short-term momentum rather than reversal across a wide set of currencies, up to 9% a year.', 'Our own test on these 28 pairs since 2022 found the opposite (stretches snap back). Ours fits the Stretch Fade; keep testing.'],
  ['Crowded positioning as a turning point', 'FXStreet practitioner article (2014 to 2026, four currencies)', 'Crowded positions more often carried on for another three months than reversed.', 'Matches our finding that positioning alone is weak; the edge only appears combined with a stretched price over one week.'],
  ['Economic surprise indices', 'Macrosynergy research note (2000 to 2026)', 'Growth surprises predicted next-day currency moves; the effect fades within about a week.', 'Too fast for a weekly plan, and we hold release results only since March 2026. Not now.'],
  ['Karen Foo: sentiment plus mean reversion, London-session entries, fixed small risk', 'Third-party summaries and her public talk topics; no first-hand rulebook or audited record found', 'Her themes are reading crowd sentiment and fading stretched moves; the published rule sets (4-hour bias, 1-hour set-up, 15-minute entry, 0.5% risk, first target at 1.5 times the risk) come from second-hand articles that contradict each other.', 'Her core idea matches the Stretch Fade. Her overbought-or-oversold confirmation did not improve it on our data. Her intraday entries and partial exits need intraday prices to test; her risk rules are sound practice for trading the pick.'],
  ['Month-end rebalancing flows', 'Practitioner notes and a 2025 paper on stock and bond rebalancing', 'Pension and fund rebalancing moves prices in the last four days of the month.', 'No tested evidence for currencies found; mostly vendor claims. Rejected for now.']
];

function buildRnd(histories, priceStore, scoreOut, now) {
  const store = readJSON(FILE, { weeks: {} });
  store.weeks = store.weeks || {};
  const nowIso = now.toISOString();
  const nowS = Math.floor(now.getTime() / 1000);
  const scores = allScores(histories);
  const weeks = Object.keys(scores).sort();
  const latest = weeks[weeks.length - 1];
  let current = null;

  weeks.forEach(function (wk) {
    const p = pickFor(wk, scores[wk], priceStore);
    if (!p.pick) return;
    if (wk === latest) current = Object.assign({ week: wk, release: E.cotDayToKey(E.cotDayNumber(wk) + 3), top: p.top }, p.pick);
    if (!store.weeks[wk] && isFinal(wk, p.pick, now)) {
      store.weeks[wk] = { pair: p.pick.pair, dir: p.pick.dir, score: p.pick.score, move4: p.pick.move4, stretch: p.pick.stretch, refDate: p.pick.refDate, recorded: nowIso };
    }
  });
  if (!store.started) store.started = nowIso;

  const hist = Object.keys(store.weeks).sort().map(function (wk) {
    const r = store.weeks[wk];
    const o = scorecard.outcome(priceStore[r.pair] || { d: [], c: [] }, wk, nowS);
    const move = o.entry ? E.cotRound((o.exit / o.entry - 1) * 100, 3) : null;
    return { week: wk, release: E.cotDayToKey(E.cotDayNumber(wk) + 3), pair: r.pair, dir: r.dir, score: r.score, move4: r.move4, stretch: r.stretch,
      entry: o.entry || null, exit: o.exit || null, entryD: o.entryD || '', exitD: o.exitD || '', move: move, status: o.status, rebuilt: scorecard.isRebuilt(wk, r.recorded) };
  });
  if (current) { const h = hist.find(x => x.week === current.week); current.recorded = !!h; if (h) Object.assign(current, { status: h.status, move: h.move, entryD: h.entryD, exitD: h.exitD }); }

  const years = {};
  hist.forEach(h => { (years[h.week.slice(0, 4)] = years[h.week.slice(0, 4)] || []).push(h); });
  const scw = (scoreOut && scoreOut.weeks) || [];
  const compare = Object.keys(years).sort().map(function (y) {
    const inY = w => w.week.slice(0, 4) === y;
    return { year: y, rnd: stat(years[y]), calls: listStat(scw, 'calls', inY), fade: listStat(scw, 'fade', inY) };
  });
  const part = f => ({ rnd: stat(hist.filter(f)), calls: listStat(scw, 'calls', f), fade: listStat(scw, 'fade', f) });
  const fin = hist.filter(h => h.status === 'final' && h.move !== null);
  let cum = 0, peak = 0, dd = 0, streak = 0, maxStreak = 0;
  const curve = fin.map(function (h) { const v = h.move * h.dir; cum += v; peak = Math.max(peak, cum); dd = Math.min(dd, cum - peak); streak = v > 0 ? 0 : streak + 1; maxStreak = Math.max(maxStreak, streak); return [h.week, E.cotRound(cum, 2)]; });
  const last = n => stat(fin.slice(-n));

  return {
    out: {
      asOf: nowIso, name: 'Stretch Fade', status: 'trial', split: SPLIT, scoreSd: SCORE_SD, moveSd: MOVE_SD, started: store.started,
      current: current, history: hist, compare: compare,
      inSample: part(w => w.week < SPLIT), outSample: part(w => w.week >= SPLIT), all: part(() => true),
      recent: { w13: last(13), w26: last(26), w52: last(52) },
      curve: curve, maxDrawdown: E.cotRound(dd, 2), longestLosingRun: maxStreak, tested: TESTED, outside: OUTSIDE
    },
    store: store
  };
}

module.exports = { buildRnd, pickFor, allScores, move4, SCORE_SD, MOVE_SD, FILE, load: () => readJSON(FILE, { weeks: {} }), save: s => writeJSON(FILE, s) };
