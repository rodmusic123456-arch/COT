// Screen 2: combining the contrarian signals. Weights and thresholds set on in-sample (2022-24) only.
const {rows}=require('./features');const {ev,fmt,sg,beats}=require('./ev');
const R=rows.filter(r=>r.fx);const IS=R.filter(r=>r.y<'2025');
const sd=f=>{const v=IS.map(r=>r[f]);const m=v.reduce((a,b)=>a+b,0)/v.length;return Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/v.length);};
const S={};for(const f of ['score','pos','mom','ma','m4','m13','dpos'])S[f]=sd(f);
const base=ev(R,r=>Math.abs(r.score)>20?sg(r.score):0), fade=ev(R,r=>Math.abs(r.mom)>40?-sg(r.mom):0);
const show=(n,o)=>console.log(fmt(n,o)+`  beats calls ${beats(o,base)}/5, fade ${beats(o,fade)}/5`);
show('baseline current calls',base);show('baseline fade',fade);
show('INVERT current calls (|score|>20)',ev(R,r=>Math.abs(r.score)>20?-sg(r.score):0));
const combos={ 'mom+ma':r=>-(r.mom/S.mom+r.ma/S.ma), 'score+ma':r=>-(r.score/S.score+r.ma/S.ma), 'mom+pos+ma':r=>-(r.mom/S.mom+r.pos/S.pos+r.ma/S.ma),
 'mom+m4':r=>-(r.mom/S.mom+r.m4/S.m4), 'score+m4':r=>-(r.score/S.score+r.m4/S.m4), 'mom+pos+ma+m4':r=>-(r.mom/S.mom+r.pos/S.pos+r.ma/S.ma+r.m4/S.m4) };
for(const [nm,f] of Object.entries(combos)){const v=IS.map(r=>Math.abs(f(r))).sort((a,b)=>a-b);
 for(const p of [0.5,0.8,0.9,0.95]){const t=v[Math.floor(p*v.length)];R.forEach(r=>r._c=f(r));show(`${nm} top ${Math.round(100-p*100)}% (|c|>${t.toFixed(2)})`,ev(R,r=>Math.abs(r._c)>t?sg(r._c):0));}}
// top-N per week by composite strength, one trade per currency (no shared legs)
for(const [nm,f] of Object.entries(combos))for(const N of [1,2,3]){const by={};for(const r of R)(by[r.week]=by[r.week]||[]).push(r);const keep=new Set();
 for(const w in by){const used=new Set();by[w].sort((a,b)=>Math.abs(f(b))-Math.abs(f(a)));let k=0;for(const r of by[w]){if(k>=N)break;const [a,b]=r.pair.split('/');if(used.has(a)||used.has(b))continue;used.add(a);used.add(b);keep.add(r);k++;}}
 show(`${nm} best ${N}/week, no shared currency`,ev(R,r=>keep.has(r)?sg(f(r)):0));}
