import assert from 'node:assert/strict';
import {mountRoomMedals,medalAnnouncements} from '../../docs/zoroark-room-medals.mjs';
import {readFileSync} from 'node:fs';
class N{constructor(tag='div'){this.tag=tag;this.children=[];this.textContent=''}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}}
globalThis.document={createElement:t=>new N(t)};
const state={remaining:2,midpoint:[2],finalized:false,players:[{number:2,id:'other'}]};
const final={...state,finalized:true,finalTotals:[{number:2,total:1}]};
const flatten=n=>[n.textContent,...n.children.flatMap(flatten)];
const count=(n,s)=>flatten(n).filter(x=>x===s).length;
async function check(id,fn){await fn();console.log(id+' PASS')}
async function view(s,host){const root=new N();const c=mountRoomMedals(root,async()=>({medals:s}),undefined,host?{showAnnouncements:false}:undefined);await c.refresh();return root}
await check('D01 guest midpoint',async()=>assert.equal(count(await view(state,false),'📣 疑惑速報！'),1));
await check('D02 host midpoint',async()=>{const n=await view(state,true);n.append(medalAnnouncements(state));assert.equal(count(n,'📣 疑惑速報！'),1)});
await check('D03 guest final',async()=>assert.equal(count(await view(final,false),'🪙 疑惑メダル集計'),1));
await check('D04 host final',async()=>{const n=await view(final,true);n.append(medalAnnouncements(final));assert.equal(count(n,'🪙 疑惑メダル集計'),1)});
await check('D05 host controls',async()=>{const n=await view(state,true);assert.equal(count(n,'残り 2 / 3枚'),1);assert.equal(count(n,'2番へ1枚'),1)});
await check('D06 host wiring',()=>{const s=readFileSync('docs/zoroark-local.mjs','utf8');assert.match(s,/showAnnouncements:false/);assert.match(s,/gmRoot.append\(medalAnnouncements\(gmMedalState\)\)/)});
await check('D07 dedicated GM',()=>assert.equal(count(medalAnnouncements(final),'🪙 疑惑メダル集計'),1));
