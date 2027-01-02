'use strict';

const test = require('node:test');
const assert = require('node:assert');
const F = require('../src/forecast');

const row = (item, group, score, mom, tf) => ({ Kind: 'Pair', Item: item, Group: group, Timeframe: tf || 'DAILY', Score: score, 'Momentum Divergence': mom });

test('calls: only pairs at or above the neutral line, buy or sell by the sign', () => {
  const out = F.buildForecast([
    row('EUR/USD', 'FX USD pairs', -42.5, 10),
    row('GBP/USD', 'FX USD pairs', 25, 5),
    row('AUD/NZD', 'FX crosses', 12, 0),
    row('USD/JPY', 'FX USD pairs', 55, 0)
  ], { asOf: 'x', cotDate: '2026-12-21' });
  assert.deepStrictEqual(out.calls.map(c => c.pair), ['USD/JPY', 'EUR/USD', 'GBP/USD']);
  assert.strictEqual(out.calls[0].side, 'Buy');
  assert.strictEqual(out.calls[1].side, 'Sell');
  assert.strictEqual(out.calls[0].priority, 'High');
  assert.strictEqual(out.calls[1].priority, 'Medium');
  assert.strictEqual(out.calls[2].priority, 'Low');
});

test('fade: trades against momentum beyond the threshold, metals and oil excluded', () => {
  const out = F.buildForecast([
    row('USD/JPY', 'FX', 0, 91.2),
    row('EUR/CHF', 'FX', 0, -45),
    row('GBP/USD', 'FX', 0, 30),
    row('XAU/USD', 'Metals', 0, 90),
    row('WTI/USD', 'Oil', 0, -80)
  ], { asOf: 'x' });
  assert.deepStrictEqual(out.fade.map(f => f.pair), ['USD/JPY', 'EUR/CHF']);
  assert.strictEqual(out.fade[0].side, 'Sell');
  assert.strictEqual(out.fade[1].side, 'Buy');
  assert.strictEqual(out.fade[0].priority, 'High');
  assert.strictEqual(out.fade[1].priority, 'Low');
});

test('only daily rows count; other timeframes and non-pair rows are ignored', () => {
  const out = F.buildForecast([
    row('EUR/USD', 'FX', -42.5, 10, 'WEEKLY'),
    { Kind: 'Instrument', Item: 'EUR', Group: 'FX', Timeframe: 'DAILY', Score: 80, 'Momentum Divergence': 90 }
  ], { asOf: 'x' });
  assert.strictEqual(out.calls.length, 0);
  assert.strictEqual(out.fade.length, 0);
});

test('missing or bad numbers are skipped, not shown as zero', () => {
  const out = F.buildForecast([row('EUR/USD', 'FX', 'n/a', 'n/a')], { asOf: 'x' });
  assert.strictEqual(out.calls.length, 0);
  assert.strictEqual(out.fade.length, 0);
});

test('meta passes through, including whether the trades already ran', () => {
  const out = F.buildForecast([], { asOf: 'a', cotDate: '2026-12-21', priceDate: '2026-12-31', dataStatus: 'AWAITING NEW COT', tradesRun: true });
  assert.strictEqual(out.cotDate, '2026-12-21');
  assert.strictEqual(out.priceDate, '2026-12-31');
  assert.strictEqual(out.tradesRun, true);
  assert.ok(out.priorities.calls.High && out.priorities.fade.High);
});
