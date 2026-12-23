import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {createHash,webcrypto} from "node:crypto";
const src=p=>readFileSync(new URL("../web/client/"+p,import.meta.url));
const hash=b=>createHash("sha256").update(b).digest("hex");
const origin="https://test.example";
const revision=p=>[hash(p),p.length];
const version=src("js/pi-asset-store.js").toString().match(/const version=(\d+)/)[1];
const manifest="assets/pi-entry-files-v"+version+".json",revisions="assets/pi-asset-revisions-v"+version+".json";
const cacheName="last-shelter-pi-content-v1";
function cacheEnv(){
 const all=new Map();
 return {all,caches:{keys:async()=>[...all.keys()],open:async name=>{
  if(!all.has(name))all.set(name,new Map());
  const map=all.get(name);
  return {match:async p=>map.get(p)?.clone(),put:async(p,r)=>{map.set(p,r.clone());}};
 }}};
}
function engine(media,{cache=cacheEnv(),overrides={},noStorage=false}={}){
 const calls=[];
 const context=vm.createContext({location:{origin},URL,crypto:webcrypto,AbortController,Response,clearTimeout,setTimeout,
  caches:noStorage?undefined:cache.caches,
  fetch:async url=>{
   const p=url.slice(origin.length+1);calls.push(p);
   if(p===manifest)return Response.json(Object.keys(media));
   if(p===revisions)return Response.json(Object.fromEntries(Object.entries(media).map(([name,value])=>[name,revision(value)])));
   if(overrides[p])return overrides[p]();
   if(!(p in media))return new Response("",{status:404});
   // .dat is deliberately sent with no Content-Type.
   return new Response(Buffer.from(media[p]));
  }});
 vm.runInContext(src("js/pi-asset-store.js").toString(),context);
 return {calls,store:context.LastShelterStaticAssets,cache};
}
test("the production asset table has exact current bytes and every boot frame",()=>{
 const paths=JSON.parse(src(manifest)),map=JSON.parse(src(revisions));
 assert.equal(paths.length,Object.keys(map).length);
 for(const p of paths)assert.deepEqual(map[p],revision(src(p.split("?")[0])),p);
 for(const p of JSON.parse(src("assets/pi-boot-files-v"+version+".json")))assert.ok(map[p]);
 const dat=src("assets/ls-audio-runtime-v171.dat");
 assert.deepEqual(map["assets/ls-audio-runtime-v171.dat"],revision(dat));
});
test("a missing Content-Type on the packed bank no longer stalls startup",async()=>{
 const p="assets/ls-audio-runtime-v171.dat";
 const {store}=engine({[p]:"packed bytes"});
 const r=await store.read(p,(await store.table()).get(p));
 assert.equal(r.headers.get("content-type"),"application/octet-stream");
 assert.equal(await r.text(),"packed bytes");
});
test("an unchanged old file migrates and only changed or added files are downloaded",async()=>{
 const media={"assets/keep.webp":"same","assets/changed.webp":"new","assets/added.webp":"brand new"};
 const cache=cacheEnv(),c=await cache.caches.open("last-shelter-pi-static-v250");
 await c.put(origin+"/assets/keep.webp",new Response("same"));
 await c.put(origin+"/assets/changed.webp",new Response("old"));
 const first=engine(media,{cache});
 for(const [p,r] of await first.store.table())assert.equal(await (await first.store.read(p,r)).text(),media[p]);
 assert.deepEqual(first.calls,[manifest,revisions,"assets/changed.webp","assets/added.webp"]);
 assert.equal(cache.all.get(cacheName).size,3);
 const second=engine({...media,"assets/changed.webp":"newer","assets/addagain.webp":"extra"},{cache});
 for(const [p,r] of await second.store.table())await second.store.read(p,r);
 assert.deepEqual(second.calls,[manifest,revisions,"assets/changed.webp","assets/addagain.webp"]);
});
test("a failed download does not poison the cache and background retries keep successful files",async()=>{
 const media={"assets/keep.webp":"same","assets/retry.webp":"data"};
 let fail=true;
 const {store,calls,cache}=engine(media,{overrides:{"assets/retry.webp":()=>new Response(Buffer.from(fail?"bad!":"data"))}});
 const table=await store.table();
 await store.read("assets/keep.webp",table.get("assets/keep.webp"));
 await assert.rejects(store.read("assets/retry.webp",table.get("assets/retry.webp")),/file revision/);
 assert.equal(cache.all.get(cacheName).size,1);
 fail=false;
 await store.read("assets/retry.webp",table.get("assets/retry.webp"),{retry:true});
 await store.read("assets/keep.webp",table.get("assets/keep.webp"));
 assert.equal(calls.filter(p=>p==="assets/keep.webp").length,1);
});
test("storage restricted WebViews can still obtain assets",async()=>{
 const p="assets/required.webp",{store}=engine({[p]:"required"},{noStorage:true});
 assert.equal(await (await store.read(p,(await store.table()).get(p))).text(),"required");
});
test("entry selector updates Arabic and French immediately and uses the game preference",()=>{
 const nodes={};
 const node=id=>nodes[id]??=( {dataset:{},listeners:{},replaceChildren(){},addEventListener(n,fn){this.listeners[n]=fn;}} );
 const document={getElementById:node,createElement:()=>({})};
 let saved="en";
 const i18n={getLanguage:()=>saved,setLanguage:value=>{saved=value;},languages:[{id:"en",name:"English"},{id:"ar",name:"العربية",dir:"rtl"},{id:"fr",name:"Français"}]};
 const window={ShelterI18n:i18n,addEventListener(){},dispatchEvent(){}};
 vm.runInNewContext(src("js/pi-gate-locale.js").toString(),{window,document,Event});
 window.LastShelterPiLocale.status("loadingAssets","Signed in");
 node("piGateLanguage").value="ar";node("piGateLanguage").listeners.change();
 assert.equal(saved,"ar");assert.equal(node("piLoginGate").dir,"rtl");
 assert.match(node("piLoginStatus").textContent,/بانتظار ملفات اللعبة/);
 node("piGateLanguage").value="fr";node("piGateLanguage").listeners.change();
 assert.equal(saved,"fr");assert.equal(node("piLoginGate").lang,"fr");
 assert.match(window.LastShelterPiLocale.text("retry"),/Nouvelle tentative/);
});
test("loading retries only unfinished files, announces readiness at 100%, and never shows a file count",async()=>{
 const progress={setAttribute(){}},percent={},status={},retry={addEventListener(){}};
 const elements={piAssetProgress:progress,piAssetPercent:percent,piAssetStatus:status,piAssetRetry:retry};
 let tries=0;
 const requested=[];
 let context;
 const ready=new Promise(resolve=>{
  const window={dispatchEvent(e){if(e.type==="shelterassetsready")resolve();},addEventListener(){},removeEventListener(){},LastShelterStaticAssets:{
   table:async()=>new Map([["assets/ok.dat",{}],["assets/failed.dat",{}]]),critical:async()=>[],
   async read(p){requested.push(p);if(p.endsWith("failed.dat")&&tries++===0)throw Error("temporary");return new Response("a");}
  }};
  context={window,document:{getElementById:id=>elements[id]},navigator:{},sessionStorage:{getItem:()=>null},Response,
   Event,setTimeout:f=>setTimeout(f,4),clearTimeout};
  vm.runInNewContext(src("js/pi-assets-loader.js").toString(),context);
 });
 await ready;
 assert.equal(context.window.LastShelterAssetLoader.ready,true);
 assert.equal(percent.textContent,"100%");
 assert.deepEqual(requested,["assets/ok.dat","assets/failed.dat","assets/failed.dat"]);
 assert.equal(status.textContent,"All game files are ready.");
 assert.equal(retry.hidden,true);
});
