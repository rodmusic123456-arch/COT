'use strict';

/*
 * Mid-week check (2 Jan 2027).
 * The history keeps one report per week (the Wednesday report, released Friday; see src/cot.js). The Monday report,
 * released on Wednesday, is NOT stored in the history and never changes the model, the calls or the scorecard.
 * It is parked in data/cot_midweek.json, and this module compares it with the latest weekly report so a scheduled
 * check can tell Blaze when the early-week positioning is significant. Output: docs/midweek.json.
 *
 * Preview = the weekly history with the Monday report added as if it were a new week (change vs the last weekly
 * report). It answers "if the Friday report looked like Monday's, what would the calls be?".
 *
 * The engine's scores swing a lot from report to report (week to week, 91% of weeks have a pair moving 25+ points),
 * so the alert bar is set at what would change the week's plan. Significant when any of:
 *   - a current call would flip direction (BUY <-> SELL);
 *   - a pair with no call would become a strong call (|score| >= COT_DASH_STRONG, 50);
 *   - a market's net speculative position moved by NET_Z (3) or more times its typical weekly change (52-week
 *     standard deviation) in the few days since the last weekly report.
 * Measured on full weeks 2022-2026 this fires in about a third of weeks at most (a Monday report covers only ~5 days).
 * Other changes (calls appearing or dropping at normal strength, score jumps >= SCORE_JUMP, fade list changes) are
 * listed under `info` but do not trigger the alert.
 */

const path = require('path');
const cfg = require('./config');
const E = require('./engine');
const cot = require('./cot');
const { readJSON } = require('./util');

const SCORE_JUMP = 25;
const NET_Z = 3;
const FADE_MOMENTUM = 40;
const FADE_EXCLUDE = /^(XAU|XAG|WTI|Brent)\//;
const leg = c => (c === 'USD' ? 'Dollar Index' : c);

function pairScores(histories) {
  const m = {};
  Object.keys(histories).forEach(function (n) { const d = histories[n]; m[n] = E.computeCOTMetricsAt(d, d.length - 1); });
  const out = {};
  E.PAIR_LIST.forEach(function (p) {
    const a = m[leg(p[1])], b = m[leg(p[2])];
    if (!a || !b) return;
    const r = E.scoreCOTPair(E.backtestComponent(a), E.backtestComponent(b));
    out[p[0]] = { score: E.cotRound(r.relativeScore, 1), pos: E.cotRound(r.positioningDivergence, 1), mom: E.cotRound(r.momentumDivergence, 1) };
  });
  return out;
}

const callOf = s => (Math.abs(s) >= E.PAIR_BIAS_THRESHOLD ? (s > 0 ? 1 : -1) : 0);
const fadeOf = (p, m) => (!FADE_EXCLUDE.test(p) && Math.abs(m) > FADE_MOMENTUM ? (m > 0 ? -1 : 1) : 0);
const word = d => (d > 0 ? 'BUY' : d < 0 ? 'SELL' : 'no call');

function buildMidweek(now) {
  const store = readJSON(cot.FILE, {});
  const mid = readJSON(cot.MIDWEEK_FILE, { d: null, rows: {} });
  const names = Object.keys(E.HISTORICAL_INSTRUMENTS);
  const weeklyDate = (store[names[0]] || []).slice(-1)[0];
  const base = { asOf: (now || new Date()).toISOString(), weeklyReport: weeklyDate ? weeklyDate.d : null, mondayReport: mid.d || null };
  if (!mid.d || !weeklyDate || mid.d <= weeklyDate.d) return Object.assign(base, { active: false, significant: false, reasons: [] });

  const weekly = {}, preview = {};
  names.forEach(function (n) {
    const rows = cot.weeklyRows(store[n] || [], false).kept;
    const last = rows[rows.length - 1];
    const held = mid.rows[n] || Object.assign({}, last, { d: mid.d, cl: 0, cs: 0 }); // missing -> unchanged
    weekly[n] = cot.toEngineRows(rows);
    preview[n] = cot.toEngineRows(rows.concat([held]));
  });
  const A = pairScores(weekly), B = pairScores(preview);

  const reasons = [], info = [], pairs = [];
  Object.keys(A).forEach(function (p) {
    const a = A[p], b = B[p];
    const ca = callOf(a.score), cb = callOf(b.score), fa = fadeOf(p, a.mom), fb = fadeOf(p, b.mom);
    const jump = E.cotRound(b.score - a.score, 1);
    const row = { pair: p, score: a.score, mondayScore: b.score, change: jump, mom: a.mom, mondayMom: b.mom, call: ca, mondayCall: cb, fade: fa, mondayFade: fb };
    pairs.push(row);
    const txt = p + ': call ' + word(ca) + ' (' + a.score + ') -> ' + word(cb) + ' (' + b.score + ')';
    if (ca && cb && ca !== cb) reasons.push(txt + ' - the current call would flip');
    else if (!ca && Math.abs(b.score) >= E.COT_DASH_STRONG) reasons.push(txt + ' - a new strong call');
    else if (ca !== cb) info.push(txt);
    else if (Math.abs(jump) >= SCORE_JUMP) info.push(p + ': score ' + a.score + ' -> ' + b.score + ' (' + (jump > 0 ? '+' : '') + jump + ')');
    if (fa !== fb) info.push(p + ': fade ' + (fa ? word(fa) : 'none') + ' -> ' + (fb ? word(fb) : 'none') + ' (momentum ' + a.mom + ' -> ' + b.mom + ')');
  });

  const shifts = [];
  names.forEach(function (n) {
    const rows = cot.weeklyRows(store[n] || [], false).kept;
    const h = mid.rows[n];
    if (!h || rows.length < 53) return;
    const ch = rows.slice(-52).map(r => r.cl - r.cs);
    const mean = ch.reduce((x, y) => x + y, 0) / ch.length;
    const sd = Math.sqrt(ch.reduce((x, y) => x + (y - mean) * (y - mean), 0) / ch.length);
    const d = (h.long - h.short) - (rows[rows.length - 1].long - rows[rows.length - 1].short);
    const z = sd > 0 ? d / sd : 0;
    const label = n === 'Dollar Index' ? 'USD' : n;
    shifts.push({ market: label, netChange: d, z: E.cotRound(z, 2) });
    (Math.abs(z) >= NET_Z ? reasons : Math.abs(z) >= 2 ? info : []).push(label + ': net speculative position ' + (d > 0 ? '+' : '') + d + ' contracts since the last weekly report (' + E.cotRound(z, 1) + 'x a typical week)');
  });

  return Object.assign(base, { active: true, significant: reasons.length > 0, rules: { flip: true, newStrong: E.COT_DASH_STRONG, netZ: NET_Z, infoScoreJump: SCORE_JUMP, fadeMomentum: FADE_MOMENTUM, callLine: E.PAIR_BIAS_THRESHOLD },
    reasons: reasons, info: info, pairs: pairs, shifts: shifts });
}

module.exports = { buildMidweek, SCORE_JUMP, NET_Z };
