(()=>{
"use strict";
/* Audition mixing engine, now bound to the game’s existing AudioContext. */
const GROUPS = Object.freeze({ambience:.60,music:.44,steps:.60,sfx:.78,voices:.35,ui:.53,vehicle:.58});
const NATURE_CUES = new Set(["birds","wind","night","water","rain","foliage","distant_dog"]);
const ROLES = {zombie_short:1,zombie_long:1,zombie_alert:2,zombie_attack:3,zombieGrowl:1,zombieDeathVoice:2,zombieHit:2,zombieAlert:3,zombieAttack:4,eventLeader:5};
const COOLDOWNS = {step_dirt:.11,step_grass:.11,step_wood:.11,step_hard:.11,step_water:.11,step_mud:.11,ui_click:.07,radio:.5};
const clamp = (x,l=0,h=1) => Math.max(l,Math.min(h,Number.isFinite(x)?x:l));
const KEY = "last-shelter.audio.review-v1";
const same = (a,b) => (a.size===b.size&&[...a].every(([key,value])=>b.get(key)===value));
const pick = (choices, index) => choices.length>1 ? index==null
 ? Math.floor(Math.random()*choices.length)
 : (index+1+Math.floor(Math.random()*(choices.length-1)))%choices.length : 0;

function planAudioWorld({night=false,zone="forest",raining=false,driving=false,gravel=false,threat=0,campfire=false,hideShelterMusic=false,menu=false}={}){
 const desired = new Map();
 if(menu){desired.set("music_safe",.64);return desired;}
 const safe=zone==="shelter";
 if(raining)desired.set("rain", safe?.38:.68);
 if(safe&&campfire)desired.set("fire",.42);
 else if(zone==="water")desired.set("water",raining?.44:.78);
 else if(zone==="ironworks")desired.set("industrial",raining?.50:.82);
 else if(zone==="field")desired.set("wind",raining?.34:.62);
 else if(zone==="town"||zone==="market")desired.set("wind",raining?.20:.43);
 if(!safe && zone!=="ironworks"){
  if(night)desired.set("night",raining?.24:.55);
  else if(zone==="forest"||zone==="field")desired.set("birds",raining?.24:.53);
 }
 if(driving)desired.set("car_drive",.7);
 if(gravel)desired.set("campaignGravel",.22);
 if(threat>=.48){desired.set("music_threat",.30+.48*clamp(threat));desired.set("horde_far",threat>=.76?.19:.10);}
 else if(safe&&!hideShelterMusic)desired.set("music_safe",.64);
 return desired;
}

class AudioDirector {
 constructor(catalog, {base="./sounds/", fetcher=globalThis.fetch?.bind(globalThis), contextFactory=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)(), storage=null, natureGain=1, onWarning=()=>{}}={}){
  this.catalog=catalog;this.base=base;this.fetcher=fetcher;this.factory=contextFactory;this.storage=storage;this.onWarning=onWarning;this.natureGain=clamp(natureGain);
  this.masterVolume=.84;this.muted=false;this.levels={...GROUPS};this.speed=0;
  this.buffers=new Map();this.groups=new Map();this.loops=new Map();this.active=new Set();this.last=new Map();this.selected=new Map();
  this.wanted=new Map();this.revision=0;this.voice=null;this.ct=null;this.unlocked=false;
  try{const p=JSON.parse(storage?.getItem(KEY)); if(p?.v===1){
   if(Number.isFinite(p.master))this.masterVolume=clamp(p.master);
   for(const k of Object.keys(GROUPS))if(Number.isFinite(p.groups?.[k]))this.levels[k]=clamp(p.groups[k]);
   this.muted=p.mute===true;
  }}catch{}
 }
 unlock(){
  if(!this.ct){
   try{this.ct=this.factory(); const c=this.ct;
    this.master=c.createGain();
    if(c.createDynamicsCompressor){
     const lim=c.createDynamicsCompressor();
     lim.threshold.value=-10;lim.knee.value=7;lim.ratio.value=5;lim.attack.value=.005;lim.release.value=.14;
     this.master.connect(lim);lim.connect(c.destination);
    }else this.master.connect(c.destination);
    this.master.gain.value=this.muted?0:this.masterVolume;
    for(const k of Object.keys(GROUPS)){const a=c.createGain();a.gain.value=this.levels[k];a.connect(this.master);this.groups.set(k,a);}
   }catch(e){this.onWarning(e);return Promise.resolve(false);}
  }
  this.unlocked=true;
  // Called directly from a browser play/touch gesture, not from world-state changes.
  try{return Promise.resolve(this.ct.resume()).then(()=>true,e=>{this.onWarning(e);return false;});}
  catch(e){this.onWarning(e);return Promise.resolve(false);}
 }
 save(){
  try{this.storage?.setItem(KEY,JSON.stringify({v:1,master:this.masterVolume,groups:this.levels,mute:this.muted}));}catch{}
 }
 ramp(param,x,seconds=.06,at=this.ct.currentTime){
  if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(at);
  else {const y=param.value;param.cancelScheduledValues(at);param.setValueAtTime(y,at);}
  param.linearRampToValueAtTime(x,at+seconds);
 }
 volume(channel,value){
  if(!Number.isFinite(value))return false;
  if(channel==="master"){this.masterVolume=clamp(value);if(this.ct)this.ramp(this.master.gain,this.muted?0:this.masterVolume);}
  else if(Object.hasOwn(GROUPS,channel)){this.levels[channel]=clamp(value);if(this.ct)this.ramp(this.groups.get(channel).gain,this.levels[channel]);}
  else return false;
  this.save();return true;
 }
 mute(muted){this.muted=Boolean(muted); if(this.ct)this.ramp(this.master.gain,this.muted?0:this.masterVolume);this.save();}
 load(file){
  if(!this.buffers.has(file)){
   const job=this.fetcher(this.base+file).then(r=>{if(!r.ok)throw Error("Unavailable sound "+file);return r.arrayBuffer();})
    .then(b=>this.ct.decodeAudioData(b)).catch(e=>{this.buffers.delete(file);this.onWarning(e,file);return null});
   this.buffers.set(file,job);
  }
  return this.buffers.get(file);
 }
 retire(item,seconds=.04,at=this.ct.currentTime){
  if(item.exiting)return;
  item.exiting=true;this.ramp(item.trim.gain,0,seconds,at);
  try{item.src.stop(at+seconds+.008);}catch{}
 }
 start(buffer,id,{gain=1,pan=0,rate=1,loop=false,at=this.ct.currentTime,fadeIn=.012}={}){
  const c=this.ct, group=this.catalog[id].group, source=c.createBufferSource(), trim=c.createGain();
  const panner=pan&&c.createStereoPanner?c.createStereoPanner():null;
  source.buffer=buffer;source.loop=loop;source.playbackRate.value=rate;
  source.connect(trim);trim.gain.value=0;
  if(panner){panner.pan.value=pan;trim.connect(panner);panner.connect(this.groups.get(group));}
  else trim.connect(this.groups.get(group));
  const item={src:source,trim,panner,id,group,gain,started:at,exiting:false};
  source.onended=()=>{
   this.active.delete(item);
   if(this.voice===item)this.voice=null;
   source.disconnect();trim.disconnect();panner?.disconnect();
  };
  source.start(at);this.ramp(trim.gain,gain,fadeIn,at);if(!loop)this.active.add(item);return item;
 }
 async play(id,{volume=1,pan=0,distance=0,range=225,variant=null,rate=1,maxDelay=.65}={}){
  const event=this.catalog[id];if(!this.unlocked||!event||event.loop||this.muted||distance>=range)return false;
  const now=this.ct.currentTime;
  if(now-(this.last.get(id)??-Infinity)<(COOLDOWNS[id]??.10))return false;
  this.last.set(id,now);
  const index=Number.isInteger(variant)&&variant>=0&&variant<event.files.length ? variant : pick(event.files,this.selected.get(id));
  const buffer=await this.load(event.files[index]);
  if(!buffer||this.muted||now+maxDelay<this.ct.currentTime)return false;
  if(this.active.size>=12)return false;
  let at=this.ct.currentTime;
  if(event.group==="voices"&&this.voice){
   if((ROLES[id]??1)<=(ROLES[this.voice.id]??1))return false;
   this.retire(this.voice,.030,at);
   at+=.039;
  }
  const strength=clamp(volume)*(NATURE_CUES.has(id)?this.natureGain:1)*(1-clamp(distance/Math.max(1,range)))**1.22;
  if(strength===0)return false;
  this.selected.set(id,index);
  const item=this.start(buffer,id,{gain:strength*(event.trim??1),pan:clamp(pan,-1,1),rate:clamp(rate,.90,1.11),at});
  if(event.group==="voices"){
   this.voice=item;
   const bus=this.groups.get("music")?.gain,t=at,reset=t+Math.min(6.8,buffer.duration);
   this.ramp(bus,this.levels.music*.70,.09,t);
   bus.setTargetAtTime(this.levels.music,reset,.16);
  }
  return true;
 }
 async world(state,{force=false}={}){
  if(!this.unlocked)return false;
  const wanted=planAudioWorld(state);
  for(const [id,gain] of wanted)if(NATURE_CUES.has(id))wanted.set(id,gain*this.natureGain);
  if(!force&&same(wanted,this.wanted))return true;
  this.wanted=wanted;const rev=++this.revision;
  const wait=[];
  for(const [id,item] of this.loops)if(!wanted.has(id)){
   this.retire(item,item.group==="music"?1.1:.66);this.loops.delete(id);
  }
  for(const [id,gain] of wanted){
   const item=this.loops.get(id);
   if(item){this.ramp(item.trim.gain,gain*(this.catalog[id].trim??1),.34);continue;}
   if(!this.catalog[id]?.loop)continue;
   wait.push(this.load(this.catalog[id].files[0]).then(buffer=>{
    if(!buffer||rev!==this.revision||!this.wanted.has(id)||this.loops.has(id))return;
    this.loops.set(id,this.start(buffer,id,{loop:true,gain:gain*(this.catalog[id].trim??1),fadeIn:this.catalog[id].group==="music"?1.45:.85}));
   }));
  }
  await Promise.all(wait);
  return rev===this.revision;
 }
 warm(id){
  const row=this.catalog[id];
  if(this.unlocked&&row)for(const file of row.files)this.load(file);
 }
 duckMusic(seconds=.65){
  if(!this.ct)return;
  const bus=this.groups.get("music").gain,t=this.ct.currentTime;
  this.ramp(bus,this.levels.music*.68,.085,t);
  bus.setTargetAtTime(this.levels.music,t+seconds,.18);
 }
 silenceWorld(){
  ++this.revision;this.wanted.clear();
  for(const v of this.loops.values())this.retire(v,.28);
  this.loops.clear();
 }
}

window.LastShelterSoundDirector=Object.freeze({AudioDirector,planAudioWorld,baselines:GROUPS});
})();
