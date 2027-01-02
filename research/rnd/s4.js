// Screen 4 (ideas from outside research): longer-trend and volatility filters on the Stretch Fade pick.
const {rows}=require('./features');const {ev,fmt,sg,beats}=require('./ev');const P=require('../../data/prices.json');const B=require('../../docs/backtest.json');
const R=rows.filter(r=>r.fx);const ent={};for(const x of B.rows)ent[x.week+'|'+x.pair]=x.entry;
for(const r of R){const s=P[r.pair];const i=s.d.findIndex(d=>d>=ent[r.week+'|'+r.pair]);r.m4f=(s.c[i-1]/s.c[i-21]-1)*100;r.m26=(s.c[i-1]/s.c[i-131]-1)*100;r.m13f=(s.c[i-1]/s.c[i-66]-1)*100;}
const cf=r=>-(r.score/27.93+r.m4f/2.30);
const by={};for(const r of R)(by[r.week]=by[r.week]||[]).push(r);const A=new Map();
for(const w in by){const c=by[w].filter(r=>sg(r.score)===sg(r.m4f)).sort((a,b)=>Math.abs(cf(b))-Math.abs(cf(a)))[0];if(c)A.set(c,sg(cf(c)));}
const a=r=>A.get(r)||0;const base=ev(R,a);
const show=(n,o)=>console.log(fmt(n,o)+`  beats chosen ${beats(o,base)}/5`);
console.log(fmt('CHOSEN Stretch Fade',base));
show('fade AGAINST the 13-week trend (stretch is a counter-trend pullback)',ev(R,r=>a(r)&&sg(r.m13f-r.m4f)===a(r)?a(r):0));
show('fade WITH the 13-week trend',ev(R,r=>a(r)&&sg(r.m13f-r.m4f)!==a(r)?a(r):0));
show('26-week trend agrees with the fade direction',ev(R,r=>a(r)&&sg(r.m26)===a(r)?a(r):0));
show('26-week trend against the fade direction',ev(R,r=>a(r)&&sg(r.m26)===-a(r)?a(r):0));
const vq=R.filter(r=>r.y<'2025').map(r=>r.vol).sort((x,y)=>x-y);const vm=vq[Math.floor(vq.length/2)];
show('pick in a high-volatility pair (above 2022-24 median)',ev(R,r=>a(r)&&r.vol>vm?a(r):0));
show('pick in a low-volatility pair',ev(R,r=>a(r)&&r.vol<=vm?a(r):0));
