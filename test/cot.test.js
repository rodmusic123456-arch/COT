'use strict';
// One report per week (2 Jan 2027): see src/cot.js weeklyRows.
const test = require('node:test');
const assert = require('node:assert');
const { weeklyRows } = require('../src/cot');

const r = (d, long, short) => ({ d, oi: 1, long, short, cl: 999, cs: 999 });

test('keeps the Wednesday report of a twice-weekly week and recomputes its change', () => {
  const w = weeklyRows([r('2026-12-08', 100, 50), r('2026-12-14', 110, 50), r('2026-12-16', 120, 40)], true);
  assert.deepStrictEqual(w.kept.map(x => x.d), ['2026-12-08', '2026-12-16']);
  assert.strictEqual(w.kept[1].cl, 20); assert.strictEqual(w.kept[1].cs, -10);
  assert.strictEqual(w.held, null);
});

test('a holiday week with only a Monday report keeps it once a later week exists', () => {
  const w = weeklyRows([r('2026-12-16', 100, 50), r('2026-12-21', 105, 50), r('2026-12-28', 110, 50)], true);
  assert.deepStrictEqual(w.kept.map(x => x.d), ['2026-12-16', '2026-12-21']);
  assert.strictEqual(w.held.d, '2026-12-28');
  assert.strictEqual(w.held.cl, 5);
});

test('the Monday report is replaced once the Wednesday report of the same week arrives', () => {
  const w = weeklyRows([r('2026-12-21', 105, 50), r('2026-12-28', 110, 50), r('2026-12-30', 112, 48)], true);
  assert.deepStrictEqual(w.kept.map(x => x.d), ['2026-12-21', '2026-12-30']);
  assert.strictEqual(w.held, null);
  assert.strictEqual(w.kept[1].cl, 7);
});

test('old weekly Tuesday history is untouched', () => {
  const rows = [r('2026-11-24', 1, 1), r('2026-12-01', 2, 1), r('2026-12-08', 3, 1)];
  assert.deepStrictEqual(weeklyRows(rows, true).kept, rows);
});
