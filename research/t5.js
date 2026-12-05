// 2026-12-05: fade filtered by positioning / acceleration agreement, crowded-week check, watch-item updates.
const {R,ev,fmt,sg}=require('./lib.js');
const FX=r=>!/XAU|XAG|WTI|Brent/.test(r.pair);
const cur=r=>Math.abs(r.score)>20?sg(r.score):0;
const fade=r=>FX(r)&&Math.abs(r.mom)>40?-sg(r.mom):0;
console.log('last week with r1:',[...new Set(R.map(r=>r.week))].sort().at(-1), 'rows',R.length);
console.log(fmt('current 1w',ev(cur)));
console.log(fmt('fade 1w',ev(fade)));
console.log(fmt('fade 2w (non-overlap)',ev(fade,'r2',()=>true,2)));
// positioning agreement: fade direction == sign(pos)
console.log(fmt('fade, pos agrees',ev(r=>{const f=fade(r);return f&&sg(r.pos)===f?f:0;})));
console.log(fmt('fade, pos against',ev(r=>{const f=fade(r);return f&&sg(r.pos)===-f?f:0;})));
console.log(fmt('fade, pos agrees |pos|>40',ev(r=>{const f=fade(r);return f&&sg(r.pos)===f&&Math.abs(r.pos)>40?f:0;})));
console.log(fmt('fade, pos agrees 2w',ev(r=>{const f=fade(r);return f&&sg(r.pos)===f?f:0;},'r2',()=>true,2)));
// acceleration: momentum still accelerating (acc same sign as mom) vs turning
console.log(fmt('fade, acc same sign as mom',ev(r=>{const f=fade(r);return f&&sg(r.acc)===-f?f:0;})));
console.log(fmt('fade, acc turning',ev(r=>{const f=fade(r);return f&&sg(r.acc)===f?f:0;})));
console.log(fmt('fade, acc same & |acc|>40',ev(r=>{const f=fade(r);return f&&sg(r.acc)===-f&&Math.abs(r.acc)>40?f:0;})));
// crowded weeks: number of FX fade picks that week
const cnt={};for(const r of R)if(fade(r))cnt[r.week]=(cnt[r.week]||0)+1;
console.log(fmt('fade, week has <=6 picks',ev(fade,'r1',r=>cnt[r.week]<=6)));
console.log(fmt('fade, week has 7-11 picks',ev(fade,'r1',r=>cnt[r.week]>6&&cnt[r.week]<12)));
console.log(fmt('fade, week has >=12 picks',ev(fade,'r1',r=>cnt[r.week]>=12)));
// current calls when few calls that week
const cc={};for(const r of R)if(cur(r))cc[r.week]=(cc[r.week]||0)+1;
console.log(fmt('current, week has <=8 calls',ev(cur,'r1',r=>cc[r.week]<=8)));
console.log(fmt('current, week has >8 calls',ev(cur,'r1',r=>cc[r.week]>8)));
// CAD-theme check for this week's calls: current calls involving CAD
console.log(fmt('current calls with CAD leg',ev(r=>/CAD/.test(r.pair)?cur(r):0)));
// watch items
console.log(fmt('metals fade',ev(r=>/XAU|XAG/.test(r.pair)&&Math.abs(r.mom)>40?-sg(r.mom):0)));
console.log(fmt('oil fade',ev(r=>/WTI|Brent/.test(r.pair)&&Math.abs(r.mom)>40?-sg(r.mom):0)));
console.log(fmt('fade |mom|>80',ev(r=>FX(r)&&Math.abs(r.mom)>80?-sg(r.mom):0)));
console.log(fmt('current commodities',ev(r=>!FX(r)?cur(r):0)));
console.log(fmt('current oil',ev(r=>/WTI|Brent/.test(r.pair)?cur(r):0)));
console.log(fmt('current gold',ev(r=>/XAU/.test(r.pair)?cur(r):0)));
// recent windows
const ws=[...new Set(R.map(r=>r.week))].sort();
for(const n of [8,13,26,52]){const cut=ws[ws.length-n];const f=r=>r.week>=cut;
 const a=ev(cur,'r1',f).ALL,b=ev(fade,'r1',f).ALL;
 console.log(`last ${n}w: current ${(100*a.h/a.n).toFixed(0)}%/${(a.m/a.n).toFixed(2)} wk ${a.wh}/${a.wn} | fade ${(100*b.h/b.n).toFixed(0)}%/${(b.m/b.n).toFixed(2)} wk ${b.wh}/${b.wn}`);}
