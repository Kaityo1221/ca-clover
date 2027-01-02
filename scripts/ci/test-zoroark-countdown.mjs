import assert from 'node:assert/strict';
import {mountRoomCountdown} from '../../docs/zoroark-room-countdown.mjs';
import {readFileSync} from 'node:fs';
let elapsed=0,cb=null;
class Node {constructor(){this.children=[];this.style={};this.textContent='';} append(...n){this.children.push(...n)} setAttribute(){} remove(){this.removed=true}}
globalThis.document={createElement:()=>new Node()};
Object.defineProperty(globalThis,'performance',{value:{now:()=>elapsed},configurable:true});
globalThis.setInterval=f=>{cb=f;return 1};globalThis.clearInterval=()=>{cb=null};
const root=new Node(),c=mountRoomCountdown(root),p=root.children[0],[,clock,bar,hint]=p.children;
const base=Date.parse('2027-01-02T00:00:00Z'),iso=n=>new Date(base+n*1000).toISOString();
const state=(d,n)=>({talkSeconds:d,serverNow:iso(n),talkStartedAt:iso(0),talkEndsAt:iso(d),midpointAt:iso(d/2)});
function check(id,fn){fn();console.log(id+' PASS')}
for(const d of [120,180,300])check('duration-'+d,()=>{c.update(state(d,0));assert.equal(clock.textContent,String(d/60).padStart(2,'0')+':00');assert.equal(bar.value,100)});
check('tick',()=>{c.update(state(180,0));elapsed+=22000;cb();assert.equal(clock.textContent,'02:38');assert.equal(hint.textContent,'疑惑速報まで 01:08')});
check('resume',()=>{c.update(state(180,100));assert.equal(clock.textContent,'01:20')});
check('last-ten',()=>{c.update(state(180,170));assert.equal(clock.style.color,'#ff7777');elapsed+=500;cb();assert.equal(clock.style.color,'#ffe09a')});
check('expiry',()=>{c.update(state(180,180));assert.equal(clock.textContent,'TIME UP!');assert.equal(bar.value,0)});
check('final',()=>{c.update({...state(180,180),finalized:true});assert.equal(hint.textContent,'最終集計')});
check('unlimited',()=>{c.update({talkSeconds:0});assert.equal(clock.textContent,'∞');assert.equal(bar.hidden,true)});
check('missing-time',()=>{c.update({talkSeconds:180});assert.equal(clock.textContent,'--:--')});
check('hide',()=>{c.hide();assert.equal(cb,null);assert.equal(p.hidden,true)});
check('destroy',()=>{c.destroy();assert.equal(p.removed,true)});
check('guest-wiring',()=>{const s=readFileSync('docs/zoroark-join.html','utf8');assert.match(s,/value=>value\?countdown.update\(value\):countdown.hide\(\)/)});
check('host-wiring',()=>{const s=readFileSync('docs/zoroark-local.mjs','utf8');assert.match(s,/else roomCountdown.update\(gmMedalState\)/);assert.match(s,/roomCountdown.destroy\(\)/)});
