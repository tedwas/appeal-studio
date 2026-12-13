import {inSalesRange} from './assessment-period.js';
export const fields=['address','price','date','distance','living','lot','beds','full','half','water','type','condition','transaction','source','notes'];
export const weights={living:30,lot:20,beds:10,baths:10,water:15,type:10,condition:5};
export const present=v=>v!==''&&v!==null&&v!==undefined;
export function validDate(v){return /^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v}
export function totalBaths(record){
 if(present(record.full)||present(record.half))return present(record.full)&&present(record.half)?Number(record.full)+Number(record.half):null;
 const raw=record.raw?.dwelling;const v=record.totalBaths??(Array.isArray(raw)&&raw.length===1?raw[0].bathrooms:null);
 return present(v)&&Number.isFinite(Number(v))&&Number(v)>=0?Number(v):null;
}
export function rank(sales,p,radius=2){return sales.map((s,index)=>{
 let earned=0,known=0;const missing=[],breakdown=[];
 for(const [k,weight] of Object.entries(weights)){
  const subject=k==='baths'?totalBaths(p):p[k],sale=k==='baths'?totalBaths(s):s[k];
  const numeric=['living','lot','beds','baths'].includes(k);
  const available=present(subject)&&present(sale)&&(!numeric||(Number.isFinite(Number(subject))&&Number.isFinite(Number(sale))));
  if(!available){missing.push(k);breakdown.push({key:k,weight,subject,sale,match:null,points:0});continue}
  const match=numeric?Math.max(0,1-Math.abs(Number(sale)-Number(subject))/Math.max(Number(subject),1)):(sale===subject?1:0);
  known+=weight;earned+=weight*match;breakdown.push({key:k,weight,subject,sale,match,points:weight*match});
 }
 // Do not display a persuasive score based on a single known characteristic.
 const sufficient=known>=40&&breakdown.filter(b=>b.match!==null).length>=3&&!missing.includes('living');
 const reasons=Array.isArray(s.flags)?[...s.flags]:[];
 if(!inSalesRange(s.date,p))reasons.push(p.saleStart!==undefined?'Outside selected sales date range':'Outside selected sale year');
 if(!present(s.distance))reasons.push('Distance unknown');else if(Number(s.distance)>radius)reasons.push('Outside radius');
 if(s.transaction!=='arm-length')reasons.push('Transaction requires review');if(s.exclude)reasons.push('Manually excluded');
 return {...s,index,score:sufficient?Math.round(100*earned/known):null,coverage:known,earned,breakdown,missing,reasons,eligible:reasons.length===0,below:Number(s.price)<Number(p.assessment)};
}).sort((a,b)=>(b.score??-1)-(a.score??-1)||b.coverage-a.coverage||Number(a.price)-Number(b.price))}
export function csvParse(text){const rows=[];let row=[],field='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted}else if(c===','&&!quoted){row.push(field);field=''}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(x=>x.trim()))rows.push(row);row=[];field=''}else field+=c}if(quoted)throw Error('Unclosed quoted field.');row.push(field);if(row.some(x=>x.trim()))rows.push(row);if(!rows.length)throw Error('CSV is empty.');const headers=rows.shift().map(x=>x.trim().replace(/^\uFEFF/,''));if(new Set(headers).size!==headers.length)throw Error('Duplicate CSV headers.');for(const k of ['address','price','date'])if(!headers.includes(k))throw Error('Missing column: '+k);return rows.map((r,i)=>{if(r.length!==headers.length)throw Error('Wrong column count on row '+(i+2));return Object.fromEntries(headers.map((h,j)=>[h,r[j].trim()]))})}
export function validateSale(s){if(!String(s.address||'').trim())throw Error('Every sale needs an address.');if(!present(s.price)||!Number.isFinite(Number(s.price))||Number(s.price)<=0)throw Error('Sale price must be a positive number.');if(!validDate(s.date))throw Error('Enter a valid sale date (YYYY-MM-DD).');for(const k of ['distance','living','lot','beds','full','half'])if(present(s[k])&&(!Number.isFinite(Number(s[k]))||Number(s[k])<0||(['living','lot'].includes(k)&&Number(s[k])===0)))throw Error('Invalid '+k+' value.');for(const [k,values] of Object.entries({water:['','none','view','frontage'],type:['','detached','semi','townhouse','condo'],condition:['','original','average','updated'],transaction:['','arm-length','non-arm-length','distress','unknown']}))if(present(s[k])&&!values.includes(s[k]))throw Error('Invalid '+k+' value: '+s[k]);return Object.fromEntries(fields.map(k=>[k,String(s[k]??'')]))}
export function median(values){const v=[...values].sort((a,b)=>a-b);return v.length?(v[Math.floor((v.length-1)/2)]+v[Math.ceil((v.length-1)/2)])/2:null}

export function pageOf(rows,page=0,size=10){const pages=Math.max(1,Math.ceil(rows.length/size));const current=Math.max(0,Math.min(pages-1,Number.isInteger(page)?page:0));const start=current*size;return {rows:rows.slice(start,start+size),page:current,pages,start:rows.length?start+1:0,end:Math.min(start+size,rows.length),total:rows.length}}
export function sameSale(a,b){return a.date===b.date&&Number(a.price)===Number(b.price)&&((a.aan&&b.aan)?a.aan===b.aan:String(a.address).trim().toLowerCase()===String(b.address).trim().toLowerCase())}
export function saleKey(s){return [s.aan||String(s.address).trim().toLowerCase(),s.date,Number(s.price)].join('|')}
export function reportSubset(ranked,keys){if(!Array.isArray(keys))return ranked.slice(0,10);const selected=new Set(keys.slice(0,10));return ranked.filter(s=>selected.has(saleKey(s))).slice(0,10)}

// Adjustable discovery screen; never changes the match score or certifies a sale.
export function screenCandidates(rows,property,mode='focused',selected=[]){
 const selectedKeys=new Set(Array.isArray(selected)?selected:[]);
 if(property.saleStart!==undefined)rows=rows.filter(s=>inSalesRange(s.date,property)||s.addedById||selectedKeys.has(saleKey(s)));
 if(mode==='all')return rows;
 const [low,high,size]=mode==='broader'?[.25,2,.6]:[.5,1.5,.35];
 const assessment=Number(property.assessment),living=Number(property.living);
 const keep=new Set(Array.isArray(selected)?selected:[]);
 return rows.filter(s=>s.addedById||keep.has(saleKey(s))||(
  (!(assessment>0)||(Number(s.price)>=assessment*low&&Number(s.price)<=assessment*high))&&
  (!(living>0)||!present(s.living)||Math.abs(Number(s.living)-living)<=living*size)
 ));
}
