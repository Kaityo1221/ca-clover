import {qrSvg} from "./zoroark-qr.mjs";
import {mountRoomMedals,medalAnnouncements,createMedalShow} from "./zoroark-room-medals.mjs?v=20270102-integrated-v1";
import {mountRoomCountdown} from "./zoroark-room-countdown.mjs?v=20270102-countdown-v1";
import {validOwnPrompt,privateRoomPrompt} from "./zoroark-room-prompt.mjs";
// CA Clover Pages mini game. Authorization is enforced ONLY by the Vercel API.
// This UI never stores a bearer token and receives only a granted round.
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// QR room connection will be restored in the next development step.
const topics=["見た目で特徴的なのは？","どこで出会えそう？","相棒にするなら？","進化はする？","どんな技が強そう？","Pokémon GOではどう？","初めて見た印象は？","一言で説明すると？","何が得意そう？","自慢したいところは？","どんな鳴き声？","似ているポケモンは？"];
// Every player sees only their own role on the private handoff screen.
// Retain the internal simple/manual flag only for legacy scoring and optional Mimikyu logic.
export function zoroarkRoleInfo(gameMode, playerIndex, wolfIndex, mimikyuIndex=-1){
 if(gameMode!=="simple"&&gameMode!=="manual")return null;
 if(playerIndex===wolfIndex)return {icon:"🦊",name:"ゾロアーク",description:"あなたは少数派。正体を隠して投票を切り抜けよう。"};
 if(gameMode==="manual"&&mimikyuIndex>=0&&playerIndex===mimikyuIndex)return {icon:"👻",name:"ミミッキュ",description:"ゾロアークと間違われたら単独勝利！"};
 return {icon:"👥",name:"村人",description:"あなたは多数派。会話からゾロアークを見つけよう。"};
}

/**
 * Calculate the outcome from counted ballots. Indexes are zero-based.
 * Tied top vote counts require another vote among the tied candidates.
 * This function does not reveal roles until the result phase.
 */
export function judgeZoroarkVotes({counts,gameMode,wolfIndex,mimikyuIndex=-1,eligibleCandidates=null,voterCount}){
 if(!Array.isArray(counts)||counts.length<3||!Number.isInteger(voterCount)||voterCount!==counts.length||
    !Number.isInteger(wolfIndex)||wolfIndex<0||wolfIndex>=counts.length||
    !Number.isInteger(mimikyuIndex)||mimikyuIndex< -1||mimikyuIndex>=counts.length||mimikyuIndex===wolfIndex||
    !counts.every(n=>Number.isInteger(n)&&n>=0))return {status:"invalid"};
 const eligible=eligibleCandidates===null?counts.map((_,i)=>i):eligibleCandidates;
 if(!Array.isArray(eligible)||eligible.length<1||new Set(eligible).size!==eligible.length||
    !eligible.every(i=>Number.isInteger(i)&&i>=0&&i<counts.length)||
    counts.some((n,i)=>n>0&&!eligible.includes(i)))return {status:"invalid"};
 const total=counts.reduce((sum,n)=>sum+n,0);
 if(total>voterCount)return {status:"invalid"};
 if(total<voterCount)return {status:"incomplete",remaining:voterCount-total};
 const maximum=Math.max(...eligible.map(i=>counts[i]));
 const leaders=eligible.filter(i=>counts[i]===maximum);
 if(leaders.length>1)return {status:"runoff",candidates:leaders};
 const selectedIndex=leaders[0];
 const specialMimikyu=gameMode==="manual"&&mimikyuIndex>=0;
 if(specialMimikyu&&selectedIndex===mimikyuIndex){
   return {status:"winner",winner:"mimikyu",selectedIndex,points:{villagers:0,zoroark:0,mimikyu:5}};
 }
 if(selectedIndex===wolfIndex){
   return {status:"winner",winner:"villagers",selectedIndex,points:gameMode==="manual"?{villagers:1,zoroark:0,mimikyu:specialMimikyu?1:0}:null};
 }
 return {status:"winner",winner:"zoroark",selectedIndex,points:gameMode==="manual"?{villagers:0,zoroark:2,mimikyu:0}:null};
}
// This is an aggregate-only, single-device game state. No giver-to-recipient history is retained.
export function suspicionLeaders(totals){
 if(!Array.isArray(totals)||!totals.length||!totals.every(v=>Number.isInteger(v)&&v>=0))return [];
 const top=Math.max(...totals);
 return top===0?[]:totals.map((v,i)=>v===top?i:-1).filter(i=>i>=0);
}
const styles=[
".zg{max-width:720px;margin:auto}.zg-head{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.zg-panel{margin-top:16px;background:#fff;border:1px solid #d9f99d;border-radius:24px;padding:20px;box-shadow:0 12px 26px #36531412}",
".zg-label{display:block;margin:18px 0 7px;font-size:13px;font-weight:900;color:#365314}.zg-select{display:block;width:100%;min-height:47px;border:1px solid #d9f99d;border-radius:12px;background:#fff;color:#1f2937;padding:10px;font-size:16px}",
".zg-controls{display:flex;align-items:center;justify-content:center;gap:16px;margin:16px 0}.zg-controls strong{min-width:45px;text-align:center;font-size:32px}.zg-controls button{width:54px;height:46px}",
".zg .zg-btn{display:inline-flex;justify-content:center;align-items:center;min-height:48px;padding:12px 16px;border:0;border-radius:15px;background:#84cc16;color:#1a2e05;font-weight:950;font-size:15px}.zg .zg-btn.secondary{background:#f7fee7;border:1px solid #d9f99d;color:#365314}.zg-btn[disabled]{opacity:.5}",
".zg-full{width:100%;margin-top:12px}.zg-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-top:12px}.zg-hint{margin:12px 0;padding:12px;border:1px solid #d9f99d;border-radius:13px;background:#f7fee7;color:#365314;font-size:13px;font-weight:750;line-height:1.7}",
".zg-role-reveal{margin-top:4px;width:100%;max-width:360px;padding:14px;border-radius:15px;border:1px solid #a8b9d6;background:#233a55;text-align:center;line-height:1.55}.zg-role-reveal .zg-role-title{display:block;font-size:13px;font-weight:850;color:#dbeafe}.zg-role-reveal .zg-role-name{display:block;font-size:25px;font-weight:950;margin:4px 0;color:#fff}.zg-role-reveal .zg-role-desc{font-size:14px;color:#e2e8f0}",
 ".zg-question-overlay{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:max(18px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(18px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));background:rgba(16,31,25,.82);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}.zg-question-modal{box-sizing:border-box;width:min(100%,560px);max-height:calc(100dvh - 44px);overflow-y:auto;border:3px solid #f5c363;border-radius:26px;padding:clamp(20px,5vw,38px);background:#fffbeb;color:#493015;text-align:center;box-shadow:0 24px 60px #0008;animation:zg-question-pop .45s ease-out}.zg-question-modal .zg-question-title{font-size:clamp(24px,6vw,35px);line-height:1.4;font-weight:950}.zg-question-modal .zg-question-person{margin:18px 0 6px;font-size:clamp(16px,4vw,21px);font-weight:850}.zg-question-modal .zg-question-text{font-size:clamp(23px,6vw,36px);line-height:1.5;font-weight:950;overflow-wrap:anywhere;padding:16px 0}.zg-question-modal .zg-question-note{font-size:14px;font-weight:800;color:#78551b}.zg-question-overlay .zg-btn{margin-top:18px;min-width:170px}.zg-question-choice{display:block;width:100%;text-align:left;margin:9px 0;padding:15px;border:1px solid #d9f99d;border-radius:13px;background:#f7fee7;color:#365314;font-weight:800;cursor:pointer;line-height:1.5}.zg-question-banner{margin:14px 0;padding:18px;border:2px solid #eab85e;border-radius:16px;background:#fffbeb;color:#6b450d;text-align:center;animation:zg-question-pop .5s ease-out}.zg-question-banner strong{font-size:20px}.zg-question-history{border-bottom:1px solid #d9f99d;padding:8px 2px;color:#365314;font-size:14px}.zg-card-leaf{display:inline-block;animation:zg-leaf-fall 1.3s ease-in-out}.zg-question-help{margin:12px 0;font-size:13px;color:#365314}@keyframes zg-question-pop{from{opacity:0;transform:translateY(-24px)}to{opacity:1;transform:none}}@keyframes zg-leaf-fall{from{transform:translate(-15px,-18px) rotate(-40deg);opacity:.25}to{transform:translate(0,0) rotate(25deg);opacity:1}}@media(prefers-reduced-motion:reduce){.zg-question-banner,.zg-card-leaf{animation:none}}",
 ".zg-secret{min-height:215px;margin:16px 0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:14px;border-radius:22px;background:#162438;color:white;padding:20px;text-align:center}.zg-secret strong{font-size:clamp(23px,7vw,35px)}",
".zg-timer{text-align:center;font-size:clamp(45px,13vw,68px);font-weight:950;color:#365314;font-variant-numeric:tabular-nums;margin:20px 0}.zg-votes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:18px 0}",
".zg-medal-circle{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:50%;border:3px ridge #e9c879;background:radial-gradient(circle at 30% 24%,#fff7c3,#d9b36a 45%,#956427 90%);box-shadow:inset 0 2px 3px #fff9,0 3px 9px #0002;color:#6a4512;font-weight:950;font-size:21px}.zg-medal-large{width:62px;height:62px;font-size:30px}.zg-medal-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin:18px 0}.zg-medal-grid button{min-height:69px}.zg-medal-warning{padding:14px;border:1px solid #dab46a;background:#fff7e1;border-radius:14px;font-weight:850;color:#754a13}.zg-medal-row{margin:9px 0;padding:12px;border:1px solid #ead5a5;background:#fffaf0;border-radius:15px;display:flex;align-items:center;justify-content:space-between;gap:9px}.zg-medal-row.zg-wolf{border-color:#d48793;background:#fff2f2}.zg-medal-stack{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:3px;max-width:65%}.zg-medal-stack .zg-medal-circle{width:24px;height:24px;font-size:14px;border-width:2px;animation:zg-medal-drop .45s both}.zg-suspicion-popup{position:fixed;inset:0;z-index:2147483001;display:flex;justify-content:center;align-items:center;padding:18px;background:#101c2bdd;backdrop-filter:blur(5px)}.zg-suspicion-popup article{max-width:560px;width:100%;background:#fffbeb;border:3px solid #d8b068;border-radius:24px;padding:25px;text-align:center;color:#4d3512}.zg-suspicion-popup h2{font-size:clamp(24px,7vw,35px)}@keyframes zg-medal-drop{from{opacity:0;transform:translateY(-30px) rotate(-18deg)}to{opacity:1;transform:translateY(0) rotate(0)}}@media(prefers-reduced-motion:reduce){.zg-medal-stack .zg-medal-circle{animation:none}}",
 ".zg-tally-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:16px 0}.zg-tally-item{padding:12px;border:1px solid #d9f99d;border-radius:13px;background:#f7fee7}.zg-tally-item strong{font-size:18px}.zg-tally-buttons{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:10px}.zg-tally-buttons .zg-btn{min-width:42px;min-height:40px}.zg-tally-count{font-variant-numeric:tabular-nums;font-size:24px;font-weight:950;color:#365314}.zg-vote-progress{margin:12px 0;padding:10px 13px;border-radius:12px;background:#ecfccb;color:#365314;font-weight:900}.zg-result-winner{padding:12px 14px;background:#f7fee7;border:1px solid #d9f99d;border-radius:14px;text-align:center;color:#365314;font-weight:900}",
 ".zg-votes button{min-height:54px;border:1px solid #d9f99d;border-radius:13px;background:#fff;color:#365314;font-weight:950;font-size:16px}.zg-votes button[aria-pressed=true]{background:#84cc16;border-color:#65a30d}",
".zg-mode-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:20px 0}.zg-mode-card{display:flex;flex-direction:column;gap:10px;align-items:flex-start;min-height:175px;padding:20px;border-radius:20px;border:2px solid #bef264;background:#f7fee7;color:#365314;text-align:left;cursor:pointer}.zg-mode-card.manual{border-color:#fed7aa;background:#fff7ed}.zg-mode-card .mode-icon{font-size:32px}.zg-mode-card strong{font-size:20px}.zg-mode-card .mode-desc{font-size:13px;line-height:1.6;font-weight:700}.zg-role-option{display:flex;gap:10px;align-items:center;border:1px solid #d9f99d;border-radius:14px;padding:14px;margin-top:10px;font-weight:800}.zg-role-option input{width:20px;height:20px;accent-color:#65a30d}",
 ".zg-reveal{margin:15px 0;padding:30px 12px;border-radius:22px;text-align:center;color:white;background:radial-gradient(circle at 50% 30%,#7653a9,#241837 68%)}.zg-reveal .zg-fox{font-size:70px;animation:zg-pop .55s ease-out both}.zg-winner{font-size:22px;font-weight:950;text-align:center;color:#365314}",
".zg .zg-btn.zg-start-ready:not([disabled]){color:#172033;background:linear-gradient(115deg,#ffb3c4,#ffde9b,#fff4a3,#a7f3b0,#a5e9ff,#ceb9ff,#ffb3c4);background-size:280% 280%;box-shadow:0 0 12px #a78bfa99,0 0 22px #7dd3fc88;animation:zg-start-rainbow 4s linear infinite,zg-start-breathe 1.8s ease-in-out infinite;transform-origin:center;position:relative;z-index:1}.zg .zg-btn.zg-start-ready:not([disabled]):active{animation:none;transform:scale(.98)}@keyframes zg-start-rainbow{0%,100%{background-position:0% 50%;box-shadow:0 0 12px #f472b6aa,0 0 24px #fbbf2488}50%{background-position:100% 50%;box-shadow:0 0 16px #60a5facc,0 0 30px #a78bfa99}}@keyframes zg-start-breathe{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-2px) scale(1.035)}}@media(prefers-reduced-motion:reduce){.zg .zg-btn.zg-start-ready:not([disabled]){animation:none;background-position:50% 50%}}",
"@keyframes zg-pop{from{opacity:0;transform:translateY(20px) scale(.7)}to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){.zg-reveal .zg-fox{animation:none}}@media(max-width:450px){.zg-panel{padding:15px}.zg-grid{gap:7px}.zg .zg-btn{font-size:13px;padding:10px 8px}.zg-mode-grid{grid-template-columns:1fr}.zg-mode-card{min-height:116px;padding:15px}.zg-mode-card strong{font-size:18px}}"
].join("");
function ensureStyle(){
 if(document.getElementById("zoroark-pages-v1-style"))return;
 const el=document.createElement("style");el.id="zoroark-pages-v1-style";el.textContent=styles;document.head.appendChild(el);
}
function fmt(sec){const v=Math.max(0,Math.ceil(sec));return String(Math.floor(v/60)).padStart(2,"0")+":"+String(v%60).padStart(2,"0")}
function recentLoad(){try{const v=JSON.parse(sessionStorage.getItem("ca-zoroark-recent-v3")||"[]");return Array.isArray(v)?v.filter(x=>typeof x==="string"&&/^[a-z][0-9]{2,4}$/.test(x)).slice(-6):[]}catch{return []}}
function recentSave(history){try{sessionStorage.setItem("ca-zoroark-recent-v3",JSON.stringify(history.slice(-6)))}catch{}}
export function mountZoroark({host,gateway,onBack,onNotebook,ownerId}){
 if(!host||!gateway||typeof gateway.newRound!=="function")throw Error("GM権限を確認できません");
 ensureStyle();
 let roomLink="",roomId="",roomParticipants=[],roomMax=0,roomState="lobby",roomGame=null,hostStatus=null,hostPrompt=null,promptEpoch=0;
 let destroyed=false,phase="play-style",playStyle=null,gameMode="simple",enableMimikyu=false,playMethod=null,gmJoins=false,mimikyuIndex=-1,count=6,level="all",duration=180,mode="free",round=null,player=0,visible=false,
  remaining=duration,running=false,deadline=0,topic=0,talkRound=1,vote=0,voteCounts=[],voteFinalists=null,voteRound=1,voteDecision=null,reveal=false,roundNo=0,
  busy=false,error="",history=recentLoad(),questionHands=[],questionUsed=[],cardPlayer=-1,cardCooldownUntil=0,cardAnnouncement=null,cardAnnouncementUntil=0,cardWasRunning=false,medalTotals=[],medalUsed=[],medalActor=-1,medalTarget=-1,medalWasRunning=false,midpointFired=false,midpointUntil=0,midpointNotice=null,talkElapsedMs=0,talkResumeAt=0;
 const roomKey=ownerId?"zg-room-v10:"+ownerId:null;
 function saveRoom(){if(!roomKey)return;try{if(roomId)sessionStorage.setItem(roomKey,JSON.stringify({roomId,roomLink,roomMax,roomParticipants}));else sessionStorage.removeItem(roomKey)}catch{}}
 if(roomKey){try{const saved=JSON.parse(sessionStorage.getItem(roomKey)||"null");if(saved&&/^[a-f0-9-]{36}$/i.test(saved.roomId)&&typeof saved.roomLink==="string"&&Array.isArray(saved.roomParticipants)){const link=new URL(saved.roomLink);if(link.origin===location.origin&&/^[a-f0-9]{64}$/.test(link.hash.slice(1))){roomId=saved.roomId;roomLink=saved.roomLink;roomMax=saved.roomMax;roomParticipants=saved.roomParticipants;}}}catch{}}
 const panel=()=>'<div class="zg"><section class="card hero"><div class="zg-head"><button data-act="back" type="button" class="zg-btn secondary">← ミニゲーム一覧へ戻る</button><span class="pill">🦊 CA主催者専用</span></div><h1 style="margin-top:13px">🎭 ゾロアークを探せ！</h1><p class="muted strong">対面なら手渡し／ルーム作成を選んでからゲーム設定へ。リモートは準備中。</p></section><section class="zg-panel">'+body()+'</section>'+questionOverlay()+midpointOverlay()+'</div>';
 function action(text,id,other=false,disabled=false){const glow=id==="startRoomPrompt"&&!disabled&&Number.isInteger(roomMax)&&roomMax>=3&&roomParticipants.filter(p=>p.state==="approved").length===roomMax;return '<button type="button" data-act="'+id+'" class="zg-btn'+(other?' secondary':'')+(glow?' zg-start-ready':'')+' zg-full"'+(disabled?' disabled':'')+'>'+text+'</button>'}
 function questionOverlay(){
  if(phase!=="talk"||!cardAnnouncement||Date.now()>=cardAnnouncementUntil)return '';
  const announcement=cardAnnouncement;
  return '<div class="zg-question-overlay" role="presentation"><div class="zg-question-modal" role="dialog" aria-modal="true" aria-labelledby="zg-question-title" aria-describedby="zg-question-text">'+
   '<div id="zg-question-title" class="zg-question-title">🍂 🎤 トークタイム！</div>'+
   '<div class="zg-question-person">プレイヤー'+(announcement.owner+1)+'番からの質問</div>'+
   '<div id="zg-question-text" class="zg-question-text">'+esc(announcement.text)+'</div>'+
   '<div class="zg-question-note">10秒間表示</div>'+
   action('会話に戻る',"closeQuestionOverlay",true)+'</div></div>';
 }
 function privatePrompt(){
   const mimikyuNotice=gameMode==="manual"&&mimikyuIndex>=0&&player===mimikyuIndex?'<div class="zg-role-reveal" style="box-sizing:border-box"><span class="zg-role-name">あなたはミミッキュです</span><span class="zg-role-desc">ゾロアークのふりをして、<br>村人達を欺こう</span></div>':"";
   return mimikyuNotice+'<span style="font-weight:800;font-size:18px">あなたのお題</span><strong class="zg-private-name" style="color:#fde047;font-size:clamp(32px,9vw,56px);line-height:1.2;overflow-wrap:anywhere;margin:20px 0">'+esc(round.prompts[player])+'</strong><div style="background:#263e50;border-radius:14px;padding:12px;width:100%;box-sizing:border-box;font-size:15px;line-height:1.6">他の人にばれないように、<br><strong style="color:#86efac;font-size:18px">自分だけで覚えてね！</strong></div>';
 }


 function drawQuestion(){
   const bytes=new Uint32Array(1);
   crypto.getRandomValues(bytes);
   return bytes[0]%topics.length;
 }
 function cardScreen(){
   if(phase==="card-owner")return '<span class="pill">🍂 質問カード</span><h2>誰がカードを使う？</h2><p class="zg-question-help">本人の番号を選んで端末を渡してください。手札は他の参加者に見せないでね。</p><div class="zg-votes">'+Array.from({length:count},(_,i)=>'<button type="button" data-act="cardOwner:'+i+'">'+(i+1)+'番</button>').join("")+'</div>'+action('会話に戻る',"cardClose",true);
   if(phase==="card-handoff")return '<span class="pill">🔒 秘密の手札</span><h2>プレイヤー'+(cardPlayer+1)+'番</h2><div class="zg-secret"><strong>本人だけが開いてね</strong><span>他の人にカードを見せないようにしましょう</span></div>'+action('手札を確認する',"cardOpen")+action('使わずに戻る',"cardClose",true);
   if(phase==="card-private")return '<span class="pill">🍂 質問カード</span><h2>プレイヤー'+(cardPlayer+1)+'番の手札</h2><p class="zg-question-help">カードは5枚。使うと全員に使用者と質問が公開されます。</p>'+
     questionHands[cardPlayer].map((id,i)=>'<button type="button" class="zg-question-choice" data-act="cardUse:'+i+'">'+esc(topics[id])+'</button>').join("")+
     action('使わずに戻る',"cardClose",true);
   return '';
 }
 function closeCards(){
   if(cardWasRunning)resumeTalk()
   cardWasRunning=false;cardPlayer=-1;phase="talk";render();
 }

 function tickTalk(now=Date.now()){if(running&&talkResumeAt){talkElapsedMs+=Math.max(0,now-talkResumeAt);talkResumeAt=now}}
 function pauseTalk(){tickTalk();running=false;talkResumeAt=0}
 function resumeTalk(){if(duration>0&&remaining>0){running=true;deadline=Date.now()+remaining*1000;talkResumeAt=Date.now()}}
 function midpointOverlay(){
  if(phase!=="talk"||!midpointNotice||Date.now()>=midpointUntil)return '';
  return '<div class="zg-suspicion-popup"><article role="dialog" aria-modal="true"><span class="zg-medal-circle zg-medal-large">?</span><h2>📣 疑惑速報！</h2><p style="font-size:23px;font-weight:950">'+esc(midpointNotice)+'</p><p>投票者・獲得枚数は秘密</p>'+action('会話に戻る',"closeMidpoint",true)+'</article></div>';
 }
 function medalScreen(){
  if(phase==="medal-owner")return '<span class="pill">🪙 疑惑メダル</span><h2>メダルを投げる人は自分の番号を選んでね</h2><p class="zg-medal-warning">参加者本人が操作します。自分の番号を選んでから画面を隠し、投票先を誰にも見せずに確定してください。1人3枚まで、同じ相手への複数枚もOK。</p><div class="zg-medal-grid">'+Array.from({length:count},(_,i)=>'<button type="button" class="zg-btn secondary" data-act="medalActor:'+i+'">'+(i+1)+'番</button>').join("")+'</div>'+action('会話に戻る',"medalClose",true);
  if(phase==="medal-handoff")return '<span class="pill">🔒 非公開操作</span><h2>プレイヤー'+(medalActor+1)+'番</h2><div class="zg-secret"><strong>本人だけが開いてね</strong><span>選んだ番号が自分の番号か確認し、周囲から画面を隠して開いてください</span></div>'+action('自分のメダルを開く',"medalOpen")+action('投げずに戻る',"medalClose",true);
  if(phase==="medal-private")return '<span class="pill">🪙 疑惑メダル</span><h2>プレイヤー'+(medalActor+1)+'番</h2><p class="zg-medal-warning">残り '+(3-medalUsed[medalActor])+' / 3枚。同じ相手に複数枚投げてもOK！</p>'+(medalUsed[medalActor]===3?'<p>すべて使用しました。</p>':'<p>自分が怪しいと思う相手の番号を選んでください。投票先は他の人に見せないでね。</p><div class="zg-medal-grid">'+Array.from({length:count},(_,i)=>i===medalActor?'':'<button type="button" class="zg-btn secondary" data-act="medalTarget:'+i+'">'+(i+1)+'番</button>').join("")+'</div>')+action('画面を隠して戻る',"medalClose",true);
  if(phase==="medal-confirm")return '<span class="pill">⚠️ 最終確認</span><h2>メダルを投げる？</h2><div class="zg-medal-warning" style="font-size:22px;text-align:center">🪙 '+(medalTarget+1)+'番へ1枚<br>確定後は取消・変更できません！</div>'+action('確定して投げる',"medalCommit")+action('キャンセル',"medalCancel",true);
  if(phase==="medal-done")return '<span class="pill">🪙 投票完了</span><h2>メダルを投げました</h2><div class="zg-secret"><strong>投票先は非公開</strong><span>画面を隠してから全員の会話画面に戻してください。GMへ投票先を知らせる必要はありません。</span></div>'+action('画面を隠して会話へ',"medalClose");
  return '';
 }
 function medalsResult(){
  const sorted=medalTotals.map((total,i)=>({i,total})).sort((a,b)=>b.total-a.total||a.i-b.i);
  const leaders=suspicionLeaders(medalTotals);
  return '<span class="pill">🪙 結果 2/2</span><h2>疑惑メダル集計</h2><p>投票者・投票先の組み合わせは非公開。合計枚数のみ公開します。</p>'+
   sorted.map((item,rank)=>'<div class="zg-medal-row'+(item.i===round.wolf?' zg-wolf':'')+'"><div><strong>'+(item.i+1)+'番 '+(item.i===round.wolf?'🦊':'')+'</strong><div style="font-size:12px">'+(leaders.includes(item.i)?'最多疑惑！':'')+'</div></div><div><strong>'+item.total+'枚</strong><div class="zg-medal-stack">'+Array.from({length:item.total},(_,j)=>'<span class="zg-medal-circle" style="animation-delay:'+Math.min(j*90+rank*65,1400)+'ms">?</span>').join("")+'</div></div></div>').join("")+
   action('← 正体発表へ戻る',"backResults",true)+action('次のゲームへ',"start")+action('人数設定へ戻る',"reset",true);
 }
 function voteView(){
  const total=voteCounts.reduce((sum,n)=>sum+n,0);
  const ready=total===count;
  const allowed=voteFinalists===null?Array.from({length:count},(_,i)=>i):voteFinalists;
  return '<span class="pill">🗳️ '+(voteRound===1?'最終投票':'決選投票 '+voteRound+'回目')+'</span>'+
   '<h2>ゾロアークは誰だ？</h2><p>「せーの！」で全員が一斉に怪しい人を指差そう。プレイヤーは全員1票。'+(gmJoins?'主催者も1票を投じ、参加者の誰か1人が票数を入力します。':'専任GMは投票せず、票数を入力します。')+'</p>'+
   (voteRound>1?'<div class="zg-hint">同数最多だった参加者だけで決選投票します。前回の票数は引き継ぎません。</div>':'')+
   '<div class="zg-tally-grid">'+allowed.map(i=>'<div class="zg-tally-item"><strong>'+(i+1)+'番</strong><div class="zg-tally-buttons"><button type="button" data-act="subtractVote:'+i+'" class="zg-btn secondary" aria-label="'+(i+1)+'番を1票減らす"'+(voteCounts[i]===0?' disabled':'')+'>−</button><span class="zg-tally-count">'+voteCounts[i]+'</span><button type="button" data-act="addVote:'+i+'" class="zg-btn secondary" aria-label="'+(i+1)+'番を1票増やす"'+(total>=count?' disabled':'')+'>＋</button></div></div>').join("")+'</div>'+
   '<div class="zg-vote-progress">入力済み '+total+' / '+count+'票'+(ready?' ✓':'')+'</div>'+
   (voteRound===1?'<div class="zg-hint">最多得票が同数なら、自動で決選投票に進みます。</div>':'')+
   action(ready?'票数を確定して判定':'全員分の票数を入力してください',"judgeVotes",false,!ready)+
   action('トークに戻る',"returnTalk",true);
 }
 function resultView(){
  if(!reveal)return '<h2>🎭 いよいよ正体発表！</h2><div class="zg-secret"><div style="font-size:60px">🦊</div><strong>みんなが画面を見たら公開</strong></div>'+action('🦊 正体を公開する',"reveal");
  if(!voteDecision||voteDecision.status!=="winner")return '<div class="notice err">投票結果が確定していません。</div>'+action('投票に戻る',"vote",true);
  const winner=voteDecision.winner;
  const labels={mimikyu:'👻 ミミッキュの単独勝利！',villagers:'🎉 村人側の勝利！',zoroark:'🎭 ゾロアークの勝利！'};
  const score=voteDecision.points;
  const scoreLine=!score?'':winner==="mimikyu"?'ミミッキュ：5点':winner==="villagers"?'村人：各1点'+(mimikyuIndex>=0?'／ミミッキュ：1点':''):'ゾロアーク：2点';
  return '<h2>🦊 正体発表！</h2><div class="zg-reveal"><div class="zg-fox">🦊</div><p>ゾロアークは…</p><strong style="font-size:40px">'+(round.wolf+1)+'番！</strong></div>'+
   '<p class="zg-winner">'+labels[winner]+'</p>'+
   (scoreLine?'<div class="zg-result-winner">獲得点：'+scoreLine+'</div>':'')+
   (mimikyuIndex>=0?'<p>👻 ミミッキュ：<strong>'+(mimikyuIndex+1)+'番</strong></p>':'')+
   '<p>最多得票：<strong>'+vote+'番（'+voteCounts[vote-1]+'票）</strong></p>'+
   (voteRound>1?'<p>決選投票：'+voteRound+'回目で決着</p>':'')+
   '<p>多数派：<strong>'+esc(round.majority)+'</strong><br>少数派：<strong>'+esc(round.minority)+'</strong></p>'+
   '<div class="zg-hint"><strong>共通点：</strong>'+esc(round.pair.common)+'<br><strong>違い：</strong>'+esc(round.pair.difference)+'</div>'+
   action('次のゲームへ',"start",false,busy)+(playMethod==="handoff"?'':action('🪙 疑惑メダル集計へ →',"medalResults"))+action('人数設定に戻る',"reset",true);
 }
 function roomHostCredentials(){
  try{const h=JSON.parse(sessionStorage.getItem("zg-host:"+roomId)||"null");return h&&roomParticipants.some(p=>p.id===h.guestId&&p.state==="approved")?h:null}catch{return null}
 }
 async function refreshRoomGame(){
  const result=await gateway.roomAction({action:"gmPromptStatus",roomId});
  if(destroyed)return;
  roomGame=result.game;roomState=roomGame.phase;
  const h=roomHostCredentials();
  hostStatus=h?(await gateway.roomAction({action:"promptStatus",session:h.session,device:h.device})).game:null;
 }
 const countdownNode=document.createElement("div"),roomCountdown=mountRoomCountdown(countdownNode);
 const gmShow=createMedalShow();
 let hostMedalControl=null,hostMedalRoom="",gmMedalState=null,gmMedalRoom="",gmMedalPolling=false;
 function roomDistribution(){
  if(!roomGame)return '<h2>お題配布</h2><p>配布状況を更新してください。</p>';
  const players=roomGame.players||[];
  const done=players.filter(p=>p.acknowledged).length;
  return '<h2>お題配布</h2><p>確認済み '+done+' / '+players.length+'</p>'+
   players.map(p=>'<div class="zg-hint">'+p.number+'番 '+esc(p.name)+'：'+(p.acknowledged?'覚えた！':'確認待ち')+'</div>').join("")+
   (hostStatus?.phase==="ready"&&!hostStatus.acknowledged?'<h3 style="font-size:1.5rem;overflow-wrap:anywhere">自分のお題（'+hostStatus.number+'番 '+esc(players.find(p=>p.number===hostStatus.number)?.name||'主催者')+'）</h3><div class="zg-secret">'+(hostPrompt?privateRoomPrompt(hostPrompt):'<strong>本人だけが開いてね</strong>')+'</div>'+
    action(hostPrompt?'覚えた！':'お題を見る',hostPrompt?'hostPromptAck':'hostPromptOpen',false,busy):'')+
   (roomGame.phase==="talk"?'<div class="zg-hint">全員がお題を覚えました！会話を始めてください。</div><h3>疑惑メダル管理</h3><p>参加者は各自の端末で投票します。</p>'+action("集計状態を確認","roomMedalStatus",true,busy)+'<div id="zg-room-countdown"></div><div id="zg-gm-medals"></div>'+(gmMedalRoom===roomId&&gmMedalState?.talkSeconds===0&&!gmMedalState.finalized?(!Array.isArray(gmMedalState.midpoint)?action("疑惑速報を発表","roomMedalMidpoint",true,busy):"")+action("会話終了・最終集計","roomMedalFinalize",true,busy):"")+(hostStatus?.phase==="talk"?'<div id="zg-host-medals"></div>':''):'');
 }
 async function roomPromptAction(name){
  if(busy||destroyed)return;
  busy=true;error="";const epoch=++promptEpoch;render();
  try{
   if(name==="startRoomPrompt"){
    const r=await gateway.roomAction({action:"gmPromptStart",roomId});if(destroyed)return;
    roomGame=r.game;roomState=roomGame.phase;
    await refreshRoomGame();
   }else if(name==="refreshRoomPrompt"){hostPrompt=null;await refreshRoomGame()}
   else{
    const h=roomHostCredentials();if(!h)throw Error("主催者の参加情報がありません");
    if(name==="hostPromptOpen"){
     const r=await gateway.roomAction({action:"promptOpen",session:h.session,device:h.device});
     if(!validOwnPrompt(r.game))throw Error("お題を確認できません");
     if(!destroyed&&!document.hidden&&epoch===promptEpoch&&phase==="room-lobby")hostPrompt=r.game;
    }else if(name==="hostPromptAck"){
     hostPrompt=null;render();
     await gateway.roomAction({action:"promptAck",session:h.session,device:h.device});
     await refreshRoomGame();
    }
   }
  }catch(e){hostPrompt=null;error=e.message||"お題配布に失敗しました"}
  finally{busy=false;render()}
 }
 function body(){
  if(phase.startsWith("medal-")&&phase!=="medal-summary")return medalScreen();
  if(phase==="medal-summary")return medalsResult();
  if(phase==="card-owner"||phase==="card-handoff"||phase==="card-private")return cardScreen();
 if(phase==="play-style")return '<span class="pill">PLAY STYLE</span><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><h2 style="margin-top:12px">遊び方を選ぶ</h2><button class="zg-btn secondary" data-act="notebook">📚 ネタ帳</button></div><p class="muted strong">どちらもCA主催者が必要です。対面手渡しでは専任GMなしも選択できます。</p><div class="zg-mode-grid"><button type="button" class="zg-mode-card" data-act="face-to-face"><span class="mode-icon">🤝</span><strong>対面</strong><span class="mode-desc">会場で集まる対面プレイ。手渡し、またはQRルームを選択。</span></button><button type="button" class="zg-mode-card manual" data-act="remote"><span class="mode-icon">🌐</span><strong>リモート</strong><span class="mode-desc">離れた場所から参加。ルーム番号を発行・入力して参加する方式を開発予定。現在は準備中。</span></button></div>';
 if(phase==="remote-entry")return '<span class="pill">🌐 REMOTE</span><h2 style="margin-top:12px">リモートは準備中</h2><div class="zg-hint" role="status">今後はGMが<strong>ルーム番号を発行</strong>し、離れた場所の参加者が<strong>ルーム番号を入力</strong>して入室する方式を予定しています。現在は番号発行・入室・リモートゲームを利用できません。</div>'+action('← 遊び方を選ぶ',"chooseStyle",true);
 if(phase==="room-lobby")return (roomState!=="lobby"?roomDistribution()+action("配布状況を更新","refreshRoomPrompt",true,busy):'<h2>参加受付</h2><p>参加用QRコードを読み取ってください。</p>'+qrSvg(roomLink)+'<a class="zg-btn" href="'+esc(roomLink)+'" target="_blank" rel="noopener noreferrer">参加ページ</a>'+action("参加リンクをコピー","copyRoom")+'<p>承認済み '+roomParticipants.filter(p=>p.state==="approved").length+' / '+roomMax+'</p>'+action("参加者一覧を更新","refreshRoom",true,busy)+roomParticipants.map(p=>'<div class="zg-hint"><strong>'+esc(p.display_name)+'</strong> '+esc(({pending:"承認待ち",approved:"承認済み",rejected:"却下"})[p.state]||p.state)+(p.state==="pending"&&/^[a-f0-9-]{36}$/i.test(p.id)?action("承認","approve:"+p.id,false,busy)+action("却下","reject:"+p.id,true,busy):"")+'</div>').join("")+action("ゲーム開始！","startRoomPrompt",false,busy||roomParticipants.filter(p=>p.state==="approved").length<3||roomParticipants.some(p=>p.state==="pending")))+action("ゲームメニューへ戻る","roomMenu",true,busy)+action("ルームを閉鎖する","closeRoom",true,busy)+(error?'<div role="alert">'+esc(error)+'</div>':'');
 if(phase==="setup")return '<span class="pill">🤝 対面 · GAME SETTINGS</span><h2 style="margin-top:12px">⚙️ ゲーム設定</h2><div class="zg-hint">人数・難易度・会話形式・時間を設定します。</div><label class="zg-label">プレイヤー人数（'+(gmJoins?"主催者を含む":"専任GMを除く")+'）</label><div class="zg-controls"><button class="zg-btn secondary" data-act="minus">−</button><strong>'+count+'</strong><button class="zg-btn secondary" data-act="plus">＋</button></div><p class="muted small center">推奨6〜8人（3〜12人）。専任GMありでは司会役を除き、GMなしでは主催者も1人に数えます。</p><label for="zg-level" class="zg-label">難易度</label><select class="zg-select" id="zg-level"><option value="all">おまかせ（42組）</option><option value="easy">初級（12組）</option><option value="normal">中級（15組）</option><option value="hard">上級（15組）</option></select><label for="zg-mode" class="zg-label">会話形式</label><select class="zg-select" id="zg-mode"><option value="free">自由トーク</option><option value="rounds">順番に2周</option></select><label for="zg-duration" class="zg-label">トーク時間</label><select class="zg-select" id="zg-duration"><option value="120">2分</option><option value="180">3分</option><option value="300">5分</option><option value="0">制限なし</option></select><h3 style="margin-top:20px">🎭 追加役職</h3><label class="zg-role-option"><input id="zg-mimikyu" type="checkbox"'+(enableMimikyu?' checked':'')+'>👻 ミミッキュ役を1名追加</label><p class="muted small">ミミッキュがゾロアークと誤認されて選ばれると単独勝利。</p>'+(error?'<div class="notice err" role="alert">'+esc(error)+'</div>':'')+action('🎮 ゲーム開始',"start",false,busy)+action('← GM選択へ戻る',"backGm",true);
 if(phase==="method-select")return '<span class="pill">🤝 対面 · PLAY METHOD</span><h2 style="margin-top:12px">プレイ方法を選ぶ</h2>'+action('📱 手渡しで遊ぶ',"chooseHandoff")+action('📲 ルームを作る',"chooseRoom",true)+'<div class="zg-hint">どちらも次に<strong>専任GMあり／なし</strong>を選びます。QRルームでは参加者の受付・承認ができます。</div>'+action('← 遊び方へ戻る',"chooseStyle",true);
 if(phase==="round-error")return '<span class="pill">🎮 ROUND RETRY</span><h2 style="margin-top:12px">お題を取得できませんでした</h2><div class="zg-hint" role="alert">'+esc(error||"通信状態を確認して再試行してください。")+'</div><p class="muted small">人数・難易度・GM設定は保持しています。</p>'+action("🔄 同じ設定で再試行","retryRound")+action("← ゲーム設定へ戻る","backSettings",true);
 if(phase==="round-loading")return '<span class="pill">🎮 ROUND PREPARATION</span><h2 style="margin-top:12px">次のゲームを準備中…</h2><div class="zg-hint" role="status" aria-live="polite">お題を安全に取得しています。画面はそのままにしてください。</div>';
 if(phase==="gm-choice")return '<span class="pill">🤝 対面 · GM</span><h2 style="margin-top:12px">専任GMを置きますか？</h2>'+(playMethod==="handoff"?'<div class="zg-hint">手渡し方式ではどちらも利用できます。<strong>GMなし</strong>ならCA主催者もプレイヤーに含めてお題を確認・投票します。主催者はプレイヤー1番を担当してください。</div>'+action('👑 GMあり：主催者は司会専任',"gmDedicated")+action('🙌 GMなし：主催者も参加',"gmPlaying",true)+'<p class="muted small">GMなしでも認証済みのCA主催者は必要です。進行は参加者が協力して行い、他人のお題・役職を開かないでください。</p>':'<div class="zg-hint">QRルームの管理権限は現在CA主催者にのみ付与されます。GMなしでは主催者も承認済み参加者として登録されます。</div>'+action('👑 GMあり：主催者は司会専任',"gmDedicated")+''+action('🙌 GMなし：主催者も参加',"gmPlaying",true)+'<p class="muted small">QRルームでは承認済みの参加者へお題を配布できます。メダル投票・遠隔投票は準備中です。</p>')+action('← 手渡し／ルーム選択に戻る',"backMethod",true);
 if(phase==="pass")return '<span class="pill">お題配布 '+(player+1)+' / '+round.count+'</span><h2 style="margin-top:12px">自分のお題を確認</h2><div class="zg-hint">'+(gmJoins&&player===0?'🙌 専任GMなし：CA主催者はプレイヤー1番として参加します。自分のお題だけを確認し、次の人へ渡す前に必ず隠してください。':'プレイヤー'+(player+1)+'番だけが画面を見てください。次の人へ渡すときは必ず隠してください。')+'</div><div class="zg-secret">'+(visible?privatePrompt():'<div style="font-size:56px">🔒</div><strong>本人だけが開いてね</strong>')+'</div>'+action(visible?'覚えた！':'お題を見る',visible?'next':'show')+action('最初からやり直す','reset',true);
 if(phase==="talk")return '<span class="pill">🎤 '+(mode==="free"?"自由トーク":"順番に2周・"+talkRound+"周目")+'</span><h2 style="margin-top:12px">会話で探り合おう！</h2><p class="muted strong">全員に発言の機会を。うまく嘘を混ぜるのも作戦！</p><div class="zg-timer" data-clock>'+ (duration===0?'∞':fmt(remaining))+'</div><div class="zg-grid"><button data-act="timer" class="zg-btn secondary"'+(!duration?' disabled':'')+'>'+(running?'⏸ 一時停止':'▶ タイマー')+'</button><button data-act="extend" class="zg-btn secondary"'+(!duration?' disabled':'')+'>＋30秒</button><button data-act="topic" class="zg-btn secondary">🎤 別の話題</button><button data-act="talkRound" class="zg-btn secondary">🔁 次の周へ</button></div><div class="zg-hint">トーク補助：<strong>'+esc(topics[topic])+'</strong></div>'+

   action(cardCooldownUntil>Date.now()?'🍂 質問カード（クールダウン中）':'🍂 質問カードを使う',"cardChoose",true,cardCooldownUntil>Date.now())+
   (questionUsed.length?'<h3>使用済みの質問</h3>'+questionUsed.map(q=>'<div class="zg-question-history">プレイヤー'+(q.owner+1)+'番：'+esc(q.text)+'</div>').join(""):'')+
   '<div class="zg-hint">📣 全員で「せーの！」と一斉に指差そう。最終投票が始まるまでは誰にも正体を明かさないでね。</div>'+action('🗳️ 「せーの！」指差し投票へ','vote');
  if(phase==="vote")return voteView();
  if(phase==="results")return resultView();
 return '<p>ゲームを準備してください</p>';
 }
 function render(){if(destroyed)return;host.innerHTML=panel();const clockRoot=host.querySelector("#zg-room-countdown");if(clockRoot){clockRoot.append(countdownNode);if(gmMedalRoom===roomId&&gmMedalState)roomCountdown.update(gmMedalState);else roomCountdown.hide()}else roomCountdown.hide();const gmRoot=host.querySelector("#zg-gm-medals");if(gmRoot&&gmMedalRoom===roomId&&gmMedalState){gmRoot.append(medalAnnouncements(gmMedalState));gmShow.update(gmMedalState)}else gmShow.hide();const medalRoot=host.querySelector("#zg-host-medals");if(medalRoot){if(hostMedalRoom!==roomId||!hostMedalControl){hostMedalRoom=roomId;const id=roomId;const node=document.createElement("div");hostMedalControl={node,control:mountRoomMedals(node,b=>{const h=roomHostCredentials();if(!h||roomId!==id)throw Error("参加情報がありません");return gateway.roomAction({...b,session:h.session,device:h.device})},undefined,{showAnnouncements:false})}}medalRoot.append(hostMedalControl.node);void hostMedalControl.control.refresh()}else if(hostMedalControl){hostMedalControl.control.hide();if(hostMedalRoom!==roomId)hostMedalControl=null;}const set=(id,v)=>{const e=host.querySelector(id);if(e)e.value=String(v)};if(phase==="setup"){set("#zg-level",level);set("#zg-mode",mode);set("#zg-duration",duration)}}
 let lastMedalPoll=0;
 const timer=window.setInterval(()=>{if(!destroyed&&!document.hidden&&!busy&&!gmMedalPolling&&phase==="room-lobby"&&roomGame?.phase==="talk"&&Date.now()-lastMedalPoll>=2000){lastMedalPoll=Date.now();gmMedalPolling=true;const id=roomId;void gateway.roomAction({action:"gmMedalStatus",roomId:id}).then(r=>{if(!destroyed&&roomId===id&&phase==="room-lobby"){const changed=gmMedalRoom!==id||JSON.stringify({...gmMedalState,serverNow:null})!==JSON.stringify({...r.medals,serverNow:null});gmMedalRoom=id;gmMedalState=r.medals;if(changed)render();else roomCountdown.update(gmMedalState)}}).catch(()=>{}).finally(()=>{gmMedalPolling=false})}if(!destroyed&&phase==="talk"&&cardAnnouncement&&Date.now()>=cardAnnouncementUntil){cardAnnouncement=null;render()}
   if(!destroyed&&phase==="talk"&&cardCooldownUntil&&Date.now()>=cardCooldownUntil){cardCooldownUntil=0;render()}
   if(!destroyed&&phase==="talk"&&midpointNotice&&Date.now()>=midpointUntil){midpointNotice=null;render()}
   if(!destroyed&&phase==="talk"&&running&&duration){
    tickTalk();
    if(playMethod!=="handoff"&&!midpointFired&&talkElapsedMs>=duration*500&&!cardAnnouncement){
      midpointFired=true;const leaders=suspicionLeaders(medalTotals);
      midpointNotice=leaders.length?'最も疑われているのは '+leaders.map(i=>(i+1)+'番').join('・')+'！':'まだ疑惑メダルは投げられていません';
      midpointUntil=Date.now()+8000;render();
    }
    remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));const el=host.querySelector("[data-clock]");if(el)el.textContent=fmt(remaining);if(!remaining){running=false;render()}}},250);
 async function begin(){
  if(busy||destroyed||playStyle!=="face-to-face"||(phase!=="setup"&&phase!=="round-error"&&phase!=="gm-choice")||playMethod!=="handoff")return;
  busy=true;error="";phase="round-loading";render();
  try{
   const result=await gateway.newRound({count,difficulty:level,recent:history});
   if(destroyed)return;
   const value=result?.round;
   if(!value||!Array.isArray(value.prompts)||value.prompts.length!==count||!Number.isInteger(value.wolf)||value.wolf<0||value.wolf>=count||!value.pair?.id)throw Error("お題の形式を確認できませんでした");
   round=value;mimikyuIndex=-1;
    if(gameMode==="manual"&&enableMimikyu){
      const candidates=Array.from({length:count},(_,i)=>i).filter(i=>i!==value.wolf);
      const random=new Uint32Array(1);crypto.getRandomValues(random);
      mimikyuIndex=candidates[random[0]%candidates.length];
    }
    roundNo++;history=[...history,value.pair.id].slice(-6);recentSave(history);
   questionHands=Array.from({length:count},()=>Array.from({length:5},drawQuestion));questionUsed=[];cardPlayer=-1;cardCooldownUntil=0;cardAnnouncement=null;cardAnnouncementUntil=0;cardWasRunning=false;
    medalTotals=Array(count).fill(0);medalUsed=Array(count).fill(0);medalActor=-1;medalTarget=-1;medalWasRunning=false;midpointFired=false;midpointNotice=null;midpointUntil=0;talkElapsedMs=0;talkResumeAt=0;
    phase="pass";player=0;visible=false;remaining=duration;running=false;talkRound=1;topic=(topic+1)%topics.length;vote=0;voteCounts=Array(count).fill(0);voteFinalists=null;voteRound=1;voteDecision=null;reveal=false;
  }catch(e){if(!destroyed){error=e instanceof Error?e.message:"お題を取得できませんでした";phase="round-error"}}
  finally{busy=false;render()}
 }
 function reset(){medalTotals=[];medalUsed=[];medalActor=-1;medalTarget=-1;medalWasRunning=false;midpointFired=false;midpointNotice=null;midpointUntil=0;talkElapsedMs=0;talkResumeAt=0;questionHands=[];questionUsed=[];cardPlayer=-1;cardCooldownUntil=0;cardAnnouncement=null;cardAnnouncementUntil=0;cardWasRunning=false;phase="setup";round=null;mimikyuIndex=-1;player=0;visible=false;running=false;vote=0;voteCounts=[];voteFinalists=null;voteRound=1;voteDecision=null;reveal=false;error="";render()}
 function backSettings(){if(busy)return;phase="setup";round=null;mimikyuIndex=-1;running=false;visible=false;error="";render()}
  function backMethod(){if(busy)return;phase="method-select";playMethod=null;gmJoins=false;round=null;mimikyuIndex=-1;running=false;visible=false;error="";render()}
 function chooseStyle(){if(busy)return;phase="play-style";playStyle=null;playMethod=null;gmJoins=false;round=null;mimikyuIndex=-1;running=false;visible=false;error="";render()}
 function act(name){
  if(destroyed)return;
  if(name==="closeQuestionOverlay"){if(phase==="talk"&&cardAnnouncement){cardAnnouncement=null;cardAnnouncementUntil=0;render()}return}
  if(name==="closeMidpoint"){if(phase==="talk"&&midpointNotice){midpointNotice=null;midpointUntil=0;render()}return}
  if(phase==="talk"&&midpointNotice&&Date.now()<midpointUntil)return;
  if(phase==="talk"&&cardAnnouncement&&Date.now()<cardAnnouncementUntil)return;
  if(name==="notebook"){if(typeof onNotebook==="function"){destroy();onNotebook();}return}
  if(name==="back"){destroy();onBack();return}
  if(name==="remote"){playStyle="remote";phase="remote-entry";render();return}
  if(name==="face-to-face"){playStyle="face-to-face";phase="method-select";render();return}
  if(name==="chooseStyle"){chooseStyle();return}
  if(name==="backSettings"){backSettings();return}
  if(name==="minus"){count=Math.max(3,count-1);render();return}
  if(name==="plus"){count=Math.min(12,count+1);render();return}
  if(name==="start"){
   if(phase==="setup"){
    gameMode=enableMimikyu?"manual":"simple";if(playMethod==="handoff"){void begin();return}if(busy)return;busy=true;error="";render();void (async()=>{try{const room=await gateway.createRoom({gmMode:gmJoins?"playing":"dedicated",maxPlayers:count,difficulty:level,conversation:mode,talkSeconds:duration,enableMimikyu});if(destroyed)return;if(!/^[a-f0-9]{64}$/.test(room.invite))throw Error("招待キーが不正です");roomLink=new URL("./zoroark-join.html",location.href).href+"#"+room.invite;roomId=room.roomId;roomMax=count;roomState="lobby";roomGame=null;hostStatus=null;hostPrompt=null;saveRoom();if(gmJoins){if(!room.hostGuestId||!room.hostSession||!room.hostDevice)throw Error("主催者の参加情報がありません");sessionStorage.setItem("zg-host:"+roomId,JSON.stringify({guestId:room.hostGuestId,session:room.hostSession,device:room.hostDevice,expiresAt:room.expiresAt}));}phase="room-lobby";const list=await gateway.roomAction({action:"list",roomId});roomParticipants=list.participants||[];saveRoom()}catch(e){error=e.message||"ルーム作成に失敗しました"}finally{busy=false;render()}})();return;
   }
   // A completed handoff game should start the next round with the same settings.
   // Also handles the results summary (if reached) without returning to setup.
   if((phase==="results"||phase==="medal-summary")&&reveal&&playMethod==="handoff"&&!busy){
    phase="gm-choice";void begin();return;
   }
   return;
  }
  if(name==="retryRound"&&phase==="round-error"){void begin();return}
  if(name==="backGm"&&(phase==="round-error"||phase==="setup")){phase="gm-choice";error="";render();return}
  if(name==="chooseHandoff"&&phase==="method-select"){playMethod="handoff";phase="gm-choice";render();return}
  if(phase==="room-lobby"&&["roomMedalStatus","roomMedalMidpoint","roomMedalFinalize"].includes(name)){if(busy)return;busy=true;error="";void (async()=>{try{if(name==="roomMedalFinalize"&&!confirm("会話を終了して最終集計しますか？"))return;const r=await gateway.roomAction({action:name==="roomMedalMidpoint"?"gmMedalMidpoint":name==="roomMedalFinalize"?"gmMedalFinalize":"gmMedalStatus",roomId});gmMedalRoom=roomId;gmMedalState=r.medals}catch(e){error=e.message||"集計状態を確認できません"}finally{busy=false;render()}})();return}
  if(phase==="room-lobby"&&["startRoomPrompt","refreshRoomPrompt","hostPromptOpen","hostPromptAck"].includes(name)){void roomPromptAction(name);return}
  if(phase==="room-lobby"&&(name==="refreshRoom"||/^(approve|reject):[a-f0-9-]{36}$/i.test(name))){if(busy)return;busy=true;error="";render();const [op,guestId]=name.split(":");void (async()=>{try{const result=await gateway.roomAction({action:op==="refreshRoom"?"list":op,roomId,guestId});roomParticipants=result.participants||[];roomState=result.room?.state||"lobby";saveRoom();if(roomState!=="lobby")await refreshRoomGame()}catch(e){error=e.message||"参加者を更新できません"}finally{busy=false;render()}})();return}
  if(name==="closeRoom"&&phase==="room-lobby"&&!busy){
   if(!confirm("ルームを閉鎖しますか？参加者は再入室できなくなります。"))return;
   busy=true;error="";render();const closingId=roomId;
   void (async()=>{try{const result=await gateway.roomAction({action:"close",roomId:closingId});if(result.status!=="ended"||result.roomId!==closingId)throw Error("閉鎖を確認できません");try{sessionStorage.removeItem("zg-host:"+closingId)}catch{}roomId="";roomLink="";roomParticipants=[];roomMax=0;roomState="lobby";roomGame=null;hostStatus=null;hostPrompt=null;saveRoom();phase="method-select";}catch(e){error=e.message||"ルームを閉鎖できません"}finally{busy=false;render()}})();return;
  }
  if(name==="roomMenu"&&phase==="room-lobby"&&!busy){hostPrompt=null;promptEpoch++;phase="method-select";error="";render();return}
  if(name==="copyRoom"&&phase==="room-lobby"){void navigator.clipboard.writeText(roomLink);return}
  if(name==="chooseRoom"&&phase==="method-select"){if(busy)return;playMethod="room";if(!roomId){phase="gm-choice";render();return}const id=roomId;busy=true;error="";render();void (async()=>{try{const result=await gateway.roomAction({action:"list",roomId:id});if(destroyed||roomId!==id)return;const room=result.room;if(!room||room.id!==id)throw Error("ルームの一致を確認できません");if(room.state==="ended"||(room.expires_at&&Date.parse(room.expires_at)<=Date.now())){sessionStorage.removeItem("zg-host:"+id);roomId="";roomLink="";roomParticipants=[];roomMax=0;roomState="lobby";roomGame=null;hostStatus=null;hostPrompt=null;saveRoom();phase="gm-choice";return}const host=JSON.parse(sessionStorage.getItem("zg-host:"+id)||"null");if(room.gm_mode==="playing"||host){if(!host)throw Error("主催者の参加情報がありません");const me=await gateway.roomAction({action:"me",session:host.session,device:host.device});if(!me.participant||!result.participants?.some(p=>p.id===host.guestId&&p.state==="approved"))throw Error("主催者の参加状態を確認できません")}roomParticipants=result.participants||[];roomState=room.state;roomMax=room.max_players||roomMax;hostPrompt=null;saveRoom();phase="room-lobby";if(roomState!=="lobby")await refreshRoomGame()}catch(e){error=e.message||"ルームの状態を確認できません";phase="room-lobby"}finally{busy=false;render()}})();return}
  if(name==="backMethod"){backMethod();return}
  if((name==="gmDedicated"||name==="gmPlaying")&&phase==="gm-choice"&&(playMethod==="handoff"||playMethod==="room")){gmJoins=name==="gmPlaying";phase="setup";error="";render();return}
  if(name==="show"){visible=true;render();return}
  if(name==="next"){visible=false;if(player+1===round.count){phase="talk"}else player++;render();return}
  if(name==="medalChoose"){
    if(phase!=="talk"||playMethod==="handoff")return;
    medalWasRunning=Boolean(running);
    if(running){remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));pauseTalk()}
    phase="medal-owner";medalActor=-1;medalTarget=-1;render();return;
   }
   if(name.startsWith("medalActor:")&&phase==="medal-owner"){
    const i=Number(name.slice("medalActor:".length));
    if(Number.isInteger(i)&&i>=0&&i<count){medalActor=i;phase="medal-handoff";render()}return;
   }
   if(name==="medalOpen"&&phase==="medal-handoff"&&medalActor>=0){phase="medal-private";render();return}
   if(name.startsWith("medalTarget:")&&phase==="medal-private"&&medalActor>=0&&medalUsed[medalActor]<3){
    const i=Number(name.slice("medalTarget:".length));
    if(Number.isInteger(i)&&i>=0&&i<count&&i!==medalActor){medalTarget=i;phase="medal-confirm";render()}return;
   }
   if(name==="medalCancel"&&phase==="medal-confirm"){medalTarget=-1;phase="medal-private";render();return}
   if(name==="medalCommit"&&phase==="medal-confirm"&&medalActor>=0&&medalTarget>=0&&medalActor!==medalTarget&&medalUsed[medalActor]<3){
    medalUsed[medalActor]++;medalTotals[medalTarget]++;medalTarget=-1;phase="medal-done";render();return;
   }
   if(name==="medalClose"&&phase.startsWith("medal-")&&phase!=="medal-summary"){
    if(medalWasRunning)resumeTalk();
    medalWasRunning=false;medalActor=-1;medalTarget=-1;phase="talk";render();return;
   }
   if(name==="medalResults"&&playMethod!=="handoff"&&phase==="results"&&reveal){phase="medal-summary";render();return}
   if(name==="backResults"&&phase==="medal-summary"){phase="results";render();return}
   if(name==="cardChoose"){
    if(phase!=="talk"||Date.now()<cardCooldownUntil)return;
    cardWasRunning=Boolean(running);
    if(running){remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));pauseTalk()}
    phase="card-owner";render();return;
   }
   if(name.startsWith("cardOwner:")){
    if(phase!=="card-owner")return;
    const i=Number(name.slice("cardOwner:".length));
    if(Number.isInteger(i)&&i>=0&&i<count){cardPlayer=i;phase="card-handoff";render()}
    return;
   }
   if(name==="cardOpen"&&phase==="card-handoff"&&cardPlayer>=0){phase="card-private";render();return}
   if(name.startsWith("cardUse:")){
    if(phase!=="card-private"||cardPlayer<0||Date.now()<cardCooldownUntil)return;
    const i=Number(name.slice("cardUse:".length));
    if(!Number.isInteger(i)||i<0||i>=questionHands[cardPlayer].length)return;
    const id=questionHands[cardPlayer][i],owner=cardPlayer;
    questionUsed.push({owner,text:topics[id]});
    questionHands[owner][i]=drawQuestion();
    cardCooldownUntil=Date.now()+10000;
    cardAnnouncement={owner,text:topics[id]};cardAnnouncementUntil=Date.now()+10000;
    closeCards();return;
   }
   if(name==="cardClose"&&(phase==="card-owner"||phase==="card-handoff"||phase==="card-private")){closeCards();return}
   if(name==="timer"){if(duration===0)return;if(running){remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));pauseTalk()}else if(remaining>0){resumeTalk()}render();return}
  if(name==="extend"){if(!duration)return;remaining+=30;if(running)deadline+=30000;render();return}
  if(name==="topic"){topic=(topic+1)%topics.length;render();return}
  if(name==="talkRound"){talkRound=talkRound===1?2:1;render();return}
  if(name==="vote"){pauseTalk();phase="vote";vote=0;voteCounts=Array(count).fill(0);voteFinalists=null;voteRound=1;voteDecision=null;render();return}
  if(name.startsWith("addVote:")||name.startsWith("subtractVote:")){
   if(phase!=="vote")return;
   const index=Number(name.split(":")[1]);
   const allowed=voteFinalists===null||voteFinalists.includes(index);
   if(!Number.isInteger(index)||index<0||index>=count||!allowed)return;
   const total=voteCounts.reduce((sum,n)=>sum+n,0);
   if(name.startsWith("addVote:")&&total<count)voteCounts[index]++;
   if(name.startsWith("subtractVote:")&&voteCounts[index]>0)voteCounts[index]--;
   render();return;
  }
  if(name==="judgeVotes"){
   if(phase!=="vote")return;
   const result=judgeZoroarkVotes({counts:voteCounts,gameMode,wolfIndex:round.wolf,mimikyuIndex,eligibleCandidates:voteFinalists,voterCount:count});
   if(result.status==="runoff"){
     voteFinalists=result.candidates;voteCounts=Array(count).fill(0);voteRound++;render();return;
   }
   if(result.status==="winner"){
     voteDecision=result;vote=result.selectedIndex+1;phase="results";reveal=false;render();
   }
   return;
  }
  if(name==="returnTalk"){phase="talk";render();return}
  
  if(name==="reveal"){reveal=true;render();return}
  if(name==="reset"){reset()}
 }
 let swipeStart=null;
 const onTouchStart=event=>{if(playMethod!=="handoff"&&((phase==="results"&&reveal)||phase==="medal-summary")){const t=event.touches?.[0];if(t)swipeStart={x:t.clientX,y:t.clientY}}};
 const onTouchEnd=event=>{if(!swipeStart)return;const t=event.changedTouches?.[0],start=swipeStart;swipeStart=null;if(!t)return;const dx=t.clientX-start.x,dy=t.clientY-start.y;if(Math.abs(dx)<70||Math.abs(dy)>85)return;if(playMethod!=="handoff"&&phase==="results"&&reveal&&dx<0){phase="medal-summary";render()}else if(playMethod!=="handoff"&&phase==="medal-summary"&&dx>0){phase="results";render()}};
 const click=event=>{const b=event.target.closest("[data-act]");if(b&&host.contains(b)&&!b.disabled)act(b.dataset.act)};
 const change=event=>{if(event.target.id==="zg-level")level=event.target.value;if(event.target.id==="zg-mode")mode=event.target.value;if(event.target.id==="zg-duration"){duration=Number(event.target.value);remaining=duration}if(event.target.id==="zg-mimikyu"){enableMimikyu=Boolean(event.target.checked);render()}};
 const hidden=()=>{if(document.hidden){gmShow.hide();hostMedalControl?.control.hide();promptEpoch++;if(hostPrompt){hostPrompt=null;render()}}if(document.hidden&&phase==="pass"&&visible){visible=false;render()}if(document.hidden&&phase==="card-private"){phase="card-handoff";render()}if(document.hidden&&(phase==="medal-private"||phase==="medal-confirm")){medalTarget=-1;phase="medal-handoff";render()}};
 host.addEventListener("click",click);host.addEventListener("touchstart",onTouchStart);host.addEventListener("touchend",onTouchEnd);host.addEventListener("change",change);document.addEventListener("visibilitychange",hidden);
 function destroy(){if(destroyed)return;destroyed=true;gmShow.hide();hostMedalControl?.control.hide();roomCountdown.destroy();clearInterval(timer);host.removeEventListener("click",click);host.removeEventListener("touchstart",onTouchStart);host.removeEventListener("touchend",onTouchEnd);host.removeEventListener("change",change);document.removeEventListener("visibilitychange",hidden)}
 render();
 return destroy;
}
