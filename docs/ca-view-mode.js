(function(){
"use strict";
const key="ca-view-mode-v1",url=new URL(location.href);
let saved=null;try{saved=sessionStorage.getItem(key)}catch{}
let guarded=url.searchParams.get("view")==="ca"||!!saved,active=false;
const original=window.fetch.bind(window);
window.fetch=function(input,init){
 if(!guarded)return original(input,init);
 const u=new URL(typeof input==="string"||input instanceof URL?input:input.url,location.href),m=String(init?.method||input?.method||"GET").toUpperCase(),p=u.pathname;
 const read=m==="GET"||m==="HEAD",backend=u.origin==="https://wgiittrvgtiosogyhfcl.supabase.co";
 const ok=backend?(p==="/auth/v1/token"?m==="POST"&&u.search==="?grant_type=refresh_token":p==="/auth/v1/user"?m==="GET":p.startsWith("/rest/v1/rpc/")?m==="POST"&&["community_activity_summary","community_activity_trend","ca_clover_meetup_latest_metrics"].includes(p.split("/").pop()):p.startsWith("/rest/v1/")?read:p.startsWith("/storage/v1/object/public/")&&read):u.origin===location.origin&&read;
 if(!ok)return Promise.reject(new Error("一般CA閲覧モード：更新・未確認通信禁止"));
 return original(input,init);
};
const open=XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open=function(...args){if(guarded)throw Error("閲覧モード：XHR禁止");return open.apply(this,args)};
function clear(){try{sessionStorage.removeItem(key)}catch{}saved=null;active=false;guarded=false;url.searchParams.delete("view");history.replaceState(null,"",url.pathname+url.search+location.hash);document.getElementById("ca-view-overlay")?.remove()}
function exit(){try{sessionStorage.removeItem(key)}catch{}location.replace("./admin.html")}
function apply(uid,role){
 if(!guarded)return false;
 if(role!=="admin"||!uid||(saved&&saved!==uid)){try{sessionStorage.removeItem(key)}catch{}location.replace("./");return false}
 try{sessionStorage.setItem(key,uid)}catch{}saved=uid;active=true;
 if(!document.getElementById("ca-view-overlay")){
 const el=document.createElement("div");el.id="ca-view-overlay";el.innerHTML='<div aria-hidden="true" style="position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;z-index:2147483646"><span style="font-size:clamp(42px,12vw,110px);font-weight:900;color:rgba(80,80,80,.15);transform:rotate(-25deg)">一般画面</span></div><button type="button" style="position:fixed;right:12px;bottom:18px;z-index:2147483647;padding:12px;border:1px solid #64748b;border-radius:12px;background:white;color:#334155;font-weight:bold">閲覧終了</button>';document.body.append(el);el.querySelector("button").onclick=exit;
 }return true;
}
document.addEventListener("click",e=>{if(!guarded)return;const a=e.target.closest?.("a[href]");if(a){const u=new URL(a.href,location.href);if(u.origin===location.origin&&u.pathname!==location.pathname){e.preventDefault();e.stopImmediatePropagation()}}},true);
window.CAViewMode={apply,clear,exit,get active(){return active},get guarded(){return guarded}};
})();
