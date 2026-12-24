"use strict";
importScripts("/js/pi-asset-store.js?v=260");
const store=self.LastShelterStaticAssets;
const differentRelease=new Set();
self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));
self.addEventListener("message",event=>{
 const data=event.data,id=event.source?.id;
 if(data?.type!=="media-client-release"||!Number.isSafeInteger(data.generation)||!id)return;
 if(data.generation===store.version)differentRelease.delete(id);
 else{
  if(differentRelease.size>=128)differentRelease.delete(differentRelease.values().next().value);
  differentRelease.add(id);
 }
});
self.addEventListener("fetch",event=>{
 const req=event.request,u=new URL(req.url),path=u.pathname.slice(1)+u.search;
 if(differentRelease.has(event.clientId)||req.method!=="GET"||req.mode==="navigate"||req.headers.has("range")||
    u.origin!==self.location.origin||!store.pathOK(path)||[store.manifest,store.revisions,store.boot].includes(path))return;
 event.respondWith((async()=>{
  const entry=(await store.table().catch(()=>null))?.get(path);
  if(!entry)return fetch(req);
  try{return await store.read(path,entry,{retry:req.cache==="reload"});}
  catch{return new Response(null,{status:503,statusText:"Asset unavailable"});}
 })());
});
