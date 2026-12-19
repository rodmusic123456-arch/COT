// HYBRID TRIAL (side-by-side, research only; started 2026-12-19 at Blaze's request). The live system is not touched.
// Since 16 Dec 2026 the CFTC publishes COT twice a week: Monday positions released Wednesday, Wednesday positions released Friday.
// Hybrid model, scored for EVERY report (Monday and Wednesday):
//   positioning  = from the newest report (all rows), so it updates twice a week;
//   momentum and acceleration = from a WEEKLY series only (Tuesday reports up to 2026-12-08, then the Wednesday report
//     released Friday), as of the latest weekly report on or before this report. So they change once a week, on Fridays.
//   Weekly changeNet is recomputed as net minus the previous weekly net from 2026-12-16 on (the CFTC "change" field is now 2-day).
// Up to 2026-12-08 the hybrid is identical to the live engine (checked below).
//
// Picks per report: hybrid calls (|score|>20) and hybrid fade (FX only, |weekly momentum|>40, against momentum).
// Live calls for the same report are taken from docs/scorecard.json so the two can be compared like for like.
// Entry = first daily close after the release day (report date + 2 days for the new schedule, + 3 for the old Tuesday ones);
// exit = last close on or before entry + 7 days. Wednesday-release and Friday-release picks are reported separately
// (they overlap in time, so adding them together would double count).
//   node research/hybrid.js          (run from the research worktree with main's docs/ data/ src/ checked out)
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const E = require(root + '/src/engine.js'), cot = require(root + '/src/cot.js');
const SWITCH = '2026-12-16'; // first Wednesday report
const H = cot.loadHistories();
const names = Object.keys(H);
const leg = c => (c === 'USD' ? 'Dollar Index' : c);
const dow = k => new Date(k + 'T12:00:00Z').getUTCDay(); // 1 Mon, 2 Tue, 3 Wed
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const isWeekly = k => (k < '2026-12-14' ? true : dow(k) === 3); // old Tuesday series, then Wednesdays only
function weeklySeries(rows) {
  const w = rows.filter(r => isWeekly(r.dateKey)).map(r => ({ ...r }));
  for (let i = 1; i < w.length; i++) if (w[i].dateKey >= SWITCH) w[i].changeNet = w[i].net - w[i - 1].net;
  return w;
}
const W = {}; for (const n of names) W[n] = weeklySeries(H[n]);
const allKeys = H[names[0]].map(r => r.dateKey).filter(k => names.every(n => H[n].some(r => r.dateKey === k)));

function hybridAt(k) {
  const comp = {};
  for (const n of names) {
    const full = H[n], i = full.findIndex(r => r.dateKey === k);
    const posM = E.computeCOTMetricsAt(full, i);
    const w = W[n]; let j = -1; for (let x = 0; x < w.length && w[x].dateKey <= k; x++) j = x;
    const momM = E.computeCOTMetricsAt(w, j);
    comp[n] = { netPercentile: posM.netPercentile * 100, momentumPercentile: momM.momentumPercentile,
      momentumPctChange: momM.momentumPctChange, normAcceleration: momM.normAcceleration, wk: w[j].dateKey };
  }
  const out = {};
  for (const p of E.PAIR_LIST) {
    const r = E.scoreCOTPair(comp[leg(p[1])], comp[leg(p[2])]);
    const f = x => E.cotRound(x, 1);
    out[p[0]] = { score: f(r.relativeScore), pos: f(r.positioningDivergence), mom: f(r.momentumDivergence), acc: f(r.accelerationDivergence), momFrom: comp[leg(p[1])].wk };
  }
  return out;
}
module.exports = { hybridAt, allKeys, SWITCH };
if (require.main !== module) return;

// sanity: identical to backtest.json before the switch
const B = require(root + '/docs/backtest.json').rows;
let mx = 0; for (const k of ['2026-11-24', '2026-12-01', '2026-12-08']) { const h = hybridAt(k); for (const r of B.filter(r => r.week === k)) mx = Math.max(mx, Math.abs(h[r.pair].score - r.score), Math.abs(h[r.pair].mom - r.mom)); }
console.log('Sanity (hybrid vs live before the switch), max diff:', mx.toFixed(2));

// track
const F = path.join(__dirname, 'hybrid_track.json');
const T = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : { started: '2026-12-14', reports: [] };
const S = require(root + '/docs/scorecard.json');
const P = JSON.parse(fs.readFileSync(path.join(root, 'data/prices.json'), 'utf8'));
const COMM = /XAU|XAG|WTI|Brent/;
const today = new Date().toISOString().slice(0, 10);
for (const k of allKeys.filter(k => k >= T.started)) {
  if (T.reports.find(r => r.cot === k)) continue;
  const h = hybridAt(k), release = addDays(k, k >= '2026-12-14' ? 2 : 3);
  const sw = S.weeks.find(w => w.week === k);
  T.reports.push({ cot: k, release, releaseDay: dow(release) === 3 ? 'Wed' : 'Fri', frozen: today,
    momFrom: h['EUR/USD'].momFrom,
    hybrid: Object.entries(h).filter(([, c]) => Math.abs(c.score) > 20).map(([p, c]) => ({ pair: p, dir: c.score > 0 ? 1 : -1, score: c.score, pos: c.pos, mom: c.mom })),
    fade: Object.entries(h).filter(([p, c]) => !COMM.test(p) && Math.abs(c.mom) > 40).map(([p, c]) => ({ pair: p, dir: c.mom > 0 ? -1 : 1, score: c.score, mom: c.mom })),
    live: sw ? sw.calls.map(c => ({ pair: c[0], dir: c[2], score: c[1] })) : [] });
}
function move(pair, release, days) {
  const s = P[pair]; if (!s || !s.d) return null;
  const ei = s.d.findIndex(d => d > release); if (ei < 0) return null;
  const end = addDays(s.d[ei], days); if (end >= today) return null;
  let xi = -1; for (let i = ei; i < s.d.length && s.d[i] <= end; i++) xi = i;
  return xi <= ei ? null : +((s.c[xi] / s.c[ei] - 1) * 100).toFixed(3);
}
for (const r of T.reports) for (const k of ['hybrid', 'fade', 'live']) for (const c of r[k]) if (c.r1 == null) { const m = move(c.pair, r.release, 7); if (m != null) c.r1 = m; }
fs.writeFileSync(F, JSON.stringify(T, null, 1));

const stat = l => { const v = l.filter(c => c.r1 != null).map(c => c.r1 * c.dir); return v.length ? `${(100 * v.filter(x => x > 0).length / v.length).toFixed(0)}% win, ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)}% avg (${v.length})` : 'not scored yet'; };
for (const day of ['Wed', 'Fri']) {
  const R = T.reports.filter(r => r.releaseDay === day);
  console.log(`\n${day}-release reports: ${R.length}`);
  for (const r of R) console.log(`  ${r.cot} (mom from ${r.momFrom}) live: ${stat(r.live)} | hybrid: ${stat(r.hybrid)} | fade: ${stat(r.fade)}`);
  for (const k of ['live', 'hybrid', 'fade']) console.log(`  total ${k.padEnd(6)}: ${stat(R.flatMap(r => r[k]))}`);
}
const last = T.reports[T.reports.length - 1];
const lab = c => `${c.pair} ${c.dir > 0 ? 'BUY' : 'SELL'} (${c.score})`;
console.log(`\nLatest report ${last.cot} (released ${last.releaseDay} ${last.release}, momentum from ${last.momFrom}):`);
console.log('Hybrid calls: ' + last.hybrid.map(lab).join(', '));
console.log('Live calls:   ' + last.live.map(lab).join(', '));
console.log('Hybrid fade:  ' + last.fade.map(c => `${c.pair} ${c.dir > 0 ? 'BUY' : 'SELL'} (mom ${c.mom})`).join(', '));
