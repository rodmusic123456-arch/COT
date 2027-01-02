'use strict';

/*
 * Forecast: the trades the command centre suggests for the coming week, in two labelled lists.
 *
 *   1. Command centre calls: every foreign-exchange pair, gold, silver and oil whose pair score is at least the
 *      neutral line (E.PAIR_BIAS_THRESHOLD). Buy or sell follows the sign of the score.
 *   2. Momentum fade list: pairs whose momentum divergence is beyond FADE_MOMENTUM (gold, silver and oil excluded).
 *      The trade runs AGAINST the momentum, the same rule the scorecard tracks.
 *
 * Both lists come from the same daily pair rows as the rest of the command centre, so they match the scorecard's
 * own calls for the same report. Priority bands (high, medium, low) are set here and are written in full on the page.
 * Built on every update run. Pure: no files read, no network.
 */

const E = require('./engine');
const scorecard = require('./scorecard');

const { FADE_MOMENTUM, FADE_EXCLUDE } = scorecard;

// Call priority by the size of the pair score (in score points, 0 to 100).
const CALL_HIGH = E.COT_DASH_STRONG;          // 50 and over
const CALL_MEDIUM = 35;                       // 35 to 49.9
// Fade priority by the size of the momentum divergence.
const FADE_HIGH = 70;                         // 70 and over
const FADE_MEDIUM = 55;                       // 55 to 69.9

const priority = (size, high, medium) => (size >= high ? 'High' : size >= medium ? 'Medium' : 'Low');

// Buy or sell the pair itself. A positive score means the base currency is stronger: buy the pair.
const callSide = score => (score > 0 ? 'Buy' : 'Sell');
// A fade runs against the momentum: positive momentum means sell the pair.
const fadeSide = momentum => (momentum > 0 ? 'Sell' : 'Buy');

function buildForecast(rows, meta) {
  const pairs = (rows || []).filter(r => r.Kind === 'Pair' && r.Timeframe === 'DAILY' && r.Item);
  const calls = [], fade = [];

  pairs.forEach(r => {
    const score = Number(r.Score), mom = Number(r['Momentum Divergence']);
    if (isFinite(score) && Math.abs(score) >= E.PAIR_BIAS_THRESHOLD) {
      calls.push({
        pair: r.Item, group: r.Group || '', side: callSide(score), score: E.cotRound(score, 1),
        priority: priority(Math.abs(score), CALL_HIGH, CALL_MEDIUM), strong: Math.abs(score) >= E.COT_DASH_STRONG
      });
    }
    if (isFinite(mom) && Math.abs(mom) > FADE_MOMENTUM && !FADE_EXCLUDE.test(r.Item)) {
      fade.push({
        pair: r.Item, group: r.Group || '', side: fadeSide(mom), momentum: E.cotRound(mom, 1),
        priority: priority(Math.abs(mom), FADE_HIGH, FADE_MEDIUM)
      });
    }
  });

  const order = { High: 0, Medium: 1, Low: 2 };
  const byPriority = (a, b) => order[a.priority] - order[b.priority] || Math.abs(b.score || b.momentum) - Math.abs(a.score || a.momentum);
  calls.sort(byPriority);
  fade.sort(byPriority);

  return {
    asOf: meta.asOf,
    cotDate: meta.cotDate || '',
    priceDate: meta.priceDate || '',
    dataStatus: meta.dataStatus || '',
    tradesRun: !!meta.tradesRun,
    neutral: E.PAIR_BIAS_THRESHOLD,
    strong: E.COT_DASH_STRONG,
    fadeMomentum: FADE_MOMENTUM,
    priorities: {
      calls: { High: 'Pair score of ' + E.COT_DASH_STRONG + ' or more', Medium: 'Pair score from ' + CALL_MEDIUM + ' to just under ' + E.COT_DASH_STRONG, Low: 'Pair score from ' + E.PAIR_BIAS_THRESHOLD + ' to just under ' + CALL_MEDIUM },
      fade: { High: 'Momentum divergence of ' + FADE_HIGH + ' or more', Medium: 'Momentum divergence from ' + FADE_MEDIUM + ' to just under ' + FADE_HIGH, Low: 'Momentum divergence from ' + FADE_MOMENTUM + ' to just under ' + FADE_MEDIUM }
    },
    calls: calls,
    fade: fade
  };
}

module.exports = { buildForecast, priority, callSide, fadeSide, CALL_HIGH, CALL_MEDIUM, FADE_HIGH, FADE_MEDIUM };
