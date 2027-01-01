(function(){
"use strict";
const key="ca-view-mode-v1",url=new URL(location.href);
let saved=null;try{saved=sessionStorage.getItem(key)}catch{}
const guarded=url.searchParams.get("view")==="ca"||!!saved;
let active=false;
const rpcNames=new Set(["community_activity_summary","community_activity_trend","ca_clover_meetup_latest_metrics"]);
const denied=()=>new Error("一般CA閲覧モード：更新・未確認通信禁止");
if(guarded){
 const original=window.fetch.bind(window);
 window.fetch=function(input,init){
  try{
   const u=new URL(typeof input==="string"||input instanceof URL?input:input.url,location.href);
   const m=String(init?.method||input?.method||"GET").toUpperCase(),p=u.pathname;
   const headers=new Headers(init?.headers??input?.headers);
   const read=m==="GET"||m==="HEAD",backend=u.origin==="https://wgiittrvgtiosogyhfcl.supabase.co";
   const override=["x-http-method-override","x-method-override","x-http-method"].some(h=>headers.has(h));
   const ok=!override&&(backend?(p==="/auth/v1/token"?m==="POST"&&u.search==="?grant_type=refresh_token":p==="/auth/v1/user"?m==="GET":p.startsWith("/rest/v1/rpc/")?m==="GET"&&rpcNames.has(p.slice("/rest/v1/rpc/".length)):p.startsWith("/rest/v1/")?read:p.startsWith("/storage/v1/object/public/")&&read):u.origin===location.origin&&read);
   if(!ok)return Promise.reject(denied());
   return original(input,{...init,redirect:"error"});
  }catch(error){return Promise.reject(error)}
 };
 XMLHttpRequest.prototype.open=function(){throw denied()};
 if(typeof navigator.sendBeacon==="function")navigator.sendBeacon=()=>false;
 if(typeof window.WebSocket==="function")window.WebSocket=function(){throw denied()};
 if(typeof window.open==="function")window.open=()=>null;
 if(typeof HTMLFormElement!=="undefined")HTMLFormElement.prototype.submit=function(){throw denied()};
 function block(e){e.preventDefault();e.stopImmediatePropagation()}
 function unsafeLink(a){
  if(!a?.hasAttribute("href"))return false;
  try{
   const u=new URL(a.href,location.href);
   return !(u.origin===location.origin&&u.pathname===location.pathname&&u.search===location.search&&u.hash&&(!a.target||a.target==="_self")&&!a.hasAttribute("download"));
  }catch{return true}
 }
 function linkEvent(e){
  const a=e.target.closest?.("a,area");
  if(a&&(a.hasAttribute("data-ca-view-blocked")||unsafeLink(a)))block(e);
 }
 for(const type of ["click","auxclick","contextmenu","dragstart"])document.addEventListener(type,linkEvent,true);
 document.addEventListener("submit",block,true);
 function disableLinks(){
  for(const a of document.querySelectorAll("a[href],area[href]")){
   if(!unsafeLink(a))continue;
   a.removeAttribute("href");a.setAttribute("data-ca-view-blocked","");a.setAttribute("aria-disabled","true");
  }
 }
 new MutationObserver(disableLinks).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["href","target","download"]});
 document.addEventListener("DOMContentLoaded",disableLinks,{once:true});
}
function endAt(path){try{sessionStorage.removeItem(key)}catch{}location.replace(path)}
function exit(){if(guarded)endAt("./admin.html")}
function apply(uid,role){
 if(!guarded)return false;
 if(role!=="admin"||!uid||(saved&&saved!==uid)){endAt("./admin.html");return false}
 try{sessionStorage.setItem(key,uid)}catch{}saved=uid;active=true;
 if(!document.getElementById("ca-view-overlay")){
 const el=document.createElement("div");el.id="ca-view-overlay";el.innerHTML='<div aria-hidden="true" style="position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;z-index:2147483646"><span style="font-size:clamp(42px,12vw,110px);font-weight:900;color:rgba(80,80,80,.15);transform:rotate(-25deg)">一般画面</span></div><button type="button" style="position:fixed;right:12px;bottom:18px;z-index:2147483647;padding:12px;border:1px solid #64748b;border-radius:12px;background:white;color:#334155;font-weight:bold">閲覧終了</button>';document.body.append(el);el.querySelector("button").onclick=exit;
 }return true;
}
Object.defineProperty(window,"CAViewMode",{value:Object.freeze({apply,exit,get active(){return active},get guarded(){return guarded}}),writable:false,configurable:false});
})();
