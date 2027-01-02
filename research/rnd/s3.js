// Stress tests for the chosen rule: "fade the week's most stretched pair" (COT score + 4-week price move), one trade per week.
const {rows}=require('./features');const {ev,fmt,sg,beats}=require('./ev');const P=require('../../data/prices.json');
const R=rows.filter(r=>r.fx);const IS=R.filter(r=>r.y<'2025');
// Friday-known version: 4-week move to the last close BEFORE entry (the release-day close), so the pick is known at the weekend.
for(const r of R){const s=P[r.pair];const i=s.d.findIndex(d=>d>=r.entryD||d>=rowsEntry(r));r.m4f=(s.c[i-1]/s.c[i-21]-1)*100;}
function rowsEntry(r){return r._e||(r._e=require('../../docs/backtest.json').rows.find(x=>x.week===r.week&&x.pair===r.pair).entry);}
const sd=f=>{const v=IS.map(r=>r[f]);const m=v.reduce((a,b)=>a+b,0)/v.length;return Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/v.length);};
const S={score:sd('score'),m4:sd('m4'),m4f:sd('m4f'),mom:sd('mom')};console.log('IS sd',JSON.stringify(S));
const base=ev(R,r=>Math.abs(r.score)>20?sg(r.score):0);
function pick(f,N=1,gate=0){const by={};for(const r of R)(by[r.week]=by[r.week]||[]).push(r);const keep=new Map();
 for(const w in by){const used=new Set();by[w].sort((a,b)=>Math.abs(f(b))-Math.abs(f(a)));let k=0;for(const r of by[w]){if(k>=N)break;if(Math.abs(f(r))<gate)break;const [a,b]=r.pair.split('/');if(used.has(a)||used.has(b))continue;used.add(a);used.add(b);keep.set(r,sg(f(r)));k++;}}
 return r=>keep.get(r)||0;}
const c=r=>-(r.score/S.score+r.m4/S.m4), cf=r=>-(r.score/S.score+r.m4f/S.m4f);
const show=(n,o)=>console.log(fmt(n,o)+`  beats calls ${beats(o,base)}/5`);
show('A  score+m4 best 1 (entry-day price)',ev(R,pick(c)));
const A=pick(cf);show('B  score+m4 best 1 (FRIDAY-known price)',ev(R,A));
show('B  2-week hold (every other week)',ev(R.filter((r,i)=>true),A,'r2'));
show('B  4-week hold',ev(R,A,'r4'));
show('B  best 2/week Friday-known',ev(R,pick(cf,2)));
// gate: only trade when the week's best composite is above the in-sample median of weekly maxima
const mx={};for(const r of IS){const v=Math.abs(cf(r));if(!mx[r.week]||v>mx[r.week])mx[r.week]=v;}const med=Object.values(mx).sort((a,b)=>a-b)[Math.floor(Object.keys(mx).length/2)];
show(`B  gated: only if strength > ${med.toFixed(2)} (IS median)`,ev(R,pick(cf,1,med)));
// buys vs sells, USD pairs vs crosses
show('B  buys only',ev(R,r=>A(r)>0?1:0));show('B  sells only',ev(R,r=>A(r)<0?-1:0));
show('B  when pick is a USD pair',ev(R,r=>/USD/.test(r.pair)?A(r):0));show('B  when pick is a cross',ev(R,r=>!/USD/.test(r.pair)?A(r):0));
// same pick but FOLLOWED (sanity: should be the mirror)
show('B  mirror (follow instead of fade)',ev(R,r=>-A(r)));
// random baseline: pick a random pair per week, random direction, 200 runs
let hs=[];for(let k=0;k<200;k++){const by={};for(const r of R)(by[r.week]=by[r.week]||[]).push(r);let h=0,n=0;for(const w in by){const r=by[w][Math.floor(Math.random()*by[w].length)];const d=(Math.random()<.5?1:-1)*r.r1;n++;if(d>0)h++;}hs.push(h/n);}
hs.sort();console.log('random 1/week: median',(100*hs[100]).toFixed(1)+'%','95th pct',(100*hs[190]).toFixed(1)+'%','max',(100*hs[199]).toFixed(1)+'%');
// drawdown-ish: worst 13-week and 26-week win rate, longest losing streak, cumulative move
const ws=[...new Set(R.map(r=>r.week))].sort();const res=ws.map(w=>{const r=R.find(x=>x.week===w&&A(x));return r?A(r)*r.r1:null;}).filter(x=>x!=null);
let st=0,mst=0,cum=0,peak=0,dd=0;for(const x of res){st=x>0?0:st+1;mst=Math.max(mst,st);cum+=x;peak=Math.max(peak,cum);dd=Math.min(dd,cum-peak);}
const roll=n=>{let mn=1,mxx=0;for(let i=n;i<=res.length;i++){const s=res.slice(i-n,i);const h=s.filter(x=>x>0).length/n;mn=Math.min(mn,h);mxx=Math.max(mxx,h);}return `${(100*mn).toFixed(0)}%..${(100*mxx).toFixed(0)}%`;};
console.log('weeks',res.length,'cum move %',cum.toFixed(1),'max drawdown %',dd.toFixed(1),'longest losing streak',mst,'rolling 13w win range',roll(13),'26w',roll(26));
// binomial z
for(const k of ['IS','OOS']){const o=ev(R,A)[k];const p=o.h/o.n;console.log(k,'z =',((p-.5)/Math.sqrt(.25/o.n)).toFixed(2));}
show('B-only-COT: best 1 by score alone',ev(R,pick(r=>-r.score)));
show('B-only-price: best 1 by 4w move alone',ev(R,pick(r=>-r.m4f)));
show('B with momentum instead of score',ev(R,pick(r=>-(r.mom/S.mom+r.m4f/S.m4f))));
// pick must have COT and price stretched the SAME way (both point to the fade)?
show('B only when COT and price agree in sign',ev(R,r=>{const a=A(r);return a&&sg(-r.score)===sg(-r.m4f)?a:0;}));
show('B when they disagree',ev(R,r=>{const a=A(r);return a&&sg(-r.score)!==sg(-r.m4f)?a:0;}));
// runner-up (2nd pick, no shared currency) alone
const B2=pick(cf,2);show('runner-up (2nd pick) alone',ev(R,r=>B2(r)&&!A(r)?B2(r):0));
