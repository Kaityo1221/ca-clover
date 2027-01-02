export function medalPlayerLabel(state,number){const name=state?.playerNames?.[String(number)];return number+'番'+(typeof name==='string'&&name.trim()?' '+name:'')}
export function medalAnnouncements(state){
 const root=document.createElement("div");
 const add=(tag,value)=>{const e=document.createElement(tag);e.textContent=value;root.append(e)};
 if(Array.isArray(state?.midpoint)){
  add("h3","📣 疑惑速報！");
  add("p",state.midpoint.length?"最も疑われているのは "+state.midpoint.map(n=>medalPlayerLabel(state,n)).join("・")+"！":"まだ疑惑メダルは投げられていません");
  add("p","投票者・獲得枚数は秘密");
 }
 if(state?.finalized&&Array.isArray(state.finalTotals)){
  add("h3","🪙 疑惑メダル集計");
  for(const p of state.finalTotals)add("p",medalPlayerLabel(state,p.number)+"："+p.total+"枚");
  add("p","投票者と投票先の組み合わせは非公開です。");
 }
 return root;
}

// Server-confirmed announcements only; first snapshot is a static catch-up.
export function createMedalShow(){
 let key='',seenMid=false,seenFinal=false,overlay=null,timers=[];
 const clear=()=>{for(const t of timers)clearTimeout(t);timers=[];overlay?.remove();overlay=null};
 const later=(fn,ms)=>timers.push(setTimeout(fn,ms));
 const add=(parent,tag,text)=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e};
 function show(state,final){
  clear();if(typeof document==='undefined'||!document.body||document.hidden)return;
  if(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const panel=document.createElement('section');overlay=panel;panel.setAttribute('role','status');panel.style.cssText='position:fixed;inset:0;z-index:9999;background:#071b15ed;color:#ffe09a;display:grid;place-content:center;padding:20px;text-align:center;overflow:auto';
  const card=add(panel,'div','');card.style.cssText='background:#123b2d;border:2px solid #e6c678;border-radius:20px;padding:24px;max-width:480px;overflow-wrap:anywhere';
  const heading=add(card,'h2',final?'TIME UP!':'⚡ 疑惑速報 ⚡');heading.style.cssText='font-size:2rem;color:#ffe09a';
  const body=add(card,'div',final?'疑惑メダル集計結果を発表します……':'現在、最も疑われているのは……');
  const close=add(card,'button','閉じる');close.type='button';close.onclick=clear;document.body.append(panel);
  if(typeof card.animate==='function')card.animate([{opacity:0,transform:'scale(.95)'},{opacity:1,transform:'scale(1)'}],{duration:300});
  if(!final){later(()=>{body.textContent=state.midpoint.length?state.midpoint.map(n=>medalPlayerLabel(state,n)).join('・')+'！':'まだ疑惑メダルは投げられていません';add(body,'p','投票者・獲得枚数は秘密')},2000);later(clear,5000);return}
  const totals=[...state.finalTotals].sort((a,b)=>a.total-b.total||a.number-b.number);
  later(()=>{heading.textContent='FINAL RESULT';body.textContent='';},1200);
  totals.forEach((p,i)=>later(()=>{const row=add(body,'p',medalPlayerLabel(state,p.number)+'：'+p.total+'枚');if(p.total>0&&p.total===totals.at(-1).total)row.style.cssText='border:1px solid #e6c678;padding:8px;border-radius:8px;font-weight:bold'},1500+i*350));
  later(()=>{add(body,'p','さあ、正体を確かめよう！')},1500+totals.length*350);
  later(clear,Math.max(6000,3500+totals.length*350));
 }
 return {update(state){if(!state?.talkStartedAt)return;const k=state.talkStartedAt;const mid=Array.isArray(state.midpoint),final=state.finalized&&Array.isArray(state.finalTotals);if(k!==key){clear();key=k;seenMid=mid;seenFinal=final;return}if(final&&!seenFinal){seenFinal=true;seenMid=true;show(state,true)}else if(mid&&!seenMid){seenMid=true;if(!final)show(state,false)}},hide:clear};
}

// Shared private medal controls for QR guests and playing hosts.
export function mountRoomMedals(root,call,onState=()=>{}, {showAnnouncements=true}={}){
 let busy=false, state=null, pending=null, generation=0, flight=null;
 const clearFlight=()=>{if(flight){flight.cancel();flight=null}};
 function animateAward(target){clearFlight();const row=Array.from(root.querySelectorAll('[data-medal-target]')).find(n=>n.dataset.medalTarget===target);if(!row)return;const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduced||typeof row.animate!=='function')return;const coin=el('span','🪙');coin.setAttribute('aria-hidden','true');coin.style.cssText='position:absolute;right:16px;top:50%;pointer-events:none;font-size:28px;z-index:2';row.append(coin);const a=coin.animate([{transform:'translate(-120px,65px) scale(.65)',opacity:0},{opacity:1,offset:.2},{transform:'translate(0,-50%) scale(1.2)',opacity:1,offset:.8},{transform:'translate(0,-50%) scale(.6)',opacity:0}],{duration:650,easing:'ease-out'});flight=a;a.onfinish=a.oncancel=()=>{coin.remove();if(flight===a)flight=null};}
 let notice='';const show=createMedalShow();
 const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
 function render(){
  clearFlight();root.replaceChildren();if(!state)return;
  const table=el('section','');table.style.cssText='background:#123b2d;color:#fff;border:1px solid #bca05d;border-radius:18px;padding:14px;display:grid;gap:9px';root.append(table);
  table.append(el("h3","🪙 疑惑メダル"),el("p","残り "+state.remaining+" / 3枚"));
  if(showAnnouncements){root.append(medalAnnouncements(state));show.update(state)}
  if(state.finalized)table.append(el("p","受付終了"));
  else table.append(el("p","投票先は非公開。確定後は取消できません。"));
  const targets=state.players||[];const numbers=new Set(targets.map(p=>p.number));const own=Object.keys(state.playerNames||{}).map(Number).filter(n=>Number.isInteger(n)&&!numbers.has(n));
  const rows=[...targets,...(own.length===1?[{number:own[0],self:true}]:[])].sort((a,b)=>a.number-b.number);
  for(const p of rows){
   if(!Number.isInteger(p.number)||(!p.self&&typeof p.id!=="string"))continue;
   const row=el("div","");row.style.cssText="position:relative;display:flex;align-items:center;gap:10px;background:#214d3d;border-radius:12px;padding:10px;min-width:0";const label=el("span",medalPlayerLabel(state,p.number)+(p.self?"（あなた）":""));label.style.cssText="flex:1;min-width:0;overflow-wrap:anywhere;color:#fff";row.append(label);table.append(row);if(p.self)continue;row.dataset.medalTarget=p.id;
   const b=el("button","🪙");b.type="button";b.className="zg-btn secondary";b.style.cssText="flex:0 0 46px;width:46px;height:46px;border-radius:50%;padding:0;background:#e6c678;color:#123b2d;font-size:23px;border:1px solid #ffe09a";b.setAttribute("aria-label",medalPlayerLabel(state,p.number)+"へ1枚");
   b.disabled=state.finalized||busy||(!state.remaining&&!pending)||Boolean(pending&&pending.targetId!==p.id);
   b.onclick=async()=>{
    if(b.disabled||busy)return;
    if(!pending){if(!confirm(medalPlayerLabel(state,p.number)+"へ1枚渡しますか？ 確定後は取消できません。"))return;pending={targetId:p.id,requestId:crypto.randomUUID()}}
    const g=generation;let awarded=false;notice='';busy=true;render();
    try{const r=await call({action:"medalAward",...pending});if(g!==generation)return;if(!r.medals||r.medals.accepted!==true)throw Error('award_not_confirmed');state=r.medals;onState(state);pending=null;awarded=true;notice='メダルを1枚渡しました。'}
    catch(e){if(g===generation){root.append(el("p","送信結果を確認できません。同じ相手への再送で確認してください。"));}}
    finally{busy=false;if(g===generation){render();if(awarded)animateAward(p.id);if(pending)root.append(el("p","同じ相手への再送で確認してください。"))}}
   };row.append(b);
  }
  if(notice){const msg=el('p',notice);msg.setAttribute('role','status');table.append(msg)}
 }
 return {async refresh(){const g=generation;if(busy)return;try{const r=await call({action:"medalStatus"});if(g===generation){state=r.medals;onState(state);render()}}catch{if(g===generation){state=null;onState(null);root.replaceChildren(el("p","疑惑メダルは現在利用できません。"))}}},hide(){generation++;show.hide();clearFlight();notice='';pending=null;state=null;onState(null);root.replaceChildren()},render};
}
