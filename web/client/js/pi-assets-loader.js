(() => {
"use strict";
const select=id=>document.getElementById(id);
const bar=select("piAssetProgress"),pct=select("piAssetPercent"),message=select("piAssetStatus"),retry=select("piAssetRetry");
if(!bar||!pct||!message||!retry)return;
const completed=new Set(),retained=new Map();
const keep=/^assets\/(?:loot-[ab]\/|sprites\/(?:survivor-|player)|zombies\/(?:walker|sprinter|armored|warden)-full\.webp$|crew\/(?:neda-patient-|(?:samer|layan|neda|younes|karima)-classic-(?:walk|run|work|pair)))/;
const pathPattern=/^assets\/[A-Za-z0-9_./-]+\.(?:webp|png|jpe?g|svg|wav|mp3)(?:\?v=\d+)?$/i;
let files,pending,done=false;
const label=()=>"Loading game files";
function report(state){
 if(state==="blocked")message.textContent="Some files couldn’t load. Retry to download only the missing files.";
 else if(state==="ready")message.textContent="Game files are ready.";
 else message.textContent=label();
 bar.setAttribute("aria-label",label());retry.hidden=state!=="blocked";
 const value=files?Math.floor(completed.size*100/files.length):0;
 bar.value=value;pct.textContent=value+"%";
}
function image(path){
 return new Promise((resolve,reject)=>{
  const img=new Image();img.decoding="async";img.fetchPriority=keep.test(path)?"auto":"low";
  const stop=(error)=>{clearTimeout(timer);img.onload=null;img.onerror=null;if(error){img.removeAttribute("src");reject(error);}else if(keep.test(path)){img.decode().then(()=>{retained.set(path,img);resolve();},reject);}else resolve();};
  const timer=setTimeout(()=>stop(Error("timeout")),35000);
  img.onload=()=>stop(img.naturalWidth>0?null:Error("image"));img.onerror=()=>stop(Error("image"));img.src=path;
 });
}
async function download(path){
 if(!/\.(wav|mp3)$/i.test(path))return image(path);
 const res=await fetch(path,{credentials:"omit",mode:"same-origin",redirect:"error",cache:"force-cache",priority:"low",signal:AbortSignal.timeout(35000)});
 if(!res.ok||!/^audio\//i.test(res.headers.get("content-type")||""))throw Error("asset");
 await res.arrayBuffer();
}
async function load(){
 if(!files){
  const r=await fetch("assets/pi-entry-files-v141.json",{credentials:"omit",mode:"same-origin",redirect:"error",signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error("manifest");
  const list=await r.json();
  if(!Array.isArray(list)||!list.length||list.length>2000||new Set(list).size!==list.length||list.some(p=>typeof p!=="string"||p.includes("..")||!pathPattern.test(p)))throw Error("manifest");
  files=list;
 }
 const queue=files.filter(p=>!completed.has(p));
 let next=0;
 async function worker(){
  while(next<queue.length){
   const path=queue[next++];
   for(let attempt=0;attempt<2;attempt++){
    try{await download(path);completed.add(path);report("loading");break;}catch{}
   }
  }
 }
 await Promise.all(Array.from({length:Math.min(8,queue.length)},worker));
 if(completed.size!==files.length)throw Error("assets");
 done=true;report("ready");
 window.dispatchEvent(new Event("shelterassetsready"));
 return true;
}
function start(){
 if(done)return Promise.resolve(true);
 if(pending)return pending;
 report("loading");
 pending=load().catch(()=>{report("blocked");return false;}).finally(()=>{pending=null;});
 return pending;
}
window.LastShelterAssetLoader=Object.freeze({start,get ready(){return done;},image:path=>retained.get(path)});
retry.addEventListener("click",()=>void start());
let holdFiles=false;
try{holdFiles=sessionStorage.getItem("last-shelter-pi-login-first")==="1";}catch{}
if(holdFiles){report("loading");message.textContent="Files will load after Pi sign-in.";}
else void start();
})();
