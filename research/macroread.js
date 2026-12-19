// Evaluates the dashboard's macroRead() for each currency in node (copies docs/macro-view.js functions). node research/macroread.js
const fs=require('fs'),path=require('path');const root=path.join(__dirname,'..');
const MJ=JSON.parse(fs.readFileSync(root+'/docs/macro.json','utf8'));
const src=fs.readFileSync(root+'/docs/macro-view.js','utf8');
const pick=(name)=>{const i=src.indexOf('function '+name+'(');let d=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]=='{')d++;if(src[k]=='}'){d--;if(!d)return src.slice(i,k+1);}}};
const pre=`const M=()=>MJ;const NOTES=()=>MJ.notes||{};const CB=c=>(NOTES().cb||{})[c]||{};const nowS=()=>Date.now()/1000;
const mn=s=>{if(s===undefined||s===null||s==='')return null;const m=String(s).replace(/[<>,]/g,'').match(/-?\\d+(\\.\\d+)?/);return m?+m[0]:null;};
const sg=(v,dp)=>v===null||v===undefined||!isFinite(v)?'-':(v>0?'+':v<0?'-':'')+Math.abs(v).toFixed(dp===undefined?0:dp);
const fT=t=>new Date(t*1000).toISOString().slice(0,10);const ccyData=c=>(M()&&M().ccy[c])||null;const indOf=(c,re)=>((ccyData(c)||{}).inds||[]).find(i=>re.test(i.label));
const lastOf=i=>i&&i.rows.length?mn(i.rows[i.rows.length-1][1]):null;`;
const body=pre+['rate','stance','inflation','jobs','growth','surprise','macroRead'].map(pick).join('\n')+
`;const out={};for(const c of ['USD','EUR','GBP','JPY','CHF','CAD','AUD','NZD']){out[c]={read:macroRead(c).t,stance:stance(c).t,surp:surprise(c).t,jobs:jobs(c).t,growth:growth(c).t};}return out;`;
const out=new Function('MJ',body)(MJ);module.exports=out;if(require.main===module)for(const c in out)console.log(c.padEnd(4),Object.values(out[c]).join(' | '));
