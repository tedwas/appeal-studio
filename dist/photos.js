import {saleKey} from './engine.js';
const records=new Map();
export const photoFor=s=>records.get(saleKey(s));
export function listingIdentity(s){const r=s.raw?.sale;return {address:s.address,date:s.date,...(r?{street:[r.address_num,r.address_additional||r.address_add,r.address_street,r.address_suffix,r.address_direction].filter(Boolean).join(' '),city:r.address_city}:{})}}
export async function imageData(blob){
 if(!['image/jpeg','image/png'].includes(blob.type)||blob.size>6000000)throw Error('Use a JPEG or PNG photo under 6 MB.');
 const url=URL.createObjectURL(blob);
 try{const img=new Image();img.src=url;await img.decode();if(img.naturalWidth<100||img.naturalHeight<80)throw Error('The image is too small to use as a property photo.');
 const scale=Math.min(1,1200/img.naturalWidth,900/img.naturalHeight),canvas=document.createElement('canvas');canvas.width=Math.round(img.naturalWidth*scale);canvas.height=Math.round(img.naturalHeight*scale);const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);return {data:canvas.toDataURL('image/jpeg',.85),width:canvas.width,height:canvas.height};
 }finally{URL.revokeObjectURL(url)}
}
export async function loadPhoto(sale,listingUrl='',force=false){
 const key=saleKey(sale);if(!force&&records.has(key))return records.get(key);
 const pending={status:'loading',message:'Looking for a matching archived listing…'};records.set(key,pending);
 try{
  const response=await fetch('/api/listing-photo',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...listingIdentity(sale),listingUrl}),signal:AbortSignal.timeout(45000)});
  if(!(response.headers.get('content-type')||'').includes('application/json'))throw Error('Photo lookup needs the website’s photo service.');
  const result=await response.json();if(!response.ok)throw Error(result.message||'Photo lookup is unavailable.');
  if(result.imageProxy){try{const image=await fetch(result.imageProxy,{signal:AbortSignal.timeout(18000)});if(!image.ok)throw Error('The source photo could not be downloaded.');const decoded=await imageData(await image.blob());Object.assign(result,{imageData:decoded.data,width:decoded.width,height:decoded.height})}catch(e){result.status='link-only';result.message=e.message}}
  if(records.get(key)===pending)records.set(key,result);return result;
 }catch(e){const result={status:'unavailable',message:e.name==='TimeoutError'?'Photo lookup timed out. Add a listing link or retry.':e.message};if(records.get(key)===pending)records.set(key,result);return result}
}
export async function attachPhoto(sale,file,source){const picture=await imageData(file);const record={status:'found',imageData:picture.data,width:picture.width,height:picture.height,title:sale.address,provider:'User-provided photo',attribution:source,addressMatch:'User assigned to this property',retrieved:new Date().toISOString(),photoDate:'Unknown',message:'User-provided photo; date and property match have not been independently verified.'};records.set(saleKey(sale),record);return record}
export function clearPhoto(sale){records.delete(saleKey(sale))}
export function movePhoto(oldSale,newSale){const p=records.get(saleKey(oldSale));if(p){records.delete(saleKey(oldSale));if(oldSale.address.trim().toLowerCase()===newSale.address.trim().toLowerCase()&&p.status!=='loading')records.set(saleKey(newSale),p)}}
