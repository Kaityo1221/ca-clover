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
// Shared private medal controls for QR guests and playing hosts.
export function mountRoomMedals(root,call,onState=()=>{}, {showAnnouncements=true}={}){
 let busy=false, state=null, pending=null, generation=0;
 const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
 function render(){
  root.replaceChildren();if(!state)return;
  root.append(el("h3","🪙 疑惑メダル"),el("p","残り "+state.remaining+" / 3枚"));
  if(showAnnouncements)root.append(medalAnnouncements(state));
  if(state.finalized){root.append(el("p","受付終了"));return}
  if(!state.remaining&&!pending)return;
  root.append(el("p","投票先は非公開。確定後は取消できません。"));
  for(const p of state.players||[]){
   if(!Number.isInteger(p.number)||typeof p.id!=="string")continue;
   const b=el("button",medalPlayerLabel(state,p.number)+"へ1枚");b.type="button";b.className="zg-btn secondary";
   b.disabled=busy||Boolean(pending&&pending.targetId!==p.id);
   b.onclick=async()=>{
    if(busy)return;
    if(!pending){if(!confirm(medalPlayerLabel(state,p.number)+"へ1枚渡しますか？ 確定後は取消できません。"))return;pending={targetId:p.id,requestId:crypto.randomUUID()}}
    const g=generation;busy=true;render();
    try{const r=await call({action:"medalAward",...pending});if(g!==generation)return;state=r.medals;onState(state);pending=null}
    catch(e){if(g===generation){root.append(el("p","送信結果を確認できません。同じ相手への再送で確認してください。"));}}
    finally{busy=false;if(g===generation){render();if(pending)root.append(el("p","同じ相手への再送で確認してください。"))}}
   };root.append(b);
  }
 }
 return {async refresh(){const g=generation;if(busy)return;try{const r=await call({action:"medalStatus"});if(g===generation){state=r.medals;onState(state);render()}}catch{if(g===generation){state=null;onState(null);root.replaceChildren(el("p","疑惑メダルは現在利用できません。"))}}},hide(){generation++;state=null;onState(null);root.replaceChildren()},render};
}
