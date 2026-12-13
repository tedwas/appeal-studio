// Editorial supporting pages. Facts stay structured; shared sources are cited once.
export function drawEvidence(doc,data,layout){
 const {page,text,title,label,getY,setY,ensure,clean}=layout;
 const e=data.evidence,ink=[24,59,80],teal=[57,126,137],muted=[82,108,123],pale=[237,244,246],rule=[213,225,229],amber=[133,89,25],sand=[253,246,232],M=40,W=532;
 const draw=(s,x,y,size=10,bold=false,color=ink,width=500)=>{doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(...color);const lines=doc.splitTextToSize(clean(s),width);doc.text(lines,x,y,{lineHeightFactor:1.35});return lines.length*size*1.35};
 const wrap=(s,w,size)=>{doc.setFont('helvetica','normal');doc.setFontSize(size);return doc.splitTextToSize(clean(s),w)};
 const divider=y=>{doc.setDrawColor(...rule);doc.setLineWidth(.6);doc.line(M,y,M+W,y)};
 const date=s=>{const d=new Date(String(s).includes('T')?s:s+'T12:00:00Z');return s&&Number.isFinite(d.getTime())?d.toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric'}):'Not recorded'};
 const grid=(items,cols=3)=>{const cw=W/cols;for(let i=0;i<items.length;i+=cols){const row=items.slice(i,i+cols),h=Math.max(42,...row.map(([,v])=>wrap(v,cw-14,10).length*13.5+24));ensure(h);const yy=getY();row.forEach(([k,v],j)=>{const x=M+j*cw;draw(k.toUpperCase(),x,yy,7.5,true,muted,cw-14);draw(v,x,yy+16,10,false,ink,cw-14)});setY(yy+h)}setY(getY()+12)};
 const section=(name,caption)=>{ensure(80);divider(getY());setY(getY()+23);text(name,16,false,ink,4,'times');if(caption)text(caption,9,false,muted,11)};
 const link=(caption,url,x,y)=>{doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(...teal);doc.textWithLink(clean(caption),x,y,{url})};
 page('PROPERTY RECORD');title('Property record','The values used for this comparison, with their source and review status.');
 label(data.address);
 grid(e.facts.filter(([k])=>!['Search radius','Sales date range'].includes(k)));
 section('Where these details came from');
 if(e.subject){text(`PVSC account ${e.subject.aan}  |  Retrieved ${date(e.subject.retrieved)}`,10,true,ink,7);text(`Official assessed value: ${e.subject.sourceAssessment}. Taxable value: ${e.subject.taxable}. The report compares the assessed value, not the taxable value.`,9,false,muted,12)}
 else text('Subject details were entered by the user and have not been independently verified.',10,false,muted,12);
 if(e.additions.length){
  for(const a of e.additions){const value=a.overridden?`${a.value} - edited by you (listing: ${a.original})`:a.value;const note=`${a.kind==='saved-listing'?'Saved public listing':'Public listing'} | ${a.source} | ${a.provider}`;ensure(55);let y=getY();doc.setFillColor(...sand);doc.roundedRect(M,y-8,W,47,4,4,'F');draw(a.field,M+12,y+8,9,true,amber,150);draw(value,M+180,y+8,11,true,ink,330);draw(note,M+12,y+26,8,false,amber,W-24);setY(y+50)}
  text('Listing details may describe a different date. Saved references are not fresh retrievals; confirm renovations and room changes against the assessment date. Full provenance is in the source register.',9,false,muted,8);
 }
 if(e.corrections?.length){text('Changes to official details',10,true,ink,6);for(const c of e.corrections)text(c.field+': '+c.value+' (PVSC: '+c.original+').',9,false,muted,6)}
 if(e.propertyNotes){text('Owner notes',10,true,ink,5);text(e.propertyNotes,9,false,muted,10)}
 text('User edits take priority. Current records may differ from the valuation date; PVSC grade is not a renovation rating.',9,false,muted,0);
 if(e.subject?.warnings?.length){setY(getY()+12);text(e.subject.warnings.join(' '),9,false,amber,0)}

 page('METHOD & INTERPRETATION');title('Comparison method','A transparent research method. No automated dollar adjustments or appraisal model.');
 const step=(n,name,body)=>{ensure(82);const y=getY();doc.setFillColor(...ink);doc.circle(53,y+3,12,'F');draw(n,46,y+6,9,true,[255,255,255],20);setY(y-3);text(name,15,false,ink,5,'times',76,496);text(body,10,false,muted,12,'helvetica',76,496)};
 step('1','Compare the property characteristics','Match measures agreement only where both homes have known information. Coverage shows how much of the full comparison could be made. Neither measure is a confidence rating.');
 const weights=[['Living area',30],['Lot area',20],['Water',15],['Beds',10],['Baths',10],['Type',10],['Condition',5]];
 let y=getY();const bx=76,bw=496;let offset=0;weights.forEach(([name,w],i)=>{const c=i%2?teal:ink;doc.setFillColor(...c);doc.rect(bx+offset,y,bw*w/100-1,8,'F');offset+=bw*w/100});setY(y+24);
 text('Weights: living 30 · lot 20 · water 15 · beds 10 · baths 10 · type 10 · condition 5.',8.5,false,muted,10,'helvetica',76,496);
 text('Numeric agreement = max(0, 1 - absolute difference / max(subject value, 1)). Categories must match exactly. Match = weighted agreement / known weight × 100, rounded. Coverage = known weight out of 100. A score requires living area plus two other fields and at least 40 points of coverage.',9,false,muted,18,'helvetica',76,496);
 step('2','Decide which sales can support the finding','At least three selected sales must pass the checks below. Transaction status is never assumed to be verified.');
 const checks=[['Timing & location',`Within ${rangeText(data)} and the selected search radius.`],['Comparable details','Match at least 75/100 and coverage at least 60%.'],['Transaction review','No source flags, manual exclusion or known unusual transaction.']];
 for(const [k,v] of checks){ensure(30);const yy=getY();draw(k,76,yy,9,true,ink,130);const h=draw(v,215,yy,9,false,muted,357);setY(yy+Math.max(22,h+7))}
 setY(getY()+7);text('If at least three qualifying sales are user-confirmed arm’s length, only those are used. Otherwise qualifying sales with unknown terms may support a clearly labelled preliminary comparison.',9,false,muted,17,'helvetica',76,496);
 step('3','Compare the unadjusted median','The median is the middle sale price of the qualifying group. The percentage gap is (assessment - median) / median. More than +5% is above; less than -5% is below; within ±5% is broadly aligned.');
 text('These thresholds are product heuristics. Selection and price screening can bias the result. No adjustments are made for time, size, condition, waterfront or neighbourhood differences.',9,false,muted,11,'helvetica',76,496);
 section('The search used in this report');text(e.screenDescription,9,false,muted,6);text('Distance uses the Haversine formula (Earth radius 6,371 km) and PVSC coordinates. It is straight-line distance, may cross water, and does not affect match. Bathroom totals count rooms: 2 full + 1 half = 3.',9,false,muted,0);

 page('COMPARABLE EVIDENCE');title('Comparable evidence');text('Sale facts, information gaps and the reasons each property was included or excluded.',9,false,muted,4);
 for(const s of e.sales){
  const flags=s.flags.filter(f=>f!=='Transaction requires review');
  const review=flags.length?flags.join('; '):'No source exclusion flags. Transaction terms still require your review.';
  const missing=s.missing.length?'Not documented: '+s.missing.map(v=>({water:'water influence',type:'property type',condition:'condition',baths:'bathrooms'}[v]||v)).join(', ')+'.':'All match fields supplied; accuracy still needs review.';
  const rh=wrap(review,W-32,9).length*12.15,mh=wrap(missing,W-32,8.5).length*11.48;
  const ah=wrap(s.address,W-40,13).length*17.55,headExtra=Math.max(0,ah-18);
  const detailRows=[...s.details,...s.extra],rowHeights=[0,1,2].map(i=>Math.max(29,...detailRows.slice(i*4,i*4+4).map(([,v])=>wrap(v,118,9).length*12.15+17)));
  const height=248+rh+mh+headExtra+rowHeights.reduce((a,b)=>a+b,0)-87;
  if(getY()+height>728){page('COMPARABLE EVIDENCE');title('Comparable evidence, continued');text('The same checks are applied to every selected property.',9,false,muted,4);}
  const top=getY(),left=M+16;doc.setFillColor(...pale);doc.roundedRect(M,top,W,height,5,5,'F');doc.setFillColor(...(s.used?teal:amber));doc.rect(M,top,3,height,'F');
  draw(`COMPARABLE ${String(s.number).padStart(2,'0')}  /  ${String(e.sales.length).padStart(2,'0')}`,left,top+18,7.5,true,muted,250);
  draw(s.used?'USED IN FINDING':'EXCLUDED FROM FINDING',M+W-164,top+18,7.5,true,s.used?teal:amber,150);
  draw(s.address,left,top+39,13,true,ink,W-32);
  let yy=top+62+headExtra;
  [[s.price,'SALE PRICE'],[date(s.date),'SALE DATE'],[s.distance,'STRAIGHT-LINE DISTANCE']].forEach(([v,k],i)=>{const xx=left+i*166;draw(v,xx,yy,13,true,ink,156);draw(k,xx,yy+14,7,true,muted,156)});
  yy+=34;doc.setDrawColor(...rule);doc.line(left,yy,M+W-16,yy);yy+=17;
  detailRows.forEach(([k,v],i)=>{const xx=left+(i%4)*125,dy=yy+rowHeights.slice(0,Math.floor(i/4)).reduce((a,b)=>a+b,0);draw(k.toUpperCase(),xx,dy,6.8,true,muted,118);draw(v,xx,dy+12,9,false,ink,118)});
  yy+=rowHeights.reduce((a,b)=>a+b,0)+4;draw(`Match ${s.score??'n/a'}/100  ·  Coverage ${s.coverage}%  ·  Terms: ${s.transaction==='arm-length'?'user-confirmed arm’s length':s.transaction}`,left,yy,8.5,true,ink,W-32);yy+=19;
  yy+=draw(review,left,yy,9,false,flags.length?amber:muted,W-32)+4;
  yy+=draw(missing,left,yy,8.5,false,muted,W-32)+7;
  draw(`${s.aan?'AAN '+s.aan+'  |  ':''}Sources ${s.sources.join(', ')||'user supplied'}${s.listing?' · Listing '+s.listing:''}`,left,yy,7.5,true,teal,W-32);
  setY(top+height+13);
  if(s.notes||s.sourceNote){ensure(55);text('Additional evidence - '+s.address,10,true,ink,5);if(s.notes)text(s.notes,9,false,muted,7);if(s.sourceNote)text('Source supplied: '+s.sourceNote,9,false,muted,14)}
 }
 page('SOURCE REGISTER');title('Sources & verification','Official records and public listings used to prepare this report.');
 if(e.search){const y=getY();const counts=[[e.search.rawCount,'RECORDS RETRIEVED'],[e.search.omitted?.length||0,'OMITTED*'],[e.search.rawCount-(e.search.omitted?.length||0),'AVAILABLE SALES'],[e.sales.length,'SELECTED HOMES']];counts.forEach(([v,k],i)=>{const x=M+i*133;draw(String(v),x,y+18,24,true,ink,120);draw(k,x,y+36,7.5,true,muted,125)});setY(y+57);text('*Zero/invalid-price and duplicate rows. Retrieval does not independently verify transaction terms.',8.5,false,muted,14);}
 const sourceNames={'Residential Dwelling Characteristics':'Dwelling characteristics','Parcel Land Sizes':'Parcel land sizes','Assessed Value and Taxable Assessed Value History':'Assessment history','Parcel Sales History':'Sale records'};
 for(let i=0;i<e.sources.length;i+=2){ensure(82);const yy=getY();for(let col=0;col<2;col++){const s=e.sources[i+col];if(!s)continue;const x=M+col*276;draw(s.id,x,yy,8,true,teal,28);const name=sourceNames[s.name]||s.name.replace(/ HALIFAX listing$/i,' listing');draw(name,x+32,yy,10,true,ink,224);draw(s.provider||'Public source',x+32,yy+25,8,false,muted,224);draw('Updated / checked '+date(s.updated),x+32,yy+39,8,false,muted,224);link('Open source',s.url,x+32,yy+54);doc.setDrawColor(...rule);doc.line(x,yy+66,x+256,yy+66)}setY(yy+82)}
 if(e.additions.length){const saved=e.additions.filter(a=>a.kind==='saved-listing');if(saved.length){text('Saved listing references',11,true,ink,5);for(const a of saved.filter((v,i,list)=>list.findIndex(x=>x.source===v.source)===i))text(`${a.source}: listing dated ${date(a.date)}; reference checked ${date(a.checked)}. The original page is no longer fully available. These are retained factual details, not a live record of condition at the valuation date.`,9,false,muted,10)}}
 if(e.search)text(`Search: ${rangeText(data)} · ${e.search.radius} km radius. Retrieved ${date(e.search.retrieved)}.`,9,false,muted,12);
 section('Using this evidence');
 text('Verify transaction terms and explain material differences in condition, location and waterfront influence. Check the applicable valuation date and the deadline on your assessment notice before preparing an appeal.',9,false,ink,8);
 link('PVSC assessment appeals', 'https://www.pvsc.ca/assessment-appeals',M,getY());setY(getY()+18);
 text(e.attribution+'. Independent tool; not endorsed by PVSC. Records may be incomplete or out of date.',8.5,false,muted,8);
 link('PVSC and participating municipalities - open data licence',e.licence,M,getY());setY(getY()+16);
 text('Research aid only; not a formal appraisal, valuation, legal opinion or guarantee. This report does not file an appeal.',8.5,false,muted,0);
}
function rangeText(data){const facts=data.evidence.facts;return facts.find(([k])=>k==='Sales date range')?.[1]||'the selected dates'}
