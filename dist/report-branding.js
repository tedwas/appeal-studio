// Reuse the site's actual wordmark styling and Halifax illustration in local PDFs.
let cached;
async function rasterImage(url){
 const img=new Image();img.src=url;await img.decode();
 const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=1060;
 canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
 return {data:canvas.toDataURL('image/png'),width:canvas.width,height:canvas.height};
}
function wordmark(){
 const brand=document.querySelector('header .brand'),style=getComputedStyle(brand);
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),size=32,spacing=-size/24;
 const runs=[['⚓ ',700],['appeal',700],['studio',400]];
 const font=weight=>`${weight} ${size}px ${style.fontFamily}`;
 let width=0;for(const [text,weight] of runs){ctx.font=font(weight);for(const char of text)width+=ctx.measureText(char).width+spacing}
 canvas.width=Math.ceil(width+8)*3;canvas.height=48*3;ctx.scale(3,3);ctx.fillStyle=style.color;ctx.textBaseline='middle';let x=4;
 for(const [text,weight] of runs){ctx.font=font(weight);for(const char of text){ctx.fillText(char,x,24);x+=ctx.measureText(char).width+spacing}}
 return {data:canvas.toDataURL('image/png'),width:canvas.width,height:canvas.height};
}
export async function loadReportBranding(){
 if(!cached)cached=(async()=>{await document.fonts.ready;return {wordmark:wordmark(),harbour:await rasterImage(new URL('./halifax-harbour.svg',import.meta.url).href)}})().catch(e=>{cached=null;throw e});
 return cached;
}
