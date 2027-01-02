import assert from 'node:assert/strict';
import {mountRoomMedals} from '../../docs/zoroark-room-medals.mjs';
let animations=0,confirmOK=true,calls=0,fail=false;
class N{constructor(tag='div'){this.tag=tag;this.children=[];this.textContent='';this.style={};this.dataset={};this.attrs={}}append(...x){for(const n of x){n.parent=this;this.children.push(n)}}replaceChildren(...x){this.children=[];this.append(...x)}setAttribute(k,v){this.attrs[k]=v}remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this)}querySelectorAll(){return walk(this).filter(n=>n.dataset.medalTarget)}animate(){animations++;return {cancel(){this.oncancel?.()}}}}
const walk=n=>[n,...n.children.flatMap(walk)];
globalThis.document={createElement:t=>new N(t)};globalThis.confirm=()=>confirmOK;globalThis.matchMedia=()=>({matches:false});
let state={playerNames:{1:'会長',2:'まっさん',3:'A'},players:[{number:2,id:'b'},{number:3,id:'c'}],remaining:3,finalized:false};
const root=new N();const ctl=mountRoomMedals(root,async b=>{if(b.action==='medalAward'){calls++;if(fail)throw Error('network');state={...state,remaining:state.remaining-1,accepted:true}}return {medals:state}});
const buttons=()=>walk(root).filter(n=>n.tag==='button');const has=t=>walk(root).some(n=>n.textContent===t);
async function ck(id,fn){await fn();console.log(id+' PASS')}
await ctl.refresh();
await ck('P01 sorted rows',()=>assert.deepEqual(walk(root).filter(n=>n.tag==='span').map(n=>n.textContent),['1番 会長（あなた）','2番 まっさん','3番 A']));
await ck('P02 right medal buttons',()=>{assert.equal(buttons().length,2);assert.equal(buttons()[0].textContent,'🪙');assert.equal(buttons()[0].attrs['aria-label'],'2番 まっさんへ1枚')});
await ck('P03 cancel',async()=>{confirmOK=false;await buttons()[0].onclick();assert.equal(calls,0);assert.equal(animations,0);confirmOK=true});
await ck('P04 accepted private animation',async()=>{await buttons()[0].onclick();assert.equal(calls,1);assert.equal(animations,1);assert.ok(has('残り 2 / 3枚'))});
await ck('P05 status no animation',async()=>{await ctl.refresh();assert.equal(animations,1)});
await ck('P06 failure no animation',async()=>{fail=true;await buttons()[0].onclick();assert.equal(animations,1);assert.equal(buttons()[1].disabled,true);fail=false});
await ck('P07 retry',async()=>{await buttons()[0].onclick();assert.equal(animations,2);assert.ok(has('残り 1 / 3枚'))});
await ck('P08 reduced motion',async()=>{globalThis.matchMedia=()=>({matches:true});await buttons()[0].onclick();assert.equal(animations,2);assert.ok(buttons().every(b=>b.disabled))});
await ck('P09 finalized list retained',async()=>{state={...state,finalized:true};await ctl.refresh();assert.equal(buttons().length,2);assert.ok(buttons().every(b=>b.disabled));assert.ok(has('受付終了'))});
await ck('P10 hide',()=>{ctl.hide();assert.equal(root.children.length,0)});
