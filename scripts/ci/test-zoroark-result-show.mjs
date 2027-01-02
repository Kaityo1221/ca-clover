import assert from 'node:assert/strict';
import {createMedalShow,medalAnnouncements} from '../../docs/zoroark-room-medals.mjs';
class N{constructor(){this.children=[];this.style={};this.textContent=''}append(...ns){for(const n of ns){n.parent=this;this.children.push(n)}}setAttribute(){}remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this)}}
globalThis.document={body:new N(),createElement:()=>new N(),hidden:false};globalThis.matchMedia=()=>({matches:false});
let now=0,id=0,q=new Map();globalThis.setTimeout=(fn,ms)=>{q.set(++id,{fn,t:now+ms});return id};globalThis.clearTimeout=i=>q.delete(i);
function advance(ms){const end=now+ms;while(true){const next=[...q].filter(([i,v])=>v.t<=end).sort((a,b)=>a[1].t-b[1].t)[0];if(!next)break;q.delete(next[0]);now=next[1].t;next[1].fn()}now=end}
const walk=n=>[n,...n.children.flatMap(walk)];const has=t=>walk(document.body).some(n=>n.textContent===t);const ck=(id,fn)=>{fn();console.log(id+' PASS')};
const s={talkStartedAt:'2027-01-02T00:00:00Z',talkSeconds:180,playerNames:{1:'A',2:'B',3:'C'},midpoint:null,finalized:false};
const mid={...s,midpoint:[2,3]};const fin={...mid,finalized:true,finalTotals:[{number:2,total:3},{number:1,total:1},{number:3,total:3}]};
const show=createMedalShow();
ck('S01 initial silent',()=>{show.update(s);assert.equal(document.body.children.length,0)});
ck('S02 midpoint delay',()=>{show.update(mid);assert.ok(has('⚡ 疑惑速報 ⚡'));assert.ok(!has('2番 B・3番 C！'));advance(2000);assert.ok(has('2番 B・3番 C！'))});
ck('S03 privacy',()=>assert.ok(has('投票者・獲得枚数は秘密')));
ck('S04 auto close and dedupe',()=>{advance(3000);show.update(mid);assert.equal(document.body.children.length,0)});
ck('S05 final server confirmation',()=>{show.update({...mid,finalTotals:fin.finalTotals});assert.equal(document.body.children.length,0);show.update(fin);assert.ok(has('TIME UP!'))});
ck('S06 ordered reveal',()=>{advance(1500);assert.ok(has('1番 A：1枚'));assert.ok(!has('2番 B：3枚'));advance(700);assert.ok(has('2番 B：3枚'));assert.ok(has('3番 C：3枚'))});
ck('S07 tied highlight',()=>{for(const t of ['2番 B：3枚','3番 C：3枚'])assert.match(walk(document.body).find(n=>n.textContent===t).style.cssText,/border/)});
ck('S08 final persistent summary',()=>{advance(6000);show.update(fin);assert.equal(document.body.children.length,0);assert.ok(walk(medalAnnouncements(fin)).some(n=>n.textContent==='2番 B：3枚'))});
ck('S09 reload catchup',()=>{createMedalShow().update(fin);assert.equal(document.body.children.length,0)});
ck('S10 unlimited new round',()=>{const u={...s,talkStartedAt:'2027-01-02T01:00:00Z',talkSeconds:0};show.update(u);show.update({...u,midpoint:[]});assert.ok(has('⚡ 疑惑速報 ⚡'));advance(2000);assert.ok(has('まだ疑惑メダルは投げられていません'));show.hide();assert.equal(q.size,0)});
ck('S11 reduced motion',()=>{globalThis.matchMedia=()=>({matches:true});const u={...s,talkStartedAt:'2027-01-02T02:00:00Z'};show.update(u);show.update({...u,midpoint:[1]});assert.equal(document.body.children.length,0)});
ck('S12 hidden suppression',()=>{globalThis.matchMedia=()=>({matches:false});document.hidden=true;const u={...s,talkStartedAt:'2027-01-02T03:00:00Z'};show.update(u);show.update({...u,midpoint:[1]});assert.equal(document.body.children.length,0)});
