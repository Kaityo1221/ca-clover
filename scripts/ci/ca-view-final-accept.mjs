import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(new URL('./participant-runtime/package.json',import.meta.url));
const {chromium}=require('playwright');
const sdkRoot=path.resolve('scripts/ci/participant-runtime/node_modules/@supabase/supabase-js');
const sdkPath=path.join(sdkRoot,'dist/umd/supabase.js');
assert.ok(existsSync(sdkPath),'Supabase UMD not found');
const sdk=readFileSync(sdkPath,'utf8');
const root=path.resolve('docs'), base='https://qa.invalid/ca-clover/',backend='https://wgiittrvgtiosogyhfcl.supabase.co';
const uid='11111111-1111-4111-8111-111111111111',cid='22222222-2222-4222-8222-222222222222',mid='33333333-3333-4333-8333-333333333333';
const now=new Date(),epoch=Math.floor(now/1000);
const token=[Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),Buffer.from(JSON.stringify({sub:uid,aud:'authenticated',role:'authenticated',iat:epoch,exp:epoch+3600})).toString('base64url'),'synthetic'].join('.');
const session={access_token:token,refresh_token:'synthetic-refresh',token_type:'bearer',expires_at:epoch+3600,expires_in:3600,user:{id:uid,aud:'authenticated',role:'authenticated',email:'qa@example.invalid',last_sign_in_at:now.toISOString(),created_at:now.toISOString(),app_metadata:{provider:'email'},user_metadata:{}}};
const community={id:cid,name:'QA SYNTHETIC COMMUNITY',prefecture:'東京都',member_count:100,coverage:'complete',fetched_at:now.toISOString()};
const meetup={id:mid,community_id:cid,title:'QA SYNTHETIC MEETUP',starts_at:new Date(now-86400000*2).toISOString(),ends_at:new Date(now-86400000*2+3600000).toISOString(),details:'Synthetic',rsvp_count:10,checkin_count:9,is_ca_meetup:true,fetched_at:new Date(now-86400000).toISOString()};
const calls=[],blocked=[],errors=[];
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1000,height:800}});
await context.addInitScript(({session,uid})=>{
 if(location.origin!=='https://qa.invalid')return;
 if(!localStorage.getItem('sb-wgiittrvgtiosogyhfcl-auth-token')){
  localStorage.setItem('sb-wgiittrvgtiosogyhfcl-auth-token',JSON.stringify(session));
  localStorage.setItem('ca-clover-auth-login-72h-v1',JSON.stringify({userId:uid,startedAt:Date.now()}));
 }
},{session,uid});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
await context.route('**/*',async route=>{
 const req=route.request(),u=new URL(req.url()),m=req.method();
 if(u.origin==='https://qa.invalid'&&u.pathname.startsWith('/ca-clover/')){
  const rel=decodeURIComponent(u.pathname.slice('/ca-clover/'.length))||'index.html',file=path.resolve(root,rel);
  if(!file.startsWith(root+path.sep)||!existsSync(file)||!statSync(file).isFile())return route.fulfill({status:404,body:'missing fixture file'});
  return route.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:readFileSync(file)});
 }
 if(u.origin==='https://cdn.jsdelivr.net'&&u.pathname==='/npm/@supabase/supabase-js@2')return route.fulfill({status:200,contentType:'text/javascript',body:sdk});
 if(u.origin===backend){
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,HEAD,OPTIONS,POST,PATCH,DELETE','Access-Control-Expose-Headers':'Content-Range','Content-Type':'application/json','Content-Range':'0-0/1'};
  if(m==='OPTIONS')return route.fulfill({status:204,headers,body:''});
  calls.push({method:m,path:u.pathname,query:u.search});
  if(!['GET','HEAD'].includes(m)){blocked.push({method:m,path:u.pathname});return route.fulfill({status:403,headers,body:'{"message":"synthetic write denied"}'})}
  let rows=[];
  if(u.pathname==='/auth/v1/user')return route.fulfill({status:200,headers,body:JSON.stringify(session.user)});
  const table=u.pathname.split('/').at(-1);
  if(table==='profiles')rows=[{id:uid,role:'admin',email:'qa@example.invalid',niantic_id:'QA'}];
  else if(table==='community_memberships')rows=[{community_id:cid,user_id:uid}];
  else if(table==='communities')rows=[community];
  else if(table==='meetups'&&!u.searchParams.get('starts_at')?.startsWith('gt.'))rows=[meetup];
  else if(table==='community_activity_summary')rows=[{meetup_count:1,ca_meetup_count:1,rsvp_count:10,checkin_count:9}];
  else if(table==='community_activity_trend')rows=[{bucket:now.toISOString().slice(0,10),meetup_count:1,checkin_count:9}];
  else if(table==='ca_clover_meetup_latest_metrics')rows=[{community_id:cid,meetup_id:mid,rsvp_count:10,checkin_count:9,observed_at:now.toISOString()}];
  const single=req.headers().accept?.includes('application/vnd.pgrst.object');
  return route.fulfill({status:200,headers,body:m==='HEAD'?'':JSON.stringify(single?(rows[0]||null):rows)});
 }
 // All remaining traffic is denied; never continue a request to the network.
 return route.abort();
});
const page=await context.newPage();
page.on('pageerror',e=>errors.push(String(e)));
try{
 await page.goto(base+'admin.html',{waitUntil:'domcontentloaded'});
 await page.getByRole('link',{name:'一般ユーザーページ'}).waitFor({timeout:15000});
 await page.getByRole('link',{name:'一般ユーザーページ'}).click();
 await page.locator('#ca-view-overlay button').waitFor({timeout:20000});
 await page.getByRole('button',{name:/私のCommunityを知る/}).waitFor({timeout:20000});
 assert.match(await page.locator('#app').innerText(),/QA SYNTHETIC COMMUNITY/);
 assert.equal(await page.locator('#nav a').filter({hasText:'管理画面'}).count(),0);
 console.log('ACCEPT-01 PASS actual ADMIN to CA view, real index.html and synthetic membership');
 const start=calls.length;
 await page.getByRole('button',{name:/私のCommunityを知る/}).click();
 await page.locator('[data-community-feature]').first().waitFor({timeout:20000});
 await page.waitForFunction(()=>document.querySelector('#app').innerText.includes('QA SYNTHETIC COMMUNITY'),{},{timeout:10000});
 const rows=calls.slice(start);
 for(const name of ['community_activity_summary','community_activity_trend','ca_clover_meetup_latest_metrics']){
  assert.ok(rows.some(x=>x.method==='GET'&&x.path==='/rest/v1/rpc/'+name),name+' GET not observed');
 }
 assert.equal(blocked.length,0,'write transport reached mocked server');
 console.log('ACCEPT-02 PASS real SDK GET for three RPCs, no update reaches mocked backend');
 console.log('RPC_REQUESTS '+JSON.stringify(rows.filter(x=>x.path.includes('/rpc/'))));
 await page.getByRole('button',{name:'閲覧終了'}).click();
 await page.waitForURL('**/admin.html',{timeout:15000});
 assert.equal(await page.locator('#ca-view-overlay').count(),0);
 console.log('ACCEPT-03 PASS actual exit to administrator page');
 console.log('ACCEPTANCE_RESULT '+JSON.stringify({pass:3,fail:0,backend:'synthetic (no production communication)',blockedWrites:blocked,errors,source:'actual merged application files',sdkVersion:JSON.parse(readFileSync(path.join(sdkRoot,'package.json'),'utf8')).version}));
}catch(e){console.error('ACCEPTANCE_HOLD',e,JSON.stringify({url:page.url(),calls,blocked,errors,text:(await page.locator('body').innerText().catch(()=>'' )).slice(0,2000)}));process.exitCode=1}
finally{await context.close();await browser.close()}
