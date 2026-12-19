// 2026-12-19: proxy for the twice-weekly COT change. The live engine's momentum = net - avg(last 4 rows).
// With twice-weekly rows that window shrinks to ~1.5 weeks. Proxy on weekly history: window K=2 (net - avg of last 2 weeks).
// Recompute pair score/mom for every week, join to backtest.json forward returns, compare rules. node research/t8.js
const path=require('path'),fs=require('fs');const root=path.join(__dirname,'..');
function loadE(K){let src=fs.readFileSync(root+'/src/engine.js','utf8');
 src=src.replace('const start = Math.max(0, i - 3);','const start = Math.max(0, i - '+(K-1)+');').replace('for (let i = 3; i <= index; i++) {\n    momentumHistory','for (let i = '+(K-1)+'; i <= index; i++) {\n    momentumHistory');
 const f=path.join(__dirname,'_engK'+K+'.js');fs.writeFileSync(f,src);delete require.cache[f];return require(f);}
const cot=require(root+'/src/cot.js');const H0=cot.loadHistories();
const B=require(root+'/docs/backtest.json').rows.filter(r=>r.r1!==''&&r.r1!=null&&r.week<'2026-12-14');
const key={};B.forEach(r=>key[r.week+'|'+r.pair]=r);const weeks=[...new Set(B.map(r=>r.week))].sort();
function build(K){const E=loadE(K);const names=Object.keys(H0);const leg=c=>c==='USD'?'Dollar Index':c;const out=[];
 const idx={};for(const n of names){idx[n]={};H0[n].forEach((r,i)=>idx[n][r.dateKey]=i);}
 for(const wk of weeks){const m={};let ok=true;for(const n of names){const i=idx[n][wk];if(i==null){ok=false;break;}m[n]=E.computeCOTMetricsAt(H0[n],i);}if(!ok)continue;
  for(const p of E.PAIR_LIST){const b=key[wk+'|'+p[0]];if(!b)continue;const r=E.scoreCOTPair(E.backtestComponent(m[leg(p[1])]),E.backtestComponent(m[leg(p[2])]));
   out.push({week:wk,y:wk.slice(0,4),pair:p[0],score:r.relativeScore,mom:r.momentumDivergence,pos:r.positioningDivergence,r1:+b.r1,r2:b.r2===''?null:+b.r2,bscore:b.score,bmom:b.mom});}}
 return out;}
const C=/XAU|XAG|WTI|Brent/;
function ev(rows,sig,h='r1'){const o={};const wk={};const add=(k,d)=>{const x=o[k]=o[k]||{n:0,h:0,m:0};x.n++;x.m+=d;if(d>0)x.h++;};
 for(const r of rows){if(r[h]==null)continue;const s=sig(r);if(!s)continue;const d=s*r[h];add(r.y,d);add(r.y<'2025'?'IS':'OOS',d);add('ALL',d);(wk[r.week]=wk[r.week]||[]).push(d);}
 const W={};for(const w in wk){const m=wk[w].reduce((a,b)=>a+b,0);for(const k of ['ALL',w<'2025'?'IS':'OOS']){W[k]=W[k]||[0,0];W[k][1]++;if(m>0)W[k][0]++;}}
 return ['2022','2023','2024','2025','2026','IS','OOS','ALL'].map(k=>o[k]?`${k}:${(100*o[k].h/o[k].n).toFixed(0)}%/${(o[k].m/o[k].n>=0?'+':'')}${(o[k].m/o[k].n).toFixed(2)}(${o[k].n})`:k+':-').join(' ')+`  wk:${W.ALL?(100*W.ALL[0]/W.ALL[1]).toFixed(0)+'%/'+W.ALL[1]:''} wkOOS:${W.OOS?(100*W.OOS[0]/W.OOS[1]).toFixed(0)+'%/'+W.OOS[1]:''}`;}
const sg=x=>x>0?1:x<0?-1:0;
for(const K of [4,2]){const R=build(K);
 if(K===4){let mx=0;for(const r of R)mx=Math.max(mx,Math.abs(r.score-r.bscore),Math.abs(r.mom-r.bmom));console.log('K=4 sanity, max diff vs backtest.json:',mx.toFixed(2));}
 const ms=R.map(r=>Math.abs(r.mom)).sort((a,b)=>a-b);console.log(`\nK=${K}  |mom| median ${ms[ms.length>>1].toFixed(1)}, share >40: ${(100*ms.filter(x=>x>40).length/ms.length).toFixed(0)}%`);
 console.log('current |score|>20   ',ev(R,r=>Math.abs(r.score)>20?sg(r.score):0));
 console.log('fade FX |mom|>40 1w  ',ev(R,r=>!C.test(r.pair)&&Math.abs(r.mom)>40?-sg(r.mom):0));
 console.log('fade FX |mom|>40 2w  ',ev(R.filter(r=>weeks.indexOf(r.week)%2==0),r=>!C.test(r.pair)&&Math.abs(r.mom)>40?-sg(r.mom):0,'r2'));
 console.log('fade FX |mom|>60 1w  ',ev(R,r=>!C.test(r.pair)&&Math.abs(r.mom)>60?-sg(r.mom):0));
 console.log('follow pos |pos|>40  ',ev(R,r=>!C.test(r.pair)&&Math.abs(r.pos)>40?sg(r.pos):0));
}
