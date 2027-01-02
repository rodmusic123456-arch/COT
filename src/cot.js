'use strict';

/*
 * CFTC legacy futures-only report, non-commercial positions (Socrata dataset 6dca-aqww).
 * Stored as data/cot_history.json:
 *   { "EUR": [ { d: "2021-01-05", oi, long, short, cl, cs }, ... ] }   (oldest first)
 */

const path = require('path');
const cfg = require('./config');
const engine = require('./engine');
const { readJSON, writeJSON, fetchRetry } = require('./util');

const FILE = path.join(cfg.DATA_DIR, 'cot_history.json');

function dayKeyBack(key, days) {
  return engine.cotDayToKey(engine.cotDayNumber(key) - days);
}

async function fetchInstrument(name, code, sinceKey) {
  const params = new URLSearchParams({
    $select: 'report_date_as_yyyy_mm_dd,open_interest_all,noncomm_positions_long_all,' +
      'noncomm_positions_short_all,change_in_noncomm_long_all,change_in_noncomm_short_all',
    $where: "report_date_as_yyyy_mm_dd >= '" + sinceKey + "' AND cftc_contract_market_code = '" + code + "'",
    $order: 'report_date_as_yyyy_mm_dd ASC',
    $limit: '50000'
  });

  const res = await fetchRetry(cfg.CFTC_URL + '?' + params.toString(), { headers: { Accept: 'application/json' } });

  if (res.status !== 200) {
    throw new Error('CFTC API returned HTTP ' + res.status + ' for ' + name);
  }

  const rows = await res.json();

  if (!Array.isArray(rows)) {
    throw new Error('Unexpected CFTC response for ' + name);
  }

  return rows.map(function (r) {
    return {
      d: String(r.report_date_as_yyyy_mm_dd).substring(0, 10),
      oi: Number(r.open_interest_all || 0),
      long: Number(r.noncomm_positions_long_all || 0),
      short: Number(r.noncomm_positions_short_all || 0),
      cl: Number(r.change_in_noncomm_long_all || 0),
      cs: Number(r.change_in_noncomm_short_all || 0)
    };
  });
}

/*
 * One report per week (2 Jan 2027, Blaze's decision).
 * Since 16 Dec 2026 the CFTC publishes twice a week: Monday positions (released Wednesday) and Wednesday positions
 * (released Friday). The engine counts rows as weeks (momentum = net vs the last 4 rows, acceleration = change in the
 * weekly change, percentiles over the weekly history), so the history keeps ONE report per calendar week (Mon-Sun):
 *   - a week with a Wednesday report keeps it (the Friday release);
 *   - a week with no Wednesday report (the old Tuesday series, or a holiday week whose Wednesday report was never
 *     published, e.g. 23 Dec 2026) keeps its latest report;
 *   - the newest week, if it holds only a Monday report, is not stored in the history: its Wednesday report is
 *     still to come. That Monday report goes to data/cot_midweek.json for the mid-week check only (src/midweek.js).
 * From the twice-weekly start the change fields are recomputed against the previous kept report, so the stored
 * change is always a one-week change. Monday reports are never stored in cot_history.json.
 */
const MIDWEEK_FILE = path.join(cfg.DATA_DIR, 'cot_midweek.json');
const TWICE_WEEKLY_FROM = '2026-12-14';
const dow = k => new Date(k + 'T12:00:00Z').getUTCDay();
function weekOf(k) { const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - ((dow(k) + 6) % 7)); return d.toISOString().slice(0, 10); }

// rows: one instrument's reports, oldest first. Returns { kept: [...], held: row|null }.
function weeklyRows(rows, holdNewest) {
  const groups = [];
  rows.forEach(function (r) {
    const w = weekOf(r.d), g = groups[groups.length - 1];
    if (g && g.w === w) g.rows.push(r); else groups.push({ w: w, rows: [r] });
  });
  const kept = [];
  let held = null;
  groups.forEach(function (g, gi) {
    const wed = g.rows.filter(r => dow(r.d) === 3);
    if (wed.length) { kept.push(wed[wed.length - 1]); return; }
    const last = g.rows[g.rows.length - 1];
    if (holdNewest && gi === groups.length - 1 && g.rows.every(r => dow(r.d) === 1)) { held = last; return; }
    kept.push(last);
  });
  const out = kept.map(function (r, k) {
    if (k === 0 || r.d < TWICE_WEEKLY_FROM) return r;
    const p = kept[k - 1];
    return Object.assign({}, r, { cl: r.long - p.long, cs: r.short - p.short });
  });
  if (held && out.length) { const p = out[out.length - 1]; held = Object.assign({}, held, { cl: held.long - p.long, cs: held.short - p.short }); }
  return { kept: out, held: held };
}

// Download new reports for every instrument, keep one per week in the stored history, and park a newest-week
// Monday report in the mid-week file. Returns { added, errors }. A failing instrument keeps its stored history.
async function updateCOT(log) {
  const store = readJSON(FILE, {});
  const mid = { asOf: new Date().toISOString(), d: null, rows: {} };
  let added = 0;
  const errors = [];

  for (const name of Object.keys(engine.HISTORICAL_INSTRUMENTS)) {
    const code = engine.HISTORICAL_INSTRUMENTS[name].code;
    const have = store[name] || [];
    const last = have.length ? have[have.length - 1].d : null;
    const since = last ? dayKeyBack(last, cfg.COT_OVERLAP_DAYS) : cfg.COT_START_DATE;

    try {
      const fresh = await fetchInstrument(name, code, since);
      const byDate = {};
      have.forEach(function (r) { byDate[r.d] = r; });
      fresh.forEach(function (r) { byDate[r.d] = r; });
      const w = weeklyRows(Object.keys(byDate).sort().map(k => byDate[k]), true);
      const before = {}; have.forEach(function (r) { before[r.d] = true; });
      const n = w.kept.filter(r => !before[r.d]).length;
      store[name] = w.kept;
      if (w.held) { mid.rows[name] = w.held; mid.d = w.held.d; }
      added += n;
      log(name + ': ' + n + ' new week(s), latest ' + store[name][store[name].length - 1].d + (w.held ? ' (Monday report ' + w.held.d + ' held for the mid-week check)' : ''));
    } catch (e) {
      errors.push(name + ': ' + e.message);
      log(name + ': FAILED - ' + e.message);
    }
  }

  writeJSON(FILE, store);
  writeJSON(MIDWEEK_FILE, mid);
  return { added: added, errors: errors };
}

// Stored rows -> the shape the engine expects (what loadBacktestHistories produced in Sheets).
function toEngineRows(rows) {
  return rows.map(function (r) {
    return {
      date: new Date(r.d + 'T12:00:00Z'),
      dateKey: r.d,
      net: r.long - r.short,
      changeLong: r.cl,
      changeShort: r.cs,
      changeNet: r.cl - r.cs
    };
  });
}

function loadHistories() {
  const store = readJSON(FILE, null);

  if (!store) {
    throw new Error('data/cot_history.json is missing. Run `npm run update` with internet access first.');
  }

  const out = {};

  Object.keys(engine.HISTORICAL_INSTRUMENTS).forEach(function (name) {
    const rows = store[name] || [];

    if (rows.length <= engine.BACKTEST_WARMUP_WEEKS + 4) {
      throw new Error('Not enough COT history for ' + name + ' (' + rows.length + ' weeks).');
    }

    // The stored history already holds one report per week; this is a no-op safety net.
    out[name] = toEngineRows(weeklyRows(rows, false).kept);
  });

  return out;
}

// Raw report rows for the dashboard's "COT report history" view: the latest `days` days per instrument.
// Shape: { EUR: [[date, long, short, changeLong, changeShort, openInterest], ...] } oldest first.
// The Dollar Index is published under the dashboard's instrument name, USD.
function loadRecentReports(days) {
  const store = readJSON(FILE, {});
  const out = {};

  Object.keys(engine.HISTORICAL_INSTRUMENTS).forEach(function (name) {
    const rows = store[name] || [];
    if (!rows.length) return;
    const from = dayKeyBack(rows[rows.length - 1].d, days);
    out[name === 'Dollar Index' ? 'USD' : name] = rows
      .filter(function (r) { return r.d >= from; })
      .map(function (r) { return [r.d, r.long, r.short, r.cl, r.cs, r.oi]; });
  });

  return out;
}

module.exports = { updateCOT, loadHistories, loadRecentReports, weeklyRows, toEngineRows, FILE, MIDWEEK_FILE };
