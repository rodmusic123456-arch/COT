// Evaluation: hit rate and average directional move, by year, in-sample (2022-24) and out-of-sample (2025-26),
// plus one vote per week. sig(row) -> +1 / -1 / 0. h = 'r1' | 'r2' | 'r4'.
const sg=x=>x>0?1:x<0?-1:0;
function ev(rows,sig,h='r1'){const o={};const add=(k,d)=>{const x=o[k]=o[k]||{n:0,h:0,m:0};x.n++;x.m+=d;if(d>0)x.h++;};const wk={};
 for(const r of rows){if(r[h]==null)continue;const s=sig(r);if(!s)continue;const d=s*r[h];add(r.y,d);add('ALL',d);add(r.y<'2025'?'IS':'OOS',d);(wk[r.week]=wk[r.week]||[]).push(d);}
 for(const w in wk){const m=wk[w].reduce((a,b)=>a+b,0)/wk[w].length;for(const k of [w.slice(0,4),'ALL',w<'2025'?'IS':'OOS']){const x=o[k];x.wn=(x.wn||0)+1;if(m>0)x.wh=(x.wh||0)+1;}}
 return o;}
const Y=['2022','2023','2024','2025','2026'];
function fmt(name,o){const f=k=>{const x=o[k];return x?`${(100*x.h/x.n).toFixed(0)}%/${x.m/x.n>=0?'+':''}${(x.m/x.n).toFixed(2)}(${x.n})`:'-'};
 const w=k=>o[k]&&o[k].wn?`${(100*o[k].wh/o[k].wn).toFixed(0)}%/${o[k].wn}`:'-';
 return name.padEnd(40)+' IS '+f('IS').padEnd(18)+' OOS '+f('OOS').padEnd(18)+' wkIS '+w('IS').padEnd(8)+' wkOOS '+w('OOS').padEnd(8)+' | '+Y.map(y=>y.slice(2)+':'+(o[y]?`${(100*o[y].h/o[y].n).toFixed(0)}/${(o[y].m/o[y].n).toFixed(2)}`:'-')).join(' ');}
function beats(o,b){let n=0;for(const y of Y)if(o[y]&&b[y]&&o[y].m/o[y].n>b[y].m/b[y].n&&o[y].h/o[y].n>b[y].h/b[y].n)n++;return n;}
module.exports={ev,fmt,sg,Y,beats};
