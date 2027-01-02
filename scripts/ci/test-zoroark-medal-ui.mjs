import assert from "node:assert/strict";
import {mountRoomMedals,medalAnnouncements} from "../../docs/zoroark-room-medals.mjs";
class Element{constructor(tag){this.tag=tag;this.children=[];this.textContent="";this.disabled=false}append(...nodes){this.children.push(...nodes)}replaceChildren(...nodes){this.children=nodes}}
globalThis.document={createElement:tag=>new Element(tag)};
let confirmation=true;globalThis.confirm=()=>confirmation;
const all=e=>[e,...e.children.flatMap(all)],txt=e=>all(e).map(n=>n.textContent).join(" "),buttons=e=>all(e).filter(n=>n.tag==="button");
const initial={remaining:3,players:[{id:"a",number:2},{id:"b",number:3}],midpoint:null,finalized:false};
let root,control,calls,state,fail,wait;
function setup(s=initial){root=new Element("div");calls=[];state=structuredClone(s);fail=false;wait=null;confirmation=true;control=mountRoomMedals(root,async b=>{calls.push(b);if(wait)await wait;if(fail)throw Error("offline");if(b.action==="medalAward")state.remaining--;return {medals:structuredClone(state)}})}
async function test(label,f){await f();console.log("PASS "+label)}
await test("three medals and target numbers",async()=>{setup();await control.refresh();assert.match(txt(root),/残り 3 \/ 3枚/);assert.deepEqual(buttons(root).map(b=>b.textContent),["2番へ1枚","3番へ1枚"])});
await test("confirmation cancel no request",async()=>{setup();await control.refresh();confirmation=false;await buttons(root)[0].onclick();assert.equal(calls.length,1)});
await test("award decrements and UUID",async()=>{setup();await control.refresh();await buttons(root)[0].onclick();assert.equal(calls[1].targetId,"a");assert.match(calls[1].requestId,/^[0-9a-f-]{36}$/);assert.match(txt(root),/残り 2 \/ 3枚/)});
await test("same target allowed",async()=>{setup();await control.refresh();await buttons(root)[0].onclick();await buttons(root)[0].onclick();assert.equal(calls[2].targetId,"a");assert.notEqual(calls[1].requestId,calls[2].requestId)});
await test("zero remaining hides controls",async()=>{setup({...initial,remaining:0});await control.refresh();assert.equal(buttons(root).length,0)});
await test("failed award retries same UUID",async()=>{setup();await control.refresh();fail=true;await buttons(root)[0].onclick();assert.equal(buttons(root)[1].disabled,true);assert.match(txt(root),/再送/);fail=false;await buttons(root)[0].onclick();assert.deepEqual(calls[1],calls[2])});
await test("busy prevents duplicate send",async()=>{setup();await control.refresh();let release;wait=new Promise(r=>release=r);const b=buttons(root)[0];const p=b.onclick();await b.onclick();assert.equal(calls.length,2);release();await p});
await test("hide clears private controls",async()=>{setup();await control.refresh();control.hide();assert.equal(root.children.length,0)});
await test("late status after hide ignored",async()=>{setup();let release;wait=new Promise(r=>release=r);const p=control.refresh();control.hide();release();await p;assert.equal(root.children.length,0)});
await test("status failure hides controls",async()=>{setup();fail=true;await control.refresh();assert.equal(buttons(root).length,0);assert.match(txt(root),/利用できません/)});
await test("no midpoint before announcement",()=>{assert.equal(txt(medalAnnouncements(initial)),"")});
await test("zero votes announcement",()=>{assert.match(txt(medalAnnouncements({...initial,midpoint:[]})),/まだ疑惑メダルは投げられていません/)});
await test("tie numbers only",()=>{const t=txt(medalAnnouncements({...initial,midpoint:[2,3],actorId:"SECRET"}));assert.match(t,/2・3番/);assert.doesNotMatch(t,/SECRET/);assert.match(t,/獲得枚数は秘密/)});
await test("final all totals including zero",()=>{const t=txt(medalAnnouncements({...initial,finalized:true,finalTotals:[{number:2,total:3},{number:1,total:0}]}));assert.match(t,/2番：3枚/);assert.match(t,/1番：0枚/)});
await test("final hides award even with remaining",async()=>{setup({...initial,finalized:true,finalTotals:[{number:2,total:1}]});await control.refresh();assert.equal(buttons(root).length,0);assert.match(txt(root),/受付終了/)});
await test("midpoint visible with zero remaining",async()=>{setup({...initial,remaining:0,midpoint:[2]});await control.refresh();assert.match(txt(root),/疑惑速報/)});
