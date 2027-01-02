import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import {validOwnPrompt,privateRoomPrompt} from "../../docs/zoroark-room-prompt.mjs";
const own={phase:"ready",number:2,prompt:"<A>",mimikyu:false};
test("private prompt escapes HTML and does not show normal roles",()=>{
 assert.ok(validOwnPrompt(own));
 const html=privateRoomPrompt(own);
 assert.match(html,/&lt;A&gt;/);
 assert.doesNotMatch(html,/ゾロアーク|村人|ミミッキュ|<A>/);
 assert.match(html,/自分だけで覚えてね！/);
});
test("only Mimikyu is identified; exact line break",()=>{
 assert.match(privateRoomPrompt({...own,mimikyu:true}),/あなたはミミッキュです<br>ゾロアークのふりをして、<br>村人達を欺こう/);
});
test("invalid and already progressed prompts never render",()=>{
 for(const v of [null,{...own,phase:"talk"},{...own,number:0},{...own,mimikyu:undefined}])assert.equal(privateRoomPrompt(v),"");
});
test("join page uses session and device, hides secret on visibility change and acknowledgement",()=>{
 const join=readFileSync(new URL("../../docs/zoroark-join.html",import.meta.url),"utf8");
 assert.match(join,/call\(\{action,device,session\}\)/);
 assert.match(join,/hidePrompt\(\);showStatus\(await promptAction\("promptAck"\)\)/);
 assert.match(join,/visibilitychange/);
 assert.doesNotMatch(join,/sessionStorage\.setItem\([^\n]*prompt/i);
});
test("host obtains a personal prompt using existing host participant credentials",()=>{
 const host=readFileSync(new URL("../../docs/zoroark-local.mjs",import.meta.url),"utf8");
 assert.match(host,/action:"promptOpen",session:h.session,device:h.device/);
 assert.match(host,/action:"gmPromptStart",roomId/);
 assert.match(host,/roomState!=="lobby"\)await refreshRoomGame\(\)/);
 assert.match(host,/roomParticipants.some\(p=>p.id===h.guestId&&p.state==="approved"\)/);
});
test("guest UI event flow with isolated synthetic DOM and transport",async()=>{
 const {runInNewContext}=await import("node:vm");
 const script=readFileSync(new URL("../../docs/zoroark-join.html",import.meta.url),"utf8").split('<script type="module">')[1].split("</script>")[0].replace(/^\s*import[^\n]*\n/,"");
 const nodes=Object.fromEntries(["status","join","refresh","game","number","secret","open","ack","name","button"].map(id=>[id,{hidden:true,innerHTML:"",textContent:"",value:"テスト参加者",disabled:false}]));
 nodes.join.querySelector=()=>nodes.button;
 const listeners={},storage=()=>{const map=new Map();return{getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}};
 const window={addEventListener:(n,f)=>listeners[n]=f};
 const document={hidden:false,querySelector:s=>nodes[s.slice(1)],addEventListener:(n,f)=>listeners[n]=f};
 let approved=false,acked=false;const actions=[];
 const fetch=async(_url,req)=>{
  const b=JSON.parse(req.body);actions.push(b.action);
  let status=200,body;
  if(b.action==="me"){if(!approved){status=404;body={error:"session_unavailable"}}else body={participant:{state:"approved"}}}
  else if(b.action==="inspect")body={room:{id:"test"}};
  else if(b.action==="join"){approved=true;body={participant:{state:"approved"}}}
  else if(b.action==="promptStatus")body={game:{phase:acked?"talk":"ready",number:2,acknowledged:acked}};
  else if(b.action==="promptOpen")body={game:{phase:"ready",number:2,prompt:"秘密のお題",mimikyu:false}};
  else if(b.action==="promptAck"){acked=true;body={game:{phase:"talk",number:2,acknowledged:true}}}
  else throw Error(b.action);
  return {ok:status===200,json:async()=>body};
 };
 await runInNewContext("(async()=>{"+script+"})()",{document,window,location:{hash:"#"+ "a".repeat(64)},localStorage:storage(),sessionStorage:storage(),crypto:globalThis.crypto,fetch,setInterval:()=>0,validOwnPrompt,privateRoomPrompt});
 assert.equal(nodes.join.hidden,false);
 await nodes.join.onsubmit({preventDefault(){}});
 assert.equal(nodes.open.hidden,false);
 assert.equal(nodes.secret.innerHTML,"");
 await nodes.open.onclick();
 assert.match(nodes.secret.innerHTML,/秘密のお題/);
 document.hidden=true;listeners.visibilitychange();
 assert.equal(nodes.secret.innerHTML,"");
 document.hidden=false;await nodes.refresh.onclick();await nodes.open.onclick();
 assert.match(nodes.secret.innerHTML,/秘密のお題/);
 await nodes.ack.onclick();
 assert.equal(nodes.secret.innerHTML,"");assert.equal(nodes.open.hidden,true);assert.ok(acked);
 assert.match(nodes.status.textContent,/全員がお題を覚えました/);
 assert.equal(actions.filter(a=>a==="promptAck").length,1);
});
