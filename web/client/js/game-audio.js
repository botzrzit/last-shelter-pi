/* Last Shelter soundscape: one shared renderer, no campaign values or rules. */
(()=>{
"use strict";
const baseCatalog=window.LastShelterSoundCatalog,lib=window.LastShelterSoundDirector;
if(!baseCatalog||!lib)return;
const reviewed=window.LastShelterReviewedAudio??{};
const buttonClick=Object.freeze({...baseCatalog.ui_click,files:Object.freeze([baseCatalog.ui_click.files[0]]),trim:(baseCatalog.ui_click.trim??1)*2});
const wildlife=window.LastShelterWildlifeCatalog??{};
const audit=typeof document!=="undefined"&&document.body?.dataset?.originalAudit==="2";
const approved=Object.freeze({
 step_wood:"step_wood-1.wav",wood_chop:"wood_chop-3.wav",build:"build-2.wav",repair:"repair-1.wav",
 gate_open:"gate_open-1.wav",gate_close:"gate_close-1.wav",pickaxe:"pickaxe-2.wav",
 coins:"coin-drop-universfield-229314.mp3",mission:"mission-2.wav"
});
const auditRows=Object.fromEntries(Object.entries(approved).map(([id,file])=>[id,Object.freeze({...baseCatalog[id],files:Object.freeze([file])})]));
const auditRoutes=Object.freeze({step_dirt:"step_wood",step_hard:"step_wood",step_grass:"step_wood",step_water:"step_wood",step_mud:"step_wood",step:"step_wood",metal_gate:"gate_open"});
const wildlifeIndex=new Map(), wildlifePending=new Set();
const catalog=Object.freeze({...baseCatalog,...reviewed,...wildlife,...(audit?auditRows:null),ui_click:buttonClick});
const resolve=name=>{const key=mapped[name]??name;return audit?(auditRoutes[key]??key):key;};
const soundTestCatalog=()=>Object.fromEntries(Object.entries(catalog).filter(([id])=>!audit||!Object.hasOwn(auditRoutes,id)).map(([id,e])=>[id,audit&&["run_dirt","run_grass"].includes(id)?baseCatalog[id]:e]));
const KEY="lastShelterSoundMixV1";
const channels=Object.freeze(["master","music","ambience","effects","voices"]);
const DEFAULT=Object.freeze({master:1,music:1,ambience:1,effects:1,voices:1});
const mix={...DEFAULT};
const clamp=(n, fallback)=>Number.isFinite(n)?Math.max(0,Math.min(1,n)):fallback;
try{
 const stored=JSON.parse(window.localStorage.getItem(KEY));
 for(const k of channels)mix[k]=clamp(stored?.[k],DEFAULT[k]);
}catch{}
const mapped=Object.freeze({
 mine:"pickaxe",wood:"wood_chop",build:"build",repair:"repair",pickup:"bag",heal:"heal",
 woodGateOpen:"gate_open",woodGateClose:"gate_close",button:"ui_click",uiClick:"ui_click",
 gateOpen:"gate_open",gateClose:"gate_close",treeFallStart:"tree_fall",treeLand:"tree_land",dirtStep:"step_dirt",
 shot:"rifle",attack:"melee"
});
const voices=new Set(["zombie","zombieAmbient","zombieGrowl","zombieMoan","zombieAlert","zombieAttack"]);
let director=null,context=null,muted=false,activeKey="",warmOnce=false,menuWanted=false;
let baseDirector=null;
const failed=new Set();
const failedUntil=new Map();
function snapshot(){return Object.fromEntries(channels.map(k=>[k,mix[k]]));}
function write(){
 try{window.localStorage.setItem(KEY,JSON.stringify(snapshot()));}catch{}
}
function apply(){
 const old=window.LastShelterAudio;
 if(old){
  old.setVolume?.(.72*mix.master);
  old.setGroupVolume?.("sfx",mix.effects);
  old.setGroupVolume?.("voices",mix.voices);
 }
 if(!director)return;
 for(const renderer of [director,baseDirector])renderer?.volume("master",.84*mix.master);
 for(const [k,baseline] of Object.entries(lib.baselines)){
  const amount=k==="music"?mix.music:k==="ambience"?mix.ambience:k==="voices"?mix.voices:mix.effects;
  for(const renderer of [director,baseDirector])renderer?.volume(k,baseline*amount);
 }
}
function volume(k,n){
 if(!channels.includes(k)||!Number.isFinite(n))return false;
 mix[k]=clamp(n,mix[k]);apply();write();return true;
}
function reset(){
 Object.assign(mix,DEFAULT);apply();write();
}
function stop(){
 menuWanted=false;
 if(!activeKey&&!director?.loops?.size)return;
 activeKey="";
 director?.silenceWorld();
}
function setMuted(n){
 const next=!!n;if(next===muted)return;
 muted=next;director?.mute(next);baseDirector?.mute(next);
 if(next)stop();
}
function attach(audio,{natureGain=1,uiOnly=false}={}){
 if(!audio||audio.state==="closed")return false;
 if(context!==audio){
  const resumeMenu=menuWanted;stop();menuWanted=resumeMenu;context=audio;failed.clear();failedUntil.clear();wildlifePending.clear();warmOnce=false;
  director=new lib.AudioDirector(catalog,{base:"assets/soundscape-v124/",contextFactory:()=>audio,natureGain,
   fetcher:url=>url.startsWith("assets/soundscape-v124/reviewed-ls-dec19/")
    ? window.LastShelterReviewedAudioBytes(url.slice("assets/soundscape-v124/".length)).then(b=>new Response(b))
    : fetch(url),
   onWarning:(_err,file)=>{if(file){failed.add(file);failedUntil.set(file,performance.now()+25_000);}}});
  baseDirector=new lib.AudioDirector(baseCatalog,{base:"assets/soundscape-v124/",contextFactory:()=>audio,natureGain});
  apply();director.mute(muted);baseDirector.mute(muted);
 }
 if(muted)return false;
 if(!director.unlocked||audio.state!=="running"){
  const d=director,unlock=d.unlock();
  void baseDirector.unlock();
  unlock?.then?.(ok=>{if(ok&&d===director&&!muted){d.warm("ui_click");syncMenu();}});
 }else syncMenu();
 if(!uiOnly&&!warmOnce){warmOnce=true;void director.unlock().then(ok=>{if(ok){for(const k of [...(audit?["step_wood","coins"]:["step_dirt","step_hard"]),"run_dirt","run_grass","wood_chop","bow","tree_fall","tree_land",...Object.keys(wildlife)])director?.warm(k);if(natureGain<1)for(const k of audit?["run_dirt","run_grass"]:["step_dirt","step_hard","step_grass","step_wood","run_dirt","run_grass"])baseDirector?.warm(k);}});}
 return director.unlocked;
}
function warm(ids){
 const d=director;if(!d||muted)return;
 void d.unlock().then(ok=>{if(ok&&d===director)for(const id of ids)d.warm(id);}).catch(()=>{});
}
function known(name){return catalog[resolve(name)]!=null;}
function play(name,opts={}){
 const id=resolve(name),event=catalog[id];
 const exact=audit&&(Object.hasOwn(approved,id)||id==="ui_click");
 if(!event||event.loop||muted)return false;
 if(!director)return exact;
 if(!director.unlocked){
  if(id!=="ui_click"&&!exact)return false;
  const d=director;void d.unlock().then(ok=>{if(ok&&d===director&&!muted)play(id,opts);}).catch(()=>{});
  return true;
 }
 // A failed optional addon gives later events back to the older bank.
 // Retry it on new interactions after a cooldown rather than fetching each frame.
 const isUnavailable=event.files.every(f=>failed.has(f)&&performance.now()<(failedUntil.get(f)??0));
 const useNatural=!exact&&opts.baseFootsteps&&baseCatalog[id]?.group==="steps";
 const renderer=useNatural||!exact&&isUnavailable&&reviewed[id]?baseDirector:director;
 if(isUnavailable&&exact)return true;
 if(!useNatural&&isUnavailable&&(!baseCatalog[id]||!reviewed[id]))return false;
 if((event.group==="voices"?mix.voices:mix.effects)===0||mix.master===0)return true;
 const config={volume:opts.gain??1,pan:opts.pan??0,rate:opts.rate??1,maxDelay:opts.maxDelay,distance:opts.distance??0,range:opts.range??225};
 const animal=Object.prototype.hasOwnProperty.call(wildlife,id);
 if(animal){
  if(wildlifePending.has(id))return false;
  config.variant=wildlifeIndex.get(id)??0;
  wildlifePending.add(id);
 }
 void renderer.play(id,config).then(played=>{
  if(played&&animal&&renderer===director)wildlifeIndex.set(id,(config.variant+1)%event.files.length);
  if(!exact&&!played&&reviewed[id]&&baseCatalog[id]&&renderer===director&&event.files.every(f=>failed.has(f)))return baseDirector.play(id,config);
 }).catch(()=>{}).finally(()=>{if(animal&&renderer===director)wildlifePending.delete(id);});
 return true;
}
function voice(name,played){
 if(!played||!voices.has(name)||muted||!director?.unlocked||mix.voices===0)return;
 director.duckMusic(name==="zombieMoan"?1.25:.62);
}
function scene(value){
 menuWanted=false;
 if(!value||muted||!director?.unlocked){
  if(activeKey)stop();
  return;
 }
 const w={
  zone:value.zone,hideShelterMusic:false,night:!!value.night,raining:!!value.raining,gravel:!!value.driving,campfire:!!value.campfire,
  threat:value.threat>=.76?.86:value.threat>=.45?.58:0
 };
 const key=JSON.stringify(w);
 if(key!==activeKey){activeKey=key;void director.world(w).catch(()=>{});}
}
function syncMenu(){
 if(!menuWanted||muted||!director?.unlocked||context?.state!=="running")return;
 if(activeKey!=="shelter-menu"){activeKey="shelter-menu";void director.world({menu:true}).catch(()=>{});}
}
function menu(active){
 if(!audit)return;
 if(!active){menuWanted=false;if(activeKey==="shelter-menu")stop();return;}
 menuWanted=true;syncMenu();
}
window.LastShelterGameAudio=Object.freeze({attach,warm,known,play,voice,scene,menu,stop,setMuted,volume,reset,snapshot,channels,apply,soundTestCatalog});
})();
