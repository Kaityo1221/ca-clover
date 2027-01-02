// Shared QR countdown. Server timestamps are authoritative; no extra API polling.
export function mountRoomCountdown(root){
 let state=null,anchor=0,server=0,timer=null;
 const parse=v=>typeof v==="string"?Date.parse(v):NaN;
 const fmt=s=>String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
 const node=(tag,value)=>{const e=document.createElement(tag);e.textContent=value;return e};
 const panel=node("section","");panel.style.cssText="background:#123b2d;color:#fff;border-radius:16px;padding:16px;text-align:center;margin:12px 0";
 const label=node("div","🎤 TALK TIME"),clock=node("div","--:--"),bar=node("progress",""),hint=node("div","");
 clock.style.cssText="font-size:2.5rem;font-weight:800;font-variant-numeric:tabular-nums;color:#ffe09a";
 bar.max=100;bar.style.cssText="width:100%;accent-color:#e6c678";bar.setAttribute("aria-label","残り会話時間");
 hint.setAttribute("role","status");panel.append(label,clock,bar,hint);root.append(panel);panel.hidden=true;
 function tick(){
  if(!state)return;
  const duration=state.talkSeconds;
  if(state.finalized){clock.textContent="TIME UP!";clock.style.color="#ffe09a";bar.value=0;bar.hidden=duration===0;hint.textContent="最終集計";return}
  if(duration===0){clock.textContent="∞";clock.style.color="#ffe09a";bar.hidden=true;hint.textContent="時間制限なし";return}
  const end=parse(state.talkEndsAt),mid=parse(state.midpointAt),start=parse(state.talkStartedAt);
  if(!Number.isFinite(end)||!Number.isFinite(server)||!Number.isFinite(start)||end<=start){clock.textContent="--:--";clock.style.color="#ffe09a";bar.hidden=true;hint.textContent="時刻を同期しています";return}
  const now=server+Math.max(0,performance.now()-anchor),left=Math.max(0,Math.ceil((end-now)/1000));
  clock.textContent=left?fmt(left):"TIME UP!";
  const reduced=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  clock.style.color=left>0&&left<=10?(reduced||Math.floor(now/500)%2===0?"#ff7777":"#ffe09a"):"#ffe09a";
  bar.hidden=false;bar.value=Math.max(0,Math.min(100,100*(end-now)/(end-start)));
  const message=left===0?"最終集計を待っています":Number.isFinite(mid)&&mid>now&&!Array.isArray(state.midpoint)?"疑惑速報まで "+fmt(Math.ceil((mid-now)/1000)):"会話タイム";
  if(hint.textContent!==message)hint.textContent=message;
 }
 function hide(){if(timer!==null)clearInterval(timer);timer=null;state=null;panel.hidden=true;}
 return {update(value){if(!value||![0,120,180,300].includes(value.talkSeconds)){hide();return}const next=parse(value.serverNow);const same=state&&state.talkStartedAt===value.talkStartedAt;if(same&&Number.isFinite(server)&&Number.isFinite(next)&&next<server)return;if(!same||next!==server){server=next;anchor=performance.now()}state=value;panel.hidden=false;tick();if(timer===null)timer=setInterval(tick,250)},hide,destroy(){hide();panel.remove()}};
}
