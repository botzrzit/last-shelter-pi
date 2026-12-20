/* Original mono effects bank. AudioContext is created only by init(), called in a user gesture. */
(()=>{
"use strict";
const BANK="assets/audio/shelter-effects-v11.wav";
const FALL_BANK="assets/audio/shelter-tree-fall-v12.wav";
const MOTION_BANK="assets/audio/shelter-steps-ui-v13.wav";
const VOICE_BANK="assets/audio/shelter-zombie-voices-v119.wav";
const ZOMBIE_STATE_BANK="assets/audio/shelter-zombie-states-v29.wav";
const COMBAT_BANK="assets/audio/shelter-zombie-combat-v144.mp3";
const combatCues=new Map(Object.entries({"zombieAttack":[[0.0,0.67717],[0.83717,0.7095],[1.70667,0.78163],[2.64829,0.59],[3.39829,0.65367]],"zombiePlayerImpact":[[4.21196,0.27],[4.64196,0.27],[5.07196,0.27],[5.50196,0.27]],"zombieWallImpact":[[5.93196,0.351],[6.44296,0.351],[6.95396,0.351]],"zombieClawSwish":[[7.46496,0.23],[7.85496,0.23],[8.24496,0.23]]}));
const EVENTS_BANK="assets/audio/shelter-world-events-v145.mp3";
combatCues.delete("zombieAttack"); // Preserve the existing Original voice variants.
const eventCues=new Map(Object.entries({"eventFinishGun":[[0.0,0.34],[0.46,0.34]],"eventFinishAxe":[[0.92,0.242],[1.282,0.242]],"eventFinishBow":[[1.644,0.24],[2.004,0.24]],"eventBowDraw":[[2.364,0.314958],[2.798958,0.314958]],"eventArrowLand":[[3.233917,0.247],[3.600917,0.247]],"eventEquip":[[3.967917,0.205],[4.292917,0.205]],"eventEmpty":[[4.617917,0.182]],"eventAxeSwish":[[4.919917,0.26]],"eventProjectileBlock":[[5.299917,0.2]],"eventRank":[[5.619917,0.78]],"eventLeader":[[6.519917,1.1]],"eventVictory":[[7.739917,0.78]],"eventDefeat":[[8.639917,0.66]],"eventDiscovery":[[9.419917,0.66]],"eventWaypoint":[[10.199917,0.285]],"eventMissionStart":[[10.604917,0.426]],"eventLoot":[[11.150917,0.39]],"eventCraft":[[11.660917,0.36]],"eventFuel":[[12.140917,0.52]],"eventCargo":[[12.780917,0.315]],"eventRecruit":[[13.215917,0.66]],"eventScout":[[13.995917,0.41]],"eventEat":[[14.525917,0.34]],"eventDamage":[[14.985917,0.238958]],"eventWallDown":[[15.344875,0.59]],"eventTower":[[16.054875,0.4]]}));
const FIELD_BANK="assets/audio/shelter-field-foley-v118.wav";
// CC0 actors, dry and level-matched. No synthetic voice fallback.
const voiceCues=new Map([
 ["zombieGrowl",[[0.05,1.06],[1.16,1.2],[2.41,1.39]]],
 ["zombieMoan",[[3.85,2.27],[6.17,1.86],[8.08,4.52],[12.65,6.72]]],
 ["zombieAlert",[[19.42,1.55],[21.02,1.06]]],
 ["zombieAttack",[[22.13,0.68],[22.86,0.81],[23.72,0.89]]]
]);
const fieldCues=new Map([
 ["woodGateOpen",[[3.44,.76],[4.24,.68]]],
 ["woodGateClose",[[4.96,.67],[5.67,.59]]],
 ["dirtStep",[[6.3,.21],[6.55,.2],[6.79,.23],[7.06,.195]]]
]);
const fieldFallback=new Map([["woodGateOpen","gateOpen"],["woodGateClose","gateClose"],["dirtStep","step"]]);
const zombieStateCues=new Map([
 ["zombieStep",[[0,.18],[.204,.2],[.428,.22]]],
 ["zombieHit",[[1.92,.21],[2.154,.245]]],
 ["zombieCollapse",[[2.423,.51],[2.957,.58]]]
]);
const zombieStateFallback=new Map([["zombieStep","step"],["zombieHit","attack"],["zombieCollapse","treeLand"]]);
// A crowded horde gets at most one step, one vocalization, and one body effect at a time.
const zombieGroups=new Map([
 ["zombieStep",["step",1]],["zombieGrowl",["voice",1]],["zombieMoan",["voice",1]],["zombieAlert",["voice",2]],["zombieAttack",["voice",3]],
 ["zombieHit",["body",1]],["zombieCollapse",["body",2]],
 ["zombiePlayerImpact",["impact",3]],["zombieWallImpact",["impact",1]],["zombieClawSwish",["impact",2]],
 ["eventFinishGun",["finish",1]],["eventFinishAxe",["finish",1]],["eventFinishBow",["finish",1]]
]);
const motionCues=new Map(Object.entries({"step":[[0.0,0.1159637],[0.1279819,0.1159637],[0.2559637,0.1159637]],"uiClick":[[0.3839456,0.0679819],[0.4639456,0.0679819]]}));
const fallCues=new Map(Object.entries({"treeFallStart":[[0.0,1.28],[1.2980045,1.28]],"treeLand":[[2.5960091,0.5699773],[3.1839909,0.5699773]]}));
const cues=new Map(Object.entries({"mine":[[0.0,0.4],[0.4180045,0.4],[0.8360091,0.4]],"wood":[[1.2540136,0.34],[1.6120181,0.34],[1.9700227,0.34]],"step":[[2.3280272,0.1899773],[2.5360091,0.1899773],[2.7439909,0.1899773]],"gateOpen":[[2.9519728,0.62],[3.5899773,0.62]],"gateClose":[[4.2279819,0.48],[4.7259864,0.48]],"build":[[5.2239909,0.24],[5.4819955,0.24]],"repair":[[5.74,0.24],[5.9980045,0.24]],"attack":[[7.9300227,0.3899773],[8.3380045,0.3899773]],"shot":[[8.7459864,0.3299773],[9.0939683,0.3299773],[9.4419501,0.3299773]],"heal":[[9.789932,0.3699773]],"pickup":[[10.1779138,0.1899773],[10.3858957,0.1899773]]}));
const aliases=new Map([["button","uiClick"],["rock","mine"],["stone","mine"],["mining","mine"],["tree","wood"],["chop","wood"],["footstep","step"],["fire","shot"],["zombie","zombieGrowl"],["zombieAmbient","zombieGrowl"]]);
for(const [name,frames] of fallCues)cues.set(name,frames);
const mix=new Map(Object.entries({
 mine:[.76,.10],wood:[.73,.12],step:[.49,.065],uiClick:[.37,.042],gateOpen:[.62,.24],gateClose:[.66,.24],
 build:[.59,.099],repair:[.61,.099],zombieAttack:[.35,.31],zombiePlayerImpact:[.66,.28],zombieWallImpact:[.48,.38],zombieClawSwish:[.43,.42],attack:[.48,.24],shot:[.61,.105],heal:[.51,.20],pickup:[.50,.11],
 zombieStep:[.44,.21],zombieAlert:[.43,.78],zombieHit:[.48,.17],zombieCollapse:[.58,.31],
 treeFallStart:[.78,.42],treeLand:[.82,.38],
 zombieGrowl:[.28,.9],zombieMoan:[.27,1.4],woodGateOpen:[.55,.30],woodGateClose:[.59,.30],dirtStep:[.44,.18]
}));
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const valid=(n,fallback)=>typeof n==="number"&&Number.isFinite(n)?n:fallback;
let context=null,master=null,decoded=null,loading=null,fallDecoded=null,loadingFall=null,motionDecoded=null,loadingMotion=null,motionUnavailable=false,voiceDecoded=null,loadingVoice=null,muted=false,volume=.72;
let combatDecoded=null,loadingCombat=null,eventsDecoded=null,loadingEvents=null;
let zombieStateDecoded=null,loadingZombieState=null,zombieStateUnavailable=false,fieldDecoded=null,loadingField=null;
const channels=new Set(),recent=new Map(),sequence=new Map(),zombieVoices=new Map();
const groupLevels={sfx:1,voices:1};
let waiting=[];
function applyVolume(now=false){
 if(!context||!master)return;
 const q=muted?0:volume,t=context.currentTime;
 try{
  master.gain.cancelScheduledValues(t);
  if(now)master.gain.setValueAtTime(q,t);
  else master.gain.setTargetAtTime(q,t,.012);
 }catch(_){ master.gain.value=q; }
}
function createOutput(c){
 master=c.createGain();
 if(typeof c.createDynamicsCompressor==="function"){
  const limiter=c.createDynamicsCompressor();
  limiter.threshold.value=-12;limiter.knee.value=7;limiter.ratio.value=5;
  limiter.attack.value=.003;limiter.release.value=.15;
  master.connect(limiter);limiter.connect(c.destination);
 }else master.connect(c.destination);
 applyVolume(true);
}
function decode(c,bytes){
 return new Promise((ok,no)=>{
  try{const p=c.decodeAudioData(bytes,ok,no);if(p&&typeof p.then==="function")p.then(ok,no)}
  catch(e){no(e)}
 });
}
for(const [key,tune] of Object.entries({"eventFinishGun":[0.59,0.24],"eventFinishAxe":[0.6,0.25],"eventFinishBow":[0.52,0.24],"eventBowDraw":[0.36,0.27],"eventArrowLand":[0.44,0.27],"eventEquip":[0.47,0.19],"eventEmpty":[0.49,0.34],"eventAxeSwish":[0.43,0.35],"eventProjectileBlock":[0.41,0.28],"eventRank":[0.48,1.35],"eventLeader":[0.54,2.5],"eventVictory":[0.51,1.3],"eventDefeat":[0.53,1.7],"eventDiscovery":[0.46,1.0],"eventWaypoint":[0.35,0.28],"eventMissionStart":[0.43,0.72],"eventLoot":[0.53,0.42],"eventCraft":[0.48,0.37],"eventFuel":[0.5,0.45],"eventCargo":[0.45,0.27],"eventRecruit":[0.48,0.66],"eventScout":[0.44,0.63],"eventEat":[0.4,0.42],"eventDamage":[0.57,0.34],"eventWallDown":[0.6,0.55],"eventTower":[0.46,0.42]}))mix.set(key,tune);
const sampleBuffer=name=>eventCues.has(name)?eventsDecoded:combatDecoded&&combatCues.has(name)?combatDecoded:voiceCues.has(name)?voiceDecoded:combatCues.has(name)?null:fieldCues.has(name)?
 (fieldDecoded??sampleBuffer(fieldFallback.get(name))):
 zombieStateCues.has(name)?
 (zombieStateDecoded??(zombieStateUnavailable?sampleBuffer(zombieStateFallback.get(name)):null)):
 fallCues.has(name)?fallDecoded:
 motionCues.has(name)?(motionDecoded??(name==="step"&&motionUnavailable?decoded:null)):
 decoded;
const bankLoading=name=>eventCues.has(name)?loadingEvents:combatCues.has(name)?(loadingCombat??(voiceCues.has(name)?loadingVoice:null)):voiceCues.has(name)?loadingVoice:fieldCues.has(name)?
 (loadingField??bankLoading(fieldFallback.get(name))):
 zombieStateCues.has(name)?
 (loadingZombieState??(zombieStateUnavailable?bankLoading(zombieStateFallback.get(name)):null)):
 fallCues.has(name)?loadingFall:
 motionCues.has(name)?(loadingMotion??(name==="step"&&motionUnavailable?loading:null)):
 loading;
const cueVariants=name=>eventCues.has(name)?eventCues.get(name):combatDecoded&&combatCues.has(name)?combatCues.get(name):voiceCues.has(name)?voiceCues.get(name):fieldCues.has(name)?
 (fieldDecoded?fieldCues.get(name):cueVariants(fieldFallback.get(name))):
 zombieStateCues.has(name)?
 (zombieStateDecoded?zombieStateCues.get(name):cueVariants(zombieStateFallback.get(name))):
 combatCues.has(name)?combatCues.get(name):motionDecoded&&motionCues.has(name)?motionCues.get(name):
 cues.get(name);
function flush(){
 if(!context||context.state!=="running"||muted)return;
 const list=waiting;waiting=[];
 for(const q of list){
  if(performance.now()-q.t>(q.opts.maxDelay??.35)*1000)continue;
  if(sampleBuffer(q.name))start(q.name,q.opts);
  else if(bankLoading(q.name))waiting.push(q);
 }
}
function init(existing){
 if(context?.state==="closed"){eventsDecoded=null;loadingEvents=null;combatDecoded=null;loadingCombat=null;context=null;master=null;decoded=null;loading=null;fallDecoded=null;loadingFall=null;motionDecoded=null;loadingMotion=null;motionUnavailable=false;voiceDecoded=null;loadingVoice=null;zombieStateDecoded=null;loadingZombieState=null;zombieStateUnavailable=false;fieldDecoded=null;loadingField=null;recent.clear();sequence.clear();channels.clear();zombieVoices.clear();waiting=[];}
 if(!context){
  const Factory=window.AudioContext||window.webkitAudioContext;
  if(!existing&&!Factory)return Promise.resolve(false);
  try{
   context=existing||new Factory();createOutput(context);
  }catch(_){context=null;master=null;return Promise.resolve(false);}
 }
 // Resume is synchronous from the gesture path; load/decode the bank in parallel.
 if(context.state!=="running"){
  try{Promise.resolve(context.resume()).then(flush,()=>{});}catch(_){}
 }
 if(!loading){
  const c=context;
  loading=fetch(BANK,{credentials:"same-origin"})
   .then(r=>{if(!r.ok)throw Error("Shelter sound bank: "+r.status);return r.arrayBuffer()})
   .then(file=>decode(c,file))
   .then(buffer=>{if(context!==c)return false;decoded=buffer;flush();return true})
   .catch(()=>{if(context===c)loading=null;return false});
 }
 // Decode fall cues independently. Core effects remain available if this add-on fails.
 if(!loadingFall){
  const c=context;
  loadingFall=fetch(FALL_BANK,{credentials:"same-origin"})
   .then(r=>{if(!r.ok)throw Error("Shelter tree sound bank: "+r.status);return r.arrayBuffer()})
   .then(file=>decode(c,file))
   .then(buffer=>{if(context!==c)return false;fallDecoded=buffer;flush();return true})
   .catch(()=>{if(context===c)loadingFall=null;return false});
 }
 // This tiny bank leaves the older PCM assets untouched and gives feet a short dry transient.
 if(!loadingMotion){
  const c=context;
  loadingMotion=fetch(MOTION_BANK,{credentials:"same-origin"})
   .then(r=>{if(!r.ok)throw Error("Shelter footsteps/UI sound bank: "+r.status);return r.arrayBuffer()})
   .then(file=>decode(c,file))
   .then(buffer=>{if(context!==c)return false;motionDecoded=buffer;motionUnavailable=false;flush();return true})
   .catch(()=>{if(context===c){loadingMotion=null;motionUnavailable=true;flush()}return false});
 }
 // If recorded voices cannot decode, leave them silent instead of using the old growls.
 if(!loadingVoice){
  const c=context;
  loadingVoice=fetch(VOICE_BANK,{credentials:"same-origin"})
   .then(r=>{if(!r.ok)throw Error("Shelter zombie sound bank: "+r.status);return r.arrayBuffer()})
   .then(file=>decode(c,file))
   .then(buffer=>{if(context!==c)return false;voiceDecoded=buffer;flush();return true})
   .catch(()=>{if(context===c){loadingVoice=null;flush()}return false});
 }
 if(!loadingZombieState){
  const c=context;
  loadingZombieState=fetch(ZOMBIE_STATE_BANK,{credentials:"same-origin"})
   .then(r=>{if(!r.ok)throw Error("Shelter zombie state bank: "+r.status);return r.arrayBuffer()})
   .then(file=>decode(c,file))
   .then(buffer=>{if(context!==c)return false;zombieStateDecoded=buffer;zombieStateUnavailable=false;flush();return true})
   .catch(()=>{if(context===c){loadingZombieState=null;zombieStateUnavailable=true;flush()}return false});
 }
 if(!loadingCombat){
  const c=context;
  loadingCombat=fetch(COMBAT_BANK,{credentials:"same-origin"})
   .then(r=>{if(!r.ok)throw Error("Shelter combat sound bank: "+r.status);return r.arrayBuffer()})
   .then(file=>decode(c,file))
   .then(buffer=>{if(context!==c)return false;combatDecoded=buffer;flush();return true})
   .catch(()=>{if(context===c){loadingCombat=null;flush()}return false});
 }
 if(!loadingEvents){
  const c=context;
  loadingEvents=fetch(EVENTS_BANK,{credentials:"same-origin"})
   .then(r=>{if(!r.ok)throw Error("Shelter event sound bank: "+r.status);return r.arrayBuffer()})
   .then(file=>decode(c,file))
   .then(buffer=>{if(context!==c)return false;eventsDecoded=buffer;flush();return true})
   .catch(()=>{if(context===c){loadingEvents=null;flush();}return false});
 }
 if(!loadingField){
  const c=context;
  loadingField=fetch(FIELD_BANK,{credentials:"same-origin"})
   .then(r=>{if(!r.ok)throw Error("Shelter field Foley bank: "+r.status);return r.arrayBuffer()})
   .then(file=>decode(c,file))
   .then(buffer=>{if(context!==c)return false;fieldDecoded=buffer;flush();return true})
   .catch(()=>{if(context===c)flush();return false});
 }
 return loading;
}
function retire(previous,t){
 const end=t+.018;
 try{
  // End the old cue before starting the new one; fixed ramp prevents a hard click.
  const param=previous.chan.gain;
  param.cancelScheduledValues(t);param.setValueAtTime(param.value,t);
  param.linearRampToValueAtTime?.(0,end);
 }catch(_){}
 try{previous.source.stop(end);}catch(_){}
 return end;
}
function start(name,opts){
 const buffer=sampleBuffer(name);
 if(!context||context.state!=="running"||!buffer||muted||channels.size>=12)return false;
 const sounds=cueVariants(name),[level,interval]=mix.get(name), now=context.currentTime;
 const gain=level*groupLevels[zombieGroups.get(name)?.[0]==="voice"?"voices":"sfx"]*clamp(valid(opts.gain,1),0,1.65), gap=clamp(valid(opts.minInterval,interval),0,4);
 if(!sounds?.length||!gain||now-(recent.get(name)??-Infinity)<gap)return false;
 const [group,priority]=zombieGroups.get(name)||[];
 const prior=group?zombieVoices.get(group):null;
 const occupied=prior&&prior.end>now;
 if(occupied&&priority<=prior.priority)return false;
 const previous=sequence.get(name);
 let i=0;
 if(sounds.length>1){
  i=Math.floor(Math.random()*sounds.length);
  if(i===previous)i=(i+1+Math.floor(Math.random()*(sounds.length-1)))%sounds.length;
 }
 let source,chan,panner;
 try{
  const [offset,length]=sounds[i];
  source=context.createBufferSource();chan=context.createGain();
  source.buffer=buffer;
  // The split fall cues are timed against the visual crack/landing; keep their pitch and duration fixed.
  const isVoice=voiceCues.has(name);
  source.playbackRate.value=fallCues.has(name)?1:isVoice
   ?clamp(valid(opts.rate,1),.96,1.04)
   :clamp(valid(opts.rate,1)*(.975+Math.random()*.05),.66,1.48);
  chan.gain.value=gain;source.connect(chan);
  const position=clamp(valid(opts.pan,0),-1,1);
  if(position&&typeof context.createStereoPanner==="function"){
   try{panner=context.createStereoPanner();panner.pan.value=position;}
   catch(_){panner=null;}
  }
  if(panner){chan.connect(panner);panner.connect(master);}else chan.connect(master);
  source.onended=()=>{
   channels.delete(source);
   if(group&&zombieVoices.get(group)?.source===source)zombieVoices.delete(group);
   source.disconnect();chan.disconnect();panner?.disconnect();
  };
  const at=occupied?retire(prior,now):now;
  source.start(at,offset,length);channels.add(source);
  if(group)zombieVoices.set(group,{source,chan,priority,end:at+length/source.playbackRate.value});
  recent.set(name,now);sequence.set(name,i);
  return true;
 }catch(_){
  try{source?.disconnect();chan?.disconnect();panner?.disconnect();}catch(_){}
  return false;
 }
}
function play(name,options={}){
 const key=aliases.get(name)??name,opts=options??{};
 if((!cues.has(key)&&!motionCues.has(key)&&!voiceCues.has(key)&&!zombieStateCues.has(key)&&!fieldCues.has(key)&&!combatCues.has(key)&&!eventCues.has(key))||muted||!context)return false;
 if(opts.gain===0)return false;
 if(sampleBuffer(key)&&context.state==="running")return start(key,opts);
 if(!bankLoading(key))return false;
 const t=performance.now();
 waiting=waiting.filter(q=>t-q.t<350&&q.name!==key).slice(-4);
 waiting.push({name:key,opts,t});return true;
}
function setMuted(value){
 muted=!!value;applyVolume();
 if(muted){waiting=[];zombieVoices.clear();for(const q of channels)try{q.stop()}catch(_){}}
 return muted;
}
function setVolume(value){volume=clamp(valid(value,volume),0,1);applyVolume();}
// Read-only cue spans for the Original 2 sound audition; independent of the active mixer.
window.LastShelterSoundTestBanks=Object.freeze([[BANK,cues],[FALL_BANK,fallCues],[MOTION_BANK,motionCues],[VOICE_BANK,voiceCues],[ZOMBIE_STATE_BANK,zombieStateCues],[COMBAT_BANK,combatCues],[EVENTS_BANK,eventCues],[FIELD_BANK,fieldCues]].map(([path,map])=>Object.freeze({path,cues:Object.freeze(Object.fromEntries([...map].filter(([key])=>path!==BANK||!fallCues.has(key)).map(([key,spans])=>[key,Object.freeze(spans.map(span=>Object.freeze([...span])))])))})));
window.LastShelterAudio=Object.freeze({
 init,play,setMuted,setVolume,
 setGroupVolume:(name,value)=>{if(Object.hasOwn(groupLevels,name))groupLevels[name]=clamp(valid(value,groupLevels[name]),0,1);},
 isReady:name=>!!sampleBuffer(aliases.get(name)??name)&&context?.state==="running",
 isMuted:()=>muted
});
})();
