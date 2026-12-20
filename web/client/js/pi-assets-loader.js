(() => {
"use strict";
const select=id=>document.getElementById(id);
const bar=select("piAssetProgress"),pct=select("piAssetPercent"),message=select("piAssetStatus");
if(!bar||!pct||!message)return;
const completed=new Set(),retained=new Map(),loads=new Map(),retryAfter=new Map();
const pathPattern=/^(?:assets\/[\w./-]+\.(?:webp|png|jpe?g|svg|wav|mp3|dat)|(?:js|css|i18n)\/[\w./-]+\.(?:js|css|json))(?:\?v=[\d.\-]+)?$/i;
const imagePath=/\.(?:webp|png|jpe?g|svg)(?:\?|$)/i;
const cacheName="last-shelter-pi-static-v249";
function mediaType(path){
 if(imagePath.test(path))return /^image\//i;
 if(/\.(wav|mp3)(?:\?|$)/i.test(path))return /^audio\//i;
 if(/\.dat(?:\?|$)/i.test(path))return /^application\/octet-stream/i;
 if(/\.css(?:\?|$)/i.test(path))return /^text\/css/i;
 if(/\.json(?:\?|$)/i.test(path))return /^application\/json/i;
 return /^(?:text|application)\/(?:x-)?javascript/i;
}
const canFetch=(response,path)=>response.ok&&!response.redirected&&mediaType(path).test(response.headers.get("content-type")||"");
let files,critical,pending,done=false,cacheSetup;
const cacheRelease=249,cacheWorker="/pi-static-cache.js?v="+cacheRelease;
let serviceWorkers;
try{serviceWorkers=navigator.serviceWorker;}catch{}
// A previous worker waiting to be replaced must not serve the new page
// files from its older release. This handshake is scoped to this document.
function announceRelease(){
 try{serviceWorkers?.controller?.postMessage({type:"media-client-release",generation:cacheRelease});}catch{}
}
try{serviceWorkers?.addEventListener("controllerchange",announceRelease);}catch{}
announceRelease();
function sameWorker(){
 try{return serviceWorkers?.controller?.scriptURL===new URL(cacheWorker,location.origin).href;}
 catch{return false;}
}
function prepareCache(){
 if(!serviceWorkers||sameWorker())return Promise.resolve();
 return cacheSetup??=new Promise(resolve=>{
  const finish=()=>{clearTimeout(timer);serviceWorkers.removeEventListener("controllerchange",changed);resolve();};
  const changed=()=>{if(sameWorker())finish();};
  const timer=setTimeout(finish,4500);
  serviceWorkers.addEventListener("controllerchange",changed);
  try{
   if(sameWorker()){finish();return;}
   serviceWorkers.register(cacheWorker,{scope:"/",updateViaCache:"none"}).catch(finish);
  }catch{finish();}
 });
}
function forgetFailed(path){
 if(!sameWorker())return Promise.resolve();
 return new Promise(resolve=>{
  const channel=new MessageChannel();
  const finish=()=>{clearTimeout(timer);channel.port1.close();resolve();};
  const timer=setTimeout(finish,500);
  channel.port1.onmessage=finish;
  try{serviceWorkers.controller.postMessage({type:"delete-failed-media",path},[channel.port2]);}
  catch{finish();}
 });
}
const label=()=>"Downloading all game files";
function report(state){
 message.textContent=state==="retry"
  ?"Connection interrupted. Retrying the remaining files automatically…"
  :state==="ready"?"All game files are ready.":label();
 bar.setAttribute("aria-label",label());
 const value=files?Math.floor(completed.size*100/files.length):0;
 bar.value=value;pct.textContent=value+"%";
}
function pause(ms){
 return new Promise(resolve=>{
  const finish=()=>{clearTimeout(timer);window.removeEventListener("online",finish);resolve();};
  const timer=setTimeout(finish,ms);
  window.addEventListener("online",finish,{once:true});
 });
}
function image(path,priority="auto"){
 if(retained.has(path))return retained.get(path);
 if(!pathPattern.test(path)||path.includes("..")||!imagePath.test(path)||Date.now()<(retryAfter.get(path)||0))return undefined;
 const img=new Image();img.decoding="async";img.fetchPriority=priority;
 retained.set(path,img);
 const finish=async(error)=>{
  clearTimeout(timer);img.onload=null;img.onerror=null;
  if(!error&&img.naturalWidth&&img.naturalHeight){
   // WebViews can reject decode despite a fully loaded, drawable image.
   if(img.decode)await Promise.race([img.decode().catch(()=>{}),new Promise(r=>setTimeout(r,1200))]);
   resolve(img);return;
  }
  retained.delete(path);loads.delete(path);retryAfter.set(path,Date.now()+850);
  img.removeAttribute("src");reject(Error("image"));
 };
 let resolve,reject;
 const task=new Promise((yes,no)=>{resolve=yes;reject=no});
 task.catch(()=>{});
 loads.set(path,task);
 const timer=setTimeout(()=>void finish(true),17000);
 img.onload=()=>void finish(false);img.onerror=()=>void finish(true);img.src=path;
 return img;
}
async function download(path,cache,attempt){
 try{
  const target=new URL(path,document.baseURI).href;
  let response=await cache?.match(target).catch(()=>null);
  if(!response||!canFetch(response,path)){
   response=await fetch(target,{credentials:"omit",mode:"same-origin",redirect:"error",
    cache:attempt?"reload":"force-cache",signal:AbortSignal.timeout(35000),priority:"low"});
   if(!canFetch(response,path))throw Error("file type");
   const bytes=await response.clone().arrayBuffer();
   if(!bytes.byteLength)throw Error("empty file");
   if(!sameWorker())await cache?.put(target,response).catch(()=>{});
  }
  if(!critical.has(path))return;
  image(path,"high");
  const task=loads.get(path);
  if(!task)throw Error("retry later");
  await task;
 }catch(error){
  await cache?.delete(new URL(path,document.baseURI).href).catch(()=>{});
  await forgetFailed(path);throw error;
 }
}
async function list(name){
 const r=await fetch("assets/"+name,{credentials:"omit",mode:"same-origin",redirect:"error",signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error("manifest");
 const paths=await r.json();
 if(!Array.isArray(paths)||!paths.length||paths.length>2000||new Set(paths).size!==paths.length||
    paths.some(p=>typeof p!=="string"||p.includes("..")||!pathPattern.test(p)))throw Error("manifest");
 return paths;
}
async function load(){
 const preparing=prepareCache();
 let cache;
 try{cache=await window.caches?.open(cacheName);}catch{}
 let attempt=0;
 for(;;){
  try{
   if(!files){
    const [all,first]=await Promise.all([list("pi-entry-files-v249.json"),list("pi-boot-files-v249.json")]);
    const available=new Set(all);
    if(first.some(p=>!available.has(p)||!imagePath.test(p)))throw Error("manifest");
    critical=new Set(first);
    files=[...first,...all.filter(p=>!critical.has(p))];
   }
   if(!attempt)await preparing;
   const queue=files.filter(p=>!completed.has(p));
   let next=0;
   report("loading");
   async function worker(){
    while(next<queue.length){
     const path=queue[next++];
     try{await download(path,cache,attempt);completed.add(path);report("loading");}catch{}
    }
   }
   await Promise.all(Array.from({length:Math.min(8,queue.length)},worker));
   if(completed.size===files.length)break;
  }catch{}
  report("retry");await pause(Math.min(15000,1200*2**Math.min(attempt++,4)));
 }
 done=true;report("ready");
 window.dispatchEvent(new Event("shelterassetsready"));
 return true;
}
function start(){
 if(done)return Promise.resolve(true);
 if(pending)return pending;
 report("loading");
 pending=load().finally(()=>{pending=null;});
 return pending;
}
window.LastShelterAssetLoader=Object.freeze({start,get ready(){return done;},readyFor:()=>done,hide(){},image});
let holdFiles=false;
try{holdFiles=sessionStorage.getItem("last-shelter-pi-login-first")==="1";}catch{}
if(holdFiles){report("loading");message.textContent="Files will load after Pi sign-in.";}
else void start();
})();
