// Components (score, pos, mom, acc) for the newest COT weeks, same functions as src/build.js. node research/comp.js
const path=require('path');const root=path.join(__dirname,'..');
const E=require(root+'/src/engine.js'), cot=require(root+'/src/cot.js');
const H=cot.loadHistories();const names=Object.keys(H);
const keys=H[names[0]].map(r=>r.dateKey).filter(k=>names.every(n=>H[n].some(r=>r.dateKey===k)));
const leg=c=>c==='USD'?'Dollar Index':c;const out={};
for(const wk of keys.slice(-(+process.argv[2]||2))){const m={};for(const n of names){const d=H[n];const i=d.findIndex(r=>r.dateKey===wk);m[n]=E.computeCOTMetricsAt(d,i);}
 out[wk]=E.PAIR_LIST.map(p=>{const r=E.scoreCOTPair(E.backtestComponent(m[leg(p[1])]),E.backtestComponent(m[leg(p[2])]));
  const f=x=>E.cotRound(x,1);return {pair:p[0],score:f(r.relativeScore),pos:f(r.positioningDivergence),mom:f(r.momentumDivergence),acc:f(r.accelerationDivergence)};});}
if(require.main===module)console.log(JSON.stringify(out));module.exports=out;
