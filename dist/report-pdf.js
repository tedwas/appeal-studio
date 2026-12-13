import {drawEvidence} from './report-evidence.js';
import {autoTable} from './vendor/autotable.mjs';
// Local PDF composition: shared content model, vector charts and embedded site artwork.
const clean=v=>String(v??'').replace(/[\u2010-\u2015\u2212]/g,'-').replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/\u2026/g,'...').replace(/[^\x09\x0a\x0d\x20-\x7e\xa0-\xff]/g,'');
const money=n=>'$'+Number(n).toLocaleString('en-CA',{maximumFractionDigits:0});
export function createReportPDF(data,PDF,branding={}){
 const doc=new PDF({unit:'pt',format:'letter',compress:true});
 const margin=40,width=532,bottom=734,ink=[24,59,80],teal=[57,126,137],muted=[82,108,123],pale=[237,244,246],line=[213,225,229];
 let y=156,section='ASSESSMENT REVIEW';const sections={1:section};
 doc.setProperties({title:'Assessment comparison - '+clean(data.address),subject:'Comparable-sales research',author:'Appeal Studio',creator:'Appeal Studio'});
 const page=(label=section)=>{doc.addPage();section=label;sections[doc.getNumberOfPages()]=label;y=86};
 const ensure=height=>{if(y+height>bottom)page()};
 const text=(value,size=10,bold=false,color=ink,gap=9,font='helvetica',x=margin,w=width)=>{
  doc.setFont(font,bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(...color);
  const lines=doc.splitTextToSize(clean(value),w);const blockHeight=lines.length*size*1.45;if(blockHeight<bottom-86)ensure(blockHeight);for(const s of lines){ensure(size*1.45);doc.setFont(font,bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(...color);doc.text(s,x,y);y+=size*1.45}y+=gap;
 };
 const title=(value,caption)=>{text(value,25,false,ink,5,'times');if(caption)text(caption,9,false,muted,17)};
 const label=value=>text(value.toUpperCase(),8.5,true,teal,9);
 const logo=(x,top,w)=>{
  if(branding.wordmark)doc.addImage(branding.wordmark.data,'PNG',x,top,w,w*branding.wordmark.height/branding.wordmark.width,'wordmark','FAST');
  else{doc.setTextColor(...ink);doc.setFontSize(w/7.6);doc.setFont('helvetica','bold');doc.text('appeal',x,top+17);const a=doc.getTextWidth('appeal');doc.setFont('helvetica','normal');doc.text('studio',x+a,top+17)}
 };
 // Cover masthead uses the exact illustration from the website, never a property photo.
 logo(margin,34,178);doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(...muted);doc.text('HALIFAX, NOVA SCOTIA',margin,89);doc.text('PROPERTY ASSESSMENT REVIEW',margin,106);
 if(branding.harbour)doc.addImage(branding.harbour.data,'PNG',442,25,130,130*branding.harbour.height/branding.harbour.width,'halifax','FAST');
 doc.setDrawColor(...teal);doc.setLineWidth(2);doc.line(margin,132,572,132);
 label(data.finding.label);
 doc.setFont('helvetica','bold');doc.setFontSize(22);
 const headline=clean(data.finding.headline),words=headline.split(' ');let headingLines=[headline];
 if(doc.getTextWidth(headline)>width){let best=Infinity;for(let i=1;i<words.length;i++){const pair=[words.slice(0,i).join(' '),words.slice(i).join(' ')],sizes=pair.map(s=>doc.getTextWidth(s)),delta=Math.abs(sizes[0]-sizes[1]);if(Math.max(...sizes)<=width&&delta<best){best=delta;headingLines=pair}}}
 text(headingLines.join('\n'),22,true,ink,13);
 text(data.address,14,true,ink,4);text(data.subtitle,9,false,muted,8);if(data.timing)text(data.timing,9,false,muted,18);
 const cardY=y,cardW=(width-20)/3;ensure(92);
 data.metrics.forEach((m,i)=>{const x=margin+i*(cardW+10);doc.setFillColor(...pale);doc.roundedRect(x,cardY,cardW,84,5,5,'F');doc.setFillColor(...teal);doc.rect(x+12,cardY+13,20,2,'F');doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(...muted);doc.text(clean(m.label.toUpperCase()),x+12,cardY+30);doc.setFont('times','normal');doc.setFontSize(m.value==='Not enough data'?16:25);doc.setTextColor(...ink);doc.text(clean(m.value),x+12,cardY+55);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(...muted);doc.text(clean(m.detail),x+12,cardY+72)});y=cardY+108;
 label('What the selected sales show');text(data.finding.summary,11,false,ink,17);
 label('Your next step');text(data.finding.next,11,false,ink,16);
 text('YOUR HOME',8.5,true,teal,4);text(data.specs,10,false,ink,12);
 text(data.finding.caution,9,false,muted,10);
 const photos=data.tableRows.filter(r=>r.photo?.imageData);
 text(`Listing photos: ${photos.length} of ${data.tableRows.length} selected properties available.`,9,false,muted,4);
 // Price and evidence graphics share the same rows used by the report; no invented adjustments.
 const rows=data.chartRows||[];
 if(rows.length){
  page('COMPARISON AT A GLANCE');title('The sales, at a glance','All selected homes are shown. Charts describe the evidence; they do not estimate market value.');
  text('Sale prices against your assessment',13,true,ink,4);text('Teal: used in the finding. Grey: not used. Dashed line: your assessment.',8.5,false,muted,15);
  const left=200,right=504,plotW=right-left,plotTop=y,max=Math.max(data.assessment||0,...rows.map(r=>r.price))*1.12,rowH=19;
  doc.setFontSize(8);doc.setFont('helvetica','normal');
  for(let i=0;i<=4;i++){const x=left+plotW*i/4;doc.setDrawColor(...line);doc.setLineWidth(.5);doc.line(x,plotTop-6,x,plotTop+rows.length*rowH-5);doc.setTextColor(...muted);doc.text(i===0?'$0':'$'+(max*i/4/1e6).toFixed(2)+'m',x,plotTop+rows.length*rowH+8,{align:'center'})}
  rows.forEach((r,i)=>{const yy=plotTop+i*rowH;doc.setFontSize(8);doc.setTextColor(...ink);const address=clean(r.address).replace(/,?\s+HALIFAX$/i,'');doc.text(doc.splitTextToSize(address,148)[0],margin,yy+8);doc.setFillColor(...(r.used?teal:[185,201,209]));doc.roundedRect(left,yy,Math.max(1,r.price/max*plotW),12,2,2,'F');doc.setTextColor(...ink);doc.text(money(r.price),right+10,yy+9)});
  if(data.assessment>0){const x=left+data.assessment/max*plotW;doc.setDrawColor(...ink);doc.setLineWidth(1.2);doc.setLineDashPattern([3,3],0);doc.line(x,plotTop-8,x,plotTop+rows.length*rowH-5);doc.setLineDashPattern([],0)}
  y=plotTop+rows.length*rowH+34;text('Unadjusted sale prices in CAD. Selected homes may include flagged transactions. No time, size or condition adjustments are applied.',8.5,false,muted,18);
  ensure(65+rows.length*17);text('Match and information coverage',13,true,ink,4);text('Navy: known-detail match / 100. Teal: data coverage %. These are not confidence ratings.',8.5,false,muted,12);
  const scoreLeft=200,scoreWidth=260,scoreTop=y;
  rows.forEach((r,i)=>{const yy=scoreTop+i*17;doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(...ink);doc.text(doc.splitTextToSize(clean(r.address).replace(/,?\s+HALIFAX$/i,''),148)[0],margin,yy+9);doc.setFillColor(...pale);doc.rect(scoreLeft,yy,scoreWidth,5,'F');doc.rect(scoreLeft,yy+7,scoreWidth,5,'F');if(r.score!==null&&r.score!==undefined){doc.setFillColor(...ink);doc.rect(scoreLeft,yy,scoreWidth*r.score/100,5,'F')}doc.setFillColor(...teal);doc.rect(scoreLeft,yy+7,scoreWidth*(r.coverage||0)/100,5,'F');doc.setTextColor(...muted);doc.text(`${r.score??'n/a'} / ${r.coverage||0}%`,scoreLeft+scoreWidth+14,yy+10)});
  y=scoreTop+rows.length*17+12;text('Missing details lower coverage. A high match can still omit important differences. See the appendix for weights, thresholds and flags.',8.5,false,muted,0);
 }
 page('SELECTED COMPARABLES');title('Your selected comparables','A maximum of 10 homes. Your selection and the report finding use the same records.');
 text(data.address,11,true,ink,3);text(data.specs,9,false,muted,9);text('Distance is straight-line, not driving distance; it can cross the Arm or harbour.',8.5,false,muted,12);
 autoTable(doc,{startY:y,head:[data.head.map(clean)],body:data.tableRows.map(r=>r.cells.map(clean)),margin:{top:79,right:margin,bottom:58,left:margin},theme:'plain',styles:{font:'helvetica',fontSize:8,cellPadding:7,overflow:'linebreak',textColor:ink,lineColor:line,lineWidth:0},headStyles:{fillColor:ink,fontSize:8,textColor:[255,255,255],cellPadding:7},alternateRowStyles:{fillColor:pale},columnStyles:{0:{cellWidth:181},1:{cellWidth:78},2:{cellWidth:58},3:{cellWidth:40},4:{cellWidth:44},5:{cellWidth:69},6:{cellWidth:62}},rowPageBreak:'avoid',showHead:'everyPage',didDrawPage:()=>{sections[doc.getCurrentPageInfo().pageNumber]='SELECTED COMPARABLES'}});
 y=doc.lastAutoTable.finalY+22;text('Only homes marked “Used in finding” contribute to the benchmark. Sources, transaction flags and missing information are listed in the appendix.',9,false,muted,0);
 if(photos.length){
  page('PROPERTY PHOTOGRAPHS');title('A closer look at the homes','Listing photos are reference material. The capture or listing date is not necessarily the photo date.');
  for(const row of photos){const p=row.photo,photoLimit=photos.length===1?330:190;const photoH=Math.min(photoLimit,width*p.height/p.width),required=photoH+115;ensure(required);text(row.cells[0].split('\n')[0],13,true,ink,5);const scale=Math.min(width/p.width,photoLimit/p.height),w=p.width*scale,h=p.height*scale;doc.setFillColor(...pale);doc.roundedRect(margin,y,width,h+14,5,5,'F');doc.addImage(p.imageData,'JPEG',margin+(width-w)/2,y+7,w,h);y+=h+28;text(p.provider+(p.imageTimestamp?' | Archived '+p.imageTimestamp.slice(0,4)+'-'+p.imageTimestamp.slice(4,6)+'-'+p.imageTimestamp.slice(6,8):' | Photo date unknown'),8.5,false,muted,3);if(p.attribution)text(p.attribution,8.5,false,muted,3);text(p.message||'Photo date and sale-date condition require review.',8.5,false,muted,3);for(const [url,name] of [[p.listingUrl,'View original listing'],[p.archiveUrl,'View archived listing']]){if(url){ensure(14);doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(...teal);doc.textWithLink(name,margin,y,{url});y+=14}}y+=15}
 }
 drawEvidence(doc,data,{page,text,title,label,getY:()=>y,setY:value=>{y=value},ensure,clean});
 const pages=doc.getNumberOfPages();
 for(let i=1;i<=pages;i++){doc.setPage(i);if(i>1){logo(margin,20,116);doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(...muted);doc.text(sections[i]||'ASSESSMENT REVIEW',572,41,{align:'right'});doc.setDrawColor(...line);doc.setLineWidth(.7);doc.line(margin,61,572,61)}doc.setDrawColor(...line);doc.setLineWidth(.6);doc.line(margin,752,572,752);doc.setFillColor(...teal);doc.rect(margin,752,27,2,'F');doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(...muted);doc.text('Halifax, Nova Scotia  |  Research report - not a formal appraisal',margin,771);doc.text(String(i).padStart(2,'0')+' / '+String(pages).padStart(2,'0'),572,771,{align:'right'})}
 return doc;
}
