// 2026-12-05: "don't fade accelerating momentum" filter — robustness across thresholds, 2w, and complement.
const {R,ev,fmt,sg}=require('./lib.js');
const FX=r=>!/XAU|XAG|WTI|Brent/.test(r.pair);
const fade=r=>FX(r)&&Math.abs(r.mom)>40?-sg(r.mom):0;
for(const t of [20,30,40,50,60]){
 const bad=r=>{const f=fade(r);return f&&sg(r.acc)===-f&&Math.abs(r.acc)>t;};
 console.log(fmt(`EXCLUDED acc>${t}`,ev(r=>bad(r)?fade(r):0)));
 console.log(fmt(`fade KEPT (acc<=${t} or turning)`,ev(r=>bad(r)?0:fade(r))));
}
const bad40=r=>{const f=fade(r);return f&&sg(r.acc)===-f&&Math.abs(r.acc)>40;};
console.log(fmt('fade KEPT 2w',ev(r=>bad40(r)?0:fade(r),'r2',()=>true,2)));
console.log(fmt('fade KEPT 2w offset',ev(r=>bad40(r)?0:fade(r),'r2',r=>true,1)));
console.log(fmt('EXCLUDED 2w',ev(r=>bad40(r)?fade(r):0,'r2',()=>true,2)));
console.log(fmt('EXCLUDED follow-momentum 1w',ev(r=>bad40(r)?-fade(r):0)));
// by mom band within excluded
console.log(fmt('EXCL & |mom|>80',ev(r=>bad40(r)&&Math.abs(r.mom)>80?fade(r):0)));
console.log(fmt('EXCL & |mom|40-80',ev(r=>bad40(r)&&Math.abs(r.mom)<=80?fade(r):0)));
// head to head weekly: weeks where both kept and full lists exist
const wk={};for(const r of R){const f=fade(r);if(!f)continue;const w=wk[r.week]=wk[r.week]||{a:[],k:[]};w.a.push(f*r.r1);if(!bad40(r))w.k.push(f*r.r1);}
let better=0,worse=0,same=0;const Y={};for(const w in wk){const o=wk[w];if(!o.k.length)continue;const A=o.a.reduce((x,y)=>x+y)/o.a.length,K=o.k.reduce((x,y)=>x+y)/o.k.length;if(K>A+1e-9)better++;else if(K<A-1e-9)worse++;else same++;}
console.log('weeks where filtered avg > full avg:',better,'worse',worse,'same',same);
