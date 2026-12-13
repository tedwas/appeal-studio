const LISTING_HOSTS=new Set(['www.royallepage.ca','royallepage.ca','www.realtor.ca','realtor.ca','www.realtor.com','realtor.com','www.zillow.com','zillow.com','www.cbmaritimerealty.com','mugfordrealty.com']);
const IMAGE_HOSTS=new Set([...LISTING_HOSTS,'rlp.jumplisting.com','cdn.realtor.ca','cdn.realtor.com','ap.rdcpix.com','ar.rdcpix.com','photos.zillowstatic.com']);
// Public sources identified by research; every retrieval rechecks the exact property.
const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}});
const decode=s=>String(s||'').replace(/&(?:amp|quot|apos|lt|gt|#\d+|#x[0-9a-f]+);/gi,e=>{const x=e.slice(1,-1).toLowerCase();if(x[0]==='#'){const n=x[1]==='x'?parseInt(x.slice(2),16):Number(x.slice(1));return n>0&&n<=0x10ffff?String.fromCodePoint(n):''}return {amp:'&',quot:'"',apos:"'",lt:'<',gt:'>'}[x]});
const normalize=s=>decode(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\b(street|road|avenue|drive|terrace|lane|crescent|court|boulevard|place)\b/g,w=>({street:'st',road:'rd',avenue:'ave',drive:'dr',terrace:'terr',lane:'ln',crescent:'cres',court:'ct',boulevard:'blvd',place:'pl'}[w])).replace(/[^a-z0-9]+/g,' ').trim();
export function safeURL(value,kind='listing'){
 const u=new URL(value);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.port)throw Error('Unsupported URL.');
 if(u.hostname==='web.archive.org'){
  const m=u.pathname.match(/^\/web\/(\d{14})(?:id_|im_)?\/(https?:\/\/.+)$/);if(!m)throw Error('Use a dated Wayback snapshot link.');safeURL(m[2]+u.search,kind);u.protocol='https:';return u;
 }
 if(!(kind==='image'?IMAGE_HOSTS:LISTING_HOSTS).has(u.hostname))throw Error('Use a listing from Royal LePage, REALTOR.ca, realtor.com or Zillow.');
 u.protocol='https:';return u;
}
function unwrap(value){const u=safeURL(value);if(u.hostname!=='web.archive.org')return {original:u.href,timestamp:null};const m=u.pathname.match(/^\/web\/(\d{14})(?:id_|im_)?\/(https?:\/\/.+)$/);return {original:safeURL(m[2]+u.search).href,timestamp:m[1]}}
export function propertyIdentity(input){
 let street=String(input.street||'').trim(),city=String(input.city||'').trim();
 if(!street||!city){const m=String(input.address||'').match(/^(.*?)\s*,?\s+(Halifax(?: Peninsula)?|Dartmouth|Bedford|Sackville|Eastern Passage|Timberlea|Tantallon|Herring Cove|Purcells Cove)(?:\s*,?\s+(?:NS|Nova Scotia|Canada).*)?$/i);if(m){street=m[1];city=m[2]}}
 if(!/^\d+[a-z]?\b/i.test(street)||!city||street.length>150||city.length>80)throw Error('A full civic address and community are needed to match a listing.');
 return {street:street.replace(/,+$/,''),city};
}
export function extractListing(html,url,identity){
 const nodes=[];const walk=x=>{if(!x||typeof x!=='object')return;if(Array.isArray(x)){x.forEach(walk);return}nodes.push(x);if(x['@graph'])walk(x['@graph']);if(x.mainEntity)walk(x.mainEntity);if(x.about)walk(x.about)};
 for(const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){try{walk(JSON.parse(m[1]))}catch{}}
 const sameAddress=a=>a&&normalize(a.streetAddress)===normalize(identity.street)&&normalize(a.addressLocality)===normalize(identity.city)&&(!a.addressRegion||/^(ns|nova scotia)$/i.test(a.addressRegion));
 let matched=nodes.find(n=>sameAddress(n.mainEntity?.address)||sameAddress(n.address));
 const metas={};for(const m of html.matchAll(/<meta\b[^>]*>/gi)){const attrs={};for(const a of m[0].matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gs))attrs[a[1].toLowerCase()]=decode(a[3]);if(attrs.property||attrs.name)metas[(attrs.property||attrs.name).toLowerCase()]=attrs.content||''}
 const title=metas['og:title']||metas['twitter:description']||decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'');
 // Metadata fallback must start with the exact street, followed by its community (not another property's suggested listing).
 const needle=normalize(identity.street+' '+identity.city),titleNormalized=normalize(title);
 const titleMatch=titleNormalized===needle||titleNormalized.startsWith(needle+' ');
 if(!matched&&!titleMatch)throw Error('The listing address could not be matched exactly. No photo was attached.');
 const imageValue=matched?.image||matched?.mainEntity?.image;const raw=typeof imageValue==='string'?imageValue:Array.isArray(imageValue)?(typeof imageValue[0]==='string'?imageValue[0]:imageValue[0]?.url):imageValue?.url;
 const image=raw||metas['og:image:secure_url']||metas['og:image']||metas['twitter:image'];
 let imageURL=null;if(image){try{imageURL=safeURL(new URL(image,url).href,'image').href}catch{}}
 return {title:matched?.name||title||identity.street,imageURL,listingDate:matched?.datePosted||null,addressMatch:'exact street and community',fields:extractFields(matched,metas)};
}
export function extractFields(node,metas={}){
 const n=node?.mainEntity?.address?node.mainEntity:node||{}, fields={};
 const count=v=>v!==null&&v!==undefined&&v!==''&&Number.isInteger(Number(v))&&Number(v)>=0&&Number(v)<=100?String(Number(v)):null;
 for(const [key,source] of [['beds','numberOfBedrooms'],['full','numberOfFullBathrooms'],['half','numberOfPartialBathrooms'],['totalBaths','numberOfBathroomsTotal']]){const v=count(n[source]);if(v!==null)fields[key]=v}
 const area=q=>{if(!q||!Number.isFinite(Number(q.value))||Number(q.value)<=0)return null;const unit=q.unitCode||q.unitText||'';const factor=/^(FTK|SQFT|sq ft|square feet)$/i.test(unit)?1:/^(MTK|m2|square metres|square meters)$/i.test(unit)?10.7639104167:/^(ACR|acre|acres)$/i.test(unit)?43560:null;return factor?String(Math.round(Number(q.value)*factor)):null};
 for(const [key,q] of [['living',n.floorSize],['lot',n.lotSize]]){const value=area(q);if(value)fields[key]=value}
 if(/^\d{4}$/.test(String(n.yearBuilt||''))&&Number(n.yearBuilt)>=1600&&Number(n.yearBuilt)<=2200)fields.yearBuilt=String(n.yearBuilt);
 const types={'detached':'detached','single family detached':'detached','semi detached':'semi','townhouse':'townhouse','townhome':'townhouse','condominium':'condo','condo':'condo'};
 const type=types[normalize(n.accommodationCategory||n.propertyType||'')];if(type)fields.type=type;
 // Only explicitly named property facts on the matched entity. Marketing prose never sets condition or waterfront status.
 for(const a of Array.isArray(n.additionalProperty)?n.additionalProperty:[]){const name=normalize(a.name),v=a.value;
  if(['full bathrooms','full baths'].includes(name)&&count(v)!==null)fields.full=count(v);
  if(['half bathrooms','half baths','partial bathrooms'].includes(name)&&count(v)!==null)fields.half=count(v);
  if(name==='property type'&&types[normalize(v)])fields.type=types[normalize(v)];
  if(['architectural style','building style'].includes(name)&&typeof v==='string'&&v.length<=80)fields.style=v;
  if(name==='garage'&&[true,false,'Yes','No','yes','no'].includes(v))fields.garage=v===true||String(v).toLowerCase()==='yes'?'yes':'no';
  if(name==='basement finish'&&['finished','partially finished','unfinished'].includes(String(v).toLowerCase()))fields.basement=String(v).toLowerCase();
  if(name==='waterfront'&&(v===true||String(v).toLowerCase()==='yes'))fields.water='frontage';
  if(name==='water view'&&(v===true||String(v).toLowerCase()==='yes')&&fields.water!=='frontage')fields.water='view';
  if(name==='condition'&&['original','average','updated'].includes(String(v).toLowerCase()))fields.condition=String(v).toLowerCase();
 }
 const description=metas['og:description']||metas.description||'';
 for(const [key,re] of [['full',/\b(\d+) full bath(?:room)?s?\b/i],['half',/\b(\d+) half bath(?:room)?s?\b/i],['beds',/\b(\d+) beds?\b/i],['living',/\b([\d,]+) sq(?:uare)?[ .]*f(?:ee)?t\b/i]]){const v=description.match(re)?.[1]?.replaceAll(',','');if(fields[key]===undefined&&v!==undefined&&Number(v)>=0)fields[key]=v}
 if(fields.full!==undefined&&fields.half!==undefined){const sum=Number(fields.full)+Number(fields.half);if(fields.totalBaths!==undefined&&Number(fields.totalBaths)!==sum){delete fields.full;delete fields.half}else fields.totalBaths=String(sum)}
 return fields;
}
export async function findPropertyDetails(input,fetcher=fetch){
 let result,error;
 try{result=await findListingPhoto({...input,date:input.date||new Date().toISOString().slice(0,10)},fetcher)}catch(e){error=e.message}
 if(result?.fields&&Object.keys(result.fields).length)return {status:'found',fields:result.fields,listingUrl:result.listingUrl,provider:result.provider,listingDate:result.listingDate,archiveTimestamp:result.archiveTimestamp,sourceKind:result.archiveTimestamp?'archived-listing':'public-listing',retrieved:result.retrieved,message:'Public listing details may reflect a different date. Review before continuing.'};
 return {status:'unavailable',fields:{},message:error||'No usable property details found. Enter missing details or try a public listing link.'};
}
async function limitedFetch(url,fetcher,kind='listing',max=1500000){
 let target=String(url);
 for(let i=0;i<4;i++){
  const u=new URL(target);if(['archive.org','web.archive.org'].includes(u.hostname)){if(u.hostname==='web.archive.org'&&!u.pathname.startsWith('/cdx/'))safeURL(u.href,kind)}else safeURL(u.href,kind);
  const r=await fetcher(u.href,{redirect:'manual',signal:AbortSignal.timeout(12000),headers:{'User-Agent':'AppealStudio/1.0 (property comparison research)','Accept':kind==='image'?'image/jpeg,image/png':'text/html,application/json'}});
  if([301,302,303,307,308].includes(r.status)){target=new URL(r.headers.get('location'),target).href;continue}
  if(!r.ok)throw Error(r.status===429?'Photo source is rate-limiting requests. Try again later.':'Photo source unavailable ('+r.status+').');
  if(Number(r.headers.get('content-length'))>max)throw Error('Source response is too large.');
  const reader=r.body.getReader(),chunks=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw Error('Source response is too large.')}chunks.push(value)}
  const bytes=new Uint8Array(size);let pos=0;for(const c of chunks){bytes.set(c,pos);pos+=c.length}return {bytes,type:r.headers.get('content-type')||'',url:target};
 }throw Error('Too many source redirects.');
}
const getJSON=async(u,f)=>JSON.parse(new TextDecoder().decode((await limitedFetch(u,f)).bytes));
async function snapshot(url,timestamp,fetcher){const q=new URLSearchParams({url,timestamp:timestamp||''});const r=await getJSON('https://archive.org/wayback/available?'+q,fetcher);const s=r.archived_snapshots?.closest;return s?.available&&s.status==='200'?{url:safeURL(s.url).href,timestamp:s.timestamp}:null}
export async function findListingPhoto(input,fetcher=fetch){
 const identity=propertyIdentity(input);const date=String(input.date||'');if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('A sale date is needed for archive lookup.');
 let original,archived=null,discovery='provided listing';
 if(input.listingUrl){const u=unwrap(input.listingUrl);original=u.original;if(u.timestamp)archived={url:'https://web.archive.org/web/'+u.timestamp+'/'+original,timestamp:u.timestamp};else{try{archived=await snapshot(original,date.replaceAll('-',''),fetcher)}catch{}}}
 else{
  discovery='archive address search';
  const expand=s=>s.toLowerCase().replace(/\b(st|rd|ave|dr|terr|ln|cres|ct|blvd|pl)\b/g,w=>({st:'street',rd:'road',ave:'avenue',dr:'drive',terr:'terrace',ln:'lane',cres:'crescent',ct:'court',blvd:'boulevard',pl:'place'}[w])).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const prefix='www.royallepage.ca/en/property/nova-scotia/'+expand(identity.city)+'/'+expand(identity.street)+'/';
  const q=new URLSearchParams({url:prefix,matchType:'prefix',output:'json',filter:'statuscode:200',fl:'timestamp,original',limit:'30',collapse:'timestamp:6'});
  const captures=await getJSON('https://web.archive.org/cdx/search/cdx?'+q,fetcher);
  if(!Array.isArray(captures)||captures.length<2)return {status:'unavailable',message:'No archived listing found. Add a listing link to check that source.',discovery};
  const target=Number(date.replaceAll('-','')+'000000');const records=captures.slice(1).filter(r=>/^\d{14}$/.test(r[0])).sort((a,b)=>Math.abs(Number(a[0])-target)-Math.abs(Number(b[0])-target));if(!records.length)return {status:'unavailable',message:'No dated listing capture found.',discovery};
  original=safeURL(records[0][1]).href;archived={timestamp:records[0][0],url:'https://web.archive.org/web/'+records[0][0]+'/'+original};
 }
 const pageURL=archived?'https://web.archive.org/web/'+archived.timestamp+'id_/'+original:original;
 const page=await limitedFetch(pageURL,fetcher);if(!page.type.includes('html'))throw Error('The source did not return a listing page.');
 const metadata=extractListing(new TextDecoder().decode(page.bytes),original,identity);
 let imageURL=metadata.imageURL,imageTimestamp=null;
 if(imageURL&&archived){
  try{const q=new URLSearchParams({url:imageURL,timestamp:archived.timestamp});const r=await getJSON('https://archive.org/wayback/available?'+q,fetcher);const shot=r.archived_snapshots?.closest;
   if(shot?.available&&shot.status==='200'&&/^\d{14}$/.test(shot.timestamp)){imageURL='https://web.archive.org/web/'+shot.timestamp+'id_/'+imageURL;safeURL(imageURL,'image');imageTimestamp=shot.timestamp}else imageURL=null;
  }catch{imageURL=null}
 }
 return {status:imageURL?'found':'link-only',listingUrl:original,archiveUrl:archived?.url||null,archiveTimestamp:archived?.timestamp||null,imageTimestamp,listingDate:metadata.listingDate,fields:metadata.fields,title:metadata.title,addressMatch:metadata.addressMatch,provider:new URL(original).hostname,discovery,retrieved:new Date().toISOString(),photoDate:'Unknown',imageProxy:imageURL?'/api/photo-image?url='+encodeURIComponent(imageURL):null,imageSource:imageURL,message:imageURL?(archived?'Archived listing photo; capture date is not the date the photo was taken.':'Current listing photo; it may not show the property at the sale date.'):'Listing matched, but a usable photo was not available.'};
}
export async function photoAPI(request,fetcher=fetch){
 const u=new URL(request.url);
 try{
  if(['/api/listing-photo','/api/property-details'].includes(u.pathname)){
   if(request.method!=='POST')return json({error:'Use POST.'},405);
   if(request.headers.get('origin')&&request.headers.get('origin')!==u.origin)return json({error:'Cross-site requests are not accepted.'},403);
   const body=await request.text();if(body.length>8000)return json({error:'Request too large.'},413);
   return json(await (u.pathname==='/api/property-details'?findPropertyDetails:findListingPhoto)(JSON.parse(body),fetcher));
  }
  if(u.pathname==='/api/photo-image'){
   const url=safeURL(u.searchParams.get('url'),'image');const r=await limitedFetch(url.href,fetcher,'image',6000000);
   const b=r.bytes;const jpeg=b[0]===255&&b[1]===216&&b[2]===255,png=b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71;
   if(!jpeg&&!png)throw Error('Only JPEG and PNG property photos are supported.');
   return new Response(b,{headers:{'content-type':jpeg?'image/jpeg':'image/png','cache-control':'private, max-age=3600','x-content-type-options':'nosniff'}});
  }
  return json({error:'Not found.'},404);
 }catch(e){return json({status:'unavailable',message:e.name==='TimeoutError'?'The archive or listing source timed out. Try a direct listing link.':e.message},422)}
}
