"use strict";

// Bump this generation (and the loader's registration URL) whenever a
// release changes the media manifest or replaces any file at the same URL.
// Additive release: preserve existing media cache; all changed art has a new path.
const generation=156,mediaEpoch=145,prefix="last-shelter-pi-static-v",cacheName=prefix+mediaEpoch;
const manifestPath="/assets/pi-entry-files-v156.json";
const assetPath=/^assets\/[A-Za-z0-9_./-]+\.(?:webp|png|jpe?g|svg|wav|mp3)(?:\?v=\d+)?$/i;
const mediaPath=/^\/assets\/.+\.(?:webp|png|jpe?g|svg|wav|mp3)$/i;
const silentGet={credentials:"omit",mode:"same-origin",redirect:"error"};
const urls=path=>new URL(path,self.location.origin).href;
let staticCache,allowList;
function storage(){
 return staticCache??=(async()=>{try{return await caches.open(cacheName);}catch{return null;}})();
}
async function availableFiles(){
 const cache=await storage(), key=urls(manifestPath);
 const cached=await cache?.match(key).catch(()=>null);
 let source=cached;
 if(!source)source=await fetch(key,{...silentGet,cache:"reload",signal:AbortSignal.timeout(12000)});
 if(source.status!==200)throw Error("manifest");
 const list=await source.clone().json();
 if(!Array.isArray(list)||!list.length||list.length>2000||new Set(list).size!==list.length||
    list.some(p=>typeof p!=="string"||p.includes("..")||!assetPath.test(p)))throw Error("manifest");
 if(!cached)await cache?.put(key,source).catch(()=>{});
 return new Set(list.map(urls));
}
function files(){
 return allowList??=availableFiles().catch(e=>{allowList=null;throw e;});
}
self.addEventListener("install",event=>{
 event.waitUntil(files().then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  try{
   // Limit cleanup to this game's own earlier static-media generations.
   for(const name of await caches.keys()){
    if(name.startsWith(prefix)&&/^\d+$/.test(name.slice(prefix.length))&&Number(name.slice(prefix.length))<mediaEpoch)await caches.delete(name);
   }
  }catch{}
  await self.clients.claim();
 })());
});
function valid(response,url){
 const type=response.headers.get("content-type")||"";
 return response.status===200&&!response.redirected&&
  (/\.(?:wav|mp3)$/i.test(new URL(url).pathname)?/^audio\//i:/^image\//i).test(type);
}
const inflight=new Map(),differentRelease=new Set();
function loadAsset(url,cache){
 if(inflight.has(url))return inflight.get(url);
 const task=(async()=>{
  // Start a new version from the server instead of copying a stale HTTP-cache
  // response at an unversioned path into the new persistent cache.
  const response=await fetch(url,{...silentGet,cache:"reload",signal:AbortSignal.timeout(32500)});
  if(valid(response,url))await cache?.put(url,response.clone()).catch(()=>{});
  return response;
 })().finally(()=>inflight.delete(url));
 inflight.set(url,task);
 return task;
}
async function read(req){
 let listed=false;
 try{listed=(await files()).has(req.url);}catch{}
 if(!listed)return fetch(req);
 const cache=await storage();
 const cached=await cache?.match(req.url).catch(()=>null);
 if(cached&&valid(cached,req.url))return cached;
 if(!cache)return fetch(req);
 return (await loadAsset(req.url,cache)).clone();
}
self.addEventListener("fetch",event=>{
 const req=event.request;
 if(differentRelease.has(event.clientId))return;
 if(req.method!=="GET"||req.mode==="navigate"||req.headers.has("range"))return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 if(url.href===urls(manifestPath)){
  event.respondWith((async()=>{
   const cache=await storage();
   return await cache?.match(req.url).catch(()=>null)||fetch(req);
  })());
  return;
 }
 if(mediaPath.test(url.pathname))event.respondWith(read(req));
});
self.addEventListener("message",event=>{
 const data=event.data,port=event.ports[0];
 if(data?.type==="media-client-release"&&Number.isSafeInteger(data.generation)&&event.source?.id){
  if(data.generation===generation)differentRelease.delete(event.source.id);
  else{
   if(differentRelease.size>=128)differentRelease.delete(differentRelease.values().next().value);
   differentRelease.add(event.source.id);
  }
  return;
 }
 if(data?.type!=="delete-failed-media"||typeof data.path!=="string"||!assetPath.test(data.path)||data.path.includes("..")||!port)return;
 event.waitUntil((async()=>{
  try{
   const key=urls(data.path);
   if((await files()).has(key))await (await storage())?.delete(key);
  }catch{}finally{port.postMessage(true);}
 })());
});
