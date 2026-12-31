import {meetupCategory,meetupCategoryLabel} from './personal-best-core.mjs';
import {loadRecordIcon,previewRecord} from './personal-best-share.mjs';
export const comments = {"community-day": "たくさんの笑顔が集まりましたね。あなたが育ててきたコミュニティの成果です。", "raid-day": "仲間と力を合わせる楽しさを、たくさんの人に届けましたね。", "raid-hour": "日々の地道な活動が、新しい記録につながりましたね。", "hatch-day": "みんなと歩んだ一歩一歩が、素敵な記録になりましたね。", "research-day": "仲間と発見する楽しさを、たくさんの人に届けましたね。", "spotlight": "何気ない日常を、みんなの特別な時間に変えましたね。", "max-monday": "毎週の積み重ねが、仲間の輪を広げていますね。", "max-battle-day": "仲間との団結が、大きな成果につながりましたね。", "go-fest": "たくさんの仲間と、忘れられない一日を作りましたね。", "go-tour": "あなたのおかげで、たくさんの冒険と思い出が生まれましたね。", "wild-area": "仲間と挑んだ冒険が、新しい記録を生み出しましたね。", "trade": "ポケモンの交換を通じて、人と人との絆を育てましたね。", "other": "あなたのアイデアと行動力が、仲間の笑顔につながりましたね。"};
function legacyRecord({record,onClose,root=document.body,quiet=false}) {
 if(record?.status!=='RECORD'||!record.flags?.length)return ()=>{};
 if(quiet){
  const el=document.createElement('section');el.className='pb-record-static';
  const heading=document.createElement('h3');heading.textContent='最高記録';el.append(heading);
  const count=document.createElement('p');count.textContent=record.count+'人';el.append(count);
  const flags=document.createElement('p');flags.textContent=record.flags.map(f=>({historic:'歴代最高',annual:'年間最高',category:'カテゴリ最高'})[f]).filter(Boolean).join('・');el.append(flags);
  const button=document.createElement('button');button.type='button';button.textContent='閉じる';button.onclick=()=>{el.remove();onClose?.();};el.append(button);root.append(el);return ()=>el.remove();
 }
 const el=document.createElement('section');el.className='pb-celebration '+(record.flags.includes('historic')?'pb-gold':'pb-green');el.setAttribute('role','status');
 const heading=document.createElement('h2');heading.textContent=record.flags.length===3?'TRIPLE RECORD':record.flags.length===2?'DOUBLE RECORD':'NEW RECORD';el.append(heading);
 for(const value of [record.count+'人',comments[record.category]??comments.other,'今日の自分に、拍手を。']){const p=document.createElement('p');p.textContent=value;el.append(p);}
 const button=document.createElement('button');button.textContent='閉じる';button.onclick=()=>{el.remove();onClose?.();};el.append(button);root.append(el);return ()=>el.remove();
}

// Strict presentation of the existing trusted payload; no new record calculation.
export const kinds=Object.freeze({
 historic:{jp:'歴代最高記録更新！',en:'ALL-TIME BEST',color:'#f5d27d'},
 annual:{jp:'年間最高記録更新！',en:'YEAR BEST',color:'#a5d9ff'},
 category:{jp:'カテゴリ最高記録更新！',en:'CATEGORY BEST',color:'#b2ee99'}
});
export const recordCopy=Object.freeze({
 NEW:'新しい最高記録、おめでとう！\nあなたの積み重ねが、\n新しい記録につながりました。',
 DOUBLE:'喜びも、2倍に！\n一度のミートアップで、二つの最高記録。\nあなたと仲間が築いた素晴らしい成果です。',
 TRIPLE:'忘れられない一日になりましたね！\n三つの最高記録を同時に更新。\nあなたと仲間が、コミュニティの歴史に\n新しい一ページを刻みました。'
});
const number=n=>n.toLocaleString('ja-JP');
export function recordModel(record,context){
 if(record?.status!=='RECORD'||!Number.isSafeInteger(record.count)||record.count<=0||!Array.isArray(record.flags)||!record.flags.length||record.flags.length>3||new Set(record.flags).size!==record.flags.length)return null;
 if(record.flags.some(f=>!Object.hasOwn(kinds,f)||!Number.isSafeInteger(record.baseline?.[f])||record.baseline[f]<0||record.baseline[f]>=record.count))return null;
 const m=context?.meetup,community=context?.communityName;
 if(typeof community!=='string'||!community.trim()||!context.communityId||!context.key||m?.id!==context.key||m.community_id!==context.communityId||typeof m.starts_at!=='string'||!Number.isFinite(Date.parse(m.starts_at)))return null;
 const label=meetupCategoryLabel(m);
 // A changed category or absent label must not be presented as the trusted record.
 if(!label||!Object.hasOwn(comments,record.category)||meetupCategory(m)!==record.category)return null;
 const day=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(m.starts_at));
 const part=t=>day.find(p=>p.type===t)?.value;
 const dayKey=part('year')+part('month')+part('day');
 if(!/^\d{8}$/.test(dayKey))return null;
 const type=['','NEW','DOUBLE','TRIPLE'][record.flags.length];
 const records=Object.keys(kinds).filter(f=>record.flags.includes(f)).map(f=>({...kinds[f],key:f,deltaText:'+'+number(record.count-record.baseline[f])+'人'}));
 return Object.freeze({type,title:type+' RECORD',duration:3000+records.length*1000,records,count:record.count,countText:number(record.count)+'人',
  communityName:community.trim(),categoryLabel:label,dateText:part('year')+'年'+Number(part('month'))+'月'+Number(part('day'))+'日',
  fileName:'CA-Clover-'+type+'-RECORD-'+dayKey+'.png',message:recordCopy[type],comment:comments[record.category],signature:'JAPAN CommunityAmbassador Program'});
}
export function recordTimeline(model){
 const extra=model.records.length-1;
 return {title:700,count:1200,announce:2600,complete:3500+extra*1000,end:model.duration,announcements:model.records.map((_,i)=>2600+i*1000)};
}
export function showRecord({record,context,onClose,root=document.body,quiet=false}){
 const model=recordModel(record,context);
 // Preserve previously approved record display/explicit close when data is incomplete.
 if(!model)return legacyRecord({record,onClose,root,quiet});
 const layer=document.createElement('section');layer.className='nr-layer'+(quiet?' nr-quiet':'');
 layer.setAttribute('role','dialog');layer.setAttribute('aria-label',model.title);root.append(layer);
 const add=(parent,tag,value,cls)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;parent.append(n);return n;};
 const card=add(layer,'article',undefined,'nr-card');
 const brand=add(card,'div','CA CLOVER','nr-brand');
 const jewel=add(card,'div',undefined,'nr-jewel');jewel.setAttribute('aria-hidden','true');add(jewel,'span','🍀','nr-clover');
 const jewels=add(jewel,'div',undefined,'nr-jewels');
 model.records.forEach(r=>{const n=add(jewels,'i',undefined,'nr-gem');n.style.setProperty('--nr-gem-color',r.color);n.dataset.record=r.key;});
 const heading=add(card,'h2',model.title,'nr-title');
 const label=add(card,'p','達成チェックイン人数','nr-count-label');
 const count=add(card,'strong',model.countText,'nr-count');
 count.style.setProperty('--nr-count-size',Math.max(21,Math.min(68,288/(model.countText.length*.70)))+'px');
 const items=add(card,'div',undefined,'nr-records');
 for(const r of model.records){
  const line=add(items,'div',undefined,'nr-record');line.dataset.record=r.key;line.style.setProperty('--nr-gem-color',r.color);
  add(line,'i',undefined,'nr-gem');const words=add(line,'div',undefined,'nr-record-words');add(words,'strong',r.jp);add(words,'small',r.en);
  add(line,'b',r.deltaText,'nr-delta');
 }
 const community=add(card,'div',undefined,'nr-community');
 const icon=add(community,'span','🍀','nr-icon');icon.setAttribute('aria-hidden','true');
 const about=add(community,'div',undefined,'nr-about');
 add(about,'strong',model.communityName,'nr-name');add(about,'span',model.categoryLabel,'nr-category');add(about,'span',model.dateText,'nr-date');
 add(card,'p',model.message,'nr-message');add(card,'p',model.comment,'nr-comment');add(card,'footer',model.signature,'nr-signature');
 const particles=add(card,'div',undefined,'nr-particles');particles.setAttribute('aria-hidden','true');
 model.records.forEach((r,k)=>{for(let i=0;i<8;i++){const n=add(particles,'i');n.dataset.record=r.key;n.style.setProperty('--nr-particle-color',r.color);n.style.setProperty('--nr-x',((i*29+k*17)%100)+'%');n.style.setProperty('--nr-delay',(i%4)*50+'ms');}});
 const controls=add(layer,'div',undefined,'nr-controls');const button=(value,fn,cls)=>{const b=add(controls,'button',value,cls);b.type='button';b.onclick=fn;return b;};
 const share=button('みんなに自慢する！',openPreview,'nr-primary');share.disabled=true;
 const skip=button('スキップ',finish,'nr-secondary');
 const close=button('閉じる',()=>{if(disposed)return;cleanup();onClose?.();},'nr-secondary');
 const status=add(layer,'p','','nr-status');status.setAttribute('role','status');
 let disposed=false,finished=false,iconReady=false,iconImage=null,previewDispose=()=>{},previewBusy=false;
 let timers=[],frame=0,start=0;const timeline=recordTimeline(model),reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 const current=()=>!disposed&&layer.isConnected;
 const after=(ms,fn)=>timers.push(setTimeout(()=>{if(current())fn();},ms));
 function stopAnimation(){timers.forEach(clearTimeout);timers=[];if(frame)cancelAnimationFrame(frame);frame=0;}
 function finish(){
  if(disposed||finished)return;finished=true;stopAnimation();layer.dataset.phase='complete';card.classList.remove('nr-animating','nr-burst');count.textContent=model.countText;items.querySelectorAll('.nr-record').forEach(el=>el.classList.add('nr-revealed'));jewels.querySelectorAll('.nr-gem').forEach(el=>el.classList.add('nr-revealed'));skip.hidden=true;share.disabled=!iconReady;
 }
 function countUp(t){
  if(!current()||finished)return;if(!start)start=t;
  const fraction=Math.min(1,(t-start)/1400);count.textContent=number(Math.floor(model.count*fraction))+'人';
  if(fraction<1)frame=requestAnimationFrame(countUp);else count.textContent=model.countText;
 }
 const onReduce=e=>{if(e.matches)finish();};
 function cleanup(){
  if(disposed)return;disposed=true;stopAnimation();reduced?.removeEventListener?.('change',onReduce);previewDispose();layer.remove();
 }
 async function openPreview(){
  if(disposed||!finished||!iconReady||previewBusy)return;previewBusy=true;share.disabled=true;status.textContent='';
  try{previewDispose();const disposePreview=await previewRecord(model,iconImage,layer,{isCurrent:current});if(disposed)disposePreview();else previewDispose=disposePreview;}
  catch{if(current())status.textContent='画像の作成に失敗しました。もう一度お試しください。';}
  finally{previewBusy=false;if(current())share.disabled=false;}
 }
 // No hardware/audio API use. The exact selected safe icon is used in screen and PNG.
 void loadRecordIcon(context.iconSources).then(img=>{
  if(!current())return;iconImage=img;iconReady=true;
  if(img){icon.textContent='';img.alt='';img.className='nr-community-image';icon.append(img);}share.disabled=!finished;
 }).catch(()=>{if(current()){iconReady=true;share.disabled=!finished;}});
 if(quiet||reduced?.matches){finish();}
 else{
  layer.dataset.phase='anticipation';card.classList.add('nr-animating');count.textContent='0人';
  reduced?.addEventListener?.('change',onReduce);
  after(timeline.title,()=>{layer.dataset.phase='title';});
  after(timeline.count,()=>{layer.dataset.phase='count';frame=requestAnimationFrame(countUp);});
  timeline.announcements.forEach((time,i)=>after(time,()=>{layer.dataset.phase='announce';count.textContent=model.countText;if(frame)cancelAnimationFrame(frame);frame=0;items.children[i].classList.add('nr-revealed');jewels.children[i].classList.add('nr-revealed');layer.style.setProperty('--nr-active-glow',model.records[i].color);particles.querySelectorAll('i').forEach(el=>el.classList.toggle('nr-particle-active',el.dataset.record===model.records[i].key));card.classList.remove('nr-burst');void card.offsetWidth;card.classList.add('nr-burst');}));
  after(timeline.complete,()=>{layer.dataset.phase='settle';});
  after(timeline.end,finish);
 }
 return cleanup;
}
