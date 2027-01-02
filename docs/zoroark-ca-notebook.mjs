const URL_ROOT="https://raw.githubusercontent.com/Kaityo1221/Global-EN-Trainer/main/data/";
const clean=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const artworkRoot="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/";
function artwork(p){const raw=String(p?.no??"");const n=Number(raw);return /^\d+$/.test(raw)&&Number.isSafeInteger(n)&&n>0&&n<=1025?artworkRoot+n+".png":""}
const levelOptions=[["","未設定"],["easy","初級"],["normal","中級"],["hard","上級"]];
export function mountCANotebook({host,gateway,onBack,adminCreate=false}){
 const style=document.createElement("style");
 style.textContent=".zim{max-width:700px;margin:auto}.zim-pair{display:grid;grid-template-columns:1fr 24px 1fr;gap:8px;align-items:center;margin:12px 0}.zim-poke{min-width:0;min-height:96px;border:2px solid #bef264;border-radius:18px;background:#f7fee7;font-size:clamp(18px,4vw,26px);font-weight:900;color:#365314;overflow-wrap:anywhere}.zim-poke{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:10px;text-align:center}.zim-poke small{display:block;font-size:14px}.zim-poke-name{display:block}.zim-poke img{width:88px;height:88px;max-width:100%;object-fit:contain}.zim-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.zim-tabs button{border:1px solid #bef264;border-radius:12px;background:#f7fee7;color:#365314;padding:10px 13px;font:inherit;font-weight:800}.zim-tabs button[aria-pressed=true],.zim-tabs button[aria-selected=true]{background:#a3e635}.zim-input{font:inherit;width:100%;min-width:0;box-sizing:border-box;border:1px solid #bef264;border-radius:11px;padding:11px;color:#1f2937;background:#fff;font-size:16px}.zim-note{min-height:90px;resize:vertical}.zim-label{display:block;margin:14px 0 6px;font-weight:850;color:#365314}.zim-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.zim-act{border:0;border-radius:12px;padding:11px 14px;background:#84cc16;color:#365314;font:inherit;font-weight:900}.zim-act.alt{border:1px solid #bef264;background:#f7fee7}.zim-act.danger{background:#fee2e2;color:#7f1d1d}.zim-msg{padding:12px;border:1px solid #fed7aa;border-radius:12px;background:#fffbeb;color:#854d0e;margin:12px 0}.zim-list-card{border:1px solid #d9f99d;border-radius:14px;margin:11px 0;padding:12px;overflow-wrap:anywhere}.zim-list-card summary{font-weight:850;cursor:pointer;font-size:17px}.zim-list-card summary:focus-visible,.zim-act:focus-visible,.zim-tabs button:focus-visible{outline:3px solid #365314;outline-offset:2px}.zim-meta{font-size:12px;color:#64748b;padding:6px 0}.zim-list-card p{margin:9px 0}.zim-dlg{border:0;border-radius:18px;width:min(94vw,640px);max-height:94dvh;padding:0}.zim-dlg::backdrop{background:#0f172a99}.zim-top{position:sticky;top:0;background:white;padding:15px}.zim-tabs button[aria-selected=true]{background:#a3e635}.zim-list{padding:12px;display:grid;grid-template-columns:1fr 1fr;gap:8px;max-height:50dvh;overflow-y:auto}.zim-list button{padding:12px 5px;border-radius:10px;border:1px solid #bef264;background:#f7fee7;color:#365314;font:inherit;font-weight:850}.zim-list small{display:block;color:#64748b;font-size:11px}.zim-search{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}.zim-search .zim-input{flex:1;min-width:165px}.zim-form{padding-top:4px}.zim-form label{display:block}.zim-count{font-weight:850;color:#365314}.zim-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.zim-form details{margin-top:10px}@media(max-width:420px){.zim-grid{grid-template-columns:1fr}.zim-search button{flex:0 0 auto}}";
 style.textContent+=".zim-poke.duplicate{background:#fee2e2;border-color:#dc2626;color:#991b1b}.zim-duplicate{color:#991b1b;background:#fee2e2;border:1px solid #dc2626;border-radius:12px;padding:10px;font-weight:800}.zim-act:disabled{opacity:.55}";
 document.head.append(style);
 const dialog=document.createElement("dialog");dialog.className="zim-dlg";document.body.append(dialog);
 let destroyed=false,mode="create",kind="all",level="all",query="",editIndex=-1,editOfficialId=null,error="",message="";
 let chosen=[null,null],which=0,gen=1,all=[],term="",loadId=0,searchMode=false;
 let draftCommon="",draftDifference="",draftLevel="";
 const genCache=new Map(),genPending=new Map();
 const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96));
 const keys=x=>[x.jp,x.en,x.no].map(normalize);
 let searchTimer;
 let busy=false,pendingAdminEntry=null,pairState="idle",pairRequest=0;
 async function checkPair(){
  const ticket=++pairRequest;error="";
  if(!chosen[0]||!chosen[1]){pairState="idle";draw();return}
  if(normalize(chosen[0].jp).trim()===normalize(chosen[1].jp).trim()){pairState="same";draw();return}
  pairState="checking";draw();
  try{const r=await gateway.request("POST",{action:"check-pair",a:chosen[0].jp,b:chosen[1].jp});
   if(typeof r?.duplicate!=="boolean")throw Error("invalid check");
   if(destroyed||ticket!==pairRequest)return;rememberForm();pairState=r.duplicate?"duplicate":"available";
  }catch{if(destroyed||ticket!==pairRequest)return;rememberForm();pairState="failed"}
  if(!destroyed)draw();
 }
 function nav(){
  return '<div class="zim-tabs" role="group" aria-label="お題の操作モード">'+
   '<button data-catalog-view="create" aria-pressed="'+String(mode==="create")+'">✨ ネタを新しく作る</button>'+
   '<button data-catalog-view="book" aria-pressed="'+String(mode==="book")+'">📚 ネタ帳</button></div>';
 }
 function header(hint){
  return '<section class="card hero"><button data-back class="zim-act alt">← 戻る</button><h1>📚 みんなのネタ帳</h1>'+
   '<p class="muted">CA専用 · '+clean(hint)+'</p>'+nav()+'</section>';
 }
 function alerts(){
  return (error?'<p class="zim-msg" role="alert">'+clean(error)+'</p>':"")+
   (message?'<p class="zim-msg" role="status">'+clean(message)+'</p>':"");
 }
 function creationScreen(){
  const editing=editIndex>=0;
  return '<main class="zim">'+header(editing?"メモを編集":"新しい組み合わせを作成")+
   '<section class="card section zim-form"><h2>'+(editing?"✏️ 自作メモを編集":"✨ ネタを新しく作る")+'</h2>'+
   '<p class="muted small">'+(adminCreate?"登録後すぐに承認し、次回以降の出題候補に追加します。":"会長へ投稿し、承認後にゲームへ反映されます。")+'</p>'+
   '<div class="zim-pair">'+chosen.map((p,i)=>'<button type="button" class="zim-poke'+((pairState==="duplicate"||pairState==="same")?" duplicate":"")+'" data-choose="'+i+'"><small>ポケモン'+(i?"B":"A")+'</small>'+(artwork(p)?'<img src="'+artwork(p)+'" alt="" width="88" height="88" referrerpolicy="no-referrer" decoding="async">':'')+'<span class="zim-poke-name">'+clean(p?.jp||"選択する")+'</span></button>').join('<b style="text-align:center">×</b>')+'</div>'+
   (pairState==="same"?'<p class="zim-duplicate" role="alert">同じポケモンは選択できません。</p>':pairState==="duplicate"?'<p class="zim-duplicate" role="alert">この組み合わせは登録済みです。</p>':pairState==="checking"?'<p role="status">登録状況を確認中…</p>':pairState==="failed"?'<p class="zim-msg" role="alert">登録状況を確認できません。 <button type="button" data-retry-pair class="zim-act alt">再確認</button></p>':"")+
   '<label class="zim-label" for="zim-note">似ている部分・共通点</label>'+
   '<textarea id="zim-note" class="zim-input zim-note" maxlength="500" placeholder="例：2匹とも尻尾が長い">'+clean(draftCommon)+'</textarea>'+
   '<label class="zim-label" for="zim-difference">違う部分</label>'+
   '<textarea id="zim-difference" class="zim-input zim-note" maxlength="500" placeholder="例：タイプや進化のしかたが違う">'+clean(draftDifference)+'</textarea>'+
   '<label class="zim-label" for="zim-level">難易度</label>'+
   '<select id="zim-level" class="zim-input">'+levelOptions.map(([v,t])=>'<option value="'+v+'"'+(draftLevel===v?' selected':'')+'>'+t+'</option>').join("")+'</select>'+
   '<div class="zim-actions"><button class="zim-act" data-save '+((busy||pairState!=="available")?'disabled':'')+'>'+(editing?"編集を保存":adminCreate?"登録して承認":"会長へ投稿")+'</button>'+
   '<button class="zim-act alt" data-catalog-view="book">ネタ帳に戻る</button></div>'+alerts()+'</section></main>';
 }
 function draw(){host.innerHTML=creationScreen();host.querySelectorAll(".zim-poke img").forEach(img=>{img.addEventListener("error",()=>img.remove(),{once:true});if(img.complete&&!img.naturalWidth)img.remove()})}
 function rememberForm(){draftCommon=host.querySelector("#zim-note")?.value||"";draftDifference=host.querySelector("#zim-difference")?.value||"";draftLevel=host.querySelector("#zim-level")?.value||""}
 async function save(){if(busy||pairState!=="available")return;rememberForm();if(!chosen[0]||!chosen[1]||!draftCommon.trim()||!draftDifference.trim()||!draftLevel){error="全必須項目を入力してください";draw();return}busy=true;error="";message="";draw();try{const submitted=pendingAdminEntry?{entry:pendingAdminEntry}:await gateway.request("POST",{action:"submit",topic:{a:chosen[0].jp,b:chosen[1].jp,aNo:chosen[0].no,bNo:chosen[1].no,common:draftCommon,difference:draftDifference,level:draftLevel}});if(adminCreate){const entry=submitted?.entry;if(!entry?.id||entry.status!=="pending"||!Number.isInteger(entry.edit_revision))throw Error("投稿結果を確認できません。お題管理で確認してください。");pendingAdminEntry=entry;const result=await gateway.request("POST",{action:"move-status",id:entry.id,expectedStatus:entry.status,expectedRevision:entry.edit_revision,targetStatus:"published",confirmPublish:true,confirmDelete:false});if(String(result?.entry?.id)!==String(entry.id)||result.entry.status!=="published")throw Error("承認結果を確認できません。お題管理で確認してください。");pendingAdminEntry=null;}pairState="idle";chosen=[null,null];draftCommon="";draftDifference="";draftLevel="";message=adminCreate?"登録・承認しました。":"投稿を受け付けました。"}catch(e){if(e.message==="duplicate_pair"||e.message==="published_pair_conflict"){pairState="duplicate";pendingAdminEntry=null;error=""}else error=pendingAdminEntry?"投稿済みですが承認を確認できません。再度登録ボタンを押すか、お題管理で確認してください。":e.message||"投稿失敗"}busy=false;if(!destroyed)draw()}
 function renderChoices(){
  const q=normalize(term);const rank=x=>keys(x).some(k=>k.startsWith(q))?0:1;const choices=all.filter(x=>!q||keys(x).some(k=>k.includes(q))).sort((a,b)=>rank(a)-rank(b)).slice(0,200);
  const list=dialog.querySelector(".zim-list");
  if(list)list.innerHTML=choices.map(x=>'<button type="button" data-id="'+clean(x.no)+'">'+clean(x.jp)+'<small>No.'+clean(x.no)+' / Gen '+clean(x.gen)+' / '+clean(x.en)+'</small></button>').join("")||'<p>候補がありません</p>';
 }
 function showPicker(){
  dialog.innerHTML='<div class="zim-top"><b>ポケモン'+(which?"B":"A")+'を選択</b> <button type="button" data-close class="zim-act alt">閉じる</button>'+
   '<input class="zim-input" aria-label="名前検索" placeholder="名前・図鑑番号" autocomplete="off" value="'+clean(term)+'">'+
   '</div>'+
   '<div class="zim-tabs">'+Array.from({length:9},(_,i)=>'<button data-gen="'+(i+1)+'" aria-selected="'+(gen===i+1)+'">Gen '+(i+1)+'</button>').join("")+'</div>'+
   '<div class="zim-list"></div>';renderChoices();
 }
 async function getGen(n){
  if(genCache.has(n))return genCache.get(n);
  if(genPending.has(n))return genPending.get(n);
  const pending=(async()=>{const r=await fetch(URL_ROOT+"gen"+n+".json");if(!r.ok)throw Error("Generation "+n+" unavailable");
  const v=await r.json();if(!Array.isArray(v))throw Error("Invalid list");
  const rows=v.filter(x=>x&&typeof x.jp==="string"&&typeof x.no==="string");genCache.set(n,rows);return rows;})();genPending.set(n,pending);try{return await pending}finally{genPending.delete(n)}
 }
 async function changeGen(n,keepFocus=false){
  clearTimeout(searchTimer);gen=n;searchMode=false;term="";const search=dialog.querySelector(".zim-top input");if(search){search.value="";if(!keepFocus)search.blur()}
  all=[];const requestId=++loadId;
  dialog.querySelectorAll("[data-gen]").forEach(b=>b.setAttribute("aria-selected",String(Number(b.dataset.gen)===n)));
  renderChoices();
  try{const v=await getGen(n);if(!destroyed&&requestId===loadId){all=v;renderChoices()}}
  catch{if(!destroyed&&requestId===loadId)dialog.querySelector(".zim-list").textContent="一覧を取得できませんでした。"}
 }
 async function searchAll(){
  const search=dialog.querySelector(".zim-top input");const value=(search?.value||"").trim();
  if(!value){await changeGen(gen,true);return}
  const requestId=++loadId;term=value;searchMode=true;all=[];
  dialog.querySelectorAll("[data-gen]").forEach(b=>b.setAttribute("aria-selected","false"));
  const list=dialog.querySelector(".zim-list");if(list)list.textContent="全世代を検索中…";
  const results=await Promise.allSettled(Array.from({length:9},(_,i)=>getGen(i+1)));
  if(destroyed||requestId!==loadId)return;
  all=results.filter(x=>x.status==="fulfilled").flatMap(x=>x.value);
  if(results.every(x=>x.status==="rejected")){if(list)list.textContent="一覧を取得できませんでした。";return}
  const first=all.find(x=>keys(x).some(k=>k.includes(normalize(value))));
  if(first){gen=Number(first.gen)||gen}
  dialog.querySelectorAll("[data-gen]").forEach(b=>b.setAttribute("aria-selected",String(!!first&&Number(b.dataset.gen)===gen)));
  renderChoices();
 }
 const onClick=e=>{if(e.target.closest("[data-back],[data-catalog-view=book]")){destroy();onBack();return}if(busy)return;if(e.target.closest("[data-retry-pair]")){rememberForm();void checkPair();return}if(pendingAdminEntry){if(e.target.closest("[data-save]"))void save();return}const c=e.target.closest("[data-choose]");if(c){rememberForm();which=Number(c.dataset.choose);term="";showPicker();dialog.showModal();void changeGen(gen);return}if(e.target.closest("[data-save]"))void save()};
 const onDialog=e=>{
  if(e.target.closest("[data-close]")){dialog.close();return}
  const g=e.target.closest("[data-gen]");if(g){void changeGen(Number(g.dataset.gen));return}
  const pick=e.target.closest("[data-id]");
  if(pick){const x=all.find(p=>p.no===pick.dataset.id);
   if(x){chosen[which]=x;gen=Number(x.gen)||gen;dialog.close();rememberForm();void checkPair()}return}
 };
 const onInput=e=>{if(!e.target.matches(".zim-top input")||e.isComposing)return;clearTimeout(searchTimer);++loadId;all=[];term=e.target.value.trim();const list=dialog.querySelector(".zim-list");if(list)list.textContent="検索中…";searchTimer=setTimeout(()=>void searchAll(),120)};
 const onKey=e=>{if(e.target.matches(".zim-top input")&&e.key==="Enter"&&!e.isComposing){e.preventDefault();clearTimeout(searchTimer);void searchAll()}};
 host.addEventListener("click",onClick);dialog.addEventListener("click",onDialog);dialog.addEventListener("keydown",onKey);dialog.addEventListener("input",onInput);dialog.addEventListener("compositionend",onInput);dialog.addEventListener("close",()=>{clearTimeout(searchTimer);++loadId});
 function destroy(){clearTimeout(searchTimer);destroyed=true;++pairRequest;host.removeEventListener("click",onClick);dialog.close();dialog.remove();style.remove()}
 draw();return destroy;
}
