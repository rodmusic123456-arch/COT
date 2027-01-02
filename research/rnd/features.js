// R&D dataset: one row per pair per weekly COT report (backtest.json) + price features at entry (data/prices.json).
// No look-ahead: all price features use closes up to and including the entry close.
const B=require('../../docs/backtest.json');const P=require('../../data/prices.json');
const FX=p=>!/XAU|XAG|WTI|Brent/.test(p);
const rows=[];const byPW={};
for(const r of B.rows){if(r.r1===''||r.r1==null)continue;const s=P[r.pair];if(!s)continue;const i=s.d.findIndex(d=>d>=r.entry);if(i<70)continue;
 const c=s.c;const ret=k=>(c[i]/c[i-k]-1)*100;
 const dr=[];for(let j=i-19;j<=i;j++)dr.push(Math.log(c[j]/c[j-1]));const m=dr.reduce((a,b)=>a+b,0)/20;const vol=Math.sqrt(dr.reduce((a,b)=>a+(b-m)**2,0)/19)*100;
 const w=c.slice(i-21,i+1),hi=Math.max(...w),lo=Math.min(...w);
 let ma50=0;for(let j=i-49;j<=i;j++)ma50+=c[j];ma50/=50;
 const o={week:r.week,pair:r.pair,y:r.week.slice(0,4),fx:FX(r.pair),score:+r.score,pos:+r.pos,mom:+r.mom,acc:+r.acc,r1:+r.r1,r2:r.r2===''?null:+r.r2,r4:r.r4===''?null:+r.r4,
  m1:ret(5),m4:ret(20),m13:ret(65),vol,rp:hi>lo?(c[i]-lo)/(hi-lo):.5,ma:(c[i]/ma50-1)*100/vol};
 rows.push(o);byPW[r.pair+'|'+r.week]=o;}
// previous-week COT values for changes
const weeks=[...new Set(rows.map(r=>r.week))].sort();const wi={};weeks.forEach((w,i)=>wi[w]=i);
for(const r of rows){const p=byPW[r.pair+'|'+weeks[wi[r.week]-1]];r.dmom=p?r.mom-p.mom:0;r.dpos=p?r.pos-p.pos:0;r.dscore=p?r.score-p.score:0;r.ppos=p?p.pos:r.pos;}
module.exports={rows,weeks,wi};
if(require.main===module){console.log(rows.length,'rows',weeks[0],'->',weeks[weeks.length-1],'FX',rows.filter(r=>r.fx).length);}
