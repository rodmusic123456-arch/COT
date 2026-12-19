// 2026-12-19: COT went twice-weekly (Mon as-of -> Wed release, Wed as-of -> Fri release) from 16 Dec 2026.
// Compares live components for the newest report (all rows) with a "weekly-equivalent" version that drops the
// Monday 2026-12-14 row and recomputes changeNet vs the previous kept row. node research/comp2.js
const path=require('path');const root=path.join(__dirname,'..');
const E=require(root+'/src/engine.js'),cot=require(root+'/src/cot.js');
const H=cot.loadHistories();const names=Object.keys(H);const leg=c=>c==='USD'?'Dollar Index':c;
function comps(drop){const m={};for(const n of names){let d=H[n].filter(r=>!drop.includes(r.dateKey)).map(r=>({...r}));
 for(let i=1;i<d.length;i++){ if(drop.length && d[i].dateKey>'2026-12-08') d[i].changeNet=d[i].net-d[i-1].net; }
 m[n]=E.computeCOTMetricsAt(d,d.length-1);}
 const o={};for(const p of E.PAIR_LIST){const r=E.scoreCOTPair(E.backtestComponent(m[leg(p[1])]),E.backtestComponent(m[leg(p[2])]));
 const f=x=>E.cotRound(x,1);o[p[0]]={score:f(r.relativeScore),pos:f(r.positioningDivergence),mom:f(r.momentumDivergence),acc:f(r.accelerationDivergence)};}return o;}
const live=comps([]),wk=comps(['2026-12-14']);
module.exports={live,wk};
if(require.main===module){console.log('pair       live score/pos/mom/acc        weekly-equiv score/pos/mom/acc');
for(const p in live){const a=live[p],b=wk[p];console.log(p.padEnd(10),[a.score,a.pos,a.mom,a.acc].join('/').padEnd(28),[b.score,b.pos,b.mom,b.acc].join('/'));}}
