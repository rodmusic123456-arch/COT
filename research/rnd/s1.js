// Screen 1: every single feature as a contrarian or trend rule, FX pairs, thresholds by in-sample quantiles.
const {rows}=require('./features');const {ev,fmt,sg}=require('./ev');
const R=rows.filter(r=>r.fx);const IS=R.filter(r=>r.y<'2025');
const q=(f,p)=>{const v=IS.map(r=>Math.abs(r[f])).sort((a,b)=>a-b);return v[Math.floor(p*v.length)];};
console.log(fmt('baseline current calls',ev(R,r=>Math.abs(r.score)>20?sg(r.score):0)));
console.log(fmt('baseline fade |mom|>40',ev(R,r=>Math.abs(r.mom)>40?-sg(r.mom):0)));
for(const f of ['score','pos','mom','acc','m1','m4','m13','ma','dmom','dpos','dscore'])for(const p of [0,0.5,0.8]){const t=q(f,p);
 const o=ev(IS,r=>Math.abs(r[f])>t?sg(r[f]):0);const dir=o.ALL.m>0?1:-1; // choose direction on IS only
 console.log(fmt(`${dir>0?'follow':'fade  '} ${f} |x|>${t.toFixed(1)} (top ${100-p*100}%)`,ev(R,r=>Math.abs(r[f])>t?dir*sg(r[f]):0)));}
