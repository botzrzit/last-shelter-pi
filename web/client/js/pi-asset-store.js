/* Public static assets only: neither session requests nor player saves enter this store. */
(global=>{
"use strict";
const version=260, name="last-shelter-pi-content-v1";
const manifest="assets/pi-entry-files-v"+version+".json";
const revisions="assets/pi-asset-revisions-v"+version+".json";
const boot="assets/pi-boot-files-v"+version+".json";
const oldNames=[250,249,248,247,242].map(v=>"last-shelter-pi-static-v"+v);
const types={webp:"image/webp",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",svg:"image/svg+xml",wav:"audio/wav",mp3:"audio/mpeg",dat:"application/octet-stream",js:"text/javascript",css:"text/css",json:"application/json"};
const pathPattern=/^(?:assets\/[\w./-]+\.(?:webp|png|jpe?g|svg|wav|mp3|dat)|(?:js|css|i18n)\/[\w./-]+\.(?:js|css|json))(?:\?v=[\d.\-]+)?$/i;
const pathOK=p=>typeof p==="string"&&!p.includes("..")&&pathPattern.test(p);
const toURL=p=>new URL(p,global.document?.baseURI||global.location.origin+"/").href;
const inflight=new Map();
async function bounded(callback,ms){
 const controller=new AbortController();
 let timeout;
 try{return await Promise.race([callback(controller.signal),new Promise((_,reject)=>{
  timeout=setTimeout(()=>{reject(Error("download timed out"));controller.abort();},ms);
 })]);}finally{clearTimeout(timeout);}
}
async function input(path,signal,cache){
 const r=await fetch(toURL(path),{credentials:"omit",mode:"same-origin",redirect:"error",cache,signal});
 if(r.status!==200||r.redirected)throw Error("HTTP "+r.status);
 return r;
}
async function readJSON(p){return bounded(async signal=>(await input(p,signal,"no-cache")).json(),15000);}
function paths(list){
 if(!Array.isArray(list)||!list.length||list.length>3000||list.some(p=>!pathOK(p))||new Set(list).size!==list.length)throw Error("file list");
 return list;
}
let tablePromise,cachePromise,legacyPromise;
function table(){
 return tablePromise??=(Promise.all([readJSON(manifest),readJSON(revisions)]).then(([list,hashes])=>{
  const entries=new Map();
  for(const p of paths(list)){
   const [signature,size]=hashes[p]||[];
   if(typeof signature!=="string"||!/^[0-9a-f]{64}$/.test(signature)||!Number.isSafeInteger(size)||size<1)throw Error("file revision");
   entries.set(p,{signature,size});
  }
  return entries;
 }).catch(e=>{tablePromise=null;throw e;}));
}
const critical=()=>readJSON(boot).then(paths);
function cacheStore(){
 return cachePromise??=(async()=>{try{return await global.caches?.open(name);}catch{return null;}})();
}
function legacy(){
 return legacyPromise??=(async()=>{
  try{
   const keys=await global.caches.keys();
   return await Promise.all(oldNames.filter(n=>keys.includes(n)).map(n=>global.caches.open(n)));
  }catch{return [];}
 })();
}
const extension=p=>p.split("?")[0].split(".").pop().toLowerCase();
const key=(p,{signature})=>toURL("/__last-shelter-cache/"+signature+"/"+p.split("?")[0]);
async function verify(bytes,entry){
 if(bytes.byteLength!==entry.size)throw Error("file size");
 if(!global.crypto?.subtle)return false; // Keep downloadable even when persistent verification is unavailable.
 const digest=await global.crypto.subtle.digest("SHA-256",bytes);
 if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("")!==entry.signature)throw Error("file revision");
 return true;
}
function normalized(p,body){return new Response(body,{headers:{"Content-Type":types[extension(p)]}});}
async function read(path,entry,{retry=false}={}){
 const storageKey=key(path,entry);
 if(inflight.has(storageKey))return (await inflight.get(storageKey)).clone();
 const task=(async()=>{
  const cache=await cacheStore();
  const known=await cache?.match(storageKey).catch(()=>null);
  if(known)return known;
  // Retain correctly downloaded files from the older URL-keyed cache, even if
  // an earlier startup stopped at 99%. Never migrate an unchecked response.
  if(cache&&global.crypto?.subtle){
   for(const previous of await legacy()){
    try{
     const found=await previous.match(toURL(path));
     if(!found||found.status!==200)continue;
     const body=await found.arrayBuffer();
     await verify(body,entry);
     const result=normalized(path,body);
     await cache.put(storageKey,result.clone()).catch(()=>{});
     return result;
    }catch{}
   }
  }
  const body=await bounded(async signal=>(await input(path,signal,retry?"reload":"no-cache")).arrayBuffer(),30000);
  const verified=await verify(body,entry);
  const result=normalized(path,body);
  if(verified)await cache?.put(storageKey,result.clone()).catch(()=>{});
  return result;
 })().finally(()=>inflight.delete(storageKey));
 inflight.set(storageKey,task);
 return (await task).clone();
}
global.LastShelterStaticAssets=Object.freeze({version,manifest,revisions,boot,pathOK,table,critical,read});
})(globalThis);
