// Apply only whitelisted missing characteristics; official and user-entered values win.
export const detailFields=['living','lot','beds','full','half','type','water','condition','yearBuilt','style','garage','basement'];
const present=v=>v!==''&&v!==null&&v!==undefined;
export function applyListingDefaults(property,result,{edited={},sources={},officialTotal}={}){
 const applied=[],conflicts=[];
 const values=result?.status==='found'?result.fields||{}:{};
 let bathConflict=false;
 if(present(values.full)&&present(values.half)&&present(officialTotal)&&Number(values.full)+Number(values.half)!==Number(officialTotal)){
  conflicts.push('Listing bathroom split differs from the PVSC total; enter the correct split yourself.');bathConflict=true;
 }
 for(const k of detailFields){
  const v=values[k];if(!present(v))continue;
  const choices={type:['detached','semi','townhouse','condo'],water:['none','view','frontage'],condition:['original','average','updated'],garage:['yes','no'],basement:['finished','partially finished','unfinished']};
  if(choices[k]){if(!choices[k].includes(v))continue}else if(k==='style'){if(typeof v!=='string'||v.length>80)continue}else if(!Number.isFinite(Number(v))||Number(v)<0||(['living','lot'].includes(k)&&Number(v)<=0)||!Number.isInteger(Number(v))||(k==='yearBuilt'&&(Number(v)<1600||Number(v)>2200)))continue;
  const equal=(a,b)=>choices[k]||k==='style'?String(a)===String(b):Number(a)===Number(b);
  if(bathConflict&&['full','half'].includes(k))continue;
  if(present(property[k])){if(!equal(property[k],v))conflicts.push(k+': listing says '+v+'; your existing value '+property[k]+' was kept.');continue}
  if(edited[k])continue;
  // Do not combine a listing split with a conflicting user/official counterpart.
  const other=k==='full'?'half':k==='half'?'full':null;
  if(other&&present(property[other])&&present(values[other])&&Number(property[other])!==Number(values[other]))continue;
  property[k]=String(v);sources[k]={kind:result.sourceKind,value:String(v),url:result.listingUrl,provider:result.provider,listingDate:result.listingDate||null,checked:result.checked||result.retrieved||null,evidence:result.evidence||'',message:result.message||''};applied.push(k);
 }
 return {applied,conflicts};
}
export function markEdited(key,edited,sources){edited[key]=true;if(sources[key])sources[key]={...sources[key],overridden:true}}
export function provenanceText(property,sources={}){
 const names={living:'Living area',lot:'Lot area',beds:'Bedrooms',full:'Full bathrooms',half:'Half bathrooms',type:'Property type',water:'Water influence',condition:'Condition',yearBuilt:'Year built',style:'Building style',garage:'Garage',basement:'Basement finish'};
 return Object.entries(sources).filter(([,s])=>s.kind!=='pvsc').map(([key,s])=>`${names[key]||key}: ${property[key]||'Unknown'} (${s.overridden?'user override; original listing value '+s.value:s.kind==='saved-listing'?'saved public listing reference':'public real estate listing'}). Source: ${s.provider} — ${s.url}. ${s.checked?'Checked/retrieved '+s.checked+'. ':''}${s.listingDate?'Listing date '+s.listingDate+'. ':''}${s.message||''}`);
}
