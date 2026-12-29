// Adapted from the existing CA Clover pages: docs/community-icon.js url()
// and docs/stamp-rally.html .medal/.medalinner (2D fallback).
// This is a community-icon medal for YEAR BOOK, not an owned/engraved 3D medal.
export function communityMedalSources(client,community){
 if(!community)return [];
 const original=community.avatar_url||'';
 let thumb='';
 if(community.avatar_thumbnail_path){
  try{const data=client.storage.from('community-icon-thumbs').getPublicUrl(community.avatar_thumbnail_path).data;thumb=data.publicUrl+(community.avatar_last_changed_at?'?v='+encodeURIComponent(community.avatar_last_changed_at):'');}catch{}
 }
 // Production: existing same-site images, public thumbnail bucket, and registered Niantic original images.
 return [...new Set([thumb,original].filter(Boolean))].filter(value=>{
  try{const u=new URL(value,globalThis.location.href);return !u.username&&!u.password&&(u.origin===globalThis.location.origin||(u.origin==='https://wgiittrvgtiosogyhfcl.supabase.co'&&u.pathname.startsWith('/storage/v1/object/public/community-icon-thumbs/'))||(u.origin==='https://niantic-social-api.nianticlabs.com'&&value===original));}catch{return false;}
 });
}

export function render2DCommunityMedal(image){
 const w=image?.naturalWidth||image?.width,h=image?.naturalHeight||image?.height;
 if(!w||!h)return null;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 // Same existing gold/white/gold gradient and 5:78 ring ratio, circular cover crop.
 const cx=128,outer=128,inner=outer-(256*5/78);
 const g=ctx.createLinearGradient(0,0,256,256);
 g.addColorStop(0,'#f8e3bf');g.addColorStop(.5,'#fff');g.addColorStop(1,'#edc993');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cx,outer,0,2*Math.PI);ctx.fill();
 ctx.fillStyle='#eef2e9';ctx.beginPath();ctx.arc(cx,cx,inner,0,2*Math.PI);ctx.fill();
 ctx.save();ctx.beginPath();ctx.arc(cx,cx,inner,0,2*Math.PI);ctx.clip();
 const diameter=2*inner,scale=diameter/Math.min(w,h)*.97,dw=w*scale,dh=h*scale;
 if('filter'in ctx)ctx.filter='saturate(1.12) contrast(1.06)';
 ctx.drawImage(image,cx-dw/2,cx-dh/2,dw,dh);ctx.restore();
 // Detect tainted sources before they can affect the share image.
 ctx.getImageData(cx,cx,1,1);
 return canvas;
}

export async function prepare2DCommunityMedal(sources,{timeoutMs=1800}={}){
 for(const src of sources||[]){
  try{
   const img=await new Promise((resolve,reject)=>{
    const i=new Image();i.crossOrigin='anonymous';i.referrerPolicy='no-referrer';
    const end=(ok)=>{clearTimeout(timer);i.onload=i.onerror=null;ok?resolve(i):reject(new Error('medal image unavailable'));};
    const timer=setTimeout(()=>end(false),timeoutMs);
    i.onload=()=>end(true);i.onerror=()=>end(false);i.src=src;
   });
   const medal=render2DCommunityMedal(img);if(medal)return medal;
  }catch{/* try existing original; caller uses common clover if unavailable */}
 }
 return null;
}
