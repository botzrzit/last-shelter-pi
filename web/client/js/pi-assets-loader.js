(()=>{
"use strict";
const $=id=>document.getElementById(id);
const bar=$("piAssetProgress"),pct=$("piAssetPercent"),message=$("piAssetStatus"),retry=$("piAssetRetry");
const store=window.LastShelterStaticAssets;
if(!bar||!pct||!message||!store)return;
const retained=new Map(),loads=new Map(),completed=new Set();
const imagePath=/\.(?:webp|png|jpe?g|svg)(?:\?|$)/i;
const cacheRelease=251,cacheWorker="/pi-static-cache.js?v="+cacheRelease;
let files,entries,critical,pending,done=false,setup,state="loading",wakeup;
const tr=(key,fallback)=>window.LastShelterPiLocale?.text(key,fallback)??fallback;
let sw;
try{sw=navigator.serviceWorker;}catch{}
function ours(){try{return sw?.controller?.scriptURL===new URL(cacheWorker,location.origin).href;}catch{return false;}}
function announce(){try{sw?.controller?.postMessage({type:"media-client-release",generation:cacheRelease});}catch{}}
try{sw?.addEventListener("controllerchange",announce);}catch{}
announce();
function prepare(){
 if(!sw||ours())return Promise.resolve();
 return setup??=new Promise(resolve=>{
  const finish=()=>{clearTimeout(timer);sw.removeEventListener("controllerchange",changed);resolve();};
  const changed=()=>{if(ours())finish();};
  const timer=setTimeout(finish,2500);
  sw.addEventListener("controllerchange",changed);
  try{sw.register(cacheWorker,{scope:"/",updateViaCache:"none"}).catch(finish);}catch{finish();}
 });
}
const labels={
 loading:"Preparing game files…",retry:"Couldn’t load some files. Retrying automatically…",
 ready:"All game files are ready.",hold:"Files will load after Pi sign-in."
};
function report(next=state){
 state=next;message.textContent=tr(next,labels[next]);
 bar.setAttribute("aria-label",tr("loading",labels.loading));
 const value=files?Math.floor(completed.size*100/files.length):0;
 bar.value=value;pct.textContent=value+"%";
 if(retry){retry.hidden=next!=="retry";retry.textContent=tr("retryButton","Retry now");}
}
window.addEventListener("pi-gate-language",()=>report());
retry?.addEventListener("click",()=>wakeup?.());
function wait(ms){
 return new Promise(resolve=>{
  const finish=()=>{clearTimeout(timer);window.removeEventListener("online",finish);wakeup=null;resolve();};
  const timer=setTimeout(finish,ms);
  wakeup=finish;window.addEventListener("online",finish,{once:true});
 });
}
function image(path,priority="auto",source){
 if(retained.has(path))return retained.get(path);
 if(!store.pathOK(path)||!imagePath.test(path))return;
 const img=new Image();img.decoding="async";img.fetchPriority=priority;
 retained.set(path,img);
 let timer;
 const task=new Promise((resolve,reject)=>{
  const finish=(ok)=>{
   clearTimeout(timer);img.onload=null;img.onerror=null;
   if(source)URL.revokeObjectURL(source);
   if(ok&&img.naturalWidth&&img.naturalHeight){resolve(img);return;}
   retained.delete(path);loads.delete(path);img.removeAttribute("src");reject(Error("image"));
  };
  timer=setTimeout(()=>finish(false),18000);
  img.onload=()=>finish(true);img.onerror=()=>finish(false);
 });
 loads.set(path,task);task.catch(()=>{});
 img.src=source||path;
 return img;
}
async function download(path,attempt){
 let response;
 if(ours()){
  // The controlling worker reads the same content cache. Use its normalized
  // response for critical images to avoid downloading them again to decode.
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),35000);
  try{
   const r=await fetch(path,{credentials:"omit",mode:"same-origin",redirect:"error",cache:attempt?"reload":"default",signal:controller.signal,priority:"low"});
   if(r.status!==200||r.redirected)throw Error("file");
   if(critical.has(path))response=await r.blob();
   else await r.arrayBuffer();
  }finally{clearTimeout(timer);}
 }else{
  const r=await store.read(path,entries.get(path),{retry:attempt>0});
  if(critical.has(path))response=await r.blob();
  else await r.arrayBuffer();
 }
 if(!critical.has(path))return;
 if(!loads.has(path))image(path,"high",URL.createObjectURL(response));
 await loads.get(path);
}
async function load(){
 const preparing=prepare();
 for(let attempt=0;;attempt++){
  try{
   if(!files){
    const [all,first]=await Promise.all([store.table(),store.critical()]);
    if(first.some(p=>!all.has(p)||!imagePath.test(p)))throw Error("manifest");
    entries=all;critical=new Set(first);files=[...first,...[...all.keys()].filter(p=>!critical.has(p))];
   }
   if(!attempt)await preparing;
   const queue=files.filter(p=>!completed.has(p));
   let next=0;
   report("loading");
   async function worker(){
    while(next<queue.length){
     const path=queue[next++];
     try{await download(path,attempt);completed.add(path);report("loading");}catch{}
    }
   }
   await Promise.all(Array.from({length:Math.min(attempt?3:6,queue.length)},worker));
   if(completed.size===files.length)break;
  }catch{}
  report("retry");await wait(Math.min(12000,1200*2**Math.min(attempt,4)));
 }
 done=true;report("ready");
 window.dispatchEvent(new Event("shelterassetsready"));return true;
}
function start(){
 if(done)return Promise.resolve(true);
 if(pending)return pending;
 report("loading");
 pending=load().finally(()=>{pending=null;});return pending;
}
window.LastShelterAssetLoader=Object.freeze({start,get ready(){return done;},readyFor:()=>done,hide(){},image});
let hold=false;
try{hold=sessionStorage.getItem("last-shelter-pi-login-first")==="1";}catch{}
if(hold)report("hold");else void start();
})();
