// Same private prompt wording as the handoff screen. Only render a verified own prompt.
export function escapePrompt(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
export function validOwnPrompt(value){
 return value?.phase==="ready"&&Number.isInteger(value.number)&&value.number>=1&&value.number<=12&&
  typeof value.prompt==="string"&&[...value.prompt].length>=1&&[...value.prompt].length<=80&&typeof value.mimikyu==="boolean";
}
export function privateRoomPrompt(value){
 if(!validOwnPrompt(value))return "";
 return (value.mimikyu?'<div class="zg-role-reveal">あなたはミミッキュです<br>ゾロアークのふりをして、<br>村人達を欺こう</div>':'')+
 '<span>あなたのお題</span><strong class="zg-private-name" style="color:#fde047;font-size:clamp(32px,9vw,56px);overflow-wrap:anywhere">'+escapePrompt(value.prompt)+'</strong>'+
 '<div>他の人にばれないように、<br><strong style="color:#86efac">自分だけで覚えてね！</strong></div>';
}
