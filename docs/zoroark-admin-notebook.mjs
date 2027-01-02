import {makePokemonPickerV8} from "./zoroark-pokemon-picker-v8.mjs";
// Admin-controlled shared notebook. Never reads tokens or local iPhone drafts.
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const statuses={pending:"審査待ち",approved:"採用候補",published:"📣 公開済み",retired:"旧停止中",rejected:"却下済み",deleted:"削除済み"};
const levels={easy:"初級",normal:"中級",hard:"上級"};
const TARGETS=["published","rejected","deleted"];
const destinations={
 pending:"審査待ちへ",approved:"✅ 採用候補へ",published:"✅ 承認して出題へ",
 rejected:"却下",deleted:"🗑 削除"
};
export function mountAdminNotebook({host,gateway,onBack,onCreate}){
 if(!host||typeof gateway?.request!=="function")throw Error("ADMIN notebook gateway required");
 let destroyed=false,rows=[],busy=false,loading=true,filter="pending",query="",error="",message="",info=null,editing=null,editForm=null;
 const picker=makePokemonPickerV8();
 const style=document.createElement("style");
 style.textContent=".zad{max-width:840px;margin:0 auto}.zad .card{margin:10px 0}.zad button{min-height:42px;padding:9px 12px;font:inherit;font-weight:800;border-radius:11px;background:#d9f99d;color:#365314;border:1px solid #84cc16}.zad button[aria-pressed=true]{background:#84cc16}.zad button:disabled{opacity:.55}.zad .actions,.zad .filters{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.zad article{border:1px solid #bef264;background:#fff;border-radius:15px;margin:10px 0;padding:13px;overflow-wrap:anywhere}.zad .meta{font-size:12px;color:#64748b}.zad input,.zad textarea,.zad select{display:block;width:100%;font:inherit;font-size:16px;padding:10px;border:1px solid #bef264;border-radius:8px;box-sizing:border-box}.zad label{display:block;font-weight:800;margin:11px 0 5px}.zad textarea{min-height:80px}.zad .msg{padding:11px;border-radius:10px;background:#fef9c3}.zad button:focus-visible{outline:3px solid #365314;outline-offset:2px}";
 style.textContent+=".zad .duplicate{border-color:#dc2626;background:#fff1f2}.zad .duplicate-msg{color:#991b1b;font-weight:800}";
 document.head.append(style);
 const pairKey=(a,b)=>[a,b].map(v=>String(v??"").normalize("NFKC").trim().toLocaleLowerCase("ja-JP")).sort().join("|");
 const samePokemon=x=>!!x?.a?.trim()&&!!x?.b?.trim()&&pairKey(x.a,x.a)===pairKey(x.b,x.b);
 const duplicatePublished=x=>rows.some(p=>p.status==="published"&&String(p.id)!==String(x.id)&&pairKey(p.a,p.b)===pairKey(x.a,x.b));
 const fields=["a","b","aNo","bNo","common","difference","level"];
 function entryView(x){
  const acts=["pending","approved"].includes(x.status)?["published","rejected","deleted"]:x.status==="rejected"?["published","deleted"]:x.status==="published"?["deleted"]:[];
  const active=info?.runtimeEnabled===true&&x.status==="published"&&info.liveIds?.includes(x.id);
  const duplicate=x.status!=="published"&&duplicatePublished(x);
  return '<article'+(duplicate?' class="duplicate"':"")+'><h3>#'+esc(x.id)+' · '+esc(x.a)+' × '+esc(x.b)+'</h3>'+
   '<p class="meta">投稿者ID：'+esc(x.submitted_by)+'　難易度：'+esc(levels[x.level]||"")+
   '　審査：'+esc(statuses[x.status]||"不明")+'</p>'+
   '<p><b>共通点：</b>'+esc(x.common)+'</p><p><b>違い：</b>'+esc(x.difference)+'</p>'+
   '<p class="meta">公開版：'+esc(x.version)+' · 編集版：'+esc(x.edit_revision)+
   ' · 実出題：'+(active?"反映候補":"未反映／出題OFF／未照合")+'</p>'+
   (duplicate?'<p class="duplicate-msg" role="alert">この組み合わせは既に承認されています。</p>':"")+
   '<div class="actions">'+
   acts.map(target=>'<button data-act="move-status" data-target="'+target+'" data-id="'+esc(x.id)+'" '+((busy||(target==="published"&&(duplicate||loading||!info)))?'disabled':'')+'>'+esc(destinations[target])+'</button>').join("")+
   '</div></article>';
 }
 function render(){
  if(destroyed)return;
  const visible=rows.filter(x=>(filter==="all"||(filter==="pending"?["pending","approved"].includes(x.status):x.status===filter))&&
   (!query||[x.a,x.b,x.common,x.difference,x.submitted_by].some(t=>String(t||"").toLowerCase().includes(query.toLowerCase()))));
  host.innerHTML='<section class="zad">'+
   '<section class="card"><div class="actions"><button data-back>← 戻る</button><button data-refresh '+(busy?'disabled':'')+'>🔄 サーバーと照合</button><button data-create '+(busy?'disabled':'')+'>＋ 新しいお題を作る</button></div>'+
   '<h1>📚 会長のお題管理</h1><p>承認したお題は次回以降のゲームの出題候補に追加されます。</p>'+
   (info?'<p class="meta">登録お題 '+esc(rows.length)+'件 · 公開版 '+esc(info.catalogVersion)+
    ' · 実ゲーム読み取り '+(info.runtimeEnabled?"ON（候補）":"OFF")+
    ' · 公開操作 '+(info.publishEnabled?"許可":"停止")+'</p>':'')+
   (message?'<p class="msg" role="status">'+esc(message)+'</p>':'')+
   (error?'<p class="msg'+(error==="この組み合わせは既に承認されています。"?" duplicate-msg":"")+'" role="alert">'+esc(error)+'</p>':'')+'</section>'+
   (editing?'<section class="card"><h2>#'+esc(editing.id)+' の内容を編集</h2>'+
    '<p>'+(editing.status==="published"?"公開状態を維持して版番号を更新します。":"保存すると審査待ちに戻ります。")+'</p>'+
    '<div class="actions"><button data-pick="a" type="button"'+(samePokemon(editForm)?' class="duplicate"':'')+'>ポケモンA: '+esc(editForm.a)+'</button>'+
    '<button data-pick="b" type="button"'+(samePokemon(editForm)?' class="duplicate"':'')+'>ポケモンB: '+esc(editForm.b)+'</button></div>'+
    (samePokemon(editForm)?'<p class="duplicate-msg" role="alert">同じポケモンは選択できません。</p>':'')+
    ['common','difference'].map(k=>'<label for="zad-'+k+'">'+(k==="common"?"共通点":"違う部分")+'</label>'+
     '<textarea data-field="'+k+'" id="zad-'+k+'" maxlength="500">'+esc(editForm[k])+'</textarea>').join("")+
    '<label for="zad-level">難易度</label><select id="zad-level" data-field="level">'+
     Object.entries(levels).map(([v,label])=>'<option value="'+v+'" '+(editForm.level===v?'selected':'')+'>'+label+'</option>').join("")+'</select>'+
    '<div class="actions"><button data-save '+((busy||samePokemon(editForm))?'disabled':'')+'>編集内容を確認して保存</button>'+
    '<button data-cancel>キャンセル</button></div></section>':"")+
   '<section class="card"><h2>お題一覧</h2><div class="filters">'+
   Object.entries({pending:"承認待ち",published:"承認済み",rejected:"却下済み",all:"全件"}).map(([v,label])=>
    '<button data-filter="'+v+'" aria-pressed="'+(filter===v)+'">'+label+' '+(v==="all"?rows.length:rows.filter(x=>v==="pending"?["pending","approved"].includes(x.status):x.status===v).length)+'</button>').join("")+'</div>'+
   '<label for="zad-search">投稿を検索</label><input id="zad-search" placeholder="名前・共通点・投稿者ID" value="'+esc(query)+'">'+
   (loading?'<p>読み込み中…</p>':visible.length?visible.map(entryView).join(""):'<p>該当する投稿はありません。</p>')+
   '</section></section>';
 }
 async function refresh(){
  if(destroyed)return;
  loading=true;render();
  try{
   const response=await gateway.request("GET",null,"all");
   if(!Array.isArray(response?.entries))throw Error("一覧の形式が不正です");
   rows=response.entries.filter(x=>x.status!=="deleted");info=response;error="";
  }catch(e){error="サーバー照合に失敗："+(e.message||"通信エラー");info=null}
  loading=false;render();
 }
 async function decide(action,id,target){
  if(busy)return;
  const row=rows.find(x=>String(x.id)===String(id));
  if(!row||action!=="move-status"||!TARGETS.includes(target)||!["pending","approved","rejected","published"].includes(row.status))return;
  if(target==="published"&&(loading||!info||duplicatePublished(row))){error=duplicatePublished(row)?"この組み合わせは既に承認されています。":"サーバーと照合してください。";render();return}
  const note=target==="published"?"新しいゲームの出題候補として公開します。":
   target==="deleted"?"DBから完全削除します。元に戻せません。":"投稿内容を変えず分類を移します。";
  if(!window.confirm("「"+row.a+" × "+row.b+"」\n"+(statuses[row.status]||"旧状態")+" → "+statuses[target]+"\n"+note))return;
  busy=true;error="";message="";render();
  try{
   const result=await gateway.request("POST",{action:"move-status",id:row.id,
    expectedStatus:row.status,expectedRevision:row.edit_revision,targetStatus:target,
    confirmPublish:target==="published",confirmDelete:target==="deleted"});
   if(target==="deleted"?String(result?.deletedId)!==String(row.id):(!result?.entry||String(result.entry.id)!==String(row.id)||result.entry.status!==target))
    throw Error("サーバーが移動結果を確認できませんでした");
   message=target==="published"?(result.liveInGame?"承認しました。出題候補に追加されました。":"承認しました。出題連携は未有効です。"):target==="deleted"?"削除しました。":"却下しました。";
   await refresh();
  }catch(e){if(e.message==="published_pair_conflict"){await refresh();error="この組み合わせは既に承認されています。"}else{error="審査操作が完了していません："+(e.message||"通信エラー");info=null}}
  busy=false;render();
 }
 async function save(){
  if(busy||!editing)return;
  if(!editForm.a?.trim()||!editForm.b?.trim()||
     samePokemon(editForm)||
     !editForm.common?.trim()||!editForm.difference?.trim()){
   error="2匹のポケモン、共通点、違う部分を確認してください";render();return;
  }
  const item=editing,published=item.status==="published";
  if(!window.confirm("「"+editForm.a+" × "+editForm.b+"」を"+
    (published?"公開済みのまま更新":"再審査へ戻して更新")+"しますか？"))return;
  busy=true;error="";render();
  try{
   const payload={action:published?"edit-published":"edit",id:item.id,
    expectedRevision:item.edit_revision,topic:{...editForm},
    ...(published?{expectedVersion:item.version,confirmPublishEdit:true}:{})};
   const data=await gateway.request("POST",payload);
   if(!data?.entry||data.entry.id!==item.id||
      (published&&data.entry.status!=="published"))throw Error("保存確認に失敗");
   editing=null;editForm=null;message=published?
    "公開済みの状態を維持して更新しました。":"編集を保存しました。再審査が必要です。";
   await refresh();
  }catch(e){error="保存できません："+(e.message||"再確認してください")}
  busy=false;render();
 }
 function onInput(e){
  const field=e.target?.dataset?.field;
  if(editing&&fields.includes(field))editForm[field]=e.target.value;
  if(e.target?.id==="zad-search")query=e.target.value;
 }
 function onClick(e){
  const target=e.target.closest("button");if(!target)return;
  if(target.hasAttribute("data-back")){destroy();onBack();return}
  if(target.hasAttribute("data-create")){if(!busy&&typeof onCreate==="function"){destroy();onCreate()}return}
  if(target.hasAttribute("data-refresh")){if(!busy)void refresh();return}
  if(target.hasAttribute("data-filter")){filter=target.dataset.filter;render();return}
  if(target.hasAttribute("data-cancel")){editing=null;editForm=null;render();return}
  if(target.hasAttribute("data-save")){void save();return}
  if(target.hasAttribute("data-pick")){
   const side=target.dataset.pick;
   picker.open(side,p=>{if(!editing)return;editForm[side]=p.jp;editForm[side+"No"]=p.no;render()});
   return;
  }
  if(target.hasAttribute("data-edit")){
   const x=rows.find(r=>String(r.id)===target.dataset.edit);
   if(!x||x.status==="deleted")return;
   editing=x;editForm={a:x.a,b:x.b,aNo:x.a_no||"",bNo:x.b_no||"",
    common:x.common,difference:x.difference,level:x.level};
   error="";render();host.scrollIntoView({block:"start"});
  }
  if(target.hasAttribute("data-act"))void decide(target.dataset.act,target.dataset.id,target.dataset.target);
 }
 host.addEventListener("input",onInput);host.addEventListener("click",onClick);
 function destroy(){destroyed=true;host.removeEventListener("input",onInput);host.removeEventListener("click",onClick);picker.destroy();style.remove()}
 render();void refresh();return destroy;
}
