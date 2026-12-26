// 2026-12-26 tests. node research/t9.js  (one row per week: weeks before 2026-12-14 only)
const L=require('./lib');const {ev,fmt,sg}=L;
const R=L.R.filter(r=>r.week<'2026-12-14');L.R.length=0;L.R.push(...R);
const FX=r=>!/XAU|XAG|WTI|Brent/.test(r.pair);
const cur=r=>Math.abs(r.score)>20?sg(r.score):0;
const fade=r=>FX(r)&&Math.abs(r.mom)>40?-sg(r.mom):0;
const fadeF=r=>FX(r)&&Math.abs(r.mom)>40&&!(sg(r.acc)==sg(r.mom)&&Math.abs(r.acc)>40)?-sg(r.mom):0;
console.log('r1 to',R.map(r=>r.week).sort().pop(),'weeks',new Set(R.map(r=>r.week)).size);
const P=(n,s,h,f)=>console.log(fmt(n,ev(s,h,f)));
P('current calls',cur);P('fade FX',fade);P('fade FX acc-filtered',fadeF);
P('fade excluded (acc>40 same)',r=>fade(r)&&!fadeF(r)?fade(r):0);
// 1. holiday weeks: COT date 15 Dec - 3 Jan (trading over Christmas / New Year)
const hol=r=>{const md=r.week.slice(5);return md>='12-15'||md<='01-03';};
console.log('holiday COT weeks:',[...new Set(R.filter(hol).map(r=>r.week))].join(' '));
P('current HOLIDAY weeks',cur,'r1',hol);P('fade HOLIDAY weeks',fade,'r1',hol);
P('current non-holiday',cur,'r1',r=>!hol(r));P('fade non-holiday',fade,'r1',r=>!hol(r));
// 2. fade: USD pairs vs crosses
const usd=r=>/USD/.test(r.pair);
P('fade USD pairs',fade,'r1',usd);P('fade crosses',fade,'r1',r=>!usd(r));
P('current USD pairs (FX)',cur,'r1',r=>usd(r)&&FX(r));P('current crosses',cur,'r1',r=>!usd(r)&&FX(r));
// 3. concentrate: only the top-N fades per week by |mom|
const byW={};for(const r of R)if(fade(r))(byW[r.week]=byW[r.week]||[]).push(r);
for(const N of [1,3,5]){const keep=new Set();for(const w in byW)byW[w].sort((a,b)=>Math.abs(b.mom)-Math.abs(a.mom)).slice(0,N).forEach(r=>keep.add(r.week+'|'+r.pair));
 P('fade top-'+N+' by |mom|',r=>keep.has(r.week+'|'+r.pair)?fade(r):0);}
// 4. one-sided fade weeks: all fade picks lean the same way on one currency (e.g. all JPY crosses) vs mixed
// measure: share of fade picks in the week whose direction is the same sign -> 'all SELL' weeks
const dirShare={};for(const w in byW){const d=byW[w].map(fade);dirShare[w]=Math.abs(d.reduce((a,b)=>a+b,0))/d.length;}
P('fade weeks all one direction (share=1)',fade,'r1',r=>dirShare[r.week]===1);P('fade weeks mixed direction',fade,'r1',r=>dirShare[r.week]<1);
// 5. fade with current call agreeing / opposing / none (refresh)
P('fade & current agree',r=>fade(r)&&cur(r)===fade(r)?fade(r):0);
P('fade vs current contested -> fade',r=>fade(r)&&cur(r)===-fade(r)?fade(r):0);
P('fade, no current call',r=>fade(r)&&!cur(r)?fade(r):0);
