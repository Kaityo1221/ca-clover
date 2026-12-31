// NEW RECORD only. Canvas creation and explicit preview/share lifecycle adapted
// from YEAR BOOK Rev.2.3; no dependency on its view or mutation of its files.
export const PNG_WIDTH=1080, PNG_HEIGHT=1920;
// Explicit platform Japanese font fallbacks; no external font resource.
const FONT='"Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", "Meiryo", sans-serif';
const C={green:'#164332',deep:'#102f25',white:'#f9f5e7',gold:'#f5d27d'};
function text(ctx,s,x,y,size,color=C.white,weight='normal'){
 ctx.font=weight+' '+size+'px '+FONT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(String(s),x,y);
}
function linesAt(ctx,value,size,maxWidth,weight){
 ctx.font=weight+' '+size+'px '+FONT;
 const lines=[];for(const para of String(value).split('\n')){
  let line='';for(const ch of Array.from(para)){if(line&&ctx.measureText(line+ch).width>maxWidth){lines.push(line);line=ch;}else line+=ch;}lines.push(line);
 }return lines;
}
function block(ctx,value,x,y,w,h,maxSize,{color=C.white,weight='normal',minSize=12}={}){
 for(let size=maxSize;size>=minSize;size--){
  const lines=linesAt(ctx,value,size,w,weight),lh=size*1.3;
  if(lines.length*lh<=h && lines.every(s=>ctx.measureText(s).width<=w)){
   lines.forEach((s,i)=>text(ctx,s,x,y+h/2+(i-(lines.length-1)/2)*lh,size,color,weight));
   return {lines:lines.length,size,top:y,bottom:y+h,maxWidth:w};
  }
 }
 throw Error('PNG text does not fit');
}
function panel(ctx,x,y,w,h,r,color,stroke){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}
}
function gemTint(color,amount){
 const n=Number.parseInt(color.slice(1),16),rgb=[n>>16&255,n>>8&255,n&255],target=amount>=0?[255,255,255]:[13,39,32],a=Math.abs(amount);
 return 'rgb('+rgb.map((v,i)=>Math.round(v+(target[i]-v)*a)).join(',')+')';
}
function gem(ctx,x,y,r,color){
 ctx.save();ctx.translate(x,y);
 const p=[[0,-1],[.83,-.23],[.70,.45],[0,1],[-.70,.45],[-.83,-.23]],c=[0,-.08],u=[-.32,-.30],v=[.32,-.30],l=[-.28,.28],q=[.28,.28];
 const path=points=>{ctx.beginPath();points.forEach(([a,b],i)=>i?ctx.lineTo(a*r,b*r):ctx.moveTo(a*r,b*r));ctx.closePath();};
 // A real faceted silhouette: deep rim, individually tinted cut surfaces and reflections.
 path(p);ctx.fillStyle=gemTint(color,-.42);ctx.fill();ctx.save();ctx.clip();
 const faces=[
  [[p[0],p[5],u],.48,.08],[[p[0],u,v],.82,.18],[[p[0],v,p[1]],.24,-.22],
  [[p[5],p[4],l,u],.22,-.34],[[u,l,c,v],.46,-.08],
  [[v,c,q,p[1]],.16,-.36],[[p[1],q,p[2]],.05,-.46],
  [[p[4],p[3],l],-.08,-.56],[[l,p[3],q,c],.18,-.42],[[q,p[3],p[2]],.12,-.48]
 ];
 for(const [points,a,b] of faces){path(points);const g=ctx.createLinearGradient(-r*.48,-r*.85,r*.48,r*.95);g.addColorStop(0,gemTint(color,a));g.addColorStop(1,gemTint(color,b));ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#ffffff24';ctx.lineWidth=Math.max(.45,r*.018);ctx.stroke();}
 // Reflected light on the upper crown, not a drawn white cross.
 ctx.beginPath();ctx.moveTo(-r*.70,-r*.26);ctx.lineTo(0,-r*.92);ctx.lineTo(r*.55,-r*.39);ctx.strokeStyle='#ffffffb8';ctx.lineWidth=Math.max(.7,r*.034);ctx.lineJoin='round';ctx.stroke();
 ctx.restore();path(p);ctx.strokeStyle=gemTint(color,.55);ctx.lineWidth=Math.max(.8,r*.038);ctx.stroke();ctx.restore();
}
function cloverJewel(ctx,x,y,r){
 ctx.save();ctx.translate(x,y);
 // soft green halo limited to the original hero-art region
 const halo=ctx.createRadialGradient(0,0,r*.08,0,0,r*1.47);halo.addColorStop(0,'#8ee99b55');halo.addColorStop(.55,'#73d98b23');halo.addColorStop(1,'#73d98b00');ctx.fillStyle=halo;ctx.beginPath();ctx.arc(0,0,r*1.47,0,Math.PI*2);ctx.fill();
 ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(r*.16,r*.58,r*.43,r*.83);ctx.lineWidth=r*.115;ctx.lineCap='round';ctx.strokeStyle='#78c565';ctx.stroke();
 const leaf=()=>{ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-r*.12,-r*.20,-r*.66,-r*.43,-r*.55,-r*.79);ctx.bezierCurveTo(-r*.48,-r*1.02,-r*.19,-r*1.09,0,-r*.88);ctx.bezierCurveTo(r*.20,-r*1.09,r*.48,-r*1.02,r*.55,-r*.79);ctx.bezierCurveTo(r*.66,-r*.43,r*.12,-r*.20,0,0);ctx.closePath();};
 for(let i=0;i<4;i++){
  ctx.save();ctx.rotate(Math.PI/4+i*Math.PI/2);
  leaf();const base=ctx.createLinearGradient(-r*.56,-r*.96,r*.41,-r*.04);base.addColorStop(0,'#e8f8a1');base.addColorStop(.20,'#a8e77c');base.addColorStop(.53,'#63b94a');base.addColorStop(.79,'#2e873b');base.addColorStop(1,'#174d31');ctx.fillStyle=base;ctx.fill();ctx.save();ctx.clip();
  const gloss=ctx.createRadialGradient(-r*.29,-r*.72,0,-r*.29,-r*.72,r*.47);gloss.addColorStop(0,'#ffffff72');gloss.addColorStop(.55,'#ffffff12');gloss.addColorStop(1,'#ffffff00');ctx.fillStyle=gloss;ctx.fillRect(-r,-r*1.2,2*r,1.3*r);
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-r*.06,-r*.47,0,-r*.87);ctx.strokeStyle='#e8ffb770';ctx.lineWidth=r*.017;ctx.stroke();ctx.restore();
  leaf();ctx.strokeStyle='#b8ed9166';ctx.lineWidth=r*.018;ctx.stroke();ctx.restore();
 }
 const center=ctx.createRadialGradient(-r*.018,-r*.025,0,0,0,r*.12);center.addColorStop(0,'#ebffd5');center.addColorStop(.45,'#a6e78d');center.addColorStop(1,'#367a41');ctx.fillStyle=center;ctx.beginPath();ctx.arc(0,0,r*.09,0,Math.PI*2);ctx.fill();ctx.restore();
}
function clover(ctx,x,y,r){
 ctx.save();ctx.translate(x,y);ctx.fillStyle='#87ca85';for(let i=0;i<4;i++){ctx.save();ctx.rotate(Math.PI/4+i*Math.PI/2);ctx.beginPath();ctx.ellipse(0,-r*.48,r*.40,r*.59,0,0,Math.PI*2);ctx.fill();ctx.restore();}
 ctx.strokeStyle='#87ca85';ctx.lineWidth=r*.13;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(r*.18,r*.62,r*.46,r*.85);ctx.stroke();ctx.restore();
}
function icon(ctx,image,x,y,r){
 if(image){try{const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;if(w>0&&h>0){
  const z=2*r/Math.min(w,h);ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.clip();
  try{ctx.drawImage(image,x-w*z/2,y-h*z/2,w*z,h*z);}finally{ctx.restore();}
  return true;}}catch{/* known-safe fallback */}}
 clover(ctx,x,y,r*.92);return false;
}
// Pure rendering over a supplied Canvas; layout reflects the approved content.
// No network access, DOM capture, hidden URLs, raw record IDs or auth data.
export function drawRecordCard(canvas,model,image){
 canvas.width=PNG_WIDTH;canvas.height=PNG_HEIGHT;const ctx=canvas.getContext('2d');
 if(!ctx)throw Error('Canvas unavailable');
 const bg=ctx.createLinearGradient(0,0,1080,1920);bg.addColorStop(0,C.green);bg.addColorStop(.52,'#21513d');bg.addColorStop(1,C.deep);
 ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1920);
 ctx.strokeStyle=C.gold;ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(34,34,1012,1852,42);ctx.stroke();
 ctx.strokeStyle='#f5d27d55';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(49,49,982,1822,34);ctx.stroke();
 // Subtle star points and clover jewel, one per achieved record.
 for(let i=0;i<28;i++){const x=76+(i*199)%928,y=84+(i*113)%375;ctx.fillStyle=i%3===0?'#f5d27d99':'#ffffff55';ctx.beginPath();ctx.arc(x,y,i%3===0?3:2,0,Math.PI*2);ctx.fill();}
 cloverJewel(ctx,540,230,100);text(ctx,'CA CLOVER',540,106,39,C.gold,'bold');
 model.records.forEach((r,i)=>gem(ctx,540+(i-(model.records.length-1)/2)*92,305,40,r.color));
 const fit={};
 fit.title=block(ctx,model.title,540,362,950,86,68,{color:C.gold,weight:'bold'});
 text(ctx,'達成チェックイン人数',540,485,37);
 fit.count=block(ctx,model.countText,540,525,940,176,150,{weight:'bold'});
 const rowHeight=[0,168,135,104][model.records.length];const recordStart=740+(334-(model.records.length*rowHeight+(model.records.length-1)*11))/2;model.records.forEach((r,i)=>{
  const y=recordStart+i*(rowHeight+11),offset=(rowHeight-104)/2;panel(ctx,95,y,890,rowHeight,20,'#143829',r.color);
  gem(ctx,153,y+52+offset,28,r.color);
  block(ctx,r.jp,380,y+7+offset,400,51,36,{color:r.color,weight:'bold'});
  block(ctx,r.en,380,y+60+offset,400,32,23,{color:r.color});
  block(ctx,r.deltaText,805,y+12+offset,260,80,52,{color:r.color,weight:'bold'});
 });
 const separator=1090;ctx.strokeStyle='#f5d27d55';ctx.beginPath();ctx.moveTo(95,separator);ctx.lineTo(985,separator);ctx.stroke();
 panel(ctx,95,1115,890,198,24,'#0f3327');
 icon(ctx,image,187,1214,70);
 fit.community=block(ctx,model.communityName,625,1126,680,99,49,{weight:'bold'});
 fit.event=block(ctx,model.categoryLabel,625,1225,680,46,32);
 text(ctx,model.dateText,625,1290,29,C.gold);
 fit.message=block(ctx,model.message,540,1342,900,220,44,{color:C.gold,weight:'bold'});
 fit.category=block(ctx,model.comment,540,1580,900,186,40);
 ctx.strokeStyle='#f5d27d88';ctx.beginPath();ctx.moveTo(115,1791);ctx.lineTo(965,1791);ctx.stroke();
 fit.signature=block(ctx,model.signature,540,1810,920,54,31,{color:C.gold});
 return fit;
}
export async function createRecordFile(model,image){
 const canvas=document.createElement('canvas');
 await document.fonts?.ready;
 drawRecordCard(canvas,model,image);
 const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG creation failed')),'image/png'));
 return new File([blob],model.fileName,{type:'image/png'});
}
// Only sources already filtered by existing communityMedalSources are supplied.
// Probe CORS with tiny canvas before allowing the image into the final PNG.
export async function loadRecordIcon(sources,{timeoutMs=1200}={}){
 for(const src of (sources||[]).slice(0,2)){
  try{
   const img=await new Promise((resolve,reject)=>{
    const i=new Image();i.crossOrigin='anonymous';i.referrerPolicy='no-referrer';let done=false;
    const complete=ok=>{if(done)return;done=true;clearTimeout(timer);i.onload=i.onerror=null;ok?resolve(i):reject(Error('icon unavailable'));};
    const timer=setTimeout(()=>complete(false),timeoutMs);i.onload=()=>complete(true);i.onerror=()=>complete(false);i.src=src;
   });
   const probe=document.createElement('canvas');probe.width=probe.height=1;const ctx=probe.getContext('2d');
   ctx.drawImage(img,0,0,1,1);ctx.getImageData(0,0,1,1);return img;
  }catch{/* next registered source, then clover */}
 }return null;
}
export async function previewRecord(model,image,root,{isCurrent=()=>true}={}){
 const file=await createRecordFile(model,image);
 if(!root.isConnected||!isCurrent())return ()=>{};
 const url=URL.createObjectURL(file),previousFocus=document.activeElement,previousScroll=root.scrollTop;
 const panel=document.createElement('section');panel.className='nr-preview';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','NEW RECORD 完成画像');
 const add=(tag,value,cls)=>{const n=document.createElement(tag);n.textContent=value;if(cls)n.className=cls;panel.append(n);return n;};
 add('h2','完成した記念画像');const preview=add('img','','nr-preview-image');preview.alt='最高記録の記念画像';preview.width=PNG_WIDTH;preview.height=PNG_HEIGHT;
 const status=add('p','画像を準備しています…','nr-preview-status');status.setAttribute('role','status');
 const save=add('a','画像を保存','nr-secondary');save.download=file.name;save.setAttribute('aria-disabled','true');
 const share=add('button','共有する','nr-secondary');share.type='button';share.disabled=true;
 const back=add('button','戻る','nr-secondary');back.type='button';
 let supported=false,disposed=false;try{supported=typeof navigator.share==='function'&&navigator.canShare?.({files:[file]})===true;}catch{}
 share.hidden=!supported;
 const dispose=()=>{if(disposed)return;disposed=true;panel.remove();root.classList.remove('nr-preview-active');URL.revokeObjectURL(url);if(root.isConnected){root.scrollTop=previousScroll;if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});}};
 back.onclick=dispose;
 save.onclick=e=>{if(disposed||!isCurrent()||!save.href||save.getAttribute('aria-disabled')==='true')e.preventDefault();else status.textContent='画像の保存を開始しました。';};
 share.onclick=async()=>{if(disposed||!isCurrent()||share.disabled)return;share.disabled=true;
  try{await navigator.share({files:[file]});if(!disposed)status.textContent='共有メニューが終了しました。';}
  catch(e){if(!disposed)status.textContent=e?.name==='AbortError'?'共有をキャンセルしました。':'共有できませんでした。画像保存をお試しください。';}
  finally{if(!disposed)share.disabled=false;}
 };
 preview.onload=()=>{if(disposed||!isCurrent())return;save.href=url;save.removeAttribute('aria-disabled');share.disabled=!supported;status.textContent=supported?'「画像を保存」か「共有する」を選択してください。':'共有非対応のため、画像を保存できます。';};
 preview.onerror=()=>{if(!disposed)status.textContent='画像の読み込みに失敗しました。戻ってもう一度お試しください。';};
 root.append(panel);root.classList.add('nr-preview-active');root.scrollTop=0;preview.src=url;back.focus({preventScroll:true});return dispose;
}
