// Synthetic guest/device flow only. All external requests intercepted; no real API.
import {test} from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";
const root=new URL("../../docs/",import.meta.url);
test("approved guest opens only their prompt and acknowledgement removes it",async()=>{
 let opened=false,acknowledged=false,approved=false;
 const server=createServer(async(req,res)=>{
  const name=req.url.split("?")[0].slice(1);
  if(!["zoroark-join.html","zoroark-room-prompt.mjs"].includes(name)){res.writeHead(404).end();return}
  res.setHeader("content-type",name.endsWith(".mjs")?"text/javascript":"text/html;charset=utf-8");
  res.end(await readFile(new URL(name,root)));
 });
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
  const page=await browser.newPage();
  await page.route("**/*",async route=>{
   const req=route.request();
   if(req.url().startsWith("http://127.0.0.1:"))return route.continue();
   if(!req.url().endsWith("/functions/v1/zoroark-room-lite"))return route.abort();
   const headers={"access-control-allow-origin":"*","access-control-allow-headers":"content-type","access-control-allow-methods":"POST, OPTIONS"};
   if(req.method()==="OPTIONS")return route.fulfill({status:204,headers});
   const b=req.postDataJSON();
   let body={},status=200;
   if(b.action==="me"){if(!approved){status=404;body={error:"session_unavailable"}}else body={participant:{state:"approved"}}}
   else if(b.action==="inspect")body={room:{id:"synthetic"}};
   else if(b.action==="join"){approved=true;body={participant:{state:"approved"}}}
   else {
    assert.match(b.device,/^[a-f0-9]{64}$/);assert.match(b.session,/^[a-f0-9]{64}$/);
    assert.equal("guestId" in b,false);assert.equal("roomId" in b,false);
    if(b.action==="promptStatus")body={game:{phase:"ready",number:2,acknowledged}};
    else if(b.action==="promptOpen"){opened=true;body={game:{phase:"ready",number:2,prompt:"テストお題",mimikyu:false}}}
    else if(b.action==="promptAck"){assert.ok(opened);acknowledged=true;body={game:{phase:"talk",number:2,acknowledged:true}}}
    else throw Error("unexpected "+b.action);
   }
   return route.fulfill({status,headers,contentType:"application/json",body:JSON.stringify(body)});
  });
  await page.goto("http://127.0.0.1:"+server.address().port+"/zoroark-join.html#"+ "a".repeat(64));
  await page.locator("#name").fill("参加者");
  await page.getByRole("button",{name:"参加する"}).click();
  await page.getByRole("button",{name:"お題を見る"}).waitFor();
  assert.equal(await page.getByText("テストお題").count(),0);
  await page.getByRole("button",{name:"お題を見る"}).click();
  await page.getByText("テストお題").waitFor();
  await page.getByRole("button",{name:"覚えた！"}).click();
  await page.getByText("全員がお題を覚えました！会話を始めてください。").waitFor();
  assert.equal(await page.getByText("テストお題").count(),0);
  assert.equal(await page.locator("#open").isVisible(),false);
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve))}
});
