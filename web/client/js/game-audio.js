/* Last Shelter soundscape: one shared renderer, no campaign values or rules. */
(()=>{
"use strict";
const baseCatalog=window.LastShelterSoundCatalog,lib=window.LastShelterSoundDirector;
if(!baseCatalog||!lib)return;
const reviewed=window.LastShelterReviewedAudio??{};
const catalog=Object.freeze({...baseCatalog,...reviewed});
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
let director=null,context=null,muted=false,activeKey="",warmOnce=false;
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
 if(!activeKey&&!director?.loops.size)return;
 activeKey="";
 director?.silenceWorld();
}
function setMuted(n){
 const next=!!n;if(next===muted)return;
 muted=next;director?.mute(next);baseDirector?.mute(next);
 if(next)stop();
}
function attach(audio,{natureGain=.60}={}){
 if(!audio||audio.state==="closed")return false;
 if(context!==audio){
  stop();context=audio;failed.clear();failedUntil.clear();warmOnce=false;
  director=new lib.AudioDirector(catalog,{base:"assets/soundscape-v124/",contextFactory:()=>audio,natureGain,
   fetcher:url=>url.startsWith("assets/soundscape-v124/reviewed-ls-dec19/")
    ? window.LastShelterReviewedAudioBytes(url.slice("assets/soundscape-v124/".length)).then(b=>new Response(b))
    : fetch(url),
   onWarning:(_err,file)=>{if(file){failed.add(file);failedUntil.set(file,performance.now()+25_000);}}});
  baseDirector=new lib.AudioDirector(baseCatalog,{base:"assets/soundscape-v124/",contextFactory:()=>audio,natureGain});
  apply();director.mute(muted);baseDirector.mute(muted);
 }
 if(muted)return false;
 if(!director.unlocked){
  const unlock=director.unlock();
  void baseDirector.unlock();
  if(!warmOnce){warmOnce=true;unlock?.then?.(ok=>{if(ok)for(const k of ["ui_click","step_dirt","step_hard","run_dirt","run_grass","wood_chop","bow","tree_fall","tree_land"])director?.warm(k);});}
 }
 return director.unlocked;
}
function known(name){return catalog[mapped[name]??name]!=null;}
function play(name,opts={}){
 const id=mapped[name]??name,event=catalog[id];
 if(!event||event.loop||!director?.unlocked||muted)return false;
 // A failed optional addon gives later events back to the older bank.
 // Retry it on new interactions after a cooldown rather than fetching each frame.
 const isUnavailable=event.files.every(f=>failed.has(f)&&performance.now()<(failedUntil.get(f)??0));
 const renderer=isUnavailable&&reviewed[id]?baseDirector:director;
 if(isUnavailable&&(!baseCatalog[id]||!reviewed[id]))return false;
 if((event.group==="voices"?mix.voices:mix.effects)===0||mix.master===0)return true;
 const config={volume:opts.gain??1,pan:opts.pan??0,rate:opts.rate??1,maxDelay:opts.maxDelay};
 void renderer.play(id,config).then(played=>{
  if(!played&&reviewed[id]&&baseCatalog[id]&&renderer===director&&event.files.every(f=>failed.has(f)))return baseDirector.play(id,config);
 }).catch(()=>{});
 return true;
}
function voice(name,played){
 if(!played||!voices.has(name)||muted||!director?.unlocked||mix.voices===0)return;
 director.duckMusic(name==="zombieMoan"?1.25:.62);
}
function scene(value){
 if(!value||muted||!director?.unlocked){
  if(activeKey)stop();
  return;
 }
 const w={
  zone:value.zone,night:!!value.night,raining:!!value.raining,gravel:!!value.driving,campfire:!!value.campfire,
  threat:value.threat>=.76?.86:value.threat>=.45?.58:0
 };
 const key=JSON.stringify(w);
 if(key!==activeKey){activeKey=key;void director.world(w).catch(()=>{});}
}
window.LastShelterGameAudio=Object.freeze({attach,known,play,voice,scene,stop,setMuted,volume,reset,snapshot,channels,apply});
})();
