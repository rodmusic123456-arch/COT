# COT Command Centre – research log

Weekly background research. Nothing here changes the live system; Blaze approves every change.
Scripts used are in this folder (`lib.js`, `t1.js`–`t3.js`, run with `node research/t1.js` from repo root after fixing the paths at the top of lib.js).

Conventions: "hit" = share of calls whose move had the right sign. "avg" = average directional move per call in %, after flipping bearish calls.
IS = 2022–2024 (in-sample, where rules are chosen). OOS = 2025–2026 (out-of-sample). "wk" = one vote per week (week counts as a win if the average move of its calls was positive). 1-week horizon unless stated; 2w/4w use non-overlapping weeks only.

---

## 2026-11-22 (first entry)

**Data:** scorecard.json on main, 254 final weeks (2022-01-04 → 2026-11-10), 4,046 calls. backtest.json rows to 2026-11-10 (r1 complete to 2026-11-03).
Score check: backtest score = 0.5·pos + 0.3·mom + 0.2·acc exactly (mean abs error 0.03), so alternative blends can be rebuilt from the row components.

**Scorecard**
- Week of 2026-11-10 (exited 21 Nov): 18 of 19 calls worked, avg +1.42% per call. Best week in months; mostly AUD/NZD/JPY-cross shorts.
- Running: 47.2% hit, −0.07% avg per call (4,046 calls). One vote per week: 44% of 254 weeks positive.
- By year (hit / avg): 2022 50%/−0.07, 2023 43%/−0.20, 2024 45%/−0.13, 2025 49%/+0.11, 2026 47%/−0.08. Only 2025 was positive.

**Momentum fade (main finding, confirmed)** — rule: when pair momentum divergence |mom| > 40, trade AGAINST its sign.
- 1 week: 54% / +0.14 (2,824 calls). IS 55%/+0.15; OOS 52%/+0.12. Current calls: IS 46%/−0.13, OOS 48%/+0.01.
- Years: 2022 52%/+0.11, 2023 55%/+0.22, 2024 58%/+0.13, 2025 46%/−0.04, 2026 58%/+0.26 → beats current calls in 4 of 5 years. 2025 is the exception (the one year the current calls worked).
- One vote per week: 61% of 251 weeks; OOS 65% of 94 weeks (current: 44% / OOS 51%).
- 2 weeks (non-overlapping): 56%/+0.28, positive average in every year (2025 +0.17). 4 weeks: fades out (51%/+0.02).
- Recent: last 13 weeks 60%/+0.23 vs current 47%/−0.11; last 26 weeks 60%/+0.36 vs 44%/−0.29; last 52 weeks 56%/+0.26 vs 46%/−0.07.
- Not just price reversal: corr(mom, prior-week price move) = 0.01, and fading last week's price move alone does nothing (49%/−0.01).
- Broad across currencies (FX 52–58% for every currency, IS and OOS mostly >50%). Oil (WTI/Brent) does NOT work (46–49%, OOS 37%); gold/silver small samples.
- Stronger when prior week's price moved opposite to momentum (56%/+0.21, OOS 53%/+0.22) and on bearish-momentum fades (buy when mom < −40: 56%/+0.20, OOS 54%/+0.15).
- Negative correlation with current calls week to week (e.g. 20 & 27 Oct: current calls won big, fade lost). Much of the current call's failure comes from its momentum component.

**Blend reweighting (pos/mom/acc), grid searched on IS, |score|>20**
- Best IS blends (e.g. −0.2/−0.3/−0.5) reach IS 55%/+0.20 but drop to OOS 50%/+0.05 → overfit, rejected.
- Simple robust options: momentum only, faded (0/−1/0): 54%/+0.11, OOS 53%/+0.09, wk 58% (OOS 59%); 0/−0.6/+0.4: 54%/+0.10, OOS 53%/+0.11, wk 59%, 2w 54%/+0.20.
- Just flipping the momentum sign in the current blend (0.5/−0.3/0.2): 51%/+0.03, OOS 50%/+0.08 — small gain, positioning drags it.
- Dropping momentum (0.7/0/0.3): 49%/−0.02 — not enough.

**Other checks (not working / no edge)**
- Positioning alone (|pos|>40 or >70): 47–48%, avg ≈ −0.05. Fading it: mixed by year (fails 2022, 2025-26 at 1w). At 4 weeks fading extreme positioning (|pos|>70) was 57% but avg −0.13 (one bad 2022) → no.
- Acceleration: 1w follow 52%/+0.04 (weak). 4w FADE acc>20: 56%/+0.41, every year positive, OOS 58%/+0.56, wk 61% of 62 (OOS 64% of 22 weeks — too few weeks). Watch item.
- Score bands: strong (>50) 47%/−0.04; 20–35 and 35–50 no better. Higher threshold doesn't help.
- Bullish calls slightly better than bearish (48%/−0.04 vs 45%/−0.13) but neither positive overall.
- Calls with momentum agreeing vs disagreeing with score: no reliable difference.
- News tilt (scorecard newsTilt, since Mar 2026): calls AGAINST the news tilt 57%/+0.45 (119 calls, 27 weeks); WITH the news tilt 41%/−0.18 (104 calls, 26 weeks). Too small; watch.

**Independence:** ~16 calls/week across 32 pairs sharing 8 currencies + 4 commodities. Real independent sample ≈ number of weeks (≈250 total, ≈96 OOS), not number of calls. Weekly-vote results above are the honest ones.

**Recommendation this week:** add a tracked "momentum fade" list (FX only, |mom|>40, trade against momentum, 1–2 week hold) to the scorecard alongside the current calls, without changing the current calls. Review after ~8 more weeks; if it keeps beating, consider replacing the momentum weight with a faded one.

**Still checking next week:** fade-momentum live track (incl. week 2026-11-10 once r1 lands), 4w acceleration fade, news-tilt contrarian effect as weeks accumulate, whether 2025-style regimes can be detected in advance (e.g. trailing 8-week result of current vs fade).

### 2026-11-22 (later): forward tracker started (Blaze's request)
- New `research/track.js` + `research/fade_track.json`: each Sunday it freezes the coming week's picks for both lists (current calls vs momentum fade) and scores weeks once their 1w/2w windows close, using data/prices.json daily closes for both (so moves can differ slightly from the scorecard, which uses its own exit stamp).
- First tracked COT week: 2026-11-17 (trades 23–27 Nov). The 10-week comparison report is due once 10 weeks are scored (around the end of January 2027).
- Note on this week: the two lists disagree on 7 pairs (AUD/JPY, AUD/CHF, AUD/CAD, NZD/JPY, NZD/CHF, GBP/AUD, GBP/NZD): the current calls follow the selling in AUD/NZD and the fade says buy.

---

## 2026-11-28 (Saturday run)

**Data:** main @ ccd3ec3 (Data update 2026-11-28T06:57Z). **No new COT this week**: status "AWAITING NEW COT", latest COT date still 2026-11-17. The 24 Nov report was held back by the US Thanksgiving holiday (normally released the following Monday; the Monday 17:30 UTC catch-up run should pick it up). So there is **no pending scorecard week**; the 2026-11-17 week has been finalised. backtest.json r1 now complete to 2026-11-10 (r1 filled for 33 rows since last week; no score/mom values changed).

**Scorecard**
- Week of 2026-11-17 (traded 23–27 Nov): current calls 10 of 21 worked (48%), avg −0.16%. Scorecard fade list 4 of 10 (40%), avg −0.01%.
- Running: 47% hit, −0.07% avg (4,067 calls); one vote per week 44% of 255 weeks. By year unchanged in substance (2025 the only positive year).
- Scorecard fade list (rebuilt history, FX only): 54% / +0.08 (2,479 calls), weeks 56% of 247; IS 56%/+0.11, OOS 52%/+0.04.
- Recent swing: last 4 weeks current 66%/+0.50 vs fade 38%/−0.32; last 8 weeks 58%/+0.29 vs 45%/−0.16. Last 13/26/52 weeks still favour the fade (56%/+0.17, 61%/+0.28, 55%/+0.11 vs 52%/+0.04, 45%/−0.22, 47%/−0.05). The fade lost 4 of the last 6 weeks.

**Tracker (research/track.js)**
- Timing fix: the 1w window runs Monday close → Monday close (same as backtest r1), so a Saturday run cannot finalise the week just traded. The rule is unchanged; the script now also prints a PROVISIONAL line (entry close → latest close, not stored). Effect: each Saturday report finalises the week before last. (Tried a Fri→Fri window first; it gave very different numbers for this week (current 86%, fade 0%) because of the big Friday 20 Nov move, so the original rule was kept for consistency with the research.)
- Scored weeks: 0 (2026-11-17 finalises after Mon 30 Nov close). Provisional 2026-11-17: current 38% / −0.11 (21), fade 40% / −0.17 (10).
- No new picks this week (no new COT). 10-week comparison now due around early February 2027.

**Correction to last week's log.** The headline fade figures (54%/+0.14, 2,824 calls, weekly 61%) included gold, silver and oil. **FX only** (the rule actually tracked): 54% / +0.08 (2,468), weekly 56% of 246; IS 55%/+0.11, OOS 52%/+0.04 (weekly OOS 54% of 93). Years 2022 52%/−0.00, 2023 56%/+0.13, 2024 59%/+0.18, 2025 46%/−0.08, 2026 57%/+0.15. It still beats the current calls in 4 of 5 years on both hit and avg, but the edge is about half what was written.
- Metals fades (XAU+XAG): 56%/+0.98 (178 calls, 117 weeks) but IS only 51%/+0.26; OOS 67%/+2.60 is almost all 2026. Not chosen on IS → watch only. Oil fades: 46–49%, OOS 37% → still excluded.

**New tests (research/t4.js)**
- Fade 2w (non-overlapping): 56%/+0.19 (offset 0). **Offset check**, starting one week later: 55%/+0.12, but 2025 −0.31 and weekly OOS only 44% of 45. So the 2-week hold is less robust than it looked; the 1-week rule is the main one.
- Fade "week 2 only" (2nd week after the report): 55%/+0.07, IS 55%/+0.10, OOS 54%/+0.01. Current calls week 2 only: 48%/−0.03. A stale (week-old) report still carries a small fade edge and no current-call edge. Relevant this week because of the delayed report.
- **4w acceleration fade: rejected.** Last week's "every year positive, OOS 58%" was for one starting week only. Other start offsets: 48%/+0.02, 54%/+0.01, 44%/−0.33. Phase luck, drop from the watch list.
- Regime switch (each week use whichever list had the better trailing N-week avg, lagged one week so it's known in time): N=2/4/6/8/13 give weekly 52–55%, below always-fade (56%); IS 48–52% vs fade 58%. Weekly fade-minus-current spread autocorrelation lag1 = 0.14, lag2 0.04. Streaks are too short to switch on. Rejected.
- Both lists agree (|score|>20 and fade same direction): 48%/+0.19, only 52 calls / 42 weeks. Too small; no evidence that agreement helps.
- Lists disagree, follow the fade: 54%/+0.10 (1,548), IS 56%/+0.14, OOS 52%/+0.04. When they clash, the fade side has been the better one.
- Current FX calls with no fade signal: 47%/−0.06 (1,910). No edge.
- Fade by strength: |mom| 40–60 53%/+0.08; 60–80 54%/+0.07; >80 57%/+0.10 (weekly 60% of 119, OOS 63% of 46). Mild monotone, not enough to change the threshold.
- News tilt (since Mar 2026): current calls AGAINST tilt 56%/+0.41 (124 calls, 28 weeks); WITH tilt 40%/−0.19 (109, 27 weeks). Holding up, still just under the 30-week bar. Fade list shows no such effect (with 61%/+0.21, against 53%/+0.06).

**Watch items carried forward:** fade live track; metals fade; news-tilt contrarian on current calls (re-check at 30+ weeks); fade |mom|>80 band.

**Setups watchlist for week of 30 Nov–4 Dec (from COT 2026-11-17, re-check after the delayed report)**
Macro reads (dashboard rule): USD Supportive, GBP Supportive, AUD Supportive, EUR Mixed, JPY Mixed, CHF Mixed, CAD Weak, NZD Weak.
1. USD/CHF BUY: fade (mom −58.9), no current call; macro agrees. Week 1 −0.62% (against). Last 0.8345, wk −1.1%, ~67% of 1m range.
2. EUR/AUD SELL: fade (mom +54.9); macro agrees. Week 1 worked (−0.75%). Last 1.6530, wk +0.3%, ~95% of range.
3. AUD/CHF BUY: fade (mom −91.8, strongest); CONTESTED (current SELL −59.3); macro agrees with buy. Last 0.5539, wk −1.4%, ~9% of range.
4. GBP/USD SELL: fade (mom +60.2), no current call; macro neutral (both Supportive). Last 1.3107, wk +0.2%, ~16% of range.
5. NZD/USD SELL: current call (score −39.3, mom −15.1); macro agrees (NZD Weak vs USD Supportive). Stale current calls have no week-2 edge. Last 0.5471, wk −0.2%, ~9% of range.
Contested (current vs fade): GBP/AUD, GBP/NZD, AUD/JPY, AUD/CHF, AUD/CAD, NZD/JPY, NZD/CHF.

**Recommendation:** no change yet. Keep tracking. If the delayed report lands Monday, the tracker should be run on it (node research/track.js) to freeze picks.

---

## 2026-12-05 (Saturday run)

**Data:** main @ c2bc534 (Data update 2026-12-05T07:06Z). New COT 2026-12-01 (released Fri 4 Dec) is in: scorecard pending week = 2026-12-01, so the Friday update ran as normal. The delayed 2026-11-24 report landed Mon 30 Nov and that week is now final. backtest.json has rows to 2026-11-24, r1 complete to 2026-11-17. Engine check: components for 2026-12-01 recomputed with cot.loadHistories / E.computeCOTMetricsAt / E.backtestComponent / E.scoreCOTPair match docs/data.json exactly.

**Scorecard**
- Week 2026-11-24 (traded 30 Nov–4 Dec): current calls 9 of 21 worked (43%), avg −0.65% (dollar rally: USD/CHF, CAD/CHF, metals and EUR/CHF shorts all lost). Scorecard fade list 6 of 13 (46%), avg −0.03%.
- Week 2026-11-17 re-stamped since last log: current 9/21, −0.11%; fade 4/10, −0.10%.
- Running: current 47.1% / −0.08% (4,088 calls), 112 of 256 weeks positive (44%). Years 2022 50%/−0.07, 2023 43%/−0.20, 2024 45%/−0.13, 2025 49%/+0.11, 2026 47%/−0.10.
- Scorecard fade list: 54.2% / +0.08 (2,492), 138 of 248 weeks positive (56%). 2026 56%/+0.14.
- Recent (backtest r1, to 2026-11-17): last 8w current 57%/+0.30 (3/8 weeks positive) vs fade 45%/−0.17 (4/8); 13w 51%/+0.04 (4/13) vs 56%/+0.16 (8/13); 26w 45%/−0.22 (8/26) vs 61%/+0.28 (19/26); 52w 47%/−0.05 vs 55%/+0.11.

**Tracker (research/track.js)**
- 2026-11-24 picks were never frozen (report came Monday after the Saturday run). Added today from backtest.json scores (point-in-time, no look-ahead) and flagged `late` in fade_track.json. 2026-12-01 picks frozen today.
- Scored (final, Mon→Mon): 2026-11-17 current 43%/−0.11 (21), fade 40%/−0.10 (10). Weeks scored: 1.
- Provisional 2026-11-24 (entry close → latest close): current 33%/−0.82 (21), fade 62%/+0.39 (13). Differs from the scorecard (fade 46%/−0.03) because the scorecard exits on Friday night quotes and the tracker on prices.json closes; the Friday 4 Dec close in prices.json was stamped before the late-Friday move for some pairs. Final number next Saturday.
- No change to track.js timing this week. Process note: when a COT report is delayed to Monday, the next Saturday run should backfill that week as done today.

**New tests (research/t5.js, t6.js)**
- Fade + positioning agreeing (fade direction = sign of pos): 53%/+0.07 (813), weekly 54% of 212, vs pos against 55%/+0.09. No help. Rejected.
- **Fade filtered by acceleration.** When momentum is still strongly accelerating in the same direction (acc same sign as mom and |acc| > 40), fading has done badly: 42% / −0.17 (246 calls, 77 weeks), IS 39%/−0.26, OOS 47%/−0.05 (weekly OOS 38% of 29). Years 2022 36%, 2023 50%/+0.23, 2024 36%, 2025 45%, 2026 47%/+0.08. Fade list with those removed: 56%/+0.11 (2,232), weekly 58% of 245 (full list 56%), IS 57%/+0.14, OOS 53%/+0.05 (full 52%/+0.04); 2w 57%/+0.24 weekly 60% of 123. Filtered beats full list in 46 weeks, worse in 29.
  Threshold check: acc>20 excluded 50%/+0.02; >30 47%/−0.05; >40 42%/−0.17; >50 41%/−0.28; >60 41%/−0.42 overall, but OOS is not monotone (>50: OOS 55%/+0.16; >60 OOS 62%/+0.21 on 29 calls) and 2026 is positive at every threshold. So: strong in 2022–2024, gone in 2025–26. Gain to the kept list OOS is ~+0.01%/call. **Watch item, not a change.** Matters this week: 8 of the 12 fade picks fall in this bucket.
- Crowded weeks: fade weeks with ≥12 picks 56%/+0.11, weekly 62% of 101 (OOS 58% of 40); ≤6 picks 53%/+0.15 but OOS 44%. No reason to distrust a big fade week.
- Current calls in thin weeks (≤8 calls): 50%/−0.01 on 60 calls / 9 weeks. Too small.
- Current calls with a CAD leg: 47%/−0.03 (846). Nothing special.
- Current oil calls: 49%/−0.35 (255, IS −0.68). Current gold calls 52%/+0.12 but 2026 29%/−1.15 (14).
- **News tilt re-check (29 weeks):** current calls AGAINST tilt 55%/+0.39 (126 calls) but only 11 of 29 weeks positive (38%); WITH tilt 41%/−0.16 (111), 13 of 28 weeks (46%). The per-call edge comes from a few big weeks and does not survive one-vote-per-week. Downgraded; check again at ~40 weeks then drop if still so.
- Watch items: metals fade 56%/+0.98 (178; IS 51%/+0.26, OOS 67%/+2.60, mostly 2026), oil fade 47% (OOS 37%), fade |mom|>80 57%/+0.10 weekly 59% of 120 (OOS 62% of 47). Unchanged in substance.

**Setups watchlist for week of 7–11 Dec (from COT 2026-12-01)**
Macro reads (dashboard rule): USD Supportive, GBP Supportive, AUD Supportive, EUR Mixed, JPY Mixed, CHF Mixed, CAD Weak, NZD Weak.
Current calls (8): USD/CAD BUY 24.8, EUR/CAD BUY 21.2, GBP/CAD BUY 20.1, CAD/JPY SELL −25.8, CAD/CHF SELL −30.2, XAU SELL −21.0, WTI SELL −28.3, Brent SELL −27.3.
Fade list (12, all SELL): EUR/USD (mom 65.4), AUD/USD (40.8), EUR/GBP (45.1), EUR/JPY (93.1), EUR/CHF (54.9), EUR/CAD (90.2), GBP/JPY (48.0), GBP/CAD (45.1), AUD/JPY (68.6), AUD/CAD (65.7), NZD/JPY (63.4), NZD/CAD (60.5). Agreements: none.
1. EUR/USD SELL: fade, mom +65.4, acc 8.7 (not accelerating), pos −49.8 also bearish; macro agrees. Last 1.0830, wk −1.3%, at the 1m low.
2. EUR/GBP SELL: fade, mom +45.1, acc 1.3; macro agrees. Last 0.8336, wk −0.4%, ~21% of a narrow range.
3. EUR/CHF SELL: fade, mom +54.9, acc 38.7 (just under 40); macro neutral. Last 0.9231, wk +0.8%, ~80% of range.
4. AUD/USD SELL: fade, mom +40.8 (barely), acc 28.9; macro neutral (both Supportive). Last 0.6586, wk −0.8%, at 1m low.
5. CAD/CHF SELL: strongest current call (−30.2), mom −35.3; macro agrees. Last 0.5989, wk +2.2%, at the 1m high.
6. CAD/JPY SELL: current call (−25.8), mom +2.9; macro agrees. Last 112.88, wk +1.0%, ~82% of range.
Contested: EUR/CAD and GBP/CAD (current BUY, fade SELL). Lower-confidence fades (strongly accelerating momentum): EUR/JPY, GBP/JPY, AUD/JPY, NZD/JPY, EUR/CAD, GBP/CAD, AUD/CAD, NZD/CAD. Left out: oil and gold current calls.
Key events: RBA Tue 8 Dec 03:30; RBNZ Wed 9 Dec 01:00; BoC Wed 9 Dec 14:45; Fed Wed 9 Dec 19:00; SNB Thu 10 Dec 08:30; US CPI Thu 10 Dec 13:30; UK GDP Fri 11 Dec 07:00 (UK time).

**Recommendation:** no change yet. Still checking: tracker weeks (1 of 10 scored), the acceleration filter on the fade list (needs it to hold OOS), news tilt on weekly votes.

---

## 2026-12-12 (Saturday run)

**Data:** main @ d65edfa (Data update 2026-12-12T07:03Z). New COT 2026-12-08 (released Fri 11 Dec) is in: scorecard pending week = 2026-12-08. Note: no Friday-night (23:00 UK) commit this week; the update that brought the report in ran Saturday 07:03 UTC. Week 2026-12-01 is final. backtest.json rows to 2026-12-01, r1 complete to 2026-11-24. Engine check: `research/comp.js` (new, same functions as src/build.js) reproduces backtest.json score/mom for 2026-12-01 exactly and gives the 2026-12-08 components used below.
**Data gap:** docs/macro.json `upcoming` is EMPTY this run (it had 24 events last Saturday, then shrank through the week to 0), and data/calendar.json has no future events. Next week's dates/times below are taken from the written macro notes (`notes.stories` / `notes.cb`), not the calendar feed. Worth checking the calendar fetch.

**Scorecard**
- Week 2026-12-01 (traded 7–11 Dec): current calls 8 of 8 worked, avg +2.15% (oil −5.4/−7.6, gold, CAD longs vs USD/EUR/GBP, CAD/JPY short). Scorecard fade list 4 of 12 (33%), avg −0.17%.
- Running: current 47.2% / −0.07% (4,096 calls), 113 of 257 weeks positive (44%). Years 2022 50%/−0.07, 2023 43%/−0.20, 2024 45%/−0.13, 2025 49%/+0.11, 2026 48%/−0.07.
- Scorecard fade list: 54.1% / +0.08 (2,504), 139 of 249 weeks positive (56%). 2026 56%/+0.13.
- Recent (scorecard): last 4w current 64%/+0.45 vs fade 38%/−0.25; 8w 63%/+0.51 (4/8 wks) vs 41%/−0.20 (3/8); 13w 55%/+0.20 (5/13) vs 47%/−0.05 (7/13); 26w 46%/−0.18 (8/26) vs 61%/+0.24 (19/26). The fade has now lost 5 of the last 8 weeks; the 26-week picture still favours it. (Regime switching was tested 28 Nov and rejected: streaks too short to act on.)

**Tracker (research/track.js)** — no code change; Saturday timing as set 28 Nov.
- Final 2026-11-24: current 48% / −0.44 (21), fade 46% / +0.03 (13). (Last week's provisional fade 62%/+0.39 was wrong because of the stale Friday close; final agrees with the scorecard.)
- Totals, 2 scored weeks: current 45% / −0.27 (42), 0/2 weeks positive; fade 43% / −0.03 (23), 1/2. 2w: current 48%/−0.24 (21), fade 60%/+0.50 (10).
- Provisional 2026-12-01: current 88% / +1.92 (8), fade 58% / +0.03 (12) (scorecard says fade 33%/−0.17; final next Saturday).
- 2026-12-08 picks frozen today: 13 current, 16 fade.

**New tests (research/t7.js, IS = 2022–24, OOS = 2025–26, FX fade)**
- Fresh vs persistent momentum extreme: fade when |mom| just crossed 40: 53%/+0.07 (1,113), wk 52%, OOS 51%/+0.07; when it was already >40 last week: 55%/+0.09 (1,321), wk 54%, OOS 53%/+0.02. No useful difference. Rejected.
- Momentum still rising vs rolling over: rising 53%/+0.08 (1,757), OOS 50%/+0.05; rolling 57%/+0.08 (725), OOS 57%/+0.02, but weekly only 51% of 191. Same average move. Rejected.
- |mom| > 89 (this week's level): 56%/+0.07 (209, 67 wks), wk 60%, OOS 58%/+0.03 (64 calls, 26 wks). No better than >80; small.
- Current calls after the model's own big win (week before last avg > +1%): 45%/−0.10, only 22 weeks; fade after it 58%/+0.05, 22 weeks. Too small, but no sign that a hot streak carries on.
- Current calls split by what drives the score: positioning-led (|0.5·pos| > |0.3·mom|) 47%/−0.06 (3,112), wk 50% of 255 (OOS 54% of 98); momentum-led 46%/−0.13 (970), wk 43% of 227 (OOS 43% of 82). By year (avg) momentum-led is worse in 2023 and 2026, about equal in 2024–25, better in 2022; IS −0.16 vs −0.12. Mixed by year, so no rule; the weekly-vote gap (43% vs 50%) is consistent with the earlier finding that the momentum weight hurts.
- Acceleration filter update (r1 now to 11-24): kept fades 56%/+0.11 (2,245), IS 57%/+0.14, OOS 53%/+0.05, wk 58%; excluded 42%/−0.17 (246), OOS 47%/−0.05 (wk 38% of 29). Unchanged. Live point, week 12-01 (scorecard): the 8 "accelerating" fades won 2 of 8 (avg −0.36% for the fade); the 4 kept fades won 2 of 4 (+0.09%). Still a watch item (OOS gain tiny).
- News tilt: no tilt on week 12-01 calls, counts unchanged (against tilt 55%/+0.39, 11/29 weeks; with 41%/−0.16, 13/28).

**Last week's watchlist check (7–11 Dec, scorecard moves):** EUR/USD SELL won (−0.28%), EUR/GBP SELL lost (+0.14%), EUR/CHF SELL lost (+0.70%), AUD/USD SELL won (−0.92%), CAD/CHF SELL won (−0.09%), CAD/JPY SELL won (−0.66%). 4 of 6, avg +0.18% in the setup's direction.

**Setups watchlist for week of 14–18 Dec (from COT 2026-12-08)**
Macro reads (dashboard rule, unchanged): USD Supportive, GBP Supportive, AUD Supportive, EUR Mixed, JPY Mixed, CHF Mixed, CAD Weak, NZD Weak.
Current calls (13): GBP/USD BUY 24.5, USD/CAD BUY 24.3, EUR/GBP SELL −29.8, GBP/CHF BUY 42.2, GBP/NZD BUY 26.1, GBP/CAD BUY 48.8, AUD/CHF BUY 27.2, AUD/CAD BUY 33.9, NZD/CAD BUY 22.7, CAD/JPY SELL −31.2, CHF/JPY SELL −24.6, XAG SELL −20.1, Brent SELL −20.9.
Fade list (16, all SELL; momentum 62–100): EUR/USD, GBP/USD, AUD/USD, NZD/USD, EUR/JPY, EUR/CHF, EUR/CAD, GBP/JPY, GBP/CHF, GBP/CAD, AUD/JPY, AUD/CHF, AUD/CAD, NZD/JPY, NZD/CHF, NZD/CAD. Effectively one bet: JPY, CHF, CAD and USD up vs EUR/GBP/AUD/NZD. Pair agreements: none. Theme agreement: both lists want JPY stronger (current CAD/JPY, CHF/JPY sells; fade sells all JPY crosses).
1. EUR/JPY SELL: fade, mom +95.8, acc −12.3 (not accelerating), pos −77.1 and score −12.3 lean the same way; macro neutral (Mixed/Mixed). Last ~174.03, wk −0.1%, ~11% of 1m range.
2. NZD/JPY SELL: fade, mom +89.6, acc +6.9, pos −73.5, score −8.5; macro agrees (NZD Weak). Last ~86.88, wk −0.4%, at 1m low.
3. EUR/USD SELL: fade, mom +68.1, acc −12.5, pos −46.5; macro agrees (EUR Mixed vs USD Supportive). Same setup won last week. Last ~1.0791, wk −0.5%, at 1m low.
4. CAD/JPY SELL: current call −31.2 (strongest sell), pos −58.4, mom 0.3; macro agrees (CAD Weak). Fits the JPY theme. Last ~112.21, wk −0.5%, ~64% of range.
5. EUR/GBP SELL: current call −29.8, pos −45.8, mom 3.9; macro agrees (GBP Supportive). Not on the fade list. Last ~0.8345, wk 0.0%, ~23% of a narrow range.
6. EUR/CHF SELL: fade, mom +95.8, acc 17.1; score +12.3 leans the other way; macro neutral. Lost last week. Last ~0.9301, wk +1.0%, at 1m high.
Contested (current BUY, fade SELL): GBP/USD, GBP/CHF, GBP/CAD, AUD/CHF, AUD/CAD, NZD/CAD. Lower-confidence fades (accelerating momentum, acc > 40): AUD/USD, AUD/JPY, AUD/CHF, AUD/CAD, GBP/CHF. Left out: Brent and silver current calls (commodities), GBP/NZD and USD/CAD current calls (weaker scores, NZD/CAD contested theme).
Key events (UK time, from macro notes): CA CPI Mon 14 Dec 13:30; US PPI Tue 15 Dec; UK CPI Wed 16 Dec 07:00; US retail sales Wed 16 Dec 13:30; NZ Q3 GDP Wed 16 Dec 21:45; AU jobs Thu 17 Dec 00:30; **BoE Thu 17 Dec 12:00** (close call); **ECB Thu 17 Dec 13:15** (rise expected); JP CPI Thu 17 Dec 23:30; **BoJ Fri 18 Dec** (rise expected, time not in data); CA retail sales Fri 18 Dec.

**Recommendation:** no change yet. Two things to look at (not code changes): (1) the macro calendar feed came back empty this Saturday; (2) the fade's 8-week slump — keep scoring; the rule stays on watch, not promoted. Still checking: tracker weeks (2 of 10 scored), acceleration filter OOS, news tilt at ~40 weeks.

---

## 2026-12-19 (Saturday run)

**Data:** main @ 87502d8 (Data update 2026-12-19T06:56Z, Saturday morning; again no Friday 23:00 UK commit). Scorecard pending week = **2026-12-16** (a Wednesday). Week 2026-12-08 is final; a week **2026-12-14** (a Monday) is "running".

**BIG CHANGE: the CFTC now publishes the COT report twice a week.** From 16 Dec 2026, Monday positions are released Wednesday and Wednesday positions Friday, both 15:30 ET (CFTC release 9336-26, 14 Dec 2026; plan announced in 9316-26, 27 Oct). The data feed picked up both: cot_history.json now has rows 2026-12-08 (Tue), 2026-12-14 (Mon), 2026-12-16 (Wed). Effects on the live system (nothing changed by me; for Blaze to decide):
1. **Momentum and acceleration change meaning.** The engine counts rows, not days: momentum = net − average of the last 4 rows (was ~4 weeks, now ~1.5 weeks), acceleration = change in the CFTC's own "change since last report" (now a 2-day change), and the percentile history mixes old weekly values with new short-window ones. research/comp2.js compares the live 2026-12-16 components with a weekly-equivalent version (Monday row dropped): positioning is unchanged, but momentum shrinks and acceleration flips sign in many pairs. Examples (live vs weekly-equiv): EUR/CHF mom 35.0 vs 82.8, EUR/JPY 54.4 vs 84.4, USD/CHF 65.0 vs 89.6; GBP/USD score −8.3 vs −22.4, USD/JPY 17.5 vs 29.6, EUR/JPY −22.2 vs −12.9, WTI −41.9 vs −60.6. So the scores differ by up to ~19 points and which pairs cross ±20 changes (live: 14 calls; weekly-equiv: 16, adds GBP/USD S, USD/JPY B, NZD/CAD B, drops EUR/JPY S). The 2026-12-14 Monday row already swung hard (EUR/USD mom +68.1 on 12-08 → −4.2 on 12-14 → −30.1 on 12-16).
2. **Scorecard weeks overlap.** Each report becomes a "week" with release = COT date + 3 days (Mon+3 = Thu, actual release Wed; Wed+3 = Sat, actual Fri). Week 2026-12-14 entered Fri 18 Dec and is running; week 2026-12-16 enters on the next price after Sat 19 Dec. From now on two overlapping weeks per calendar week will be counted, double-weighting the running win rate.
3. **backtest.json** now has a 2026-12-14 row; future rows will be twice weekly. Research scripts must keep one row per week (I exclude week >= 2026-12-14 for now).
4. A real side effect in the data: currency futures open interest fell 30–40% on 12-16 (December contract expiry); net positions barely moved.

**Proxy test (research/t8.js):** with weekly history, shorten the momentum window to 2 weeks (≈ what 4 twice-weekly rows cover) and rebuild every week with the engine (K=4 sanity: matches backtest.json within 0.05).
- Current calls K=2: 48%/−0.03 (4,118), wk 47% of 257, IS 48%/−0.11, OOS 50%/+0.09 vs live K=4 47%/−0.07, wk 44%, IS 46%/−0.13, OOS 49%/+0.02. Avg better in 4 of 5 years (2023 −0.22 vs −0.20 worse). Small gain, not enough to act on by itself.
- Fade FX |mom|>40 K=2: 53%/+0.08 (2,554), wk 56% of 245, IS 55%/+0.13, OOS 50%/+0.00 vs K=4 54%/+0.08, wk 56%, OOS 52%/+0.04. 2w fade K=2 55%/+0.17 vs 56%/+0.19.
- Conclusion: a consistently shorter momentum window would not break either rule. What cannot be tested is the transition the live engine is in now (old weekly history mixed with twice-weekly rows), which distorts percentiles for months. The cleanest fix is to feed the engine one report per week (the Wednesday one, released Friday), keeping the 4 years of research valid, and to keep one scorecard week per calendar week.
- The acceleration filter on the fade (watch item) is not usable live while acceleration is built from 2-day changes.

**Scorecard**
- Week 2026-12-08 (traded 14–18 Dec): current calls 3 of 13 worked (23%), avg −0.79% (winners: USD/CAD buy, CAD/JPY and CHF/JPY sells; silver and Brent shorts lost big, +3.4%/+3.6% against; GBP, AUD and NZD longs lost). Scorecard fade list **16 of 16 (100%), avg +0.67%** (broad dollar/yen/CAD strength after Fed/BoJ/ECB week).
- Running: current 47.1% / −0.07% (4,109 calls), 113 of 258 weeks positive (44%). Years 2022 50%/−0.07, 2023 43%/−0.20, 2024 45%/−0.13, 2025 49%/+0.11, 2026 47%/−0.08.
- Scorecard fade list: 54.4% / +0.09 (2,520), 140 of 250 weeks positive (56%).
- Recent: last 4w current 46%/−0.09 vs fade 59%/+0.16; 8w 61%/+0.45 vs 45%/−0.16; 13w 54%/+0.19 vs 50%/−0.05; 26w 45%/−0.19 vs 63%/+0.27.
- Week 2026-12-14 (running, partial): current 6/13, +0.19; fade 6/15, 0.00.

**Tracker (research/track.js)**
- Change: CFTC twice-weekly. The tracker keeps one report per week, the Wednesday one (latest in docs/data.json at the Saturday run). Wed+3 = Sat so entry is still the Monday close; timing rule unchanged. Monday reports (2026-12-14) are not tracked. Fixed the "trading from" label. For 2026-12-16 the frozen week also stores `fadeWk` / `currentWk` (weekly-equivalent picks) for comparison.
- Final scored weeks: 3. 2026-12-01: current 88%/+2.01 (8), fade 33%/−0.18 (12). Totals: current 52%/+0.09 (50), 1/3 weeks positive; fade 40%/−0.08 (35), 1/3. 2w: current 52%/−0.07 (42), fade 52%/+0.44 (23).
- Provisional 2026-12-08: current 23%/−0.92 (13), fade 100%/+0.62 (16). Final next Saturday.
- 2026-12-16 picks frozen: 14 current, 14 fade (weekly-equiv: 16 current, 15 fade).

**Last week's watchlist check (14–18 Dec, scorecard moves):** EUR/JPY SELL won (−1.01%), NZD/JPY SELL won (−0.37%), EUR/USD SELL won (−1.08%), CAD/JPY SELL won (−0.09%), EUR/GBP SELL lost (+0.04%), EUR/CHF SELL won (−0.39%). 5 of 6, avg +0.48% in the setup's direction. (Two weeks of watchlists: 9 of 12.)

**Setups watchlist for week of 21–24 Dec (from COT 2026-12-16; Christmas week, thin markets, 25 Dec closed)**
Macro reads (dashboard rule, research/macroread.js): USD Supportive, GBP Supportive, AUD Supportive, EUR Mixed, JPY Mixed, CHF Mixed, CAD Weak, NZD Weak.
Current calls (14): EUR/USD SELL −39.7, AUD/USD SELL −31.0, NZD/USD SELL −28.0, USD/CHF BUY 24.3, USD/CAD BUY 43.2, EUR/GBP SELL −31.4, EUR/JPY SELL −22.2, GBP/AUD BUY 22.7, GBP/CAD BUY 34.9, CAD/JPY SELL −25.7, XAU SELL, XAG SELL, WTI SELL, Brent SELL.
Fade list (14, all SELL): USD/JPY 84.5, USD/CHF 65.0, USD/CAD 80.6, EUR/JPY 54.4, EUR/CAD 50.5, GBP/JPY 71.8, GBP/CHF 52.4, GBP/CAD 68.0, AUD/JPY 91.6, AUD/CHF 72.2, AUD/CAD 87.7, NZD/JPY 81.6, NZD/CHF 62.1, NZD/CAD 77.7. Effectively one bet: JPY/CHF/CAD up.
1. EUR/JPY SELL: both lists (score −22.2, mom +54.4, pos −68.6); caveat: weekly-equiv score is only −12.9, so the current-call half depends on the new cadence. Macro neutral. Now ~172.3–172.6, wk −0.9%, at 1m low.
2. NZD/JPY SELL: fade (mom +81.6), pos −59.3, score −10.5; macro agrees. Won last week. Now 86.62, wk +0.3%, ~30% of 1m range.
3. AUD/JPY SELL: fade (mom +91.6, strongest), pos −64.1; macro disagrees (AUD Supportive). Now 104.52, wk −0.4%, ~23%.
4. EUR/USD SELL: strongest current sell (−39.7, pos −66.7), not on fade; macro agrees. Now 1.0669, wk −0.9%, at 1m low.
5. EUR/GBP SELL: current −31.4, pos −45.8; macro agrees. Now 0.8352, wk +0.2%, ~43%.
6. CAD/JPY SELL: current −25.7, pos −55.1; macro agrees (CAD Weak). Now 112.15, wk 0.0%, ~64%.
Contested (current BUY, fade SELL): USD/CHF, USD/CAD, GBP/CAD. Yen risk: USD/JPY ~161.8, ~89% of range, Japan intervention talk.
Key events (UK time, from macro notes; macro.json `upcoming` still EMPTY for the 2nd week): EUR consumer confidence Mon 21 Dec 15:00; CNY LPR Mon 21 Dec; AUD RBA minutes Tue 22 Dec 00:30; GBP final Q3 GDP Tue 22 Dec 07:00; USD Q3 GDP, durable goods, PCE Wed 23 Dec 13:30; CAD Oct GDP and BoC summary of deliberations Wed 23 Dec; JPY Ueda speech + Tokyo CPI Thu 24 Dec 23:30. No central bank decisions.

**Recommendation:** make the engine and scorecard use one COT report per week (the Wednesday report, released Friday) now that the CFTC publishes twice weekly; until then treat momentum/acceleration-based numbers (and the fade list) with caution. Still checking: tracker weeks (3 of 10 scored), the macro calendar feed (empty two Saturdays running), news tilt at ~40 weeks.

### 2026-12-19 (later): HYBRID TRIAL started (Blaze's request)
Blaze wants the latest COT data used all the time, with momentum kept weekly from the Friday report. Trial runs on the side only; the live system is unchanged.
- **Rule (research/hybrid.js):** for every report (Monday as-of, released Wed; Wednesday as-of, released Fri): positioning from the newest report; momentum AND acceleration from a weekly series only (Tuesday reports to 2026-12-08, then Wednesday reports), as of the latest weekly report on or before it. Weekly change recomputed as net − previous weekly net from 16 Dec (the CFTC change field is now 2-day). Acceleration is kept weekly too because it is built from the same weekly changes; a 2-day version is not comparable with the history.
- Sanity: identical to the live engine for every week up to 2026-12-08 (max diff 0.00); for 2026-12-16 it matches the weekly-equivalent model within 0.3.
- **Tracking (research/hybrid_track.json):** every report gets frozen picks: hybrid calls (|score|>20), hybrid fade (FX, |weekly mom|>40, against momentum), and the live calls for the same report (from docs/scorecard.json). Entry = first close after the real release day (report date + 2); 1-week hold. Wed-release and Fri-release picks are scored separately (they overlap in time). The Saturday run backfills the Wednesday-release report from the COT data (point-in-time, no look-ahead). `node research/track.js` now also runs hybrid.js.
- **Review:** after ~10 Fri-release and ~10 Wed-release reports (around late Feb 2027): does hybrid beat live on hit rate and avg move, and do the mid-week (Wed-release) picks add anything over the Friday ones? Too small to act on before then.
- First picks: 2026-12-14 (Wed release; momentum from 2026-12-08): hybrid calls USD/CAD BUY 35.8, WTI SELL −27.4 and others, see json. 2026-12-16 (Fri release): hybrid 16 calls vs live 14 — hybrid adds GBP/USD SELL, USD/JPY BUY, NZD/CAD BUY and drops EUR/JPY SELL; hybrid fade = 15 pairs (adds EUR/CHF), all SELL vs JPY/CHF/CAD/USD. So in the hybrid, EUR/JPY is a fade-only setup, not a both-lists agreement; USD/JPY becomes contested (hybrid BUY 29.8, fade SELL).

---

## 2026-12-26 (Saturday run, Christmas week)

**Data:** main @ bf75c5b (Data update 2026-12-26T06:56Z; again no Friday 23:00 UK commit, the update ran Saturday morning). Status "AWAITING NEW COT". **The Wednesday 23 Dec report (normally released Fri 25 Dec) is not in: Christmas Day.** It is most likely published Mon 28 Dec (not confirmed). So the scorecard pending week is **2026-12-21, the Monday report released Wed 23 Dec**, not a Friday release. Weeks 2026-12-14 (Mon report) is final, 2026-12-16 (Wed report) is "running" (exits stamped on thin 25/26 Dec quotes). backtest.json rows to 2026-12-16 (twice weekly), r1 complete to 2026-12-08. Engine check: research/comp.js reproduces docs/data.json scores for 2026-12-21 exactly.
**Data gaps:** docs/macro.json `upcoming` EMPTY for the 3rd Saturday running and data/calendar.json has no future events; event times below come from the written macro notes. The scorecard news tilt has been 0 on every call since week 2026-11-24 (no tilt data for four weeks).

**Twice-weekly distortion, live example.** Live momentum on the 12-21 Monday report moved massively from the 12-16 report five days earlier: AUD/JPY +91.6 → −33.5, GBP/JPY +71.8 → −26.5, USD/JPY +84.5 → +32.6, AUD/USD +7.1 → −66.1, GBP/USD −12.6 → −59.0. The weekly-equivalent momentum (hybrid, still from 12-16) barely changed. So the live fade list flipped from "sell everything vs JPY/CHF/CAD/USD" (14 picks) to 8 picks that mostly BUY against the USD; only USD/CAD SELL and NZD/CAD SELL are fades under both versions. Live scores rose too (21 calls vs 14), mostly by momentum.

**Scorecard**
- Week 2026-12-14 (Mon report, traded 18–25 Dec): current 5 of 13 (38%), avg −0.11%; fade 7 of 15 (47%), avg −0.05%. AUD and NZD shorts lost (AUD/USD +1.24%, NZD/USD +0.97%), CAD/JPY short lost, USD/CHF/USD/CAD buys lost; Brent short −2.0% won, gold short won.
- Week 2026-12-16 (running, 21–25 Dec, thin): current 2 of 14, −0.44%; fade 5 of 14, −0.03%. Yen weakened and AUD/NZD bounced.
- Running: current 47.1% / −0.07% (4,122 calls), 113 of 259 weeks positive (44%). Years unchanged: 2022 50%/−0.07, 2023 43%/−0.20, 2024 45%/−0.13, 2025 49%/+0.11, 2026 47%/−0.08. Note the running totals now count overlapping Mon and Wed weeks (12-14 and 12-16).
- Scorecard fade list: 54.3% / +0.08 (2,535), 140 of 251 weeks positive (56%).
- Recent (scorecard, final weeks): last 4 current 45%/−0.05 (1/4 wks) vs fade 57%/+0.12 (2/4); 8w 57%/+0.28 vs 48%/−0.10; 13w 55%/+0.23 vs 48%/−0.08; 26w 44%/−0.24 vs 64%/+0.28.

**Tracker (research/track.js)**
- Change: the latest report at the Saturday run was a Monday one (Wednesday report delayed by Christmas). It is frozen as this week's tracked report with `entryAfter` = 2026-12-27, so entry is the Mon 28 Dec close like every other tracked week (`substitute` flag in fade_track.json). Generic rule added: a Monday report found at the Saturday run is entered after the following Sunday.
- Final scored weeks: 4. 2026-12-08: current 23% / −0.63 (13), fade 94% / +0.58 (16). Totals: current 46% / −0.06 (63), 1 of 4 weeks positive; fade 57% / +0.13 (51), 2 of 4. 2w: current 56%/+0.09 (50), fade 54%/+0.43 (35).
- Provisional 2026-12-16: current 29% / −0.33 (14), fade 64% / +0.08 (14). Final next Saturday.
- 2026-12-21 picks frozen: 21 current, 8 fade.
- Hybrid trial: Wed-release 2026-12-14 scored: live 23%/−0.32 (13), hybrid 35%/−0.16 (17), hybrid fade 44%/−0.24 (16). 2026-12-21 (Wed release) frozen; momentum still from 12-16, so hybrid fade = 15 SELLs vs JPY/CHF/CAD/USD; hybrid calls 14 (adds USD/JPY BUY 28.5, GBP/CAD BUY 29.5; drops EUR/JPY, GBP/JPY, AUD/JPY, AUD/CHF, NZD/JPY, CAD/CHF, CHF/JPY, EUR/CHF, AUD/NZD sells that the live engine has).
- Next Saturday: the 23 Dec Wednesday report should be in (if released 28 Dec); the 30 Dec report is due Fri 1 Jan (New Year's Day) and may also slip. Freeze whatever is the latest Wednesday report; if it is again a Monday one, the new entryAfter rule applies.

**New tests (research/t9.js; weekly rows only, weeks before 2026-12-14; IS 2022–24, OOS 2025–26)**
- Baseline refresh: current 47%/−0.07 (4,103), wk 44% of 258 (OOS 50% of 101). Fade FX 54%/+0.08 (2,519), wk 56% of 250, IS 55%/+0.11, OOS 53%/+0.05.
- **Holiday weeks** (COT date 15 Dec–3 Jan, 12 weeks, 3 OOS): current 55%/+0.06 (184), 8 of 12 weeks positive; fade 53%/+0.09 (148), 7 of 12. Too few weeks; no holiday rule. If anything the current calls have done slightly better than usual over the holidays.
- Fade on USD pairs vs crosses: USD pairs 56%/+0.10 (713), wk 60% of 224, IS 54%/+0.10, OOS 59%/+0.12 (wk 64% of 85); crosses 54%/+0.08 (1,806), IS 56%/+0.11, OOS 50%/+0.02 (wk 51% of 93). USD pairs were not better in-sample and the yearly averages split 2–3, so not chosen; watch item (the OOS gap is notable).
- Fade only the strongest picks per week (by |mom|): top-1 54%/+0.05 (IS 50%), top-3 55%/+0.12 (IS 56%/+0.18, OOS 55%/+0.03), top-5 56%/+0.10 (OOS 53%/+0.00). Better in-sample (2023–24) but not OOS (full list OOS +0.05). Concentrating does not help. Rejected.
- Fade weeks where every pick points the same way (one big currency bet, like the last three weeks): 53%/+0.07 but only 31 weeks; mixed-direction weeks 54%/+0.09. No difference.
- Fade vs current refresh: contested → follow fade 54%/+0.10 (1,573, wk 55% of 242); both agree 48%/+0.19 (52 calls, 42 weeks, too small); fade with no current call 55%/+0.04.
- Acceleration filter (r1 now to 12-08): kept 56%/+0.11 (2,260), OOS 53%/+0.06; excluded 43%/−0.16 (259), wk 42% of 79, OOS 47%/−0.04 (wk 39% of 31). Unchanged; still watch only, and unusable live while acceleration is built from 2-day changes.
- News tilt: counts frozen (no tilt since 11-24): against 55%/+0.39 (126, 11/29 wks), with 41%/−0.16 (111, 13/28). Still fails the weekly vote.

**Last week's watchlist check (21–24 Dec, scorecard week 2026-12-16, running, thin holiday prices):** EUR/JPY SELL lost (+0.07%), NZD/JPY SELL lost (+0.87%), AUD/JPY SELL lost (+1.05%), EUR/USD SELL lost (+0.22%), EUR/GBP SELL lost (+0.08%), CAD/JPY SELL lost (+0.67%). 0 of 6, avg −0.49%. Three weeks of watchlists: 9 of 18. The yen-strength theme failed in Christmas week (USD/JPY ~161.8).

**Setups watchlist for week of 28 Dec–1 Jan (from COT 2026-12-21, the Monday report; holiday week, 1 Jan closed, thin liquidity)**
Macro reads (dashboard rule, research/macroread.js): USD Supportive, GBP Supportive, EUR Mixed, JPY Mixed, CHF Mixed, AUD Mixed (was Supportive), CAD Weak, NZD Weak.
Current calls (21): EUR/USD S −46.5, GBP/USD S −36.9, AUD/USD S −54.0, NZD/USD S −31.9, USD/CHF B 26.1, USD/CAD B 52.3, EUR/JPY S −41.6, EUR/CHF S −20.4, GBP/JPY S −32.0, AUD/JPY S −49.2, AUD/CHF S −27.9, AUD/NZD S −22.1, NZD/JPY S −27.1, NZD/CAD B 20.4, CAD/JPY S −47.5, CAD/CHF S −26.2, CHF/JPY S −21.3, XAU S, XAG S, WTI S, Brent S.
Fade list (8): EUR/USD B (mom −41.3), GBP/USD B (−59.0), AUD/USD B (−66.1), USD/CAD S (+70.6), GBP/NZD B (−48.7), AUD/NZD B (−55.8), NZD/CAD S (+60.3), CAD/CHF B (−43.9). Pair agreements: none.
1. NZD/CAD SELL: fade under both live (mom 60.3) and weekly (93.2) momentum; current call is only a weak BUY 20.4 (pos 0). Macro neutral (both Weak). Last 0.7739, wk +0.3%, ~54% of 1m range.
2. USD/CAD SELL: fade under both versions (live 70.6 / weekly 90.9), acc 12.5; CONTESTED by the strongest current call (BUY 52.3, pos 57.2); macro disagrees (USD Supportive, CAD Weak). Last 1.4341, wk −0.7%, ~47%.
3. GBP/NZD BUY: live fade (mom −48.7), no current call (score −5.0), pos +26.2; macro agrees (GBP Supportive, NZD Weak). Caveat: weekly momentum is only −5.5, so this pick exists because of the new twice-weekly cadence. Last 2.3709, wk −0.9%, at 1m low.
4. AUD/JPY SELL: current call −49.2 (pos −70.9); weekly-momentum fade also SELL (99.4), live fade silent. Macro neutral. Lost last week. Last ~105.6, wk +1.5%, ~68%.
5. AUD/USD SELL: strongest current sell −54.0 (pos −66.5); macro agrees (USD Supportive vs AUD Mixed). Contested by the live fade (BUY), but only because live momentum swung to −66 (weekly +8). Last 0.6526, wk +1.2%, ~52%.
6. EUR/JPY SELL: current −41.6 (pos −72.2); weekly fade SELL (84.4). Macro neutral. Last ~172.8, wk −0.3%, ~4% (at 1m low).
Contested: EUR/USD, GBP/USD, AUD/USD (current SELL, fade BUY); USD/CAD, NZD/CAD (current BUY, fade SELL); AUD/NZD (current SELL, fade BUY); CAD/CHF (current SELL, fade BUY). Left out: oil, gold, silver current calls.
Key events (UK time, from macro notes; no calendar feed): JP industrial output, retail sales, BoJ summary of December opinions (week of 28 Dec, times not in data); CH KOF (week of 28 Dec); ES flash CPI Wed 30 Dec; **Fed minutes Wed 30 Dec 19:00**; CN factory PMIs Thu 31 Dec (AUD/NZD); 1 Jan holiday. No central bank decisions. Next week: US JOLTS 5 Jan 15:00, EZ flash CPI 6 Jan 10:00, US and CA jobs 8 Jan 13:30.

**Recommendation:** no change yet beyond last week's (feed the engine one report per week, the Wednesday one released Friday). This week shows why: one Monday report flipped a third of the momentum readings and turned the fade list inside out. Still checking: tracker (4 of 10 weeks scored), fade on USD pairs (OOS), the empty calendar feed (3 weeks) and missing news tilt (4 weeks).

---

## 2027-01-02 (Saturday run, New Year week)

**Data:** main @ 0a3584d (Data update 2027-01-02T06:56Z; no Friday 23:00 UK commit again, the update ran Saturday morning). Status "AWAITING NEW COT". Latest COT = **2026-12-28, the Monday report released Wed 30 Dec**; scorecard pending week = 2026-12-28, not a Friday release. CFTC schedule (cftc.gov release schedule, read today): **no release was ever scheduled for the Wed 23 Dec positions** (Christmas), and the **Wed 30 Dec positions are delayed to Mon 4 Jan** (New Year's Day). So there is a gap in the weekly (Wednesday) series from 12-16 to 12-30, and the dashboard will get a new report on Monday and again Wed 6 / Fri 8 Jan. Weeks 2026-12-16 and 2026-12-21 are final. backtest.json r1 to 2026-12-16 (research still uses weekly rows before 2026-12-14, r1 to 12-08).
**Data gaps:** docs/macro.json `upcoming` holds 1 event (a Trump speech, Sat 2 Jan) for the 4th Saturday running; event times below are from the written macro notes. Scorecard news tilt is 0 on every call for the 6th week running.

**Scorecard**
- Week 2026-12-16 (Wed report, traded 21–28 Dec): current 3 of 14 (21%), avg −0.27%; fade 6 of 14 (43%), avg +0.02%.
- Week 2026-12-21 (Mon report, traded 28 Dec–1 Jan): current **14 of 21 (67%), avg +0.24%** (USD strength: EUR/USD −1.44%, NZD/USD −1.32%, USD/CHF +1.37%, gold short −0.90%; Brent short lost 2.3% on the Iran report, AUD/CHF and AUD/NZD shorts lost). Fade 4 of 8 (50%), avg −0.15% (its USD-pair BUYs lost).
- Running: current 47.1% / −0.07% (4,157 calls), 115 of 261 weeks positive (44%). Years 2022 50%/−0.07, 2023 43%/−0.20, 2024 45%/−0.13, 2025 49%/+0.11, 2026 47%/−0.07. (Totals now include overlapping Mon/Wed weeks since 12-14.)
- Scorecard fade list: 54.3% / +0.08 (2,557), 142 of 253 weeks (56%). 2026 57%/+0.14.
- Recent: last 4 current 43%/−0.10 (2/4 wks) vs fade 62%/+0.17 (3/4); 8w 53%/+0.18 (4/8) vs 51%/−0.02 (4/8); 13w 54%/+0.23 (6/13) vs 49%/−0.06 (7/13); 26w 46%/−0.15 (9/26) vs 61%/+0.24 (19/26); 52w 47%/−0.07 (22/52) vs 57%/+0.14 (32/50).

**Tracker (research/track.js)**
- Final scored weeks: 5. 2026-12-16: current 21%/−0.27 (14), fade 43%/+0.02 (14). Totals: current 42% / −0.09 (77), 1 of 5 weeks positive; fade 54% / +0.10 (65), 3 of 5. 2w: current 44%/−0.13 (63), fade 61%/+0.44 (51).
- Provisional 2026-12-21 (Mon 28 Dec close → 31 Dec close): current 67%/+0.20 (21), fade 50%/−0.26 (8). Final next Saturday.
- 2026-12-28 (Monday report) frozen under the 26 Dec rule (entryAfter 2027-01-03, entry Mon 4 Jan close): 16 current, 6 fade. No timing code change. Note: the delayed Wed 30 Dec report lands Mon 4 Jan, i.e. on the entry day; the tracker keeps the Saturday picks frozen (no look-ahead), it does not swap them.
- Added: a summary line for the new watch filter below (fade picks where the 4w price move into entry went with momentum). Live so far: 46%/−0.08 (28) vs other fades 59%/+0.25 (37) — opposite to the backtest, but 5 weeks only.
- Hybrid trial: Wed-release 2026-12-21 scored: live 76%/+0.18 (21), hybrid 86%/+0.24 (14), hybrid fade 53%/+0.02 (15). Totals Wed-release (2 reports): live 56%/−0.01 (34), hybrid 58%/+0.02 (31), fade 48%/−0.12 (31). Fri-release (1 report, 12-16): live 21%/−0.27, hybrid 31%/−0.20, fade 47%/+0.05. 2026-12-28 frozen, but its weekly momentum is still from 12-16 (two weeks stale: no 12-23 report, 12-30 delayed), so hybrid momentum picks this week are low quality.

**New tests (research/t10.js; weekly rows before 2026-12-14; price context from data/prices.json daily closes)**
- **Fade + 4-week price trend (new, promising, watch).** Fade picks where the 4-week price move into entry went the same way as momentum (price and positioning both stretched): 56% / +0.12 (1,766 calls), weekly 58% of 242, IS 57%/+0.13, OOS 54%/+0.09 (weekly OOS 55% of 95). Full fade list: 54%/+0.08, wk 56%, IS 55%/+0.11, OOS 53%/+0.05 (wk OOS 54% of 97). The excluded bucket (price already moved the fade's way): 51%/+0.01 (753, 205 wks), OOS 49%/−0.04. **Beats the full list in all 5 years on avg** (2022 +0.02 vs 0.00, 2023 +0.15 vs +0.13, 2024 +0.19 vs +0.18, 2025 −0.01 vs −0.08, 2026 +0.17 vs +0.14) and on hit in every year. Weekly head-to-head: better in 111 weeks, worse in 86. 2w hold: 57%/+0.25 (offset 0) and 57%/+0.17 (offset 1) vs full 56%/+0.19 and 55%/+0.12. Gains are small (~+0.04%/call), the weekly-vote gain is ~2 points.
  - With |4w move| > 1%: 56%/+0.13, OOS 56%/+0.14 (417), wk OOS 57% of 84 — similar.
  - Adding "last week's price moved against momentum" (pullback within the trend): 59%/+0.19 (746), IS 61%/+0.21, OOS 55%/+0.14, but 2023 worse than the full list and weekly only 58%/202 (OOS 54% of 82). Two conditions stacked, not chosen.
  - Not just price reversal: fading the 4w price move on FX rows with |mom| ≤ 40 gives 51%/+0.01; corr(mom, 4w price move) = 0.33.
- **Current calls + 4-week price trend:** calls against the 4w price move 48%/−0.02 (1,540), wk 52% of 244 (OOS 56% of 97) vs with it 46%/−0.10 (2,563), wk 44%. Better avg in 3 of 5 years (worse 2022, 2025). Not enough.
- **Range position (1m close range) at entry:** no pattern for either list (current −0.07/−0.08/−0.07 across low/mid/high; fade +0.09/+0.06/+0.08). Rejected.
- Fade USD pairs vs crosses (watch, refreshed, unchanged): USD pairs 56%/+0.10 (713), IS 54%/+0.10, OOS 59%/+0.12, wk OOS 64% of 85; crosses 54%/+0.08, OOS 50%/+0.02. Still not chosen (no IS edge, years split).
- Fade 2w refresh: offset 0 56%/+0.19, offset 1 55%/+0.12 (2025 −0.31). Unchanged.

**Last week's watchlist check (28 Dec–1 Jan, scorecard week 2026-12-21):** NZD/CAD SELL won (−0.54%), USD/CAD SELL lost (+0.81%), GBP/NZD BUY won (+0.48%), AUD/JPY SELL won (−0.01%, flat), AUD/USD SELL won (−0.49%), EUR/JPY SELL won (−0.96%). 5 of 6, avg +0.28% in the setup's direction. Four weeks of watchlists: 14 of 24.

**Setups watchlist for week of 4–8 Jan (from COT 2026-12-28, the Monday report released Wed 30 Dec; the Wed 30 Dec report lands Mon 4 Jan and may change the picks)**
Macro reads (dashboard rule, research/macroread.js): USD Supportive, GBP Supportive, AUD Supportive (back from Mixed), EUR Mixed, JPY Mixed, CHF Mixed, CAD Weak, NZD Weak.
Current calls (16): EUR/USD S −35.4, AUD/USD S −37.7, USD/CAD B 32.4, EUR/GBP S −37.4, EUR/JPY S −27.7, EUR/CHF S −31.7, GBP/AUD B 39.7, GBP/NZD B 21.9, GBP/CAD B 34.4, AUD/JPY S −30.1, AUD/CHF S −34.1, CAD/JPY S −24.8, CAD/CHF S −28.7, XAU S, XAG S, WTI S.
Fade list (6): GBP/AUD S (mom 47.3), GBP/CAD S (42.8), AUD/CHF B (−52.1), AUD/NZD B (−50.5), NZD/CAD S (46.0), CAD/CHF B (−47.6). Pair agreements: none. Four of six fades are contested.
1. AUD/NZD BUY: fade (mom −50.5, acc 0.7); the only fade meeting the new 4w-price filter; no current call (score −17.9); macro agrees (AUD Supportive, NZD Weak). Caveat: weekly (12-16) momentum is not extreme. Last 1.2173, wk +0.6%, ~62% of 1m range.
2. NZD/CAD SELL: fade under live (46.0) and weekly (93.2) momentum; no current call (12.5); macro neutral (both Weak). Won last week. Last 0.7689, wk −0.4%, ~33%.
3. EUR/GBP SELL: current −37.4 (pos −47.5, mom −28.3); macro agrees. Last 0.8315, wk −0.7%, at 1m low.
4. EUR/USD SELL: current −35.4 (pos −67.2); macro agrees (Fed minutes hawkish). Won last week. Last 1.0544, wk −1.2%, at 1m low (4w −2.8%).
5. GBP/CAD SELL (lower confidence): fade under both momentum versions, but contested by current BUY 34.4 and macro disagrees (GBP Supportive, CAD Weak). Last 1.8334, wk +0.1%, ~5%.
Contested: GBP/AUD, GBP/CAD (current BUY, fade SELL); AUD/CHF, CAD/CHF (current SELL, fade BUY; both at their 1m highs). Under stale weekly momentum USD/CAD is contested too (current BUY, weekly fade SELL; lost last week as a SELL). Left out: gold, silver, WTI current calls.
Key events (UK time, from macro notes; no calendar feed): Tue 5 Jan CH CPI 07:30, FR/DE CPI, US ISM manufacturing + JOLTS 15:00; Wed 6 Jan AU monthly CPI 00:30, EZ flash CPI 10:00; Fri 8 Jan EZ retail sales 10:00, **US and CA jobs 13:30**. No central bank decisions (next: BoJ 21–22 Jan, Fed and BoC 27 Jan). COT: delayed Wed 30 Dec report Mon 4 Jan; Mon 4 Jan report Wed 6 Jan; Wed 6 Jan report Fri 8 Jan.

**Recommendation:** no change yet; the standing one (feed the engine one report per week, the Wednesday one released Friday) still stands, and the holiday gap (no 23 Dec report, 30 Dec delayed) shows the twice-weekly feed also leaves the weekly series patchy. New watch item: fade + 4w price trend filter (beats the full fade list in 5 of 5 years but only by ~0.04%/call). Still checking: tracker (5 of 10 weeks), the new filter live, fade on USD pairs (OOS), calendar feed (4 weeks empty), news tilt (6 weeks missing).

### 2027-01-02 (later): LIVE CHANGE made at Blaze's request — one COT report per week
- Blaze approved the standing recommendation and asked for uniform history. Pushed to main (b720a18):
  - `src/cot.js`: cot_history.json keeps ONE report per calendar week: the Wednesday report (released Friday); a week with no Wednesday report (old Tuesday series, or holiday week 21 Dec whose 23 Dec report was never published) keeps its only report. Change fields from 14 Dec 2026 are recomputed as one-week changes vs the previous kept report. The newest week's Monday report is held in `data/cot_midweek.json`, never in the history.
  - Migration: Monday rows 2026-12-14 and 2026-12-28 removed from history (24 rows). Kept: …12-08 (Tue), 12-16 (Wed), 12-21 (Mon, the week's only report). backtest.json rebuilt (weekly rows only). Scorecard weeks 2026-12-14 and 2026-12-28 removed; 2026-12-16 and 2026-12-21 rebuilt from the weekly history (flagged rebuilt): 12-16 current 5/16, −0.20; fade 7/15, +0.05. 12-21 current 11/14, +0.46; fade 7/15, −0.09. Running: 47.2% / −0.07 (4,139 calls, 260 final weeks).
  - New `src/midweek.js` → docs/midweek.json: previews the Monday report as if it were the next weekly row and flags significant changes (a current call would flip, a new strong call |score| ≥ 50, or a market's net position moving ≥ 3× its typical weekly change). Week-to-week this would fire in ≤ ~1/3 of weeks. Scheduled check "COT mid-week report check" runs Thu and Fri 06:47 UK and pushes a notification only when significant.
  - Verified on the live run after the push (1409fba): history 12-01, 12-08, 12-16, 12-21; Monday 12-28 held; 192 checks passed. Next weekly report: the Wed 30 Dec positions, released Mon 4 Jan (delayed).
- Research consequences: the week ≥ 2026-12-14 exclusion in the test scripts is no longer needed once r1 lands (backtest rows are weekly again). The tracker's 2026-12-28 frozen week was removed. The hybrid trial is now moot (the live system is weekly); hybrid.js will show live = hybrid for future reports. Close it at the next review.

---

## 2027-01-02 (later): R&D project — Stretch Fade (Blaze's request: a strategy with a clearly higher win rate)
Scripts: research/rnd/features.js (dataset: 8,288 pair-weeks 2022-01-04 → 2026-12-16, 7,252 FX), ev.js, s1.js (single features), s2.js (combinations), s3.js (stress tests), s4.js (outside-research filters).
- Screen: every COT feature and price feature as follow/fade, IS thresholds. Almost everything that works is CONTRARIAN at 1 week. Inverting the current calls: 54%/+0.09 IS, 53%/+0.05 OOS, weekly 59%/58%, beats calls 4/5 years.
- Combined contrarian composites (score or mom + price stretch): 55–59% per call. Best was taking only the single most stretched pair per week (no shared currency): the whole family of 6 composites gave 53–61% in both halves.
- **Chosen on IS: Stretch Fade** = stretch = score/27.93 + 4w price move to release-day close/2.30; pick the FX pair with max |stretch| whose score and move agree in sign; trade against it, 1 week, scorecard timing. Friday-known price version: IS 60%/+0.25 (157 wks), OOS 63%/+0.21 (102 wks); years 52/60/68/65/60%, avg positive every year. Random 1/week: 200 runs median 50.2%, max 57.9%. z = 2.5 (IS), 2.6 (OOS). Cumulative +60.6% (sum of weekly %), max drawdown −7.0%, longest losing run 6, rolling 26-week win rate 46–81%.
  - Components alone weaker (score only 57/52%, price only 56/61%). Runner-up pick: 50% IS → one trade a week only. Gating by extra-large stretch: no better. Buys 62/65%, sells 59/60%. 2w hold 55/60% (+0.39/+0.23), 4w 56/58%.
  - Live build (src/rnd.js, scorecard outcome timing): IS 60.5%/+0.24 (157), OOS 61.2%/+0.20 (103). Last 13 weeks 7/13, −0.11; last 4 picks 1/4 (dollar rally).
- Outside research (web): Karnaukh (dollar 2 days before Fed decisions, expected hikes +0.20%, cuts −0.32%, Sharpe ~0.9 gross, 1994–2015) — needs fed funds futures data; Kremens (contrarian to hedge-fund flows after S&P falls >3%, 18 weeks) — needs equity data; Raza et al. (short-term FX momentum, 63 currencies) — contradicts our 28-pair reversal finding; FXStreet (crowded positioning continues 3 months) — consistent with positioning-alone being weak; Macrosynergy surprises (next-day, decays in a week) — too fast/no history; month-end rebalancing — no FX evidence found.
- s4: Stretch Fade against the 13-week trend: IS 60%/+0.17 (67), OOS 77%/+0.46 (35) — not better IS, watch. Low-volatility pairs 64/66% but 2/5 years. 26-week trend filter: tiny samples.
- Caveats: ~40 variants tried (multiple testing); before costs; one trade a week → slow live confirmation.
- R&D tab built on branch `rnd-tab` (not live): src/rnd.js → docs/rnd.json, docs/rnd-view.js, data/rnd_picks.json (frozen picks). Awaiting Blaze's approval to merge.
- 2027-01-02 (later): Karen Foo check (Blaze's request). Sources found were third-party summaries/marketing (forex.in.rs, TradersUnion, Shortform preview, a summit listing); no first-hand rulebook or track record; published rule sets contradict each other (H4/H1/M15 vs 1H/15M; 1.5R vs 1.8R minimum). Themes: sentiment + mean reversion, London session, 0.25–0.75% risk, partials at 1.5–2R. Testable on daily data (research/rnd/s5.js): RSI(14) confirmation on Stretch Fade: confirmed (30/70) IS 57%/+0.15 (83), OOS 61%/+0.26 (33); unconfirmed IS 64%/+0.35, OOS 62%/+0.20 → confirmation removes good trades, rejected. Standalone RSI fade 53/57%, negative 2022 and 2024, rejected. Intraday entries/partials untestable (closes only).
- 2027-01-02: R&D tab LIVE (Blaze approved). main 90ad6be; deploy succeeded (run after push, data commit 99d37b2). Karen Foo row removed from the tab at Blaze's request (log note kept). Picks from now on are recorded live in data/rnd_picks.json; all earlier weeks are flagged rebuilt.
