// Screen 5: Karen Foo-style mean-reversion confirmation (daily relative strength index, 14 days) on the Stretch Fade pick.
const {rows}=require('./features');const {ev,fmt,sg,beats}=require('./ev');const P=require('../../data/prices.json');const B=require('../../docs/backtest.json');
const R=rows.filter(r=>r.fx);const ent={};for(const x of B.rows)ent[x.week+'|'+x.pair]=x.entry;
const rsi=(c,i,n=14)=>{let g=0,l=0;for(let j=i-n+1;j<=i;j++){const d=c[j]-c[j-1];if(d>0)g+=d;else l-=d;}return l===0?100:100-100/(1+g/l);};
for(const r of R){const s=P[r.pair];const i=s.d.findIndex(d=>d>=ent[r.week+'|'+r.pair])-1;r.m4f=(s.c[i]/s.c[i-20]-1)*100;r.rsi=rsi(s.c,i);}
const cf=r=>-(r.score/27.93+r.m4f/2.30);const by={};for(const r of R)(by[r.week]=by[r.week]||[]).push(r);const A=new Map();
for(const w in by){const c=by[w].filter(r=>sg(r.score)===sg(r.m4f)).sort((a,b)=>Math.abs(cf(b))-Math.abs(cf(a)))[0];if(c)A.set(c,sg(cf(c)));}
const a=r=>A.get(r)||0;const base=ev(R,a);const show=(n,o)=>console.log(fmt(n,o)+`  beats chosen ${beats(o,base)}/5`);
console.log(fmt('CHOSEN Stretch Fade',base));
const conf=(r,lo,hi)=>a(r)<0?r.rsi>=hi:r.rsi<=lo;
for(const [lo,hi] of [[30,70],[35,65],[40,60]]){show(`confirmed: RSI ${a=>0}<=${lo} for buys / >=${hi} for sells`.replace('a=>0',''),ev(R,r=>a(r)&&conf(r,lo,hi)?a(r):0));show(`  not confirmed (${lo}/${hi})`,ev(R,r=>a(r)&&!conf(r,lo,hi)?a(r):0));}
// standalone daily RSI mean reversion on all FX pairs, weekly hold
show('standalone: fade RSI extremes (<=30 buy, >=70 sell), all pairs',ev(R,r=>r.rsi<=30?1:r.rsi>=70?-1:0));
