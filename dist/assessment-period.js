export const ROLL_2026_SOURCE='https://www.pvsc.ca/sites/default/files/shared/2026%20ASSESSMENT%20ROLL%20MEDIA%20KIT%20-%20FINAL.pdf';
const valid=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
export function salesWindow(date){
 if(!valid(date))return null;
 const shift=months=>{const d=new Date(date+'T12:00:00Z'),day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+months);const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(day,last));return d.toISOString().slice(0,10)};
 return {saleStart:shift(-6),saleEnd:shift(6)};
}
export function assessmentPeriod(year=new Date().getFullYear()){
 if(!/^\d{4}$/.test(String(year))||Number(year)<1900||Number(year)>2200)return null;
 const valuationDate=(Number(year)-1)+'-01-01';
 return {assessmentYear:String(year),valuationDate,...salesWindow(valuationDate)};
}
export function validSalesRange(p){return valid(p.saleStart)&&valid(p.saleEnd)&&p.saleStart<=p.saleEnd}
export function inSalesRange(date,p){if(!valid(date))return false;if(p.saleStart!==undefined||p.saleEnd!==undefined)return validSalesRange(p)&&date>=p.saleStart&&date<=p.saleEnd;return Number(date.slice(0,4))===Number(p.saleYear)}
export function rangeLabel(p){return p.saleStart!==undefined||p.saleEnd!==undefined?`${p.saleStart||'Unknown'} to ${p.saleEnd||'Unknown'}`:String(p.saleYear??p.year??'Unknown')}
export function searchIsStale(search,p,radius){return search&&(search.saleStart!==p.saleStart||search.saleEnd!==p.saleEnd||Number(search.radius)!==Number(radius))}
export function updatePeriodDefaults(property,edited={}){
 const period=assessmentPeriod(property.assessmentYear);if(!period)return [];
 const changed=[];if(!edited.valuationDate){property.valuationDate=period.valuationDate;changed.push('valuationDate')}
 const range=salesWindow(property.valuationDate);if(range&&!edited.saleStart&&!edited.saleEnd)for(const k of ['saleStart','saleEnd']){property[k]=range[k];changed.push(k)}return changed;
}
export function salesPeriodHelp(){return 'Default: six months before and after the market valuation date, inclusive. Edit the range if needed. This is a research filter, not a universal PVSC admissibility rule; sale prices are not time-adjusted.'}
