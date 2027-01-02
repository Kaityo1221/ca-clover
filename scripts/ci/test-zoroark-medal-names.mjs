import assert from 'node:assert/strict';
import {mountRoomMedals,medalAnnouncements,medalPlayerLabel} from '../../docs/zoroark-room-medals.mjs';
import {readFileSync} from 'node:fs';
class N{constructor(tag='div'){this.tag=tag;this.children=[];this.textContent=''}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}}
globalThis.document={createElement:t=>new N(t)};
const state={playerNames:{1:'自分',2:'まっさん'},remaining:2,midpoint:[2],finalized:false,players:[{number:2,id:'other'}]};
const final={...state,finalized:true,finalTotals:[{number:2,total:1}]};
const flatten=n=>[n.textContent,...n.children.flatMap(flatten)];
const count=(n,s)=>flatten(n).filter(x=>x===s).length;
async function check(id,fn){await fn();console.log(id+' PASS')}
async function view(s,host){const root=new N();const c=mountRoomMedals(root,async()=>({medals:s}),undefined,host?{showAnnouncements:false}:undefined);await c.refresh();return root}
await check('N01 label',()=>assert.equal(medalPlayerLabel(state,2),'2番 まっさん'));
await check('N02 fallback',()=>assert.equal(medalPlayerLabel(state,3),'3番'));
await check('N03 vote',async()=>assert.equal(count(await view(state,false),'2番 まっさんへ1枚'),1));
await check('N04 midpoint',()=>assert.equal(count(medalAnnouncements(state),'最も疑われているのは 2番 まっさん！'),1));
await check('N05 final',()=>assert.equal(count(medalAnnouncements(final),'2番 まっさん：1枚'),1));
await check('N06 host vote',async()=>assert.equal(count(await view(state,true),'2番 まっさんへ1枚'),1));
await check('N07 literal text',()=>assert.equal(medalPlayerLabel({playerNames:{2:'<b>X</b>'}},2),'2番 <b>X</b>'));
