// 2026-12-12 tests. node research/t7.js
const {R,ev,fmt,sg,weeks}=require('./lib');
const FX=r=>!/XAU|XAG|WTI|Brent/.test(r.pair);
const key={};R.forEach(r=>key[r.week+'|'+r.pair]=r);
// all backtest rows (incl. no r1) for previous-week lookups
const B=require('../docs/backtest.json').rows;const allW=[...new Set(B.map(r=>r.week))].sort();const bk={};B.forEach(r=>bk[r.week+'|'+r.pair]=r);
const prev=r=>{const i=allW.indexOf(r.week);return i>0?bk[allW[i-1]+'|'+r.pair]:null;};
const cur=r=>Math.abs(r.score)>20?sg(r.score):0;
const fade=r=>FX(r)&&Math.abs(r.mom)>40?-sg(r.mom):0;
const fadeF=r=>FX(r)&&Math.abs(r.mom)>40&&!(sg(r.acc)==sg(r.mom)&&Math.abs(r.acc)>40)?-sg(r.mom):0;
console.log('r1 to',R.map(r=>r.week).sort().pop(),'weeks',new Set(R.map(r=>r.week)).size);
const P=(n,s,h,f)=>console.log(fmt(n,ev(s,h,f)));
P('current calls',cur);P('fade FX',fade);P('fade FX acc-filtered',fadeF);
P('fade excluded (acc>40 same)',r=>fade(r)&&!fadeF(r)?fade(r):0);
P('fade |mom|>80',r=>FX(r)&&Math.abs(r.mom)>80?-sg(r.mom):0);
P('fade 2w',fade,'r2',undefined);
console.log(fmt('fade 2w non-overlap',ev(fade,'r2',()=>true,2)));
// NEW 1: fresh vs persistent extreme
P('fade FRESH (prev |mom|<=40)',r=>{const p=prev(r);return p&&Math.abs(p.mom)<=40?fade(r):0});
P('fade PERSIST (prev same side)',r=>{const p=prev(r);return p&&Math.abs(p.mom)>40&&sg(p.mom)==sg(r.mom)?fade(r):0});
// NEW 2: momentum still rising vs rolling over
P('fade mom rising (|mom|>|prev|)',r=>{const p=prev(r);return p&&Math.abs(r.mom)>Math.abs(p.mom)?fade(r):0});
P('fade mom rolling (|mom|<=|prev|)',r=>{const p=prev(r);return p&&Math.abs(r.mom)<=Math.abs(p.mom)?fade(r):0});
// NEW 3: saturated weeks (many fade picks) where |mom|>89
P('fade |mom|>89',r=>FX(r)&&Math.abs(r.mom)>89?-sg(r.mom):0);
// NEW 4: current calls after a big win week (did last week's current calls win >1%?) - mean reversion of the model's own luck
const wkAvg={};for(const w of weeks){const v=R.filter(r=>r.week==w&&cur(r)).map(r=>cur(r)*r.r1);wkAvg[w]=v.length?v.reduce((a,b)=>a+b,0)/v.length:null;}
const wkAvgF={};for(const w of weeks){const v=R.filter(r=>r.week==w&&fade(r)).map(r=>fade(r)*r.r1);wkAvgF[w]=v.length?v.reduce((a,b)=>a+b,0)/v.length:null;}
const prevW=w=>{const i=weeks.indexOf(w);return i>1?weeks[i-1]:null}; // note: prev week's r1 known only after Monday close -> lag 1 is just in time for Friday? r1 closes Monday after next. Use lag 2 to be safe.
const lag2=w=>{const i=weeks.indexOf(w);return i>2?weeks[i-2]:null};
P('current after cur big win (lag2 >+1%)',r=>{const p=lag2(r.week);return p&&wkAvg[p]>1?cur(r):0});
P('fade after cur big win (lag2 >+1%)',r=>{const p=lag2(r.week);return p&&wkAvg[p]>1?fade(r):0});
P('current after cur loss (lag2 <0)',r=>{const p=lag2(r.week);return p&&wkAvg[p]<0?cur(r):0});
P('fade after cur loss (lag2 <0)',r=>{const p=lag2(r.week);return p&&wkAvg[p]<0?fade(r):0});
// NEW 5: contested pairs (current & fade disagree) — which side
P('contested: follow fade',r=>cur(r)&&fade(r)&&cur(r)!=fade(r)?fade(r):0);
P('agree',r=>cur(r)&&fade(r)&&cur(r)==fade(r)?fade(r):0);
// NEW 6: current calls whose score is driven by mom vs by pos
P('current, |0.5pos|>|0.3mom|',r=>cur(r)&&Math.abs(.5*r.pos)>Math.abs(.3*r.mom)?cur(r):0);
P('current, |0.3mom|>=|0.5pos|',r=>cur(r)&&Math.abs(.5*r.pos)<=Math.abs(.3*r.mom)?cur(r):0);
