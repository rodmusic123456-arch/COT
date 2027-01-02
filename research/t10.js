// 2027-01-02 tests. node research/t10.js  (weekly rows only: weeks before 2026-12-14)
// Price-context filters from data/prices.json (daily closes since 2020): 4-week price move into entry and
// position of the entry close in its prior 1-month (21 trading day) close range.
const L=require('./lib');const {ev,fmt,sg}=L;
const P=require('../data/prices.json');
const R=L.R.filter(r=>r.week<'2026-12-14');L.R.length=0;L.R.push(...R);
const FX=r=>!/XAU|XAG|WTI|Brent/.test(r.pair);
const cur=r=>Math.abs(r.score)>20?sg(r.score):0;
const fade=r=>FX(r)&&Math.abs(r.mom)>40?-sg(r.mom):0;
let miss=0;
for(const r of R){const s=P[r.pair];if(!s){r.ctx=null;miss++;continue;}const i=s.d.findIndex(d=>d>=r.entry);if(i<21){r.ctx=null;miss++;continue;}
 const c=s.c, w=c.slice(i-21,i+1), hi=Math.max(...w), lo=Math.min(...w);
 r.m4=(c[i]/c[i-20]-1)*100; r.m1=(c[i]/c[i-5]-1)*100; r.rp=hi>lo?(c[i]-lo)/(hi-lo):0.5; r.ctx=1;}
console.log('rows',R.length,'no price ctx',miss,'r1 to',R.map(r=>r.week).sort().pop());
const Pn=(n,s,f)=>console.log(fmt(n,ev(s,'r1',r=>r.ctx&&(!f||f(r)))));
Pn('current (ctx rows)',cur);Pn('fade (ctx rows)',fade);
// A. trend agreement: prior 4-week move in the trade's direction
for(const [nm,sig] of [['current',cur],['fade',fade]]){
 Pn(nm+' 4w price WITH trade',sig,r=>sg(r.m4)===sig(r));
 Pn(nm+' 4w price AGAINST trade',sig,r=>sg(r.m4)===-sig(r));
 // B. range position: 'cheap' = buy in bottom third / sell in top third of the 1m range
 const rel=r=>sig(r)>0?r.rp:1-r.rp; // 0 = at the favourable extreme (buy at low / sell at high)
 Pn(nm+' entering at 1m extreme (rel<.33)',sig,r=>rel(r)<1/3);
 Pn(nm+' mid range',sig,r=>rel(r)>=1/3&&rel(r)<=2/3);
 Pn(nm+' chasing (rel>.67)',sig,r=>rel(r)>2/3);
}
// C. fade with the last week's price (1w) against momentum (earlier finding, refreshed)
Pn('fade, 1w price already against mom',fade,r=>sg(r.m1)===fade(r));
Pn('fade, 1w price with mom',fade,r=>sg(r.m1)===-fade(r));
// D. fade USD pairs vs crosses (watch item refresh)
Pn('fade USD pairs',fade,r=>/USD/.test(r.pair));Pn('fade crosses',fade,r=>!/USD/.test(r.pair));
// E. 2-week hold baseline refresh, both offsets
for(const off of [0,1]){const o=ev(fade,'r2',r=>L.weeks.indexOf(r.week)%2===off);console.log(fmt('fade 2w offset '+off,o));}
// F. follow-ups on the 4w price filter for the fade
Pn('fade, 4w with mom & 1w against mom',fade,r=>sg(r.m4)===-fade(r)&&sg(r.m1)===fade(r));
Pn('fade, 4w with mom & 1w with mom',fade,r=>sg(r.m4)===-fade(r)&&sg(r.m1)===-fade(r));
Pn('fade, 4w with mom, |m4|>1%',fade,r=>sg(r.m4)===-fade(r)&&Math.abs(r.m4)>1);
// is it just price reversal? fade the 4w price move on ALL FX rows / on rows with |mom|<=40
const rev=r=>FX(r)&&r.m4?-sg(r.m4):0;
Pn('price-only: fade 4w move, all FX',rev);
Pn('price-only: fade 4w move, |mom|<=40',rev,r=>Math.abs(r.mom)<=40);
Pn('price-only: fade 4w move, |mom|>40',rev,r=>Math.abs(r.mom)>40);
// mom sign vs 4w price correlation
const xs=R.filter(r=>FX(r));const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;const mx=mean(xs.map(r=>r.mom)),my=mean(xs.map(r=>r.m4));
let sxy=0,sxx=0,syy=0;for(const r of xs){sxy+=(r.mom-mx)*(r.m4-my);sxx+=(r.mom-mx)**2;syy+=(r.m4-my)**2;}console.log('corr(mom, 4w price move) FX',(sxy/Math.sqrt(sxx*syy)).toFixed(2));
// G. same filter on the 2w hold
for(const off of [0,1]){console.log(fmt('fade 4w-with-mom 2w off '+off,ev(fade,'r2',r=>r.ctx&&sg(r.m4)===-fade(r)&&L.weeks.indexOf(r.week)%2===off)));}
// H. weekly head-to-head: filtered vs full fade list, weeks where both exist
const byw={};for(const r of R){const f=fade(r);if(!f)continue;const o=byw[r.week]=byw[r.week]||{a:[],b:[]};o.a.push(f*r.r1);if(sg(r.m4)===-f)o.b.push(f*r.r1);}
let better=0,worse=0,same=0;for(const w in byw){const o=byw[w];if(!o.b.length)continue;const a=mean(o.a),b=mean(o.b);if(b>a+1e-9)better++;else if(b<a-1e-9)worse++;else same++;}console.log('filtered vs full weekly avg: better',better,'worse',worse,'same',same);
