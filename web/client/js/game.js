(()=>{
"use strict";
const $=id=>document.getElementById(id),canvas=$("arena"),ctx=canvas.getContext("2d");
const rasterIcons=new Set(["axe","book","build","camp","close","home","hq","lock","med","pause","play","scrap","tools","unlock","water","wood"]);
const LOOT=typeof window!=="undefined"?window.LastShelterLoot:null;
const lootAsset=(id,kind)=>LOOT?.asset(id,kind);
const lootGlyph=Object.freeze({wood:"wood",scrap:"scrap",stone:"stone",med:"med",backpack:"backpack",ammo:"ammo"});
const glyphPath=id=>(lootGlyph[id]||id.startsWith("forage-")?lootAsset(lootGlyph[id]||id.slice(7),"icon"):null)||`assets/ui/icons/${id}.${rasterIcons.has(id)?"webp":"svg"}`;
const glyph=(id,extra="")=>`<img class="ui-glyph ${extra}" src="${glyphPath(id)}" alt="" draggable="false">`;
const WORLD_ART=typeof window!=="undefined"?window.LastShelterWorldArt:null;
const WORLD=typeof window!=="undefined"?window.LastShelterWorld:null;
const FORT=typeof window!=="undefined"?window.LastShelterFort:null;
const FRONT=typeof window!=="undefined"?window.LastShelterFrontier:null;
const LAND=typeof window!=="undefined"?window.LastShelterLandmarks:null;
const PONDS=typeof window!=="undefined"?window.LastShelterOakwoodPonds:null;
const MARSH=typeof window!=="undefined"?window.LastShelterWindMarsh:null;
const RIVER=typeof window!=="undefined"?window.LastShelterNorthFork:null;
const FOG=typeof window!=="undefined"?window.LastShelterFrontierFog:null;
const FARM=typeof window!=="undefined"?window.LastShelterFarm:null;
const HUNT=window.LastShelterBearHunt;
const KITCHEN=typeof window!=="undefined"?window.LastShelterRestaurant:null;
const WW=WORLD?.width||1800, HH=WORLD?.height||2000, CORE_W=1800, CORE_H=2000;
const HOME_X=900, BASE_H=1200, DAY=86400000;
const DISHES=typeof window!=="undefined"?window.LastShelterRestaurantArt:null;
const ENCOUNTERS=typeof window!=="undefined"?window.LastShelterEncounters:null;
// This wide buffer controls fresh spawns, never the movement of an engaged pack.
const CAMP_DAY=ENCOUNTERS?{...ENCOUNTERS.protectedRect(HOME_X,BASE_H/2),hw:581}:null;
const ROSTER=typeof window!=="undefined"?window.LastShelterZombieRoster:null;
const LEADERS=typeof window!=="undefined"?window.LastShelterZombieLeaders:null;
const COINS=typeof window!=="undefined"?window.LastShelterCoins:null;
const CYCLE=typeof window!=="undefined"?window.LastShelterCycle:null;
const CREW=window.LastShelterCrew,EXPEDITIONS=window.LastShelterExpeditions;
const MISSIONS=typeof window!=="undefined"?window.LastShelterMissions:null;
const REGIONS=typeof window!=="undefined"?window.LastShelterRegions:null;
const FACILITY_VARIANTS=typeof window!=="undefined"?window.LastShelterFacilityVariants:null;
const SKILLS=typeof window!=="undefined"?window.LastShelterSkills:null;
const REBUILD=typeof window!=="undefined"?window.LastShelterReconstruction:null;
const STORY=typeof window!=="undefined"?window.LastShelterStory:null;
const BUILD_REV="171", AUTO_APPROACH=170, PLAN_PHASE=.28, BASE_LAYOUT=7;
const CAR=window.LastShelterVehicle;
const PI_MODE=!!$("piLoginGate")&&typeof window.LastShelterPiLogin?.isVerified==="function";
const WORLD_LIFE=window.LastShelterLivingWorld,FIELD_ACTIONS=window.LastShelterFarmActions;
const PLACE_ART=window.LastShelterPlaceArt;
$("gameScreen")?.classList?.add("original-edge-layout");
WORLD_LIFE?.preload();FIELD_ACTIONS?.preload();
const defenseText=(ar,en)=>String(window.ShelterI18n?.getLanguage?.()??document.documentElement?.lang??"en").startsWith("ar")?ar:en;
const equipmentGlyph=(id,fallback=id)=>glyph(fallback);
const PI_ID=window.LastShelterPiLogin?.identity;
const SAVEKEY="lastShelterWorldV1"+(PI_ID?":pi:"+PI_ID.accountRef:""), LEGACY=PI_ID?null:"lastShelterSaveV1";
const FORAGE_TYPES=Object.freeze({
 herb:Object.freeze({label:"أعشاب طبية",note:"تدخل في صنع حقيبة إسعاف",cooldown:9*60_000}),
 cloth:Object.freeze({label:"قماش",note:"يُستخدم مع الأعشاب لصنع حقيبة إسعاف",cooldown:14*60_000}),
 parts:Object.freeze({label:"قطع غيار",note:"يمكن تفكيكها للحصول على خردة",cooldown:16*60_000}),
 ...(LOOT?{
  cotton:{label:"قطن",note:"حبتا قطن لصنع قطعة قماش",cooldown:14*60_000},
  wire:{label:"أسلاك",note:"تُفكّك مع ترس لتحصل على خردة",cooldown:18*60_000},
  gear:{label:"ترس",note:"يُفكّك مع أسلاك لتحصل على خردة",cooldown:19*60_000},
  brick:{label:"طوب",note:"ثلاث قطع طوب تُحوّل إلى حجر بناء",cooldown:16*60_000},
  map:{label:"خريطة ممزقة",note:"تذكار استكشاف من التلال الصخرية",cooldown:30*60_000},
  radio:{label:"جهاز لاسلكي",note:"غرض للاستكشاف، لا يستهلك عند جمعه",cooldown:30*60_000},
 }:{}),
});
const emptyForage=Object.freeze(Object.fromEntries(Object.keys(FORAGE_TYPES).map(id=>[id,0])));
function readForage(record){
 return Object.fromEntries(Object.keys(FORAGE_TYPES).map(id=>[id,Number.isFinite(record?.[id])?Math.max(0,Math.min(999_999,Math.floor(record[id]))):0]));
}
const PLAYER_TOOLS=Object.freeze({
 axe:Object.freeze({name:"الفأس",action:"فأس",icon:"axe"}),
 bow:Object.freeze({name:"قوس الصيد",action:"قوس",icon:"bow",speed:455,range:255,damage:23,delay:.76}),
 pistol:Object.freeze({name:"المسدس",action:"مسدس",icon:"pistol",speed:420,range:300,damage:18,delay:.37,volume:.44}),
 rifle:Object.freeze({name:"البندقية",action:"بندقية",icon:"rifle",speed:470,range:517,damage:25,delay:.48,volume:.58})
});
const FIREARMS=Object.freeze(["pistol","rifle"]);
const TRIAL_WEAPON_PRICES=Object.freeze({pistol:120,weapon:180,ammo:70,coins:100});
const ARMORY_AMMO_CAP=99999;
const armoryAmmo=n=>Number.isFinite(n)?Math.max(0,Math.min(ARMORY_AMMO_CAP,Math.trunc(n))):0;
const ownershipFlag=v=>v===true||Number.isFinite(v)&&v>0;
function readArmory(record){
 const a=record?.armory;
 // Only explicit ownership/inventory is migrated. Old upgrades and default gun poses are not purchases.
 const scopes=[a?.owned,record?.weapons,record?.ownedWeapons,record?.inventory,record];
 const has=(id,aliases)=>scopes.some(scope=>Array.isArray(scope)?[id,...aliases].some(k=>scope.includes(k)):
  scope&&[id,...aliases].some(k=>Object.hasOwn(scope,k)&&ownershipFlag(scope[k])));
 const owned={pistol:has("pistol",[]),rifle:has("rifle",["weapon","gun"])};
 const prior=a?.equipped??record?.equippedWeapon;
 const wanted=prior==="gun"||prior==="weapon"?"rifle":prior;
 const bow=a?.bow===true,arrows=armoryAmmo(a?.arrows),bowGuard=typeof a?.bowGuard==="string"&&["builder","gardener","medic","scout","guard"].includes(a.bowGuard)?a.bowGuard:"";
 const equipped=wanted==="axe"||owned[wanted]===true||wanted==="bow"&&bow?wanted:"axe";
 const receipts=Array.isArray(a?.receipts)
  ?[...new Set(a.receipts.filter(x=>typeof x==="string"&&x.length>0&&x.length<=160))]:[];
 return {owned,equipped,ammo:armoryAmmo(a?.ammo??record?.inventory?.ammo??record?.ammo),receipts,bow,arrows,bowGuard};
}
const defaults={coins:120,crew:CREW?.read(),armory:readArmory(null),forage:{...emptyForage},wood:80,scrap:55,stone:0,med:3,upgrades:{hq:1,wall:0,bench:0,health:0,scavenger:0,workshop:0,sentinel:0,"sentinel-2":0,sawmill:0,mason:0,cistern:0,"produce-store":0,restaurant:0},
 playerXP:0,accountXP:0,totalKills:0,night:1,energy:100,energyDay:0,bestNight:0,recyclingAt:0,sawmillAt:0};
let save=load(),game=null,arenaSave=null,constructionSave=null,raf=0,last=0,keys={},sound=save.soundEnabled!==false,audio=null;
function unlockSound(){
 if(!sound||typeof window==="undefined")return;
 const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return;
 try{
  if(!audio||audio.state==="closed")audio=new Context();
  if(audio.state==="suspended")audio.resume().catch(()=>{});
  window.LastShelterGameAudio?.setMuted(!sound);
  window.LastShelterGameAudio?.attach(audio);
  window.LastShelterAudio?.setMuted(!sound);
  window.LastShelterAudio?.init(audio);
 }catch(_){}
}
function playSfx(name,settings){
 if(!sound||typeof window==="undefined")return;
 const mixer=window.LastShelterGameAudio;
 if(mixer?.play(name,settings))return true;
 const oldName=({eventLevelUp:"eventRank",eventMedkitOpen:"heal",eventLocked:"ui_error",pistol:"shot",rifle:"shot",bow:"wood",melee:"attack",arrow_hit:"mine",harvest:"pickup",cook:"pickup",water_crop:"button",coins:"pickup",mission:"pickup",ui_confirm:"button",radio:"button"})[name]??name;
 const played=window.LastShelterAudio?.play(oldName,settings);
 if(played)mixer?.voice(name,played);
 return played;
}
const CUES={gate:[190,136,.17],build:[245,360,.16],stone:[430,245,.13],repair:[240,300,.13],night:[142,94,.35],dawn:[330,495,.38],heal:[390,530,.17]};
function playCue(name){
 if(!sound||audio?.state!=="running"||!CUES[name])return;
 const mixer=window.LastShelterGameAudio;
 if(name==="night"&&mixer?.play("ui_error",{gain:.47}))return;
 if(name==="dawn"&&mixer?.play("ui_confirm",{gain:.57}))return;
 // Blockout tones remain only for short alerts when the richer asset isn't applicable.
 if(({gate:1,build:1,stone:1,repair:1,heal:1})[name]&&typeof window!=="undefined"&&window.LastShelterAudio)return;
 try{
  const [from,to,duration]=CUES[name],t=audio.currentTime;
  const levels=mixer?.snapshot(),toneGain=.041*(levels?.master??1)*(levels?.effects??1);
  if(toneGain<=.001)return;
  const tone=audio.createOscillator(),gain=audio.createGain();
  tone.type="triangle";tone.frequency.setValueAtTime(from,t);tone.frequency.exponentialRampToValueAtTime(to,t+duration);
  gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(toneGain,t+.025);gain.gain.exponentialRampToValueAtTime(.001,t+duration);
  tone.connect(gain);gain.connect(audio.destination);tone.start(t);tone.stop(t+duration+.01);
 }catch(_){}
}
function readUpgrades(record){
 const {gun,...active}=record||{};
 return {...defaults.upgrades,...active,bench:active.bench??Math.max(0,Math.min(10,Math.trunc(Number(gun))||0))};
}
function readTotalKills(n){return Number.isSafeInteger(n)&&n>=0?Math.min(100000000,n):0;}
function preservedFireLevel(n){return Math.max(0,Math.min(10,Math.trunc(Number(n))||0))}
// Preserve the retired build’s one-time cargo recovery, and re-enable the truck quest.
function retireVehicleSave(record){
 const car=record.vehicle;
 if(!CAR||!car||typeof car!=="object"||Array.isArray(car))return record;
 if(car.retired===true){
  // v167 already returned its cargo to inventory. Restore access to the quest,
  // not its old ownership, cargo, or fuel, to avoid duplicating anything.
  record.vehicle=CAR.read(null,WW,HH);
  if(/^vehicle-/.test(record.waypoint??""))delete record.waypoint;
 }else record.vehicle=CAR.read(car,WW,HH);
 return record;
}
function load(){
 try{
  const fresh=localStorage.getItem(SAVEKEY),prev=fresh?null:(LEGACY?JSON.parse(localStorage.getItem(LEGACY)||"null"):null);
  if(fresh){const data=JSON.parse(fresh);const skills=SKILLS?.read(data.skills);return retireVehicleSave({...defaults,...data,totalKills:readTotalKills(data.totalKills),skills,fieldPouch:SKILLS?.pouch(data.fieldPouch,skills?.carry),crew:CREW?.read(data.crew)??data.crew,armory:readArmory(data),hunt:HUNT?.read(data.hunt)??data.hunt,forage:readForage(data.forage),stone:Number.isFinite(data.stone)?Math.max(0,Math.floor(data.stone)):0,upgrades:readUpgrades(data.upgrades),legacyFireLevel:preservedFireLevel(data.legacyFireLevel??data.upgrades?.gun)})}
  if(prev){
   const record=prev.stageOneConstruction,oldWalls=Array.isArray(record?.walls)?record.walls:[],oldTrees=Array.isArray(record?.trees)?record.trees:[];
   const upgrades=readUpgrades(prev.upgrades), builtLevels=Object.entries(upgrades).filter(([id])=>id!=="hq").reduce((a,[_,v])=>a+(Number(v)||0),0);
   return {...defaults,armory:readArmory(prev),wood:prev.wood??80,scrap:prev.scrap??55,med:prev.med??3,energy:prev.energy??100,
    energyDay:prev.energyDay??0,recyclingAt:prev.recyclingAt??0,sawmillAt:prev.sawmillAt??0,upgrades,legacyFireLevel:preservedFireLevel(prev.upgrades?.gun),playerXP:Math.max(0,(prev.bestKills||0)*6),
    accountXP:oldWalls.length*2+builtLevels*12,legacy:{walls:oldWalls,trees:oldTrees}};
  }
 }catch(_){}
 return structuredClone(defaults);
}
const accountNeed=l=>85*(l-1)+18*(l-1)*(l-2);
const playerNeed=l=>50*(l-1)+12*(l-1)*(l-2);
function xpLevel(xp,need){let n=1;while(n<50&&xp>=need(n+1))n++;return n}
const account=()=>xpLevel(save.accountXP,accountNeed);
const character=()=>xpLevel(save.playerXP,playerNeed);
const skillRank=id=>save.skills?.[id]||0;
const healthMaximum=(clinic=level("health"),rank=skillRank("health"))=>SKILLS?.health(clinic,character(),rank)??Math.min(200,100+12*clinic+(character()-1)*5);
const LAB_SURVIVOR_SPEED=190;
const playerSpeed=()=>LAB_SURVIVOR_SPEED*(SKILLS?.speedMult(skillRank("movement"))??1);
function syncSurvivorStats(g){
 if(!g||g.lab)return;
 const next=healthMaximum(),extra=Math.max(0,next-g.maxHealth);
 g.maxHealth=next;g.health=Math.min(next,g.health+extra);g.player.speed=playerSpeed();
}

const ringUnlock=[1,2,4];
const expansionCosts=[null,{w:0,s:12,stone:8,e:0},{w:0,s:24,stone:16,e:0}];
function gain(p,a){
 const prior=account(),old=character();
 save.playerXP+=p;save.accountXP+=a;
 const now=account(),next=character();
 if(game&&next>old)syncSurvivorStats(game);
 if(game&&now>prior){playSfx("eventLevelUp",{gain:.67});toast("الحساب وصل إلى المستوى "+now+" · راجع الفتح الجديد")}
 else if(game&&next>old){playSfx("eventLevelUp",{gain:.54});toast("الشخصية وصلت إلى المستوى "+next);}
}
function energy(){if(!save.energyDay||Date.now()-save.energyDay>=DAY){save.energy=100;save.energyDay=Date.now();persist()}return save.energy}
function capture(){
 const g=game;if(!g)return;
 const p=g.player,saveSpot=(g.fortVisit||g.fortHidden)&&FORT?{...p,...FORT.exit}:g.towerRide?.entry||p;
 save.base={layout:BASE_LAYOUT,ever:[...g.built],walls:g.barricades.filter(w=>w.hp>0).map(w=>({...w})),
  trees:Object.fromEntries(g.trees.filter(t=>t.cut).map(t=>[t.id,t.regrow])),
  treeGrove:captureTreeGrove(g),
  rocks:Object.fromEntries(g.rocks.filter(r=>r.cut).map(r=>[r.id,r.regrow])),
  mining:g.work?.target.kind==="rock"?{id:g.work.target.id,time:g.work.walk?(g.work.savedTime||0):g.work.time}:null,
  pendingWall:g.work&&["wall","reinforce","repair"].includes(g.work.target.kind)?{id:g.work.target.site||g.work.target.id,kind:g.work.target.kind,time:g.work.walk?(g.work.savedTime||0):g.work.time}:null,
  forageCooldowns:Object.fromEntries([...g.forage,...g.caches].filter(f=>f.nextAt>Date.now()).map(f=>[f.id,f.nextAt])),
  player:{x:saveSpot.x,y:saveSpot.y,dirX:p.dirX,dirY:p.dirY},health:g.health,packTime:g.packTime,packDelay:g.packDelay,packCursor:g.packCursor,
  phase:g.phase,elapsed:g.elapsed,kills:g.kills,spawn:g.spawn,spawnSerial:g.spawnSerial,nightRosterCursor:g.nightRosterCursor,leaderSpawned:!!g.leaderSpawned,storyWatch:g.storyWatch,raid:g.raid,assault:!!g.assault,defenseWatch:g.defenseWatch,
  construction:g.work&&!g.work.target.kind?{id:g.work.target.id,level:level(g.work.target.id),time:g.work.walk?(g.work.savedTime||0):g.work.time}:null,
  zombies:g.zombies.filter(z=>!z.dead).map(z=>({...z})),supplies:g.supplies.filter(outsideSupply).map(s=>({...s}))};
}
function wallet(){return COINS?.read(save.coins)??120}
function earnCoins(reason,night){
 if(!COINS||game?.lab)return 0;
 const amount=COINS.reward(reason,night);
 if(amount)save.coins=COINS.read(wallet()+amount);
 return amount;
}
function leaderboardStats(){
 if(game?.lab||game?.buildTrial||game?.photoStudio||arenaSave||constructionSave)return null;
 return {level:character(),kills:readTotalKills(save.totalKills),coins:wallet()};
}
function persist(){
 if(game?.driving&&!game.lab&&vehicleEnabled(game)){vehicleData().x=game.player.x;vehicleData().y=game.player.y;}
 if(window.LastShelterCloudSave?.restoring)return;
 if(PI_MODE&&!window.LastShelterPiLogin?.isVerified())return;
 if(window.LastShelterLegal&&!window.LastShelterLegal.ready())return;
 if(game?.lab||arenaSave||constructionSave)return;
 capture();
 try{localStorage.setItem(SAVEKEY,JSON.stringify(save));$("saveStatus").textContent="تم الحفظ";window.LastShelterCloudSave?.schedule();
  try{window.LastShelterLeaderboard?.schedule?.(leaderboardStats());}catch{/* ranking must never interrupt local saves */}
  return true}
 catch(_){$("saveStatus").textContent="تعذر الحفظ المحلي"}
}
function cleanPlayerName(value){
 return typeof value==="string"?Array.from(value.replace(/[\p{Cc}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu,"").trim()).slice(0,24).join(""):"";
}
window.LastShelterPlayerProfile=Object.freeze({
 get name(){return cleanPlayerName((arenaSave??constructionSave??save).playerName);},
 setName(value){
  if(arenaSave||constructionSave||game?.lab||window.LastShelterCloudSave?.restoring)return false;
  const name=cleanPlayerName(value),previous=save.playerName;
  if(typeof value!=="string"||value.trim()&&!name)return false;
  if(name)save.playerName=name;
  else delete save.playerName;
  if(persist())return true;
  if(previous===undefined)delete save.playerName;else save.playerName=previous;
  return false;
 }
});
function toast(msg,options){
 const el=$("toast");
 if(window.LastShelterNotices&&el.ownerDocument?.createElement){
  (toast.queue??=window.LastShelterNotices.create(el,{quiet:true})).push(msg,options);
  return;
 }
 el.textContent=msg;el.classList.add("show");clearTimeout(toast.tm);
 toast.tm=setTimeout(()=>{el.textContent="";el.classList.remove("show");},2600);
}
function show(id){toast.queue?.clear();keys={};resetPad();clearAttack();if(id!=="gameScreen")window.LastShelterGameAudio?.stop();window.LastShelterPlayHud?.reset();document.querySelectorAll(".screen").forEach(x=>x.classList.remove("active"));$(id).classList.add("active");document.body.classList.toggle("game-active",id==="gameScreen")}
function refreshHome(previewSafe=false){
 $("homeEnergy").textContent=previewSafe?save.energy:energy();$("homeWood").textContent=save.wood;$("homeScrap").textContent=save.scrap;$("homeMed").textContent=save.med;$("homeStone").textContent=save.stone;
 $("homeHQ").src=hqAsset(level("hq"));
 $("homeAccount").textContent=account();$("homeCharacter").textContent=character();$("homeNight").textContent=save.night;
}
const circleConfigs=[
 // Keep the 28 foundation IDs per ring stable; horizontal and side runs meet at the same corners.
 {i:4,j:2,dx:78,dy:98,bx:351,by:245},
 {i:4,j:2,dx:100,dy:128,bx:450,by:320},
 {i:4,j:2,dx:124,dy:154,bx:558,by:385}
];
const SHELTER_GATE_EXTENSION=50,SHELTER_GATE_PIER=22;
const dayPatrolZones=circleConfigs.map(({bx,by})=>({x:HOME_X,y:BASE_H/2,hw:bx,hh:by}));
function dayPatrolZone(){return dayPatrolZones[activePerimeter()];}
function allWallSites(){
 return circleConfigs.flatMap((f,ring)=>{
  const prefix=ring?"r"+ring+":":"", out=[];
  for(let i=-f.i;i<=f.i;i++)for(const side of [-1,1]){
   const gate=i===0&&side===1;
   // Borrow equal space from the two adjacent pieces, preserving their IDs and
   // the outer joint locations so previously built walls remain watertight.
   const neighbor=side===1&&Math.abs(i)===1;
   const x=HOME_X+i*f.dx+(neighbor?i*SHELTER_GATE_EXTENSION/2:0);
   const hw=f.dx/2+(gate?SHELTER_GATE_EXTENSION:neighbor?-SHELTER_GATE_EXTENSION/2:0);
   out.push({id:prefix+"h"+i+":"+side,kind:"wall",name:gate?"بوابة الملجأ":"قطعة سور",gate,ring,x,y:BASE_H/2+side*f.by,hw,hh:8});
  }
  for(let i=-f.j;i<=f.j;i++)for(const side of [-1,1]){
   out.push({id:prefix+"v"+i+":"+side,kind:"wall",name:"قطعة سور",ring,x:HOME_X+side*f.bx,y:BASE_H/2+i*f.dy,vertical:true,hw:8,hh:f.dy/2});
  }
  return out;
 });
}
function oldWallPosition(target,rev){
 const group=rev>=5
  ?[{dx:72,dy:90,bx:324,by:225},{dx:94,dy:116,bx:423,by:290},{dx:118,dy:146,bx:531,by:365}]
  :[{dx:56,dy:72,bx:252,by:180},{dx:74,dy:98,bx:333,by:245},{dx:92,dy:128,bx:414,by:320}];
 const site=target.site||target.id,m=/([hv])(-?\d+):(-?1)$/.exec(site||""),g=group[target.ring||0];
 if(!m||!g)return null;
 const i=Number(m[2]),side=Number(m[3]);
 return m[1]==="h"?{x:HOME_X+i*g.dx,y:BASE_H/2+side*g.by}:{x:HOME_X+side*g.bx,y:BASE_H/2+i*g.dy};
}
function starterLeft(g=game){return g.wallSites.filter(f=>f.ring===0&&!g.built.has(f.id)).length}
const WOOD_PER_TREE=14,TREE_RECOVERY=18*60_000;
const STONE_PER_ROCK=8, STONE_WALL_COST=8, STONE_WALL_HP=55, ROCK_RECOVERY=20*60_000;
const gateAnimations=new WeakMap(), GATE_MOTION_MS=360, REPAIR_HP=50, REPAIR_WOOD=3;
const wallHP=(b)=>145+20*level("wall")+35*level("mason")+(b?.reinforced?STONE_WALL_HP:0);
function openedRing(){return Math.max(0,Math.min(2,Math.trunc(save.expandedRings)||0))}
// The outermost completed ring is the one permanent perimeter. The next ring is
// visible while it is under construction, with the old perimeter protecting the camp.
function activePerimeter(){return ringFinished(2)?2:ringFinished(1)?1:0}
// Field loot uses the actual physical wall bounds, not the enlarged defense/return zone.
function inShelterLootZone(x,y,ring=activePerimeter(),margin=0){
 const {bx,by}=circleConfigs[ring];
 return Math.abs(x-HOME_X)<=bx+margin&&Math.abs(y-BASE_H/2)<=by+margin;
}
function outsideSupply(s){
 return !!s&&!s.dead&&Number.isFinite(s.x)&&Number.isFinite(s.y)&&s.life>0&&
  !inShelterLootZone(s.x,s.y,activePerimeter(),30);
}
function wallSitesForSave(){const active=activePerimeter(),opened=openedRing();return allWallSites().filter(f=>f.ring>=active&&f.ring<=opened)}
function retireInnerWalls(g){
 const active=activePerimeter();
 g.barricades=g.barricades.filter(b=>!b.site||b.ring>=active);
 g.wallSites=wallSitesForSave();
 g.selectedFoundation=null;g.selectedReinforcement=null;
}
function ringCount(r,g=game){return g.barricades.filter(b=>b.site&&b.ring===r&&b.hp>0).length}
function ringFinished(r){return (save.finishedRings||[]).includes(r)}
function starterIntact(g=game){return ringCount(0,g)===28}
function finishRing(r){
 if(r!==1&&r!==2)return;
 if(ringFinished(r)||ringCount(r)!==28)return;
 save.finishedRings=[...(save.finishedRings||[]),r];
 retireInnerWalls(game);
 game.supplies=game.supplies.filter(outsideSupply);playSfx("eventVictory",{gain:.59});
 toast(r===2&&FARM?"اكتمل السور الثالث · فُتحت المساحة الداخلية والحقول":"اكتمل السور الأكبر · أُزيل السور الداخلي وظهرت أماكن بناء جديدة");
 return true;
}
function migrateWallExpansion(base){
 if(save.wallLayoutRev===1)return;
 const ids=new Set([...(Array.isArray(base.ever)?base.ever:[]),...(Array.isArray(base.walls)?base.walls.map(b=>b.site):[])]);
 const sites=allWallSites();
 save.finishedRings=[1,2].filter(r=>sites.filter(w=>w.ring===r&&ids.has(w.id)).length===28);
 save.expandedRings=sites.reduce((r,w)=>ids.has(w.id)||base.pendingWall?.id===w.id?Math.max(r,w.ring):r,0);
 // Keep any already built facility or in-flight old job at its original plot.
 save.legacyPlots=Object.keys(expansionPlots).filter(id=>level(id)>0||base.construction?.id===id);
 save.wallLayoutRev=1;
}
function expansionIssue(r){
 if(!game||game.ended||game.work)return "أكمل العمل الجاري أولًا.";
 if(game.phase!=="day")return "التوسعة متاحة في النهار فقط.";
 if(r<1||r>2||r!==openedRing()+1)return "لا توجد توسعة أخرى الآن.";
 if(r===1&&!starterIntact())return "أكمل السور الأول أو أصلح القطع المهدّمة أولًا.";
 if(r>1&&!ringFinished(r-1))return "أكمل الحلقة السابقة أولًا.";
 if(account()<ringUnlock[r])return `تحتاج إلى مستوى الحساب ${ringUnlock[r]}.`;
 const price=expansionCosts[r];
 if(save.scrap<price.s||save.stone<price.stone)return "تحتاج إلى مزيد من الخردة والحجر.";
 return "";
}
function approveExpansion(r){
 if(!game?.paused||expansionIssue(r))return false;
 const price=expansionCosts[r];
 save.scrap-=price.s;save.stone-=price.stone;save.expandedRings=r;
 game.wallSites=wallSitesForSave();persist();refreshHud();resumeGame();
 toast(`ظهرت مخططات الحلقة ${r+1} · ابنِ القطع لإكمال التوسعة`);
 return true;
}
function showWallExpansion(){
 if(!game||game.ended||game.work)return;
 if(!game.paused){game.paused=true;keys={};cancelAnimationFrame(raf)}
 const opened=openedRing(),next=opened+1;
 const active=activePerimeter(),stage=active+1,issue=next<=2?expansionIssue(next):"";
 const rows=[0,1,2].map(r=>{
  const count=ringCount(r),names=r?Object.entries(expansionPlots).filter(([,p])=>p.ring===r).map(([id])=>buildings.find(f=>f.id===id).name).concat(r===2&&FARM?["حقول الملجأ"]:[]).join("، "):"المنشآت الأساسية";
  const label=r<active?"استُبدل بالسور الأكبر":r>opened?`مغلق · حساب ${ringUnlock[r]}`:r===active?`السور الحالي · ${count} / 28`:`قيد البناء · ${count} / 28`;
  return `<li>${glyph(r>opened?"lock":"wall")}<span><b>الحلقة ${r+1} · ${label}</b><small>${names}</small></span></li>`;
 }).join("");
 const price=expansionCosts[next];
 showModal(`<div class="building-panel facility-sheet">
  <header class="facility-header"><div><h2 class="facility-title">${glyph("wall")} ترقية السور</h2><p>يحميك السور الحالي أثناء التوسعة. عند اكتمال السور الأكبر، يُزال القديم وتُستعمل مساحته للبناء.</p></div><b class="facility-level">الملجأ ${stage} / 3</b></header>
  <div class="bag-body"><div class="facility-roster"><ul>${rows}</ul></div></div>
  <footer class="facility-footer">
   ${price?`<p>فتح الحلقة ${next+1}: ${costBadge("scrap",price.s,"خردة")} ${costBadge("stone",price.stone,"حجر")}. بعدها تبني قطع الحلقة تدريجيًا.</p>`:""}
   ${issue?`<p class="building-note">${issue}</p>`:""}
   <div class="building-actions">
    ${price?`<button class="primary" id="commitExpansion" ${issue?"disabled":""}>${glyph("upgrade")} توسعة السور</button>`:""}
    <button class="secondary" id="closeExpansion">${glyph("close")} إغلاق</button>
   </div>
  </footer></div>`);
 $("closeExpansion").onclick=resumeGame;
 const button=$("commitExpansion");if(button)button.onclick=()=>approveExpansion(next);
}
function goalText(){
 if(starterLeft())return `ابنِ السور الأول: ${28-starterLeft()} / 28`;
 for(let r=1;r<=openedRing();r++)if(!ringFinished(r))return `أكمل الحلقة ${r+1}: ${ringCount(r)} / 28`;
 const next=openedRing()+1;
 if(next<=2&&!expansionIssue(next))return "توسعة جديدة جاهزة من زر ترقية السور";
 return "جهّز الملجأ ثم ابدأ الليل";
}
function progressPanel(){
 if(game?.work||game?.paused)return;
 if(game){game.paused=true;keys={};cancelAnimationFrame(raf)}
 const c=character(),a=account();
 const progress=(xp,l,need)=>l>=50?"أقصى مستوى":`${xp-need(l)} / ${need(l+1)-need(l)} خبرة للمستوى التالي`;
 const roster=buildings.map(f=>{
  const l=level(f.id),status=l?`المستوى ${l}`:unlockedBuilding(f)?"جاهز للبناء":(expansionPlots[f.id]&&!ringFinished(expansionPlots[f.id].ring))?`يتطلب إكمال الحلقة ${expansionPlots[f.id].ring+1}`:`يفتح عند مستوى الحساب ${f.unlock}`;
  return `<li>${glyph(f.icon)}<span><b>${f.name}</b><small>${status}</small></span>${!unlockedBuilding(f)?glyph("lock","roster-lock"):""}</li>`;
 }).join("");
 showModal(`<div class="building-panel">
  <h2>تقدّم الملجأ</h2><p>الحفظ محلي على هذا المتصفح</p>
  <div class="building-levels"><section><b>الشخصية · لفل ${c}</b><p>${progress(save.playerXP,c,playerNeed)}</p><p>من القتال وجمع الموارد والعمل. تكسب نقطة مهارة مع كل مستوى جديد، والصحة لا تتجاوز 200.</p></section>
  <section><b>الحساب · لفل ${a}</b><p>${progress(save.accountXP,a,accountNeed)}</p><p>من البناء الأول والترقيات والنجاة. تُفتح التوسعات من زر ترقية السور عند المستوى 2 و4.</p></section></div>
  <p>مستوى السور الحالي: ${activePerimeter()+1} / 3 · الليلة التالية: ${save.night}</p>
  <details class="facility-roster"><summary>${glyph("book")} دليل أول ليلة</summary>
   <ol class="shelter-help"><li>اضغط على أساس السور ثم «بناء». الشخصية تختار موضع العمل تلقائيًا.</li>
   <li>إذا نقص الخشب، اقطع شجرة خارج السور. اضغط على صخرة لاستخراج الحجر للتدعيم الاختياري.</li>
   <li>حاول إكمال السور الأول قبل الظلام. عند الفجر اضغط على قطعة متضررة واختر «إصلاح»، أو أعد بناء القطع المهدّمة.</li></ol>
  </details>
  <details class="facility-roster"><summary>${glyph("hq-mark")} منشآت الملجأ</summary><ul>${roster}</ul></details>
  <div class="building-actions">${game?`<button class="primary" id="openExpansion">${glyph("wall")} ترقية السور</button>`:""}${SKILLS&&(!game?.buildTrial||game.photoStudio)?`<button type="button" class="primary" id="openSkills">${glyph("character")} مهارات الناجي</button>`:""}<button class="secondary" id="closeProgress">${glyph("close")}إغلاق</button></div>
 </div>`);
 $("closeProgress").onclick=resumeGame;
 if($("openSkills"))$("openSkills").onclick=showSurvivorSkills;
 const upgrade=$("openExpansion");if(upgrade)upgrade.onclick=showWallExpansion;
}
function showSurvivorSkills(onBack){
 const back=typeof onBack==="function"?onBack:null;
 if(!SKILLS||game?.lab||game?.buildTrial&&!game.photoStudio||game?.work||window.LastShelterLegal&&!window.LastShelterLegal.ready())return;
 const c=character(),ranks=SKILLS.read(save.skills),points=SKILLS.points(ranks,c);
 const cargo=SKILLS.pouch(save.fieldPouch,ranks.carry),carried=cargo.wood+cargo.scrap+cargo.stone;
 const details={health:healthMaximum()+" / 200",movement:"+"+(ranks.movement*2.5)+"%",gather:"−"+(ranks.gather*5)+"%",
  carry:carried+" / "+SKILLS.carryLimit(ranks.carry),stamina:SKILLS.staminaSeconds(ranks.stamina).toFixed(1)+" "+worldText("ثانية")};
 showModal(`<section class="building-panel facility-sheet survivor-skills" aria-labelledby="skillsTitle">
  <header class="facility-header"><div class="survivor-skills-identity"><span class="survivor-skills-portrait"><img src="assets/survivor-v150/portrait-v151.webp" alt="" decoding="async"></span><div><h2 class="facility-title" id="skillsTitle" tabindex="-1">${glyph("character")} مهارات الناجي</h2><p>نقطة مهارة لكل مستوى جديد للشخصية. لا تُشترى النقاط بالعملات.</p></div></div><b class="facility-level"><bdi id="skillsPoints">${points}</bdi> نقاط متاحة</b></header>
  <div class="bag-body skills-body" id="skillsBody" tabindex="0">
   <ul>${SKILLS.list.map(q=>{
    const cap=ranks[q.id]>=SKILLS.rankMax||q.id==="health"&&healthMaximum()>=200;
    return `<li><img src="assets/ui/icons/${q.icon}" alt="" class="ui-glyph"><div><b>${q.name}</b><p>${q.info}</p><bdi>${details[q.id]}</bdi></div>
     <div class="skill-up"><bdi>${ranks[q.id]} / ${SKILLS.rankMax}</bdi><button type="button" class="secondary" id="skill-${q.id}" ${cap||!points?"disabled":""}>${cap?"الحد الأقصى":"ترقية"}</button></div></li>`;
   }).join("")}</ul>
  </div>
  <footer class="facility-footer"><div class="building-actions"><button class="primary" type="button" id="skillsClose">${back?"العودة إلى فريق الملجأ":"إغلاق"}</button></div></footer></section>`);
 attachFarmScroll($("skillsBody"),true);
 for(const q of SKILLS.list)$("skill-"+q.id).onclick=()=>{
  if(game&&(!game.paused||game.lab||game.buildTrial))return;
  const trained=SKILLS.train(save.skills,q.id,character(),level("health"));if(!trained)return;
  save.skills=trained;playSfx("eventRank",{gain:.52});syncSurvivorStats(game);persist();if(game)refreshHud();
  showSurvivorSkills(back);const again=$("skill-"+q.id);(again?.disabled?$("skillsClose"):again)?.focus();
 };
 $("skillsClose").onclick=back||resumeGame;
}
const PERKS=typeof window!=="undefined"?window.LastShelterFacilityPerks:null;
const EMPTY_PERKS=Object.freeze({});
const perks=(id,l=level(id))=>PERKS?.effects(id,l)??EMPTY_PERKS;
const FACILITY_VIZ=typeof window!=="undefined"?window.LastShelterFacilityVisuals:null;
const buildings=[
 {id:"hq",hw:90,hh:42,unlock:1,name:"المقر الرئيسي",role:"قلب الملجأ",icon:"hq-mark",color:"#edc484",dx:0,dy:-80,wood:17,scrap:8,max:20},
 {id:"bench",hw:64,hh:28,unlock:1,name:"ورشة العمل",role:"صناعة المواد وتفكيك قطع الغيار",icon:"bench",color:"#d4a756",dx:-241,dy:-10,wood:25,scrap:35,max:10},
 {id:"health",hw:63,hh:28,unlock:1,name:"العيادة",role:"تقوية الصحة والعلاج",icon:"clinic",color:"#c5837b",dx:245,dy:-15,wood:15,scrap:15,max:8},
 {id:"scavenger",hw:76,hh:33,unlock:1,name:"مخزن الموارد",role:"زيادة ما يعود به اللاعب من الموارد",icon:"warehouse",color:"#8bbb73",dx:235,dy:159,wood:30,scrap:25,max:10},
 {id:"workshop",hw:65,hh:29,unlock:2,name:"ورشة التدوير",role:"إنتاج الخشب والخردة داخل الملجأ",icon:"recycle",color:"#75b09c",dx:-347,dy:172,wood:20,scrap:12,max:5},
 {id:"sentinel",hw:33,hh:26,unlock:2,name:"برج المراقبة",role:"إصابة الزومبي القريبين تلقائيًا أثناء الموجة",icon:"tower",color:"#85a5d3",dx:390,dy:-153,wood:30,scrap:20,max:5},
 {id:"sentinel-2",hw:33,hh:26,unlock:5,name:"برج الحراسة الغربي",role:"يراقب الجانب الغربي ويعمل بالتوازي مع برج المراقبة الأول",icon:"tower",color:"#a3b4d7",dx:-475,dy:-167,wood:44,scrap:28,max:5},
 {id:"sawmill",hw:71,hh:31,unlock:3,name:"المنشرة",role:"تجهيز دفعات خشب أكبر لبناء الأسوار",icon:"sawmill",color:"#c8a179",dx:441,dy:297,wood:42,scrap:30,max:5},
 {id:"mason",hw:57,hh:31,unlock:4,name:"ورشة التحصين",role:"تقوية السور الحالي وأي قطعة تُبنى بعده",icon:"mason",color:"#acafc8",dx:-465,dy:51,wood:55,scrap:35,max:5},
 {id:"cistern",hw:50,hh:23,unlock:2,name:"خزان المياه",role:"يسرّع نمو المحاصيل التي تُروى بعد بنائه",icon:"water",color:"#8cbbca",dx:-355,dy:-198,wood:28,scrap:12,max:3},
 {id:"restaurant",hw:100,hh:38,unlock:4,name:"المطعم",role:"يطبخ محاصيل الحقول ويفتح زراعات ووصفات جديدة مع كل ترقية",icon:"restaurant",color:"#e5b16b",dx:-130,dy:159,wood:26,scrap:12,max:20},
 {id:"produce-store",hw:58,hh:28,unlock:4,name:"مخزن المحاصيل",role:"يزيد كمية المحصول عند الحصاد",icon:"warehouse",color:"#aace81",dx:251,dy:313,wood:37,scrap:14,max:3}
].map(f=>({...f,x:HOME_X+f.dx,y:BASE_H/2+f.dy}));
const expansionPlots=Object.freeze({
 workshop:{ring:1},sentinel:{ring:1}, "sentinel-2":{ring:2},
 sawmill:{ring:2},mason:{ring:2},cistern:{ring:1},restaurant:{ring:2},"produce-store":{ring:2}
});
function effectivePlot(f){
 const plot=expansionPlots[f.id];
 if(!plot)return f;
 return {...f,...plot};
}
function unlockedBuilding(f){
 const plot=expansionPlots[f.id];
 if(f.id==="restaurant"&&(!KITCHEN||!FARM))return false;
 return level(f.id)>0||!!save.legacyPlots?.includes(f.id)||(account()>=f.unlock&&(!plot||ringFinished(plot.ring)));
}
function facilities(){return buildings.filter(unlockedBuilding).map(effectivePlot)}
function requiredLevel(f){return f.id==="restaurant"?f.unlock+Math.floor(level(f.id)/3):f.id==="hq"?1+Math.floor(level("hq")/2):f.unlock+level(f.id)}
function level(id){return id==="restaurant"?KITCHEN?.level(save.upgrades.restaurant)||0:id==="hq"?Math.min(20,Math.max(1,Math.trunc(Number(save.upgrades.hq))||1)):save.upgrades[id]||0}
const shotDelay=l=>Math.max(.18,.48-l*.025);
const benchBonus=l=>Math.min(4,Math.ceil(l/3));
const medHeal=l=>45+Math.max(0,l-1)*5;
const pickupBonus=l=>perks("scavenger",l).supplyCrateExtra??Math.floor(l/2);
const repairPower=()=>REPAIR_HP+(perks("mason").repairHp||0);
const farmBoostLevel=id=>Math.max(0,Math.min(3,Math.trunc(level(id))||0));
const farmBoosts=()=>({speedLevel:farmBoostLevel("cistern"),extraYield:farmBoostLevel("produce-store"),restaurantLevel:level("restaurant")});
const SUPPLY_INTERVAL_MS=4*60_000;
const facilitySupply=Object.freeze({
 workshop:{key:"recyclingAt",yield:l=>({wood:8+4*l,scrap:1+l})},
 sawmill:{key:"sawmillAt",yield:l=>({wood:18+7*l,scrap:0})},
});
const supplyTimeLeft=(source,now=Date.now())=>{
 const at=save[source.key];
 return Number.isFinite(at)?Math.max(0,Math.ceil((at-now)/1000)):0;
};
let supplyTicker=0;
function stopSupplyTicker(){if(supplyTicker){clearInterval(supplyTicker);supplyTicker=0}}
const patrol=l=>({range:155+20*l,damage:5+4*l,interval:Math.max(.65,1.65-l*.15),targets:l>=3?2:1});
function basicBenefits(id,l){
 if(!l)return ["لم يُبنَ بعد"];
 switch(id){
  case "hq":return [`مظهر المقر · المستوى ${l} من 20`,"تبقى مساحة الأساس ثابتة عند الترقية"];
  case "bench":return [`وحدات إضافية لكل وصفة خردة أو حجر: ${benchBonus(l)}`,"صناعة القماش والإسعاف وتفكيك المواد من نافذة الورشة"];
  case "health":return [`أقصى صحة: ${healthMaximum(l)} / 200`,`العلاج من كل حقيبة: ${medHeal(l)} صحة`,"حقيبة إسعاف إضافية عند إكمال هذا المستوى"];
  case "scavenger":return [`مكافأة النجاة من الليل: +${8*l}%`,pickupBonus(l)?`صناديق الموارد: +${pickupBonus(l)} لكل صندوق`:"المستوى 2 يزيد غلة صناديق الموارد"];
  case "workshop":{const q=facilitySupply.workshop.yield(l);return [`كل دفعة: ${q.wood} خشب و${q.scrap} خردة`,"دفعة واحدة كل 4 دقائق"]}
  case "sentinel":case "sentinel-2":{let q=patrol(l);return [`ضرر ${q.damage} لكل هدف كل ${q.interval.toFixed(2)} ث، ضمن مدى ${q.range}`,q.targets===2?"يصيب هدفين في كل ضربة":"يصيب هدفًا واحدًا؛ المستوى 3 يفتح الهدف الثاني"]}
  case "sawmill":{const q=facilitySupply.sawmill.yield(l);return [`دفعة من ${q.wood} خشب`,"دفعة واحدة كل 4 دقائق"]}
  case "mason":return [`+${35*l} متانة لكل قطعة سور، قديمة أو جديدة`];
  case "cistern":return [`مدة نمو أقصر بـ ${l*10}٪ للزراعات التي تُروى بعد بناء الخزان`,"تظهر الحقول بعد اكتمال السور الثالث"];
  case "restaurant":return [`وصفات الطبخ المفتوحة: ${KITCHEN.recipes.filter(r=>r.unlock<=l).length} / 20`,...FARM.crops.filter(c=>c.unlock===l).map(c=>`تفتح زراعة ${c.name}`),...KITCHEN.recipes.filter(r=>r.unlock===l).map(r=>`وصفة جديدة: ${r.name}`)];
  case "produce-store":return [`+${l} وحدة من المحصول لكل حقل عند الحصاد`];
  default:return [];
 }
}
function benefits(id,l){return [...basicBenefits(id,l),...(PERKS?.lines(id,l)||[])]}
function facilityCondition(id){return save.conditions?.[id]??100;}
function allowedFacility(id){return facilityCondition(id)>0;}
function repairFacility(f){
 if(!game?.paused||game.phase!=="day"||!level(f.id)||interactionDistance(f)>55||facilityCondition(f.id)>=100)return false;
 const loss=100-facilityCondition(f.id),w=2+Math.ceil(loss/13),s=1+Math.ceil(loss/22);
 if(save.wood<w||save.scrap<s)return false;
 save.wood-=w;save.scrap-=s;delete save.conditions[f.id];
 playSfx("repair",{gain:.7});persist();refreshHud();resumeGame();
 toast("أُصلح "+f.name+" وعاد إلى كامل المتانة");missionEvent({type:"repair",facility:f.id,amount:1});return true;
}
function sites(){return [...facilities(),...game.trees.filter(t=>!t.cut),...game.rocks.filter(r=>!r.cut),...game.wallSites.filter(t=>!game.barricades.some(b=>b.site===t.id))]}
function rect(b){return {x:b.x,y:b.y,hw:b.hw??(b.vertical?8:18),hh:b.hh??(b.vertical?20:8),wall:b}}
function shelterWallSolids(b){
 const r=rect(b);
 if(!b.gate||!b.open)return [r];
 if(!b.site||b.vertical)return [];
 // Keep the two visible stone piers solid when the leaves swing clear.
 const hw=SHELTER_GATE_PIER/2;
 return [-1,1].map(side=>({...r,x:r.x+side*(r.hw-hw),hw,gateJamb:true}));
}
const frontierCollisionCache=new WeakMap();
function frontierSolids(p,radius=390){
 if(!FRONT||!p||FRONT.oldDistance(p.x+radius,p.y+radius)<0)return [];
 const s=LAND?.propMargin?(PONDS&&p.x>6500&&p.x<8710&&p.y>4020&&p.y<6790?440:RIVER&&p.x>22400&&p.x<25800&&p.y>2370&&p.y<5070?480:p.x>29100&&p.x<33700&&p.y>10800&&p.y<14000?670:p.x>23100&&p.x<27000&&p.y>4400&&p.y<8500?630:p.x>38000&&p.x<41000&&p.y>24900&&p.y<27200?440:p.x>10200&&p.x<13500&&p.y>4450&&p.y<6900?640:p.x>3550&&p.x<5450&&p.y>4650&&p.y<6600?240:0):0;
 return FRONT.visible("props",p.x-radius-s,p.y-radius-s,2*(radius+s),2*(radius+s)).flatMap(old=>{
  let row=LAND?.propMargin?.(old)||old;
  row=RIVER?.margin?.(row)||row;row=PONDS?.margin?.(row)||row;
  if(Math.abs(row[1]-p.x)>radius+100||Math.abs(row[2]-p.y)>radius+125||LAND?.lakeSceneryClear?.(row)===false||MARSH?.allowProp(row)===false||LAND?.railSceneryClear?.(row)===false||FORT?.clears(row)===false)return [];
  let hit=frontierCollisionCache.get(row);if(!hit){hit=landmarkHitboxes(row);frontierCollisionCache.set(row,hit);}return hit;
 });
}
function solids(focus=game?.player){if(game?.lab)return game.lab.obstacles;return [...facilities().filter(f=>level(f.id)>0||(game.work?.target.id===f.id&&!game.work.walk)),...game.trees.filter(t=>!t.cut).map(treeFootprint),...game.rocks.filter(r=>!r.cut),...game.barricades.flatMap(shelterWallSolids),...landmarkSolids,...(HUNT?[HUNT.obstacle]:[]),...frontierSolids(focus),...parkedVehicleObstacle(game),...(LAND?.solids(focus,390)||[]),...(RIVER?.solids(focus,390)||[]),...(PONDS?.solids(focus,390)||[]),...(MARSH?.solids(focus,390)||[]),...(REGIONS?.solids(focus)||[]),...(!game?.buildTrial?FORT?.solids(focus===game?.player&&!game?.driving,(game?.fortGateSlide||0)>.9,focus)||[]:[])]}
function hits(x,y,r,b){let dx=Math.max(Math.abs(x-b.x)-b.hw,0),dy=Math.max(Math.abs(y-b.y)-b.hh,0);return dx*dx+dy*dy<r*r}
function moveBody(p,dx,dy,obs=solids(p)){const bounds=game?.lab?.bounds;
 const drive=!!(CAR&&game?.driving&&p===game.player&&!game.vehicleLab);
 const hit=(x,y,b)=>drive?(Math.max(Math.abs(x-b.x)-b.hw,0)/(CAR.DISPLAY_WIDTH/2-5))**2+(Math.max(Math.abs(y-b.y)-b.hh,0)/p.r)**2<1:hits(x,y,p.r,b);
 let x=Math.max((bounds?.left||0)+p.r,Math.min((bounds?.right||WW)-p.r,p.x+dx)),y=Math.max((bounds?.top||0)+p.r,Math.min((bounds?.bottom||HH)-p.r,p.y+dy));const bx=dx&&obs.find(b=>hit(x,p.y,b));if(!bx)p.x=x;
 const by=dy&&obs.find(b=>hit(p.x,y,b));if(!by)p.y=y;
 if(!bounds&&p===game?.player&&(bx?.lake==="fog"||by?.lake==="fog")){
  const now=performance.now();
  if(game.lakeHintUntil==null||now>=game.lakeHintUntil){game.lakeHintUntil=now+4200;toast("الضباب كثيف هنا، ارجع إلى الضفة الآمنة.");}
 }
}
// Move an overlapping body clear of the gate plane without carrying it to the other side.
function clearGateBody(p,b,obs,sideHint=1){
 if(!hits(p.x,p.y,p.r,b))return true;
 const v=b.hw<b.hh,axis=v?"x":"y",along=v?"y":"x";
 const side=Math.sign(p[axis]-b[axis])||sideHint,thick=v?b.hw:b.hh;
 for(const extra of [0,8,18,34,56,86,126])for(const offset of [0,-8,8,-18,18,-34,34,-52,52]){
  const across=b[axis]+side*(thick+p.r+3+extra);
  const tangent=p[along]+offset;
  const x=v?across:tangent,y=v?tangent:across;
  if(x<p.r||x>WW-p.r||y<p.r||y>HH-p.r||hits(x,y,p.r,b)||obs.some(q=>hits(x,y,p.r,q)))continue;
  p.x=x;p.y=y;return true;
 }
 return false;
}
function gateDistance(b){return interactionDistance({...b,kind:"wall"})}
function gateNear(){return game.barricades.filter(b=>b.gate&&gateDistance(b)<=55).sort((a,b)=>gateDistance(a)-gateDistance(b)||distanceTo(a)-distanceTo(b))[0]}
function selectedFoundation(){
 const id=game.selectedFoundation;
 if(!id)return null;
 const site=game.wallSites.find(f=>f.id===id);
 if(!site||interactionDistance(site)>AUTO_APPROACH||game.barricades.some(b=>b.site===id)){game.selectedFoundation=null;return null}
 return site;
}
function reinforceTarget(b){
 return {...b,kind:"reinforce",name:b.reinforced?"سور مدعّم بالحجر":"قطعة سور",d:interactionDistance({...b,kind:"wall"})};
}
function nearby(){
 const gate=gateNear(),gateAction=gate?{...gate,kind:"gate",name:"بوابة الملجأ",d:gateDistance(gate)}:null;
 if(game.driving)return gateAction;
 const selected=selectedFoundation();if(selected)return {...selected,d:interactionDistance(selected)};
 const selectedWall=game.barricades.find(b=>b.site===game.selectedReinforcement&&b.site);
 if(selectedWall&&interactionDistance({...selectedWall,kind:"wall"})<=AUTO_APPROACH){
  if(selectedWall.gate)return {...selectedWall,kind:"gate",name:"بوابة الملجأ",d:interactionDistance({...selectedWall,kind:"wall"})};
  return reinforceTarget(selectedWall);
 }
 game.selectedReinforcement=null;
 if(gateAction)return gateAction;
 const eligibleWalls=save.stone>=STONE_WALL_COST?game.barricades.filter(b=>b.site&&!b.gate&&!b.reinforced).map(reinforceTarget).filter(t=>t.d<=42):[];
 const nearest=eligibleWalls.sort((a,b)=>a.d-b.d)[0];
 if(nearest)return nearest;
 return sites().map(u=>({...u,d:interactionDistance(u)})).sort((a,b)=>a.d-b.d)[0]}
function findRepairTarget(u){
 if(!u||!u.site||interactionDistance({...u,kind:"wall"})>AUTO_APPROACH)return null;
 const b=game.barricades.find(b=>b.site===u.site&&b.hp>0&&wallHP(b)-b.hp>=1);
 return b?{...b,kind:"repair",name:b.gate?"إصلاح البوابة":"إصلاح السور"}:null;
}
// An exhausted player can still finish the first palisade, but cannot
// spend that work allowance on upgrades, repairs or later rings.
function starterWorkEnergy(u,normal){
 if(!game||game.lab||game.buildTrial)return normal;
 const starterWall=u.kind==="wall"&&u.ring===0&&!game.built.has(u.id);
 const essentialWood=u.kind==="tree"&&save.wood<starterLeft()*5;
 return starterWall||essentialWood?Math.min(normal,Math.max(0,energy())):normal;
}
function cost(u){
 if(u.kind==="repair")return {w:REPAIR_WOOD,s:0,e:1};
 if(u.kind==="rock")return {w:0,s:0,e:2};
 if(u.kind==="reinforce")return {w:0,s:0,e:0,stone:STONE_WALL_COST};
 if(u.kind)return u.kind==="tree"?{w:0,s:0,e:starterWorkEnergy(u,3)}:{w:Math.max(1,5+(u.ring||0)-(perks("sawmill").wallWoodDiscount||0)),s:0,e:starterWorkEnergy(u,2+Math.floor((u.ring||0)/2))};
 const l=level(u.id), factor=1+l*.65+l*l*.12;
 const reduced=e=>Math.max(1,e-(perks("hq").buildingEnergyDiscount||0));
 if(u.id==="hq")return {w:12+5*l,s:5+3*l,e:reduced(3+Math.floor(l/3))};
 if(u.id==="restaurant")return {w:26+6*l,s:12+3*l,e:reduced(5+Math.floor(l/2))};
 return {w:Math.ceil(u.wood*factor),s:Math.ceil(u.scrap*factor),e:reduced(5+2*l)};
}
function distanceTo(u){return Math.hypot(game.player.x-u.x,game.player.y-u.y)}
function interactionDistance(u){
 if(u.kind&&!["wall","rock","reinforce","repair"].includes(u.kind))return distanceTo(u);
 const p=game.player;
 // Retain the old reach for small targets, measure larger ones from the actual foundation.
 return Math.hypot(Math.max(0,Math.abs(p.x-u.x)-u.hw),Math.max(0,Math.abs(p.y-u.y)-u.hh))+20;
}
const facilityBuildArea={bench:580,health:494,scavenger:720,workshop:667,sentinel:437,sawmill:725,mason:754,cistern:442,restaurant:1488,"produce-store":704};
function workDuration(u){
 const gather=SKILLS?.gatherMult(skillRank("gather"))??1;
 if(u.kind==="rock")return 2.5*gather;
 if(u.kind==="reinforce"||u.kind==="repair")return 2.5;
 if(u.kind==="tree")return 3*gather;
 if(u.kind==="wall")return 3+(u.ring||0);
 return u.id==="hq"?11+2*level("hq"):Math.round(4+(facilityBuildArea[u.id]??800)/115+level(u.id)*1.8);
}
function prepBudget(c){
 const remaining=starterLeft();
 if(!remaining)return true;
 const neededTrees=Math.ceil(Math.max(0,remaining*5-save.wood+c.w)/WOOD_PER_TREE);
 return neededTrees<=game.trees.filter(t=>!t.cut).length&&energy()-c.e>=remaining*2+neededTrees*3;
}
function canPay(c){return save.wood>=c.w&&save.scrap>=c.s&&save.stone>=(c.stone||0)&&energy()>=c.e}
function planFoundationApproach(u,p){
 const t=u.kind==="wall"?rect(u):u,reach=p.r+2.5;
 const xs=[Math.max(t.x-t.hw+2,Math.min(t.x+t.hw-2,p.x)),t.x,t.x-t.hw*.65,t.x+t.hw*.65];
 const ys=[Math.max(t.y-t.hh+2,Math.min(t.y+t.hh-2,p.y)),t.y,t.y-t.hh*.65,t.y+t.hh*.65];
 const choices=[];
 for(const side of [-1,1]){
  for(const x of xs)choices.push({x,y:t.y+side*(t.hh+reach),contact:{x,y:t.y+side*(t.hh-.75)}});
  for(const y of ys)choices.push({x:t.x+side*(t.hw+reach),y,contact:{x:t.x+side*(t.hw-.75),y}});
 }
 // The unbuilt site has no physical obstruction. A player already overlapping it can step straight out.
 const mayExit=u.kind==="wall"&&hits(p.x,p.y,p.r,t);
 const obstacles=solids();if(u.kind==="wall"&&!mayExit)obstacles.push(t);
 choices.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
 return planWorkRoute(p,choices,obstacles,u.kind==="wall"?t:null);
}
function planMiningApproach(r,p){
 // The hand-held chopping frames face sideways. Place the player beside the rock before striking.
 const choices=[];
 for(const side of [-1,1])for(const offset of [-5,-9,-1]){
  const x=r.x+side*(r.hw+p.r+1.75),y=r.y+offset;
  choices.push({x,y,contact:{x:r.x+side*(r.hw-.75),y:y+6}});
 }
 choices.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
 return planWorkRoute(p,choices,solids(),r)||planFoundationApproach(r,p);
}
function planFrontApproach(f,p){
 // The artwork faces south. Walk to that edge even when starting beside or behind it.
 const reach=p.r+1.75,y=f.y+f.hh+reach;
 const goals=[0,-.34,.34,-.7,.7].map(off=>{
  const x=f.x+f.hw*off;
  return {x,y,contact:{x,y:f.y+f.hh-.75}};
 });
 const alreadyInside=!level(f.id)&&hits(p.x,p.y,p.r,f);
 return planWorkRoute(p,goals,[...solids(),...(!level(f.id)&&!alreadyInside?[f]:[])]);
}
function planWorkRoute(p,goals,obstacles,clearOf=null){
 const margin=96,minX=Math.min(p.x,...goals.map(q=>q.x))-margin,maxX=Math.max(p.x,...goals.map(q=>q.x))+margin;
 const minY=Math.min(p.y,...goals.map(q=>q.y))-margin,maxY=Math.max(p.y,...goals.map(q=>q.y))+margin;
 const blocks=obstacles.filter(b=>
  b.x+b.hw+p.r>minX&&b.x-b.hw-p.r<maxX&&b.y+b.hh+p.r>minY&&b.y-b.hh-p.r<maxY);
 const free=(x,y,obs=blocks)=>x>=p.r&&x<=WW-p.r&&y>=p.r&&y<=HH-p.r&&!obs.some(b=>hits(x,y,p.r,b));
 const targets=goals.filter(g=>free(g.x,g.y)&&(!clearOf||!hits(g.x,g.y,p.r,clearOf)));
 if(!targets.length)return null;
 const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const clear=(a,b)=>{
  const minX=Math.min(a.x,b.x)-p.r,maxX=Math.max(a.x,b.x)+p.r;
  const minY=Math.min(a.y,b.y)-p.r,maxY=Math.max(a.y,b.y)+p.r;
  const nearby=blocks.filter(q=>q.x+q.hw>minX&&q.x-q.hw<maxX&&q.y+q.hh>minY&&q.y-q.hh<maxY);
  const steps=Math.ceil(length(a,b)/2);
  for(let i=1;i<=steps;i++){
   const t=i/steps;
   if(!free(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,nearby))return false;
  }
  return true;
 };
 const here=targets.find(g=>length(p,g)<.5);
 if(here)return {goal:here,route:[here]};
 const straight=targets.find(g=>clear(p,g));
 if(straight)return {goal:straight,route:[straight]};
 // A compact visibility graph routes around solid corners without walking through the building.
 const start={x:p.x,y:p.y},nodes=[start,...targets],nGoals=nodes.length;
 for(const b of blocks)for(const sx of [-1,1])for(const sy of [-1,1]){
  const x=b.x+sx*(b.hw+p.r+1.1),y=b.y+sy*(b.hh+p.r+1.1);
  if(free(x,y))nodes.push({x,y});
 }
 const dist=nodes.map(()=>Infinity),prev=nodes.map(()=>-1),done=new Set();dist[0]=0;
 while(done.size<nodes.length){
  let at=-1,best=Infinity;
  for(let i=0;i<nodes.length;i++)if(!done.has(i)&&dist[i]<best){at=i;best=dist[i]}
  if(at<0)break;
  if(at>0&&at<nGoals){
   const route=[];for(let i=at;i>0;i=prev[i])route.unshift(nodes[i]);
   return {goal:nodes[at],route};
  }
  done.add(at);
  for(let i=1;i<nodes.length;i++){
   const total=best+length(nodes[at],nodes[i]);
   if(!done.has(i)&&total<dist[i]&&clear(nodes[at],nodes[i])){dist[i]=total;prev[i]=at}
  }
 }
 return null;
}
function faceWorkTarget(p,j){
 const point=j.contact||j.target,dx=point.x-p.x,dy=point.y-p.y,l=Math.hypot(dx,dy);
 if(l>0){p.dirX=dx/l;p.dirY=dy/l;p.flip=dx<0}
 p.ang=undefined;
}
function beginWork(u){
 if(game?.towerRide)return;
 const c=cost(u);
 if(u.kind==="rock"&&!game.rocks.some(r=>r.id===u.id&&!r.cut))return;
 if(u.kind==="tree"&&!game.trees.some(t=>t.id===u.id&&!t.cut))return;
 if(u.kind==="reinforce"&&!game.barricades.some(b=>b.site===u.site&&b.site&&!b.gate&&!b.reinforced))return;
 if(!canPay(c)||(!u.kind&&(level(u.id)>=u.max||account()<requiredLevel(u)||!prepBudget(c)))||(u.kind==="wall"&&u.ring>0&&!prepBudget(c)))return;
 if(u.kind==="repair"&&!findRepairTarget(u))return;
 if(u.kind==="wall"&&(!game.wallSites.some(w=>w.id===u.id)||game.barricades.some(b=>b.site===u.id)))return;
 game.work={target:u,...c,time:0,duration:workDuration(u),walk:true};$("workProgress").value=0;
 if(u.kind==="tree"){
  const tr=game.trees.find(t=>t.id===u.id),p=game.player,side=p.x<tr.x?-1:1;
  const goals=[side,-side].flatMap(side=>[0,7,-7].map(dy=>({x:tr.x+side*CHOP_DX,y:tr.y+CHOP_DY+dy,side})));
  const plan=planWorkRoute(p,goals,solids(),treeFootprint(tr));
  if(!plan){game.work=null;toast("لا يمكن الوصول إلى جذع الشجرة");return}
  game.work.route=plan.route;game.work.side=plan.goal.side;game.work.spot=plan.route[0];
  tr.flip=plan.goal.side===1;
 }else{
  const p=game.player,j=game.work,plan=u.kind==="rock"?planMiningApproach(u,p):u.kind?planFoundationApproach(u,p):planFrontApproach(u,p),spot=plan?.goal;
  if(!spot){game.work=null;toast("لا يوجد طريق آمن إلى موقع العمل");return}
  j.route=plan.route;j.spot=plan.route[0];j.contact=spot.contact;j.walk=plan.route.length>1||Math.hypot(spot.x-p.x,spot.y-p.y)>.5;
  if(!j.walk)faceWorkTarget(p,j);
  if(u.kind==="wall")game.selectedFoundation=u.id;
 }
}
function fieldAction(icon,label){
 const btn=$("fieldButton"),img=$("fieldGlyph"),tag=$("fieldLabel");
 if(btn.dataset.icon!==icon){btn.dataset.icon=icon;img.src=glyphPath(icon)}
 if(tag.textContent!==label)tag.textContent=label;
}
function rushWork(){
 const g=game,j=g?.work;
 if(!g||g.paused||g.ended||g.lab||!COINS)return false;
 const price=COINS.rushCost(j);
 if(!price||wallet()<price||!canPay(j))return false;
 j.acceleration=price;j.time=j.duration;
 fieldUpdate(0);refreshHud();
 return !g.work;
}
function fieldUpdate(dt){
 const g=game,box=$("fieldUpgrade"),btn=$("fieldButton"),bar=$("workProgress"),repair=$("repairBtn"),rush=$("rushWork");
 if(box.dataset.workKind)box.dataset.workKind="";
 repair.hidden=true;
 if(g.towerRide){box.hidden=bar.hidden=rush.hidden=true;return;}
 const rushPrice=COINS?.rushCost(g.work)||0;
 rush.hidden=!rushPrice;
 if(rushPrice){
  rush.disabled=wallet()<rushPrice||!canPay(g.work);
  const label="إنهاء الآن · "+rushPrice;
  if($("rushWorkLabel").textContent!==label)$("rushWorkLabel").textContent=label;
  rush.title="إنهاء العمل مقابل "+rushPrice+" عملة، بالإضافة إلى كلفة البناء العادية";
 }
 if(g.work){
  const j=g.work;
  if(j.walk){
   const p=g.player,dx=j.spot.x-p.x,dy=j.spot.y-p.y,d=Math.hypot(dx,dy),step=p.speed*(j.route ? .82 : 1)*dt;
   bar.value=0;
   if(d<=step+.5){
    if(solids().some(b=>hits(j.spot.x,j.spot.y,p.r,b))){g.work=null;const t=g.trees.find(t=>t.id===j.target.id);if(t)t.flip=false;return}
    p.x=j.spot.x;p.y=j.spot.y;
    if(j.route?.length>1){j.route.shift();j.spot=j.route[0];return}
    j.walk=false;j.time=j.savedTime||0;
    if(j.target.kind==="tree"){p.dirX=-j.side;p.dirY=0;p.flip=j.side===1;p.ang=undefined}
    else faceWorkTarget(p,j);
   }
   else{
    const ox=p.x,oy=p.y;
    if(j.route){
     const x=p.x+dx/d*step,y=p.y+dy/d*step;
     if(!solids().some(b=>hits(x,y,p.r,b))){p.x=x;p.y=y}
    }else moveBody(p,dx/d*step,dy/d*step);
    if(Math.hypot(p.x-ox,p.y-oy)<.01){g.work=null;const tr=g.trees.find(t=>t.id===j.target.id);if(tr)tr.flip=false;toast(tr?"لا يمكن الوصول إلى جذع الشجرة":"الطريق إلى الأساس مسدود");return}
    p.dirX=dx/d;p.dirY=dy/d;if(Math.abs(dx)>.5)p.flip=dx<0;
   }
   if(["tree","rock"].includes(j.target.kind))box.dataset.workKind="gather";
   box.hidden=false;bar.hidden=false;btn.hidden=true;$("fieldInfo").textContent="جارٍ الاقتراب…";return;
  }
  const before=j.time;
  j.time+=dt*crewBuildSupport(g,j);bar.value=j.time/j.duration;
  const crossed=(period,offset)=>Math.floor((before-offset)/period)<Math.floor((j.time-offset)/period);
  const target=j.target,kind=target.kind;
  // Trigger on the same contact phase as the pick/tool animation, not on tapping the action.
  if(kind==="rock"&&crossed(MINE_SWING_PERIOD,MINE_HIT*MINE_SWING_PERIOD))playSfx("mine",{gain:.9});
  if(kind==="tree"&&crossed(CHOP_CYCLE,CHOP_HIT)){
   const lastHit=Math.floor((j.time-CHOP_HIT)/CHOP_CYCLE)*CHOP_CYCLE+CHOP_HIT;
   // Near completion the trunk crack is the final contact; do not stack a wood hit on top.
   if(j.duration-lastHit>TREE_CONTACT_CROSSFADE)playSfx("wood",{gain:.58,maxDelay:.12});
  }
  if(kind==="wall"&&j.time>=1.5&&crossed(.44,1.58))playSfx("build",{gain:.54});
  if((kind==="repair"||kind==="reinforce")&&crossed(.46,.29))playSfx("repair",{gain:.58});
  if(!kind&&j.time>=j.duration*.53&&crossed(.66,j.duration*.53))playSfx("build",{gain:.48});
  if(j.time>=j.duration){
   g.work=null;
   if(canPay(j)&&(!j.acceleration||wallet()>=j.acceleration)){
    const f=j.target;
    const rock=f.kind==="rock"?g.rocks.find(r=>r.id===f.id&&!r.cut):null;
    const wall=f.kind==="reinforce"?g.barricades.find(b=>b.site===f.site&&b.site&&!b.gate&&!b.reinforced):null;
    const damaged=f.kind==="repair"?game.barricades.find(b=>b.site===f.site&&b.hp>0&&b.hp<wallHP(b)):null;
    if((f.kind==="rock"&&!rock)||(f.kind==="reinforce"&&!wall)||(f.kind==="repair"&&!damaged)
      ||(f.kind==="wall"&&g.barricades.some(b=>b.site===f.id))||(!f.kind&&level(f.id)>=f.max))return;
    if(j.acceleration)save.coins=wallet()-j.acceleration;
    save.stone-=j.stone||0;
    save.wood-=j.w;save.scrap-=j.s;save.energy-=j.e;
    if(rock){
     const stones=STONE_PER_ROCK+(perks("scavenger").mineStone||0);
     rock.cut=true;rock.regrow=Date.now()+ROCK_RECOVERY;save.stone+=stones;gain(5,0);
     missionEvent({type:"gather",resource:"stone",amount:stones});
     playCue("stone");toast(`جمعت ${stones} حجرًا · اضغط على قطعة سور لتدعيمها`);
    }else if(wall){
     wall.reinforced=true;wall.hp=Math.min(wallHP(wall),wall.hp+STONE_WALL_HP);gain(3,0);
     toast(`دُعّم السور بالحجر · +${STONE_WALL_HP} متانة`);missionEvent({type:"reinforce",wall:wall.site,amount:1});
    }else if(damaged){
     const fixed=Math.min(repairPower(),wallHP(damaged)-damaged.hp);
     damaged.hp+=fixed;playCue("repair");toast(`أُصلح ${damaged.gate?"الباب":"السور"} · +${Math.round(fixed)} متانة`);missionEvent({type:"repair",wall:damaged.site,amount:1});
    }else if(f.kind==="tree"){
     const t=g.trees.find(t=>t.id===f.id),wood=WOOD_PER_TREE+(perks("scavenger").chopWood||0);
     t.cut=true;t.regrow=Date.now()+TREE_RECOVERY;t.fallElapsed=0;playSfx("treeFallStart",{gain:.61,maxDelay:.12});save.wood+=wood;gain(8,0);missionEvent({type:"gather",resource:"wood",amount:wood});toast(`جمعت ${wood} خشبًا`);
    }else if(f.kind==="wall"){
     game.selectedFoundation=null;
     const first=!g.built.has(f.id);
     g.barricades.push({...f,hp:wallHP(),site:f.id,open:false});g.built.add(f.id);
     if(first&&!f.gate)playSfx("eventFoundationPlace",{gain:.68});
     playCue("build");if(first)gain(3,2);if(!finishRing(f.ring)&&!j.acceleration)toast("اكتمل العمل");missionEvent({type:"construction",wall:f.id,amount:1});
    }else{
     const upgrading=level(f.id)>0;
     save.upgrades[f.id]=level(f.id)+1;
     if(save.conditions)delete save.conditions[f.id];
     if(f.id==="health"){save.med++;syncSurvivorStats(g);}
     if(f.id==="mason")for(const b of g.barricades)b.hp=Math.min(wallHP(b),b.hp+35);
     playCue("build");gain(8,10+2*level(f.id));
     missionEvent({type:"construction",facility:f.id,amount:1});
     if(upgrading)missionEvent({type:"upgrade",facility:f.id,amount:1});
    }
    if(FACILITY_VIZ&&!["tree","rock"].includes(f.kind)){
     const spread=f.kind?rect(f).hw:facilityBounds(f,level(f.id)).w*.37;
     const dust=FACILITY_VIZ.burst(f.x,f.y+f.hh+3,spread,!!j.acceleration,Math.random,matchMedia("(prefers-reduced-motion: reduce)").matches);
     g.buildDust=[...(g.buildDust||[]),...dust].slice(-108);
     if(j.acceleration)playSfx("build",{gain:.69});
    }
    persist();
    rush.hidden=true;
    if(j.acceleration)toast("اكتمل العمل فورًا · خُصمت "+j.acceleration+" عملة");
    else if(!f.kind)toast(`اكتمل ${f.name} · مستوى ${level(f.id)}`);
   }else{persist();toast("الموارد أو الطاقة غير كافية")}
  }
 }
 const u=nearby();
 if(["tree","rock"].includes(g.work?.target?.kind||u?.kind))box.dataset.workKind="gather";
 const reach=(u?.id===g.selectedFoundation||u?.site===g.selectedReinforcement)?AUTO_APPROACH:55;
 box.hidden=!g.work&&(!u||u.d>reach);bar.hidden=!g.work;btn.hidden=!!g.work;
 if(box.hidden)return;
 if(g.work){
  const u=g.work.target;
  const remaining=Math.max(1,Math.ceil(g.work.duration-g.work.time));
  const planning=!u.kind&&g.work.time/g.work.duration<PLAN_PHASE;
  $("fieldInfo").textContent=g.work.walk?(u.kind?"جارٍ الاقتراب…":"جارٍ التوجّه إلى واجهة المبنى…"):`${planning?"مراجعة مخطط "+u.name:u.kind==="tree"?"قطع الشجرة":u.kind==="rock"?"استخراج الحجر":u.kind==="reinforce"?"تدعيم السور":u.kind==="repair"?u.name:u.kind?"بناء "+u.name:(level(u.id)?"ترقية ":"بناء ")+u.name} · ${remaining} ث`;
  return;
 }
 const damaged=findRepairTarget(u);
 if(damaged){repair.hidden=false;repair.disabled=!canPay(cost(damaged));$("repairLabel").textContent=`إصلاح · ${REPAIR_WOOD} خشب + 1 طاقة`}
 if(!u.kind){$("fieldInfo").textContent=`${u.name} · مستوى ${level(u.id)}`;fieldAction(u.icon,"الوظائف والترقية");btn.disabled=false;return}
 if(u.kind==="gate"){$("fieldInfo").textContent=u.name;fieldAction(u.open?"lock":"unlock",u.open?"إغلاق":"فتح");btn.disabled=false;return}
 const c=cost(u), info=$("fieldInfo");
 if(u.kind==="rock"||u.kind==="reinforce"){
  const rock=u.kind==="rock";
  const label=rock?`${glyph("stone")} صخور · ${costBadge("energy",c.e,"طاقة",true)}`:u.reinforced?`${glyph("stone")} سور مدعّم بالحجر`:`${glyph("wall")} تدعيم السور · ${costBadge("stone",STONE_WALL_COST,"حجر",true)}`;
  if(info.innerHTML!==label)info.innerHTML=label;
  fieldAction(rock?"pickaxe":"stone",rock?"استخراج الحجر":u.reinforced?"تم التدعيم":"تدعيم بالحجر");
  btn.disabled=!!u.reinforced||!canPay(c);return;
 }
 const label=`${glyph(u.kind==="tree"?"tree":"wall")} ${u.name} <span class="field-cost">${c.w?costBadge("wood",c.w,"خشب",true):""}${costBadge("energy",c.e,"طاقة",true)}</span>`;
 if(info.innerHTML!==label)info.innerHTML=label;
 btn.disabled=!canPay(c)||(u.kind==="wall"&&u.ring>0&&!prepBudget(c));fieldAction(u.kind==="tree"?"axe":"build",u.kind==="tree"?"قطع الشجرة":"بناء");
}
function costBadge(icon,n,label,compact=false){
 return `<span class="cost-badge" aria-label="${n} ${label}">${glyph(icon)}<b>${n}</b>${compact?"":` <span>${label}</span>`}</span>`;
}
const floorplans={
 hq:"M27 16H93V47H69M51 47H27V16M45 16V30H27M75 16V30H93M52 16V23H68V16",
 bench:"M25 17H95V47H68M52 47H25V17M31 22H89V30H31ZM35 30V38M85 30V38M45 25H75",
 health:"M26 16H94V47H69M51 47H26V16M26 29H45V16M75 16V31H94",
 scavenger:"M26 16H94V47H70M50 47H26V16M32 22H44V34H32ZM76 22H88V34H76ZM53 21H67V28H53Z",
 workshop:"M27 17H93V47H70M50 47H27V17M33 23h12v13H33zM75 24h11v12H75z",
 "sentinel-2":"M31 52L51 12H69L89 52M39 35H81M50 20H70M58 13V5H63V13",
 sentinel:"M40 14H80V48H68M52 48H40V14M40 14L80 48M80 14L40 48M53 23H67V37H53Z",
 sawmill:"M24 17H96V47H69M51 47H24V17M35 22v16m7-16v16m7-16v16M77 29a6 6 0 1 0 12 0a6 6 0 1 0-12 0",
 mason:"M25 16H95V47H70M50 47H25V16M31 22H46V35H31Zm44 0h14v13H75zM31 28h15m29 0h14",
 restaurant:"M23 16H97V48H69M51 48H23V16M35 24H85V34H35ZM29 41H42M78 41H91",
 cistern:"M31 15H89V48H31ZM60 18a15 15 0 1 1 0 30a15 15 0 1 1 0 -30M37 20v23M83 20v23",
 "produce-store":"M25 16H95V48H70M50 48H25V16M32 22h15v14H32zM73 22h15v14H73z"
};
function openBuilding(f){
 if(!game||game.ended||game.paused||game.work)return;
 const l=level(f.id),next=l<f.max,c=cost(f),dist=interactionDistance(f),near=dist<=55,reachable=dist<=AUTO_APPROACH,affordable=canPay(c);
 const condition=facilityCondition(f.id),working=allowedFacility(f.id);
 const rw=2+Math.ceil((100-condition)/13),rs=1+Math.ceil((100-condition)/22);
 const req=requiredLevel(f);
 if(account()<req)playSfx("eventLocked",{gain:.66});
 const safe=reachable&&next&&working&&account()>=req&&affordable&&prepBudget(c);
 const source=facilitySupply[f.id],wait=source?supplyTimeLeft(source):0;
 const milestone=PERKS?.nextUnlock(f.id,Math.max(l,next?l+1:l));
 const currentPerks=PERKS?.lines(f.id,l)||[],fresh=next?(PERKS?.lines(f.id,l+1)||[]).filter(line=>!currentPerks.includes(line)):[];
 const list=items=>"<ul>"+items.map(t=>"<li>"+t+"</li>").join("")+"</ul>";
 const note=!reachable?"المبنى خارج نطاق العمل.":!next?"بلغ هذا المبنى أقصى مستوى.":account()<req?`لفل الحساب المطلوب: ${req}`:!affordable?"الموارد أو الطاقة غير كافية.":!safe?"احتفظ بالخشب والطاقة اللازمة لإكمال السور أولاً.":!near?"ستتجه الشخصية إلى واجهة المبنى تلقائيًا.":"";
 game.paused=true;keys={};cancelAnimationFrame(raf);
 showModal(`<div class="building-panel facility-sheet">
  <header class="facility-header">
   <div><h2 class="facility-title">${glyph(f.icon)} ${f.name}</h2><p>${f.role}</p></div>
   <span class="facility-level">المستوى <bdi>${l} / ${f.max}</bdi></span>
  </header>
  <div class="facility-body" id="facilityBody" tabindex="0" aria-label="وظائف المبنى ومستويات الترقية">
   <figure class="facility-plan">
    <figcaption>${glyph("blueprint")} مخطط البناء</figcaption>
  <svg class="building-blueprint" viewBox="0 0 120 66" role="img" aria-label="مخطط أساس ${f.name}">
    <path class="plan-grid" d="M0 8H120M0 18H120M0 28H120M0 38H120M0 48H120M0 58H120M10 0V66M20 0V66M30 0V66M40 0V66M50 0V66M60 0V66M70 0V66M80 0V66M90 0V66M100 0V66M110 0V66"/>
    <path class="plan-lines" d="${floorplans[f.id]} M52 47V36A11 11 0 0 1 63 47M60 62V51M56 55L60 51L64 55"/>
  </svg>
   </figure>
  <div class="building-levels"><section><b>الوظائف الحالية</b>${list(benefits(f.id,l))}</section>
  ${next?`<section><b>المستوى ${l+1}</b>${list(benefits(f.id,l+1).filter(line=>!fresh.includes(line)))}${fresh.length?`<p class="facility-unlock">جديد في هذه الترقية</p>${list(fresh)}`:""}<div class="building-cost">${costBadge("wood",c.w,"خشب")}${costBadge("scrap",c.s,"خردة")}${costBadge("energy",c.e,"طاقة")}${costBadge("account",req,"لفل الحساب")}${costBadge("timer",workDuration(f),"ث")}</div></section>`:""}</div>
   ${milestone?`<aside class="facility-milestone"><b>ميزة قادمة · المستوى ${milestone.level}</b>${list(milestone.lines)}</aside>`:""}
  </div>
  <footer class="facility-footer">
  ${condition<100&&l?`<p class="building-note">متانة المبنى: ${Math.floor(condition)}٪${working?"":" · متوقف حتى الإصلاح"}</p>`:""}
  ${note?`<p class="building-note">${note}</p>`:""}
  <div class="building-actions">
  ${condition<100&&l?`<button class="secondary" id="fixFacility" ${!near||game.phase!=="day"||save.wood<rw||save.scrap<rs?"disabled":""}>${glyph("tools")}إصلاح · ${rw} خشب و${rs} خردة</button>`:""}
  ${next?`<button class="primary" id="commitBuilding" ${!safe?"disabled":""}>${glyph(l?"upgrade":"build")}${l?"ترقية":"بناء"}</button>`:""}
  ${source&&l?`<button type="button" class="secondary" id="collectRecycling" ${!near||wait||!working?"disabled":""}>${glyph("collect")}<span id="supplyStatus">${wait?"دفعة بعد":"استلم الدفعة"}</span> <bdi dir="ltr" id="supplyClock" ${wait?"":"hidden"}>${fmt(wait)}</bdi></button>`:""}
  ${f.id==="restaurant"&&l?`<button class="secondary" id="restaurantCook" ${!near||!working?"disabled":""}>${glyph("restaurant")} قائمة الطبخ</button>`:""}
  ${f.id==="bench"&&l?`<button class="secondary" id="benchCraft" ${!near||!working||game.driving||game.lab?"disabled":""}>${glyph("bench")} وصفات ورشة العمل</button>`:""}
  <button class="secondary" id="closeBuilding">${glyph("close")}إغلاق</button></div></footer></div>`);
 attachFarmScroll($("facilityBody"));
 $("closeBuilding").onclick=resumeGame;
 if(condition<100&&l)$("fixFacility").onclick=()=>repairFacility(f);
 if($("restaurantCook"))$("restaurantCook").onclick=()=>showKitchen(f);
 if($("benchCraft"))$("benchCraft").onclick=showWorkshop;
 if($("commitBuilding"))$("commitBuilding").onclick=()=>{resumeGame();if(interactionDistance(f)<=AUTO_APPROACH)beginWork(f)};
 const collect=source&&l?$("collectRecycling"):null;
 if(collect){
  const g=game,clock=$("supplyClock"),status=$("supplyStatus");
  const panelCurrent=()=>game===g&&g.paused&&!g.ended&&$("collectRecycling")===collect;
  const eligible=()=>!!level(f.id)&&allowedFacility(f.id)&&!g.work&&interactionDistance(f)<=55;
  if(wait&&typeof setInterval==="function")supplyTicker=setInterval(()=>{
   if(!panelCurrent()){stopSupplyTicker();return;}
   const seconds=supplyTimeLeft(source);
   if(seconds){
    const label=fmt(seconds);if(clock&&clock.textContent!==label)clock.textContent=label;
    return;
   }
   if(clock)clock.hidden=true;
   if(status)status.textContent="استلم الدفعة";
   collect.disabled=!eligible();
   stopSupplyTicker();
  },250);
  collect.onclick=()=>{
   const now=Date.now();
   if(!panelCurrent()||!eligible()||supplyTimeLeft(source,now))return;
   const q=source.yield(level(f.id)),stone=perks(f.id).recycleStone||0;
   // Store an absolute deadline so pausing/reloading does not lose elapsed time.
   // Old unclaimed batches remain collectible; only a successful claim starts a new cycle.
   save[source.key]=now+SUPPLY_INTERVAL_MS;
   save.wood+=q.wood;save.scrap+=q.scrap;save.stone+=stone;
   missionEvent({type:"produce",facility:f.id,amount:1});
   persist();resumeGame();
   toast(`استلمت ${q.wood} خشب و${q.scrap} خردة${stone?" و"+stone+" حجر":""}`);
  };
 }
}
$("repairBtn").onclick=()=>{
 if(!game||game.paused||game.ended||game.work)return;
 const target=findRepairTarget(nearby());if(target)beginWork(target);
};
$("fieldButton").onclick=()=>{
 if(!game||game.paused||game.ended||game.work||game.towerRide)return;
 const u=nearby();
 if(!u||u.d>((u.id===game.selectedFoundation||u.site===game.selectedReinforcement)?AUTO_APPROACH:55))return;
 if(!u.kind){openBuilding(u);return}
 if(u.kind==="gate"){
  const b=(u.site&&game.barricades.find(x=>x.site===u.site&&x.gate))||gateNear();if(!b||interactionDistance({...b,kind:"wall"})>55){toast("البوابة خارج نطاق الفتح");return}
  const closing=b.open;
  if(closing){
   const slab=rect(b),outward=b.vertical?Math.sign(b.x-HOME_X):Math.sign(b.y-BASE_H/2);
   for(const body of [game.player,...game.zombies]){
    if(!body.dead&&hits(body.x,body.y,body.r,slab))clearGateBody(body,slab,solids(body),outward||1);
   }
   if(game.driving){const s=vehicleData();s.x=game.player.x;s.y=game.player.y;}
   else clearParkedShelterCar(game,slab,outward||1);
  }
  const now=performance.now(),from=gateMotion(b,now);b.open=!b.open;
  for(const z of game.zombies)zombieNavigation.delete(z);
  gateAnimations.set(b,{from,to:Number(b.open),at:now});
  const pan=Math.max(-.78,Math.min(.78,(b.x-game.player.x)/116));
  playSfx(b.open?"woodGateOpen":"woodGateClose",{gain:.84,pan});playCue("gate");persist();return;
 }
 if(u.kind==="tree"||u.kind==="rock"){startGather(u);return;}
 beginWork(u);
};
const CAMERA_ZOOMS=Object.freeze([1.5,1.25,1,.84,.70,.56]),ZOOM_KEY="lastShelterCameraZoomV2";
const CAMERA_DEFAULT=CAMERA_ZOOMS.indexOf(1);
function restoreCameraZoom(){
 try{
  const selected=localStorage.getItem(ZOOM_KEY);
  if(selected!==null){
   const i=CAMERA_ZOOMS.indexOf(Number(selected));
   return i<0?CAMERA_DEFAULT:i;
  }
  const legacy=localStorage.getItem("lastShelterCameraZoomV1"),i=Number(legacy);
  if(legacy!==null&&Number.isInteger(i)&&i>=0&&i<4)return CAMERA_DEFAULT+i;
 }catch{}
 return CAMERA_DEFAULT;
}
let zoomIndex=restoreCameraZoom();
function viewFrame(){
 const lab=game?.vehicleLab?game.lab.bounds:null;
 if(lab){const scale=Math.max(1.06,canvas.clientWidth/(lab.right-lab.left-96));return {scale,w:canvas.clientWidth/scale,h:canvas.clientHeight/scale};}
 const photo=game?.photoStudio,preset=photo?PHOTO_SCENES[photo.scene]:null;
 if(photo?.exportFrame)return photo.exportFrame;
 const fit=preset?Math.min(canvas.clientWidth/preset.w,canvas.clientHeight/preset.h):1;
 const scale=photo?Math.min(4,Math.max(.14,fit*photo.zoom)):game?.lab?1:CAMERA_ZOOMS[zoomIndex];
 return {scale,w:canvas.clientWidth/scale,h:canvas.clientHeight/scale};
}
function camera(){
 if(game.vehicleLab){const {w,h}=viewFrame(),b=game.lab.bounds,p=game.player;return{x:Math.max(b.left,Math.min(b.right-w,p.x-w*.43)),y:Math.max(b.top,Math.min(b.bottom-h,p.y-h/2))};}
 const {x,y}=game.photoStudio?.exportFrame?.center||game.photoStudio?.focus||game.player,{w,h}=viewFrame();
 return {x:Math.max(0,Math.min(WW-w,x-w/2)),y:Math.max(0,Math.min(HH-h,y-h/2))};
}
function worldPoint(clientX,clientY,portrait){
 const r=canvas.getBoundingClientRect(),cam=camera(),{w,h}=viewFrame();
 const u=portrait?(clientY-r.top)/Math.max(1,r.height):(clientX-r.left)/Math.max(1,r.width);
 const v=portrait?(r.right-clientX)/Math.max(1,r.width):(clientY-r.top)/Math.max(1,r.height);
 return {x:cam.x+u*w,y:cam.y+v*h};
}
function syncCameraZoom(){
 const bar=$("worldZoom");
 if(!bar)return;
 bar.hidden=!!game?.lab;
 if(bar.hidden)return;
 const out=$("zoomOut"),inn=$("zoomIn"),meter=$("zoomReset"),photo=game?.photoStudio,txt=Math.round((photo?.zoom??CAMERA_ZOOMS[zoomIndex])*100)+"%";
 if(meter.textContent!==txt)meter.textContent=txt;
 out.disabled=photo?photo.zoom<=.58:zoomIndex===CAMERA_ZOOMS.length-1;inn.disabled=photo?photo.zoom>=1.65:zoomIndex===0;
}
function setCameraZoom(delta){
 if(!game||game.lab||![-1,0,1].includes(delta))return;
 const index=game.photoStudio?delta:delta===0?CAMERA_DEFAULT:zoomIndex+delta;
 if(game.photoStudio){
  const p=game.photoStudio;p.zoom=index===0?1:Math.max(.58,Math.min(1.65,p.zoom+(index>0?-.13:.13)));
  syncCameraZoom();if(game.paused)render();return;
 }
 const next=Math.max(0,Math.min(CAMERA_ZOOMS.length-1,index));if(next===zoomIndex)return;
 zoomIndex=next;
 try{localStorage.setItem(ZOOM_KEY,String(CAMERA_ZOOMS[next]))}catch{}
 syncCameraZoom();
 if(game.paused)render();
}
function gatherAt(x,y){
 const rock=game.rocks.find(r=>!r.cut&&interactionDistance(r)<=AUTO_APPROACH&&Math.abs(r.x-x)<=r.hw+9&&y>=r.y-r.hh-18&&y<=r.y+r.hh+8);
 if(rock)return rock;
 return game.trees.filter(t=>!t.cut&&interactionDistance(t)<=AUTO_APPROACH&&Math.abs(t.x-x)<=42&&y>=t.y-103&&y<=t.y+8)
  .sort((a,b)=>Math.hypot(a.x-x,(a.y-28-y)*.45)-Math.hypot(b.x-x,(b.y-28-y)*.45))[0]??null;
}
function startGather(target){
 if(!game||game.paused||game.ended||game.work||game.towerRide||game.lab)return false;
 if(!canPay(cost(target))){toast(defenseText("الطاقة غير كافية","Not enough energy"));return false;}
 beginWork(target);return !!game.work;
}
canvas.addEventListener("click",ev=>{
 if(!game||game.paused||game.ended||game.work||game.towerRide)return;
 if(game.lab||game.photoStudio)return;
 const {x,y}=worldPoint(ev.clientX,ev.clientY,matchMedia("(orientation: portrait)").matches);
 const board=missionsAllowed()?MISSIONS.camp:null;
 const m=missionActive(),mTarget=m?.step?.type==="search"?m.target:null;
 if(board&&Math.hypot(x-(board.x-43),y-(board.y-3))<26&&Math.hypot(game.player.x-board.x,game.player.y-board.y)<=board.r){openMissions();return;}
 if(mTarget&&Math.hypot(x-mTarget.x,y-mTarget.y)<27&&Math.hypot(game.player.x-mTarget.x,game.player.y-mTarget.y)<=mTarget.r){
  if(game.phase==="day"){if(m.step.speaker){game.missionTab="original";openMissions();}else missionEvent({type:"search"});}else toast("افحص الموقع عند الفجر");
  return;
 }
 const clue=storyAllowed()?STORY.nearNote(game.player):null;
 if(clue&&Math.hypot(clue.x-x,clue.y-7-y)<27&&freezeForPanel()){showStoryNote(clue.id);return;}
 const signal=storyAllowed()?STORY.target(storyData()):null;
 if(signal&&(Math.hypot(signal.x-x,signal.y-y)<30||signal.id==="story-camp"&&Math.abs(x-signal.x)<23&&y>signal.y-50&&y<signal.y+12)&&STORY.near(storyData(),game.player)){openStory();return;}
 const field=farmVisible()?FARM.at(x,y,farmerData(),farmLayout()):null;
 if(field){openFarm(field);return;}
 const site=game.wallSites.find(s=>interactionDistance(s)<=AUTO_APPROACH&&!game.barricades.some(b=>b.site===s.id)&&Math.abs(s.x-x)<=s.hw+3&&Math.abs(s.y-y)<=s.hh+3);
 game.selectedFoundation=site?.id||null;game.selectedReinforcement=null;
 if(site)return;
 const wall=game.barricades.find(b=>b.site&&reinforceTarget(b).d<=AUTO_APPROACH&&Math.abs(b.x-x)<=b.hw+4&&y>=b.y-b.hh-29&&y<=b.y+b.hh+4);
 if(wall){game.selectedReinforcement=wall.site;return}
 const resource=gatherAt(x,y);
 if(resource){startGather(resource);return;}
 const target=facilities().filter(f=>{
  const d=facilityBounds(f,level(f.id));
  return Math.abs(x-f.x)<=d.w/2+5&&y>=d.y-7&&y<=d.y+d.h+6;
 }).sort((a,b)=>facilityTapScore(a,x,y)-facilityTapScore(b,x,y))[0];
 if(target)openBuilding(target);
});
const COMBAT_TOWERS=Object.freeze(["sentinel","sentinel-2"]),TOWER_CLIMB_SECONDS=.66,TOWER_RIDER_DRAW_SCALE=.86;
function towerGeometry(f){
 const b=facilityBounds(f,level(f.id)),foot=f.y+f.hh;
 const west=f.id==="sentinel-2",side=west?-1:1;
 const x=f.x+b.w*.227*side;
 // East art has a right ladder. West uses the left platform access.
 return {f,b,entry:{x,y:foot+(game?.player?.r||12)+8},
  base:{x,y:b.y+b.h*.865},lip:{x:f.x+b.w*.15*side,y:b.y+b.h*.475},
  deck:{x:f.x+b.w*.035*side,y:b.y+b.h*.453},west};
}
function towerCanStand(p,at,obs){
 return at.x>=p.r&&at.x<=WW-p.r&&at.y>=p.r&&at.y<=HH-p.r&&!obs.some(b=>hits(at.x,at.y,p.r,b));
}
function nearCombatTower(g){
 if(!g||g.lab||g.work||g.ended)return null;
 const p=g.player;let obs;
 for(const f of facilities())if(COMBAT_TOWERS.includes(f.id)&&level(f.id)>0&&allowedFacility(f.id)&&
  Math.abs(f.x-p.x)<100&&Math.abs(f.y-p.y)<95){
  const geo=towerGeometry(f);
  if(Math.hypot(p.x-geo.entry.x,p.y-geo.entry.y)<=31&&towerCanStand(p,geo.entry,obs??=solids(p))&&
     !zombieTrace(p,geo.entry,p.r,obs))return geo;
 }
 return null;
}
function refreshTowerHud(g){
 const button=$("towerAccess"),label=$("towerAccessLabel");
 if(!button)return;
 const ride=g?.towerRide,near=!ride&&nearCombatTower(g);
 button.hidden=!ride&&!near;
 button.disabled=!!g?.paused||!!(ride&&ride.mode!=="top");
 if(!button.hidden&&label){
  const text=ride?.mode==="up"?"جارٍ صعود البرج…":ride?.mode==="down"?"جارٍ نزول البرج…":ride?"نزول البرج":"صعود البرج";
  if(label.textContent!==text)label.textContent=text;
 }
}
function toggleTowerAccess(){
 const g=game,p=g?.player,ride=g?.towerRide;
 if(!g||g.paused||g.ended||g.lab||g.work)return false;
 if(ride&&ride.mode!=="top")return false;
 if(ride){
  ride.mode="down";ride.t=0;
 }else{
  const geo=nearCombatTower(g);
  if(!geo)return false;
  g.towerRide={id:geo.f.id,entry:geo.entry,from:{x:p.x,y:p.y},mode:"up",t:0};
 }
 p.axeSwing=null;p.shotAt=undefined;p.visualGait="idle";
 keys={};resetPad();clearAttack();refreshWeaponHud();refreshTowerHud(g);playSfx("eventTower",{gain:.67});
 return true;
}
function occupiedCombatTower(g){
 const ride=g?.towerRide;
 if(!ride||ride.mode==="up"&&ride.t<.37||ride.mode==="down"&&ride.t>.47)return null;
 const f=buildings.find(b=>b.id===ride.id);
 return f&&level(f.id)>0&&allowedFacility(f.id)?effectivePlot(f):null;
}
function towerPose(g){
 const ride=g?.towerRide,f=ride&&buildings.find(b=>b.id===ride.id);
 if(!f)return null;
 const geo=towerGeometry(effectivePlot(f)),p=g.player;
 if(ride.mode==="top")return {...p,...geo.deck,towerRaised:true};
 const u=Math.max(0,Math.min(1,(ride.mode==="down"?TOWER_CLIMB_SECONDS-ride.t:ride.t)/TOWER_CLIMB_SECONDS));
 const mix=(a,b,q)=>({x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q});
 const ground=ride.mode==="up"?ride.from:ride.entry;
 const point=u<.2?mix(ground,geo.base,u/.2):u<.85?mix(geo.base,geo.lip,(u-.2)/.65):mix(geo.lip,geo.deck,(u-.85)/.15);
 return {...p,...point,dirX:0,dirY:-1,visualGait:u<.85?"walk":"idle",visualStride:(u*4)%1,towerRaised:u>.18};
}
function leaveCombatTower(g,collapsed=false){
 const ride=g?.towerRide;if(!ride)return false;
 const p=g.player,obs=solids(ride.entry);
 const places=[[0,0],[-16,3],[16,3],[-28,13],[28,13],[0,22]].map(([x,y])=>({x:ride.entry.x+x,y:ride.entry.y+y}));
 const clear=places.filter(a=>towerCanStand(p,a,obs)&&!zombieTrace(ride.entry,a,p.r,obs));
 const danger=a=>g.zombies.some(z=>!z.dead&&Math.hypot(a.x-z.x,a.y-z.y)<z.r+p.r+1);
 const pos=clear.find(a=>!danger(a))||clear[0]||ride.entry;
 g.towerRide=null;p.x=pos.x;p.y=pos.y;p.axeSwing=null;p.shotAt=undefined;p.visualGait="idle";
 if(!towerCanStand(p,p,obs))placeOnFreeGround(p);
 if(collapsed){
  g.health=Math.max(1,g.health-12);g.damageFlash=.24;
  toast("انهار سطح البرج · نزلت إلى الأرض");
 }
 keys={};resetPad();clearAttack();refreshWeaponHud();refreshTowerHud(g);
 return true;
}
function tickCombatTower(g,dt){
 const ride=g.towerRide;if(!ride)return;
 if(!level(ride.id)||!allowedFacility(ride.id)){leaveCombatTower(g,true);return;}
 if(ride.mode==="top")return;
 ride.t+=dt;
 if(ride.t<TOWER_CLIMB_SECONDS)return;
 if(ride.mode==="down"){leaveCombatTower(g);return;}
 ride.mode="top";ride.t=0;
 const f=effectivePlot(buildings.find(b=>b.id===ride.id));
 g.player.x=f.x;g.player.y=f.y;g.player.visualGait="idle";refreshWeaponHud();
}
function towerTick(dt){
 const g=game;
 g.towerClocks??={};
 for(const id of COMBAT_TOWERS){
  if(occupiedCombatTower(g)?.id===id)continue;
  const l=level(id);if(!l||!allowedFacility(id))continue;
  g.towerClocks[id]=Math.max(0,(g.towerClocks[id]||0)-dt);
  if(g.towerClocks[id])continue;
  const f=effectivePlot(buildings.find(b=>b.id===id)),q=patrol(l);
  const targets=g.zombies.filter(z=>!z.dead).map(z=>({z,d:Math.hypot(z.x-f.x,z.y-f.y)}))
   .filter(t=>t.d<=q.range).sort((a,b)=>a.d-b.d).slice(0,q.targets);
  if(!targets.length)continue;
  g.towerClocks[id]=q.interval;
  const fx=perks("sentinel",l);
  for(const {z} of targets){
   if(fx.towerSlowSeconds){z.towerSlowUntil=g.elapsed+fx.towerSlowSeconds;z.towerSlowPercent=fx.towerSlowPercent;}
   g.traces.push({x:f.x,y:f.y,tx:z.x,ty:z.y,life:.17});hurtZombie(z,q.damage,"gun");
  }
  missionEvent({type:"tower",facility:id,amount:targets.length});
 }
}
function hurtZombie(z,damage,cause="gun",soundCause=cause){
 if(z.dead)return;
 const g=game,leader=LEADERS?.get(z.type);z.hp-=leader?LEADERS.taken(leader,damage,cause):damage;
 if(z.hp>0){zombieSound("zombieHit",z,.68);return;}
 zombieSound("zombieCollapse",z,.78);zombieSound("zombieDeathVoice",z,.63);
 const finisher=soundCause==="bow"?"eventFinishBow":soundCause==="axe"?"eventFinishAxe":soundCause==="gun"?"eventFinishGun":null;
 if(finisher)zombieSound(finisher,z,.85);
 if(leader)playSfx("eventVictory",{gain:.68});
 z.dead=true;g.kills++;
 if(!g.lab&&!g.buildTrial&&!g.photoStudio&&!arenaSave&&!constructionSave)save.totalKills=readTotalKills(readTotalKills(save.totalKills)+1);
 if(!g.lab){gain(leader?19:7,leader?11:0);earnCoins("kill");missionEvent({type:"kill",amount:1});}
 if(leader&&!g.lab){toast(window.ShelterI18n?.getLanguage?.()==="ar"?"هُزم القائد: "+leader.name:"Commander defeated: "+leader.en);persist();}
 if(leader||z.type==="walker"||!z.type||ROSTER?.get(z.type)){
  if(g.falls.length>=18)g.falls.shift();
  g.falls.push({kind:"zombie-fall",type:z.type||"walker",x:z.x,y:z.y,r:z.r,...(leader?{leaderArt:leader.art,leaderScale:leader.scale}:{}),age:0,cause,flip:(z.lookX??(g.player.x-z.x))<0});
 }
 if(!g.lab&&!inShelterLootZone(z.x,z.y,activePerimeter(),30)&&Math.random()<.12){
  const type=Math.random()<.6?"wood":"scrap",point=zombieDropPoint(z,g);
  if(point)g.supplies.push({...point,type,life:16});
 }
}
const MAIN_NIGHT_SECONDS=CYCLE?.NIGHT_SECONDS??300;
const nightDuration=(trial=!!game?.buildTrial)=>trial?Math.min(65,24+4*(save.night-1)):MAIN_NIGHT_SECONDS;
function restoreNightEnemies(saved){
 const seen=new Set();
 return (Array.isArray(saved)?saved:[]).filter(z=>{
  if(!z||z.dead)return false;
  const type=typeof z.type==="string"?z.type:"walker";
  if(seen.has(type)||type.startsWith("leader-")&&!LEADERS?.get(type))return false;
  seen.add(type);return true;
 });
}
// Harvest slots retain their deadlines and locations, while retired roots stay visible.
const treeLocations=[[180,600],[1636,600],[486,126],[1360,1166],[169,902],[1500,300],[605,1160],[1150,160],[1124,1169]]
 .map(([x,y],i)=>({id:"tree"+i,x,y})).filter(t=>t.id!=="tree5"&&t.id!=="tree7");
const TREE_STUMP_LIMIT=2048,TREE_ROOT_SHIFT=650,TREE_NEW_SPACING=80,TREE_RETRY_MS=8000;
function treeFootprint(t){return {x:t.x,y:t.y-3,hw:13,hh:11}}
function validGrovePoint(x,y){
 return Number.isInteger(x)&&Number.isInteger(y)&&x>=64&&x<=WW-64&&y>=64&&y<=HH-64&&
  !inShelterLootZone(x,y,circleConfigs.length-1,45);
}
function groveDeadline(n,now){return Number.isSafeInteger(n)&&n>0?Math.min(n,now+TREE_RECOVERY):0}
function readTreeGrove(base,legacy,now=Date.now()){
 const grove=base.treeGrove||{},stumps=[],old=Array.isArray(grove.stumps)?grove.stumps.slice(0,TREE_STUMP_LIMIT):[],seen=new Set();
 for(const a of old){
  if(!Array.isArray(a)||!validGrovePoint(a[0],a[1]))continue;
  const [x,y]=a,key=x+":"+y;
  if(!seen.has(key)){seen.add(key);stumps.push({x,y,cut:true});}
 }
 const trees=treeLocations.map(({id,x,y},index)=>{
  const a=grove.roots?.[id],has=Array.isArray(a)&&validGrovePoint(a[0],a[1])&&
   Math.hypot(a[0]-x,a[1]-y)<=TREE_ROOT_SHIFT&&Number.isSafeInteger(a[2])&&a[2]>=0;
  // Even an already elapsed deadline from an old save is evidence of a cut.
  const regrow=has?groveDeadline(a[2],now):groveDeadline(base.trees?.[id],now)||(legacy?.trees?.includes(id)?now+TREE_RECOVERY:0);
  return {id,kind:"tree",name:"شجرة",x:has?a[0]:x,y:has?a[1]:y,homeX:x,homeY:y,index,regrow,cut:regrow>0};
 });
 return {trees,treeStumps:stumps};
}
function captureTreeGrove(g){
 return {roots:Object.fromEntries(g.trees.map(t=>[t.id,[t.x,t.y,t.cut?t.regrow:0]])),
  stumps:(g.treeStumps||[]).map(t=>[t.x,t.y])};
}
function replacementTreePoint(g,t){
 // Deterministic candidates avoid old roots, living trees, loot, paths, and terrain.
 const nearby=[...g.trees,...g.treeStumps,...(g.forage||[]),...(g.caches||[])],
  groundLoot=[...(g.forage||[]),...(g.caches||[]),...(g.supplies||[]),...(g.carParts||[]),...(g.carDepot?[g.carDepot]:[])],
  actors=[g.player,...g.zombies,...Object.values(g.crewActors||{}).filter(a=>!a.away)];
 const spin=(t.index*7+t.x*3+t.y*5)%24;
 for(const distance of [156,212,276,348,420,500,600])for(let k=0;k<24;k++){
  const angle=((k*11+spin)%24)*Math.PI/12;
  const x=Math.round(t.x+Math.cos(angle)*distance),y=Math.round(t.y+Math.sin(angle)*distance);
  if(!validGrovePoint(x,y)||Math.hypot(x-t.homeX,y-t.homeY)>TREE_ROOT_SHIFT||
     nearby.some(p=>Math.hypot(p.x-x,p.y-y)<TREE_NEW_SPACING)||
     actors.some(p=>p&&Math.hypot(p.x-x,p.y-y)<85)||
     hits(x,y,36,campGateLane)||LAND?.sandy?.(x,y)||LAND?.railDistance?.(x,y)<58||
     LAND?.lakeSceneryClear?.(["oak",x,y,110])===false||
     RIVER?.wet?.(x,y,34)||PONDS?.wet?.(x,y,34)||MARSH?.wet?.(x,y,34)||
     FORT?.clears?.(["oak",x,y,110])===false)continue;
  const canopy=lootTreeBox({x,y});
  if(groundLoot.some(q=>lootBoxesOverlap(canopy,lootArtBox(q.x,q.y,q.contents?62:34))))continue;
  if(!solids({x,y}).some(b=>hits(x,y,42,b)))return {x,y};
 }
 return null;
}
function tickReplacementTrees(g,now=Date.now()){
 if(g.lab||g.buildTrial||g.photoStudio||!g.treeStumps||g.treeStumps.length>=TREE_STUMP_LIMIT)return false;
 let changed=false;
 for(const t of g.trees){
  if(g.treeStumps.length>=TREE_STUMP_LIMIT)break;
  if(!t.cut||now<t.regrow||now<(t.retryAt||0))continue;
  const pt=replacementTreePoint(g,t);
  if(!pt){t.retryAt=now+TREE_RETRY_MS;continue;}
  g.treeStumps.push({x:t.x,y:t.y,cut:true});
  Object.assign(t,pt,{cut:false,regrow:0,flip:false});delete t.fallElapsed;delete t.retryAt;
  changed=true;
 }
 return changed;
}
// Keep the starter deposits and IDs, but leave a clear verge around the walls.
const layout6Rock={rock0:[718,1033],rock1:[1110,1016],rock3:[414,412]};
const rockLocations=[
 [729,1102,"doubleRock",52],[1238,1097,"flatRock",48],[1388,815,"roundRock",51],[263,407,"flatRock",52],
 [1138,1367,"doubleRock",55],[1460,1456,"roundRock",55],[1238,1669,"flatRock",50]
].map(([x,y,art,w],i)=>({id:"rock"+i,x,y,art,w})).filter(r=>["rock0","rock1","rock3","rock6"].includes(r.id));
const previousFacilityOffset={bench:[-123,-54],health:[123,-54],scavenger:[123,46],workshop:[-123,46],sentinel:[0,-80],sawmill:[194,26],mason:[-263,-40]};
const layout4Base={hq:[0,0],bench:[-144,-96],health:[144,-96],scavenger:[142,70],workshop:[-142,70],sentinel:[0,-106],sawmill:[188,-4],mason:[-188,-4],cistern:[-196,-180],restaurant:[0,151],"produce-store":[196,-245]};
const layout4Expanded={workshop:[-292,105],sentinel:[292,-110],sawmill:[373,-70],mason:[-373,70],cistern:[-196,-180],restaurant:[0,151],"produce-store":[196,-245]};
const layout5={hq:[0,-32],bench:[-200,-97],health:[200,-95],scavenger:[204,87],workshop:[-345,52],sentinel:[336,-132],
 "sentinel-2":[-376,-129],sawmill:[413,53],mason:[-426,146],cistern:[-281,-206],restaurant:[-149,151],"produce-store":[220,174]};
function oldFacilityOffset(id,rev){
 if(rev===6){const f=buildings.find(f=>f.id===id);return id==="workshop"?[-347,225]:f&&[f.dx,f.dy]}
 if(rev===5)return layout5[id];
 if(rev<4&&previousFacilityOffset[id])return previousFacilityOffset[id];
 return (!save.legacyPlots?.includes(id)&&layout4Expanded[id])||layout4Base[id];
}
// Starter forage moves beyond even the widest wall. Stable IDs retain cooldowns.
const forageLocations=[
 ["base-herb","herb",787,1047,1],["base-cloth","cloth",1007,1049,1],["south-herb","herb",758,1122,1],
 ["east-parts","parts",1090,1185,1],["orchard-herb","herb",791,1415,1],
 ["ridge-parts","parts",1424,1586,1],["wet-cloth","cloth",1056,1770,1],
 ...(LOOT?[
  ["west-cotton","cotton",622,1150,2],["ridge-wire","wire",1494,1420,1],
  ["trail-brick","brick",989,1312,1],["ridge-brick","brick",1345,1627,2],["ridge-gear","gear",1410,1349,1],
  ["ridge-map","map",1462,1622,1],["wet-radio","radio",907,1953,1],
 ]:[]),
];
const WORLD_CACHES=LOOT?[
 ["cache-trail","wood-crate",1083,1112,{wood:6,cloth:1}],
 ["cache-ridge","metal-crate",1196,1360,{scrap:5,parts:1}],
 ...(WORLD?.caches||[]),
 ...(FRONT?.caches||[]),
]:[];
const CACHE_COOLDOWN=36*60_000;
// Reserve a straight, uncluttered lane from the hub through all three gate sites.
// Also leave room for tilled beds, planted sprites and their between-row walkway.
const campGateLane=Object.freeze({x:HOME_X,y:959,hw:68,hh:179});
const farmSiteClearances=(FARM?.strips||[]).map(({x,y,w,h})=>({x,y:y-6,hw:w/2+6,hh:h/2+10}));
// Reserve the painted footprint, not just the trunk collider. Loot sprites are
// bottom-anchored, so their visible top needs its own clearance from a canopy.
function lootArtBox(x,y,size){return {x,y:y+5-size*.49,hw:size/2+4,hh:size*.49+4};}
function lootBoxesOverlap(a,b){return Math.abs(a.x-b.x)<a.hw+b.hw&&Math.abs(a.y-b.y)<a.hh+b.hh;}
let lootTreeBounds,lootStumpBounds;
function computeLootTreeBounds(stump){
 const frames=stump?[TREE_FRAMES[TREE_STUMP]]:TREE_FRAMES.slice(TREE_IDLE,TREE_STUMP);
 // Include both fall directions so a cut tree doesn't land on a crate.
 const top=Math.max(...frames.map(f=>f[5]))*TS,bottom=Math.max(...frames.map(f=>f[3]-f[5]))*TS;
 const hw=Math.max(...frames.flatMap(f=>[f[4],f[2]-f[4]]))*TS;
 return {offset:(bottom-top)/2,hw,hh:(top+bottom)/2};
}
function lootTreeBox(t,stump=false){
 const {offset,hw,hh}=stump?(lootStumpBounds??=computeLootTreeBounds(true)):(lootTreeBounds??=computeLootTreeBounds(false));
 return {x:t.x,y:t.y+offset,hw,hh};
}
function lootCanopyBox(row){
 const [id,x,y,w]=row;
 if(!/oak|palm|pine|bush|berries|stump|branch|^log$/i.test(id))return null;
 const h=LAND?.broadleafFile?.(row)?w*1.03:LAND?.berryFile?.(row)?w:landmarkHeight(row);
 return h?{x,y:y-h/2+4,hw:w*.58,hh:h/2+8}:null;
}
let lootFixedCanopies;
const lootTerrainCache=new Map(),LOOT_TILE=256;
function lootTerrainBoxes(point){
 const x=Math.floor(point.x/LOOT_TILE)*LOOT_TILE+LOOT_TILE/2,y=Math.floor(point.y/LOOT_TILE)*LOOT_TILE+LOOT_TILE/2;
 const key=x+":"+y,cached=lootTerrainCache.get(key);
 if(cached)return cached;
 const range=640,center={x,y};
 lootFixedCanopies??=[...propOrder,...newProps,...(LAND?.ruralScenery||[]),...(LAND?.townPlants||[]),
  ...(LAND?.cityPlants||[]),...(LAND?.industrialPlants||[]),...(WORLD?.decor||[]).map(row=>LAND?.fieldMargin?.(row)||row),...(RIVER?.props||[]),...(PONDS?.props||[])]
  .flatMap(row=>[lootCanopyBox(row)].filter(Boolean));
 const inRange=b=>Math.abs(b.x-x)<range+b.hw&&Math.abs(b.y-y)<range+b.hh;
 const frontierBoxes=FRONT?.oldDistance(x+range,y+range)>=0?FRONT.visible("props",x-range,y-range,2*range,2*range,680).flatMap(old=>{
  let row=LAND?.propMargin?.(old)||old;
  row=RIVER?.margin?.(row)||row;row=PONDS?.margin?.(row)||row;
  if(Math.abs(row[1]-x)>range||Math.abs(row[2]-y)>range||FORT?.clears(row)===false||LAND?.lakeSceneryClear?.(row)===false||MARSH?.allowProp(row)===false||LAND?.railSceneryClear?.(row)===false)return [];
  const box=lootCanopyBox(row);
  return box?[box]:landmarkHitboxes(row);
 }):[];
 const terrain=LAND?.visible?.({x:x-range,y:y-range},2*range,2*range)||[];
 const boxes=[...lootFixedCanopies,...frontierBoxes,...terrain.filter(s=>/^splitpine-/.test(s.file))
   .map(s=>({x:s.x,y:s.y-s.w*s.ratio/2,hw:s.w*.58,hh:s.w*s.ratio/2+8})),
  ...rockLocations.map(r=>({x:r.x,y:r.y-r.w*.4,hw:r.w*.5,hh:r.w*.5})),...landmarkSolids,...(HUNT?.obstacle?[HUNT.obstacle]:[]),
  ...(LAND?.solids(center,range)||[]),...(RIVER?.solids(center,range)||[]),...(PONDS?.solids(center,range)||[]),
  ...(MARSH?.solids(center,range)||[]),...(REGIONS?.solids(center,range)||[])
 ].filter(inRange);
 if(lootTerrainCache.size>=48)lootTerrainCache.delete(lootTerrainCache.keys().next().value);
 lootTerrainCache.set(key,boxes);
 return boxes;
}
function lootPlacementBoxes(point,radius,trees,stumps){
 const {x,y}=point,range=radius+125;
 const near=b=>Math.abs(b.x-x)<range&&Math.abs(b.y-y)<range;
 return [...lootTerrainBoxes(point),...(FORT?.solids(false,false,point)||[]),
  ...trees.filter(near).map(t=>lootTreeBox(t)),...stumps.filter(near).map(t=>lootTreeBox(t,true))
 ].filter(b=>Math.abs(b.x-x)<range+b.hw&&Math.abs(b.y-y)<range+b.hh);
}
function safeLootPoint(x,y,size=34,{trees=treeLocations,stumps=[],dropGame=null,ring=circleConfigs.length-1,margin=44}={}){
 if(!Number.isFinite(x)||!Number.isFinite(y))return null;
 const radius=dropGame?144:288;
 const point={x,y},obstacles=lootPlacementBoxes(point,radius,trees,stumps);
 const ground=(dropGame?dropGame.barricades.map(rect):[campGateLane,...farmSiteClearances,...ALL_LOOT_WALLS(),...buildings,
  ...buildings.map(effectivePlot),...(CAR?[CAR.footprint(CAR.WRECK)]:[])])
  .filter(b=>Math.abs(b.x-x)<radius+b.hw+22&&Math.abs(b.y-y)<radius+b.hh+22);
 for(let d=0;d<=radius;d+=8)for(let k=0;k<(d?16:1);k++){
  const a=k*Math.PI/8,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;
  if(px<=size/2+6||px>=WW-size/2-6||py<=size||py>=HH-28||inShelterLootZone(px,py,ring,margin)||
    ground.some(b=>hits(px,py,22,b))||!lootGroundAllowed(px,py,dropGame))continue;
  const box=lootArtBox(px,py,size),feet={x:px,y:py,hw:14,hh:14};
  if(!obstacles.some(b=>lootBoxesOverlap(b,box)||lootBoxesOverlap(b,feet)))return {x:px,y:py};
 }
 return null;
}
function lootGroundAllowed(x,y,g){
 return !LAND?.lakeInside?.(x,y)&&!RIVER?.wet?.(x,y,16)&&!PONDS?.wet?.(x,y,16)&&!MARSH?.wet?.(x,y,16);
}
function zombieDropPoint(z,g){
 return safeLootPoint(z.x,z.y,34,{trees:g.trees,stumps:g.treeStumps,dropGame:g,ring:activePerimeter(),margin:30});
}
function restoreLooseSupplies(g,supplies){
 return (Array.isArray(supplies)?supplies:[]).filter(outsideSupply).flatMap(s=>{
  const point=zombieDropPoint(s,g);
  return point?[{...s,...point}]:[];
 });
}
const ALL_LOOT_WALLS=()=>{
 if(!ALL_LOOT_WALLS.cache)ALL_LOOT_WALLS.cache=allWallSites().map(rect);
 return ALL_LOOT_WALLS.cache;
};
const playerMayEnter=()=>{
 if(PI_MODE&&!window.LastShelterPiLogin?.isVerified())return false;
 return !window.LastShelterLegal||window.LastShelterLegal.ready()||(window.LastShelterLegal.open(),false);
};
const worldText=s=>window.ShelterI18n?.tr(s)??s;
function enterWorld(){
 if(!playerMayEnter())return false;
 if(CYCLE){save.calendar=CYCLE.read(save.calendar);save.conditions=CYCLE.readCondition(save.conditions);}
 if(MISSIONS)save.missions=MISSIONS.read(save.missions);
 document.body.classList.remove("zombie-lab-active");if($("labTools"))$("labTools").hidden=true;
 document.body.classList.toggle("build-trial-active",!!constructionSave);
 const base=save.base||{}, legacy=save.legacy;
 migrateWallExpansion(base);
 if(farmVisible())save.farm=FARM.read(save.farm);
 if(KITCHEN)save.meals=KITCHEN.read(save.meals);
 const wallSites=wallSitesForSave();
 const maxHealth=healthMaximum();
 const validWalls=Array.isArray(base.walls)?base.walls:[];
 const oldIDs=legacy?.walls||[];
 const walls=wallSites.flatMap(f=>{
  const saved=validWalls.find(b=>b.site===f.id);
  if(saved&&saved.hp>0){
   const b={...f,site:f.id,open:!!saved.open,reinforced:!!saved.reinforced&&!f.gate};
   return [{...b,hp:Math.min(wallHP(b),saved.hp)}];
  }
  if(oldIDs.includes(f.id))return [{...f,site:f.id,hp:wallHP(),open:false}];
  return [];
 });
 walls.push(...validWalls.filter(b=>!b.site&&b.hp>0&&Number.isFinite(b.x)&&Number.isFinite(b.y)).slice(0,70));
 const player={x:HOME_X,y:BASE_H/2+64,r:12,speed:playerSpeed(),fire:0,dirX:0,dirY:-1};
 if(base.player&&Number.isFinite(base.player.x)&&Number.isFinite(base.player.y)){
  Object.assign(player,{x:Math.min(WW-16,Math.max(16,base.player.x)),y:Math.min(HH-16,Math.max(16,base.player.y)),dirX:base.player.dirX||0,dirY:base.player.dirY||0});
 }
 const phase=base.phase==="night"?"night":"day",treeGrove=readTreeGrove(base,legacy);
 game={photoStudio:constructionSave&&save.photoFixture?{scene:"camp",focus:null,leader:LEADERS?.entries.at(-1)?.id,zoom:1,clean:false}:null,
  buildTrial:!!constructionSave,crewTrial:!!constructionSave&&save.practiceCrew===true,crewActors:{},raid:CYCLE?.report(phase==="night"?base.raid:null),assault:phase==="night"&&!!base.assault,defenseWatch:phase==="night"?Math.max(0,Math.min(nightDuration(!!constructionSave),Number(base.defenseWatch)||0)):0,storyWatch:phase==="night"?Math.max(0,Math.min(nightDuration(!!constructionSave),Number(base.storyWatch)||0)):0,phase,elapsed:phase==="night"?Math.max(0,base.elapsed||0):0,kills:phase==="night"?base.kills||0:0,
  maxHealth,health:Math.max(1,Math.min(maxHealth,base.health??maxHealth)),player,zombies:restoreNightEnemies(base.zombies).filter(z=>phase==="night"||z.day&&z.pack),
  packTime:Math.max(0,Math.min(3600,Number(base.packTime)||0)),packDelay:Math.max(0,Math.min(8,Number(base.packDelay)||0)),
  packCursor:Math.max(0,Math.trunc(Number(base.packCursor)||0)),
  leaderSpawned:phase==="night"&&(base.leaderSpawned===true||(Array.isArray(base.zombies)&&base.zombies.some(z=>LEADERS?.get(z?.type)))),
  bullets:[],traces:[],falls:[],spawnSerial:Math.max(0,Math.trunc(base.spawnSerial)||0),nightRosterCursor:Math.max(0,Math.trunc(base.nightRosterCursor??base.spawnSerial)||0),combatMode:"axe",supplies:[],
  deer:WORLD&&typeof window!=="undefined"&&window.LastShelterDeer?window.LastShelterDeer.create(WORLD.deerSpawns,{width:WW,height:HH,cooldowns:save.deerCooldowns}):null,
  forage:forageLocations.flatMap(([id,type,x,y,amount])=>{
   const t=base.forageCooldowns?.[id],now=Date.now();
   const point=safeLootPoint(x,y,34,{trees:treeGrove.trees,stumps:treeGrove.treeStumps});
   return point?[{id,type,...point,amount,nextAt:Number.isFinite(t)&&t>now?Math.min(t,now+FORAGE_TYPES[type].cooldown):0}]:[];
  }),caches:WORLD_CACHES.flatMap(([id,type,x,y,contents])=>{
   const t=base.forageCooldowns?.[id],now=Date.now();
   const point=safeLootPoint(x,y,type==="locker"?62:56,{trees:treeGrove.trees,stumps:treeGrove.treeStumps});
   return point?[{id,type,...point,contents,nextAt:Number.isFinite(t)&&t>now?Math.min(t,now+CACHE_COOLDOWN):0}]:[];
  }),spawn:base.spawn??.7,paused:false,ended:false,
  damageFlash:0,autosave:0,...treeGrove,rocks:rockLocations.map(({id,x,y,art,w})=>{
   const regrow=Number.isFinite(base.rocks?.[id])?base.rocks[id]:0;
   return {id,x,y,art,w,hw:15,hh:9,kind:"rock",name:"صخور",regrow,cut:regrow>Date.now()};
  }),wallSites,barricades:walls,built:new Set(base.ever||oldIDs)};
 game.supplies=restoreLooseSupplies(game,base.supplies);
 if(game.phase==="night")for(const z of game.zombies)if(z.day&&z.pack){
  z.day=false;z.dayAggro=false;delete z.heardStep;z.siege=!!(game.assault&&withinCamp(player));
 }
 if(vehicleEnabled(game)){setupVehicle(game);const car=vehicleData();if(car.owned)recoverNewTerrainPosition(car,CAR.RADIUS);}
 recoverNewTerrainPosition(player,player.r);
 if(legacy){delete save.legacy;const reserve=Math.max(0,starterLeft()*5-treeLocations.length*WOOD_PER_TREE);save.wood=Math.max(save.wood,reserve)}
 placeOnFreeGround(player);
 const job=base.construction;
 const facility=job&&facilities().find(f=>f.id===(job.id==="gun"?"bench":job.id)&&level(f.id)===job.level);
 const rev=base.layout||0,oldOffset=facility&&rev<BASE_LAYOUT?oldFacilityOffset(facility.id,rev):null;
 if(oldOffset&&job.time>=0){
  const [dx,dy]=oldOffset,before=base.player??player;
  if(Number.isFinite(before.x)&&Number.isFinite(before.y)&&Math.hypot(before.x-(HOME_X+dx),before.y-(BASE_H/2+dy))<=facility.hw+facility.hh+24){
   player.x=before.x+facility.dx-dx;player.y=before.y+facility.dy-dy;
   placeOnFreeGround(player);
  }
 }
 if(facility&&interactionDistance(facility)<=AUTO_APPROACH&&Number.isFinite(job.time)&&job.time>=0&&job.time<workDuration(facility)){
  beginWork(facility);
  if(game.work){game.work.savedTime=job.time;if(!game.work.walk)game.work.time=job.time}
 }
 const mining=base.mining,rock=mining&&game.rocks.find(r=>r.id===mining.id&&!r.cut);
 const oldRock=rock&&rev<=6&&layout6Rock[rock.id];
 if(!game.work&&oldRock&&base.player&&Math.hypot(base.player.x-oldRock[0],base.player.y-oldRock[1])<=55){
  player.x=base.player.x+rock.x-oldRock[0];player.y=base.player.y+rock.y-oldRock[1];placeOnFreeGround(player);
 }
 if(!game.work&&rock&&interactionDistance(rock)<=AUTO_APPROACH&&Number.isFinite(mining.time)&&mining.time>=0&&mining.time<workDuration(rock)){
  beginWork(rock);
  if(game.work){game.work.savedTime=mining.time;if(!game.work.walk)game.work.time=mining.time}
 }
 const pending=base.pendingWall;
 if(!game.work&&pending&&Number.isFinite(pending.time)&&pending.time>=0){
  const builtWall=game.barricades.find(b=>b.site===pending.id),site=game.wallSites.find(f=>f.id===pending.id);
  const migrating=pending.kind==="wall"&&!builtWall?site:builtWall;
  if(migrating&&rev<6){
   const previous=validWalls.find(w=>w.site===pending.id&&Number.isFinite(w.x)&&Number.isFinite(w.y))||oldWallPosition(migrating,rev);
   const before=base.player??player;
   if(previous&&Number.isFinite(before.x)&&Number.isFinite(before.y)&&Math.hypot(before.x-previous.x,before.y-previous.y)<(migrating.hw||28)+(migrating.hh||8)+49){
    player.x=before.x+migrating.x-previous.x;player.y=before.y+migrating.y-previous.y;placeOnFreeGround(player);
   }
  }
  const target=pending.kind==="wall"&&!builtWall?site:pending.kind==="repair"&&builtWall?findRepairTarget({...builtWall,kind:"wall"}):pending.kind==="reinforce"&&builtWall&&!builtWall.gate&&!builtWall.reinforced?reinforceTarget(builtWall):null;
  if(target&&interactionDistance(target)<=AUTO_APPROACH&&pending.time<workDuration(target)){
   beginWork(target);
   if(game.work){game.work.savedTime=pending.time;if(!game.work.walk)game.work.time=pending.time}
  }
 }
 for(const f of facilities())if(level(f.id))facilitySprite(f,level(f.id));
 for(const id of ["facility-plot","facility-worksite","wall-foundation","side-timber","side-metal","farm-strip","story-radio","recycler"])WORLD_ART?.asset(id);
 show("gameScreen");$("fieldUpgrade").hidden=true;resizeCanvas();setCombatMode(constructionSave?"rifle":save.armory.equipped,{remember:false});refreshHud();persist();
 last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);
}
function withinCamp(p){const g=circleConfigs[activePerimeter()];return Math.abs(p.x-HOME_X)<=Math.max(510,g.bx+70)&&Math.abs(p.y-BASE_H/2)<=Math.max(415,g.by+65);}
function startNight({auto=false}={}){
 const g=game;
 if(!g||g.photoStudio||g.paused||g.phase!=="day"||(!auto&&(g.work||starterLeft())))return false;
 if(!auto&&!withinCamp(g.player)){toast("ارجع قرب الملجأ لبدء الليل");return false;}
 if(g.work){const tr=g.trees.find(t=>t.id===g.work.target.id);if(tr)tr.flip=false;g.work=null;}
 g.assault=!!CYCLE&&!g.buildTrial&&!(storyAllowed()&&storyData().stage==="watch"&&!starterLeft());
 g.raid=CYCLE?.report();g.defenseWatch=0;g.siegeChoices=null;
 const rebuild=rebuildAllowed()&&REBUILD.arm(save.reconstruction,save.night);
 if(rebuild)save.reconstruction=rebuild;
 g.phase="night";g.elapsed=0;g.kills=0;g.storyWatch=0;g.spawn=storyPlan()?.spawnStart??.8;
 g.bullets=[];g.zombies=expeditionPack(g);
 // Roamers kept their daytime restriction at sunset. When a pack already
 // occupied the night slots, it could wait harmlessly outside all night.
 for(const z of g.zombies)if(z.day){
  z.day=false;z.dayAggro=false;delete z.heardStep;z.siege=!!(g.assault&&withinCamp(g.player));
  // Routes have a phase-relative clock; a prior day route cannot expire at night.
  zombieNavigation.delete(z);zombieShoreRoutes.delete(z);
 }
 g.falls=[];g.spawnSerial=0;g.nightRosterCursor=0;g.leaderSpawned=false;g.player.axeSwing=null;g.player.pendingArrow=null;g.player.bowPose=null;g.huntBear=null;
 if(g.towerTrial){
  const f=effectivePlot(buildings.find(b=>b.id==="sentinel")),edge=HOME_X+circleConfigs[activePerimeter()].bx;
  // Put one practice target in the open east court, within reach of the platform.
  for(const dy of [38,-43,76,-76]){
   const x=Math.min(edge-48,f.x+124),y=f.y+dy;
   if(solids({x,y}).some(b=>hits(x,y,13,b)))continue;
   g.zombies.push({x,y,type:"walker",hp:13,maxHp:13,speed:36,damage:7,r:12,attack:0});
   break;
  }
 }
 playCue("night");persist();refreshHud();toast(auto&&!withinCamp(g.player)?"حلّ الظلام! ارجع للملجأ للدفاع عنه":"بدأت الليلة "+save.night,{urgent:true});return true;
}
function finishNight(won){
 const g=game;if(g.phase!=="night")return;
 if(g.towerRide)leaveCombatTower(g);
 const n=save.night,k=g.kills,stock=perks("scavenger"),bonus=Math.floor((30+4*n)*(1+(stock.nightBonusPercent??level("scavenger")*8)/100));
 const stockCoins=COINS?(stock.dawnCoins||0):0,stockMed=stock.dawnMed||0;
 const stockNote=[stockCoins?`+${stockCoins} عملات`:"",stockMed?`+${stockMed} إسعاف`:""].filter(Boolean).join(" و");
 const duration=nightDuration();
 const rebuildResult=rebuildAllowed()&&REBUILD.dawn(save.reconstruction,{night:n,won,seconds:g.defenseWatch||0});
 if(rebuildResult)save.reconstruction=rebuildResult;
 const tale=storyAllowed()?STORY.dawn(storyData(),{won,time:g.storyWatch||0,duration}):null;
 const nightEvent=won?{type:"night-win",night:n,campSeconds:g.defenseWatch||0,duration,kills:k}:null;
 if(CYCLE&&!g.buildTrial){save.lastRaid=CYCLE.report(g.raid);CYCLE.dawn(save.calendar);}
 g.assault=false;g.siegeChoices=null;
 if(tale&&tale.next.stage!==storyData().stage)save.story=tale.next;
 g.phase="day";g.elapsed=0;g.daySpawn=undefined;g.kills=0;g.zombies=won?expeditionPack(g).map(z=>{
  z.day=true;zombieNavigation.delete(z);zombieShoreRoutes.delete(z);return z;
 }):[];g.falls=[];g.bullets=[];g.traces=[];g.player.axeSwing=null;g.work=null;g.damageFlash=0;
 if(won){
  if(nightEvent)missionEvent(nightEvent);
  if(!playSfx("eventSurvived",{gain:.66}))playCue("dawn");earnCoins("night",n);save.night++;save.bestNight=Math.max(save.bestNight,n);save.wood+=bonus;save.scrap+=Math.floor(bonus*.55);
  if(n%2===0)save.med++;
  save.med+=stockMed;if(stockCoins)save.coins=COINS.read(wallet()+stockCoins);
  if(tale?.bonus){save.wood+=tale.bonus.wood;save.scrap+=tale.bonus.scrap;save.med+=tale.bonus.med;}
  gain(18+3*n,48+8*n);
 }else{
  playSfx("survivorFall",{gain:.60});playSfx("eventDefeat",{gain:.75});
  if(g.driving)parkVehicle(g,true);
  g.player.x=HOME_X;g.player.y=BASE_H/2+64;
  placeOnFreeGround(g.player);
 }
 g.health=won?Math.min(g.maxHealth,g.health+30+(perks("health").dawnHeal||0)):g.maxHealth;
 g.paused=true;keys={};persist();refreshHud();
 showModal(`<div class="building-panel"><h2>${won?"أشرقت الشمس!":"عدت إلى الملجأ"}</h2><p>${won?`نجوت من الليلة ${n} · ${k} زومبي · +${bonus} خشب و+${Math.floor(bonus*.55)} خردة${stockNote?" · من المخزن: "+stockNote:""}`:`لم تنجُ في الليلة ${n}. تقدمك ومبانيك محفوظة، والسور المتضرر يحتاج إصلاحًا.`}</p>${raidSummary(g.raid)}${rebuildResult?'<p>'+(rebuildResult.phase==="reward"?"اكتمل مشروع الإعمار. استلم جائزته من لوحة الإعمار.":"محاولة الدفاع لم تكتمل. تجهيزات المشروع محفوظة للمحاولة التالية.")+'</p>':""}<div class="building-actions">${rebuildAllowed()?'<button type="button" class="secondary" id="rebuildDawn">لوحة الإعمار</button>':""}<button class="primary" id="backToDay">${glyph("play")}متابعة النهار</button></div></div>`);
 if($("rebuildDawn"))$("rebuildDawn").onclick=()=>showRebuild("dawn");
 if(tale?.scene){$("backToDay").textContent="شاهد نهاية النداء الأخير";$("backToDay").onclick=()=>playStoryScene(tale.scene,resumeGame);return;}
 if(tale?.missed)$("modalContent").querySelector?.(".building-panel")?.insertAdjacentHTML("beforeend","<p>لم تُؤمّن طريق الناجين قرب الملجأ مدة كافية. حاول مجددًا في الليلة التالية.</p>");
 $("backToDay").onclick=resumeGame;
}
function refreshHud(){
 if(game&&!game.lab)refreshVehicleHud(game);
 const g=game,night=g.phase==="night";
 if(g.batchingHud){g.batchingHud.pending=true;return;}
 const brief=window.LastShelterQuietCards,now=brief?performance.now():0;
 syncCameraZoom();
 const board=$("rebuildLive"),project=rebuildAllowed()?save.reconstruction:null;
 if(board){
  board.hidden=!(project&&project.phase!=="idle");
  if(!board.hidden){
   const text=project.phase==="defense"?"حراسة الإعمار "+fmt(Math.min(REBUILD.campSeconds,Math.floor(g.defenseWatch||0)))+" / 03:00"
    :project.phase==="reward"?"مكافأة الإعمار جاهزة":"مشروع الإعمار";
   if(board.textContent!==text)board.textContent=text;
  }
 }
 $("combatTimer").hidden=!!g.photoStudio||!night&&!g.lab;
 $("waveTimeline").hidden=!!g.photoStudio||!night&&!g.lab;
 refreshTowerHud(g);
 const dayClock=$("worldClock"),missionsBtn=$("sideMissions"),interact=$("missionInteract");
 dayClock.hidden=!CYCLE||!!g.lab||!!g.buildTrial;
 missionsBtn.hidden=!missionsAllowed();
 $("sideCrew").hidden=!crewAllowed(g);
 $("sideStory").hidden=!storyAllowed();
 $("coinWallet").hidden=!COINS||!!g.lab;
 if(COINS&&!g.lab){
  const count=wallet();$("coinCount").textContent=count;
  const target=$("supplyCoinCount");if(target&&target.textContent!==String(count))target.textContent=count;
 }
 if(g.lab){
  $("nightBtn").hidden=true;$("waypointHint").hidden=true;g.wayfinderTarget=null;$("worldMission").hidden=true;interact.hidden=true;
  if($("worldMissionOffer"))$("worldMissionOffer").hidden=true;
  $("accountTag").textContent="ساحة الاختبار";$("characterTag").textContent=g.lab.mode==="all"?`الأنواع ${g.lab.count}`:ROSTER.get(g.lab.mode).name;
  brief?.mark(g,$("tutorial"),"tutorial",g.lab.result||"lab-intro",now,3600);
  $("tutorial").textContent=g.lab.result||(g.shopTrial?"تجربة المتجر · لا تخصم Pi ولا تغيّر حفظك":"تجربة منفصلة · لا تغيّر حفظك");
  $("health").textContent=Math.max(0,Math.ceil(g.health));$("kills").textContent=g.kills;$("timer").textContent=fmt(Math.floor(g.elapsed));
  $("waveProgress").style.width=Math.min(100,100*g.kills/g.lab.count)+"%";
  return;
 }
 $("sideFarm").hidden=!farmVisible();
 $("accountTag").textContent="الحساب "+account();$("characterTag").textContent="الشخصية "+character();
 const atCamp=withinCamp(g.player);
 const wallIncomplete=starterLeft()>0;
 $("nightBtn").hidden=!!g.photoStudio||night||!atCamp||wallIncomplete;$("nightBtn").disabled=wallIncomplete||!!g.work;
 const nav=$("waypointHint"),target=currentWaypoint(),wayfinder=window.LastShelterPiWayfinder;
 const language=window.ShelterI18n?.getLanguage?.()??document.documentElement.lang??"en";
 const steps=wayfinder?.remainingSteps(g.player,target)??null;
 g.wayfinderTarget=target;g.wayfinderLanguage=language;
 const hint=steps===null?"":wayfinder.formatSteps(steps,language)+" "+worldText("خطوة");
 nav.hidden=!hint||!!g.buildTrial||!!g.photoStudio||!!window.LastShelterPlayHud?.isHidden?.();
 if(nav.textContent!==hint)nav.textContent=hint;
 if(!dayClock.hidden){
  const remaining=Math.max(0,night?nightDuration()-g.elapsed:CYCLE.DAY_SECONDS-save.calendar.elapsed);
  const text=`${CYCLE.clock(save.calendar,g.phase,g.elapsed,nightDuration())} · ${night?"الفجر":"الظلام"} ${fmt(Math.ceil(remaining))}`;
  const value=$("worldClockTime");if(value.textContent!==text)value.textContent=text;
  dayClock.classList.toggle("urgent",remaining<=20);
 }
 const missionTag=$("worldMission"),m=missionActive(),offerBtn=$("worldMissionOffer");
 missionTag.hidden=!m||!!night;
 if(offerBtn){
  const next=missionOffer(g);offerBtn.hidden=!next||!!brief&&!brief.brief(g,"offer",next?.id,now,6100);
  if(next&&offerBtn.dataset.missionId!==next.id){
   offerBtn.dataset.missionId=next.id;
   $("worldMissionOfferName").textContent=worldText(next.title);
  }
 }
 const canAct=m?.target&&(m.status==="ready"||m.step?.type==="search")&&!night&&!g.work
  &&Math.hypot(m.target.x-g.player.x,m.target.y-g.player.y)<=m.target.r;
 interact.hidden=!canAct;
 if(canAct){const x=$("missionInteractLabel"),label=m.status==="ready"?"سلّم المهمة":m.step?.speaker?"تحدّث مع سلمى":"افحص الموقع";if(x.textContent!==label)x.textContent=label;}
 if(m&&!night){const text=m.step?.label||"سلّم المهمة في الملجأ";const progress=m.step&&m.contract?` · ${m.progress} / ${m.total}`:"";const value=text+progress+(m.remaining===null?"":` · ${fmt(Math.ceil(m.remaining))}`);if(missionTag.textContent!==value)missionTag.textContent=value;}
 $("nightLabel").textContent="ابدأ الليلة "+save.night;
 $("tutorial").textContent=g.photoStudio?photoTitle():(g.buildTrial?"اختبار البناء · ":"")+(night?"الليلة "+save.night+" · اصمد حتى الفجر":explorationLabel(g.player)||goalText());
 if(brief){
  const note=$("tutorial");
  brief.mark(g,note,"tutorial",night?"night-"+save.night:note.textContent,now,3900);
  brief.mark(g,missionTag,"mission",!m||night?null:[m.id??m.contract?.id,m.step?.label,m.status,m.progress].join("|"),now,4300);
 }
 $("health").textContent=Math.max(0,Math.ceil(g.health))+" / "+g.maxHealth;
 const meter=$("sprintSkillMeter"),charge=SKILLS?.staminaSeconds(skillRank("stamina"))||0;
 if(meter){meter.hidden=!charge||g.buildTrial;if(!meter.hidden){meter.max=charge;meter.value=g.player.sprintCharge??charge;}}
 $("kills").textContent=g.kills;$("timer").textContent=fmt(night?Math.max(0,Math.ceil(nightDuration()-g.elapsed)):0);
 $("waveProgress").style.width=(night?Math.min(1,g.elapsed/nightDuration())*100:0)+"%";
 $("energy").textContent=energy();$("wood").textContent=save.wood;$("scrap").textContent=save.scrap;$("med").textContent=save.med;$("stone").textContent=save.stone;
}
function nightSpawnPoint(siege,clearance=18,avoidEnemies=false){
 const angle=Math.floor(Math.random()*8)*Math.PI/4;
 const ring=activePerimeter(),edge=circleConfigs[ring],player=game.player;
 const remote=WORLD&&!withinCamp(player)&&!siege;
 const origin=remote?player:{x:HOME_X,y:BASE_H/2};
 // Evaluate the intersection separately for each bearing. Reusing the
 // first bearing's distance skipped some walls and stranded other waves.
 for(const extra of [0,58,116])for(let i=0;i<8;i++){
  const theta=angle+i*Math.PI/4,vx=Math.cos(theta),vy=Math.sin(theta);
  const reach=remote?244+extra:Math.min((edge.bx+55+extra)/Math.max(.001,Math.abs(vx)),(edge.by+55+extra)/Math.max(.001,Math.abs(vy)));
  const x=Math.max(clearance,Math.min(WW-clearance,origin.x+vx*reach+(Math.random()-.5)*24));
  const y=Math.max(clearance,Math.min(HH-clearance,origin.y+vy*reach+(Math.random()-.5)*24));
  if((remote||Math.abs(x-origin.x)>edge.bx+clearance||Math.abs(y-origin.y)>edge.by+clearance)&&
     Math.hypot(x-player.x,y-player.y)>(remote?145:104)&&!solids({x,y}).some(b=>hits(x,y,clearance,b))&&
     (!avoidEnemies||!game.zombies.some(z=>!z.dead&&Math.hypot(z.x-x,z.y-y)<z.r+clearance+6)))return {x,y};
 }
 return null;
}
function pendingLeader(g){
 return !g.lab&&!g.buildTrial&&!g.leaderSpawned?LEADERS?.scheduled(save.night):null;
}
function spawnLeader(g,q){
 if(g.phase!=="night"||g.elapsed<q.arrival||g.leaderSpawned||g.zombies.some(z=>!z.dead&&LEADERS?.get(z.type)))return false;
 const spot=nightSpawnPoint(q.breach>1,q.r+3,true);
 if(!spot)return false;
 const leader=LEADERS.make(q.id,spot.x,spot.y);
 g.zombies.push(leader);g.leaderSpawned=true;playSfx("eventLeader",{gain:.7});
 toast(LEADERS.announce(q),{urgent:true});persist();
 return true;
}
function spawnZombie(){
 const n=save.night,live=new Set(game.zombies.filter(z=>!z.dead).map(z=>z.type||"walker"));
 const cursor=game.nightRosterCursor??0,choice=ROSTER?.nextNight(n,cursor,live)
  ??(!ROSTER&&!live.has("walker")?{type:"walker",cursor:0}:null);
 if(!choice)return false;
 const siege=!!game.assault&&game.spawnSerial%3!==2,spot=nightSpawnPoint(siege);
 if(!spot)return false;
 const {x,y}=spot,serial=game.spawnSerial++,scale=1+Math.min(n-1,20)*.05,type=choice.type;
 game.nightRosterCursor=choice.cursor;
 const fresh=ROSTER?.make(type,x,y,scale,(serial*.73)%2.1);
 if(fresh){fresh.siege=siege;game.zombies.push(fresh);return true;}
 const stats={walker:[24,56,17],runner:n===1?[17,72,12]:[20,80,19],tank:[64,42,24]}[type];
 game.zombies.push({x,y,type,hp:stats[0]*scale,maxHp:stats[0]*scale,speed:stats[1],damage:stats[2]*scale,r:type==="tank"?17:12,attack:0,siege});
 return true;
}
function vehicleEnabled(g=game){return !!(CAR&&WORLD&&g&&!g.lab&&(!g.buildTrial||g.pickupTrial)&&!g.photoStudio&&!g.fogRescue&&!g.doorTrial&&g.forage);}
function vehicleData(){return save.vehicle??=CAR.read(null,WW,HH);}
const VEHICLE_REPAIR_ACCOUNT_LEVEL=5;
const vehicleMissionLockText="تُفتح مهمة إصلاح السيارة عند بلوغ مستوى الحساب ٥.";
// Keep the wreck as scenery and retain older collections. Only the mission is gated;
// already-owned vehicles and the Pi release keep their existing behavior.
function vehicleMissionAvailable(){return (save.vehicle?.owned===true||account()>=VEHICLE_REPAIR_ACCOUNT_LEVEL);}
function setupVehicle(g){
 const free=(x,y,r)=>x>r&&x<WW-r&&y>r&&y<HH-r&&!solids({x,y}).some(b=>hits(x,y,r,b));
 const supplyGround=(x,y,r)=>!inShelterLootZone(x,y,circleConfigs.length-1,54)&&free(x,y,r)&&
  !lootPlacementBoxes({x,y},0,g.trees,g.treeStumps||[]).some(b=>lootBoxesOverlap(lootArtBox(x,y,r*2),b));
 g.carWreck=CAR.freePoint(CAR.WRECK,CAR.RADIUS+8,free);
 g.carDepot=CAR.freePoint(CAR.DEPOT,22,supplyGround);
 g.carParts=CAR.PARTS.map(p=>CAR.freePoint(p,20,supplyGround)).filter(Boolean);
}
function placeTrialPickup(g,p,direct){
 const car=vehicleData(),route=[{x:1045,y:1080},{x:1800,y:940},{x:1660,y:1150},{x:1160,y:1100}];
 const points=direct?route:[{x:p.x+116,y:p.y+56},{x:p.x-116,y:p.y+56},{x:p.x+115,y:p.y-50},...route];
 const clear=(x,y,r)=>
  x>=r&&y>=r&&x<=WW-r&&y<=HH-r&&
  !solids({x,y}).some(b=>!b.parkedVehicle&&hits(x,y,r,b));
 for(const center of points){
  const site=CAR.freePoint(center,42,(x,y,r)=>clear(x,y,r)&&clear(x,y+43,15)&&Math.hypot(x-p.x,y-p.y)>55);
  if(!site)continue;
  Object.assign(car,{x:site.x,y:site.y,heading:0});
  if(direct){p.x=site.x;p.y=site.y+43;}
  return;
 }
 // Use the normal terrain-cleared wreck if all trial pads are obstructed.
 if(g.carWreck){car.x=g.carWreck.x;car.y=g.carWreck.y;if(direct){p.x=car.x;p.y=car.y+43;}}
}
function parkedVehicleObstacle(g){
 if(!vehicleEnabled(g)||g.driving)return [];
 const vehicle=vehicleMarker(g);
 return vehicle?[CAR.footprint(vehicle)]:[];
}
function clearParkedShelterCar(g,slab,outward){
 if(!vehicleEnabled(g)||!vehicleData().owned)return;
 const car=vehicleData(),bounds=CAR.footprint(car);
 if(Math.abs(bounds.x-slab.x)>=bounds.hw+slab.hw||Math.abs(bounds.y-slab.y)>=bounds.hh+slab.hh)return;
 // A vehicle can be left across an open gate. Roll it clear to the same side
 // rather than leaving its saved position inside the newly closed obstacle.
 const side=Math.sign(car.y-slab.y)||outward;
 const colliders=solids(car).filter(b=>!b.parkedVehicle);
 const occupied={x:g.player.x,y:g.player.y,hw:g.player.r,hh:g.player.r};
 for(const gap of [4,12,23,39,62,96,140])for(const offset of [0,-12,12,-24,24,-42,42]){
  const p={x:car.x+offset,y:slab.y+side*(slab.hh+bounds.hh+gap)-4},next=CAR.footprint(p);
  if(p.x<bounds.hw||p.y<bounds.hh||p.x>WW-bounds.hw||p.y>HH-bounds.hh||
   [occupied,...colliders].some(b=>Math.abs(next.x-b.x)<next.hw+b.hw&&Math.abs(next.y-b.y)<next.hh+b.hh))continue;
  car.x=p.x;car.y=p.y;return;
 }
}
function vehicleMarker(g=game){
 if(!vehicleEnabled(g))return null;
 const s=vehicleData();
 if(!s.owned)return g.carWreck;
 const p=g.driving?g.player:s;
 return {id:CAR.WRECK.id,name:"سيارتك",label:"المركبة التي أصلحتها ومكان ركنها الحالي.",x:p.x,y:p.y};
}
function vehicleDestinations(g=game){
 if(!vehicleEnabled(g)||!vehicleMissionAvailable())return [];
 const s=vehicleData();
 if(!s.started)return [];
 const marker=vehicleMarker(g),rows=[];
 if(marker&&!g.driving)rows.push(marker);
 if(s.inspected&&!s.owned)rows.push(...(g.carParts||[]).filter(p=>!s.parts.includes(p.id)));
 if(s.owned&&g.carDepot)rows.push(g.carDepot);
 return rows;
}
function vehicleScenery(g){
 if(!vehicleEnabled(g))return [];
 const s=vehicleData(),m=vehicleMarker(g),rows=[];
 if(m)rows.push({kind:"vehicle",x:m.x,y:m.y,art:s});
 if(vehicleMissionAvailable()&&s.inspected&&!s.owned)for(const p of g.carParts||[])if(!s.parts.includes(p.id))rows.push({...p,kind:"vehicle-point"});
 if(s.owned&&g.carDepot)rows.push({...g.carDepot,kind:"vehicle-point"});
 return rows;
}
function vehicleAction(g=game){
 if(!vehicleEnabled(g)||!vehicleMissionAvailable()||g.ended||g.work||g.towerRide||g.fortVisit||g.farmGesture||carTransition(g))return null;
 if(g.driving)return {kind:"park",label:"انزل من السيارة"};
 const p=g.player,s=vehicleData(),marker=vehicleMarker(g);
 if(CAR.near(p,marker,60))return {kind:"car",label:s.owned?"السيارة والصندوق":s.inspected?"إصلاح السيارة":"افحص السيارة"};
 if(g.phase!=="day")return null;
 if(s.inspected&&!s.owned){
  const spot=(g.carParts||[]).find(x=>!s.parts.includes(x.id)&&CAR.near(p,x,48));
  if(spot)return {kind:"part",spot,label:"استلم "+spot.name};
 }
 if(s.owned&&CAR.near(p,g.carDepot,52))return {kind:"depot",label:"نقطة الوقود"};
 return null;
}
function pickupLimitControl(id,visible,owner,key){
 const select=$(id);if(!select||!VL||typeof select.replaceChildren!=="function")return;
 select.hidden=!visible;
 if(!visible)return;
 const lang=window.ShelterI18n?.getLanguage?.()||"en";
 if(select.dataset.locale!==lang){
  select.dataset.locale=lang;
  select.setAttribute("aria-label",defenseText("حد سرعة السيارة","Pickup speed limit"));
  select.replaceChildren(...[
   ["slow","بطيئة · ٣٥٪","Slow · 35%"],
   ["normal","متوسطة · ٦٥٪","Normal · 65%"],
   ["full","كاملة · ١٠٠٪","Full · 100%"]
  ].map(([v,ar,en])=>new Option(defenseText(ar,en),v)));
 }
 const value=VL.cap(owner[key]);
 if(select.value!==value)select.value=value;
 select.onchange=()=>{owner[key]=VL.cap(select.value);};
}
function refreshVehicleHud(g){
 const control=$("vehicleInteract"),badge=$("vehicleFuel");
 if(!control||!badge)return;
 const q=vehicleAction(g);
 control.hidden=!q;badge.hidden=!g.driving||!vehicleEnabled(g);
 pickupLimitControl("vehicleSpeedLimit",!!g.driving&&vehicleEnabled(g)&&!carTransition(g),g,"pickupPace");
 if(q&&$("vehicleInteractLabel").textContent!==q.label)$("vehicleInteractLabel").textContent=q.label;
 if(g.driving&&vehicleEnabled(g)){
  const t="وقود السيارة · "+Math.ceil(vehicleData().fuel)+"٪";
  if(badge.textContent!==t)badge.textContent=t;
 }
 document.body.classList.toggle("vehicle-driving",!!g.driving);
}
function driveStep(g,dx,dy,pace,dt){
 const p=g.player,s=vehicleData();if(s.fuel<=0)return;
 const x=p.x,y=p.y,step=Math.min(CAR.SPEED*pace*(VL?.limit(g.pickupPace)??1)*dt,s.fuel/CAR.RATE);
 moveBody(p,dx*step,dy*step);
 const d=Math.hypot(p.x-x,p.y-y);
 const fx=g.carFX;
 if(fx){
  if(step>1.2&&d<step*.37&&fx.previousSpeed>24&&!fx.bump){playSfx("campaignVehicleImpact",{gain:.57});fx.bump=true;}
  else if(d>=step*.75)fx.bump=false;
  fx.onLooseRoad=d>.4&&playerOnSoil(g,p,true);
 }
 if(d>.001){s.heading=Math.atan2(p.y-y,p.x-x);p.dirX=dx;p.dirY=dy;s.x=p.x;s.y=p.y;
  const fx=g.carFX;if(fx){fx.speed=d/dt;VL?.kickDust(fx,x,y,d,(p.x-x)/d,(p.y-y)/d,(x,y)=>playerOnSoil(g,{x,y},true));}
  if(CAR.spend(s,d)<=0){playSfx("ui_error",{gain:.52});persist();toast("نفد الوقود · انزل وزوّد السيارة بالعلبة");}}
}
function carTransition(g){return !!g?.carFX&&["settle","entry","ignition","exit"].includes(g.carFX.stage);}
function startDriving(){
 const g=game,s=vehicleEnabled(g)&&vehicleData(),m=vehicleMarker(g),p=g?.player;
 if(!s?.owned||!g.paused||g.ended||g.driving||carTransition(g)||!CAR.near(p,m,60))return false;
 if(s.fuel<=0){playSfx("campaignIgnitionFail",{gain:.70});toast("نفد الوقود · زوّد السيارة قبل القيادة");return false;}
 if(solids(m).some(b=>!b.parkedVehicle&&hits(m.x,m.y,CAR.RADIUS,b))){toast("لا توجد مساحة كافية للقيادة هنا");return false;}
 if(VL){
  const art=window.LastShelterVehicleTurnArt,car={...s,skin:"rust"},obstacles=solids(m).filter(b=>!b.parkedVehicle);
  const plan=VL.boardingPlan(car,p,(a,b)=>!!zombieTrace(a,b,10,obstacles));
  if(!plan){toast(defenseText("باب السائق محجوب. اقترب من الجهة الأخرى.","The driver’s door is blocked. Approach from the other side."));return false;}
  const fx=g.carFX??={time:0,dustTrail:[],dustDistance:0,dustSerial:0,speed:0};
  fx.car=car;fx.doorSpot=plan.spot;fx.boardPath=plan.path;
  fx.actor={x:p.x,y:p.y,dirX:p.dirX,dirY:p.dirY};
  fx.role="survivor";fx.stage="settle";fx.phaseTime=0;
  if(!fx.sfx){
   const volume=window.LastShelterGameAudio?.snapshot?.();
   fx.sfx=window.VehicleLabAudio?.create({volume:(volume?.master??1)*(volume?.effects??1)*.87,reviewed:window.LastShelterReviewedAudio});
  }
  if(sound)fx.sfx?.unlock();
  art?.warmDoor(s.heading);vf()?.preload(["survivor"],[]);
 }
 p.x=m.x;p.y=m.y;p.r=CAR.RADIUS;p.axeSwing=null;p.pendingArrow=null;p.bowPose=null;g.driving=true;
 if(save.waypoint===CAR.WRECK.id)delete save.waypoint;
 persist();resumeGame();return true;
}
function tickCampaignVehicle(g,dt){
 const fx=g.carFX;if(!fx)return;
 fx.time+=dt;fx.phaseTime+=dt;fx.previousSpeed=fx.speed;fx.speed=0;fx.onLooseRoad=false;
 for(let i=fx.dustTrail.length-1;i>=0;i--)if(fx.time-fx.dustTrail[i].time>=fx.dustTrail[i].life)fx.dustTrail.splice(i,1);
 const t=fx.phaseTime;
 if(fx.stage==="settle"){
  if(VL.followBoarding(fx.actor,fx.boardPath,dt*142)){fx.stage="entry";fx.phaseTime=0;}
 }else if(fx.stage==="entry"){
  if(sound&&t>=.93&&t-dt<.93)fx.sfx?.event("door-close");
  if(t>=1.19){fx.stage="ignition";fx.phaseTime=0;if(sound)fx.sfx?.event("ignition");}
 }else if(fx.stage==="ignition"&&t>=1.82){fx.stage="driving";fx.phaseTime=0;}
 else if(fx.stage==="exit"){
  if(sound&&t>=.86&&t-dt<.86)fx.sfx?.event("door-close");
  if(t>=1.05){fx.stage="walk";fx.phaseTime=0;}
 }
}
function parkVehicle(g=game,forced=false){
 if(!g?.driving||(!forced&&carTransition(g)))return false;
 const p=g.player,s=vehicleData(),obs=solids(p),footprint=CAR.footprint(p);
 const angles=[1,-1,2,-2,0,3,-3,4].map(z=>s.heading+z*Math.PI/4);
 let exit=null;
 for(const d of [36,47,63]){
  exit=angles.map(a=>({x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d})).find(q=>
   q.x>=12&&q.y>=12&&q.x<=WW-12&&q.y<=HH-12&&!hits(q.x,q.y,12,footprint)&&!obs.some(b=>hits(q.x,q.y,12,b))&&!zombieTrace(p,q,10,obs));
  if(exit)break;
 }
 if(!exit&&!forced){toast("لا يوجد مكان آمن للنزول · حرّك السيارة قليلًا");return false;}
 s.x=p.x;s.y=p.y;g.driving=false;p.r=12;
 if(exit&&!forced){p.x=exit.x;p.y=exit.y;}
 const fx=g.carFX;
 if(fx){
  fx.sfx?.engine(0,false);fx.dustDistance=0;
  fx.car={...s,skin:"rust"};fx.phaseTime=0;fx.stage=forced?"walk":"exit";
  const q=window.LastShelterVehicleTurnArt?.station(fx.car);
  if(q&&exit)fx.doorSpot={...q,x:exit.x,y:exit.y};
  if(forced)fx.sfx?.stop();
 }
 if(!forced){persist();refreshHud();toast("ركنت السيارة · مكانها محفوظ على الخريطة");}
 return true;
}
function trackVehicle(id){
 const g=game;if(!vehicleEnabled(g)||!vehicleMissionAvailable()||!g.paused)return;
 const s=vehicleData();s.started=true;
 if(!vehicleDestinations(g).some(x=>x.id===id))return;
 save.waypoint=id;persist();resumeGame();
}
function interactVehicle(){
 const g=game,q=vehicleAction(g);if(!q||g.paused)return;
 const s=vehicleData();
 if(q.kind==="park"){parkVehicle(g);return;}
 if(q.kind==="part"){
  if(CAR.find(s,q.spot.id)){if(save.waypoint===q.spot.id)save.waypoint=vehicleDestinations(g).find(p=>p.id.startsWith("vehicle-part-"))?.id||CAR.WRECK.id;
   playSfx("pickup",{gain:.65});persist();refreshHud();toast("حصلت على "+q.spot.name);}
  return;
 }
 if(q.kind==="car"&&!s.inspected){
  if(g.phase!=="day"){toast("افحص السيارة بعد الفجر");return;}
  s.started=s.inspected=true;
  if(save.waypoint===CAR.WRECK.id)save.waypoint=g.carParts[0]?.id||CAR.WRECK.id;
  persist();
 }
 if(freezeForPanel())showVehicle();
}
function vehicleBagCard(){
 if(!vehicleMissionAvailable())return `<section class="bag-hunt vehicle-card" aria-labelledby="carBagTitle"><h3 id="carBagTitle">رحلة السيارة</h3><p>${vehicleMissionLockText}</p></section>`;
 const s=vehicleData();return `<section class="bag-hunt vehicle-card" aria-labelledby="carBagTitle"><h3 id="carBagTitle">رحلة السيارة</h3><p>${s.owned?"الاستكشاف ونقل المؤن بصندوق السيارة.":s.inspected?`جمعت ${s.parts.length} من ٣ قطع للإصلاح.`:"اعثر على سيارة مهجورة قرب الطريق الجنوبي."}</p><button class="secondary" type="button" id="bagVehicleOpen">${glyph("vehicle")} ${s.owned?"سيارتك":"مهمة السيارة"}</button></section>`;
}
function showVehicle(){
 const g=game;if(!vehicleEnabled(g)||!vehicleMissionAvailable()||!g.paused)return;
 const s=vehicleData(),p=g.player,m=vehicleMarker(g),near=CAR.near(p,m,60),atDepot=CAR.near(p,g.carDepot,52);
 const day=g.phase==="day",canFix=day&&near&&s.inspected&&!s.owned&&!CAR.needs(s).length&&save.scrap>=CAR.REPAIR_SCRAP;
 const parts=(g.carParts||[]).map(q=>`<li><strong>${q.name}</strong><small>${q.place} · ${s.parts.includes(q.id)?"تم العثور عليها":"لم تجمعها"}</small>${!s.parts.includes(q.id)?`<button class="secondary" type="button" data-track-car="${q.id}">تتبّع</button>`:""}</li>`).join("");
 const cargo=CAR.ITEMS.map(id=>`<li><div><strong>${CAR.labels[id]}</strong><small>الحقيبة ${save[id]} · الصندوق ${s.cargo[id]}</small></div><div><button class="secondary" type="button" data-car-put="${id}" ${!near||g.driving||save[id]<=0||CAR.total(s)>=CAR.CAPACITY?"disabled":""}>خزّن ٥</button> <button class="secondary" type="button" data-car-get="${id}" ${!near||g.driving||s.cargo[id]<=0?"disabled":""}>اسحب ٥</button></div></li>`).join("");
 showModal(`<div class="building-panel facility-sheet vehicle-sheet"><header class="facility-header"><div><h2 class="facility-title">${glyph("vehicle")} ${s.owned?"سيارة الاستكشاف":"رحلة السيارة المهجورة"}</h2><p>${s.owned?"القيادة ونقل المؤن · من دون شراء":s.inspected?"صيانة ميدانية على الطريق الجنوبي":"ابدأ بتحديد السيارة على الخريطة ثم اقترب واضغط «افحص السيارة» نهارًا."}</p></div><b class="facility-level">${s.owned?"الوقود "+Math.ceil(s.fuel)+"٪":s.parts.length+" / ٣"}</b></header>
 <div class="bag-body">
 ${s.owned?`<p>صندوق السيارة: <bdi>${CAR.total(s)} / ${CAR.CAPACITY}</bdi> · ${s.can?"معك علبة وقود":"لا علبة وقود في الحقيبة"}.</p><ul class="vehicle-list">${cargo}</ul>`:
 s.inspected?`<ul class="vehicle-list">${parts}</ul><p>الإصلاح يحتاج القطع الثلاث و${CAR.REPAIR_SCRAP} خردة، قرب السيارة وفي النهار.</p>`:""}
 <div class="building-actions">
 ${s.owned?`<button class="primary" type="button" id="carDrive" ${!near||g.driving?"disabled":s.fuel<=0?'aria-disabled="true"':""}>قد السيارة</button>
 <button class="secondary" type="button" id="carFill" ${!near||g.driving||!s.can||s.fuel>=CAR.MAX_FUEL?"disabled":""}>زوّد السيارة بالعلبة</button>
 <button class="secondary" type="button" id="carFuel" ${!atDepot||g.driving||!day||s.can||s.fuelDay>=marketDay()?"disabled":""}>خذ علبة وقود مجانية</button>
 <button class="secondary" type="button" data-track-car="${CAR.DEPOT.id}">تتبّع نقطة الوقود</button>`:""}
 ${s.inspected&&!s.owned?`<button type="button" class="primary" id="carFix" ${canFix?"":"disabled"}>أصلح السيارة · ${CAR.REPAIR_SCRAP} خردة</button>`:""}
 ${!g.driving?`<button class="secondary" type="button" data-track-car="${CAR.WRECK.id}">${s.owned?"تتبّع سيارتك":"تتبّع السيارة المهجورة"}</button>`:""}
 </div>
 ${s.owned?"<p>خذ علبة وقود من الملجأ بعد الفجر. تُستهلك عندما تتحرك السيارة فقط.</p>":""}
 </div><footer class="facility-footer"><button id="carClose" type="button" class="primary">متابعة اللعب</button></footer></div>`);
 const wire=(id,fn)=>{const e=$(id);if(e)e.onclick=fn;};
 document.querySelectorAll("[data-track-car]").forEach(b=>b.onclick=()=>trackVehicle(b.dataset.trackCar));
 for(const btn of document.querySelectorAll("[data-car-put],[data-car-get]"))btn.onclick=()=>{
  if(!game?.paused||game.driving||!CAR.near(game.player,vehicleMarker(game),60))return;
  if(CAR.store(s,save,btn.dataset.carPut||btn.dataset.carGet,!!btn.dataset.carPut)){playSfx("eventCargo",{gain:.68});persist();refreshHud();showVehicle();}
 };
 wire("carFix",()=>{
  if(!vehicleEnabled()||!vehicleMissionAvailable()||!game.paused||game.phase!=="day"||!CAR.near(game.player,g.carWreck,60)||!CAR.repair(s,save,g.carWreck))return;
  gain(8,12);playSfx("build",{gain:.56});persist();refreshHud();showVehicle();toast("أصلحت السيارة · الوقود ٦٥٪");
 });
 wire("carDrive",startDriving);
 wire("carFuel",()=>{if(game?.paused&&!game.driving&&game.phase==="day"&&CAR.near(game.player,g.carDepot,52)&&CAR.takeFuel(s,marketDay())){playSfx("eventCargo",{gain:.63});persist();showVehicle();toast("علبة الوقود في حقيبتك");}});
 wire("carFill",()=>{if(game?.paused&&!game.driving&&CAR.near(game.player,vehicleMarker(game),60)&&CAR.fill(s)){playSfx("eventFuel",{gain:.71});persist();showVehicle();toast("تم تزويد السيارة بالوقود");}});
 wire("carClose",()=>{if(s.owned)playSfx("eventStorageClose",{gain:.56});resumeGame();});
}
function resizeCanvas(){let r={width:canvas.clientWidth,height:canvas.clientHeight},d=Math.min(devicePixelRatio||1,2);canvas.width=Math.max(1,Math.floor(r.width*d));canvas.height=Math.max(1,Math.floor(r.height*d));ctx.setTransform(d,0,0,d,0,0)}
new ResizeObserver(()=>{if($("gameScreen").classList.contains("active"))resizeCanvas()}).observe(canvas);
const AXE_DURATION=.78, AXE_CONTACT=.43, AXE_RANGE=53;
function weaponsUnlockedForTest(){return !!(game?.buildTrial&&!game.towerTrial||game?.lab&&!game.shopTrial)}
function ownsFirearm(id){return FIREARMS.includes(id)&&(weaponsUnlockedForTest()||save.armory.owned[id])}
function huntData(){return save.hunt??=HUNT.read();}
function huntEnabled(g=game){return !!(HUNT&&WORLD&&g&&!g.lab&&(!g.buildTrial||g.photoStudio)&&g.forage);}
function canUseBow(g=game){return huntEnabled(g)&&save.armory.bow;}
function availableTools(){return ["axe",...(canUseBow()?["bow"]:[]),...FIREARMS.filter(ownsFirearm)];}
function equippedTool(){return availableTools().includes(game?.combatMode)?game.combatMode:"axe";}
function visibleBear(g){return huntEnabled(g)&&g.phase==="day"?(g.huntBear??null):null;}
const REMOTE_ROAMERS=window.LastShelterRemoteRoamers;
function combatTargets(g){
 const bear=visibleBear(g),remote=g.remoteRoamers?.near;
 const targets=remote?.length?[...g.zombies,...remote]:g.zombies;
 return bear&&!bear.dead?[...targets,bear]:targets;
}
function tickRemoteRoamers(g,dt){
 // This optional population is not part of the base raid, a trial, or a save record.
 if(!REMOTE_ROAMERS||!ROSTER||!WORLD||g.lab||g.buildTrial||g.horde||g.photoStudio||g.fogRescue||g.doorTrial||g.vehicleLab||g.player.dead)return;
 REMOTE_ROAMERS.tick(g.remoteRoamers??=REMOTE_ROAMERS.create(),dt,g.player,ROSTER,solids,z=>{
  if(zombieTrace(z,g.player,1,solids(z)))return false;
  g.health-=z.damage;g.damageFlash=.12;
  zombieSound("zombieAttack",z,.83);zombieSound("zombiePlayerImpact",z,.93);
 });
}
function bowWildlife(g){
 return g.phase==="day"&&!g.lab&&!g.buildTrial?(g.deer?.huntables?.()??[]):[];
}
function zombieBowHead(g,z,now=performance.now()){
 if(z.kind==="deer"||z.kind==="hunt-bear")return null;
 return window.LastShelterZombieArt?.head?.(z,{dx:z.lookX??g.player.x-z.x,dy:z.lookY??g.player.y-z.y,
  moving:z.isWalking!==false,attack:!!z.isStriking,now})??null;
}
function bowBodyAnchor(g,z,head=null){
 if(z.kind==="deer")return g.deer?.impact(z)??{x:z.x,y:z.y-25};
 if(z.kind==="hunt-bear")return {x:z.x,y:z.y-23};
 if(head)return {x:z.x+(head.x-z.x)*.38,y:z.y+(head.y-z.y)*.54};
 return {x:z.x,y:z.y-19};
}
function strikeDeer(g,z,damage){
 const outcome=g.deer?.strike(z,damage,g.player);
 if(!outcome?.meat)return;
 const h=huntData();h.meat=Math.min(999,h.meat+outcome.meat);
 save.deerCooldowns=g.deer.cooldowns();gain(4,0);playSfx("pickup",{gain:.56});
 const lang=window.ShelterI18n?.getLanguage?.()??"ar";
 toast(lang==="ar"?"صيد الغزال · +٢ لحم صيد للمطعم":"Deer hunt · +2 meat for the shelter kitchen");persist();
}
function hurtTarget(z,damage,cause,soundCause=cause){
 if(z.kind!=="hunt-bear")return hurtZombie(z,damage,cause==="bow"?"gun":cause,soundCause);
 if(!visibleBear(game)||z.dead)return;
 const won=HUNT.strike(huntData(),z,damage);
 if(won){
  if(save.waypoint===HUNT.den.id)delete save.waypoint;
  gain(12,10);
  playSfx("pickup",{gain:.65});toast("اكتمل صيد الدب الشرس · +3 لحم صيد للمطعم");
 }
 persist();
}
function updateHunt(g,dt){
 if(!huntEnabled(g))return;
 const h=huntData(),p=g.player;
 if(g.phase!=="day"){g.huntBear=null;return;}
 if(!h.started)return;
 if(!g.huntBear&&!h.done&&Math.hypot(p.x-HUNT.den.x,p.y-HUNT.den.y)<550){
  g.huntBear=HUNT.spawn(h,(pos,r)=>solids(pos).some(b=>hits(pos.x,pos.y,r,b)));
 }
 const b=g.huntBear;if(!b)return;
 if(!b.dead&&!b.reviewedGrowl&&Math.hypot(b.x-p.x,b.y-p.y)<147){b.reviewedGrowl=true;playSfx("bearGrowl",{gain:.56});}
 HUNT.tick(b,p,dt,{
  day:!g.towerRide,
  clear:(a,b)=>!zombieTrace(a,b,1,solids(a)),
  move:(a,x,y)=>moveBody(a,x,y),
  hurt:damage=>{
   g.health=Math.max(0,g.health-damage);g.damageFlash=.17;playSfx("eventDamage",{gain:.69});
   if(g.health<=0){
    if(g.driving)parkVehicle(g,true);
    p.x=HOME_X;p.y=BASE_H/2+66;placeOnFreeGround(p);g.health=g.maxHealth;
    g.work=null;g.bullets=[];g.huntBear=null;g.zombies=[];g.falls=[];g.daySpawn=undefined;p.axeSwing=null;p.pendingArrow=null;
    playSfx("eventDefeat",{gain:.67});persist();toast("عدت إلى الملجأ بعد مواجهة الدب · تقدمك محفوظ");
   }
  }
 });
}

function trackBear(){
 if(!canUseBow()||!game.paused||huntData().done)return false;
 huntData().started=true;save.waypoint=HUNT.den.id;
 persist();refreshHud();resumeGame();
 toast(game.phase==="day"?"اتبع العلامة إلى كهف الدب الشرس":"الدب يظهر نهارًا · اتبع العلامة بعد الفجر");
 return true;
}
function applyTrialPackCoins(sku){
 const amount=window.LastShelterShop?.products.find(p=>p.id===sku)?.coins??0;
 if(!COINS||!Number.isSafeInteger(amount)||amount<1||!arenaSave&&!constructionSave)return;
 save.coins=COINS.read(wallet()+amount);
 if(game)refreshHud();
}
function weaponStoreState(){
 const a=save.armory,trial=!!game?.shopTrial;
 return {owned:{...a.owned},equipped:a.equipped,ammo:a.ammo,trial,coins:trial?wallet():null,credits:trial?save.shopCredits:null,trialPrices:TRIAL_WEAPON_PRICES};
}
// Internal grant point for verified fulfillments and the separately isolated, non-Pi sandbox.
// A receipt can be replayed safely; it grants nothing beyond its first application.
function grantWeaponPack({weapon=null,pistol=0,rifle=0,ammo=0,receiptId}={}){
 const id=weapon===1?"rifle":weapon??(pistol===1?"pistol":rifle===1?"rifle":null);
 if((id!==null&&!FIREARMS.includes(id))||!Number.isSafeInteger(ammo)||ammo<0||ammo>4096||(!id&&!ammo)
    ||typeof receiptId!=="string"||!receiptId.trim()||receiptId.length>160||save.armory.receipts.includes(receiptId))return false;
 if(id){save.armory.owned[id]=true;save.armory.equipped=id;}
 save.armory.ammo=armoryAmmo(save.armory.ammo+ammo);
 save.armory.receipts.push(receiptId);
 if(game&&id)setCombatMode(id,{remember:false});
 else refreshWeaponHud();
 persist();return true;
}
// The Neon ledger keeps receipts; a saved receipt ID and its delivery are written together.
function deliverPiPack(receipt){
 if(!PI_MODE||!window.LastShelterPiLogin?.isVerified()||window.LastShelterCloudSave?.restoring||arenaSave||constructionSave
   ||receipt?.state!=="verified"||receipt.network!=="mainnet"||!/^[0-9a-f]{32}$/.test(receipt.orderId))return false;
 return deliverShelterShopGrant("pi:"+receipt.orderId,receipt.grants);
}
function deliverGemPack(receipt){
 if(!PI_MODE||!window.LastShelterPiLogin?.isVerified()||window.LastShelterCloudSave?.restoring||arenaSave||constructionSave||
    !["pistol","rifle","ammo","med","builder"].includes(receipt?.sku))return false;
 return deliverShelterShopGrant("gems:"+receipt.sku,receipt.grants);
}
function deliverShelterShopGrant(id,g){
 if(!g)return false;
 if(save.armory.receipts.includes(id))return true;
 const prior=structuredClone(save);
 for(const k of ["wood","scrap","stone","med"])if(Number.isSafeInteger(g[k])&&g[k]>0&&g[k]<=10000)
  save[k]=Math.max(0,Math.trunc(save[k]||0))+g[k];
 if(Number.isSafeInteger(g.coins)&&g.coins>0&&g.coins<=300)save.coins=wallet()+g.coins;
 if(g.pistol===1)save.armory.owned.pistol=true;
 if(g.weapon===1)save.armory.owned.rifle=true;
 if(Number.isSafeInteger(g.ammo)&&g.ammo>0&&g.ammo<=100)save.armory.ammo=armoryAmmo(save.armory.ammo+g.ammo);
 if(g.crewBoostDays===1&&CREW?.boost) {
  const crew=crewState();
  if(!CREW.boost(crew)) {
   save.piCrewBoosts=(save.piCrewBoosts||0)+1;
  }
 }
 save.armory.receipts.push(id);
 if(!persist()){save=prior;return false;}
 if(game)refreshHud();else refreshHome();
 return true;
}
function recoverPiPacks(){
 window.LastShelterPiCheckout?.recover(deliverPiPack).catch(()=>{});
 window.LastShelterGems?.recover(deliverGemPack);
}
if(PI_MODE){
 window.addEventListener("online",recoverPiPacks);
 window.addEventListener("pageshow",recoverPiPacks);
 setTimeout(recoverPiPacks,0);
}
const paintedTool=id=>["pistol","rifle","bow"].includes(id)?id:"legacy";
if(typeof Image==="function"){
 const hudAtlas=new Image();
 hudAtlas.onload=()=>$("gameScreen")?.classList?.add("painted-hud-ready");
 hudAtlas.src="assets/ui/painted-hud/atlas.webp";
}
function refreshWeaponHud(){
 if(!game)return;
 updateOriginalLoadout();
 const tool=equippedTool(),p=PLAYER_TOOLS[tool],infinite=weaponsUnlockedForTest();
 const towerStone=tool==="axe"&&game.towerRide?.mode==="top";
 const details=tool==="axe"?"":` · ${tool==="bow"?save.armory.arrows:infinite?"∞":save.armory.ammo}`;
 const next=availableTools();
 const hint=next.length>1?"تبديل السلاح (X)":huntEnabled()?"اصنع قوسًا في ورشة العمل أو استعمل الفأس.":"الفأس هو السلاح المتاح.";
 const mode=$("weaponMode"),action=$("attackBtn"),icon=piEquipmentIcon(tool)||glyphPath(p.icon);
 if(action.dataset)action.dataset.paintedIcon=towerStone||piEquipmentIcon(tool)?"legacy":paintedTool(tool);
 mode.setAttribute("aria-pressed",String(tool==="axe"));
 mode.setAttribute("aria-label",p.name+details+" · "+hint);
 mode.setAttribute("title",hint);
 action.setAttribute("aria-label",towerStone?"ارمِ حجرًا من البرج":tool==="axe"?"اضرب بالفأس":tool==="bow"?`إطلاق سهم · السهام ${save.armory.arrows}`:`إطلاق ${p.name} · الذخيرة ${infinite?"غير محدودة":save.armory.ammo}`);
 $("weaponGlyph").src=icon;$("attackGlyph").src=towerStone?glyphPath("stone"):icon;$("attackLabel").textContent=towerStone?"رمي حجر":p.action+details;
}
function setCombatMode(mode,{remember=true}={}){
 if(!game)return false;
 const tool=availableTools().includes(mode)?mode:"axe";
 if(game.combatMode!==tool){clearAttack();game.player.pendingArrow=null;game.player.bowPose=null;}
 if(tool==="bow")window.LastShelterBowArt?.preload?.("survivor");
 game.combatMode=tool;
 if(remember&&!weaponsUnlockedForTest())save.armory.equipped=tool;
 refreshWeaponHud();
 if(remember)persist();
 return mode===tool;
}
function toggleCombat(){
 if(!game||game.ended||game.paused)return;
 const next=availableTools();
 if(next.length===1){toast(huntEnabled()?"اصنع قوس الصيد في ورشة العمل بموارد اللعب.":"الفأس متاح. المسدس والبندقية يُفتحان من المتجر.");return;}
 const choice=next[(next.indexOf(equippedTool())+1)%next.length];
 setCombatMode(choice);playSfx("eventEquip",{gain:.63});
 toast(choice==="axe"?"الفأس · هجوم قريب":PLAYER_TOOLS[choice].name);
}
function axeCanReach(p,z,obstacles){
 if(z.dead||Math.hypot(p.x-z.x,p.y-z.y)>AXE_RANGE)return false;
 for(let j=1;j<=10;j++){
  const x=p.x+(z.x-p.x)*j/11,y=p.y+(z.y-p.y)*j/11;
  if(obstacles.some(b=>hits(x,y,2,b)))return false;
 }
 return true;
}
function startAxe(){
 const g=game,p=g.player;
 if(p.fire>0||g.work||g.towerRide||p.axeSwing)return;
 if(g.phase!=="night"&&!combatTargets(g).some(z=>!z.dead&&(z.day||z.kind==="hunt-bear")))return;
 const obstacles=solids(p);
 const target=combatTargets(g).filter(z=>axeCanReach(p,z,obstacles))
  .sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y))[0];
 if(!target){
  p.fire=.28;
  toast("اقترب من الهدف لاستخدام الفأس");return;
 }
 p.fire=AXE_DURATION;
 p.shotAt=undefined;
 const dir=Math.atan2(target.y-p.y,target.x-p.x);
 p.dirX=Math.cos(dir);p.dirY=Math.sin(dir);
 p.axeSwing={time:0,target,dx:p.dirX,dy:p.dirY,flip:p.dirX<0};
}
function tickAxe(g,dt){
 const p=g.player,a=p.axeSwing;
 if(!a)return;
 if(g.work){p.axeSwing=null;return;}
 const prev=a.time;a.time+=dt;
 if(prev<AXE_CONTACT&&a.time>=AXE_CONTACT){
  if(axeCanReach(p,a.target,solids(p))){hurtTarget(a.target,27+Math.min(20,(character()-1)*2),"axe");playSfx("melee",{gain:.59});}
  else playSfx("eventAxeSwish",{gain:.65});
 }
 if(a.time>=AXE_DURATION)p.axeSwing=null;
}
function attackCurrent(aim=attackAim.vector){
 if(!game||game.vehicleLab||game.driving||carTransition(game)||game.photoStudio||game.paused||game.ended||game.player.axeSwing)return;
 if(game.towerRide){
  if(game.towerRide.mode!=="top")return;
  return equippedTool()==="axe"?throwTowerStone(aim):fire(aim);
 }
 if(equippedTool()==="axe")startAxe();else fire(aim);
}
function towerShotSpec(g){
 const tower=occupiedCombatTower(g);
 if(!tower||g.towerRide?.mode!=="top")return null;
 const geo=towerGeometry(tower);
 return {towerId:tower.id,deck:geo.deck,altitude:Math.max(26,g.player.y-geo.deck.y+19)};
}
function throwTowerStone(aim){
 const g=game,p=g?.player;
 if(!g||g.paused||g.ended||p.fire>0)return false;
 const perch=towerShotSpec(g);if(!perch)return false;
 const maxRange=213,speed=300;
 const vector=aim&&Number.isFinite(aim.x)&&Number.isFinite(aim.y)?Math.hypot(aim.x,aim.y):0;
 let target=null,gap=maxRange;
 for(const z of g.zombies)if(!z.dead){
  const dx=z.x-p.x,dy=z.y-p.y,d=Math.hypot(dx,dy);
  if(d<gap&&d>0&&(!vector||(dx*aim.x+dy*aim.y)/(vector*d)>.71)){target=z;gap=d;}
 }
 if(!target){p.fire=.33;toast("لا يوجد زومبي في مدى الرمي");return false;}
 const dx=(target.x-p.x)/gap,dy=(target.y-p.y)/gap;
 p.fire=.84;p.dirX=dx;p.dirY=dy;p.shotAt=undefined;p.towerThrowAt=performance.now();
 g.bullets.push({x:p.x,y:p.y,vx:dx*speed,vy:dy*speed,offX:perch.deck.x-p.x+dx*10,offY:perch.deck.y-p.y-18,
  travel:0,life:Math.min(maxRange,gap+18)/speed,damage:13+Math.min(8,(character()-1)*2),tool:"tower-stone",
  tower:perch.towerId,altitude:perch.altitude,drop:Math.max(45,gap),gauge:Math.max(45,gap)});
 playSfx("mine",{gain:.34,rate:1.38});
 return true;
}
const BOW_RELEASE=window.LastShelterBowArt?.releaseAt??.34;
function shelterBowRing(g,p){
 if(g?.phase!=="night"||g.lab||g.buildTrial)return null;
 const ring=activePerimeter();
 // Use the physical wall footprint, not the larger camp return/warning zone.
 return inShelterLootZone(p.x,p.y,ring)?ring:null;
}
function clearsShelterWall(ring,obstacle,dx,dy){
 const wall=obstacle.wall;
 if(ring==null||!wall?.site||wall.ring!==ring)return false;
 // Friendly archers shoot out over their current perimeter during night
 // defense. No side-on, outside-in, daytime or improvised-wall bypass.
 return wall.vertical?(wall.x-HOME_X)*dx>0:(wall.y-BASE_H/2)*dy>0;
}
function bowLineBlocked(p,target,obstacles,ring){
 const dx=target.x-p.x,dy=target.y-p.y;
 return obstacles.some(o=>!clearsShelterWall(ring,o,dx,dy)&&Number.isFinite(zombieSegmentHit(p,target,1,o)));
}
function arrowVector(p,aim,g=game){
 const limit=PLAYER_TOOLS.bow.range,obs=solids(p),ring=shelterBowRing(g,p);
 const manual=aim&&Number.isFinite(aim.x)&&Number.isFinite(aim.y)&&Math.hypot(aim.x,aim.y)>.001;
 const forward=Math.atan2(manual?aim.y:p.dirY||0,manual?aim.x:p.dirX||0);
 let target=null,score=Infinity,gap=limit;
 for(const z of [...combatTargets(g),...bowWildlife(g)]){
  const dx=z.x-p.x,dy=z.y-p.y,d=Math.hypot(dx,dy);
  if(z.dead||d>limit||d<1)continue;
  const alignment=(dx*Math.cos(forward)+dy*Math.sin(forward))/d;
  // A swipe only selects an enemy within its narrow aim cone. An empty
  // direction remains a legitimate shot; it does not home after release.
  if(manual&&alignment<.947)continue;
  const value=manual?(1-alignment)*460+d*.23:d-(z.kind==="hunt-bear"?limit:0);
  if(value>=score||bowLineBlocked(p,z,obs,ring))continue;
  score=value;target=z;gap=Math.max(9,d-z.r-3);
 }
 const angle=target?Math.atan2(target.y-p.y,target.x-p.x):forward;
 return {dx:Math.cos(angle),dy:Math.sin(angle),target,gap,headAim:!!target&&!manual};
}
function newArrow(g,p,v,{crew=false}={}){
 const a=save.armory,weapon=PLAYER_TOOLS.bow;
 if(a.arrows<=0)return false;
 const {dx,dy,target}=v,perch=!crew?towerShotSpec(g):null;
 const scale=perch?TOWER_RIDER_DRAW_SCALE:1;
 const bowScale=crew&&p.id==="gardener"?(window.LastShelterLayanCombatArt?.scale??.58):crew&&p.id!=="guard"?.58:.54;
 const selectedTip=!crew&&window.LastShelterPiSurvivorFrames?.origin("bow",dx,dy,v.heading,p);
 const tip=selectedTip?{x:selectedTip.x*scale,y:selectedTip.y*scale}:window.LastShelterBowArt?.tip?.(dx,dy,bowScale*scale,crew?p.id:"survivor",v.heading);
 if(!crew&&window.LastShelterPiSurvivorFrames)p.sheetAim={id:"bow",dx,dy,at:performance.now(),heading:v.heading};
 const boundary=(position,axis,edge)=>axis>1e-4?(edge-9-position)/axis:axis< -1e-4?(9-position)/axis:Infinity;
 const edge=Math.min(boundary(p.x,dx,WW),boundary(p.y,dy,HH));
 const reach=Math.min(weapon.range,Math.max(3,edge));
 const aimRange=target?Math.min(reach,v.gap??Math.max(9,Math.hypot(target.x-p.x,target.y-p.y)-target.r-3)):reach;
 const head=target&&zombieBowHead(g,target),aimedAtHead=!!(head&&v.headAim&&!crew);
 const anchor=target?(aimedAtHead?head:bowBodyAnchor(g,target,head)):null;
 const endX=aimedAtHead?anchor.x-(p.x+dx*aimRange):0;
 const endY=anchor?(aimedAtHead?anchor.y-(p.y+dy*aimRange):anchor.y-target.y):0;
 g.bullets.push({x:p.x,y:p.y,vx:dx*weapon.speed,vy:dy*weapon.speed,
  offX:(tip?.x??dx*24)+(perch?perch.deck.x-p.x:0),offY:(tip?.y??-30)+(perch?perch.deck.y-p.y:0),
  travel:0,life:reach/weapon.speed,reach,aimRange,endX,endY,aimedAtHead,crew,campRing:shelterBowRing(g,p),damage:crew?13:weapon.damage+Math.min(8,(character()-1)*2),tool:"bow",
  ...(perch?{tower:perch.towerId,altitude:perch.altitude,drop:reach,gauge:reach}:{})});
 a.arrows--;playSfx("bow",{gain:crew?.40:.61});refreshWeaponHud();persist();return true;
}
function bowPoseAim(p,v){
 const pose=p.bowPose;if(!pose)return;
 const heading=window.LastShelterBowArt?.direction?.(v.dx,v.dy,pose.heading);
 Object.assign(pose,{dx:v.dx,dy:v.dy,heading});v.heading=heading;
}
function beginBow(aim){
 const g=game,p=g.player;
 if(!save.armory.arrows){p.fire=.38;playSfx("ui_error",{gain:.44});toast("نفدت السهام. اصنع دفعة جديدة في ورشة العمل.");return false;}
 const v=arrowVector(p,aim);
 p.pendingArrow={age:0,aim,...v};p.bowPose={age:0};bowPoseAim(p,p.pendingArrow);
 p.dirX=v.dx;p.dirY=v.dy;p.fire=PLAYER_TOOLS.bow.delay;p.shotAt=undefined;playSfx("eventBowDraw",{gain:.63});return true;
}
function tickPlayerBow(g,dt){
 const p=g.player,q=p.pendingArrow;
 if(p.bowPose){p.bowPose.age+=dt;if(p.bowPose.age>=(window.LastShelterBowArt?.duration??.72))p.bowPose=null;}
 if(!q)return;
 if(equippedTool()!=="bow"||g.work||g.towerRide&&g.towerRide.mode!=="top"){p.pendingArrow=null;p.bowPose=null;return;}
 q.age+=dt;
 if(attackAim.vector)q.aim=attackAim.vector;
 if(q.age>=BOW_RELEASE||q.age-(q.lastAim??0)>=.065){
  Object.assign(q,arrowVector(p,q.aim,g));q.lastAim=q.age;
  bowPoseAim(p,q);
 }
 if(q.age>=BOW_RELEASE){
  p.dirX=q.dx;p.dirY=q.dy;p.pendingArrow=null;newArrow(g,p,q);
 }
}
function fire(aim=null){
 if(!game||game.ended||game.paused)return false;
 const tool=equippedTool(),weapon=PLAYER_TOOLS[tool],p=game.player;
 if(tool==="axe"||p.fire>0||game.work||p.axeSwing||game.towerRide&&game.towerRide.mode!=="top")return false;
 if(tool==="bow")return beginBow(aim);
 const infinite=weaponsUnlockedForTest();
 if(!infinite&&save.armory.ammo<=0){p.fire=.38;playSfx("eventEmpty",{gain:.67});toast("نفدت الذخيرة · بدّل إلى الفأس");return false;}
 p.fire=tool==="rifle"?shotDelay(save.legacyFireLevel||0):weapon.delay;
 if(aim&&(!Number.isFinite(aim.x)||!Number.isFinite(aim.y)||Math.hypot(aim.x,aim.y)<.001))aim=null;
 let target=null,dist=weapon.range;
 if(!aim)for(const z of combatTargets(game)){
  if(z.dead)continue;
  const d=Math.hypot(z.x-p.x,z.y-p.y);if(d<dist){dist=d;target=z}
 }
 const angle=aim?Math.atan2(aim.y,aim.x):target?Math.atan2(target.y-p.y,target.x-p.x):Math.atan2(p.dirY||0,p.dirX||0);
 const dx=Math.cos(angle),dy=Math.sin(angle);
 p.shotX=dx;p.shotY=dy;p.dirX=dx;p.dirY=dy;
 p.shotWeapon=tool;p.shotAt=performance.now();playSfx(tool==="pistol"?"pistol":"rifle",{gain:weapon.volume});
 const frames=window.LastShelterPiSurvivorFrames;
 if(frames)p.sheetAim={id:tool,dx,dy,at:p.shotAt};
 const muzzle=frames?.origin(tool,dx,dy,undefined,p)??window.LastShelterSurvivorFire?.muzzle?.(dx,dy,tool),perch=towerShotSpec(game);
 const scale=perch?TOWER_RIDER_DRAW_SCALE:1;
 const offX=(muzzle?.x??dx*21)*scale+(perch?perch.deck.x-p.x:0),offY=(muzzle?.y??(dy*16-24))*scale+(perch?perch.deck.y-p.y:0);
 game.bullets.push({x:p.x,y:p.y,vx:dx*weapon.speed,vy:dy*weapon.speed,offX,offY,travel:0,
  life:weapon.range/weapon.speed,damage:weapon.damage+(tool==="rifle"?(save.legacyFireLevel||0)*7:0)+(character()-1)*2,tool,
  ...(perch?{tower:perch.towerId,altitude:perch.altitude,drop:dist,gauge:dist}:{})});
 if(!infinite){save.armory.ammo--;refreshWeaponHud();persist();}
 return true;
}
function build(){if(!game||game.lab||game.ended||game.paused||game.work||game.towerRide)return;
 const selected=selectedFoundation();
 if(selected){beginWork(selected);return}
 const near=nearby();
 if(near&&!near.kind&&near.d<=55){openBuilding(near);return}
 const site=game.wallSites.filter(f=>interactionDistance(f)<=55&&!game.barricades.some(b=>b.site===f.id)).sort((a,b)=>interactionDistance(a)-interactionDistance(b))[0];
 if(site){beginWork(site);return}
 if(!prepBudget({w:20,e:2})){toast("احتفظ بالخشب والطاقة لإكمال السور");return}if(energy()<2){toast("الطاقة غير كافية");return}if(save.wood<20||save.scrap<8){toast("تحتاج 20 خشب و8 خردة للبناء");return}let p=game.player;let candidate={x:p.x+p.dirX*55,y:p.y+p.dirY*55,hw:18,hh:8};if([...solids(),...game.wallSites.map(rect),...buildings.map(effectivePlot),...(farmVisible()?farmPlots().map(p=>({...p,hw:p.w/2,hh:p.h/2})):[])].some(b=>Math.abs(b.x-candidate.x)<b.hw+18&&Math.abs(b.y-candidate.y)<b.hh+8)||hits(p.x,p.y,p.r,candidate)){toast('المكان غير مناسب للبناء');return}save.wood-=20;save.scrap-=8;save.energy-=2;game.barricades.push({x:p.x+Math.cos(Math.atan2(p.dirY,p.dirX))*55,y:p.y+Math.sin(Math.atan2(p.dirY,p.dirX))*55,hp:wallHP()});persist();toast("تم وضع حاجز دفاعي");missionEvent({type:"construction",amount:1})}
function heal(){if(!game||game.lab||game.ended||game.paused)return;if(save.med<=0){toast("لا توجد حقائب إسعاف");return}if(game.health>=game.maxHealth){toast("الصحة ممتلئة");return}save.med--;if($("med"))$("med").textContent=save.med;const before=game.health;game.health=Math.min(game.maxHealth,game.health+medHeal(level("health")));$("health").textContent=Math.ceil(game.health);playSfx("eventMedkitOpen",{gain:.66});playSfx("survivorRecovery",{gain:.32});playCue("heal");persist();toast("استعدت "+Math.round(game.health-before)+" نقطة صحة");missionEvent({type:"heal",amount:1})}
function stopStoryAudio(){$("modalContent").querySelector?.("#storyTapeAudio")?.pause?.()}
function showModal(html){if(game?.paused)window.LastShelterGameAudio?.stop();stopStoryAudio();stopSupplyTicker();resetPad();clearAttack();$("modalContent").innerHTML=html;$("modal").classList.remove("hidden")}
function closeModal(){stopStoryAudio();stopSupplyTicker();stopFarmTicker();$("modal").classList.add("hidden")}
function resumeGame(){
 if(game?.fortHidden&&FORT){game.fortHidden=false;game.fortVisit=null;Object.assign(game.player,FORT.exit,{dirX:0,dirY:1});game.fortCooldown=1.2;persist();}
 closeModal();
 if(!game||!game.paused||game.ended||(game.lab&&game.health<=0))return;
 keys={};
 game.paused=false;
 unlockSound();
 last=performance.now();
 raf=requestAnimationFrame(loop);
}
addEventListener("blur",()=>{keys={};resetPad();clearAttack()});
document.addEventListener("visibilitychange",()=>{
 // Freeze active simulation time in a hidden tab, including when Android suspends rAF.
 last=performance.now();
 if(document.hidden){game?.carFX?.sfx?.stop();window.LastShelterGameAudio?.stop();if(game?.vehicleLab)VL.stopAudio(game.vehicleLab);keys={};resetPad();clearAttack()}
});
// Keep existing collision step sizes while recovering normal frame delays. Equal
// substeps avoid a near-zero final update picking an idle pose or losing footfalls.
function advanceActiveFrame(g,seconds){
 if(document.hidden||!Number.isFinite(seconds)||seconds<=0)return 0;
 const budget=Math.min(.105,seconds);
 const count=Math.ceil(budget/.035),step=budget/count;
 let advanced=0;
 const hud=count>1?{pending:false}:null;
 if(hud)g.batchingHud=hud;
 try{
  for(let i=0;i<count&&game===g&&!g.ended&&!g.paused;i++){
   update(step);advanced+=step;
  }
 }finally{
  if(hud){
   delete g.batchingHud;
   if(hud.pending&&game===g)refreshHud();
  }
 }
 return advanced;
}
function loop(now){
 if(!game||game.ended||game.paused||PI_MODE&&!window.LastShelterPiLogin?.isVerified()){
  window.LastShelterGameAudio?.stop();return;
 }
 const activeSeconds=Math.max(0,(now-last)/1000);last=now;
 if(document.hidden){raf=requestAnimationFrame(loop);return;}
 const dt=advanceActiveFrame(game,activeSeconds);
 if(game&&!game.vehicleLab)updateSoundscape(game,dt);
 render();if(game&&!game.paused&&!game.ended)raf=requestAnimationFrame(loop);
}
function collectSupplies(dt){
 const g=game,p=g.player;
 for(const supply of g.supplies){
  supply.life-=dt;
  if(!outsideSupply(supply)||Math.hypot(p.x-supply.x,p.y-supply.y)>=25)continue;
  supply.dead=true;const bonus=pickupBonus(level("scavenger"));
  if(supply.type==="wood")save.wood+=3+bonus;else save.scrap+=2+bonus;
  playSfx("pickup",{gain:.72});gain(3,0);persist();
 }
 g.supplies=g.supplies.filter(outsideSupply);
}
function collectForage(){
 const g=game,p=g.player,now=Date.now(),gained=[];
 let forageCount=0,cacheCount=0;
 for(const spot of g.forage){
  if(spot.nextAt>now||Math.hypot(p.x-spot.x,p.y-spot.y)>=23)continue;
  const type=FORAGE_TYPES[spot.type],before=save.forage[spot.type];
  save.forage[spot.type]=Math.min(999_999,before+spot.amount);
  const added=save.forage[spot.type]-before;
  if(added<=0){
   if(now>=(g.fullBagAudioAt??0)){g.fullBagAudioAt=now+2600;playSfx("inventoryFull",{gain:.53});}
   continue;
  }
  spot.nextAt=now+type.cooldown;
  gained.push(`+${added} ${type.label}`);forageCount++;
 }
 for(const cache of g.caches){
  if(cache.nextAt>now||Math.hypot(p.x-cache.x,p.y-cache.y)>=29)continue;
  const contents=PERKS?.cacheLoot(cache.contents,level("scavenger"))??cache.contents;
  for(const [id,n] of Object.entries(contents)){
   if(Object.hasOwn(FORAGE_TYPES,id))save.forage[id]=Math.min(999_999,save.forage[id]+n);
   else save[id]+=n;
  }
  if(SKILLS&&skillRank("carry")&&!withinCamp(p)){
   const bonus=SKILLS.collectPouch(save.fieldPouch,skillRank("carry"),contents);
   if(bonus.added){save.fieldPouch=bonus.next;gained.push("مواد إضافية في جراب الحمل");}
  }
  cache.nextAt=now+CACHE_COOLDOWN;cache.openAt=now;cacheCount++;
  const label=LOOT.items.find(p=>p.id===cache.type)?.label||"صندوق";
  gained.push(`فتحت ${label}: ${Object.entries(contents).map(([id,n])=>`+${n} ${FORAGE_TYPES[id]?.label|| (id==="wood"?"خشب":id==="med"?"إسعاف":"خردة")}`).join("، ")}`);
 }
 if(gained.length){
  playSfx(cacheCount?"eventLoot":"pickup",{gain:.69});persist();toast(gained.join(" · "));
  if(forageCount)missionEvent({type:"forage",amount:forageCount});
  if(cacheCount)missionEvent({type:"cache",amount:cacheCount});
 }
}
const K=.143,loadSprite=src=>{const warmed=window.LastShelterAssetLoader?.image(src);if(warmed?.complete&&warmed.naturalWidth)return {img:warmed,ready:true};const o={img:new Image(),ready:false};o.img.onload=()=>{o.ready=true};o.img.src=src;return o};
const FORAGE_ART=Object.create(null);
const forageArt=type=>FORAGE_ART[type]??=loadSprite(lootAsset(type,"ground")||glyphPath("forage-"+type));
const ROCK_LOOT_ART=LOOT?loadSprite(lootAsset("stone","ground")):null;
const CACHE_ART=Object.create(null);
function cacheSprite(id,phase){
 const key=id+"-"+phase;
 return CACHE_ART[key]??=loadSprite("assets/loot-a/"+key+".webp");
}
const PLAYER_SPRITE=Object.assign(loadSprite("assets/sprites/player.png"),{frames:8,fw:95,fh:129,dw:40,dh:54});
// The supplied sheet contains right, left and away; keep our existing front view for down.
const WALK_DIRECTIONS=Object.assign(loadSprite("assets/sprites/player_walk_directions.webp"),{frames:8,fw:96,fh:120,dw:40,dh:50});
function walkRow(dx,dy){
 if(Math.abs(dx)>Math.abs(dy))return dx>0?0:1;
 return dy<0?2:3;
}
function fullBodyMoveRow(p){
 const x=p.dirX||0,y=p.dirY||0,ax=Math.abs(x),ay=Math.abs(y);
 if(!ax&&!ay)return p.fullBodyFacing??3;
 // Hold one painted view near the diagonal boundary instead of flickering
 // between the two cardinal poses. Do not change physical walk direction.
 const h=x>0?0:1,v=y<0?2:3,last=p.fullBodyFacing;
 if(Math.min(ax,ay)>0&&Math.max(ax,ay)/Math.min(ax,ay)<1.22&&(last===h||last===v))return last;
 return p.fullBodyFacing=walkRow(x,y);
}
window.LastShelterSurvivorTeamArt?.preload();
window.LastShelterSurvivorTeamArt?.preloadPair();
const SURVIVOR_IDLE=loadSprite("assets/sprites/survivor-idle-v40.webp");
const SURVIVOR=loadSprite("assets/sprites/survivor-locomotion-v10.webp");
const SURVIVOR_FALLBACK=loadSprite("assets/sprites/survivor-poses-v7.webp");
const BUILD_SPRITE=Object.assign(loadSprite("assets/sprites/player_build.png"),{fw:136,fh:116,cw:400,ch:340,hx:170,hy:90});
const CHOP_SPRITE=Object.assign(loadSprite("assets/sprites/player_chop.png"),{fw:112,fh:131,cx:140,cy:220,cw:330,ch:384});
const TREE_SPRITE=loadSprite("assets/sprites/tree.png");
// Shelter architecture milestones; all gameplay costs, footprints and tier levels stay intact.
const SHELTER_DESIGNS=Object.freeze({
 hq:Object.freeze([[1,171,136],[6,203,160],[11,248,184],[16,281,207]]),
 restaurant:Object.freeze([[1,152,108],[6,183,135],[11,224,158],[16,253,181]]),
 scavenger:Object.freeze([[1,155,116],[4,178,127],[7,208,147],[10,230,158]])
});
function shelterDesign(id,l){
 const stages=Object.hasOwn(SHELTER_DESIGNS,id)?SHELTER_DESIGNS[id]:null;
 if(!stages||!(l>=1))return null;
 const [first,maxW,maxH]=stages.findLast(s=>l>=s[0]);
 return {first,maxW,maxH,path:`assets/shelter-designs/${id}-${first}.webp`};
}
const shelterSprites=new Map();
const hqAsset=l=>`assets/buildings/hq-${Math.min(20,Math.max(1,l))}.webp`;
const FACILITY_MARKS=Object.fromEntries([...buildings.map(f=>f.icon),"blueprint"].map(id=>[id,loadSprite(glyphPath(id))]));
const DROP_ART=Object.fromEntries(["wood","scrap"].map(id=>[id,loadSprite(lootAsset(id,"ground")||glyphPath(id))]));
const WALL_ART=Object.fromEntries(["wood","metal","gate"].map(kind=>[kind,loadSprite("assets/buildings/wall-"+kind+".webp")]));
const TOWER_LADDER=loadSprite("assets/buildings/tower-ladder.webp");
function buildingAsset(f,l){
 const design=shelterDesign(f.id,l);if(design)return design.path;
 const variant=FACILITY_VARIANTS?.path(f.id,l);if(variant)return variant;
 if(f.id==="sentinel-2")return buildingAsset({...f,id:"sentinel"},1);
 if(f.id==="hq")return hqAsset(l);
 if(f.id==="restaurant")return `assets/buildings/restaurant-${Math.max(1,KITCHEN?.level(l)||0)}.webp`;
 return "assets/buildings/"+(f.id==="scavenger"?"warehouse-"+Math.max(1,Math.min(10,l)):f.id==="bench"?"workshop":f.id)+".webp";
}
const hasLevelArt=f=>!!FACILITY_VARIANTS?.has(f.id)||f.id==="scavenger"||f.id==="hq"||f.id==="restaurant";
const FACILITY_ART=Object.fromEntries(buildings.map(f=>[f.id,Array.from({length:hasLevelArt(f)?f.max:1},(_,i)=>hasLevelArt(f)?null:loadSprite(buildingAsset(f,i+1)))]));
function facilitySprite(f,l){
 const design=shelterDesign(f.id,l);
 if(design){
  if(!shelterSprites.has(design.path))shelterSprites.set(design.path,loadSprite(design.path));
  return shelterSprites.get(design.path);
 }
 const frames=FACILITY_ART[f.id],i=hasLevelArt(f)?Math.min(f.max,Math.max(1,l))-1:0;
 return frames[i]??=loadSprite(buildingAsset(f,i+1));
}
function facilityBounds(f,l){
 const a=l?facilitySprite(f,l).img:null;
 const design=shelterDesign(f.id,l);
 if(design){
  const {maxW,maxH}=design,aw=a?.naturalWidth||maxW,ah=a?.naturalHeight||maxH;
  const ratio=Math.min(maxW/aw,maxH/ah),w=Math.round(aw*ratio),h=Math.round(ah*ratio);
  return {w,h,y:f.y+f.hh+2-h};
 }
 const spec=l?FACILITY_VARIANTS?.extent(f.id,l,a?.naturalWidth,a?.naturalHeight):null;
 if(spec)return {...spec,y:f.y+f.hh+2-spec.h};
 const b=FACILITY_VIZ?.bounds(f,l,a?.naturalWidth,a?.naturalHeight)??{w:f.hw*2,h:f.hh*2,y:f.y-f.hh};
 // Reserve room for clear aisles even with the widescreen L20 HQ or restaurant sprites.
 const cap=f.id==="hq"?310:f.id==="restaurant"?330:Infinity;
 if(!l||b.w<=cap)return b;
 const h=b.h*cap/b.w;
 return {w:cap,h,y:f.y+f.hh+2-h};
}
function facilityTapScore(f,x,y){
 const b=facilityBounds(f,level(f.id));
 const inFootprint=Math.abs(f.x-x)<=f.hw&&Math.abs(f.y-y)<=f.hh;
 return inFootprint?Math.hypot(f.x-x,f.y-y)-1000:Math.abs(x-f.x)/b.w+Math.abs(y-(b.y+b.h*.61))/b.h;
}
const TREE_FRAMES=[[0,0,152,147,75.6,114.0],[154,0,152,146,75.6,113.4],[308,0,157,148,78.3,115.2],[467,0,172,155,85.8,121.8],[641,0,160,156,79.5,123.0],[803,0,148,146,73.8,112.8],[953,0,152,145,75.6,112.2],[1107,0,155,167,77.5,153],[1264,0,147,169,80,154],[1413,0,145,169,53,154],[1560,0,166,163,43,149],[0,171,162,141,36,126],[164,171,182,130,29,110],[348,171,193,131,26,98],[543,171,83,77,42,56]]; // [x,y,w,h,anchorX,anchorY] per frame
const TREE_IDLE=7,TREE_STUMP=14,TS=.7,CHOP_DX=27,CHOP_DY=-14,CHOP_CYCLE=1,CHOP_HIT=.5;
const TREE_FALL_FIRST=10,TREE_FALL_GROUNDED=13,TREE_FALL_FRAME_TIME=.25;
const TREE_IMPACT=(TREE_FALL_GROUNDED-TREE_FALL_FIRST)*TREE_FALL_FRAME_TIME;
const TREE_FADE_START=1.30,TREE_FADE_END=2.1,TREE_CONTACT_CROSSFADE=.20;
function fallingTreeFrame(elapsed){
 return Math.min(TREE_FALL_GROUNDED,TREE_FALL_FIRST+Math.floor(elapsed/TREE_FALL_FRAME_TIME));
}
function tickFallingTrees(g,dt){
 for(const t of g.trees)if(t.cut&&Number.isFinite(t.fallElapsed)&&t.fallElapsed<TREE_FADE_END){
  const before=t.fallElapsed;t.fallElapsed+=dt;
  if(before<TREE_IMPACT&&t.fallElapsed>=TREE_IMPACT){
   const distance=Math.hypot(g.player.x-t.x,g.player.y-t.y);
   if(distance<250)playSfx("treeLand",{gain:.78*(1-distance/250)**1.2,maxDelay:.12});
  }
 }
}
function drawTreeFrame(t,fi,alpha=1,mirror=false){
 const F=TREE_FRAMES[fi];if(!F)return;
 // All poses use the same world-space root. Only the falling crown may face the other way.
 ctx.save();ctx.translate(t.x,t.y);ctx.globalAlpha=alpha;if(mirror)ctx.scale(-1,1);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(TREE_SPRITE.img,F[0],F[1],F[2],F[3],-F[4]*TS,-F[5]*TS,F[2]*TS,F[3]*TS);
 ctx.restore();
}
function drawTree(t){
 if(!TREE_SPRITE.ready){ctx.fillStyle="#70543a";ctx.fillRect(t.x-5,t.y-5,10,14);if(!t.cut){ctx.fillStyle="#416b42";ctx.beginPath();ctx.arc(t.x,t.y-10,19,0,7);ctx.fill()}return}
 if(t.cut){
  const e=t.fallElapsed??99;
  if(e<TREE_FADE_START){drawTreeFrame(t,fallingTreeFrame(e),1,t.flip);return}
  drawTreeFrame(t,TREE_STUMP,1);
  if(e<TREE_FADE_END)drawTreeFrame(t,TREE_FALL_GROUNDED,1-(e-TREE_FADE_START)/(TREE_FADE_END-TREE_FADE_START),t.flip);
  return;
 }
 const w=game&&game.work;let fi=TREE_IDLE;
 if(w&&!w.walk&&w.target&&w.target.id===t.id){
  const tm=w.time;fi=tm<CHOP_HIT?TREE_IDLE:tm<CHOP_HIT+CHOP_CYCLE?TREE_IDLE+1:TREE_IDLE+2;
 }
 drawTreeFrame(t,fi);
}
function drawSide(p,S,fi,flip){
 ctx.save();ctx.translate(p.x,p.y);if(flip)ctx.scale(-1,1);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(S.img,fi*S.fw,0,S.fw,S.fh,-S.cx*K,-S.cy*K,S.cw*K,S.ch*K);
 ctx.restore();
}
function drawWalkFrame(p,art,fi,row){
 // The rear-view silhouettes on this sheet are narrower and shorter at the raw scale.
 const k=row===2?1.12:1,dw=art.dw*k,dh=art.dh*k;
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(art.img,fi*art.fw,(row===3?0:row)*art.fh,art.fw,art.fh,p.x-dw/2,p.y-dh*.46,dw,dh);
}
const SURVIVOR_SCALE=.54, SURVIVOR_CELL_W=96, SURVIVOR_CELL_H=112, MINE_SWING_PERIOD=.78,MINE_HIT=.55;
const WALK_GAIT_THRESHOLD=.74, WALK_STRIDE=94, RUN_STRIDE=65;
function drawSurvivorPose(p,row,frame=0,gait="idle"){
 if(window.LastShelterClassicFrames?.draw(ctx,p,{row,gait,phase:(frame+.1)/8}))return true;
 if(typeof window!=="undefined"&&window.LastShelterSurvivorTeamArt?.draw(ctx,p,{row,gait,frameIndex:frame}))return true;
 const s=SURVIVOR_SCALE,sw=SURVIVOR_CELL_W,sh=SURVIVOR_CELL_H;
 if(gait==="idle"&&SURVIVOR_IDLE.ready){
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.drawImage(SURVIVOR_IDLE.img,0,row*sh,sw,sh,p.x-48*s,p.y+5-102*s,sw*s,sh*s);
  return true;
 }
 const current=SURVIVOR.ready, art=current?SURVIVOR:SURVIVOR_FALLBACK;
 if(!art.ready)return false;
 const moving=gait!=="idle",col=current?(gait==="run"?9+frame:gait==="walk"?1+frame:0):(moving?frame:0);
 const srcRow=current?row:row+(moving?0:4);
 // Every stance uses the same fixed scale and foot point, including left and right.
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(art.img,col*sw,srcRow*sh,sw,sh,p.x-48*s,p.y+5-102*s,sw*s,sh*s);
 return true;
}
function miningPhase(t){return (t%MINE_SWING_PERIOD)/MINE_SWING_PERIOD}
function drawMiningChop(p,w,flip){
 const B=CHOP_SPRITE,point=w.contact||w.target;
 const f=Math.min(7,Math.floor(miningPhase(w.time)*8));
 if(!B.ready)return drawSurvivorPose(p,(flip??(point.x<p.x))?1:0);
 // Same complete sprite as chopping wood, including the hand and axe.
 // Calibrated against the standing character: boots and body use the player's fixed world anchor.
 const heelX=[43,44,43,38,40,42,41,44][f],heelY=[120,120,121,120,120,120,120,120][f],scale=.45;
 ctx.save();ctx.translate(p.x,p.y+5);
 if(flip??(point.x<p.x))ctx.scale(-1,1);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(B.img,f*B.fw,0,B.fw,B.fh,-heelX*scale,-heelY*scale,B.fw*scale,B.fh*scale);
 ctx.restore();return true;
}
function drawSelectedPiPose(p,now){
 const f=window.LastShelterPiSurvivorFrames;if(!f)return false;
 const w=game?.work,bp=p.bowPose,a=p.axeSwing;
 // Keep construction and gate artwork native; use the approved tool strip for forestry/mining.
 if(w&&!w.walk){
  const kind=w.target?.kind;if(kind!=="rock"&&kind!=="tree")return false;
  const target=w.contact||w.target,tree=kind==="tree";
  return f.draw(ctx,p,{now,work:{kind,dx:target.x-p.x,time:w.time,period:tree?CHOP_CYCLE:MINE_SWING_PERIOD,impact:tree?CHOP_HIT:MINE_HIT*MINE_SWING_PERIOD}});
 }
 const bow=bp&&bp.age<(window.LastShelterBowArt?.duration??.72)?{...bp,id:"bow",elapsed:bp.age}:null;
 const axe=a&&{dx:a.dx??p.dirX,dy:a.dy??p.dirY,elapsed:a.time,impact:AXE_CONTACT,total:AXE_DURATION};
 const id=p.shotWeapon??"rifle",elapsed=(now-(p.shotAt??-1e9))/1000;
 const shot=elapsed>=0&&elapsed<(window.LastShelterSurvivorFire?.durationFor?.(id)??.26)?
  {id,dx:p.shotX??p.dirX,dy:p.shotY??p.dirY,elapsed}:null;
 const aim=(!p.visualGait||p.visualGait==="idle"||p.towerRaised)?f.held(p,equippedTool(),now):null;
 return f.draw(ctx,p,{now,bow,axe,shot,aim});
}
function drawPlayer(p){
 const S=PLAYER_SPRITE,now=performance.now();
 const teamArt=window.LastShelterSurvivorTeamArt?.ready();
 if(!p.towerRaised){
  ctx.fillStyle=teamArt?"rgba(25,23,17,.34)":"rgba(5,12,14,.38)";
  ctx.beginPath();ctx.ellipse(p.x+1,p.y+(teamArt?4:5),teamArt?10:14,teamArt?4.6:10,0,0,Math.PI*2);ctx.fill();
 }
 if(game?.farmGesture?.onPlot&&FIELD_ACTIONS?.draw(ctx,p,game.farmGesture))return;
 if(drawSelectedPiPose(p,now))return;
 const bow=window.LastShelterBowArt,bp=p.bowPose;
 const shot=bp&&bp.age<bow?.duration;
 if(shot&&bow.draw(ctx,"survivor",p,{dx:bp.dx,dy:bp.dy,elapsed:bp.age,heading:bp.heading,gait:"idle"}))return;
 if(!S.ready&&!SURVIVOR.ready&&!SURVIVOR_FALLBACK.ready&&!SURVIVOR_IDLE.ready&&!teamArt){ctx.fillStyle="#d6d8c7";ctx.beginPath();ctx.arc(p.x,p.y,12,0,7);ctx.fill();return}
 if(p.flip===undefined)p.flip=false;
 const w=game&&game.work;
 if(w&&!w.walk&&w.target.kind==="rock"&&drawMiningChop(p,w))return;
 if(w&&!w.walk&&w.target&&w.target.kind!=="tree"&&BUILD_SPRITE.ready){
  const B=BUILD_SPRITE,t=Math.min(.999,w.time/w.duration),striking=(w.target.kind==="reinforce"||w.target.kind==="repair");
  const point=w.contact||w.target,targetAngle=Math.atan2(point.y-p.y,point.x-p.x);
  // Calibrate the tool's forward/right offset within the existing construction sprite.
  const tg=targetAngle-Math.atan2(13,4);
  p.ang=tg;
  let row,fi;
  if(striking){row=2;fi=1+Math.floor(w.time*10)%7}
  else if(t<PLAN_PHASE){row=0;fi=Math.floor(t/PLAN_PHASE*9)}
  else if(t<.5){row=1;fi=Math.floor((t-PLAN_PHASE)/(.5-PLAN_PHASE)*8)}
  else{row=2;fi=1+Math.floor(now/110)%7}
  if(typeof window!=="undefined"&&window.LastShelterSurvivorBuild?.draw(ctx,p,{row,frame:fi,angle:targetAngle}))return;
  if(drawSurvivorPose(p,walkRow(p.dirX,p.dirY)))return;
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.ang);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.drawImage(B.img,fi*B.fw,row*B.fh,B.fw,B.fh,-B.hx*K,-4.8-B.hy*K,B.cw*K,B.ch*K);
  ctx.restore();return;
 }
 if(w&&!w.walk&&w.target.kind==="tree"&&CHOP_SPRITE.ready){
  if(w.target&&Math.abs(w.target.x-p.x)>3)p.flip=w.target.x<p.x;
  const fi=w.target&&w.target.kind==="tree"?Math.min(7,Math.floor((w.time%CHOP_CYCLE)/CHOP_CYCLE*8)):Math.floor(now/110)%8;
  drawSide(p,CHOP_SPRITE,fi,p.flip);return;
 }
 if(p.axeSwing){
  const a=p.axeSwing,melee=window.LastShelterHumanAction;
  if(window.LastShelterClassicFrames?.drawAxe(ctx,p,{dx:a.dx??p.dirX,dy:a.dy??p.dirY,elapsed:a.time,impact:AXE_CONTACT,total:AXE_DURATION}))return;
  if(melee?.draw(ctx,"survivor",p,{dx:a.dx??p.dirX,dy:a.dy??p.dirY,elapsed:a.time,
   impact:AXE_CONTACT,total:AXE_DURATION,gait:p.visualGait,stride:p.visualStride}))return;
  // Never substitute mining or assemble animated arms when the combat sheet is loading.
  if(drawSurvivorPose(p,fullBodyMoveRow(p)))return;
 }
 if((p.visualGait==null||p.visualGait==="idle"||p.towerRaised)&&(!game?.towerRide||p.towerRaised)&&equippedTool()==="bow"&&bow?.draw(ctx,"survivor",p,{
  dx:p.dirX||0,dy:p.dirY||(!p.dirX?1:0),carry:true,gait:"idle"
 }))return;
 const since=(now-(p.shotAt??-1e9))/1000,shotDX=p.shotX??p.dirX,shotDY=p.shotY??p.dirY;
 const shotArt=typeof window!=="undefined"?window.LastShelterSurvivorFire:null,shotTool=p.shotWeapon??"rifle";
 if(since>=0&&since<(shotArt?.durationFor?.(shotTool)??.26)){
  if(shotArt?.draw(ctx,p,{dx:shotDX,dy:shotDY,elapsed:since,weapon:shotTool}))return;
 }
 const row=fullBodyMoveRow(p),gait=p.visualGait||"idle";
 const fi=gait==="idle"?0:Math.min(S.frames-1,Math.floor((p.visualStride||0)*S.frames));
 if(drawSurvivorPose(p,row,fi,gait))return;
 if(row===3||WALK_DIRECTIONS.ready){drawWalkFrame(p,row===3?S:WALK_DIRECTIONS,fi,row);return}
 drawWalkFrame(p,S,fi,3);
}
// Preserve the input gait threshold and apply the reduction only to manual on-foot distance.
function controlledFootStep(p,pace,dt,boost=1){return p.speed*pace*dt*boost*(pace<WALK_GAIT_THRESHOLD?.8:1);}
// Shorter visual running strides never multiply movement, stamina, or audible/noise travel.
function playerStrideLength(gait){return gait==="run"?RUN_STRIDE:WALK_STRIDE;}
function movementIntent(){
 const kx=(keys.right?1:0)-(keys.left?1:0),ky=(keys.down?1:0)-(keys.up?1:0);
 const keyboard=kx!==0||ky!==0;
 const x=keyboard?kx:movePadState.x,y=keyboard?ky:movePadState.y,n=Math.hypot(x,y);
 return n?{dx:x/n,dy:y/n,pace:keyboard?(keys.walk ? .59 : 1):Math.min(1,n)}:{dx:0,dy:0,pace:0};
}
function zombieSound(cue,z,gain=.75){
 if(!game||!z||!sound)return false;
 const p=game.player,dx=z.x-p.x,d=Math.hypot(dx,z.y-p.y);
 const range=cue==="zombieAlert"?255:cue==="zombieStep"?154:cue==="zombieWallImpact"?170:cue==="zombiePlayerImpact"?110:245;
 if(d>=range)return false;
 const weight=Math.max(0,1-d/range),pan=Math.max(-.9,Math.min(.9,dx/136));
 const rate=z.type==="armored"||z.type==="tank"?.82:z.type==="sprinter"||z.type==="runner"?1.15:z.type==="crawler"?.9:1;
 return playSfx(cue,{gain:gain*(.27+.73*weight),pan,rate});
}
function tickShelterGrowl(g,dt){
 if(!sound||g.paused||g.ended||g.photoStudio||g.fortHidden||g.fortVisit)return false;
 g.zSoundClock=(g.zSoundClock??1.15)-dt;
 if(g.zSoundClock>0)return false;
 const p=g.player;
 let audible=null,best=205;
 for(const z of g.zombies){
  if(z.dead)continue;
  const d=Math.hypot(z.x-p.x,z.y-p.y);
  if(d<best){best=d;audible=z;}
 }
 if(!audible){g.zSoundClock=.38;return false;}
 // Make room for a longer breath or moan; the voice bus still gives alerts and attacks precedence.
 const longer=(g.zVoiceBeat??0)===2;
 g.zSoundClock=longer?7.25+Math.random()*1.75:3.15+Math.random()*1.75;
 const played=zombieSound(longer?"zombieMoan":"zombieGrowl",audible,longer?.55:.58);
 if(played)g.zVoiceBeat=((g.zVoiceBeat??0)+1)%3;
 return played;
}
function playerOnSoil(g,p,fromPickup=false){
 if(g.lab||g.driving&&!fromPickup||g.towerRide||g.fortHidden||g.fortVisit||g.photoStudio||g.paused||g.ended)return false;
 const {x,y}=p,deck=LAND?.deck;
 if(deck&&x>=deck.left&&x<=deck.right&&y>=deck.top&&y<=deck.bottom)return false;
 if(FRONT?.surfaceAt?.(x,y)||RIVER?.onDeck?.(x,y)||RIVER?.wet?.(x,y)||PONDS?.wet?.(x,y)||MARSH?.wet?.(x,y)||LAND?.lakeInside?.(x,y))return false;
 if(FORT&&x>=FORT.bounds.l&&x<=FORT.bounds.r&&y>=FORT.bounds.t&&y<=FORT.bounds.b)return false;
 // Unlike farm and woodland paths, major town and industrial roads are hard paved.
 for(const route of [LAND?.townRoads,LAND?.cityRoads,LAND?.industrialRoads]){
  for(const {lane,points} of route||[])for(let i=1;i<points.length;i++){
   const [ax,ay]=points[i-1],[bx,by]=points[i],dx=bx-ax,dy=by-ay;
   const margin=lane==="main"?44:30;
   if(x<Math.min(ax,bx)-margin||x>Math.max(ax,bx)+margin||y<Math.min(ay,by)-margin||y>Math.max(ay,by)+margin)continue;
   const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
   if((x-ax-t*dx)**2+(y-ay-t*dy)**2<margin*margin)return false;
  }
 }
 return true;
}
function updatePlayerFootfall(g,travel,pace){
 const p=g.player,run=pace>=WALK_GAIT_THRESHOLD;
 if(!(travel>.04)||!pace||g.driving||g.towerRide||g.paused||g.ended||g.fortHidden||g.fortVisit||g.photoStudio){p.stepTravel=0;p.stepNoiseTravel=0;return false;}
 // Quietening audible steps does not make sprinting past zombies easier.
 const noiseStep=run?43:31;
 p.stepNoiseTravel=(p.stepNoiseTravel||0)+travel;
 if(p.stepNoiseTravel>=noiseStep){
  p.stepNoiseTravel%=noiseStep;
  if(run&&g.phase==="day"&&!g.lab&&!g.buildTrial)
   for(const z of g.zombies)ENCOUNTERS?.hearRunStep(z,p,dayPatrolZone(),save.night,g.dayElapsed||0);
 }
 const step=run?54:39;
 p.stepTravel=(p.stepTravel||0)+travel;
 if(p.stepTravel<step)return false;
 p.stepTravel%=step;
 const soil=playerOnSoil(g,p);
 const rich=typeof window!=="undefined"&&window.LastShelterGameAudio;
 const cue=rich?surfaceCue(g,p,soil):soil?"dirtStep":null;if(!cue)return false;
 const side=p.sfxFootSide=p.sfxFootSide===1?-1:1;
 // Running on loose ground has its own softer foley, not a faster version of the walking impact.
 const softRun=run&&(cue==="step_dirt"?"run_dirt":cue==="step_grass"?"run_grass":null);
 if(softRun&&playSfx(softRun,{gain:softRun==="run_dirt"?.49:.48,pan:side*.12}))return true;
 return playSfx(cue,{gain:softRun?.49:run?.57:.43*.5,rate:softRun?1:run?1.10:.99,pan:side*.12});
}
function insideAudioBox(p,b,pad=0){
 return !!b&&p.x>=b.left-pad&&p.x<=b.right+pad&&p.y>=b.top-pad&&p.y<=b.bottom+pad;
}
function surfaceCue(g,p,soil){
 if(g.lab)return "step_hard";
 const {x,y}=p,a=LAND?.audioZones;
 if(insideAudioBox(p,LAND?.deck)||RIVER?.onDeck?.(x,y))return "step_wood";
 if(MARSH?.wet?.(x,y))return "step_mud";
 if(RIVER?.wet?.(x,y)||PONDS?.wet?.(x,y)||LAND?.lakeInside?.(x,y))return "step_water";
 if(!soil)return "step_hard";
 if(insideAudioBox(p,a?.pine)||insideAudioBox(p,a?.farm))return "step_grass";
 return "step_dirt";
}
function updateSoundscape(g,dt){
 const mixer=window.LastShelterGameAudio;
 if(!mixer)return;
 if(!sound||document.hidden||g.photoStudio||g.lab||g.paused||g.ended||g.fortHidden||g.fortVisit||!g.player){mixer.stop();return;}
 g.soundscapePoll=(g.soundscapePoll??0)-dt;if(g.soundscapePoll>0)return;
 g.soundscapePoll=.38;
 const p=g.player,a=LAND?.audioZones,night=g.phase==="night";
 const river=RIVER?.bridge;
 const nearRiver=river&&Math.abs(p.x-(river.left+river.right)/2)<540&&Math.abs(p.y-river.y)<380;
 const nearPonds=PONDS?.ponds?.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<310);
 let zone="forest";
 if(inShelterLootZone(p.x,p.y))zone="shelter";
 else if(insideAudioBox(p,a?.industry,120))zone="ironworks";
 else if(insideAudioBox(p,a?.water,80)||nearRiver||nearPonds)zone="water";
 else if(insideAudioBox(p,a?.town)||insideAudioBox(p,a?.city))zone="town";
 else if(insideAudioBox(p,a?.farm)||p.x>1850&&p.x<2980&&p.y>3350&&p.y<4200)zone="field";
 let pressure=0;
 for(const z of g.zombies){
  if(z.dead||!(night||z.dayAggro||z.pack))continue;
  const d=Math.hypot(z.x-p.x,z.y-p.y);
  if(d<145)pressure=Math.max(pressure,d<82?.86:.58);
 }
 const cook=zone==="shelter"&&level("restaurant")>0?facilities().find(f=>f.id==="restaurant"):null;
 const campfire=!!cook&&Math.hypot(p.x-cook.x,p.y-cook.y)<155;
 mixer.scene({zone,night,campfire,threat:pressure,driving:!!(g.driving&&g.carFX?.onLooseRoad),raining:g.weather?.kind==="rain"||g.weather==="rain"});
 g.soundEventPoll=(g.soundEventPoll??8)-.38;
 if(g.soundEventPoll<=0){
  g.soundEventPoll=13+Math.random()*13;
  const deer=!night&&!g.driving&&g.deer?.entities?.find(d=>!d.dead&&d.speed<35&&Math.hypot(d.x-p.x,d.y-p.y)<110);
  if(deer)playSfx("deerSnort",{gain:.31,pan:Math.max(-.8,Math.min(.8,(deer.x-p.x)/135))});
  else if(zone==="town"&&!night)playSfx("distant_dog",{gain:.31,pan:.53});
  else if(zone==="forest"&&p.visualGait!=="idle")playSfx("foliage",{gain:.32,pan:-.38});
 }
}
function pressureTargets(g){
 if(g.siegeChoices&&g.elapsed<(g.siegeScan||0))return g.siegeChoices;
 const farms=farmVisible()?farmPlots().filter(p=>save.farm?.beds?.[p.id]).map(p=>({...p,kind:"crop"})):[];
 g.siegeScan=g.elapsed+.36;
 return g.siegeChoices=[...farms,...facilities().filter(f=>level(f.id)>0&&allowedFacility(f.id))
  .map(f=>({...f,kind:"structure"}))];
}
function pressureImpact(g,z,aim,hit,dt){
 if(!aim||!g.raid)return false;
 if(hit?.wall)return false;
 if(aim.kind==="crop"&&Math.abs(z.x-aim.x)<=aim.w*.41&&Math.abs(z.y-aim.y)<=aim.h*.43){
  if(FARM?.trample(save.farm,aim.id)){
   CYCLE.tag(g.raid,"plots",aim.id);g.siegeChoices=null;
   playSfx("wood",{gain:.33,rate:.8});persist();
  }
  return false;
 }
 if(aim.kind==="structure"){
  const edge=Math.hypot(Math.max(0,Math.abs(z.x-aim.x)-aim.hw),Math.max(0,Math.abs(z.y-aim.y)-aim.hh));
  if((hit&&hit.id!==aim.id)||edge>z.r+7)return false;
  const old=facilityCondition(aim.id);
  if(old<=0){g.siegeChoices=null;return false;}
  const rate=CYCLE.damageRate(z,save.night),breach=LEADERS?.get(z.type)?.breach??1,next=Math.max(0,old-dt*z.damage*rate.structure*breach);
  (save.conditions??={})[aim.id]=next;
  CYCLE.tag(g.raid,"buildings",aim.id);
  if(next<=0){g.siegeChoices=null;toast("توقف "+aim.name+" · يحتاج صيانة عند الفجر");persist();}
  z.isStriking=true;return true;
 }
 return false;
}
function raidSummary(raid){
 if(!raid)return "";
 const broken=raid.broken.length,damaged=Math.max(0,raid.walls.length-broken);
 const names=raid.buildings.map(id=>buildings.find(f=>f.id===id)).filter(Boolean);
 const total=broken+damaged+names.length+raid.plots.length;
 if(!total)return '<p class="raid-report">لم يسجّل الملجأ خسائر في هذه الليلة.</p>';
 const rows=[
  broken?`<li>قطع سور مهدّمة: ${broken} · أعد البناء على الأساس</li>`:"",
  damaged?`<li>قطع سور تضررت: ${damaged}</li>`:"",
  raid.plots.length?`<li>حقول دِيست: ${raid.plots.length} · أعد زراعتها</li>`:"",
  ...names.map(f=>`<li>${f.name}: ${Math.floor(facilityCondition(f.id))}٪ متانة · افتح المبنى للإصلاح</li>`)
 ].join("");
 return `<section class="raid-report"><b>تقرير الحصار</b><ul>${rows}</ul></section>`;
}
// Nav state is transient (never serialized). Most enemies use the direct path;
// only obstructed ones solve a small, radius-aware local visibility graph.
const zombieNavigation=new WeakMap(),zombieShoreRoutes=new WeakMap(),zombieWallBeats=new WeakMap(),ZOMBIE_LOOKAHEAD=274;
function zombieSlab(ax,ay,dx,dy,l,t,r,b){
 let enter=0,exit=1;
 if(Math.abs(dx)<1e-8){if(ax<l||ax>r)return Infinity;}
 else{const p=(l-ax)/dx,q=(r-ax)/dx;enter=Math.max(enter,Math.min(p,q));exit=Math.min(exit,Math.max(p,q));}
 if(Math.abs(dy)<1e-8){if(ay<t||ay>b)return Infinity;}
 else{const p=(t-ay)/dy,q=(b-ay)/dy;enter=Math.max(enter,Math.min(p,q));exit=Math.min(exit,Math.max(p,q));}
 return exit>1e-7&&enter<=exit?enter:Infinity;
}
function zombieSegmentHit(a,b,r,o){
 const x=o.x-o.hw,y=o.y-o.hh,right=o.x+o.hw,bottom=o.y+o.hh;
 if(Math.max(a.x,b.x)<x-r||Math.min(a.x,b.x)>right+r||
    Math.max(a.y,b.y)<y-r||Math.min(a.y,b.y)>bottom+r)return Infinity;
 const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
 let first=Math.min(zombieSlab(a.x,a.y,dx,dy,x-r,y,right+r,bottom),
                    zombieSlab(a.x,a.y,dx,dy,x,y-r,right,bottom+r));
 if(len<1e-8)return hits(a.x,a.y,r,o)?0:Infinity;
 if(first===0)return first;
 // Rounded corners are part of the same swept-circle shape as hits().
 for(const cx of [x,right])for(const cy of [y,bottom]){
  const u=a.x-cx,v=a.y-cy,k=u*u+v*v-r*r,proj=u*dx+v*dy;
  const det=proj*proj-len*k;
  if(det<0)continue;
  const q=Math.sqrt(det),enter=(-proj-q)/len,exit=(-proj+q)/len;
  if(exit>1e-7&&enter<=1)first=Math.min(first,Math.max(0,enter));
 }
 return first;
}
function zombieTrace(a,b,r,near,skip=null){
 let first=Infinity,hit=null;
 for(const o of near)if(o!==skip){
  const t=zombieSegmentHit(a,b,r,o);
  if(t<first){first=t;hit=o;if(t===0)break;}
 }
 return hit?{hit,t:first}:null;
}
function zombieBound(point,r,bounds){
 return {x:Math.max(bounds.left+r,Math.min(bounds.right-r,point.x)),
         y:Math.max(bounds.top+r,Math.min(bounds.bottom-r,point.y))};
}
function zombieContactTarget(z,aim,bounds){
 if(aim.kind!=="structure")return zombieBound(aim,z.r,bounds);
 const r=z.r+3,dx=z.x-aim.x,dy=z.y-aim.y;
 const x=Math.max(-aim.hw,Math.min(aim.hw,dx)),y=Math.max(-aim.hh,Math.min(aim.hh,dy));
 const l=Math.hypot(dx-x,dy-y);
 if(l>1e-6)return zombieBound({x:aim.x+x+(dx-x)*r/l,y:aim.y+y+(dy-y)*r/l},z.r,bounds);
 return zombieBound(Math.abs(dx/aim.hw)>Math.abs(dy/aim.hh)
  ?{x:aim.x+(Math.sign(dx)||1)*(aim.hw+r),y:z.y}
  :{x:z.x,y:aim.y+(Math.sign(dy)||1)*(aim.hh+r)},z.r,bounds);
}
function zombieDetour(z,goal,near,bounds){
 const radius=z.r+.35,margin=z.r+3.2,nodes=[z,goal];
 // When a previous step ended flush against a blocker, use the real body
 // radius for the first outgoing edge so the search can back away from it.
 const startRadius=near.some(o=>hits(z.x,z.y,radius,o))?z.r:radius;
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const goalDist=dist(z,goal);
 const nearest=near.map(o=>{
  const from=Math.hypot(Math.max(0,Math.abs(o.x-z.x)-o.hw),Math.max(0,Math.abs(o.y-z.y)-o.hh));
  const to=Math.hypot(Math.max(0,Math.abs(o.x-goal.x)-o.hw),Math.max(0,Math.abs(o.y-goal.y)-o.hh));
  return {o,key:from+to,from};
 }).filter(q=>q.from<ZOMBIE_LOOKAHEAD+90).sort((a,b)=>a.key-b.key).slice(0,22);
 for(const {o} of nearest)for(const sx of [-1,1])for(const sy of [-1,1]){
  const p={x:o.x+sx*(o.hw+margin),y:o.y+sy*(o.hh+margin)};
  if(p.x<bounds.left+radius||p.x>bounds.right-radius||p.y<bounds.top+radius||p.y>bounds.bottom-radius||
     dist(z,p)>ZOMBIE_LOOKAHEAD+94||near.some(q=>hits(p.x,p.y,radius,q)))continue;
  nodes.push(p);
 }
 const h=nodes.map(p=>dist(p,goal)),cost=nodes.map(()=>Infinity),prev=nodes.map(()=>-1),closed=new Set();
 cost[0]=0;
 let best=0;
 for(let i=0;i<25;i++){
  let at=-1,f=Infinity;
  for(let j=0;j<nodes.length;j++){
   const score=cost[j]+h[j];
   if(!closed.has(j)&&score<f){at=j;f=score;}
  }
  if(at<0)break;
  if(at===1){best=1;break;}
  closed.add(at);
  if(h[at]+cost[at]*.20<h[best]+cost[best]*.20)best=at;
  for(let j=1;j<nodes.length;j++)if(!closed.has(j)&&j!==at){
   const next=cost[at]+dist(nodes[at],nodes[j]);
   if(next<cost[j]&&next<=goalDist*1.85+145&&!zombieTrace(nodes[at],nodes[j],at===0?startRadius:radius,near)){
    cost[j]=next;prev[j]=at;
   }
  }
 }
 const points=[];
 for(let at=best;at>0;at=prev[at])points.unshift(nodes[at]);
 return {points,complete:best===1,cost:cost[best]};
}
function zombieStep(z,point,step,near,bounds){
 const dx=point.x-z.x,dy=point.y-z.y,size=Math.hypot(dx,dy);
 if(size<1e-5||step<=0)return;
 const frac=Math.min(1,step/size);
 const next=zombieBound({x:z.x+dx*frac,y:z.y+dy*frac},z.r,bounds);
 const collision=zombieTrace(z,next,z.r,near);
 const move=collision?Math.max(0,collision.t-.035/Math.max(step,.035)):1;
 z.x+=(next.x-z.x)*move;z.y+=(next.y-z.y)*move;
 return collision?.hit;
}
function attackableZombieWall(o){
 // The stone piers remain solid when the doors swing away, not targets.
 return !!(o?.wall?.hp>0&&!o.gateJamb&&!(o.wall.gate&&o.wall.open));
}
function steerZombie(z,target,step,near,bounds,clock,siege,canBreach=!z.day){
 const x=target.x-z.x,y=target.y-z.y,d=Math.hypot(x,y),f=Math.min(1,ZOMBIE_LOOKAHEAD/Math.max(.1,d));
 const dest={x:z.x+x*f,y:z.y+y*f};
 const blocked=zombieTrace(z,dest,z.r,near);
 if(!blocked){zombieNavigation.delete(z);zombieStep(z,dest,step,near,bounds);return null;}
 const wall=canBreach&&attackableZombieWall(blocked.hit)?blocked.hit:null;
 // A designated raider intentionally breaks a closed wall. Other pursuers
 // prefer a usable open route, and attack only if the wall really bars it.
 if(!wall||!siege){
  let nav=zombieNavigation.get(z);
  while(nav?.points.length&&Math.hypot(nav.points[0].x-z.x,nav.points[0].y-z.y)<=2)nav.points.shift();
  const arrival=nav&&Math.hypot(nav.x-target.x,nav.y-target.y);
  let interrupted=nav?.points[0]&&zombieTrace(z,nav.points[0],z.r,near);
  if(!nav||(clock>=nav.retry&&(arrival>24||!nav.points.length||interrupted))||arrival>86){
   nav=zombieDetour(z,dest,near,bounds);
   nav.x=target.x;nav.y=target.y;nav.retry=clock+.31;
   zombieNavigation.set(z,nav);
   interrupted=false;
  }
  if(nav.points.length&&!interrupted&&(!wall||(nav.complete&&nav.cost<=d*1.48+60))){
   zombieStep(z,nav.points[0],step,near,bounds);return null;
  }
 }
 const stoppedOn=zombieStep(z,dest,step,near,bounds);
 // Only the solid you reached can be struck, never a neighboring wall behind it.
 const contact=stoppedOn||blocked.hit;
 if(canBreach&&attackableZombieWall(contact)&&hits(z.x,z.y,z.r+1.35,contact))return contact;
 return null;
}
function packShelteredByGate(g,z,p){
 const ring=activePerimeter(),camp=dayPatrolZones[ring];
 if(!ENCOUNTERS?.isProtected(p,camp)||ENCOUNTERS.isProtected(z,camp))return false;
 return g.barricades.some(b=>b.gate&&b.ring===ring&&b.hp>0&&!b.open);
}
function zombieTravelPace(g,z,d,base,chasing){
 const pace=z.pack&&chasing&&ENCOUNTERS?ENCOUNTERS.packPace(z,d,base):base;
 // Scale travel only: retain relative archetype speeds, chase behavior and attack cadence.
 return pace*.88;
}
function tickZombie(g,z,dt,dayCamp=CAMP_DAY){
 if(z.dead)return;
 const p=g.player,ox=z.x,oy=z.y,d=Math.hypot(p.x-z.x,p.y-z.y);
 if(g.phase==="night"&&z.heardStep)delete z.heardStep;
 let intent=z.day&&!z.pack&&ENCOUNTERS?ENCOUNTERS.dayIntent(z,p,dayCamp,save.night,g.dayElapsed||0):null;
 z.investigating=!!intent?.investigating;
 if(!g.lab&&!g.buildTrial&&ENCOUNTERS&&intent?.chasing&&!z.pack){z.pack=true;z.dayAggro=true;}
 if(z.pack&&z.day&&ENCOUNTERS)intent=ENCOUNTERS.packIntent(z,p);
 const tower=g.towerRide?occupiedCombatTower(g):null;
 const towerAim=tower&&!z.day&&(!z.siege||d<310)?{...tower,kind:"structure"}:null;
 // Keep assigned night raids for sheltered targets; a committed daytime
 // pack still tracks the player outside, in the same court, or through an open gate.
 const siege=!!(z.siege&&g.assault&&CYCLE&&(!z.pack||packShelteredByGate(g,z,p)));
 const raidAim=towerAim||(siege?CYCLE.objective(z,p,pressureTargets(g)):null);
 const aim=intent||raidAim||p,angle=Math.atan2(aim.y-z.y,aim.x-z.x);
 const chasing=!raidAim&&(!intent||intent.chasing);if(intent)z.dayAggro=chasing;
 z.lookX=Math.cos(angle);z.lookY=Math.sin(angle);z.isStriking=false;
 if(chasing&&d<166&&!z.audioAlert){z.audioAlert=true;zombieSound("zombieAlert",z,.69);}
 else if(!chasing||d>242)z.audioAlert=false;
 const slowed=z.towerSlowUntil>g.elapsed?(z.towerSlowPercent||0)/100:0;
 const t=(z.day?g.dayElapsed:g.elapsed)||0;
 const q=LEADERS?.get(z.type),baseSpeed=(q?LEADERS.movement(q,z,d,t):(ROSTER?.speed(z,d,t)??z.speed))*(intent?.speedScale??1);
 const speed=zombieTravelPace(g,z,d,baseSpeed,chasing)*(1-slowed);
 const margin=ZOMBIE_LOOKAHEAD+96;
 const obs=solids(z).filter(b=>(!b.wall||b.wall.hp>0)&&Math.abs(z.x-b.x)<=margin+b.hw&&Math.abs(z.y-b.y)<=margin+b.hh);
 if(z.day&&!z.pack&&dayCamp)obs.push(dayCamp);
 const bounds=g.lab?.bounds||{left:0,right:WW,top:0,bottom:HH};
 const inReach=()=>Math.hypot(z.x-p.x,z.y-p.y)<z.r+Math.max(18,(p.r||12)+7)&&!zombieTrace(z,p,1,obs);
 const target=zombieContactTarget(z,aim,bounds);
 const nearAim=Math.hypot(target.x-z.x,target.y-z.y);
 const raidBlock=raidAim?zombieTrace(z,target,1,obs)?.hit:null;
 const towerEdge=towerAim?Math.hypot(Math.max(0,Math.abs(z.x-tower.x)-tower.hw),Math.max(0,Math.abs(z.y-tower.y)-tower.hh)):Infinity;
 const pressingTower=towerAim&&towerEdge<=z.r+6&&(!raidBlock||raidBlock.id===tower.id);
 if(pressingTower){
  const old=facilityCondition(tower.id),armor=1-.05*Math.min(4,level(tower.id)-1);
  const next=Math.max(0,old-z.damage*dt*.86*armor);
  (save.conditions??={})[tower.id]=next;
  if(g.raid&&CYCLE)CYCLE.tag(g.raid,"buildings",tower.id);
  z.isStriking=true;
  if(next===0){leaveCombatTower(g,true);persist();}
 }
 const pauseForRaid=pressingTower||raidAim&&!towerAim&&pressureImpact(g,z,raidAim,raidBlock,dt);
 let obstacle=null;
 if(!pauseForRaid&&(!chasing||!inReach())&&nearAim>(chasing?.45:5)){
  let travel=target;
  if(z.pack&&chasing&&typeof LAND!=="undefined"&&LAND?.lakeDetour){
   const closeObs=obs.filter(b=>b.lake);
   let cached=zombieShoreRoutes.get(z);
   if(cached?.point&&Math.hypot(cached.point.x-z.x,cached.point.y-z.y)<28){zombieShoreRoutes.delete(z);cached=null;}
   if(!cached&&closeObs.length&&zombieTrace(z,target,z.r,closeObs)?.hit){
    cached={point:LAND.lakeDetour(z,target,z.r),until:t+1.4};
    zombieShoreRoutes.set(z,cached);
   }
   if(cached?.until>t&&cached.point)travel=cached.point;
   else if(cached&&cached.until<=t)zombieShoreRoutes.delete(z);
  }
  obstacle=steerZombie(z,travel,speed*dt,obs,bounds,t,siege,!z.day||!!(z.pack&&chasing));
 }
 if(obstacle?.wall){
  const wall=obstacle.wall,id=wall.site||`barrier:${Math.floor(wall.x)}:${Math.floor(wall.y)}`;
  wall.hp=Math.max(0,wall.hp-dt*z.damage*(siege?CYCLE.damageRate(z,save.night).wall:.30)*(q?.breach??1));
  // Face the surface actually being struck, including the east/west walls.
  const dx=obstacle.x+Math.max(-obstacle.hw,Math.min(obstacle.hw,z.x-obstacle.x))-z.x;
  const dy=obstacle.y+Math.max(-obstacle.hh,Math.min(obstacle.hh,z.y-obstacle.y))-z.y;
  const edge=Math.hypot(dx,dy);
  if(edge>.01){z.lookX=dx/edge;z.lookY=dy/edge;}
  z.isStriking=true;
  const beat=zombieWallBeats.get(z);
  if(!beat||beat.wall!==wall||beat.day!==!!z.day||t>=beat.next){
   zombieSound("zombieWallImpact",z,.76);zombieWallBeats.set(z,{wall,day:!!z.day,next:t+(q?LEADERS.cadence(q,z):.8)});
  }
  if(g.assault&&g.raid){CYCLE.tag(g.raid,"walls",id);if(wall.hp<=0)CYCLE.tag(g.raid,"broken",id);}
 }else zombieWallBeats.delete(z);
 z.walkX=z.x-ox;z.walkY=z.y-oy;const travelled=Math.hypot(z.walkX,z.walkY);z.isWalking=travelled>.12;
 if(d<155&&z.isWalking){
  const stride=z.type==="crawler"?20:z.type==="armored"||z.type==="tank"?32:26;
  z.audioTravel=(z.audioTravel||0)+travelled;
  if(z.audioTravel>=stride){z.audioTravel%=stride;zombieSound("zombieStep",z,.56);}
 }
 // Attack audio follows the existing reach/cooldown. It never changes damage timing.
 const gapToSurvivor=Math.hypot(z.x-p.x,z.y-p.y);
 const melee=chasing&&!obstacle&&inReach();
 const ready=chasing&&!obstacle&&!p.dead&&gapToSurvivor<z.r+45&&z.attack<=.22&&!zombieTrace(z,p,1,obs);
 if(ready&&!z.audioWindup){
  z.audioWindup=true;
  zombieSound("zombieAttack",z,.92);
 }else if(z.audioWindup&&!ready&&!melee){
  if(chasing&&!obstacle&&gapToSurvivor<z.r+65)zombieSound("zombieClawSwish",z,.72);
  z.audioWindup=false;
 }
 if(melee){
  z.isStriking=true;z.attack-=dt;
  if(z.attack<=0){
   g.health-=z.damage;z.attack=q?LEADERS.cadence(q,z):z.pack?.62:.7;g.damageFlash=.12;
   if(!z.audioWindup)zombieSound("zombieAttack",z,.85);
   z.audioWindup=false;
   zombieSound("zombiePlayerImpact",z,1);
  }
 }
}
function ageArrowMarks(g,dt){
 if(!g.arrowMarks?.length)return;
 for(const m of g.arrowMarks)m.age+=dt;
 g.arrowMarks=g.arrowMarks.filter(m=>m.age<m.life);
}
function projectedBowTip(b,end,stepLength,t){
 const viz=arrowVisual(b,(b.travel||0)+stepLength*t);
 return {x:b.x+(end.x-b.x)*t+viz.x,y:b.y+(end.y-b.y)*t+viz.y};
}
function bowHeadIntersection(b,end,distance,z,head){
 if(!(distance>0)||!head||!Number.isFinite(zombieSegmentHit(b,end,z.r+29,{x:z.x,y:z.y,hw:0,hh:0})))return Infinity;
 // Check the visible tip only where the arrow is also near this enemy in
 // world space. An unrelated sprite behind/above the target cannot be hit.
 const along=((z.x-b.x)*(end.x-b.x)+(z.y-b.y)*(end.y-b.y))/distance;
 const depth=b.aimedAtHead?z.r+19:Math.max(6,z.r*.70),low=Math.max(0,(along-depth)/distance),high=Math.min(1,(along+depth)/distance);
 if(high<low)return Infinity;
 const steps=Math.max(1,Math.ceil((high-low)*distance/12)),o={x:head.x,y:head.y,hw:0,hh:0};
 let at=projectedBowTip(b,end,distance,low);
 for(let i=1;i<=steps;i++){
  const next=projectedBowTip(b,end,distance,low+(high-low)*i/steps);
  const t=zombieSegmentHit(at,next,head.r+.7,o);
  if(Number.isFinite(t))return low+(high-low)*(i-1+t)/steps;
  at=next;
 }
 return Infinity;
}
function tickBullets(g,dt){
 ageArrowMarks(g,dt);
 if(!g.bullets.length)return;
 const common=solids(g.player),targets=combatTargets(g);
 const playerBowTargets=g.bullets.some(b=>b.tool==="bow"&&!b.crew)?[...targets,...bowWildlife(g)]:targets;
 const headCache=new Map(),now=performance.now();
 for(const b of g.bullets){
  const step=Math.max(0,Math.min(dt,b.life)),end={x:b.x+b.vx*step,y:b.y+b.vy*step};
  const distance=Math.hypot(b.vx,b.vy)*step,traveled=b.travel||0;
  const blockers=Math.hypot(b.x-g.player.x,b.y-g.player.y)>285?solids(b):common;
  let first=Infinity,target=null,hit=null,region=null,head=null;
  for(const o of blockers){
   if((b.tower&&o.id===b.tower)||(b.tool==="bow"&&clearsShelterWall(b.campRing,o,b.vx,b.vy)))continue;
   const fraction=zombieSegmentHit(b,end,1,o);
   if(fraction>=first)continue;
   // Apart from a friendly night bow shot, only a raised source can clear a low wall.
   const drop=Math.max(45,b.drop||0),height=b.tower?b.altitude*Math.max(0,1-(traveled+distance*fraction)/drop):0;
   if(o.wall&&height>(o.wall.gate?24:28))continue;
   first=fraction;target=null;hit=o;
  }
  for(const z of b.tool==="bow"&&!b.crew?playerBowTargets:targets)if(!z.dead){
   const bodyT=zombieSegmentHit(b,end,z.r+3,{x:z.x,y:z.y,hw:0,hh:0});
   if(b.tool==="bow"&&!headCache.has(z))headCache.set(z,zombieBowHead(g,z,now));
   const anchor=b.tool==="bow"?headCache.get(z):null;
   const headT=bowHeadIntersection(b,end,distance,z,anchor),fraction=Math.min(bodyT,headT);
   if(fraction<first){first=fraction;target=z;region=headT<=bodyT?"head":"body";head=anchor;}
  }
  const ratio=Math.min(1,first);
  b.x+=(end.x-b.x)*ratio;b.y+=(end.y-b.y)*ratio;
  b.life-=dt;b.travel=traveled+distance*ratio;b.dead=Number.isFinite(first);
  if(b.tool==="bow"&&(b.dead||b.life<=0)){
   markArrow(g,b,target,hit,region,head);
   const dist=Math.hypot(b.x-g.player.x,b.y-g.player.y);
   // Ground strikes remain faintly audible at the default bow's full range.
   const audible=target||hit?255:330;
   if(dist<audible)playSfx(target||hit?"arrow_hit":"eventArrowLand",{gain:.60*(1-dist/audible),pan:Math.max(-.85,Math.min(.85,(b.x-g.player.x)/140))});
  }else if(hit&&b.dead&&b.tool!=="tower-stone"){
   const dx=b.x-g.player.x,dist=Math.hypot(dx,b.y-g.player.y);
   if(dist<220)playSfx(hit.kind==="rock"||g.rocks?.includes(hit)?"stoneImpact":"eventProjectileBlock",{gain:.62*(1-dist/220),pan:Math.max(-.85,Math.min(.85,dx/140))});
  }
  if(target){
   if(target.kind==="deer")strikeDeer(g,target,b.damage);
   else hurtTarget(target,region==="head"?Math.ceil(b.damage*1.25):b.damage,b.tool==="tower-stone"?"axe":b.tool==="bow"?"bow":"gun",b.tool==="tower-stone"?"stone":b.tool==="bow"?"bow":"gun");
   if(b.tower)missionEvent({type:"tower",facility:b.tower,amount:1});
  }
 }
 g.bullets=g.bullets.filter(b=>!b.dead&&b.life>0);
}
function ageFalls(g,dt){
 for(const z of g.falls)z.age+=dt*1000;
 g.falls=g.falls.filter(z=>z.age<1920);
}
function expeditionPack(g){
 return !g.lab&&!g.buildTrial?g.zombies.filter(z=>z.pack&&!z.dead):[];
}
function tickPack(g,dt){
 if(!ENCOUNTERS||!WORLD||g.lab||g.buildTrial)return;
 const p=g.player,n=save.night,protectedPlayer=ENCOUNTERS.isProtected(p,CAMP_DAY,20);
 const active=g.zombies.filter(z=>z.pack&&!z.dead);
 if(!active.length){g.packTime=0;g.packDelay=3;return;}
 if(protectedPlayer||g.phase==="night"&&withinCamp(p))return;
 g.packTime=Math.min(3600,(g.packTime||0)+dt);
 g.packDelay=(g.packDelay??3)-dt;
 const rule=ENCOUNTERS.chaseBand(g.packTime,n);
 if(g.packDelay>0||active.length>=rule.cap||g.phase==="night"&&pendingLeader(g)&&g.zombies.length>=ENCOUNTERS.night(n).cap-1)return;
 const occupied=new Set(g.zombies.filter(z=>!z.dead).map(z=>z.type));
 const pool=ENCOUNTERS.packTypes(n),cursor=(g.packCursor||0)%pool.length;
 let typeIndex=-1;
 for(let i=0;i<pool.length;i++){const k=(cursor+i)%pool.length;if(!occupied.has(pool[k])){typeIndex=k;break;}}
 if(typeIndex<0){g.packDelay=rule.interval;return;}
 const type=pool[typeIndex],r=ROSTER?.get(type)?.r??(type==="tank"?17:12);
 const c=camera(),{w,h}=viewFrame();
 const out=q=>q.x<c.x-25||q.x>c.x+w+25||q.y<c.y-25||q.y>c.y+h+25;
 const sites=ENCOUNTERS.spawnCandidates(p,WW,HH,CAMP_DAY,n);
 const site=[...sites.filter(out),...sites.filter(q=>!out(q))].find(q=>
   !g.zombies.some(z=>!z.dead&&Math.hypot(z.x-q.x,z.y-q.y)<94)&&
   !solids(q).some(b=>hits(q.x,q.y,r+5,b))&&!zombieTrace(q,p,1,solids(q).filter(b=>b.lake)));
 if(!site){g.packDelay=1.6;return;}
 const profile=ROSTER?.make(type,site.x,site.y,1,(g.packCursor||0)*1.618)
  ||{...ENCOUNTERS.makeDayZombie(site,n,g.packCursor),type,r,tempo:(g.packCursor||0)*1.618};
 Object.assign(profile,{pack:true,day:g.phase==="day",siege:false,dayAggro:true,
  damage:Math.min(profile.damage,8+Math.floor(n*.75)),hp:Math.min(profile.hp,28+n*4)});
 profile.maxHp=profile.hp;profile.attack=.48;
 g.zombies.push(profile);g.packCursor=(g.packCursor||0)+(typeIndex-cursor+pool.length)%pool.length+1;
 g.packDelay=rule.interval;
}
// Lastlight guards are a localized fictional encounter. No projectiles persist after retreat.
function tickKeep(g,dt){
 if(!LAND?.nearKeep||g.lab||g.buildTrial)return;
 const p=g.player;
 if(!LAND.nearKeep(p.x,p.y,410)){
  if(g.keepAlert)g.keepAlert=null;
  return;
 }
 const alarm=g.keepAlert??={warning:0,reload:0,flash:[],guard:null,engaged:false};
 for(const f of alarm.flash)f.life-=dt;
 alarm.flash=alarm.flash.filter(f=>f.life>0);
 const candidates=LAND.keepGuards.map(m=>({m,d:Math.hypot(m.x-p.x,m.y-p.y)}))
  .filter(q=>q.d<255).sort((a,b)=>a.d-b.d);
 const guard=candidates.find(q=>!zombieTrace(q.m,p,1,solids(q.m)));
 if(!guard){
  alarm.engaged=false;alarm.guard=null;alarm.warning=0;alarm.reload=0;return;
 }
 alarm.guard=guard.m.id;
 if(!alarm.engaged){
  alarm.engaged=true;alarm.warning=1.6;alarm.reload=0;
  toast("حراس آخر ضوء: توقّف! ابتعد عن البوابة.",{urgent:true});
 }
 if(alarm.warning>0){alarm.warning=Math.max(0,alarm.warning-dt);return;}
 alarm.reload-=dt;
 if(alarm.reload<=0){
  alarm.reload=1.08;
  alarm.flash.push({x:guard.m.x,y:guard.m.y-24,tx:p.x,ty:p.y-19,life:.17,id:guard.m.id});
  // They repel intruders rather than ending a run. Zombie damage and night difficulty are unaffected.
  if(g.health>1)g.health=Math.max(1,g.health-7);
  g.damageFlash=.10;
  playSfx("shot",{gain:.52});
 }
}
function drawKeepShots(g){
 if(!g.keepAlert?.flash?.length)return;
 ctx.save();ctx.lineWidth=1.75;
 for(const f of g.keepAlert.flash){
  ctx.globalAlpha=Math.min(1,f.life/.11);ctx.strokeStyle="#ffcc7e";ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.lineTo(f.tx,f.ty);ctx.stroke();
  ctx.fillStyle="#ffdf98";ctx.beginPath();ctx.arc(f.x,f.y,4,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
}
function tickDayEncounters(g,dt){
 if(!ENCOUNTERS||!WORLD||g.lab||g.buildTrial)return;
 const p=g.player,n=save.night,rules=ENCOUNTERS.day(n),patrol=dayPatrolZone();
 g.dayElapsed=(g.dayElapsed||0)+dt;
 g.zombies=g.zombies.filter(z=>!z.dead&&!ENCOUNTERS.shouldDespawn(z,p,patrol,n));
 if(ENCOUNTERS.isProtected(p,CAMP_DAY)){
  g.daySpawn=rules.grace;
 }else{
  g.daySpawn=(g.daySpawn??rules.grace)-dt;
  if(g.daySpawn<=0&&!g.zombies.some(z=>z.pack)&&g.zombies.length<rules.cap){
   const c=camera(),{w,h}=viewFrame();
   const outside=q=>q.x<c.x-35||q.x>c.x+w+35||q.y<c.y-35||q.y>c.y+h+35;
   const sites=ENCOUNTERS.spawnCandidates(p,WW,HH,CAMP_DAY,n);
   const site=[...sites.filter(outside),...sites.filter(q=>!outside(q))].find(q=>
    !g.zombies.some(z=>Math.hypot(q.x-z.x,q.y-z.y)<83)&&!solids(q).some(b=>hits(q.x,q.y,18,b)));
   if(site){
    const serial=g.daySerial||0,roamer=ENCOUNTERS.makeDayZombie(site,n,serial);
    const preferred=ROSTER?.chooseDay?.(n,serial)||roamer.type;
    const appearance=[preferred,"walker","crawler","lurker"].find(id=>!g.zombies.some(z=>!z.dead&&z.type===id));
    // Unalerted roamers retain their normal strength and patrol.
    if(appearance)roamer.type=appearance;
    g.zombies.push(roamer);g.daySerial=serial+1;
   }
   g.daySpawn=site?rules.interval:rules.retry;
  }
 }
 for(const z of g.zombies)tickZombie(g,z,dt,patrol);
 tickPack(g,dt);
 if(g.health<=0){
  if(g.driving)parkVehicle(g,true);
  p.x=HOME_X;p.y=BASE_H/2+66;placeOnFreeGround(p);
  g.health=g.maxHealth;g.damageFlash=0;g.work=null;g.zombies=[];g.falls=[];g.bullets=[];g.supplies=[];p.axeSwing=null;
  g.daySpawn=rules.grace;g.packTime=0;g.packDelay=3;p.pendingArrow=null;p.bowPose=null;playSfx("survivorFall",{gain:.55});playSfx("eventDefeat",{gain:.68});persist();toast("عدت إلى الملجأ بعد هجوم الزومبي · تقدّمك محفوظ");
 }
}
function removeBrokenWalls(g){
 if(g.barricades.every(b=>b.hp>0))return;
 g.barricades=g.barricades.filter(b=>b.hp>0);
 playSfx("eventWallDown",{gain:.77});persist();toast("ثغرة في السور! يمكنك إعادة بناء القطعة.",{urgent:true});
}
function update(dt){
 const g=game,p=g.player,px0=p.x,py0=p.y;
 if(g.vehicleLab){VL.update(g.vehicleLab,movementIntent(),dt,moveBody,vehicleLabCollision);g.driving=g.vehicleLab.stage==="driving";refreshVehicleLab(g.vehicleLab);return;}
 if(g.photoStudio){updatePhotoStudio(g,dt);return;}
 if(tickFort(g,dt))return;
 const climbing=!!g.towerRide;
 if(climbing)tickCombatTower(g,dt);
 p.fire=Math.max(0,p.fire-dt);
 if(g.farmGesture)tickFarmGesture(g,dt);
 tickCampaignVehicle(g,dt);
 const {dx,dy,pace}=g.farmGesture||carTransition(g)?{dx:0,dy:0,pace:0}:movementIntent();
 const boost=(!g.lab&&!g.buildTrial&&SKILLS)?SKILLS.stride(p,skillRank("stamina"),pace>=WALK_GAIT_THRESHOLD&&!climbing,dt):1;
 let pacedTravel=0;
 if(pace&&!climbing){
  if(g.work){const wt=g.work.target;if(wt&&wt.kind==="tree"){const tr=g.trees.find(t=>t.id===wt.id);if(tr)tr.flip=false}g.work=null;toast("تم إلغاء العمل")}
  if(g.driving)driveStep(g,dx,dy,pace,dt);
  else {const step=controlledFootStep(p,pace,dt,boost);moveBody(p,dx*step,dy*step);pacedTravel=Math.hypot(p.x-px0,p.y-py0);p.dirX=dx;p.dirY=dy;}
 }
 if(g.carFX?.stage==="driving"){
  const fx=g.carFX,s=vehicleData();Object.assign(fx.car,{x:s.x,y:s.y,heading:s.heading,wheelSP:fx.speed/CAR.SPEED});
  if(sound)fx.sfx?.engine(fx.speed/CAR.SPEED,s.fuel>0);
 }
 for(const t of g.trees)if(t.cut&&Date.now()>=t.regrow&&![p,...g.zombies].some(b=>hits(b.x,b.y,b.r,{...t,hw:8,hh:8}))){t.cut=false;delete t.fallElapsed;t.flip=false}
 for(const r of g.rocks)if(r.cut&&Date.now()>=r.regrow&&![p,...g.zombies].some(b=>hits(b.x,b.y,b.r,r)))r.cut=false;
 if(CYCLE&&!g.lab&&!g.buildTrial&&g.phase==="day"){
  const day=CYCLE.tick(save.calendar,dt);
  if(day.warning){playCue("night");toast(day.warning===20?"بقي 20 ثانية على حلول الظلام!":"الظلام بعد دقيقة. أكمل مهمتك أو عد إلى الملجأ",{urgent:day.warning===20});}
  if(day.night)startNight({auto:true});
  else tickMissions(g,dt);
 }
 if(!g.lab){
  if(g.buildDust?.length)g.buildDust=FACILITY_VIZ.tick(g.buildDust,dt);
  tickFallingTrees(g,dt);fieldUpdate(dt);tickCrew(g,dt);
 }
 const traversed=climbing?0:Math.hypot(p.x-px0,p.y-py0),gait=traversed>.04?(pace>=WALK_GAIT_THRESHOLD?"run":"walk"):"idle";
 p.visualGait=gait;
 updatePlayerFootfall(g,pacedTravel,pace);
 // Advance by actual travel, not elapsed render time, so wall contact never walks in place.
 p.visualStride=gait==="idle"?0:((p.visualStride||0)+traversed/playerStrideLength(gait))%1;
 if(tickReplacementTrees(g))persist();
 if(!g.lab&&!climbing){if(!g.driving)collectSupplies(dt);if(traversed>.04){if(!g.driving)collectForage();tickDiscovery(g);}}
 if(!g.lab&&!g.buildTrial&&SKILLS&&save.fieldPouch&&withinCamp(p)){
  const cargo=save.fieldPouch;
  if(cargo.wood||cargo.scrap||cargo.stone){
   for(const id of ["wood","scrap","stone"])save[id]+=cargo[id]||0;
   delete save.fieldPouch;persist();toast("أُضيفت مواد جراب الحمل إلى مخزن الملجأ");
  }
 }
 if(g.deer){
  const obstacles=solids();
  g.deer.update(dt,p,(x,y,r)=>!obstacles.some(b=>hits(x,y,r,b)));
 }
 tickRemoteRoamers(g,dt);
 updateHunt(g,dt);tickAxe(g,dt);tickPlayerBow(g,dt);tickKeep(g,dt);
 if(keys.attack)attackCurrent();
 g.autosave+=dt;if(g.autosave>=3){g.autosave=0;persist()}
 if(g.phase==="day"){
  ageFalls(g,dt);tickDayEncounters(g,dt);removeBrokenWalls(g);tickBullets(g,dt);
  tickShelterGrowl(g,dt);
  if(g.damageFlash>0)g.damageFlash-=dt;
  refreshHud();return;
 }
 g.elapsed+=dt;g.spawn-=dt;
 if(withinCamp(p)){
  g.defenseWatch=(g.defenseWatch||0)+dt;
  if(storyAllowed()&&storyData().stage==="watch")g.storyWatch=(g.storyWatch||0)+dt;
 }
 ageFalls(g,dt);
 const route=storyPlan(),earlyBeacon=!!route&&route===STORY?.branches.beacon&&g.elapsed<10;
 const wave=ENCOUNTERS?.night(save.night,{story:storyAllowed()&&storyData().stage==="watch",earlyBeacon})
  ||{cap:Math.min(11,5+Math.floor(save.night/2)),interval:Math.max(.60,(1.9-.045*(save.night-1))*(earlyBeacon?.72:1))};
 const vanillaInterval=CYCLE?.raidInterval(wave.interval)??wave.interval;
 const rebuildPressure=rebuildAllowed()?REBUILD.pressure(save.reconstruction,save.night,g.elapsed,vanillaInterval):null;
 const raidOpen=(g.buildTrial||(CYCLE?.raidCanSpawn(g.elapsed)??true))&&(!rebuildPressure||rebuildPressure.open);
 // Keep one slot available on a commander night, rather than overcrowding the wave.
 const commander=pendingLeader(g);
 if(commander&&raidOpen&&g.zombies.length<wave.cap)spawnLeader(g,commander);
 if(!g.lab&&raidOpen&&g.elapsed<nightDuration()&&g.spawn<=0&&g.zombies.length<wave.cap-(pendingLeader(g)?1:0)){
  const spawned=spawnZombie();
  g.spawn=spawned?(g.buildTrial?wave.interval:(rebuildPressure?.interval??vanillaInterval)):.8;
 }
 if(!g.lab)towerTick(dt);for(const t of g.traces)t.life-=dt;g.traces=g.traces.filter(t=>t.life>0);
 for(const z of g.zombies){
  if(!g.lab&&!g.buildTrial&&!withinCamp(p)&&!z.siege&&!LEADERS?.get(z.type)&&Math.hypot(p.x-z.x,p.y-z.y)<230)z.pack=true;
  tickZombie(g,z,dt);
 }
 tickPack(g,dt);
 tickShelterGrowl(g,dt);
 removeBrokenWalls(g);
 tickBullets(g,dt);
 g.zombies=g.zombies.filter(z=>!z.dead);
 if(g.lab){
  if(g.health<=0){g.lab.result="انتهت التجربة · اضغط ↻ لإعادتها";g.paused=true;}
  else if(!g.zombies.length&&!g.lab.result)g.lab.result="نجحت في التجربة · اضغط ↻ لإعادتها";
  if(g.damageFlash>0)g.damageFlash-=dt;
  refreshHud();
  return;
 }
 refreshHud();
 if(g.health<=0){finishNight(false);return}
 // The timer determines dawn. Enemies retreat; a trapped distant zombie cannot block progress.
 if(g.elapsed>=nightDuration()){finishNight(true);return}
 if(g.damageFlash>0)g.damageFlash-=dt;
}
function fmt(t){let m=Math.floor(t/60),s=Math.floor(t%60);return String(m).padStart(2,"0")+":"+String(s).padStart(2,"0")}
// Same origin as the previous build; additional terrain is appended below y = BASE_H.
const imageAsset=path=>{const i=new Image();i.src="assets/terrain/"+path+(path.includes("ground")?"?v=16":"");return i};
const groundBase=imageAsset("ground-base.webp"),southGround=imageAsset("south-ground.webp"),landmarkArt=imageAsset("landmarks.webp");
const landmarkArtMap={"oak":[2,2,123,117],"deepOak":[168,2,114,117],"goldOak":[334,2,111,117],"amberOak":[500,2,99,117],"pinkOak":[666,2,108,117],"palm":[832,2,113,117],"palmSmall":[998,2,100,117],"berries":[1164,2,116,116],"yellowBush":[1330,2,106,111],"whiteBush":[1496,2,96,98],"violetBush":[2,142,92,91],"limeBush":[168,142,83,78],"ridge":[334,142,159,104],"bigRock":[500,142,155,117],"rockLine":[666,142,159,102],"slantedRock":[832,142,158,117],"roundRock":[998,142,146,100],"flatRock":[1164,142,144,89],"doubleRock":[1330,142,121,74],"stones":[1496,142,95,70],"stonePair":[2,282,78,61],"gravelA":[168,282,88,50],"gravelB":[334,282,70,62],"gravelC":[500,282,69,37],"grassA":[666,282,159,113],"grassB":[832,282,159,111],"flowers":[998,282,159,117],"moss":[1164,282,154,117],"sprigsA":[1330,282,148,117],"sprigsB":[1496,282,117,103],"sprigsC":[2,422,101,98],"sprigsD":[168,422,106,65],"sprigsE":[334,422,100,77],"mossPieces":[500,422,98,86],"flowerStones":[666,422,93,101],"fieldPieces":[832,422,99,93],"dirt":[998,422,159,90],"cracks":[1164,422,159,104],"pebbles":[1330,422,159,114],"wetA":[1496,422,159,105],"wetB":[2,562,159,108],"mossPad":[168,562,143,117],"algae":[334,562,159,107],"sand":[500,562,159,111],"stump":[666,562,102,95],"log":[832,562,79,108],"branch":[998,562,133,84]};
function drawGroundBase(cam,vw,vh){
 ctx.fillStyle="#60644a";ctx.fillRect(cam.x,cam.y,vw,vh);
 WORLD?.drawGround(ctx,cam,vw,vh);
 const rend=Math.min(CORE_W,cam.x+vw),end=Math.min(CORE_H,cam.y+vh),width=rend-cam.x;
 if(width<=0||end<=cam.y)return;
 const parts=[[0,BASE_H,groundBase],[BASE_H,CORE_H,southGround]];
 for(const [y0,y1,img] of parts){
  const y=Math.max(y0,cam.y),bottom=Math.min(y1,end);
  if(bottom<=y||!img.complete||!img.naturalWidth)continue;
  const sx=img.naturalWidth/CORE_W,sy=img.naturalHeight/(y1-y0),h=bottom-y;
  ctx.drawImage(img,cam.x*sx,(y-y0)*sy,width*sx,h*sy,cam.x,y,width,h);
 }
}
const originalPOI=(WORLD?.zones||[
 {id:"orchard",name:"بستان الجنوب",x:605,y:1415,r:195,old:true},
 {id:"ridge",name:"التلال الصخرية",x:1220,y:1515,r:195,old:true},
 {id:"wet",name:"المنخفض الرطب",x:920,y:1820,r:175,old:true}
]).map(z=>REGIONS?.apply(z)||z);
const frontierDestinations=[...(FORT?[FORT.marker]:[]),...(FRONT?.areas||[]),...(LAND?.destinations||[])].map(z=>REGIONS?.apply(z)||z);
const pointsOfInterest=[...originalPOI,...frontierDestinations];
const campMarker=REGIONS?.apply({id:"base",name:"الملاذ الأخير",x:HOME_X,y:BASE_H/2+64})||{id:"base",name:"الملاذ الأخير",x:HOME_X,y:BASE_H/2+64};
function missionsAllowed(){return !!(MISSIONS&&CYCLE&&WORLD&&game&&!game.lab&&(!game.buildTrial||game.photoStudio));}
const missionFacilityName=id=>buildings.find(f=>f.id===id)?.name||"";
function missionCtx(catalog=false){
 const ctx={now:save.calendar?.total||0,dayIndex:save.calendar?.day||1,day:game.phase==="day",position:game.player};
 if(!catalog)return ctx;
 ctx.accountLevel=account();
 const roster=facilities(),levels=Object.fromEntries(roster.map(f=>[f.id,level(f.id)])),names=Object.fromEntries(buildings.map(f=>[f.id,f.name]));
 const manageable=roster.filter(f=>level(f.id)<f.max&&allowedFacility(f.id)&&ctx.accountLevel>=requiredLevel(f));
 const upgradeable=manageable.filter(f=>levels[f.id]>0).map(f=>f.id);
 const crew=CREW?crewState().members:{},now=Date.now(),seen=new Set(seenLandmarks());
 const walls=game.barricades,wallsBySite=new Set(walls.filter(w=>w.hp>0).map(w=>w.site));
 return {...ctx,facilities:levels,facilityNames:names,upgradeable,inoperable:roster.filter(f=>levels[f.id]&&!allowedFacility(f.id)).map(f=>f.id),farm:!!(FARM&&KITCHEN&&farmUnlocked()&&levels.restaurant),
  crew:Object.keys(crew).length>0,scout:!!(EXPEDITIONS&&crew.scout),tower:COMBAT_TOWERS.some(id=>levels[id]>0&&allowedFacility(id)),
  limits:{wood:game.trees.filter(t=>!t.cut).length*(WOOD_PER_TREE+(perks("scavenger").chopWood||0)),
   stone:game.rocks.filter(r=>!r.cut).length*(STONE_PER_ROCK+(perks("scavenger").mineStone||0)),construction:manageable.length+game.wallSites.filter(w=>!wallsBySite.has(w.id)).length,
   repair:walls.filter(w=>w.site&&w.hp>0&&wallHP(w)-w.hp>=1).length+roster.filter(f=>level(f.id)>0&&facilityCondition(f.id)<100).length,
   reinforce:walls.filter(w=>w.site&&!w.gate&&w.hp>0&&!w.reinforced).length,
   discover:pointsOfInterest.filter(f=>!seen.has(f.id)).length,cache:game.caches.filter(x=>x.nextAt<=now).length,forage:game.forage.filter(x=>x.nextAt<=now).length}
 };
}
function missionActive(){
 if(!missionsAllowed())return null;
 const row=MISSIONS.current(save.missions,missionCtx());
 if(!row||row.target||!row.targetFacility||row.status!=="active")return row;
 const f=buildings.find(q=>q.id===row.targetFacility);
 return f?{...row,target:{id:"mission-facility-"+f.id,name:f.name,x:f.x,y:f.y+f.hh+18,r:64}}:row;
}
function missionOffer(g=game,{panel=false}={}){
 if(!missionsAllowed()||g!==game||g.lab||g.buildTrial||g.photoStudio||g.phase!=="day")return null;
 if(!panel&&(g.work||g.towerRide))return null;
 return MISSIONS.recommended?.(save.missions,missionCtx())??null;
}
function openMissionOffer(){
 const offer=missionOffer();
 if(!offer||!freezeForPanel())return false;
 showMissions("original");
 ( $("offerReturn") || $("accept-"+offer.id) )?.focus?.();
 return true;
}
function missionResult(r,{explain=false}={}){
 if(!r)return false;
 const changed=r.state!==save.missions;
 if(changed)save.missions=r.state;
 if(r.reward){
  for(const [id,n] of Object.entries(r.reward)){
   if(id==="coins"){if(COINS)save.coins=COINS.read(wallet()+n);}
   else if(["wood","scrap","stone","med"].includes(id))save[id]+=n;
  }
  gain(10,8);playSfx("mission",{gain:.66});
 }
 if(changed||r.reward)persist();
 if(r.message&&(explain||(r.ok&&r.code!=="progress")))toast(r.message);
 return r.ok;
}
function missionEvent(e){
 if(rebuildAllowed()&&save.reconstruction?.phase==="preparing"){
  const next=REBUILD.event(save.reconstruction,e);
  if(next){save.reconstruction=next;persist();}
 }
 if(!missionsAllowed()||!save.missions?.active)return false;
 return missionResult(MISSIONS.advance(save.missions,e,missionCtx()));
}
function tickMissions(g,dt){
 if(!missionsAllowed()||!save.missions?.active)return;
 g.missionPoll=(g.missionPoll||0)-dt;if(g.missionPoll>0)return;
 g.missionPoll=.15;
 const expired=MISSIONS.tick(save.missions,missionCtx());
 if(expired.code==="expired"){missionResult(expired);return;}
 if(missionActive()?.step?.type==="visit")missionEvent({type:"visit"});
}
function openMissions(){
 if(!missionsAllowed()||game.work||!freezeForPanel())return;
 showMissions();
}
function missionRewardText(r){
 const labels={wood:"خشب",scrap:"خردة",stone:"حجر",med:"إسعاف",coins:"عملة"};
 return Object.entries(r).map(([k,v])=>`+${v} ${labels[k]}`).join(" · ");
}
const missionMetric=step=>step?.type==="gather"||step?.total>1;
function showMissions(tab=game?.missionTab||"contracts"){
 if(!missionsAllowed()||!game.paused)return;
 game.missionTab=tab==="original"?"original":"contracts";
 const c=missionCtx(true);missionResult(MISSIONS.tick(save.missions,c));
 const active=missionActive(),rows=MISSIONS.list(save.missions,c,{includeContracts:true});
 const near=target=>!!target&&Math.hypot(c.position.x-target.x,c.position.y-target.y)<=target.r;
 const local=near(MISSIONS.camp),contracts=game.missionTab==="contracts";
 const action=(id,name,disabled=false)=>`<button type="button" class="secondary" id="${id}" ${disabled?"disabled":""}>${name}</button>`;
 const statusText={locked:"مغلقة",available:"متاحة",active:"جارية",ready:"جاهزة للتسليم",claimed:"مُنجزة",failed:"متاحة للإعادة",cooldown:"أُنجز اليوم"};
 const recommended=!contracts?missionOffer(game,{panel:true}):null;
 const visible=rows.filter(q=>!!q.contract===contracts);
 if(recommended)visible.sort((a,b)=>Number(b.id===recommended.id)-Number(a.id===recommended.id));
 if(contracts)visible.sort((a,b)=>Number(a.status==="locked"||a.status==="cooldown")-Number(b.status==="locked"||b.status==="cooldown"));
 const catalog=visible.map(q=>{
  const status=statusText[q.status];
  const req=q.requires.map(x=>rows.find(r=>r.id===x)?.title).filter(Boolean).join("، ");
  const accept=["available","failed"].includes(q.status)&&!active;
  const facility=q.facilityName||(q.targetFacility?missionFacilityName(q.targetFacility):"");
  const gate=q.block?.facility?missionFacilityName(q.block.facility):"";
  const share=q.steps[0]?.minCampShare||0;
  const next=q.id===recommended?.id;
  return `<article class="mission-contract${next?" mission-recommended":""}"><header><b>${q.title}</b><small>${next?"المهمة التالية":status}</small></header>
  <p>${q.brief}</p>${q.contract?`<small><span>الهدف:</span> <bdi>${q.goal}</bdi> · <span>مستوى التكليف</span> <bdi>${q.tier}</bdi>${share?` · <span>البقاء قرب الملجأ</span> <bdi>${Math.round(share*100)}%</bdi>`:""}</small>`:""}
  ${facility?`<small>المنشأة المطلوبة: ${facility}</small>`:""}
  <small>${q.timeLimit?`المهلة ${fmt(q.timeLimit)} نهارًا · `:""}${missionRewardText(q.reward)}</small>
  ${q.status==="locked"?`<small>${q.block?q.block.label+(gate?": "+gate:""):"تتطلب: "+req}</small>`:""}
  ${q.status==="cooldown"?`<small>يُفتح في اليوم <bdi>${q.cooldown}</bdi></small>`:""}
  ${accept?action("accept-"+q.id,q.status==="failed"?"إعادة المحاولة":"قبول المهمة",!local||!c.day):""}
  ${next&&!local?action("offerReturn","وجّهني إلى لوحة المهمات"):""}</article>`;
 }).join("");
 const meeting=active?.step?.speaker&&near(active.target)&&c.day;
 const state=active?`<div class="mission-current"><h3>${active.title}</h3>
  <p>${active.step?.label||"عد إلى الملجأ لاستلام المكافأة."} ${active.step&&(active.contract||missionMetric(active.step))?`· ${active.progress} / ${active.total}`:""}</p>
  ${meeting?`<div class="story-clue"><b>${active.step.speaker}</b><p>${active.step.line}</p></div>`:""}
  ${active.targetFacility?`<p>المنشأة المطلوبة: ${missionFacilityName(active.targetFacility)}</p>`:""}
  ${active.remaining!==null?`<p>الوقت المتبقي للتسليم: <bdi>${fmt(Math.ceil(active.remaining))}</bdi></p>`:""}
  <div class="building-actions">
  ${active.status==="ready"?action("missionClaim","استلم المكافأة",!local||!c.day):active.step?.type==="search"?action("missionSearch",meeting?"أبلّغ الملجأ":"افحص موقع المهمة",!near(active.target)||!c.day):""}
  ${active.target?action("missionTrack","اتبع سهم المهمة"):""}${action("missionAbandon","إلغاء المهمة")}</div></div>`:"";
 showModal(`<div class="building-panel facility-sheet mission-sheet">
  <header class="facility-header"><div><h2 class="facility-title" id="missionHeading">${glyph("book")} لوحة المهمات</h2><p>${local&&c.day?(contracts?"اختر تكليفًا وأنجز هدفه.":"اختر مهمة واتبع سهم الهدف."):!c.day?"يمكن قبول المهمات وتسليمها نهارًا فقط.":"عُد إلى لوحة الملجأ لقبول مهمة أو استلام مكافأتها."}</p></div><b class="facility-level">${contracts?visible.filter(q=>q.status==="available"||q.status==="failed").length:save.missions.claimed.length} / ${contracts?visible.length:MISSIONS.missions.length}</b></header>
  <div class="bag-body mission-body" id="missionBody" role="region" aria-label="قائمة المهمات" tabindex="0">${state}<nav class="expedition-tabs" aria-label="أنواع المهمات">
   <button type="button" class="secondary" id="mission-contracts" aria-pressed="${contracts}">تكليفات الملجأ</button>
   <button type="button" class="secondary" id="mission-original" aria-pressed="${!contracts}">المهام الأصلية</button>
   ${rebuildAllowed()?'<button type="button" class="secondary" id="missionRebuild">لوحة الإعمار</button>':""}
  </nav>${contracts?`<p>تتكرر التكليفات في اليوم التالي لاستلام المكافأة، وتصعد أهدافها ومكافآتها مع مستوى الحساب.</p>`:""}<div class="mission-catalog">${catalog}</div></div>
  <footer class="facility-footer"><div class="building-actions">${sheetScrollControls("missionBody")}<button type="button" class="primary" id="missionClose">متابعة اللعب</button></div></footer></div>`);
 attachPanelListScroll($("missionBody"));
 $("missionClose").onclick=resumeGame;
 const returnToBoard=$("offerReturn");
 if(recommended&&!local&&returnToBoard)returnToBoard.onclick=()=>{save.waypoint="mission-camp";persist();resumeGame();};
 if($("missionRebuild"))$("missionRebuild").onclick=()=>showRebuild("missions");
 for(const mode of ["contracts","original"])$("mission-"+mode).onclick=()=>{showMissions(mode);$("mission-"+mode)?.focus?.();};
 for(const q of visible){const b=$("accept-"+q.id);if(b)b.onclick=()=>{
  if(missionResult(MISSIONS.accept(save.missions,q.id,missionCtx(true)),{explain:true})){delete save.waypoint;playSfx("eventMissionStart",{gain:.62});persist();}
  showMissions();
 };}
 if(active){
  if(active.target&&$("missionTrack"))$("missionTrack").onclick=()=>{delete save.waypoint;persist();resumeGame();};
  if(active.status==="ready"&&$("missionClaim"))$("missionClaim").onclick=()=>{missionResult(MISSIONS.claim(save.missions,missionCtx()),{explain:true});showMissions();};
  if(active.step?.type==="search"&&$("missionSearch"))$("missionSearch").onclick=()=>{missionResult(MISSIONS.advance(save.missions,{type:"search"},missionCtx()),{explain:true});showMissions();};
  $("missionAbandon").onclick=()=>{missionResult(MISSIONS.abandon(save.missions,missionCtx()),{explain:true});showMissions();};
 }
}
function cycleHelp(){
 if(!CYCLE||!game||game.lab||game.buildTrial||!freezeForPanel())return;
 const c=save.calendar,night=game.phase==="night",remaining=night?nightDuration()-game.elapsed:CYCLE.DAY_SECONDS-c.elapsed;
 showModal(`<div class="building-panel"><h2>ساعة الملجأ</h2><p>اليوم ${c.day} · <bdi>${CYCLE.clock(c,game.phase,game.elapsed,nightDuration())}</bdi> · ${night?"الفجر":"الظلام"} بعد <bdi>${fmt(Math.max(0,Math.ceil(remaining)))}</bdi></p>
 <p>يحلّ الظلام تلقائيًا عند 20:00 حتى لو كنت بعيدًا. الساعة تتوقف في القوائم وعند إغلاق اللعبة. يبدأ الحصار خارج السور؛ أغلق البوابة وأصلح الثغرات قبل الغروب.</p>
 ${save.lastRaid?raidSummary(save.lastRaid):""}
 <div class="building-actions"><button class="secondary" id="clockHome">وجّهني إلى الملجأ</button><button class="primary" id="clockClose">متابعة اللعب</button></div></div>`);
 $("clockHome").onclick=()=>{save.waypoint="base";persist();resumeGame();};$("clockClose").onclick=resumeGame;
}
function currentWaypoint(){
 if(save.waypoint==="mission-camp"&&missionsAllowed())return MISSIONS.camp;
 if(save.waypoint==="base")return campMarker;
 const carTarget=vehicleDestinations(game).find(x=>x.id===save.waypoint);
 if(carTarget){
  if(game.phase==="night"&&!withinCamp(game.player))return campMarker;
  return carTarget;
 }
 if(huntEnabled()&&save.waypoint===HUNT.den.id&&!huntData().done){
  if(game.phase==="night"||save.calendar?.elapsed>CYCLE?.DAY_SECONDS-20)return campMarker;
  return HUNT.den;
 }
 const manual=pointsOfInterest.find(z=>z.id===save.waypoint);
 if(manual)return manual;
 const task=missionActive();if(task?.target)return task.target;
 if(CYCLE&&game&&!game.buildTrial&&!withinCamp(game.player)&&(game.phase==="night"||save.calendar?.elapsed>CYCLE.DAY_SECONDS-38))return campMarker;
 if(storyAllowed()&&storyData().tracking&&storyData().stage!=="start"&&storyData().stage!=="watch")return STORY.target(storyData());
 return null;
}
function seenLandmarks(){return Array.isArray(save.discoveries)?pointsOfInterest.filter(z=>save.discoveries.includes(z.id)).map(z=>z.id):[]}
function zoneAt(p){return pointsOfInterest.find(o=>Math.hypot(p.x-o.x,p.y-o.y)<=o.r)}
function tickDiscovery(g){
 if(!WORLD)return;
 const region=zoneAt(g.player);if(!region)return;
 const seen=seenLandmarks();if(seen.includes(region.id))return;
 save.discoveries=[...seen,region.id];gain(10,6);earnCoins("explore");playSfx("eventDiscovery",{gain:.66});persist();
 toast(`اكتشفت ${region.name} · +١٠ خبرة للشخصية`);missionEvent({type:"discover",amount:1});
}
function explorationLabel(p){
 if(FORT&&p.x>FORT.bounds.l&&p.x<FORT.bounds.r&&p.y>FORT.bounds.t&&p.y<FORT.bounds.b)return FORT.marker.name;
 const spot=zoneAt(p);if(spot)return spot.name;
 if(FRONT?.surfaceAt(p.x,p.y))return "الطريق القديم";
 if(FRONT&&FRONT.oldDistance(p.x,p.y)>0)return p.y>12500?"البرية الجنوبية":"أراضي الطريق القديم";
 if(p.x>CORE_W||p.y>CORE_H)return p.x>2500?"مسارات الشرق":"الأراضي البرية";
 if(p.y<850)return "";
 return p.y<BASE_H?"اتبع الطريق نحو المعالم":"الطريق الجنوبي";
}
const bearings=["شرق","جنوب شرقي","جنوب","جنوب غربي","غرب","شمال غربي","شمال","شمال شرقي"];
function showExpedition(view=game?.mapView||(FRONT&&FRONT.oldDistance(game?.player.x,game?.player.y)>0?"world":"local")){
 if(!WORLD||!game?.paused)return;
 if(!FRONT)view="local";game.mapView=view;
 const seen=seenLandmarks(),visited=new Set(seen),marker=currentWaypoint();
 const listed=view==="world"?pointsOfInterest:[...(FORT?[FORT.marker]:[]),...originalPOI,...frontierDestinations.filter(z=>["rural-village","fishing-village"].includes(z.id))];
 const destinations=[campMarker,...vehicleDestinations(game),...(huntEnabled()&&huntData().started&&!huntData().done?[HUNT.den]:[]),...listed];
 const rows=destinations.map(z=>{
  const card=REGIONS?.card(z.id)||z;
  const status=z.id==="base"?"نقطة العودة":visited.has(z.id)?"زرتها سابقًا":"لم تزرها بعد";
  const market=z.type==="market";
  const dx=z.x-game.player.x,dy=z.y-game.player.y;
  const bearing=bearings[(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8];
  const distance=Math.round(Math.hypot(dx,dy));
  const marketDetail=market?`<small class="map-market-tag" id="pin-location-${z.id}">معسكر التجارة · <span>${bearing}</span> · <bdi>${distance}</bdi> <span>خطوة</span></small>`:"";
  return `<button id="pin-${z.id}" type="button" class="secondary map-place region-card${market?" market-place":""}" aria-pressed="${marker?.id===z.id}" aria-label="${z.name}" aria-describedby="pin-status-${z.id}${market?" pin-location-"+z.id:""}">
   ${card.image?`<img src="${card.image}" width="74" height="47" alt="" loading="lazy" decoding="async" draggable="false">`:""}
   <span><b>${z.name}</b><small>${card.description||z.label||"ضع علامة على القاعدة"}</small>${card.landmark?`<small>المعلم: ${card.landmark}</small>`:""}${marketDetail}<small id="pin-status-${z.id}">${status}</small></span></button>`;
 }).join("");
 const marketSites=frontierDestinations.filter(z=>z.type==="market");
 const map=view==="world"?FRONT.worldMap(game.player,seen,marker,originalPOI,marketSites):WORLD.mapView(game.player,seen,FORT&&marker?.id===FORT.marker.id?null:marker);
 showModal(`<div class="building-panel facility-sheet expedition-sheet" aria-labelledby="expedition-title"><header class="facility-header"><div><h2 class="facility-title" id="expedition-title">${glyph("book")} خريطة الاستكشاف</h2><p>اختر وجهة ليظهر اتجاهها أثناء المشي.</p></div><b class="facility-level">${seen.length} / ${pointsOfInterest.length}</b></header>
  <div class="bag-body expedition-body"><div class="expedition-map-pane">
  ${FRONT?`<div class="expedition-tabs"><button id="map-local" type="button" class="secondary" aria-pressed="${view==="local"}">حول الملجأ</button><button id="map-world" type="button" class="secondary" aria-pressed="${view==="world"}">العالم</button></div>`:""}${map}
  </div><div class="map-list" id="expeditionPlaces" role="region" aria-label="قائمة المناطق" tabindex="0">${rows}</div></div>
  <footer class="facility-footer"><div class="building-actions">${sheetScrollControls("expeditionPlaces")}${marker?'<button id="clearPin" class="secondary" type="button">إزالة العلامة</button>':""}<button id="mapClose" class="primary" type="button">متابعة اللعب</button></div></footer></div>`);
 attachPanelListScroll($("expeditionPlaces"));
 for(const {id} of destinations)$("pin-"+id).onclick=()=>{save.waypoint=id;playSfx("eventWaypoint",{gain:.54});persist();refreshHud();resumeGame()};
 if(FRONT)for(const mode of ["world","local"])$("map-"+mode).onclick=()=>{showExpedition(mode);$("map-"+mode)?.focus?.()};
 const clear=$("clearPin");if(clear)clear.onclick=()=>{
  if(!save.waypoint&&marker?.id.startsWith("story-")&&storyAllowed())storyData().tracking=false;
  delete save.waypoint;persist();refreshHud();showExpedition(view);
 };
 $("mapClose").onclick=resumeGame;
}
// Each row is a movable visual piece: id, x, y (foot), width, collision half-size (optional).
const wornTrail=[
 [900,795,100],[900,829,97],[900,862,102],[900,901,109],[900,938,116],[900,970,111],
 [900,1005,115],[899,1033,113],[891,1070,123],[877,1102,112],[857,1143,119],
 [922,706,90],[901,689,92],[744,642,103],[1048,607,103],[1102,703,104],
 [1063,1278,121],[1143,1336,122],[1218,1398,111],[884,1589,96],[859,1730,101]
].map(([x,y,w],i)=>[i===7||i===15?"dirt":"sand",x,y,w]);
const farmAisle=Array.from({length:10},(_,i)=>["dirt",432+i*45,897,55]);
const newVegetation=[
 [585,431,84],[665,371,106],[1008,387,118],[1228,454,115],[1162,823,100],[615,785,121],
 [625,551,94],[1299,643,121],[1101,1045,77],[679,1029,90],[178,861,130],
 [1450,820,116],[529,1060,114],[1155,1110,81],[961,313,125]
 ].map(([x,y,w],i)=>[["moss","grassA","grassB","sprigsA"][i%4],x,y,w]);
const cover=[
 ["dirt",833,1105,132],["sand",828,1183,108],["dirt",823,1268,132],["dirt",842,1360,140],
 ["cracks",1004,1290,133],["pebbles",1154,1363,124],["cracks",1262,1510,160],["pebbles",1071,1500,91],
 ["mossPad",560,1361,164],["moss",654,1413,119],["grassA",530,1480,154],["grassB",704,1500,110],
 ["flowers",614,1493,119],["moss",726,1290,107],["sprigsA",772,1382,68],["sprigsB",464,1496,83],
 ["sprigsC",669,1545,72],["sprigsD",905,1161,55],["sprigsE",753,1177,41],["mossPieces",735,1562,74],
 ["dirt",815,1547,116],["sand",815,1667,118],["fieldPieces",1010,1681,63],["flowerStones",1022,1553,62],
 ["algae",840,1857,160],["wetA",900,1857,199],["wetB",1024,1830,156],["mossPad",931,1910,165],
 ["grassB",780,1817,109],["mossPieces",1074,1811,83],["grassA",1131,1895,108],["sprigsC",874,1952,90],
 ["gravelA",1195,1578,99],["gravelB",1353,1477,70],["gravelC",1197,1624,72],["pebbles",1404,1520,70]
];
const propRows=[
 ["oak",510,1328,136,13,9],["deepOak",605,1359,132,13,9],["goldOak",685,1319,121,12,9],
 ["amberOak",493,1464,123,13,9],["pinkOak",630,1470,142,14,10],["deepOak",704,1548,108,11,8],
 ["pinkOak",562,1522,101,10,7],["oak",432,1525,98,10,7],
 ["berries",690,1427,53],["yellowBush",549,1423,47],["whiteBush",537,1535,49],["violetBush",654,1518,45],
 ["limeBush",702,1463,46],["log",751,1479,51],["branch",464,1557,49],["stump",580,1484,36],
 ["ridge",1232,1454,153,47,21],["bigRock",1325,1490,134,42,21],["rockLine",1155,1517,130,42,16],
 ["slantedRock",1281,1553,107,34,18],["roundRock",1396,1508,102,32,17],["flatRock",1230,1594,77,26,13],
 ["doubleRock",1084,1478,74,23,11],["stones",1332,1567,51],["stonePair",1141,1568,43],
 ["palm",815,1779,121,12,9],["palmSmall",995,1778,96,10,7],["palm",1071,1911,115,12,9],
 ["palmSmall",754,1923,86,9,6],["limeBush",786,1850,45],["whiteBush",839,1870,43],
 ["yellowBush",1028,1884,41],["flatRock",935,1886,65,21,11],["branch",973,1923,56],["log",802,1888,48],
 ["stonePair",730,1682,37],["berries",954,1681,49],["stones",1032,1372,44],
 ["yellowBush",769,1145,36],["limeBush",1013,1145,37]
];
const propOrder=propRows.slice().sort((a,b)=>a[2]-b[2]);
const newProps=WORLD?.props||[];
// Use the solid portion of each sprite, excluding transparent corners and soft foliage fringes.
const crowns=new Set(["oak","deepOak","goldOak","amberOak","pinkOak","palm","palmSmall"]);
function landmarkHeight([id,,,w]){const frame=landmarkArtMap[id];return frame?w*frame[3]/frame[2]:0}
function landmarkHitboxes(row){
 const [id,x,y,w]=row,h=landmarkHeight(row);
 const box=(xFrac,yFrac,wFrac,hFrac)=>({x:x+w*xFrac,y:y-h+h*yFrac,hw:w*wFrac/2,hh:h*hFrac/2});
 if(crowns.has(id)){
  const palm=id.startsWith("palm");
  return palm?[box(0,.37,.64,.54),box(0,.80,.21,.39)]:
   [box(0,.38,.70,.64),box(0,.80,.34,.36)];
 }
 if(id==="log"||id==="branch"){
  // A diagonal fallen branch has a slim collision corridor rather than one wide rectangle.
  return [box(.20,.25,.28,.35),box(0,.48,.34,.36),box(-.18,.72,.29,.34)];
 }
 if(id==="stump")return [box(0,.55,.72,.76)];
 return [box(0,.51,row[4] ? .76 : .70,row[4] ? .78 : .70)];
}
const landmarkSolids=[...propOrder.flatMap(landmarkHitboxes),...newProps.flatMap(landmarkHitboxes),...(WORLD?.solids||[])];
function recoverNewTerrainPosition(p,r){
 if(![...(LAND?.lakeObstacles?.(p,r)||[]),...(RIVER?.solids(p,r)||[]),...(PONDS?.solids(p,r)||[]),...(MARSH?.solids(p,r)||[]),...(LAND?.pineObstacles?.(p,r)||[]),...(LAND?.deadwoodObstacles?.(p,r)||[]),...(LAND?.caveObstacles?.(p,r)||[]),...(LAND?.powerObstacles?.(p,r)||[]),...(LAND?.streetFurnitureObstacles?.(p,r)||[]),...(LAND?.yardBarrierObstacles?.(p,r)||[]),...(LAND?.schoolFurnitureObstacles?.(p,r)||[]),...(LAND?.stationObstacles?.(p,r)||[]),...(LAND?.campObstacles?.(p,r)||[])].some(b=>hits(p.x,p.y,r,b)))return;
 const {x,y}=p,free=(tx,ty)=>!solids({x:tx,y:ty}).some(b=>!(b.parkedVehicle&&p===save.vehicle)&&hits(tx,ty,r+3,b));
 for(let d=24;d<=820;d+=24)for(let i=0;i<24;i++){
  const a=i*Math.PI/12,tx=x+Math.cos(a)*d,ty=y+Math.sin(a)*d;
  if(free(tx,ty)){p.x=tx;p.y=ty;return;}
 }
 const safe=MARSH?.wet(p.x,p.y,r)?MARSH.safe:p.x>4200&&p.x<5010&&p.y>5270&&p.y<6360?{x:4220,y:5810}:p.x>19450&&p.x<21580&&p.y>6370&&p.y<8040?{x:20550,y:7120}:p.x>22950&&p.x<25400?{x:23543,y:3232}:p.x>7000&&p.x<8400?{x:7656,y:5900}:{x:2868,y:4375};
 if(free(safe.x,safe.y)){p.x=safe.x;p.y=safe.y;}
}
function placeOnFreeGround(p){
 const obs=solids();
 if(!obs.some(b=>hits(p.x,p.y,p.r,b)))return;
 const {x,y}=p;
 for(let radius=4;radius<=220;radius+=4)for(let i=0;i<32;i++){
  const angle=i*Math.PI/16,tx=x+Math.cos(angle)*radius,ty=y+Math.sin(angle)*radius;
  if(tx<p.r||tx>WW-p.r||ty<p.r||ty>HH-p.r||obs.some(b=>hits(tx,ty,p.r,b)))continue;
  p.x=tx;p.y=ty;return;
 }
 p.x=HOME_X;p.y=BASE_H/2+64;
}
function overlapsPlayerSprite(row,p){
 const [,x,y,w]=row,h=landmarkHeight(row);
 return p.x+14>x-w/2&&p.x-14<x+w/2&&p.y+10>y-h&&p.y-24<y;
}
function drawLandmark(row,cam,vw,vh){
 if(LAND?.drawBroadleaf?.(ctx,row,cam,vw,vh)||LAND?.drawBerry?.(ctx,row,cam,vw,vh)||LAND?.drawMossRock?.(ctx,row,cam,vw,vh))return;
 const [id,x,y,w]=row,r=landmarkArtMap[id];
 if(!r||!landmarkArt.complete||!landmarkArt.naturalWidth)return;
 const h=w*r[3]/r[2];
 if(WORLD_LIFE?.tree(ctx,row,cam,vw,vh,h))return;
 if(x+w/2<cam.x||x-w/2>cam.x+vw||y<cam.y||y-h>cam.y+vh)return;
 ctx.drawImage(landmarkArt,...r,x-w/2,y-h,w,h);
}
function drawRock(r,cam,vw,vh){
 const row=[r.cut?"stones":r.art,r.x,r.y+8,r.cut?r.w*.46:r.w];
 if(!r.cut&&ROCK_LOOT_ART?.ready&&["rock0","rock1","rock3"].includes(r.id)){
  drawGroundLoot(ROCK_LOOT_ART,r.x,r.y+8,r.w);
 }else drawLandmark(row,cam,vw,vh);
 const j=game.work;
 if(!r.cut&&j?.target.id===r.id&&!j.walk){
  const spark=j.contact||r,pulse=miningPhase(j.time)-MINE_HIT;
  if(pulse>=0&&pulse<.28){
   ctx.save();ctx.globalAlpha=(1-pulse/.28)*.9;ctx.fillStyle="#ead7a4";
   for(let i=0;i<5;i++){const a=i*1.7+j.time;ctx.fillRect(spark.x+Math.cos(a)*pulse*24,spark.y-4+Math.sin(a)*pulse*18,2,2)}
   ctx.restore();
  }
 }
}
function facilityOccludesPlayer(f,b,depth,p){
 return depth>=p.y&&p.x+13>f.x-b.w*.46&&p.x-13<f.x+b.w*.46&&p.y-44<depth&&p.y-5>b.y;
}
function drawFacilityFoundation(f,cam,w,h){
 if(level(f.id)||f.x+f.hw+10<cam.x||f.x-f.hw-10>cam.x+w||f.y+f.hh+12<cam.y||f.y-f.hh-28>cam.y+h)return;
 const job=game.work?.target.id===f.id&&!game.work.walk?game.work:null;
 const building=!!job&&job.time/job.duration>=PLAN_PHASE;
 ctx.save();
 if(!WORLD_ART?.rect(ctx,building?"facility-worksite":"facility-plot",f.x,f.y,f.hw*2+13,f.hh*2+11)){
  ctx.fillStyle=building?"#71563a":job?"#245375cc":"#1d3346aa";ctx.fillRect(f.x-f.hw,f.y-f.hh,f.hw*2,f.hh*2);
  ctx.setLineDash(job?[]:[4,3]);ctx.strokeStyle=job?"#9fe3ff":f.color;ctx.strokeRect(f.x-f.hw,f.y-f.hh,f.hw*2,f.hh*2);ctx.setLineDash([]);
 }
 if(!building){
  const mark=FACILITY_MARKS[job?"blueprint":f.icon];
  if(mark.ready)ctx.drawImage(mark.img,f.x-10,f.y-10,20,20);
  drawFacilityLabel(f,0,0,null,f.y-f.hh-8);
 }
 ctx.restore();
}
function drawFacilityLabel(f,l,next,j,y){
 if(game?.photoStudio?.clean)return;
 ctx.textAlign="center";ctx.font="bold 11px sans-serif";ctx.lineJoin="round";ctx.lineWidth=3;
 ctx.strokeStyle="#202622";ctx.strokeText(worldText(f.name),f.x,y-3);ctx.fillStyle="#eff5d9";ctx.fillText(worldText(f.name),f.x,y-3);
 const badge=j?String(l)+" → "+next:String(l),bw=j?37:21,bx=f.x-bw/2,by=y+1;
 ctx.fillStyle="#24291f";ctx.fillRect(bx,by,bw,14);ctx.strokeStyle=l?"#d5a866":"#637b7b";ctx.lineWidth=1;ctx.strokeRect(bx+.5,by+.5,bw-1,13);
 ctx.direction="ltr";ctx.fillStyle=l?"#ffe0a6":"#b9d1cf";ctx.fillText(badge,f.x,by+10.5);
}
function drawFacility(f){
 const l=level(f.id),job=game.work?.target.id===f.id&&!game.work.walk?game.work:null;
 const p=job?Math.min(1,job.time/job.duration):0;
 const planning=!!job&&p<PLAN_PHASE,j=planning?null:job,next=j?l+1:l;
 if(!l&&!j)return; // Flat foundations are drawn below every moving actor.
 const bounds=facilityBounds(f,next),baseY=f.y+f.hh+2;
 const draw=(lv,fraction)=>{
  if(!lv)return false;
  if(f.id==="workshop"&&lv===1&&fraction===1&&WORLD_ART?.prop(ctx,"recycler",f.x,baseY,bounds.w,{maxHeight:bounds.h}))return true;
  const a=facilitySprite(f,lv);
  if(!a?.ready)return false;
  const b=facilityBounds(f,lv),x=f.x-b.w/2;
  ctx.save();
  if(fraction<1){ctx.beginPath();ctx.rect(x,baseY-b.h*fraction,b.w,b.h*fraction);ctx.clip()}
  ctx.drawImage(a.img,x,b.y,b.w,b.h);
  if(PLACE_ART&&!COMBAT_TOWERS.includes(f.id))PLACE_ART.shade(ctx,a.img,x,b.y,b.w,b.h);
  if(f.id==="workshop"&&fraction===1){
   // Distinguish the recycler's stockpile from the workbench, which uses the tool-house artwork.
   if(DROP_ART.scrap.ready)drawGroundLoot(DROP_ART.scrap,f.x+f.hw*.72,baseY,23);
   if(DROP_ART.wood.ready)drawGroundLoot(DROP_ART.wood,f.x-f.hw*.64,baseY+2,20);
  }
  ctx.restore();return true;
 };
 ctx.save();
 if(l&&!(j&&hasLevelArt(f)))draw(l,1);
 if(j){
  if(l&&hasLevelArt(f))draw(l,1);
  // Foundation first, then reveal the new walls and roof from the same ground contact.
  if(!l||(hasLevelArt(f)&&buildingAsset(f,l)!==buildingAsset(f,next)))draw(next,Math.min(.98,Math.max(0,(p-PLAN_PHASE)/(1-PLAN_PHASE))));
  // The artwork is revealed from the ground while the HUD retains exact work progress.
 }
 const integrity=facilityCondition(f.id);
 if(l&&integrity<100){
  WORLD_ART?.prop(ctx,"siege-debris",f.x+f.hw*.58,baseY+3,38+Math.round((100-integrity)*.23),{maxHeight:30});
  const bw=41;ctx.fillStyle="#442d20";ctx.fillRect(f.x-bw/2,baseY+5,bw,4);
  ctx.fillStyle=integrity<35?"#e19a60":"#e4bc72";ctx.fillRect(f.x-bw/2,baseY+5,bw*integrity/100,4);
 }
 drawFacilityLabel(f,l,next,j,j?bounds.y-18:bounds.y-8);
 ctx.restore();
}
function gateMotion(b,now){
 const j=gateAnimations.get(b);if(!j)return Number(b.open);
 const f=Math.min(1,Math.max(0,(now-j.at)/GATE_MOTION_MS));
 if(f===1){gateAnimations.delete(b);return j.to}
 return j.from+(j.to-j.from)*f*f*(3-2*f);
}
function wallDrawBands(b,r){
 if(!b.vertical||!b.site&&!b.gate)return null;
 const key=b.ring?"side-metal":"side-timber",paint=!!WORLD_ART?.asset(key);
 const count=paint?Math.max(2,Math.round(r.hh*2/73)):Math.ceil(r.hh*2/9);
 return {key:paint?key:null,count,unit:r.hh*2/count,start:r.y-r.hh};
}
function gateDrawGeometry(b,r,now){
 const a=WALL_ART.gate.img,sw=a.naturalWidth,sh=a.naturalHeight,w=r.hw*2;
 const swPost=Math.round(sw*.255),swLeaf=Math.floor((sw-2*swPost)/2),post=Math.min(SHELTER_GATE_PIER,w*.25);
 return {a,sw,sh,w,swPost,swLeaf,post,height:61,x:r.x-r.hw,opening:w-2*post,swing:gateMotion(b,now)};
}
function drawGateSill(b,r,now){
 if(!WALL_ART.gate.ready)return;
 const {a,sw,sh,swPost,post,opening,swing,x}=gateDrawGeometry(b,r,now);
 if(swing>0){
  const srcY=Math.floor(sh*.89);
  ctx.drawImage(a,swPost,srcY,sw-2*swPost,sh-srcY,x+post,r.y+3,opening,10);
 }
}
function drawWallSprite(b,r,part=null,now=performance.now()){
 if(!b.site&&!b.gate&&WORLD_ART?.rect(ctx,"field-barricade",r.x,r.y-6,r.hw*2+9,r.hh*2+24,b.vertical?Math.PI/2:0))return true;
 const bands=part?.bands??wallDrawBands(b,r),first=part?.index??0,last=part?first+1:bands?.count;
 if(bands?.key){
  // Each length of upright wall has its own footing. Its crown projects north.
  const height=b.ring?31:29,width=b.ring?25:23;
  for(let i=first;i<last;i++)WORLD_ART.rect(ctx,bands.key,r.x,bands.start+(i+.5)*bands.unit-height/2,width,bands.unit+height+1);
  return true;
 }
 const art=WALL_ART[b.gate?"gate":b.ring>0?"metal":"wood"];
 if(!art.ready)return false;
 const a=art.img,sw=a.naturalWidth,sh=a.naturalHeight;
 if(b.gate&&!b.vertical){
  const {height,w,x,swPost,swLeaf,post,opening,swing}=gateDrawGeometry(b,r,now),y=r.y+r.hh+3-height;
  const leaf=opening/2*Math.max(.045,Math.cos(swing*Math.PI*.5)),rise=swing*height*.105;
  const fold=swing*leaf;
  ctx.drawImage(a,swPost,0,swLeaf,sh,x+post-fold,y-rise,leaf,height);
  ctx.drawImage(a,sw-swPost-swLeaf,0,swLeaf,sh,x+w-post-leaf+fold,y-rise,leaf,height);
  ctx.drawImage(a,0,0,swPost,sh,x,y,post,height);
  ctx.drawImage(a,sw-swPost,0,swPost,sh,x+w-post,y,post,height);
  return true;
 }
 if(b.vertical){
  // Loaded horizontal art still provides edge-on posts while the side art loads.
  const rows=bands?.count??Math.ceil(r.hh*2/9),unit=r.hh*2/rows,post=Math.floor(sw*.21),h=b.ring?43:39;
  for(let i=first;i<(last??rows);i++){
   const y=r.y-r.hh+(i+.5)*unit;
   ctx.drawImage(a,0,0,post,sh,r.x-10,y+5-h,20,h);
  }
 }else{
  const w=r.hw*2+2,h=b.ring?47:43,x=r.x-w/2,y=r.y+r.hh+3-h;
  if(w<=60)ctx.drawImage(a,x,y,w,h);
  else{
   const count=Math.ceil(w/60);
   for(let i=0;i<count;i++)ctx.drawImage(a,x+i*w/count,y,w/count+1,h);
  }
 }
 return true;
}
function drawWallStoneFooting(b,r,cam,vw,vh,part){
 const length=(b.vertical?r.hh:r.hw)*2,count=Math.max(2,Math.ceil(length/(b.vertical?17:20)));
 const seed=Math.abs(Math.round(r.x*31+r.y*17));
 const outside=b.vertical?(r.x<HOME_X?-1:1):0;
 for(let i=0;i<count;i++){
  const t=(i+.5)*length/count-length/2,variant=(seed+i*7)%3;
  if(part){
   const {start,unit}=part.bands,top=start+part.index*unit;
   if(r.y+t<top||r.y+t>=top+unit)continue;
  }
  const x=b.vertical?r.x+outside*(8+variant):r.x+t;
  const y=b.vertical?r.y+t+4:r.y+r.hh+8-(i%2)*2;
  const art=["flatRock","stonePair","doubleRock"][variant];
  const w=(b.vertical?17:21)+variant*2;
  if(landmarkArt.complete&&landmarkArt.naturalWidth){
   drawLandmark([art,x,y,w],cam,vw,vh);
  }else{
   // Angular silhouettes are still distinguishable while the shared atlas loads.
   ctx.fillStyle="#747262";ctx.beginPath();ctx.moveTo(x-w*.43,y-2);ctx.lineTo(x-w*.4,y-8);ctx.lineTo(x-w*.09,y-12);
   ctx.lineTo(x+w*.29,y-10);ctx.lineTo(x+w*.46,y-4);ctx.lineTo(x+w*.29,y);ctx.lineTo(x-w*.23,y);ctx.closePath();ctx.fill();
   ctx.strokeStyle="#c2b9a0";ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(x-w*.37,y-8);ctx.lineTo(x-w*.09,y-12);ctx.lineTo(x+w*.29,y-10);ctx.stroke();
  }
 }
}
function shelterWallLayers(g,cam,vw,vh){
 const layers=[];
 for(const b of g.barricades){
  if(b.hp<=0)continue;
  const r=rect(b);
  if(r.x+r.hw+14<cam.x||r.x-r.hw-14>cam.x+vw||r.y+r.hh+13<cam.y||r.y-r.hh-(b.gate?70:55)>cam.y+vh)continue;
  if(b.gate&&!b.vertical)layers.push({kind:"shelter-gate-sill",y:-Infinity,b,r});
  const bands=wallDrawBands(b,r);
  if(bands)for(let index=0;index<bands.count;index++){
   const y=bands.start+(index+(bands.key?1:.5))*bands.unit+(bands.key?.5:5);
   layers.push({kind:"shelter-wall",b,r,y,part:{index,bands}});
  }else layers.push({kind:"shelter-wall",b,r,y:r.y+r.hh+3});
 }
 return layers;
}
function drawShelterWall({b,r,part},cam,vw,vh,now){
 if(!drawWallSprite(b,r,part,now)){
  const {bands,index}=part??{};
  const pieces=bands?[{x:r.x,y:bands.start+(index+.5)*bands.unit,hw:r.hw,hh:bands.unit/2}]:shelterWallSolids(b);
  ctx.fillStyle=b.gate?"#a68b55":b.ring?"#55707b":"#796d52";ctx.strokeStyle="#c1a878";
  for(const p of pieces){
   ctx.fillRect(p.x-p.hw,p.y-p.hh,p.hw*2,p.hh*2);
   ctx.strokeRect(p.x-p.hw,p.y-p.hh,p.hw*2,p.hh*2);
  }
 }
 if(b.reinforced)drawWallStoneFooting(b,r,cam,vw,vh,part);
 if((!part||part.index===0)&&b.hp<wallHP(b)){
  ctx.fillStyle="#a8d16a";ctx.fillRect(r.x-14,r.y-r.hh-7,28*Math.max(0,b.hp/wallHP(b)),3);
 }
}
function shadeScene(cam,vw,vh,g){
 const night=g.phase==="night",cr=Math.max(240,Math.hypot(vw,vh)*.59);
 const px=night?g.player.x:cam.x+vw/2,py=night?g.player.y:cam.y+vh/2;
 const light=ctx.createRadialGradient(px,py,night?42:Math.min(vw,vh)*.25,px,py,cr);
 if(night){
  light.addColorStop(0,"#29375c23");light.addColorStop(.45,"#273c6859");light.addColorStop(1,"#111e48af");
 }else{
  const crafted=PLACE_ART&&(WORLD_LIFE?.strength?.(px,py,Math.hypot(vw,vh)*.55)??0)>.99;
  if(crafted){
   light.addColorStop(0,"#d3a34e0b");light.addColorStop(.64,"#35503510");light.addColorStop(1,"#1d302b38");
  }else{
   light.addColorStop(0,"#24452612");light.addColorStop(.7,"#35542e1c");light.addColorStop(1,"#23342154");
  }
 }
 ctx.fillStyle=light;ctx.fillRect(cam.x,cam.y,vw,vh);
 // A slow warm dusk tint gives the same warning even when sound is muted.
 if(!night&&!g.buildTrial&&CYCLE&&save.calendar){
  const at=Math.max(0,Math.min(1,(save.calendar.elapsed-CYCLE.DAY_SECONDS+60)/60));
  if(at>0){ctx.fillStyle=`rgba(110,59,36,${at*.24})`;ctx.fillRect(cam.x,cam.y,vw,vh);}
 }
}
function drawTowerLayer(g,f){
 if(!COMBAT_TOWERS.includes(f.id)||!level(f.id))return;
 const geo=towerGeometry(f),{b,base,lip}=geo;
 if(geo.west&&TOWER_LADDER.ready){
  const w=b.w*.236,h=base.y-lip.y+13;
  ctx.drawImage(TOWER_LADDER.img,(base.x+lip.x)/2-w/2,lip.y-2,w,h);
 }
 const ride=g.towerRide;
 if(ride?.id!==f.id)return;
 const view=towerPose(g);if(!view)return;
 if(ride.mode==="top"){
  const since=(performance.now()-(view.towerThrowAt??-1e9))/1000;
  const lean=since>=0&&since<.27?4*Math.sin(since/.27*Math.PI):0;
  ctx.save();ctx.translate(view.x+view.dirX*lean,view.y+view.dirY*lean*.4);ctx.scale(TOWER_RIDER_DRAW_SCALE,TOWER_RIDER_DRAW_SCALE);
  drawPlayer({...view,x:0,y:0});ctx.restore();
  // Restore the painted roof/rail foreground ahead of the body on the deck.
  const art=facilitySprite(f,level(f.id)),img=art.img;
  if(art.ready&&img.naturalHeight&&img.naturalWidth){
   const v=img.naturalHeight,w=img.naturalWidth,x=f.x-b.w/2;
   for(const [lo,hi] of [[0,.205],[.403,.529]])
    ctx.drawImage(img,0,lo*v,w,(hi-lo)*v,x,b.y+lo*b.h,b.w,(hi-lo)*b.h);
  }
 }else drawPlayer(view);
}
function drawWorldCharacters(g,cam,vw,vh){
 if(!g.lab)LAND?.prefetch(cam,vw,vh);
 const care=g.lab?null:visibleMedicTreatment(g),playerLayer=care?{kind:"paired-care",y:Math.max(care.medic.y,g.player.y)}:g.player;
 const scenery=g.lab?g.lab.obstacles.map((b,i)=>({kind:"lab-obstacle",y:b.y+b.hh,b,i})):[
  ...shelterWallLayers(g,cam,vw,vh),
  ...g.trees.concat(g.treeStumps||[]).filter(t=>t.x+140>=cam.x&&t.x-140<=cam.x+vw&&t.y+18>=cam.y&&t.y-120<=cam.y+vh)
   .map(t=>({kind:"harvest-tree",y:t.y,t})),
  ...facilities().map(f=>({kind:"facility",y:f.y+f.hh+2,f})),
  ...Object.values(g.crewActors||{}).filter(p=>!p.away&&p!==care?.medic).map(p=>({kind:"crew",y:p.y,p})),
  ...newProps.concat(LAND?.townPlants||[],LAND?.cityPlants||[],LAND?.industrialPlants||[],RIVER?.props||[],PONDS?.props||[],FRONT?.visible("props",cam.x,cam.y,vw,vh,PONDS&&cam.x+vw>6550&&cam.x<8720&&cam.y+vh>4020&&cam.y<6790?615:RIVER&&cam.x+vw>22400&&cam.x<25800&&cam.y+vh>2370&&cam.y<5070?660:cam.x+vw>29400&&cam.x<33600&&cam.y+vh>11100&&cam.y<14000?835:cam.x+vw>23100&&cam.x<27000&&cam.y+vh>4400&&cam.y<8500?790:cam.x+vw>38100&&cam.x<40700&&cam.y+vh>25000&&cam.y<27100?600:cam.x+vw>10200&&cam.x<13400&&cam.y+vh>4450&&cam.y<6900?785:cam.x+vw>3650&&cam.x<5450&&cam.y+vh>4700&&cam.y<6600?420:180)||[]).map(row=>LAND?.propMargin?.(row)||row).map(row=>RIVER?.margin?.(row)||row).map(row=>PONDS?.margin?.(row)||row).filter(row=>FORT?.clears(row)!==false&&LAND?.lakeSceneryClear?.(row)!==false&&MARSH?.allowProp(row)!==false&&LAND?.railSceneryClear?.(row)!==false).filter(([,x,y,w])=>x+w/2>=cam.x&&x-w/2<=cam.x+vw&&y>=cam.y&&y-w*1.6<=cam.y+vh).map(row=>({kind:"landmark",y:row[2],row})),
  ...(WORLD?.structures||[]).map(s=>({kind:"structure",y:s.y,s})),
  ...(huntEnabled(g)?[{kind:"hunt-cave",y:HUNT.den.y-14}]:[]),
  ...vehicleScenery(g),
  ...(LAND?.visible(cam,vw,vh)||[]).map(s=>({kind:"frontier-sprite",y:s.y,s})),
  ...(LAND?.keepWallSprites?.(cam,vw,vh)||[]).map(s=>({kind:"keep-wall",y:s.y,s})),
  ...(LAND?.keepGuards||[]).filter(m=>m.x>cam.x-60&&m.x<cam.x+vw+60&&m.y>cam.y-20&&m.y<cam.y+vh+70)
   .map(m=>({kind:"keep-guard",y:m.y,m})),
  ...(REGIONS?.visible(cam,vw,vh)||[]).map(s=>({kind:"region-feature",y:s.y,s})),
  ...(!g.buildTrial?FORT?.visible(cam,vw,vh,g,performance.now())||[]:[])
 ];
 const fx=g.carFX;
 if(fx?.stage==="settle")scenery.push({kind:"car-boarding-walk",y:fx.actor.y,p:fx.actor});
 const boardPose=fx&&VL?.actorPose(fx);
 if(boardPose)scenery.push({kind:"car-boarding-pose",y:fx.car.y+23,p:boardPose});
 const now=performance.now(),art=typeof window!=="undefined"&&window.LastShelterZombieArt;
 const deer=g.lab?[]:(g.deer?.entities||[]),bear=visibleBear(g);
 const extra=(!g.lab&&!g.buildTrial&&!g.horde&&g.remoteRoamers)?
  REMOTE_ROAMERS.query(g.remoteRoamers,{x:cam.x-54,y:cam.y-24,w:vw+108,h:vh+108}):[];
 for(const z of [...g.zombies,...extra,...g.falls,...deer,...(bear?[bear]:[]),...scenery,playerLayer].sort((a,b)=>a.y-b.y)){
  if(z.kind==="shelter-gate-sill"){drawGateSill(z.b,z.r,now);continue;}
  if(z.kind==="shelter-wall"){drawShelterWall(z,cam,vw,vh,now);continue;}
  if(z.kind==="harvest-tree"){drawTree(z.t);continue;}
  if(z.kind==="paired-care"){
   const a=care.medic,p=g.player;
   ctx.save();ctx.fillStyle="rgba(9,14,11,.30)";ctx.beginPath();
   ctx.ellipse(a.x+1,a.y+4,10,4.6,0,0,Math.PI*2);ctx.fill();ctx.beginPath();
   ctx.ellipse(p.x+1,p.y+4,10,4.6,0,0,Math.PI*2);ctx.fill();ctx.restore();
   if(!window.LastShelterSurvivorTeamArt.drawPair(ctx,a,p,care.elapsed)){drawCrewActor(a,now);drawPlayer(p);}
   continue;
  }
  if(z.fortdraw){FORT.draw(ctx,z,g,now);continue;}
  if(z.kind==="car-boarding-walk"){drawPlayer({...g.player,...z.p});continue;}
  if(z.kind==="car-boarding-pose"){
   const turn=window.LastShelterVehicleTurnArt,open=VL.doorAmount(fx);
   ctx.save();turn?.clipActor(ctx,fx.car,z.p.t);
   if(!vf()?.actor(ctx,z.p)&&z.p.t<.8)drawPlayer({...g.player,x:z.p.x,y:z.p.y,r:12,dirX:z.p.facing,dirY:0,visualGait:"idle"});
   ctx.restore();if(open>.004)turn?.door(ctx,fx.car,open,"flap");continue;
  }
  if(z.kind==="vehicle"||z.kind==="vehicle-point"){
   if(z.x>cam.x-75&&z.x<cam.x+vw+75&&z.y>cam.y-35&&z.y<cam.y+vh+85){
    if(z.kind==="vehicle"){
     const turning=window.LastShelterVehicleTurnArt,car={...z.art,x:z.x,y:z.y,skin:"rust",wheelSP:fx?.car?.wheelSP||0};
     turning?.prefetch("rust");
     if(!turning?.paint(ctx,car,!!g.driving&&fx?.speed>16,now))CAR.draw(ctx,z.art,z.x,z.y,false,now);
     if(!z.art.owned){ctx.fillStyle="#4c392ab3";ctx.beginPath();ctx.ellipse(z.x+6,z.y+10,12,4,.12,0,Math.PI*2);ctx.fill();}
     const open=fx?VL.doorAmount(fx):0;
     if(open>.004)turning?.door(ctx,car,open,boardPose?"cabin":"both");
    }
    else CAR.drawPoint(ctx,z,z.id===CAR.DEPOT.id);
   }
   continue;
  }
  if(z.kind==="keep-wall"){LAND?.drawKeepWall?.(ctx,z.s);continue;}
  if(z.kind==="keep-guard"){
   const a=g.keepAlert,m=z.m,watch=a?.guard===m.id,p=g.player;
   const dx=watch?p.x-m.x:m.dx,dy=watch?p.y-m.y:m.dy;
   drawCrewActor({id:"guard",karima:false,x:m.x,y:m.y,dx,dy,action:a?.flash?.some(f=>f.id===m.id)?"work":"idle"},now);
   continue;
  }
  if(z.kind==="hunt-cave"){
   const {x,y}=HUNT.den;if(x>=cam.x-80&&x<=cam.x+vw+80&&y>=cam.y-85&&y<=cam.y+vh+115)HUNT.drawDen(ctx);
   continue;
  }
  if(z===bear){
   if(z.x>cam.x-65&&z.x<cam.x+vw+65&&z.y>cam.y-25&&z.y<cam.y+vh+90)HUNT.draw(ctx,z);
   continue;
  }
  if(z.kind==="landmark"){
   const ghost=z.y>g.player.y&&overlapsPlayerSprite(z.row,g.player);
   if(ghost){ctx.save();ctx.globalAlpha=.72}
   drawLandmark(z.row,cam,vw,vh);
   if(ghost)ctx.restore();
   continue;
  }
  if(z.kind==="lab-obstacle"){
   const b=z.b;
   if(!WORLD_ART?.rect(ctx,z.i%2?"arena-rubble":"arena-barrier",b.x,b.y-3,b.hw*2+2,b.hh*2+8)){
    ctx.fillStyle="#81775a";ctx.fillRect(b.x-b.hw,b.y-b.hh-8,b.hw*2,b.hh*2+8);
   }
   continue;
  }
  if(z.kind==="crew"){
   const p=z.p;
   if(p.x>=cam.x-48&&p.x<=cam.x+vw+48&&p.y>=cam.y-18&&p.y<=cam.y+vh+65)drawCrewActor(p,now);
   continue;
  }
  if(z.kind==="facility"){
   const f=z.f,l=level(f.id),b=facilityBounds(f,l);
   if(f.x+b.w/2<cam.x||f.x-b.w/2>cam.x+vw||z.y<cam.y-24||b.y>cam.y+vh+50)continue;
   const obscures=!!l&&!care&&!g.towerRide&&!g.driving&&facilityOccludesPlayer(f,b,z.y,g.player);
   drawFacility(f);if(COMBAT_TOWERS.includes(f.id))drawTowerLayer(g,f);
   // Leave the building and construction layers opaque; show a clipped ghost
   // of the survivor only inside the foreground sprite's overlap.
   if(obscures){
    ctx.save();ctx.beginPath();ctx.rect(f.x-b.w/2,b.y,b.w,z.y-b.y);ctx.clip();
    ctx.globalAlpha*=.73;drawPlayer(g.player);ctx.restore();
   }
   continue;
  }
  if(z.kind==="region-feature"){REGIONS.draw(ctx,z.s);continue;}
  if(z.kind==="frontier-sprite"){
   const drawn=LAND.draw(ctx,z.s,g.player,WORLD_LIFE,PLACE_ART),cut=drawn&&LAND.roofClip?.(z.s,g.player);
   if(cut&&!care&&!g.towerRide){
    ctx.save();ctx.beginPath();ctx.rect(cut.x,cut.y,cut.w,cut.h);ctx.clip();
    ctx.globalAlpha*=.63;drawPlayer(g.player);ctx.restore();
   }
   continue;
  }
  if(z.kind==="structure"){WORLD.drawStructure(ctx,z.s,cam,vw,vh);continue;}
  if(z===g.player&&(g.driving||carTransition(g)))continue;
  if(z===g.player){if(!g.towerRide&&!g.fortHidden)drawPlayer(z);continue}
  if(z.kind==="zombie-fall"){
   if(z.x>=cam.x-85&&z.x<=cam.x+vw+85&&z.y>=cam.y-45&&z.y<=cam.y+vh+60)art?.drawFall(ctx,z);
   continue;
  }
  if(deer.includes(z)){
   if(z.x>cam.x-60&&z.x<cam.x+vw+60&&z.y>cam.y-22&&z.y<cam.y+vh+78){
    g.deer.draw(ctx,z);
    if(!z.dead&&z.hp<z.maxHp){
     const y=z.y-49;
     ctx.fillStyle="#342c22";ctx.fillRect(z.x-10,y,20,3.2);
     ctx.fillStyle="#e6b26a";ctx.fillRect(z.x-10,y,20*z.hp/z.maxHp,3.2);
    }
   }
   continue;
  }
  if(z.x<cam.x-50||z.x>cam.x+vw+50||z.y<cam.y-22||z.y>cam.y+vh+78)continue;
  const dx=z.lookX??g.player.x-z.x,dy=z.lookY??g.player.y-z.y,q=LEADERS?.get(z.type);
  if(q&&!g.photoStudio?.clean)LEADERS.ring(ctx,z,q);
  art?.draw(ctx,z,{dx,dy,moving:z.isWalking!==false,attack:!!z.isStriking,now});
  if(q){if(!g.photoStudio?.clean)LEADERS.badge(ctx,z,q);continue;}
  if(z.investigating){
   const y=z.y-(z.type==="crawler"?43:66);
   ctx.save();ctx.beginPath();ctx.arc(z.x,y,9,0,Math.PI*2);
   ctx.fillStyle="#392d1f";ctx.fill();ctx.strokeStyle="#e7b664";ctx.lineWidth=1.3;ctx.stroke();
   ctx.font="bold 13px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";
   ctx.fillStyle="#fff0be";ctx.fillText("?",z.x,y+.5);ctx.restore();
  }
  if(g.lab){
   const tag=ROSTER.get(z.type)?.name||"زومبي",lift=z.type==="crawler"?48:z.type==="armored"?71:65;
   ctx.font="600 11px system-ui";ctx.textAlign="center";ctx.strokeStyle="#242820";ctx.lineWidth=3;ctx.strokeText(worldText(tag),z.x,z.y-lift);ctx.fillStyle="#f2ddb4";ctx.fillText(worldText(tag),z.x,z.y-lift);
  }
  const max=z.maxHp??(ROSTER?.get(z.type)?.hp||({tank:90,brute:130,runner:15,spitter:28,walker:24}[z.type]||24));
  if(z.hp<max){const y=z.y-(z.type==="tank"?42:36);ctx.fillStyle="#1d2521";ctx.fillRect(z.x-9,y,18,3);
  ctx.fillStyle="#e17865";ctx.fillRect(z.x-9,y,18*Math.max(0,z.hp/max),3)}
 }
}
function drawGroundLoot(art,x,y,max){
 if(!art?.ready)return false;
 const a=art.img,w=a.naturalWidth,h=a.naturalHeight,k=Math.min(max/w,max*.98/h);
 if(!w||!h||!Number.isFinite(k))return false;
 ctx.drawImage(a,x-w*k/2,y-h*k,w*k,h*k);return true;
}
function drawForage(g,cam,vw,vh){
 const now=Date.now();
 for(const spot of g.forage){
  const {x,y,type}=spot;
  if(spot.nextAt>now||x<cam.x-20||y<cam.y-16||x>cam.x+vw+20||y>cam.y+vh+20)continue;
  const art=forageArt(type);
  ctx.fillStyle="#26241cb9";ctx.beginPath();ctx.ellipse(x,y+3,10,5,0,0,Math.PI*2);ctx.fill();
  if(!drawGroundLoot(art,x,y+5,34)){
   ctx.fillStyle=type==="herb"?"#78975d":type==="cloth"?"#c4b38e":"#9d9682";
   ctx.beginPath();ctx.ellipse(x,y-2,7,5,-.35,0,Math.PI*2);ctx.fill();
  }
 }
}
function drawLootCaches(g,cam,vw,vh){
 const now=Date.now();
 for(const cache of g.caches){
  const {x,y,type}=cache;
  if(x+35<cam.x||x-35>cam.x+vw||y+12<cam.y||y-58>cam.y+vh)continue;
  const state=cache.nextAt<=now?"closed":now-(cache.openAt||0)<990?"open":"empty";
  const art=cacheSprite(type,state);
  // Animation frames share a common empty perimeter and anchor.
  if(!drawGroundLoot(art,x,y+3,type==="locker"?62:56)){
   drawGroundLoot(cacheSprite(type,"closed"),x,y+3,type==="locker"?62:56);
  }
 }
}
function arrowVisual(b,travel=b.travel){
 const t=Math.max(0,Math.min(1,travel/Math.max(1,b.aimRange??b.reach)));
 const drift=Math.min(1,travel/100),endY=b.endY??0,endX=b.endX??0;
 // The launch snapshots an aim point, never homes in flight. After a miss
 // at that point, the tip continues and drops to the ground at max range.
 const over=endY||endX?Math.max(0,Math.min(1,(travel-b.aimRange)/Math.max(1,b.reach-b.aimRange))):0;
 const arc=(endY||endX?29:64)*t*(1-t);
 return {x:((b.offX||0)*(1-drift)+endX*t)*(1-over),y:((b.offY||0)*(1-t)+endY*t-arc)*(1-over)};
}
function arrowFlightAngle(b){
 const sample=3,a=arrowVisual(b,Math.max(0,b.travel-sample)),z=arrowVisual(b,Math.min(b.reach,b.travel+sample));
 const n=Math.hypot(b.vx,b.vy),s=Math.max(1,Math.min(b.reach,b.travel+sample)-Math.max(0,b.travel-sample));
 return Math.atan2(b.vy/n*s+z.y-a.y,b.vx/n*s+z.x-a.x);
}
function markArrow(g,b,target,obstacle,region,head){
 const f=arrowVisual(b),body=!!target,ground=!body&&!obstacle;
 const anchor=body?(region==="head"?head:bowBodyAnchor(g,target,head)):null;
 const y=ground?b.y:body?anchor.y:b.y+Math.max(-23,Math.min(-8,f.y));
 const angle=ground?Math.atan2(b.vy+Math.hypot(b.vx,b.vy)*.62,b.vx):arrowFlightAngle(b);
 const x=body?(region==="head"?anchor.x:anchor.x+Math.max(-10,Math.min(10,(b.x+f.x-anchor.x)*.62))):b.x;
 const m={kind:ground?"ground":body?"target":"obstacle",region,x,y,angle,age:0,life:ground?1.38:1.85};
 if(target){m.target=target;m.dx=x-anchor.x;m.dy=y-anchor.y;}
 (g.arrowMarks??=[]).push(m);if(g.arrowMarks.length>50)g.arrowMarks.shift();
}
function shotVisual(b){
 if(b.tool==="bow"){const a=arrowVisual(b);return {x:b.x+a.x,y:b.y+a.y};}
 if(b.tower){
  const blend=Math.min(1,(b.travel||0)/Math.max(1,b.gauge||1)),arc=b.tool==="tower-stone"?Math.sin(blend*Math.PI)*13:0;
  return {x:b.x+(b.offX||0)*(1-blend),y:b.y+(b.offY||0)*(1-blend)-8*blend-arc};
 }
 const blend=Math.min(1,(b.travel||0)/140);
 return {x:b.x+(b.offX||0)*(1-blend),y:b.y+(b.offY??-22)*(1-blend)-20*blend};
}
function drawArrow(ctx,x,y,angle,alpha=1,stuck=false){
 if(window.LastShelterBowArt?.drawProjectile?.(ctx,x,y,angle,{alpha,stuck,length:stuck?41:43}))return;
 ctx.save();ctx.globalAlpha*=alpha;ctx.translate(x,y);ctx.rotate(angle);
 ctx.beginPath();ctx.moveTo(-21,-2.5);ctx.lineTo(-16,-2.5);ctx.lineTo(-12,0);ctx.lineTo(-16,2.5);ctx.lineTo(-21,2.5);ctx.closePath();
 ctx.fillStyle="#9f6946";ctx.fill();
 ctx.beginPath();ctx.moveTo(-22,0);ctx.lineTo(stuck?0:-6,0);ctx.strokeStyle="#252019";ctx.lineWidth=2.65;ctx.stroke();
 ctx.strokeStyle="#dfbd82";ctx.lineWidth=1.3;ctx.stroke();
 if(!stuck){
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-6,-3.1);ctx.lineTo(-6,3.1);ctx.closePath();ctx.fillStyle="#f8edd6";ctx.fill();
  ctx.strokeStyle="#362b20";ctx.lineWidth=.85;ctx.stroke();
 }
 ctx.restore();
}
function drawArrowAim(g){
 const pending=g.player.pendingArrow,z=pending?.target;if(!z||z.dead)return;
 const head=pending.headAim?zombieBowHead(g,z):null,r=head?head.r+3:z.r+5;
 ctx.save();ctx.strokeStyle="#ffe7a4";ctx.lineWidth=1.4;
 ctx.beginPath();ctx.ellipse(head?.x??z.x,head?.y??z.y+3,r,head?r:r*.44,0,0,2*Math.PI);ctx.stroke();
 ctx.restore();
}
function drawBullets(g){
 const now=performance.now();
 for(const m of g.arrowMarks??[]){
  const z=m.target,head=z&&!z.dead?zombieBowHead(g,z,now):null;
  const anchor=z&&(!z.dead||z.kind==="deer")?(m.region==="head"?head:bowBodyAnchor(g,z,head)):null;
  const x=anchor?anchor.x+m.dx:m.x,y=anchor?anchor.y+m.dy:m.y;
  // As the animated pose changes an embedded arrow follows its anchor.
  // When a zombie falls, fade the old standing pose impact promptly.
  m.x=x;m.y=y;
  if(z?.dead&&z.kind!=="deer"&&!m.fallFade){m.fallFade=true;m.life=Math.min(m.life,m.age+.27);}
  const fade=Math.min(1,(m.life-m.age)/.42);
  if(m.region==="head"&&m.age<.22){
   ctx.save();ctx.strokeStyle="#fff1b4";ctx.globalAlpha*=1-m.age/.22;ctx.lineWidth=1.5;
   ctx.beginPath();ctx.arc(x,y,3+m.age*38,0,2*Math.PI);ctx.stroke();ctx.restore();
  }
  if(m.kind==="ground"&&m.age<.33){
   ctx.save();ctx.strokeStyle="#ead7a4";ctx.globalAlpha*=1-m.age/.33;ctx.lineWidth=1.25;
   ctx.beginPath();ctx.ellipse(x,y,3+m.age*17,2+m.age*6,0,0,2*Math.PI);ctx.stroke();ctx.restore();
  }
  drawArrow(ctx,x,y,m.angle,fade,true);
 }
 for(const b of g.bullets){
  const {x,y}=shotVisual(b);
  if(b.tool==="tower-stone"){
   ctx.beginPath();ctx.arc(x,y,2.6,0,Math.PI*2);ctx.fillStyle="#bdb094";ctx.fill();
   continue;
  }
  if(b.tool==="bow"){
   ctx.save();ctx.fillStyle="#201e174d";ctx.beginPath();ctx.ellipse(b.x,b.y+1,4,1.9,0,0,Math.PI*2);ctx.fill();ctx.restore();
   drawArrow(ctx,x,y,arrowFlightAngle(b));continue;
  }
  const speed=Math.hypot(b.vx,b.vy)||470,tail=Math.min(11,b.travel||0);
  ctx.beginPath();ctx.moveTo(x-b.vx/speed*tail,y-b.vy/speed*tail);ctx.lineTo(x,y);
  ctx.strokeStyle="#f9d991";ctx.lineWidth=1.6;ctx.stroke();
  ctx.beginPath();ctx.arc(x,y,1.8,0,Math.PI*2);ctx.fillStyle="#ffedbb";ctx.fill();
 }
}
function drawLab(g,cam,vw,vh){
 const {left,right,top,bottom}=g.lab.bounds;
 ctx.fillStyle="#24322c";ctx.fillRect(cam.x,cam.y,vw,vh);
 if(!WORLD_ART?.tile(ctx,"arena-pavement",Math.max(cam.x,left),Math.max(cam.y,top),Math.min(cam.x+vw,right),Math.min(cam.y+vh,bottom),250)){
  ctx.fillStyle="#565645";ctx.fillRect(left,top,right-left,bottom-top);
 }
 if(WORLD_ART?.asset("arena-rim")){
  const span=64,cols=Math.ceil((right-left)/span),rows=Math.ceil((bottom-top)/span);
  for(let i=0;i<cols;i++){
   const w=(right-left)/cols,x=left+w*(i+.5);
   if(x+w/2<cam.x||x-w/2>cam.x+vw)continue;
   for(const y of [top-3,bottom+3])if(y>=cam.y-14&&y<=cam.y+vh+14)WORLD_ART.rect(ctx,"arena-rim",x,y,w+1,21);
  }
  for(let i=0;i<rows;i++){
   const h=(bottom-top)/rows,y=top+h*(i+.5);
   if(y+h/2<cam.y||y-h/2>cam.y+vh)continue;
   for(const x of [left-3,right+3])if(x>=cam.x-14&&x<=cam.x+vw+14)WORLD_ART.rect(ctx,"arena-rim",x,y,h+1,21,Math.PI/2);
  }
 }else{
  ctx.strokeStyle="#998355";ctx.lineWidth=5;ctx.strokeRect(left,top,right-left,bottom-top);
 }
 ctx.strokeStyle="#d0b28268";ctx.setLineDash([12,10]);ctx.lineWidth=2;ctx.strokeRect(left+13,top+13,right-left-26,bottom-top-26);ctx.setLineDash([]);
 drawWorldCharacters(g,cam,vw,vh);

 drawBullets(g);
}
// Flower placements use actual authored routes and shorelines. They have no hitboxes.
const lifeRoads=Object.freeze([
 ...(WORLD?.paths||[]).map(points=>({points,gap:45})),
 ...["roads","eastRoads","stoneEntries","fishingRoads","farmsteadRoads","ashRoads","keepRoads","townRoads","cityRoads","industrialRoads"].flatMap(k=>
  (LAND?.[k]||[]).filter(r=>Array.isArray(r.points)).map(r=>({points:r.points,gap:r.lane==="main"?74:56})))
]);
function livingGroundClear(x,y){
 if(x<40||y<40||x>WW-40||y>HH-40)return false;
 if((Math.abs(x-900)<64&&y>459&&y<1180)||(x>400&&x<905&&y>860&&y<923))return false;
 if(wornTrail.some(([,px,py,w])=>Math.abs(x-px)<w*.54&&Math.abs(y-py)<44))return false;
 if(LAND?.railDistance?.(x,y)<54||LAND?.lakeInside?.(x,y)||LAND?.sandy?.(x,y)||
    RIVER?.wet?.(x,y,21)||PONDS?.wet?.(x,y,21)||MARSH?.wet?.(x,y,21)||RIVER?.onDeck?.(x,y,19))return false;
 if(WORLD?.solids?.some(b=>Math.abs(x-b.x)<b.hw+25&&Math.abs(y-b.y)<b.hh+25))return false;
 if(PLACE_ART&&LAND?.onIndustrialPaving?.(x,y))return false;
 if(LAND?.wheatFields?.some(([px,py,hw,hh])=>Math.abs(x-px)<hw&&Math.abs(y-py)<hh))return false;
 if(FRONT?.clearOfTravel?.(x,y,45)===false)return false;
 for(const {points,gap} of lifeRoads)for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[c,d]=points[i];if(x<Math.min(a,c)-gap||x>Math.max(a,c)+gap||y<Math.min(b,d)-gap||y>Math.max(b,d)+gap)continue;
  const dx=c-a,dy=d-b,p=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/Math.max(1,dx*dx+dy*dy)));
  if(Math.hypot(x-a-dx*p,y-b-dy*p)<gap)return false;
 }
 return true;
}
function render(){const g=game,{scale,w:vw,h:vh}=viewFrame(),w=WW,h=HH;if(!vw||!vh)return;ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight);ctx.save();const cam=camera();refreshFarmNearby(g,cam,scale);ctx.scale(scale,scale);ctx.translate(-cam.x,-cam.y);
 if(g.vehicleLab){drawVehicleLab(g.vehicleLab,cam,vw,vh);ctx.restore();return;}
 if(g.lab){drawLab(g,cam,vw,vh);ctx.restore();return;}
 drawGroundBase(cam,vw,vh);
 const envTime=performance.now()/1000,isNight=g.phase==="night";
 WORLD_LIFE?.base(ctx,cam,vw,vh,isNight);
 LAND?.drawGround?.(ctx,cam,vw,vh,!!PLACE_ART);
 if(PLACE_ART){
  PLACE_ART.industrial(ctx,cam,vw,vh,LAND?.industrialFrontages||[]);
  PLACE_ART.landmarkGround(ctx,cam,vw,vh,LAND?.visible?.(cam,vw,vh,40)||[]);
 }
 RIVER?.draw?.(ctx,cam,vw,vh,performance.now()/1000);
 PONDS?.draw?.(ctx,cam,vw,vh,performance.now()/1000);
 MARSH?.draw(ctx,cam,vw,vh,performance.now()/1000);
 if(!g.buildTrial)FORT?.ground(ctx,cam,vw,vh);
 WORLD_LIFE?.grass(ctx,cam,vw,vh,isNight,livingGroundClear);
 WORLD_LIFE?.details(ctx,cam,vw,vh,envTime,isNight,reduceStoryMotion.matches,livingGroundClear);
 if(g.carFX)VL?.dust(ctx,g.carFX,cam,vw,vh);
 ctx.save();ctx.globalAlpha=.48;
 for(const row of wornTrail)drawLandmark(row,cam,vw,vh);
 ctx.globalAlpha=.61;
 for(const row of newVegetation)drawLandmark(row,cam,vw,vh);
 ctx.restore();
 for(const row of cover)drawLandmark(row,cam,vw,vh);
 if(farmVisible())FARM.draw(ctx,farmerData(),cam,vw,vh,Date.now(),farmLayout(),g.farmGesture);
 for(const row of WORLD?.decor||[])if(LAND?.lakeSceneryClear?.(row)!==false)drawLandmark(LAND?.fieldMargin?.(row)||row,cam,vw,vh);
 for(const row of LAND?.ruralScenery||[])if(LAND?.lakeSceneryClear?.(row)!==false)drawLandmark(row,cam,vw,vh);
 if(FRONT){
  ctx.save();
  for(const old of FRONT.visible("decor",cam.x,cam.y,vw,vh,120)){
   const row=LAND?.ashDecor?LAND.ashDecor(old):old;
   if(!row||FORT?.clears(row)===false||LAND?.railDistance?.(row[1],row[2]-row[3]*.28)<32+row[3]*.33||LAND?.sandy?.(row[1],row[2])||RIVER?.onDeck?.(row[1],row[2],Math.min(28,row[3]*.3))||LAND?.lakeSceneryClear?.(row)===false||RIVER?.wet?.(row[1],row[2],Math.min(15,row[3]*.18))||PONDS?.wet?.(row[1],row[2],Math.min(15,row[3]*.18))||MARSH?.wet(row[1],row[2],Math.min(15,row[3]*.18)))continue;
   ctx.globalAlpha=FRONT.floorOpacity?.(row[0])??1;drawLandmark(LAND?.fieldMargin?.(row)||row,cam,vw,vh);
  }
  ctx.restore();
 }

 if(PLACE_ART&&cam.x<1510&&cam.x+vw>290&&cam.y<1020&&cam.y+vh>160){
  const plots=facilities().map(f=>({...f,built:level(f.id)>0}));
  const crops=farmVisible()?farmPlots():[];
  const reserveSpot=(x,y,pad)=>!g.wallSites.some(s=>{
   const b=rect(s);return Math.abs(x-b.x)<b.hw+pad&&Math.abs(y-b.y)<b.hh+pad;
  })&&!plots.some(b=>Math.abs(x-b.x)<b.hw+pad&&Math.abs(y-b.y)<b.hh+pad)&&
   !crops.some(b=>Math.abs(x-b.x)<(b.w||70)/2+pad&&Math.abs(y-b.y)<(b.h||38)/2+pad);
  PLACE_ART.shelter(ctx,cam,vw,vh,plots,{homeX:HOME_X,reserveSpot,night:isNight});
 }
 for(const f of facilities())drawFacilityFoundation(f,cam,vw,vh);
 if(!g.buildTrial)g.deer?.drawTracks(ctx,g.player,{...cam,w:vw,h:vh});
 for(const row of propOrder)if(row[2]<=g.player.y||overlapsPlayerSprite(row,g.player))drawLandmark(row,cam,vw,vh);
 for(const rock of g.rocks)drawRock(rock,cam,vw,vh);
 for(const t of g.wallSites)if(!g.barricades.some(b=>b.site===t.id)){
  const r=rect(t),selected=g.selectedFoundation===t.id||g.work?.target.id===t.id;
  const base=WORLD_ART?.rect(ctx,"wall-foundation",r.x,r.y,t.vertical?r.hh*2+5:r.hw*2+5,t.vertical?r.hw*2+3:r.hh*2+4,t.vertical?Math.PI/2:0);
  if(!base||selected){
   ctx.strokeStyle=selected?"#f5dab0":t.ring?"#89b2c8":"#a8a17b";ctx.setLineDash(selected?[]:[4,4]);
   ctx.strokeRect(r.x-r.hw,r.y-r.hh,r.hw*2,r.hh*2);ctx.setLineDash([]);
  }
  if(g.work?.target.id===t.id&&!g.work.walk&&g.work.time>=1.5){
   const q=g.work.contact,bat=(g.work.time-1.5)*9%4;
   if(q&&bat<1){ctx.fillStyle="#f9dd99";ctx.fillRect(q.x-2,q.y-2,4,4)}
  }
 }

 for(const t of g.traces){ctx.strokeStyle="#b9ddff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(t.x,t.y);ctx.lineTo(t.tx,t.ty);ctx.stroke()}
 for(const s of g.supplies){
  const art=DROP_ART[s.type];ctx.fillStyle="#28352dbc";ctx.beginPath();ctx.ellipse(s.x,s.y+3,10,6,0,0,Math.PI*2);ctx.fill();
  drawGroundLoot(art,s.x,s.y+5,34);
 }
 drawForage(g,cam,vw,vh);
 drawLootCaches(g,cam,vw,vh);
 if(!g.photoStudio?.clean)drawStoryRoute(cam,vw,vh);

 // The foreground layer can be lit with the rest of the scenery: these pieces never obscure the survivor.
 for(const row of propOrder)if(row[2]>g.player.y&&!overlapsPlayerSprite(row,g.player))drawLandmark(row,cam,vw,vh);
 WORLD_LIFE?.particles(ctx,cam,vw,vh,envTime,isNight,reduceStoryMotion.matches);
 drawArrowAim(g);
 drawWorldCharacters(g,cam,vw,vh);
 if(!g.photoStudio?.clean){drawStoryMarker(cam,vw,vh);drawMissionMarker(cam,vw,vh);}
 if(g.buildDust?.length)FACILITY_VIZ.draw(ctx,g.buildDust);
 drawBullets(g);
 drawKeepShots(g);
 LAND?.drawLakeFog?.(ctx,cam,vw,vh);
 FOG?.draw(ctx,cam,vw,vh,w,h);
 shadeScene(cam,vw,vh,g);
 LAND?.drawLampPools?.(ctx,cam,vw,vh,isNight);
 if(isNight)WORLD_LIFE?.lamp(ctx,cam,vw,vh,facilities().filter(f=>level(f.id)>0&&facilityCondition(f.id)>0),envTime,reduceStoryMotion.matches);
 if(g.farmGesture?.tilling)FARM.drawTillingDust(ctx,g.farmGesture);
 if(!g.photoStudio?.clean&&farmVisible())FARM.drawClocks(ctx,farmerData(),cam,vw,vh,Date.now(),farmLayout());
 ctx.restore();
 if(!g.photoStudio&&!g.buildTrial&&!window.LastShelterPlayHud?.isHidden?.()){
  window.LastShelterPiWayfinder?.draw(ctx,g.player,g.wayfinderTarget,{camera:cam,scale,width:canvas.clientWidth,height:canvas.clientHeight,language:g.wayfinderLanguage});
 }
 if(g.damageFlash>0){ctx.fillStyle="#ff4b4b33";ctx.fillRect(0,0,canvas.clientWidth,canvas.clientHeight)}
}
const movePad=$("movePad"),movePadState={id:null,x:0,y:0};
const attackAim={id:null,sx:0,sy:0,vector:null};
const padRotation=matchMedia("(orientation: portrait)");
function resetPad(){
 const id=movePadState.id;
 movePadState.id=null;movePadState.x=movePadState.y=0;
 movePad.classList.remove("dragging");
 movePad.style.removeProperty("--pad-dx");movePad.style.removeProperty("--pad-dy");
 if(id!==null&&movePad.hasPointerCapture(id))movePad.releasePointerCapture(id);
}
// Reach the laboratory's full running pace sooner on touch without removing the walk band.
function joystickPace(distance,driving=false){
 const deadzone=7,range=driving?27:20;
 return distance>deadzone?.46+.54*Math.min(1,(distance-deadzone)/(range-deadzone)):0;
}
function aimPad(e){
 const r=movePad.getBoundingClientRect(),sx=e.clientX-r.left-r.width/2,sy=e.clientY-r.top-r.height/2;
 // The existing portrait fallback rotates the arena clockwise by 90 degrees.
 const x=padRotation.matches?sy:sx,y=padRotation.matches?-sx:sy;
 const distance=Math.hypot(x,y),pace=joystickPace(distance,!!game?.driving);
 const dirX=distance?x/distance:0,dirY=distance?y/distance:0;
 movePadState.x=dirX*pace;movePadState.y=dirY*pace;
 movePad.style.setProperty("--pad-dx",dirX*pace*19+"px");movePad.style.setProperty("--pad-dy",dirY*pace*19+"px");
}
movePad.addEventListener("pointerdown",e=>{
 if(!game||game.paused||game.ended||movePadState.id!==null||(e.pointerType==="mouse"&&e.button!==0))return;
 e.preventDefault();
 movePadState.id=e.pointerId;movePad.setPointerCapture(e.pointerId);
 movePad.classList.add("dragging");aimPad(e);
});
movePad.addEventListener("pointermove",e=>{if(e.pointerId===movePadState.id){e.preventDefault();aimPad(e)}});
for(const event of ["pointerup","pointercancel","lostpointercapture"])movePad.addEventListener(event,e=>{if(e.pointerId===movePadState.id)resetPad()});
for(const event of ["contextmenu","selectstart","dragstart"])movePad.addEventListener(event,e=>e.preventDefault());
addEventListener("resize",()=>{resetPad();clearAttack()});
padRotation.addEventListener?.("change",()=>{resetPad();clearAttack()});
addEventListener("keydown",e=>{
 if(!game||game.paused||e.defaultPrevented||e.target?.closest?.("input,select,textarea,[contenteditable],dialog"))return;
 if(game.vehicleLab&&!e.repeat&&["KeyE","Escape","Space","KeyX","KeyH"].includes(e.code)){if(e.code==="KeyE")useVehicleLab();else if(e.code==="Escape")exitVehicleLab();e.preventDefault();return;}
 if(game.photoStudio&&!e.repeat){
  if(e.code==="KeyP"){photoClean(!game.photoStudio.clean);e.preventDefault();return;}
  if(e.key==="Escape"&&game.photoStudio.clean){photoClean(false);e.preventDefault();return;}
 }
 if(!game.photoStudio&&window.LastShelterPlayHud?.shortcut(e)){e.preventDefault();return;}
 if(e.key==="Shift")keys.walk=true;
 if(!game.lab&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&["-","=","+","0"].includes(e.key)){
  setCameraZoom(e.key==="0"?0:e.key==="-"?1:-1);e.preventDefault();return;
 }
 const map={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
 if(map[e.key]){keys[map[e.key]]=true;e.preventDefault();}
 if(e.key===" "&&!game.vehicleLab){attackCurrent();e.preventDefault();}
 if(e.code==="KeyX"&&!e.repeat&&!game.vehicleLab){toggleCombat();e.preventDefault();}
 if(e.code==="KeyE"&&!e.repeat&&!game.photoStudio&&vehicleAction(game)){interactVehicle();e.preventDefault();}
});
addEventListener("keyup",e=>{if(e.key==="Shift")keys.walk=false;let map={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};if(map[e.key])keys[map[e.key]]=false});

window.LastShelterPlayHud?.mount({screen:$("gameScreen"),button:$("playHudToggle"),
 canToggle:()=>!!game&&!game.paused&&!game.ended&&!game.photoStudio,releaseAttack:clearAttack});
if($("zoomOut"))$("zoomOut").onclick=()=>setCameraZoom(1);
if($("zoomIn"))$("zoomIn").onclick=()=>setCameraZoom(-1);
if($("zoomReset"))$("zoomReset").onclick=()=>setCameraZoom(0);
$("fullscreenBtn").onclick=async()=>{try{if(!document.fullscreenElement){await document.documentElement.requestFullscreen?.();try{await screen.orientation?.lock?.("landscape")}catch(e){}}else{await document.exitFullscreen?.()}}catch(e){toast("ملء الشاشة غير مدعوم في هذا المتصفح")}};
$("rushWork").onclick=rushWork;
$("coinWallet").onclick=()=>{
 if(!COINS||game?.lab||!freezeForPanel())return;
 showModal('<div class="building-panel"><h2>'+glyph("coin")+' عملات الملجأ</h2><p>رصيدك: <bdi>'+wallet()+'</bdi> عملة.</p>'
  +'<p>تكسبها من هزيمة الزومبي واكتشاف المعالم والنجاة من الليل. بعد الوصول لموقع العمل اضغط «إنهاء الآن» لتخطي الوقت. كلفة البناء العادية تبقى كما هي.</p>'
  +'<p>هذه عملة داخلية، ليست Pi ولا تُشترى بمال حقيقي.</p><button type="button" class="primary" id="walletClose">متابعة</button></div>');
 $("walletClose").onclick=resumeGame;
};
$("weaponMode").onclick=toggleCombat;$("attackBtn").onclick=e=>{if(e.detail===0)attackCurrent(null)};$("buildBtn").onclick=build;$("healBtn").onclick=heal;
if($("towerAccess"))$("towerAccess").onclick=toggleTowerAccess;

const attack=$("attackBtn");
function clearAttack(){
 const id=attackAim.id;attackAim.id=null;attackAim.vector=null;keys.attack=false;
 attack.classList.remove("aiming");attack.style.removeProperty("--aim-angle");
 if(id!==null&&attack.hasPointerCapture?.(id))attack.releasePointerCapture(id);
}
attack.addEventListener("pointerdown",e=>{
 if(!game||game.paused||game.ended||attackAim.id!==null||(e.pointerType==="mouse"&&e.button!==0))return;
 e.preventDefault();
 attackAim.id=e.pointerId;attackAim.sx=e.clientX;attackAim.sy=e.clientY;
 attack.setPointerCapture?.(e.pointerId);keys.attack=true;attackCurrent(null);
});
attack.addEventListener("pointermove",e=>{
  if(e.pointerId!==attackAim.id||equippedTool()==="axe"&&game?.towerRide?.mode!=="top")return;
 const sx=e.clientX-attackAim.sx,sy=e.clientY-attackAim.sy;
 if(Math.hypot(sx,sy)<12)return;
 const x=padRotation.matches?sy:sx,y=padRotation.matches?-sx:sy;
 attackAim.vector={x,y};
 const p=game?.player;
 if(p?.pendingArrow){
  const aim=arrowVector(p,attackAim.vector);Object.assign(p.pendingArrow,{aim:attackAim.vector,...aim});
  bowPoseAim(p,p.pendingArrow);
 }
 attack.classList.add("aiming");attack.style.setProperty("--aim-angle",Math.atan2(y,x)+"rad");
 e.preventDefault();
});
for(const event of ["pointerup","pointercancel","lostpointercapture"])attack.addEventListener(event,e=>{if(e.pointerId===attackAim.id)clearAttack()});
function openPiShop(fromPause=false,prefer="pistol"){
 if(PI_MODE)recoverPiPacks();
 if(typeof window==="undefined"||!window.LastShelterShop||game?.photoStudio)return;
 const onClose=()=>{
  if(fromPause==="bag"&&game?.paused)showBackpack();
  else if(fromPause===true&&game?.paused)showPausePanel();
  else if(game?.crewTrial&&game.paused&&prefer==="crewboost"&&typeof openCrew==="function"&&openCrew())return;
  else if(game?.paused)resumeGame();
  else closeModal();
 };
 const getGear=()=>weaponStoreState(),trial=getGear()?.trial;
 const getCrew=()=>typeof crewStoreState==="function"?crewStoreState():null,crewTrial=getCrew()?.trial;
 window.LastShelterShop.show({showModal,onClose,modalRoot:$("modalContent"),prefer,getGear,
  bindScroll:body=>attachFarmScroll(body,true),
  openGems:PI_MODE&&!trial&&!crewTrial&&window.LastShelterGems?()=>window.LastShelterGems.show({
   showModal,modalRoot:$("modalContent"),bindScroll:body=>attachFarmScroll(body,true),
   onBack:()=>openPiShop(fromPause,prefer),onReceipt:deliverGemPack,getOwned:()=>save.armory.owned}):null,
  openCoinSupply:FORT&&COINS&&!trial&&!crewTrial?()=>openCoinSupplyMarket({back:()=>openPiShop(fromPause,prefer)}):null,
  getCrew,onCrewTry:crewTrial?()=>tryCrewBoost():null,
  onTry:trial?sku=>tryShopPack(sku):null,
  checkout:window.LastShelterPiCheckout,onReceipt:deliverPiPack});
}
function tickFort(g,dt){
 if(!FORT||!WORLD||!COINS||g.lab||g.buildTrial||g.ended)return false;
 const p=g.player;
 g.fortCooldown=Math.max(0,(g.fortCooldown||0)-dt);
 const gate=g.fortGateState??={near:false,hold:0,delay:0,side:1};
 const near=!g.driving&&FORT.nearGate(p),off=p.y-FORT.G.y,side=Math.sign(off)||gate.side;
 const t=g.fortGateSlide||0;
 gate.delay=Math.max(0,gate.delay-dt);
 if(gate.hold>0){
  // Shut once the visitor is safely through, or on timeout even if they stop in front.
  gate.hold=!near||(side!==gate.side&&Math.abs(off)>p.r+19)?0:Math.max(0,gate.hold-dt);
  if(!gate.hold)gate.delay=1.1;
 }else if(near&&gate.delay===0&&t===0){
  const {dy}=movementIntent();
  const approaching=Math.abs(off)>p.r+9&&Math.abs(p.x-FORT.G.x)<65&&dy*side<-.20;
  if(!gate.near||approaching){
   gate.hold=4.2;gate.side=side;
   playSfx("metal_gate",{gain:.63});toast("الحراس فتحوا لك بوابة السوق.");
  }
 }
 gate.near=near;
 const goal=gate.hold>0?1:0;
 if(!goal&&t>.9&&Math.max(0,t-dt*1.75)<=.9){
  const slab={...FORT.G,hw:72,hh:10};
  if(hits(p.x,p.y,p.r,slab))clearGateBody(p,slab,solids(p),gate.side);
 }
 if(goal!==t)g.fortGateSlide=goal?Math.min(1,t+dt*1.55):Math.max(0,t-dt*1.75);
 if(!g.fortVisit&&!g.fortCooldown&&!g.driving&&!g.work&&!g.towerRide&&!p.axeSwing&&FORT.threshold(p)){
  g.fortVisit={queue:FORT.pathToCounter(p),time:0};
  p.pendingArrow=null;p.bowPose=null;keys={};resetPad();clearAttack();
 }
 const v=g.fortVisit;if(!v)return false;
 v.time+=dt;
 if(v.time>4){g.fortVisit=null;g.fortCooldown=1.4;p.visualGait="idle";return false;}
 const dest=v.queue[0],d=dest?Math.hypot(dest.x-p.x,dest.y-p.y):0;
 if(!dest){
  g.fortHidden=true;p.visualGait="idle";g.fortVisit=null;keys={};g.paused=true;persist();
  showFortMarket("fort");return true;
 }
 if(d<1.25){v.queue.shift();return true;}
 p.dirX=(dest.x-p.x)/d;p.dirY=(dest.y-p.y)/d;
 const distance=Math.min(125*dt,d),beforeX=p.x,beforeY=p.y;moveBody(p,p.dirX*distance,p.dirY*distance);
 const gone=Math.hypot(p.x-beforeX,p.y-beforeY);
 p.visualGait=gone>.035?"walk":"idle";p.visualStride=((p.visualStride||0)+gone/WALK_STRIDE)%1;
 return true;
}
function marketDay(){return save.calendar?.day||1;}
function marketStock(){
 const base={...save.forage,wood:save.wood,scrap:save.scrap,stone:save.stone,med:save.med,
  ammo:save.armory.ammo,arrows:save.armory.arrows,bow:save.armory.bow,car:!!save.vehicle?.owned,can:!!save.vehicle?.can};
 for(const p of FORT.sku)if(p.inventory){
  const stored=p.inventory==="meals"?save.meals:save.farm?.[p.inventory];
  base[p.id]=stored?.[p.key]??(p.inventory==="seeds"?2:0);
 }
 return base;
}
function marketAvailability(source){
 return !arenaSave&&!constructionSave&&(!window.LastShelterLegal||window.LastShelterLegal.ready())&&
  (source==="fort"?game?.fortHidden&&game.paused:source==="camp"&&(!game||game.paused&&game.phase==="day"&&withinCamp(game.player)));
}
function openCoinSupplyMarket({back=null,item=null,shelf=null}={}){
 if(!FORT||!COINS||game?.lab||game?.ended||game?.photoStudio||arenaSave||constructionSave)return false;
 if(game&&!game.paused&&!freezeForPanel())return false;
 const exit=back??(()=>game?.paused?resumeGame():closeModal());
 showFortMarket("camp",item,exit,null,shelf);return true;
}
function showFortMarket(source="fort",selected=null,back=null,news=null,shelf=null){
 if(!FORT||!COINS||source==="fort"&&!game?.fortHidden)return;
 const catalog=FORT.sku;
 const groups=["مواد","رحلات","بذور","طعام"].filter(g=>catalog.some(p=>p.group===g));
 const groupName={"مواد":["مواد البناء والورشة","Building and workshop"],"رحلات":["مستلزمات الرحلات","Expedition supplies"],"بذور":["البذور","Seeds"],"طعام":["الطعام والوجبات","Food and meals"]};
 const active=groups.includes(shelf)?shelf:catalog.find(p=>p.id===selected)?.group??groups[0];
 const atFort=source==="fort",sheetTitle=atFort?"سوق الحصن":"تموين متجر الملجأ";
 const picked=selected&&catalog.some(p=>p.id===selected)&&FORT.quote(save.marketStock,marketDay(),source,selected);
 const choice=picked&&FORT.order(save.marketStock,marketDay(),source,selected,wallet(),marketStock());
 const errors={funds:"ما يكفيك رصيد لتلك الصفقة.",stock:"نفد هذا الصنف اليوم. ارجع بعد الفجر.",
  vehicle:defenseText("أصلح السيارة أولًا لتشتري الوقود.","Repair the pickup before buying fuel."),owned:defenseText("قوس الصيد موجود في حقيبتك بالفعل.","You already own a hunting bow."),carry:"لا توجد سعة كافية لهذا الصنف.",location:"شراء المتجر متاح داخل الملجأ نهارًا."};
 const problem=!marketAvailability(source)?"location":picked?choice?.error:null;
 const pose=news?.pose??(problem?"skeptical":picked?(picked.p.group==="مواد"?"interested":"approving"):"neutral");
 const itemName=p=>p.id==="bow"?defenseText(p.name,"Hunting bow"):p.id==="fuel"?defenseText(p.name,"Fuel can"):p.name;
 const itemDetail=p=>p.id==="bow"?defenseText(p.detail,"Hunting bow with 8 starter arrows."):p.id==="fuel"?defenseText(p.detail,"Adds up to 55% to your pickup’s tank."):p.detail;
 const line=news?.line??(problem?errors[problem]:picked?itemDetail(picked.p):"حيّاك. اختر ما تحتاجه، والسعر على الطاولة.");
 const quote=p=>FORT.quote(save.marketStock,marketDay(),source,p.id);
 const card=p=>{
  const q=quote(p);
  const status=p.id==="bow"&&save.armory.bow?defenseText("في الحقيبة","Already owned"):q.left?"متاح":"نفد اليوم";
  const label=p.id==="bow"?defenseText("١ قوس + ٨ سهام","1 bow + 8 arrows"):p.qty;
  return `<button class="secondary fort-sku" type="button" id="fortSku-${p.id}" aria-pressed="${selected===p.id}">
  <img class="ui-glyph" src="${p.inventory?p.icon:"assets/ui/icons/"+p.icon}" alt=""><span><b>${itemName(p)}</b><small><bdi>${label}</bdi> · ${status}</small></span><bdi>${q.price} ◉</bdi></button>`;
 };
 showModal(`<section class="building-panel facility-sheet fort-shop" aria-labelledby="fortMarketTitle">
  <header class="facility-header"><div><h2 class="facility-title" id="fortMarketTitle">${glyph("warehouse")} ${sheetTitle}</h2><p>${atFort?"أسعار أقل من تموين الملجأ لنفس الكمية. لا يُستخدم Pi.":"تموين بعملات الملجأ. الأسعار أقل عند شراء نفس الكمية من سوق الحصن."}</p></div><b class="facility-level">${glyph("coin")} <bdi id="fortWallet">${wallet()}</bdi></b></header>
  <div class="bag-body fort-shop-body" id="fortShopBody" tabindex="0">
  <div class="fort-shelves">
  ${`<nav class="fort-category" aria-label="${defenseText("أقسام التموين","Supply categories")}">${groups.map((g,i)=>`<button type="button" class="secondary" id="fortGroup-${i}" aria-pressed="${g===active}">${defenseText(...groupName[g])}</button>`).join("")}</nav>`}
  ${[active].map(group=>`<section><h3>${defenseText(...groupName[group])}</h3><div class="fort-catalog">${catalog.filter(p=>p.group===group).map(card).join("")}</div></section>`).join("")}</div>
  <aside class="fort-counter">
   ${atFort?`<img class="fort-portrait" src="assets/fort-market/rashid-${pose}.webp" alt="راشد، قائد الحصن"><b>راشد · قائد الحصن</b>`:""}
   <p id="fortLine" role="status">${line}</p>
   ${picked?`<b>${itemName(picked.p)} · <bdi>${picked.p.qty}</bdi></b><p>المتبقّي اليوم: <bdi>${picked.left}</bdi></p>
   <p>${glyph("coin")} <bdi>${picked.price}</bdi> عملة ${atFort?`<small class="fort-reference">في متجر الملجأ: <bdi>${picked.p.regular}</bdi></small>`:""}</p>`:""}
  </aside></div>
  <footer class="facility-footer"><div class="building-actions"><button type="button" class="secondary" id="fortExit">${atFort?"غادر السوق":defenseText("رجوع","Back")}</button>
   <button type="button" class="primary" id="fortBuy" ${!picked||problem?"disabled":""}>شراء بعملات الملجأ</button></div></footer>
 </section>`);
 attachFarmScroll($("fortShopBody"),true);
 const redraw=(id,status,focusId)=>{
  const before=$("fortShopBody").scrollTop;
  showFortMarket(source,id,back,status,active);
  $("fortShopBody").scrollTop=before;const f=$(focusId);if(!f?.disabled)f?.focus();
 };
 $("fortExit").onclick=()=>atFort?resumeGame():back?back():game?.paused?resumeGame():closeModal();
 groups.forEach((g,i)=>{$("fortGroup-"+i).onclick=()=>{showFortMarket(source,null,back,null,g);$("fortGroup-"+i)?.focus?.();};});
 for(const p of catalog)if($("fortSku-"+p.id))$("fortSku-"+p.id).onclick=()=>redraw(p.id,null,"fortSku-"+p.id);
 $("fortBuy").onclick=()=>{
  if(!marketAvailability(source)||!picked)return;
  const q=FORT.order(save.marketStock,marketDay(),source,selected,wallet(),marketStock());
  if(q.error){redraw(selected,{pose:"skeptical",line:errors[q.error]},"fortSku-"+selected);return;}
  const {id,qty}=q.p;
  if(id==="fuel")vehicleData().can=true;
  else if(id==="bow"){
   save.armory.bow=true;
   save.armory.arrows=armoryAmmo(save.armory.arrows+q.p.starterArrows);
  }
  else if(q.p.inventory){
   const box=q.p.inventory==="meals"?(save.meals??=KITCHEN.read()):farmerData()[q.p.inventory];
   box[q.p.key]=(box[q.p.key]||0)+qty;
  }
  else if(id==="ammo"||id==="arrows")save.armory[id]=armoryAmmo(save.armory[id]+qty);
  else if(Object.hasOwn(FORAGE_TYPES,id))save.forage[id]+=qty;
  else save[id]+=qty;
  save.coins=COINS.read(wallet()-q.cost);save.marketStock=q.next;persist();
  if(game){refreshHud();refreshWeaponHud();}
  playSfx("coins",{gain:.60});
  redraw(selected,{pose:"approving",line:id==="bow"?defenseText("تم الشراء: القوس و٨ سهام في حقيبتك.","Purchased: hunting bow and 8 arrows added to your inventory."):q.p.inventory==="seeds"?defenseText("تم الشراء. ستجد البذور في قائمة الزراعة.","Purchased. Seeds are in the planting menu."):q.p.inventory==="produce"?defenseText("تم الشراء. المحاصيل جاهزة في مخزون المطعم.","Purchased. Ingredients are in the kitchen stock."):"تمّت الصفقة. تلقى مشترياتك في الحقيبة."},"fortSku-"+selected);
 };
}
const CREW_BOOST_PRICE=160;
function crewAllowed(g=game){return !!(CREW&&g&&!g.lab&&!g.ended);}
function crewState(){return CREW?(save.crew??=CREW.read()):null;}
function crewStoreState(){
 const trial=!!(game?.crewTrial&&constructionSave),remaining=CREW?.boostRemaining(crewState())||0;
 return {trial,coins:trial?wallet():null,credits:trial?save.shopCredits:null,price:CREW_BOOST_PRICE,boostActive:remaining>0,remaining:Math.ceil(remaining)};
}
function tryCrewBoost(){
 const fail=error=>({ok:false,error,state:crewStoreState()});
 if(!CREW||!game?.crewTrial||!constructionSave||!game.paused)return fail("التسريع التجريبي متاح فقط في ساحة تجربة الفريق.");
 const crew=crewState();
 if(CREW.boostRemaining(crew)>0)return fail("تسريع العمل مفعّل بالفعل في التجربة.");
 if(!Number.isSafeInteger(save.shopCredits)||save.shopCredits<CREW_BOOST_PRICE)return fail("رصيد التجربة غير كافٍ.");
 if(!CREW.boost(crew))return fail("لم يمكن تفعيل التسريع.");
 save.shopCredits-=CREW_BOOST_PRICE;applyTrialPackCoins("crewboost");
 return {ok:true,state:crewStoreState()};
}
const crewExpeditionClock=()=>game?.crewTrial?(game.crewTrialDayElapsed||0):(save.calendar?.total||0);
function crewScoutAway(){return EXPEDITIONS?.isAway(save.crewExpedition,crewExpeditionClock())||false;}
function crewPanelState(){
 const trial=!!game?.crewTrial,daySeconds=CYCLE?.DAY_SECONDS??360,elapsed=crewExpeditionClock();
 const dayProgress=trial?elapsed%daySeconds:save.calendar?.elapsed||0;
 const protagonist=SKILLS&&!game?.lab&&(!game?.buildTrial||game.photoStudio)?{name:cleanPlayerName(save.playerName),level:character(),points:SKILLS.points(save.skills,character())}:null;
 return {protagonist,crew:crewState(),accountLevel:account(),elapsed,paused:!!game?.paused,trial,buildTrial:!!game?.buildTrial,
  expedition:save.crewExpedition,daylight:Math.max(0,daySeconds-dayProgress),day:game?.phase==="day"};
}
function crewRewards(reward){
 for(const [id,n] of Object.entries(reward)){
  if(id==="herb")save.forage.herb=Math.min(999999,(save.forage.herb||0)+n);
  else if(["wood","scrap","stone","med"].includes(id))save[id]=(save[id]||0)+n;
 }
}
function crewCanManage(){
 if(!crewAllowed()||!game.paused||game.phase!=="day")return false;
 const ring=circleConfigs[activePerimeter()],p=game.player;
 return Math.abs(p.x-HOME_X)<=ring.bx+8&&Math.abs(p.y-BASE_H/2)<=ring.by+8;
}
function crewPanelAction(id,action){
 if(!crewCanManage())return false;
 const crew=crewState();
 let ok=false;
 if(action==="recruit")ok=CREW.recruit(crew,id,account());
 else if(action==="assign"||action==="rest"){
  if(id==="scout"&&crewScoutAway())return false;
  ok=CREW.assign(crew,id,action==="assign");
 }else if(action==="collect"){
  const reward=CREW.collect(crew,id);
  if(!reward)return false;
  crewRewards(reward);ok=true;missionEvent({type:"crew-collect",amount:1});
 }else if(action==="expedition"&&EXPEDITIONS){
  const {elapsed,daylight,day}=crewPanelState();
  if(game.buildTrial&&!game.crewTrial)return false;
  const result=EXPEDITIONS.depart(save.crewExpedition,id,{elapsed,daylight,day,scout:crew.members.scout});
  if(!result.ok)return false;
  save.crewExpedition=result.next;ok=true;
 }else if(action==="expedition-collect"&&EXPEDITIONS){
  const result=EXPEDITIONS.collect(save.crewExpedition,crewExpeditionClock());
  if(!result.ok)return false;
  save.crewExpedition=result.next;crewRewards(result.rewards);ok=true;missionEvent({type:"expedition-collect",amount:1});
 }
 if(ok){
  const cue=action==="recruit"?"eventRecruit":action==="expedition"?"eventScout":action==="collect"||action==="expedition-collect"?"eventLoot":null;
  if(cue)playSfx(cue,{gain:.62});tickCrew(game,0);persist();refreshHud();
 }
 return ok;
}
function openCrew(){
 if(!crewAllowed()||game.work)return false;
 const panel=window.LastShelterCrewPanel;
 if(!panel)return false;
 if(!game.paused&&!freezeForPanel())return false;
 panel.open({showModal,modalRoot:$("modalContent"),model:CREW,onClose:resumeGame,
  bindScroll:area=>attachFarmScroll(area,true),read:crewPanelState,act:crewPanelAction,clock:crewExpeditionClock,
  canAct:crewCanManage,onSkills:()=>{
   if(!crewAllowed()||!game.paused||game.work||game.buildTrial&&!game.photoStudio||!SKILLS)return;
   showSurvivorSkills(()=>{if(openCrew())$("crewOpenSkills")?.focus?.();});
   $("skillsTitle")?.focus?.();
  }});
 return true;
}
const crewRestSpots=Object.freeze([[-84,60],[-126,105],[79,63],[129,117],[55,135]]);
const KARIMA_SIGNAL_COOLDOWN=120,KARIMA_SIGNAL_LENGTH=2.65,KARIMA_GATE_SETBACK=68;
function karimaPostGate(g){return g.wallSites?.find(w=>w.ring===activePerimeter()&&w.gate)??null;}
function karimaPathObstacles(g,obstacles){
 const gate=karimaPostGate(g);
 // The open gateway belongs to the player and the car, never to the guard's routing.
 if(!gate)return obstacles;
 if(g.karimaRouting?.gate===gate&&g.karimaRouting?.base===obstacles)return g.karimaRouting.list;
 const list=[...obstacles,{x:gate.x,y:gate.y,hw:gate.hw+24,hh:41}];
 g.karimaRouting={gate,base:obstacles,list};
 return list;
}
function tickKarimaSignal(g,actor,clock,posted){
 const gate=actor.spot?.target;
 if(!posted||!gate?.gate){actor.karimaSignal=null;actor.karimaOutside=false;return;}
 const outsider=o=>!!o&&!o.dead&&o.y>=gate.y+14&&Math.abs(o.x-gate.x)<=175&&Math.hypot(o.x-actor.x,o.y-actor.y)<=236;
 const close=[g.player,...g.zombies].filter(outsider),visitor=crewNearest(close,actor);
 if(!visitor){
  if(actor.karimaQuietSince==null)actor.karimaQuietSince=clock;
  if(clock-actor.karimaQuietSince>=2)actor.karimaOutside=false;
 }else{
  actor.karimaQuietSince=null;
  if(!actor.karimaOutside&&clock>=(actor.karimaNextSignal??0)){
   actor.karimaSignal={start:clock,dx:visitor.x-actor.x,dy:visitor.y-actor.y};
   actor.karimaNextSignal=clock+KARIMA_SIGNAL_COOLDOWN;
  }
  actor.karimaOutside=true;
 }
 const s=actor.karimaSignal;
 if(s&&clock-s.start>=KARIMA_SIGNAL_LENGTH)actor.karimaSignal=null;
 actor.karimaSignalAge=actor.karimaSignal?Math.max(0,clock-s.start):0;
}
function crewNearest(list,p){return list.reduce((best,q)=>!best||Math.hypot(q.x-p.x,q.y-p.y)<Math.hypot(best.x-p.x,best.y-p.y)?q:best,null);}
function crewRounds(g,spec,home,target){
 if(g.crewTrial||g.phase!=="day"||g.work?.trench||g.defenseBriefing||g.fogRescue||g.horde)return {...home,target};
 const route=[[-38,5],[2,22],[38,9],[4,0]],slot=Math.floor(((crewState().clock||0)+spec.order*2.8)/9)%route.length;
 const [dx,dy]=route[slot];
 return {x:home.x+dx,y:home.y+dy,target,roundSlot:slot,workAnchor:home};
}
function serveCrewRound(actor,clock){
 const q=actor.spot; if(q?.roundSlot===undefined||clock<(actor.roundGestureAt??0))return;
 if(Math.hypot(q.x-actor.x,q.y-actor.y)>7)return;
 actor.roundGestureAt=clock+7.5;
 if(q.target){actor.dx=q.target.x-actor.x;actor.dy=q.target.y-actor.y;}
 if(actor.id==="builder")samerGesture(actor,"inspect",clock);
 if(actor.id==="gardener")layanGesture(actor,"gather",clock);
 if(actor.id==="medic")specialistGesture(actor,"kit",clock,q.target);
 if(actor.id==="scout")specialistGesture(actor,q.roundSlot%2?"salvage":"scan",clock,q.target);
}
function crewTaskSpot(g,spec,member,working){
 const [rx,ry]=crewRestSpots[spec.order],rest={x:HOME_X+rx,y:BASE_H/2+ry};
 const rounds=(home,target)=>member.rest>0?{...home,target}:crewRounds(g,spec,home,target);
 if(spec.id==="guard"&&member.assigned){
  const gate=karimaPostGate(g);
  if(gate){
   const side=Math.max(48,Math.round((gate.hw-22)*.72));
   return {x:gate.x+side,y:gate.y-KARIMA_GATE_SETBACK,target:gate};
  }
 }
 if(!working&&!(["builder","gardener","medic","scout"].includes(spec.id)&&member.assigned))return rounds(rest,rest);
 const f=facilities().find(c=>c.id===spec.facility&&level(c.id));
 if(spec.id==="builder"&&working){
  const job=g.work,kind=job?.target?.kind;
  if(job&&!job.walk&&job.contact&&kind!=="tree"&&kind!=="rock"&&withinCamp(job.contact)){
   const p=g.player,dx=p.x-job.contact.x,dy=p.y-job.contact.y,d=Math.hypot(dx,dy)||1;
   return {x:p.x-dy/d*25,y:p.y+dx/d*25,target:job.contact};
  }
  const damaged=crewNearest(g.barricades.filter(b=>b.site&&b.hp>0&&b.hp<wallHP(b)-12),rest);
  if(damaged&&g.phase==="day"){
   const p=rect(damaged);
   if(p.wall.vertical)return {x:p.x+Math.sign(HOME_X-p.x)*(p.hw+17),y:p.y,target:damaged};
   return {x:p.x,y:p.y+Math.sign(BASE_H/2-p.y)*(p.hh+19),target:damaged};
  }
 }
 if(spec.id==="gardener"&&farmUnlocked()){
  const actor=g.crewActors?.gardener,prior=actor?.spot?.target;
  const beds=farmPlots(),footing=beds.includes(prior)?prior:crewNearest(beds,rest);
  const now=Date.now();
  const dry=working?FARM.plots.filter(plot=>FARM.stage(save.farm?.beds?.[plot.id],now).state==="dry"):[];
  const plot=crewNearest(dry,actor??rest)||footing;
  if(plot){const home={x:plot.x,y:plot.y+plot.h/2+12};return candidates.some(x=>x.plot===plot)?{...home,target:plot}:rounds(home,plot);}
 }
 const offset=spec.order%2?-24:24;
 return f?rounds({x:f.x+offset,y:f.y+f.hh+22},f):rounds({x:rest.x+offset,y:rest.y+35},rest);
}
function crewFreeSpot(g,q,obstacles){
 const ring=circleConfigs[activePerimeter()],free=(x,y)=>
  Math.abs(x-HOME_X)<ring.bx-13&&Math.abs(y-BASE_H/2)<ring.by-13&&!obstacles.some(b=>hits(x,y,9,b));
 if(free(q.x,q.y))return {...q};
 for(let d=9;d<=63;d+=9)for(let k=0;k<8;k++){
  const a=k*Math.PI/4,x=q.x+Math.cos(a)*d,y=q.y+Math.sin(a)*d;
  if(free(x,y))return {...q,x,y};
 }
 return null;
}
function crewCanStrike(actor,z,obstacles){
 if(z.dead||Math.hypot(z.x-actor.x,z.y-actor.y)>57)return false;
 for(let i=1;i<=8;i++){
  const t=i/9,x=actor.x+(z.x-actor.x)*t,y=actor.y+(z.y-actor.y)*t;
  if(obstacles.some(b=>hits(x,y,2,b)))return false;
 }
 return true;
}
const SAMER_MOTIONS=Object.freeze({hammer:1.12,inspect:1.46});
function samerGesture(actor,action,clock){
 if(!actor||!Object.hasOwn(SAMER_MOTIONS,action)||actor.samerGesture||
    clock<(actor.samerNextGesture??0))return false;
 actor.samerGesture={action,start:clock};actor.samerElapsed=0;
 actor.samerNextGesture=clock+6;return true;
}
function tickSamerGesture(g,actor,clock){
 if(actor.samerGesture){
  actor.samerElapsed=Math.max(0,clock-actor.samerGesture.start);
  if(actor.samerElapsed>=SAMER_MOTIONS[actor.samerGesture.action])actor.samerGesture=null;
 }
 const job=g.work;
 if(!job){actor.samerJob=null;return;}
 if(actor.samerJob===job||job.walk||!job.contact||["tree","rock"].includes(job.target?.kind)||
    !actor.willing||Math.hypot(actor.x-job.contact.x,actor.y-job.contact.y)>76)return;
 if(samerGesture(actor,"hammer",clock))actor.samerJob=job;
}
const LAYAN_ACTIONS=Object.freeze({water:1.52,gather:1.40});
function layanGesture(actor,action,clock){
 if(!actor||!Object.hasOwn(LAYAN_ACTIONS,action)||actor.layanGesture)return false;
 actor.layanGesture={action,start:clock,dx:actor.dx||-1};actor.layanElapsed=0;return true;
}
function tickLayanGesture(actor,clock){
 const a=actor.layanGesture;if(!a)return;
 actor.layanElapsed=Math.max(0,clock-a.start);
 if(actor.layanElapsed>=LAYAN_ACTIONS[a.action])actor.layanGesture=null;
}
const SPECIALIST_ACTIONS=Object.freeze({
 medic:Object.freeze({kit:1.36}),scout:Object.freeze({scan:1.52,salvage:1.38})
});
function specialistGesture(actor,action,clock,target){
 if(!actor||!Object.hasOwn(SPECIALIST_ACTIONS[actor.id]??{},action)||actor.away||actor.specialistGesture)return false;
 const dx=target?target.x-actor.x:actor.dx,dy=target?target.y-actor.y:actor.dy;
 actor.specialistGesture={action,start:clock,dx:dx||(!dy?1:0),dy:dy||0};actor.specialistElapsed=0;
 return true;
}
function tickSpecialistGesture(actor,clock){
 const a=actor.specialistGesture;if(!a)return;
 actor.specialistElapsed=Math.max(0,clock-a.start);
 if(actor.specialistElapsed>=SPECIALIST_ACTIONS[actor.id][a.action])actor.specialistGesture=null;
}
function scheduleMedicTreatment(g,actor,clock){
 const p=g.player;
 actor.treatment={player:p,px:p.x,py:p.y,until:clock+2.4};
 return actor.treatment;
}
function treatmentAllowed(g,a,request){
 const p=g.player;
 return !!request&&request.player===p&&!a.away&&!g.towerRide&&!g.fortHidden&&!g.fortVisit&&!g.work&&
  !p.axeSwing&&!p.bowCharge&&!p.pendingArrow&&!(p.bowPose?.age<.76)&&!keys.attack&&!movementIntent().pace&&
  Math.hypot(p.x-request.px,p.y-request.py)<2&&withinCamp(p);
}
function tickMedicTreatment(g,a,clock,dt,obstacles){
 const q=a.treatment;if(!q)return false;
 const art=window.LastShelterSurvivorTeamArt,p=g.player;
 const cancel=()=>{a.treatment=null;a.refresh=-1;return false;};
 if(!treatmentAllowed(g,a,q)||(!q.active&&clock>q.until)||!art?.pairReady())return cancel();
 if(q.active){
  q.elapsed=Math.max(0,clock-q.start);
  if(q.elapsed>=art.pairLength||!art.fits(a,p))return cancel();
  return true;
 }
 if(art.fits(a,p)){q.active=true;q.start=clock;q.elapsed=0;return true;}
 if(!q.path){
  const left=a.x<=p.x?-1:1;
  for(const side of [left,-left]){
   const goal={x:p.x+side*art.pairDistance,y:p.y};
   const clean=crewFreeSpot(g,goal,obstacles);
   if(!clean||Math.hypot(clean.x-goal.x,clean.y-goal.y)>1.5)continue;
   const route=planWorkRoute(a,[goal],obstacles);
   if(route){q.path=route.route.slice();break;}
  }
  if(!q.path)return cancel();
 }
 const next=q.path[0];
 if(!next)return cancel();
 const dx=next.x-a.x,dy=next.y-a.y,d=Math.hypot(dx,dy);
 if(d<1.25){q.path.shift();return true;}
 if(dt>0){
  const oldX=a.x,oldY=a.y,step=Math.min(d,53*dt);
  moveBody(a,dx/d*step,dy/d*step,obstacles);
  const traveled=Math.hypot(a.x-oldX,a.y-oldY);
  if(traveled<.005)return cancel();
  a.dx=(a.x-oldX)/traveled;a.dy=(a.y-oldY)/traveled;a.action="walk";a.moveSpeed=traveled/dt;
 }
 return true;
}
function visibleMedicTreatment(g){
 const medic=g.crewActors?.medic,q=medic?.treatment,art=window.LastShelterSurvivorTeamArt;
 return q?.active&&treatmentAllowed(g,medic,q)&&art?.pairReady()&&art.fits(medic,g.player)?{medic,elapsed:q.elapsed}:null;
}
function settleCrewTask(g,id,actor){
 if(id==="builder"&&g.phase==="day"){
  const wall=g.barricades.find(b=>b===actor.spot?.target&&b.hp>0&&b.hp<wallHP(b));
  if(wall){wall.hp=Math.min(wallHP(wall),wall.hp+12);samerGesture(actor,"hammer",crewState().clock);return;}
 }
 if(id==="gardener"&&g.phase==="day"&&farmUnlocked()){
  const target=actor.spot?.target,field=farmerData(),now=Date.now();
  if(target&&FARM.stage(field.beds[target.id],now).state==="dry"&&FARM.change(field,target.id,"water",null,now,farmBoosts())){
   layanGesture(actor,"water",crewState().clock);return;
  }
 }
 if(id==="medic"&&Math.hypot(g.player.x-actor.x,g.player.y-actor.y)<108&&g.health<g.maxHealth-4){
  g.health=Math.min(g.maxHealth,g.health+14);
  if(typeof window!=="undefined")playSfx("heal",{gain:.43});
  scheduleMedicTreatment(g,actor,crewState().clock);return;
 }
 if(CREW.bank(crewState(),id)){
  if(id==="builder")samerGesture(actor,"inspect",crewState().clock);
  if(id==="gardener")layanGesture(actor,"gather",crewState().clock);
  if(id==="medic")specialistGesture(actor,"kit",crewState().clock,actor.spot?.target);
  if(id==="scout")specialistGesture(actor,"salvage",crewState().clock,actor.spot?.target);
 }
}
function tickCrew(g,dt){
 if(!crewAllowed(g)||(g.paused&&dt>0))return;
 const crew=crewState();
 if(!g.buildTrial&&!g.lab&&save.piCrewBoosts>0&&CREW.boost(crew)){
  save.piCrewBoosts--;persist();
 }
 const clock=crew.clock,actors=g.crewActors??={},members=Object.keys(crew.members);
 if(!members.length){CREW.tick(crew,dt,()=>false);return;}
 const phase=g.phase;
 if(g.crewTrial&&phase==="day")g.crewTrialDayElapsed=(g.crewTrialDayElapsed||0)+Math.min(1,Math.max(0,dt));
 if(!g.crewObstacles||clock>=g.crewObsAt){
  g.crewObstacles=solids({x:HOME_X,y:BASE_H/2});g.crewObsAt=clock+.26;
 }
 const obstacles=g.crewObstacles;
 for(const id of members){
  const r=CREW.role(id),m=crew.members[id],status=CREW.status(crew,id),working=status==="work";
  const routing=id==="guard"?karimaPathObstacles(g,obstacles):obstacles;
  let actor=actors[id];
  const away=id==="scout"&&crewScoutAway();
  if(away){if(actor){actor.away=true;actor.specialistGesture=null;}continue;}
  if(!actor||actor.away){
   const spawn=crewFreeSpot(g,crewTaskSpot(g,r,m,working&&g.crewTrial),routing);
   if(!spawn)continue;
   const returned=id==="scout"&&actor?.away&&EXPEDITIONS?.view(save.crewExpedition,crewExpeditionClock()).status==="ready";
   actor=actors[id]={id,x:spawn.x,y:spawn.y,r:9,dx:0,dy:1,action:"idle",away:false,refresh:-1,guardAt:0,willing:false};
   if(returned)specialistGesture(actor,"scan",clock);
  }
  if(actor.status!==status||actor.phase!==phase||clock>=actor.refresh||!actor.spot){
   actor.status=status;actor.phase=phase;actor.refresh=clock+.58;
   const spot=crewFreeSpot(g,crewTaskSpot(g,r,m,working),routing);
   const moved=!spot||!actor.spot||Math.hypot(spot.x-actor.spot.x,spot.y-actor.spot.y)>6;
   if(moved||!actor.path?.length&&spot&&Math.hypot(actor.x-spot.x,actor.y-spot.y)>6){
    if(spot){
     const route=planWorkRoute(actor,[spot],routing);
     actor.path=route?.route?.slice()||[];
    }else actor.path=[];
   }
   actor.spot=spot;
  }
  if(id==="gardener")tickLayanGesture(actor,clock);
  if(id==="medic"&&actor.treatment&&tickMedicTreatment(g,actor,clock,dt,routing))continue;
  if(id==="medic"||id==="scout")tickSpecialistGesture(actor,clock);
  const posed=id==="builder"&&actor.samerGesture||id==="gardener"&&actor.layanGesture||actor.specialistGesture;
  const pos=posed?null:actor.path?.[0];
  let gained=0;
  if(pos&&dt>0){
   const dx=pos.x-actor.x,dy=pos.y-actor.y,d=Math.hypot(dx,dy);
   if(d<2.1)actor.path.shift();
   else{
    const terminal=actor.spot?Math.hypot(actor.x-actor.spot.x,actor.y-actor.spot.y):d;
    const urgent=working&&((phase==="night"&&id==="guard")||terminal>120);
    const walk=working?51:39, desired=urgent&&terminal>17?Math.min(id==="scout"?88:80,walk+(terminal-17)*.85):walk;
    actor.motionSpeed=(actor.motionSpeed||walk)+(desired-(actor.motionSpeed||walk))*Math.min(1,dt*8);
    const step=Math.min(d,actor.motionSpeed*dt),x=actor.x,y=actor.y;
    moveBody(actor,dx/d*step,dy/d*step,routing);
    gained=Math.hypot(actor.x-x,actor.y-y);
    if(gained>.01){actor.dx=(actor.x-x)/gained;actor.dy=(actor.y-y)/gained;}
    else {actor.path=[];actor.refresh=clock;}
   }
  }
  if(dt>0)actor.moveSpeed=gained/dt;
  if(!gained&&dt>0)actor.motionSpeed=(actor.motionSpeed||0)*Math.max(0,1-dt*8);
  actor.willing=!!actor.spot&&Math.hypot(actor.x-actor.spot.x,actor.y-actor.spot.y)<7&&working;
  actor.action=(dt>0?gained>.015:actor.path?.length)?((actor.moveSpeed||0)>63?"run":"walk"):actor.willing?"work":status==="rest"||status==="idle"?"rest":"idle";
  if(!gained&&!posed)serveCrewRound(actor,clock);
  if(id==="builder")tickSamerGesture(g,actor,clock);
  if(id==="guard"){
   const posted=!!m.assigned&&!!actor.spot&&Math.hypot(actor.x-actor.spot.x,actor.y-actor.spot.y)<7;
   tickKarimaSignal(g,actor,clock,posted);
   if(posted&&!gained){actor.dx=0;actor.dy=1;}
  }else if(actor.willing&&actor.spot?.target){
   const q=actor.spot.target;
   const dx=q.x-actor.x,dy=q.y-actor.y;
   if(Math.hypot(dx,dy)>1){actor.dx=dx;actor.dy=dy;}
  }
  if(actor.bowPose)actor.bowPose.age+=dt;
  const bowDuty=!g.photoStudio&&dt>0&&phase==="night"&&canUseBow(g)&&save.armory.bowGuard===id&&status!=="rest"&&!actor.path?.length&&withinCamp(actor);
  if(!bowDuty)actor.bowCharge=null;
  else if(actor.bowCharge){
   const q=actor.bowCharge;q.age+=dt;
   if(!q.target.dead){
    const ang=Math.atan2(q.target.y-actor.y,q.target.x-actor.x);q.dx=Math.cos(ang);q.dy=Math.sin(ang);
    bowPoseAim(actor,q);
   }
   if(q.age>=BOW_RELEASE){
    if(!q.target.dead&&!bowLineBlocked(actor,q.target,solids(actor),shelterBowRing(g,actor))){
     newArrow(g,actor,q,{crew:true});
    }
    actor.bowCharge=null;
   }
  }else if(save.armory.arrows>0&&clock>=(actor.bowReady||0)){
   const ring=shelterBowRing(g,actor),near=solids(actor);
   const foe=crewNearest(g.zombies.filter(z=>!z.dead&&Math.hypot(z.x-actor.x,z.y-actor.y)<150&&!bowLineBlocked(actor,z,near,ring)),actor);
   if(foe){
    const ang=Math.atan2(foe.y-actor.y,foe.x-actor.x),dx=Math.cos(ang),dy=Math.sin(ang);
    actor.bowReady=clock+2.6;actor.bowCharge={age:0,target:foe,dx,dy};actor.bowPose={age:0};bowPoseAim(actor,actor.bowCharge);
   }
  }
  if(actor.meleePose){actor.meleePose.age+=dt;if(actor.meleePose.age>=AXE_DURATION)actor.meleePose=null;}
  if(!g.photoStudio&&dt>0&&id==="guard"&&actor.willing&&phase==="night"&&clock>=actor.guardAt-.24&&!actor.bowCharge){
   const foe=crewNearest(g.zombies.filter(z=>crewCanStrike(actor,z,obstacles)),actor);
   if(foe){
    const dx=foe.x-actor.x,dy=foe.y-actor.y;
    actor.meleePose={age:Math.max(0,AXE_CONTACT-Math.max(0,actor.guardAt-clock)),dx,dy};
   }
   if(clock>=actor.guardAt){actor.guardAt=clock+.9;if(foe)hurtZombie(foe,10,"axe");}
  }
 }
 const done=CREW.tick(crew,dt,id=>!!actors[id]?.willing&&!actors[id].away);
 for(const {id} of done)settleCrewTask(g,id,actors[id]);
 if(done.length)persist();
}
function crewBuildSupport(g,j){
 const a=g.crewActors?.builder,kind=j.target.kind;
 if(!a?.willing||a.away||CREW?.status(crewState(),"builder")!=="work"||kind==="rock"||kind==="tree"||Math.hypot(a.x-g.player.x,a.y-g.player.y)>78)return 1;
 return 1.18;
}
function drawCrewActor(p,time){
 ctx.save();
 ctx.fillStyle="#19171158";ctx.beginPath();ctx.ellipse(p.x+1,p.y+3,10,4.6,0,0,Math.PI*2);ctx.fill();
 const bow=window.LastShelterBowArt,b=p.bowPose,a=p.meleePose;
 const melee=window.LastShelterHumanAction,isKarima=p.id==="guard"&&p.karima!==false;
 const scale=p.id==="gardener"?(window.LastShelterLayanCombatArt?.scale??.58):isKarima?.54:.58;
 const shot=b&&b.age<bow?.duration&&bow.draw(ctx,p.id,p,{dx:b.dx,dy:b.dy,elapsed:b.age,heading:b.heading,scale});
 const guardAxe=!shot&&a&&isKarima&&window.LastShelterKarimaClassicCombat?.draw(ctx,"axe",p,{dx:a.dx,dy:a.dy,elapsed:a.age,duration:AXE_DURATION});
 if(!shot&&!guardAxe&&!(a&&melee?.draw(ctx,p.id,p,{dx:a.dx,dy:a.dy,elapsed:a.age,impact:AXE_CONTACT,total:AXE_DURATION,scale}))){
  const signal=isKarima&&p.karimaSignal,field=p.id==="gardener"&&p.layanGesture,special=p.specialistGesture;
  const gesture=special||field||(p.id==="builder"&&p.samerGesture);
  window.LastShelterCrewArt?.draw(ctx,p.id,p,{action:signal?"alert":gesture?gesture.action:p.action,dx:signal?signal.dx:special?special.dx:field?field.dx:p.dx,dy:signal?signal.dy:special?special.dy:p.dy,
   speed:p.moveSpeed,time,scale:.58,karima:isKarima,elapsed:signal?p.karimaSignalAge:special?p.specialistElapsed:field?p.layanElapsed:gesture?p.samerElapsed:undefined});
 }
 ctx.restore();
}

function farmUnlocked(){return !!FARM&&ringFinished(2)}
function progressiveFarm(){return !constructionSave&&!game?.crewTrial&&!game?.photoStudio;}
const farmVisible=()=>farmUnlocked()||!!FARM;
const farmLayout=()=>!farmUnlocked()?true:progressiveFarm()?"organized":"original-trial";
const farmPlots=()=>FARM.activePlots(farmerData(),farmLayout());
const farmExpansionStock=()=>({level:account(),wood:save.wood,stone:save.stone,energy:energy()});
function buildFarmPlot(id){
 if(!progressiveFarm()||!farmUnlocked()||!game?.paused||game.ended||game.phase!=="day"||game.work||game.farmGesture||!withinCamp(game.player))return false;
 const plan=FARM.nextPlot(farmerData());if(plan?.plot.id!==id)return false;
 const p=plan.plot;
 if(game.barricades.some(b=>b.hp>0&&Math.abs(b.x-p.x)<p.w/2+b.hw&&Math.abs(b.y-p.y)<p.h/2+b.hh)){
  toast(defenseText("أخلِ موقع الحقل من الحواجز أولًا","Clear barricades from the plot first"));return false;
 }
 const built=FARM.buildPlot(farmerData(),id,farmExpansionStock());if(!built)return false;
 save.wood-=built.wood;save.stone-=built.stone;save.energy-=built.energy;
 persist();playSfx("build",{gain:.55});showFarm(id);return true;
}
const farmerData=()=>save.farm??=FARM.read();
function farmHarvestSeedBonus(data,crop){
 const bonus=Math.max(0,Math.min(999-data.seeds[crop],perks("produce-store").harvestSeeds||0));
 data.seeds[crop]+=bonus;return bonus;
}
const countFarmSeconds=ms=>FARM.clock(ms);
let farmTicker=0;
function stopFarmTicker(){if(farmTicker){clearInterval(farmTicker);farmTicker=0}}
function farmNearby(g){
 return g?.phase==="day"&&!g.paused&&!g.ended&&!g.work&&!g.farmGesture&&!g.lab&&!g.fogRescue&&!g.fogArrival&&!g.defenseBriefing&&!g.photoStudio?.clean&&farmVisible()
  ?FARM.quickOffer(farmerData(),g.player,Date.now(),farmLayout()):null;
}
function refreshFarmNearby(g,cam,scale){
 const button=$("farmNearby");if(!button)return;
 const q=farmNearby(g);
 if(!q){button.hidden=true;return;}
 const x=(q.plot.x-cam.x)*scale,y=(q.plot.y-cam.y)*scale;
 if(x<0||y<0||x>canvas.clientWidth||y>canvas.clientHeight){button.hidden=true;return;}
 const names={plant:["زراعة","Plant"],prepare:["تهيئة الحقل","Prepare soil"],water:["سقي","Water"],harvest:["حصاد","Harvest"]};
 const label=defenseText(...names[q.action]);
 if(button.textContent!==label||button.dataset.plot!==q.plot.id){
  button.textContent=label;button.dataset.plot=q.plot.id;
  button.setAttribute("aria-label",label+" · "+defenseText("الحقل ","Field ")+q.plot.n);
 }
 button.style.left=Math.round(Math.max(68,Math.min(canvas.clientWidth-68,x)))+"px";
 button.style.top=Math.round(Math.max(25,Math.min(canvas.clientHeight-25,y-29*scale)))+"px";button.hidden=false;
}
function useFarmNearby(){
 const q=farmNearby(game),button=$("farmNearby");if(!q||q.plot.id!==button?.dataset.plot)return;
 button.hidden=true;
 if(q.action==="plant"){openFarm(q.plot,true);return;}
 if(!freezeForPanel())return;
 if(!farmAction(q.plot.id,q.action))resumeGame();
}
function openFarm(plot,quick=false){
 if(!farmVisible()||!game||game.ended||game.paused||game.work||game.farmGesture)return;
 if(plot&&!FARM.near(game.player,plot)){toast("اقترب من الحقل أولًا");return}
 if(freezeForPanel()){const b=$("farmNearby");if(b)b.hidden=true;showFarm(plot?.id,0,quick);}
}
function planFieldTilling(player,plot,obstacles){
 const span=plot.w*.28,y=plot.y+5;
 const stops=[-1,0,1].map((half)=>({x:plot.x+half*span,y,facing:half<=0?1:-1}));
 const orders=player.x>plot.x?[[2,1,0],[0,1,2]]:[[0,1,2],[2,1,0]];
 for(const order of orders){
  let from=player;const passes=[];
  for(const i of order){
   const stance=stops[i],path=planWorkRoute(from,[stance],obstacles);
   if(!path)break;
   passes.push({stance,route:path.route.slice(),mark:{x:stance.x,y:plot.y}});
   from={...player,x:stance.x,y:stance.y};
  }
  if(passes.length===3)return passes;
 }
 return null;
}
function farmAction(id,action,arg,autoWater=action==="plant"){
 if(!farmVisible()||!game?.paused||game.ended||game.work||game.farmGesture||game.phase!=="day")return false;
 const plot=farmPlots().find(p=>p.id===id),p=game.player;
 if(!plot||!FARM.near(p,plot))return false;
 const clip=FIELD_ACTIONS?.clips?.[action];
 if(clip){
  // Validate against a copy so nothing is consumed before the visible contact.
  if(!FARM.change(structuredClone(farmerData()),id,action,arg,Date.now(),farmBoosts()))return false;
  const harvest=action==="harvest",crop=harvest?FARM.view(farmerData(),id,Date.now()).crop:null;
  const goals=[-1,1].map(side=>({x:plot.x+side*(harvest?plot.w*.29:32),y:plot.y+(harvest?7:9)})).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
  const obstacles=solids(p);
  const passes=action==="prepare"?planFieldTilling(p,plot,obstacles):null;
  const path=action==="prepare"?(passes&&{goal:passes[0].stance,route:passes[0].route}):planWorkRoute(p,goals,obstacles);
  if(!path){toast(defenseText("لا يوجد ممر مفتوح إلى الحقل","No clear path to the field"));return false;}
  p.axeSwing=null;p.bowCharge=null;p.pendingArrow=null;p.bowPose=null;p.shotAt=undefined;
  game.farmGesture={id:action,arg,plot,elapsed:0,walkTime:0,route:path.route.slice(),onPlot:false,didApply:false,autoWater,facing:path.goal.x<plot.x?1:-1};
  if(crop){game.farmGesture.crop=crop;FIELD_ACTIONS.prepareCrop?.(crop);}
  if(passes)Object.assign(game.farmGesture,{tilling:true,passes,pass:0,worked:[],facing:passes[0].stance.facing});
  resumeGame();return true;
 }
 if(!applyFarmAction(id,action,arg))return false;
 showFarm(id);return true;
}
function tickFarmGesture(g,dt){
 const a=g.farmGesture,p=g.player,clip=FIELD_ACTIONS?.clips[a?.id];
 if(!a||!clip)return;
 if(g.ended||g.phase!=="day"||g.work||keys.attack||movementIntent().pace){
  g.farmGesture=null;return;
 }
 if(a.dust)a.dust.age+=dt;
 if(a.route.length){
  a.walkTime+=dt;
  if(a.walkTime>2.8){g.farmGesture=null;return;}
  const q=a.route[0],x=q.x-p.x,y=q.y-p.y,d=Math.hypot(x,y);
  if(d<.85){a.route.shift();return;}
  const step=Math.min(d,(a.tilling?100:140)*dt);
  p.dirX=x/d;p.dirY=y/d;moveBody(p,p.dirX*step,p.dirY*step);
  return;
 }
 a.onPlot=true;p.dirX=a.facing;p.dirY=0;a.elapsed=Math.min(clip.duration,a.elapsed+dt);
 if(a.tilling){
  const current=a.passes[a.pass];
  if(!a.didApply&&a.elapsed>=clip.contact){
   a.didApply=true;a.worked.push(current.mark);
   a.dust={x:Math.max(a.plot.x-a.plot.w*.42,Math.min(a.plot.x+a.plot.w*.42,p.x+a.facing*19)),y:p.y+7,age:0};
   playSfx("harvest",{gain:.22,rate:.89});
  }
  if(a.elapsed<clip.duration)return;
  const next=a.passes[++a.pass];
  if(next){
   Object.assign(a,{onPlot:false,elapsed:0,walkTime:0,didApply:false,route:next.route.slice(),facing:next.stance.facing});
  }else{
   if(FARM.near(p,a.plot))applyFarmAction(a.plot.id,"prepare",null);
   g.farmGesture=null;
  }
  return;
 }
 if(!a.didApply&&a.elapsed>=clip.contact){
  a.didApply=true;
  if(!FARM.near(p,a.plot)||!applyFarmAction(a.plot.id,a.id,a.arg)){g.farmGesture=null;return;}
 }
 if(a.elapsed>=clip.duration){
  if(a.autoWater&&FARM.followUp(a.id,FARM.view(farmerData(),a.plot.id,Date.now()).state,a.didApply)==="water"){
   a.id="water";a.arg=null;a.elapsed=0;a.didApply=false;a.autoWater=false;
  }else g.farmGesture=null;
 }
}
function applyFarmAction(id,action,arg){
 const result=FARM.change(farmerData(),id,action,arg,Date.now(),farmBoosts());
 if(!result)return false;
 if(action==="harvest"){
  const bonus=farmHarvestSeedBonus(farmerData(),result.crop.id);
  gain(4,0);playSfx("harvest",{gain:.65});toast(`حصدت ${result.quantity} × ${result.crop.name} · واستعدت ${bonus?"بذرتين":"بذرة"}`);
 }
 else if(action==="water"){
  const restored=Math.max(0,Math.min(100-energy(),perks("cistern").waterEnergyRestore||0));
  save.energy+=restored;playSfx("water_crop",{gain:.59});toast("رُوي الحقل، وبدأ النمو"+(restored?` · +${restored} طاقة`:""));
 }
 else if(action==="prepare"){playSfx("farmTill",{gain:.53});toast("جُهّزت التربة بالمعول · الحقل جاهز للزراعة")}
 else {playSfx("farmSow",{gain:.53});toast(game?.farmGesture?.autoWater?defenseText("زُرعت البذور · بدأ الناجي يستعد للسقي","Seeds planted · Watering next"):"زُرعت البذور · اسقِ الحقل ليبدأ النمو")}
 if(action==="harvest"||action==="water")missionEvent({type:action,amount:1});
 persist();return true;
}
function sheetScrollControls(id){
 return `<span class="sheet-scroll-controls" id="${id}-scroll" hidden>
  <button class="secondary" type="button" id="${id}-up" aria-label="تمرير القائمة لأعلى" aria-controls="${id}">↑</button>
  <button class="secondary" type="button" id="${id}-down" aria-label="تمرير القائمة لأسفل" aria-controls="${id}">↓</button>
 </span>`;
}
function attachPanelListScroll(area){
 const controls=$(area.id+"-scroll"),up=$(area.id+"-up"),down=$(area.id+"-down");
 const page=()=>Math.max(36,Math.floor(area.clientHeight*.78));
 const refresh=()=>{
  if(!area.isConnected)return;
  const bottom=area.scrollHeight-area.clientHeight;
  controls.hidden=bottom<2;up.disabled=area.scrollTop<1;down.disabled=area.scrollTop>=bottom-1;
 };
 up.onclick=()=>{area.scrollTop-=page();refresh();};
 down.onclick=()=>{area.scrollTop+=page();refresh();};
 area.addEventListener("scroll",refresh,{passive:true});
 area.addEventListener("keydown",e=>{
  const steps={ArrowUp:-38,ArrowDown:38,PageUp:-page(),PageDown:page(),Home:-Infinity,End:Infinity};
  if(e.altKey||e.ctrlKey||e.metaKey||!Object.hasOwn(steps,e.key))return;
  e.preventDefault();e.stopPropagation();
  area.scrollTop=Math.max(0,Math.min(area.scrollHeight,area.scrollTop+steps[e.key]));refresh();
 });
 // Images, font reflow and orientation changes can alter the scroll range.
 const observer=new ResizeObserver(refresh);
 observer.observe(area);
 for(const row of area.children||[])observer.observe(row);
 if(typeof MutationObserver==="function"){
  const detach=new MutationObserver(()=>{if(!area.isConnected){observer.disconnect();detach.disconnect();}});
  detach.observe($("modalContent"),{childList:true});
 }
 attachFarmScroll(area,true);refresh();
}
function attachFarmScroll(area,allowScreenVertical=false){
 if(!area)return;
 let gesture=null,suppressUntil=0;
 area.addEventListener("touchstart",e=>{
  if(!padRotation.matches||e.touches.length!==1)return;
  gesture={id:e.touches[0].identifier,x:e.touches[0].clientX,y:e.touches[0].clientY,scroll:area.scrollTop,drag:false};
 },{passive:true});
 area.addEventListener("touchmove",e=>{
  if(!gesture)return;
  const touch=Array.from(e.touches).find(t=>t.identifier===gesture.id);if(!touch)return;
  const along=touch.clientX-gesture.x,cross=touch.clientY-gesture.y;
  if(!gesture.drag){
   const screenVertical=allowScreenVertical&&Math.abs(cross)>Math.abs(along);
   if(screenVertical?Math.abs(cross)<8:Math.abs(along)<8||Math.abs(along)<Math.abs(cross))return;
   gesture.drag=screenVertical?"vertical":"rotated";
   // Clear selection without cancelling ordinary taps on a mission or a map pin.
   area.ownerDocument?.getSelection()?.removeAllRanges();
  }
  e.preventDefault();area.scrollTop=gesture.scroll+(gesture.drag==="vertical"?-cross:along);
 },{passive:false});
 const end=()=>{if(gesture?.drag)suppressUntil=Date.now()+350;gesture=null;};
 area.addEventListener("touchend",end,{passive:true});
 area.addEventListener("touchcancel",end,{passive:true});
 area.addEventListener("click",e=>{if(Date.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
}
const paintedSeedPackets=new Set(["tomato","cucumber","carrot","onion","potato","corn","wheat","peas","pepper","chili","eggplant","cabbage","cauliflower","lettuce","sunflower"]);
function farmSeedPicture(c){

 if(paintedSeedPackets.has(c.id))
  return `<span class="farm-seed-packet farm-seed-painted"><img src="assets/farm-packets/${c.id}.webp" alt="" draggable="false" loading="lazy"></span>`;
 // Crops not covered by the original atlas get a labeled tin with their own produce artwork.
 const colors=["#b65c3c","#8d9449","#a98145","#796957","#9a684f"];
 const ink=colors[(c.id.charCodeAt(0)+c.id.charCodeAt(c.id.length-1))%colors.length];
 return `<span class="farm-seed-packet farm-seed-tin" style="--seed-ink:${ink}"><img src="${FARM.harvestArt(c)}" alt="" draggable="false" loading="lazy"></span>`;
}
function showFarm(id,page=0,quick=false){
 if(!farmVisible()||!game?.paused)return;
 stopFarmTicker();
 const data=farmerData(),now=Date.now();
 const byRange=(a,b)=>Math.hypot(game.player.x-a.x,game.player.y-a.y)-Math.hypot(game.player.x-b.x,game.player.y-b.y);
 const plots=farmPlots(),plot=plots.find(p=>p.id===id)||[...plots].sort(byRange)[0];
 const current=FARM.view(data,plot.id,now);quick=quick&&current.state==="empty";
 const quantity=(current.crop?.yield||0)+farmBoosts().extraYield;
 const status={empty:"جاهز للزراعة",prep:"يحتاج تجهيز التربة",dry:"يحتاج إلى الري",grow:"ينمو",ready:"جاهز للحصاد"};
 const local=FARM.near(game.player,plot),canWork=local&&!game.work&&game.phase==="day";
 const fieldTabClock=(q,p)=>true?`<bdi data-field-clock="${p.id}" class="farm-tab-clock" ${q.state==="grow"?"":"hidden"}>${q.state==="grow"?countFarmSeconds(q.remaining):""}</bdi>`:"";
 const label=q=>q.crop?`${q.crop.name} · ${status[q.state]}`:status[q.state];
 const kitchen=level("restaurant");
 const pageSize=6,sorted=[...FARM.crops].sort((a,b)=>a.unlock-b.unlock),pages=Math.ceil(sorted.length/pageSize);
 const pageIndex=Math.max(0,Math.min(pages-1,Math.trunc(page)||0));
 const expansion=progressiveFarm()?FARM.nextPlot(data):null,stock=expansion?farmExpansionStock():null;
 const canExpand=expansion&&farmUnlocked()&&game.phase==="day"&&withinCamp(game.player)&&stock.level>=expansion.level&&stock.wood>=expansion.wood&&stock.stone>=expansion.stone&&stock.energy>=expansion.energy;
 const pageCrops=sorted.slice(pageSize*pageIndex,pageSize*(pageIndex+1));
 const choices=pageCrops.map(c=>{
  const locked=c.unlock>kitchen;
  return `<button id="sow-${c.id}" class="secondary farm-choice ${locked?"progress-locked":""}" type="button" ${canWork&&!locked&&data.seeds[c.id]>0?"":"disabled"}>${farmSeedPicture(c)}<span><b>${c.name}</b><small>${locked?`يتطلب مطعمًا مستوى ${c.unlock}`:`بذور: ${data.seeds[c.id]}`}</small></span></button>`;
 }).join("");
 showModal(`<div class="building-panel facility-sheet farm-sheet${" farm-packet-sheet"}" aria-labelledby="farmTitle">
  <header class="facility-header"><div><h2 class="facility-title" id="farmTitle">${quick?defenseText("اختر البذور","Choose seeds"):"حقول الملجأ"}</h2>${quick?"":"<p>ليان، عند تعيينها، تجهّز التربة وتعيد زراعة آخر محصول وتسقيه وتحصده نهارًا. نمو المحاصيل المسقية تلقائيًا أبطأ.</p>"}</div><b class="facility-level">الحقل ${plot.n} / ${plots.length}</b></header>
  <div class="bag-body farm-body" id="farmBody" tabindex="0" aria-label="محتوى الحقل القابل للتمرير">
   ${quick?"":`<nav class="farm-tabs" aria-label="اختيار الحقل">${plots.map(p=>{const q=FARM.view(data,p.id,now);return `<button id="farm-tab-${p.id}" type="button" class="secondary" aria-pressed="${p.id===plot.id}"><b>الحقل ${p.n}</b><small>${status[q.state]}</small>${fieldTabClock(q,p)}</button>`}).join("")}</nav>
   <div class="farm-preview"><div class="farm-illustration"><img src="${FARM.path("plot")}" alt="">${current.sprite?`<img class="farm-plant" src="${FARM.path(current.crop.id,current.sprite)}" alt="">`:""}</div><div><h3>${label(current)}</h3>
    ${current.state==="prep"?(data.trampled?.[plot.id]?"داس الزومبي المحصول. جهّز التربة بالمعول قبل الزراعة مجددًا.":"بعد الحصاد، جهّز التربة بالمعول قبل الزراعة مجددًا."):current.state==="dry"?"الري مرة واحدة يكفي.":current.state==="grow"?`المتبقي: <bdi id="farmClock">${countFarmSeconds(current.remaining)}</bdi>`:current.state==="ready"?`تحصل على ${quantity} وحدات و${perks("produce-store").harvestSeeds?"بذرتين":"بذرة"} لإعادة الزراعة.`:"اختر بذورًا لزراعتها في الحقل."}
    ${canWork?"":`<p class="farm-note">${game.phase==="night"?"الزراعة والري والحصاد في النهار فقط.":"تمشَّ نحو الحقول عند الجهة الجنوبية من الملجأ للعمل فيها."}</p>`}</div></div>`}
   ${!quick&&expansion?`<section class="farm-expand"><div><b>${defenseText("توسعة المزرعة","Expand the farm")}</b><small>${farmUnlocked()?"":defenseText("أكمل السور الخارجي أولًا · ","Finish the outer wall first · ")}${defenseText("مستوى الحساب ","Account level ")}${expansion.level} · ${expansion.wood} ${defenseText("خشب","wood")} · ${expansion.stone} ${defenseText("حجر","stone")} · ${expansion.energy} ${defenseText("طاقة","energy")}</small></div><button class="secondary" type="button" id="farmExpand" ${canExpand?"":"disabled"}>${defenseText("إنشاء حقل","Build field")}</button></section>`:""}
   ${current.state==="empty"?`<div class="farm-choices" aria-label="البذور">${choices}</div>`:""}
  </div>
  <footer class="facility-footer"><div class="building-actions">
   ${current.state==="empty"&&pages>1?`<nav class="farm-pager" aria-label="صفحات البذور"><button id="farmPrev" type="button" class="secondary" ${pageIndex===0?"disabled":""}>السابق</button><bdi aria-live="polite">${pageIndex+1} / ${pages}</bdi><button id="farmNext" type="button" class="secondary" ${pageIndex===pages-1?"disabled":""}>التالي</button></nav>`:""}
   ${current.state==="prep"?`<button type="button" class="primary" id="farmPrepare" ${canWork?"":"disabled"}><img class="ui-glyph" src="${FARM.hoeArt}" alt="" draggable="false"> تجهيز التربة بالمعول</button>`:""}
   ${current.state==="dry"?`<button type="button" class="primary" id="farmWater" ${canWork?"":"disabled"}>${glyph("water")} ري الحقل</button>`:""}
   ${current.state==="ready"?`<button type="button" class="primary" id="farmHarvest" ${canWork&&data.produce[current.crop.id]+quantity<=999?"":"disabled"}>${glyph("collect")} حصاد</button>`:""}
   <button type="button" class="secondary" id="farmClose">متابعة اللعب</button></div></footer>
 </div>`);
 if(!quick)plots.forEach(p=>{$("farm-tab-"+p.id).onclick=()=>{showFarm(p.id);$("farm-tab-"+p.id)?.focus?.()}});
 attachFarmScroll($("farmBody"));
 if(!quick&&expansion&&$("farmExpand"))$("farmExpand").onclick=()=>buildFarmPlot(expansion.plot.id);
 if(current.state==="empty"){
  for(const c of pageCrops)$("sow-"+c.id).onclick=()=>farmAction(plot.id,"plant",c.id);
  if(pages>1){
   $("farmPrev").onclick=()=>{showFarm(plot.id,pageIndex-1,quick);$("farmPrev")?.focus?.()};
   $("farmNext").onclick=()=>{showFarm(plot.id,pageIndex+1,quick);$("farmNext")?.focus?.()};
  }
 }
 if(current.state==="prep")$("farmPrepare").onclick=()=>farmAction(plot.id,"prepare");
 if(current.state==="dry")$("farmWater").onclick=()=>farmAction(plot.id,"water");
 if(current.state==="ready")$("farmHarvest").onclick=()=>farmAction(plot.id,"harvest");
 $("farmClose").onclick=resumeGame;
 if(true&&typeof setInterval==="function")farmTicker=setInterval(()=>{
  if(!$("farmBody")||!game?.paused){stopFarmTicker();return;}
  const t=Date.now(),q=FARM.stage(data.beds[plot.id],t);
  if(current.state==="grow"&&(q.state==="ready"||q.sprite!==current.sprite)){showFarm(plot.id,pageIndex);return;}
  const clock=$("farmClock");
  if(clock)clock.textContent=countFarmSeconds(q.remaining);
  if(true)for(const e of $("farmBody").querySelectorAll("[data-field-clock]")){
   const target=FARM.view(data,e.dataset.fieldClock,t);
   if(!e.hidden&&target.state==="ready"){showFarm(plot.id,pageIndex);return;}
   e.hidden=target.state!=="grow";if(!e.hidden)e.textContent=countFarmSeconds(target.remaining);
  }
 },500);
}

// Original HUD: a single on-demand task sheet replaces floating cards.
function piEquipmentIcon(id){return window.LastShelterPiSurvivorFrames?.icon?.(id);}
function updateOriginalLoadout(){
 if(!game)return;
 const rack=$("ownedTools");if(!rack?.querySelectorAll)return;
 const tools=availableTools(),equipped=equippedTool(),signature=tools.join(",")+"|"+equipped;
 if(rack.dataset.selection===signature)return;
 rack.dataset.selection=signature;
 rack.innerHTML=tools.map(id=>`<button class="mini" type="button" data-quick-tool="${id}" data-painted-icon="${piEquipmentIcon(id)?"legacy":paintedTool(id)}" aria-label="${worldText(PLAYER_TOOLS[id].name)}" title="${worldText(PLAYER_TOOLS[id].name)}" aria-pressed="${id===equipped}">${piEquipmentIcon(id)?`<img class="ui-glyph" src="${piEquipmentIcon(id)}" alt="" draggable="false">`:equipmentGlyph(id,PLAYER_TOOLS[id].icon)}</button>`).join("");
 for(const button of rack.querySelectorAll("[data-quick-tool]"))button.onclick=()=>{
  if(!game?.paused&&!game?.ended&&availableTools().includes(button.dataset.quickTool))setCombatMode(button.dataset.quickTool);
 };
}
const consoleEscape=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\u0022":"&quot;","'":"&#39;"})[c]);
function nearbyCards(){
 const actions=["nightBtn","worldMissionOffer","rebuildLive","missionInteract","towerAccess","fogCampaignOffer","farmNearby"];
 const field=$("fieldUpgrade");
 if(field&&!field.hidden)actions.push("fieldButton","repairBtn","rushWork");
 return actions.map(id=>({id,node:$(id)})).filter(x=>x.node&&(!x.node.hidden||x.id==="worldMissionOffer"&&missionOffer(game))&&String(x.node.textContent).trim());
}
function showWorldCards(){
 if(!game||game.paused||game.ended)return false;
 const cards=nearbyCards(),notes=["worldClock","tutorial","worldMission","fieldInfo"].map(id=>({id,node:$(id)}))
  .filter(x=>x.node&&!x.node.hidden&&(x.id!=="fieldInfo"||!$("fieldUpgrade").hidden)&&String(x.node.textContent).trim())
  .map(x=>consoleEscape(x.node.textContent.trim()));
 const g=game;
 if(!freezeForPanel())return false;
 showModal(`<section class="building-panel facility-sheet world-cards-sheet" aria-labelledby="worldCardsTitle">
 <header class="facility-header"><div><h2 id="worldCardsTitle">${defenseText("بطاقات اللعب","Gameplay cards")}</h2></div></header>
 <div class="bag-body"><div class="world-card-notes">${notes.map(t=>`<p dir="auto">${t}</p>`).join("")}</div>
 <div class="world-card-actions">${cards.map(({id,node})=>`<button class="secondary" type="button" id="fromCards-${id}" ${node.disabled?"disabled":""}>${consoleEscape(node.textContent.trim())}</button>`).join("")}</div>
 ${notes.length||cards.length?"":`<p>${defenseText("لا توجد بطاقات متاحة الآن.","No cards are available right now.")}</p>`}</div>
 <footer class="facility-footer"><button class="secondary" type="button" id="worldCardsClose">${defenseText("متابعة اللعب","Resume game")}</button></footer></section>`);
 $("worldCardsClose").onclick=resumeGame;
 for(const {id,node} of cards){$("fromCards-"+id).onclick=()=>{
  if(game!==g||!g.paused||node.disabled||node.hidden&&id!=="worldMissionOffer")return;
  resumeGame();
  if(id==="farmNearby"){useFarmNearby();return;}
  node.click();
 };}
 return true;
}
function setupOriginalConsole(){
 const screen=$("gameScreen"),dock=$("topSupplyDock"),lower=$("survivorDock");
 const zoom=$("worldZoom");
 if(screen&&lower&&zoom&&typeof ResizeObserver==="function"){
  const reflow=()=>{
   const w=lower.offsetWidth,h=lower.offsetHeight;
   let shift=0;
   if(w&&h&&zoom.offsetWidth&&lower.offsetTop<zoom.offsetTop+zoom.offsetHeight+3&&zoom.offsetTop<lower.offsetTop+h+3){
    // Offsets use the unrotated mobile layout; the zoom strip itself never moves.
    const left=lower.offsetLeft-w/2,right=left+w;
    const needed=zoom.offsetLeft+zoom.offsetWidth+9-left;
    shift=Math.ceil(Math.max(0,Math.min(needed,screen.clientWidth-102-right)));
   }
   const value=shift+"px";
   if(lower.style.getPropertyValue("--tool-zoom-clearance")!==value)lower.style.setProperty("--tool-zoom-clearance",value);
  };
  const observer=new ResizeObserver(reflow);
  for(const el of [screen,lower,zoom])observer.observe(el);
  window.addEventListener?.("orientationchange",()=>requestAnimationFrame(reflow),{passive:true});
 }
 const supply=screen?.querySelector?.(".quick-resources"),healButton=$("healBtn"),medCount=$("med");
 if(screen&&typeof Image==="function"){
  const art=new Image();
  art.onload=()=>screen.classList?.add("supply-art-ready");
  art.src="assets/ui/painted-hud/supplies-atlas.webp";
 }
 // Move the existing heal action and stock counter. Keep the same click/key logic.
 const oldMedRow=medCount?.closest?.(".resource-glyph");
 if(healButton?.appendChild&&oldMedRow&&lower?.appendChild){
  lower.appendChild(healButton);
  healButton.setAttribute("aria-label",defenseText("استخدم إسعافًا","Use first aid"));
  healButton.setAttribute("title",defenseText("علاج سريع","Quick heal"));
  healButton.classList?.add("quick-heal");
  const mark=document.createElement("i");mark.className="supply-painted-icon";mark.dataset.supplyArt="aid";mark.setAttribute("aria-hidden","true");
  healButton.appendChild(mark);healButton.appendChild(medCount);oldMedRow.remove();
 }
 if(dock?.appendChild&&supply?.querySelectorAll){
  dock.appendChild(supply);
  if(COINS){
   const coins=document.createElement("span");coins.className="resource-glyph";
   coins.title="عملات الملجأ";
   coins.innerHTML='<img class="ui-glyph" src="assets/ui/supply-bronze/coin.svg" alt="" draggable="false"><b id="supplyCoinCount">'+wallet()+'</b>';
   supply.appendChild(coins);
  }
  const icons={energy:"energy",wood:"wood",stone:"stone",scrap:"scrap",med:"med",supplyCoinCount:"coin"};
  const labels={energy:"الطاقة",wood:"الخشب",stone:"الحجر",scrap:"الخردة",med:"الإسعاف"};
  for(const row of supply.querySelectorAll(".resource-glyph")){
   const stat=row.querySelector("b")?.id;if(!stat||!icons[stat])continue;
   const icon=row.querySelector("img");if(icon)icon.src="assets/ui/supply-bronze/"+icons[stat]+".svg";
   row.dataset.resource=icons[stat];
   const mark=document.createElement("i");mark.className="supply-painted-icon";
   mark.dataset.supplyArt=icons[stat];mark.setAttribute("aria-hidden","true");row.appendChild(mark);
   const btn=document.createElement("button");btn.className="resource-plus";btn.type="button";btn.textContent="+";
   const coin=stat==="supplyCoinCount";
   btn.setAttribute("aria-label",coin?defenseText("التموين بعملات الملجأ","Supply with shelter coins"):defenseText("تموين "+labels[stat],"Shop for "+stat));
   btn.onclick=()=>{
    if(!game||game.paused||game.lab||game.ended)return;
    if(coin){openCoinSupplyMarket();return;}
    if(game.phase!=="day"||!withinCamp(game.player)){
     toast(defenseText("التموين متاح داخل الملجأ نهارًا.","Supplies are available inside the shelter by day."));return;
    }
    openCoinSupplyMarket({item:stat==="energy"?null:stat,shelf:stat==="energy"?"طعام":stat==="med"?"رحلات":"مواد"});
   };
   row.appendChild(btn);
  }
 }
 const health=$("health")?.closest?.(".status-glyph");
 if(health&&lower?.appendChild)lower.appendChild(health);
 const kills=$("kills")?.closest?.(".status-glyph");
 if(kills&&lower?.appendChild){kills.classList?.add("survivor-kills");lower.appendChild(kills);}
 if($("sideCards"))$("sideCards").onclick=showWorldCards;
}
function freezeForPanel(){
 if(!game||game.ended||game.paused)return false;
 game.paused=true;game.carFX?.sfx?.stop();window.LastShelterGameAudio?.stop();keys={};cancelAnimationFrame(raf);persist();return true;
}
const workshopRecipes=Object.freeze({
 ...(HUNT?{
  bow:{from:"save",needs:{wood:HUNT.woodCost},energy:4,produces:"bow",quantity:1,icon:"bow",label:"صنع قوس الصيد",success:"صنعت قوس الصيد وجهّزته · +8 سهام",archery:true},
  arrows:{from:"save",needs:{wood:HUNT.arrowCost},energy:2,produces:"arrows",quantity:HUNT.arrowsPerBatch,icon:"arrow",label:"صنع السهام",success:"صنعت 8 سهام",archery:true},
 }:{}),
 aid:{from:"forage",needs:{herb:3,cloth:1},energy:3,produces:"med",quantity:1,icon:"med",label:"صنع إسعاف",success:"صنعت حقيبة إسعاف"},
 salvage:{from:"forage",needs:{parts:2},energy:2,produces:"scrap",quantity:3,icon:"scrap",label:"تفكيك قطع الغيار",success:"فكّكت قطع الغيار"},
 ...(LOOT?{
  fabric:{from:"forage",needs:{cotton:2},energy:2,produces:"cloth",quantity:1,icon:"forage-cloth",label:"صنع قماش",success:"صنعت قطعة قماش"},
  wiring:{from:"forage",needs:{wire:1,gear:1},energy:3,produces:"scrap",quantity:6,icon:"scrap",label:"تفكيك المعدن",success:"فكّكت المعدن"},
  rubble:{from:"forage",needs:{brick:3},energy:3,produces:"stone",quantity:6,icon:"stone",label:"تكسير الطوب",success:"حوّلت الطوب إلى حجر بناء"},
 }:{}),
 "crop-fabric":{from:"produce",needs:{cotton:2},energy:2,produces:"cloth",quantity:1,icon:"forage-cloth",label:"صنع قماش من القطن المحصود",success:"صنعت قطعة قماش"},
 "crop-aid":{from:"produce",needs:{aloe:2,"forage:cloth":1},energy:3,produces:"med",quantity:1,icon:"med",label:"صنع إسعاف من الألوفيرا",success:"صنعت حقيبة إسعاف"}
});
const workshopResourceNames={wood:"خشب",scrap:"خردة",stone:"حجر",med:"حقائب إسعاف",bow:"قوس الصيد",arrows:"سهام"};
const workshopIngredients=r=>Object.entries(r.needs).map(([id,qty])=>id.startsWith("forage:")
 ?{from:"forage",id:id.slice(7),qty}:{from:r.from,id,qty});
const workshopStock=from=>from==="forage"?save.forage:from==="produce"?farmerData().produce:save;
function workshopAvailable(){
 if(!game?.paused||game.ended||game.lab||game.work||game.driving||game.towerRide||!level("bench")||!allowedFacility("bench"))return false;
 const f=facilities().find(x=>x.id==="bench");
 return !!f&&interactionDistance(f)<=55;
}
function workshopVisible(r){
 return (!r.archery||huntEnabled())&&(r.from!=="produce"||farmUnlocked());
}
function workshopYield(r){
 // Cultivated substitutes keep their original output; wild inputs retain workshop bonuses.
 if(r.from!=="forage")return r.quantity;
 const fx=perks("bench");
 const bonus=["scrap","stone"].includes(r.produces)?benchBonus(level("bench"))+(fx.craftMaterial||0):r.produces==="cloth"?fx.craftCloth||0:r.produces==="med"?fx.craftMed||0:0;
 return r.quantity+bonus;
}
function workshopBlock(r){
 const a=save.armory;
 if(r.produces==="bow"&&a.bow)return "القوس موجود في الحقيبة.";
 if(r.produces==="arrows"&&!a.bow)return "اصنع قوس الصيد أولًا.";
 const qty=workshopYield(r);
 if((r.archery&&a.arrows+(r.produces==="bow"?HUNT.arrowsPerBatch:qty)>ARMORY_AMMO_CAP)||
    (Object.hasOwn(FORAGE_TYPES,r.produces)&&save.forage[r.produces]+qty>999_999))return "الحقيبة ممتلئة لهذا الصنف.";
 if(workshopIngredients(r).some(({from,id,qty})=>(workshopStock(from)[id]||0)<qty))return "الموارد غير كافية.";
 if(energy()<r.energy)return "الطاقة غير كافية";
 if(!prepBudget({w:r.from==="save"?(r.needs.wood||0):0,e:r.energy}))return "احتفظ بالخشب والطاقة لإكمال السور";
 return "";
}
function craftWorkshop(id){
 if(!workshopAvailable()||!Object.hasOwn(workshopRecipes,id))return false;
 const r=workshopRecipes[id];
 if(!workshopVisible(r)||workshopBlock(r))return false;
 const qty=workshopYield(r);
 for(const part of workshopIngredients(r))workshopStock(part.from)[part.id]-=part.qty;
 save.energy-=r.energy;
 if(r.archery){
  save.armory.arrows+=r.produces==="bow"?HUNT.arrowsPerBatch:qty;
  if(r.produces==="bow"){save.armory.bow=true;setCombatMode("bow");}
  else refreshWeaponHud();
 }else if(Object.hasOwn(FORAGE_TYPES,r.produces))save.forage[r.produces]+=qty;
 else save[r.produces]+=qty;
 // Every completed recipe counts for the workshop mission, including bow and arrows.
 missionEvent({type:"craft",facility:"bench",amount:1});
 persist();refreshHud();playSfx("eventCraft",{gain:.69});toast(r.success);
 return true;
}
function showWorkshop(){
 if(!workshopAvailable())return;
 const prior=$("workshopBody")?.scrollTop||0;
 const rows=Object.entries(workshopRecipes).filter(([,r])=>workshopVisible(r)).map(([id,r])=>{
  const inputs=workshopIngredients(r).map(({from,id,qty})=>{
   const name=from==="forage"?FORAGE_TYPES[id].label:from==="produce"?FARM.crops.find(c=>c.id===id).name:workshopResourceNames[id];
   return `<span>${name} <bdi>${workshopStock(from)[id]||0} / ${qty}</bdi></span>`;
  }).join(" · ");
  const output=workshopResourceNames[r.produces]||FORAGE_TYPES[r.produces]?.label;
  const blocked=workshopBlock(r);
  return `<li>${glyph(r.icon)}<div><b>${r.label}</b><small>${inputs}</small>
   <div class="building-cost">${costBadge("energy",r.energy,"طاقة")} ${costBadge(r.icon,workshopYield(r),output)}${r.produces==="bow"?costBadge("arrow",HUNT.arrowsPerBatch,"سهام"):""}</div>
   ${blocked?`<small class="building-note">${blocked}</small>`:""}</div>
   <button class="secondary" id="workshopRecipe-${id}" type="button" aria-label="${r.label}" ${blocked?"disabled":""}>نفّذ الوصفة</button></li>`;
 }).join("");
 showModal(`<div class="building-panel facility-sheet kitchen-sheet" aria-labelledby="workshopTitle">
  <header class="facility-header"><div><h2 id="workshopTitle" class="facility-title">${glyph("bench")} وصفات ورشة العمل</h2>
  <p>كل وصفة تستهلك الموارد والطاقة الموضّحتين.</p></div><b class="facility-level">طاقة <bdi>${energy()}</bdi></b></header>
  <div class="bag-body" id="workshopBody"><ul class="bag-list kitchen-list workshop-recipe-list">${rows}</ul></div>
  <footer class="facility-footer"><div class="building-actions">
    <button class="secondary" type="button" id="workshopBack">${glyph("backpack")} الحقيبة</button>
    <button class="primary" type="button" id="workshopClose">${glyph("play")} متابعة اللعب</button></div></footer>
 </div>`);
 const area=$("workshopBody");area.scrollTop=prior;attachFarmScroll(area,true);
 $("workshopBack").onclick=showBackpack;
 $("workshopClose").onclick=resumeGame;
 for(const id of Object.keys(workshopRecipes)){
  const button=$("workshopRecipe-"+id);
  if(button)button.onclick=()=>{
   if($("workshopRecipe-"+id)!==button||button.disabled||!craftWorkshop(id))return;
   showWorkshop();
   const current=$("workshopRecipe-"+id);
   (current?.disabled?$("workshopClose"):current)?.focus?.();
  };
 }
}
function fieldGuideAvailable(){return !!(ROSTER?.allEntries&&WORLD&&game&&!game.lab&&!game.buildTrial)}
function fieldGuideEntries(group,night=save.night){
 if(group==="wildlife")return [
  {id:"deer",name:"غزال الغابة",description:"يرفع رأسه قبل أن يهرب. اتبع آثار الحوافر الحديثة، واصطده بالقوس نهارًا لتحصل على لحم للمطعم."},
  ...(HUNT?[{id:"bear",name:"دبّ التلال",description:"اصنع القوس في ورشة العمل، ثم ابدأ مهمة صيد الدب من الحقيبة وواجهه نهارًا."}]:[])
 ];
 const base=[
  {id:"walker",name:"الزومبي المتجوّل",description:"الجري يجذب زومبي النهار إلى مكان خطواتك. علامة «؟» تعني أنه سمعك ولم يرك بعد."},
  {id:"runner",name:"زومبي سريع",description:"يلحق بك أسرع من الزومبي المتجوّل، لكنه أقل متانة.",legacy:true},
  {id:"tank",name:"زومبي ضخم",description:"حركته بطيئة، لكنه يتحمّل ضربات أكثر من الزومبي السريع.",legacy:true}
 ];
 const active=new Set(ROSTER.nightTypes(night));
 return [...base,...ROSTER.allEntries].filter(p=>active.has(p.id));
}
function showFieldGuide(group="wildlife"){
 if(!fieldGuideAvailable()||!game.paused)return;
 if(group!=="zombies")group="wildlife";
 const tabs=[["wildlife","حيوانات"],["zombies","أنواع الزومبي"]];
 const entries=fieldGuideEntries(group);
 const artwork=p=>p.id==="deer"?'field-art--deer':p.id==="bear"?'field-art--bear':p.legacy?'field-art--legacy':'field-art--zombie';
 const image=p=>group==="zombies"?` style="background-image:url('${window.LastShelterZombieArt?.preview?.(p.id)||'assets/zombies/walker-full.webp'}')"`:"";
 showModal(`<section class="building-panel facility-sheet field-guide" aria-labelledby="fieldGuideTitle">
  <header class="facility-header"><div><h2 class="facility-title" id="fieldGuideTitle">${glyph("book")} دليل الميدان</h2><p>حيوانات الخريطة وأنواع غارات الليل حسب تقدّمك</p></div></header>
  <div class="bag-body" id="fieldGuideBody" tabindex="0">
   <nav class="loot-tabs" aria-label="أقسام الدليل">${tabs.map(([id,label])=>`<button id="fieldTab-${id}" type="button" class="secondary" aria-pressed="${group===id}">${label}</button>`).join("")}</nav>
   <ul class="field-list">${entries.map(p=>`<li data-field-entry="${p.id}"><div class="field-art ${artwork(p)}" aria-hidden="true"${image(p)}></div><div><b>${p.name}</b><p>${p.description}</p></div></li>`).join("")}</ul>
  </div>
  <footer class="facility-footer"><div class="building-actions"><button class="secondary" type="button" id="fieldGuideBack">${glyph("backpack")} العودة للحقيبة</button><button class="primary" type="button" id="fieldGuideClose">متابعة اللعب</button></div></footer>
 </section>`);
 attachFarmScroll($("fieldGuideBody"),true);
 for(const [id] of tabs)$("fieldTab-"+id).onclick=()=>{showFieldGuide(id);$("fieldTab-"+id)?.focus()};
 $("fieldGuideBack").onclick=()=>{showBackpack();$("bagFieldGuide")?.focus()};
 $("fieldGuideClose").onclick=resumeGame;
}
function showLootGuide(group="supplies"){
 if(!LOOT||!game?.paused)return;
 const active=new Set(["wood","scrap","stone","med",...WORLD_CACHES.map(([,kind])=>kind),...Object.keys(FORAGE_TYPES)]);
 const list=LOOT.items.filter(p=>p.group===group);
 showModal(`<div class="building-panel facility-sheet loot-guide" aria-labelledby="lootGuideTitle">
  <header class="facility-header"><div><h2 class="facility-title" id="lootGuideTitle">${glyph("book")} دليل الملتقطات</h2><p>صور الموارد والعتاد، وما يمكن العثور عليه الآن</p></div><b class="facility-level">${LOOT.items.length} عنصرًا</b></header>
  <div class="bag-body">
   <nav class="loot-tabs" aria-label="أقسام الدليل">${Object.entries(LOOT.groups).map(([id,label])=>`<button id="lootTab-${id}" type="button" class="secondary" aria-pressed="${group===id}">${label}</button>`).join("")}</nav>
   <ul class="loot-list">${list.map(p=>`<li><img src="${lootAsset(p.id,"icon")}" loading="lazy" alt=""><b>${p.label}</b><small>${active.has(p.id)?"متاح في اللعب":p.id.startsWith("ammo")?"المتجر فقط":"ضمن الأصول · ليس على الخريطة بعد"}</small></li>`).join("")}</ul>
  </div>
  <footer class="facility-footer"><div class="building-actions"><button class="primary" id="lootGuideBack">${glyph("backpack")} العودة للحقيبة</button></div></footer>
 </div>`);
 $("lootGuideBack").onclick=showBackpack;
 for(const id of Object.keys(LOOT.groups))$("lootTab-"+id).onclick=()=>{showLootGuide(id);$("lootTab-"+id)?.focus()};
}
const mealEnergy=r=>r.energy+(perks("restaurant").mealEnergy||0);
const dishImage=r=>DISHES?.byRecipe(r.id)||FARM?.harvestArt(FARM.crops.find(c=>c.id===Object.keys(r.ingredients)[0]));
const mealPicture=r=>`<img class="dish-thumb" src="${r.icon?glyphPath(r.icon):dishImage(r)}" loading="lazy" decoding="async" alt="">`;
const mealsData=()=>save.meals??=KITCHEN.read();
function cookMeal(f,id){
 if(!allowedFacility("restaurant")||!KITCHEN||!farmUnlocked()||!game?.paused||game.ended||game.work||game.phase!=="day"||interactionDistance(f)>55)return false;
 const stew=HUNT&&id===HUNT.meal.id;
 if(stew){
  const h=huntData();
  if(!huntEnabled()||level("restaurant")<1||h.meat<1||h.stew>=999)return false;
  h.meat--;h.stew++;
 }else if(!KITCHEN.cook(id,farmerData().produce,mealsData(),level("restaurant")))return false;
 persist();playSfx("cook",{gain:.67});showKitchen(f);toast(`أُضيفت ${stew?HUNT.meal.name:KITCHEN.get(id).name} إلى الحقيبة`);missionEvent({type:"cook",amount:1});return true;
}
function showKitchen(f){
 if(!KITCHEN||!farmUnlocked()||!level("restaurant")||!game?.paused||game.ended)return;
 const l=level("restaurant"),data=farmerData(),meals=mealsData(),near=interactionDistance(f)<=55,day=game.phase==="day";
 const stewRow=huntEnabled()?`<li>${mealPicture(HUNT.meal)}<div><b>${HUNT.meal.name}</b><small>لحم الصيد ${huntData().meat} / 1 · من صيد الغزال أو الدب</small></div><button id="cook-bear-stew" type="button" class="secondary" ${day&&near&&huntData().meat>0&&huntData().stew<999?"":"disabled"}>اطبخ · +${mealEnergy(HUNT.meal)} طاقة</button></li>`:"";
 const rows=stewRow+KITCHEN.recipes.map(r=>{
  const ingredients=Object.entries(r.ingredients),locked=l<r.unlock,canCook=day&&near&&KITCHEN.available(r,data.produce,meals,l);
  const ing=ingredients.map(([id,n])=>`${FARM.crops.find(c=>c.id===id).name} ${data.produce[id]} / ${n}`).join(" · ");
  return `<li class="${locked?"progress-locked":""}">${mealPicture(r)}<div><b>${r.name}</b><small>${locked?`يفتح في المستوى ${r.unlock}`:ing}</small></div><button id="cook-${r.id}" type="button" class="secondary" ${canCook?"":"disabled"}>اطبخ · +${mealEnergy(r)} طاقة</button></li>`;
 }).join("");
 showModal(`<div class="building-panel facility-sheet kitchen-sheet" aria-labelledby="kitchenTitle">
 <header class="facility-header"><div><h2 class="facility-title" id="kitchenTitle">${glyph("restaurant")} مطعم الملجأ</h2><p>${!day?"الطبخ متاح نهارًا فقط.":!near?"اقترب من المطعم لتبدأ الطبخ.":"الطبخ يستهلك المحاصيل. تناول الوجبة من الحقيبة لاستعادة الطاقة."}</p></div><b class="facility-level">المستوى <bdi>${l} / 20</bdi></b></header>
 <div class="bag-body"><ul class="bag-list kitchen-list">${rows}</ul></div>
 <footer class="facility-footer"><div class="building-actions">${DISHES?`<button type="button" class="secondary" id="kitchenGallery">صور الأطباق</button>`:""}<button type="button" class="secondary" id="kitchenBag">${glyph("backpack")} الحقيبة</button><button type="button" class="primary" id="kitchenClose">متابعة اللعب</button></div></footer></div>`);
 $("kitchenClose").onclick=resumeGame;$("kitchenBag").onclick=showBackpack;
 if(DISHES)$("kitchenGallery").onclick=()=>showDishGallery(f);
 for(const r of KITCHEN.recipes)$("cook-"+r.id).onclick=()=>cookMeal(f,r.id);
 if(huntEnabled())$("cook-bear-stew").onclick=()=>cookMeal(f,HUNT.meal.id);
}
function showDishGallery(f){
 if(!DISHES||!game?.paused||game.ended||!level("restaurant"))return;
 showModal(`<div class="building-panel facility-sheet kitchen-sheet dish-gallery" aria-labelledby="galleryTitle">
 <header class="facility-header"><div><h2 class="facility-title" id="galleryTitle">${glyph("restaurant")} صور الأطباق</h2><p>للطبخ اختر وصفة من القائمة. صور أطباق لحم الغزال للعرض فقط حاليًا.</p></div><b class="facility-level"><bdi>${DISHES.tiles.length}</bdi> صورة</b></header>
 <div class="bag-body"><ul class="dish-gallery-grid">${DISHES.tiles.map(t=>`<li><img src="${t.src}" loading="lazy" decoding="async" alt=""><b>${t.name}</b></li>`).join("")}</ul></div>
 <footer class="facility-footer"><div class="building-actions"><button type="button" class="primary" id="dishGalleryBack">العودة لقائمة الطبخ</button></div></footer></div>`);
 $("dishGalleryBack").onclick=()=>{showKitchen(f);$("kitchenGallery")?.focus()};
}
function eatMeal(id){
 if(!KITCHEN||!game?.paused||game.ended)return false;
 const before=energy(),stew=HUNT&&id===HUNT.meal.id;
 let base;
 if(stew){
  const h=huntData();if(!huntEnabled()||!h.stew||before>=100)return false;
  h.stew--;base=HUNT.meal.energy;
 }else base=KITCHEN.eat(id,mealsData(),before);
 if(!base)return false;
 const restored=Math.min(100-before,base+(perks("restaurant").mealEnergy||0));
 save.energy+=restored;playSfx("eventEat",{gain:.65});persist();refreshHud();showBackpack();toast(`استعدت ${restored} طاقة`);missionEvent({type:"eat",amount:1});return true;
}

const OLD_BAG_TYPES=new Set(["herb","cloth","parts"]);
function showBackpack(){
 if(!game)return;
 const h=huntEnabled()?huntData():null,a=save.armory;
 const cooked=KITCHEN?[...KITCHEN.recipes.filter(r=>mealsData()[r.id]>0),...(h?.stew?[HUNT.meal]:[])]:[];
 const crewOpts=h&&a.bow&&CREW?Object.keys(crewState().members).map(id=>[id,window.LastShelterCrewNames?.name(id,"ar")??CREW.role(id)?.name??id]):[];
 const archery=h?`<section class="bag-hunt" aria-labelledby="huntBagTitle">
  <h3 id="huntBagTitle">صيد الدب الشرس</h3>
  <p>${h.done?"اكتملت المهمة. اطبخ لحم الصيد في مطعم الملجأ.":a.bow?"حدّد الكهف على الخريطة وواجه الدب نهارًا.":"اصنع قوس الصيد في ورشة العمل لتحصل على 8 سهام وتفتح مهمة الصيد."}</p>
  <div class="building-actions">
  ${a.bow&&!h.done?`<button class="primary" id="huntTrack" type="button">${h.started?"تتبّع كهف الدب":"ابدأ مهمة الصيد"}</button>`:""}
  </div>
  ${crewOpts.length?`<label for="huntCrewBow">دعم الدفاع بالقوس ليلًا · يستخدم سهام الحقيبة</label>
   <select id="huntCrewBow"><option value="">بلا دعم بالقوس</option>${crewOpts.map(([id,n])=>`<option value="${id}" ${a.bowGuard===id?"selected":""}>${n}</option>`).join("")}</select>`:""}
 </section>`:"";
 const pouch=SKILLS?.pouch(save.fieldPouch,skillRank("carry"));
 const pouchCount=pouch?pouch.wood+pouch.scrap+pouch.stone:0;
 const items=[["wood","خشب",save.wood,"لبناء السور والمنشآت"],["scrap","خردة",save.scrap,"للبناء والترقيات"],
  ["stone","حجر",save.stone,"لتدعيم قطع السور"],["med","حقائب إسعاف",save.med,"لاستعادة صحة الشخصية"],
  ["energy","طاقة",energy(),"للجمع والبناء والترقية"],
  ...[["axe","الفأس",1,equippedTool()==="axe"?"مجهّز الآن · هجوم قريب":"متاح في حلقة تبديل العتاد"],
   ...FIREARMS.filter(ownsFirearm).map(id=>[PLAYER_TOOLS[id].icon,PLAYER_TOOLS[id].name,1,equippedTool()===id?"مجهّز الآن":"متاح في حلقة تبديل العتاد"]),
   ...(save.armory.ammo>0||FIREARMS.some(ownsFirearm)?[["ammo","ذخيرة",weaponsUnlockedForTest()?"∞":save.armory.ammo,"تُستخدم مع المسدس والبندقية"]]:[])],
  ...(h?[...(a.bow?[["bow","قوس الصيد",1,equippedTool()==="bow"?"مجهّز الآن":"متاح بالتبديل أو زر X"],["arrow","سهام",a.arrows,"ذخيرة القوس فقط"]]:[]),
   ...(h.meat?[["meat","لحم صيد",h.meat,"يُطبخ في مطعم الملجأ"]]:[])]:[]),
  ...Object.entries(FORAGE_TYPES).filter(([id])=>OLD_BAG_TYPES.has(id)||save.forage[id]>0).map(([id,f])=>["forage-"+id,f.label,save.forage[id],f.note]),
  ...(farmUnlocked()?FARM.crops.filter(c=>farmerData().produce[c.id]>0).map(c=>[FARM.harvestArt(c),c.name,farmerData().produce[c.id],"من حصاد حقول الملجأ"]):[])];
 showModal(`<div class="building-panel facility-sheet backpack-sheet" aria-labelledby="backpackTitle">
  <header class="facility-header"><div><h2 class="facility-title" id="backpackTitle">${glyph("backpack")} حقيبة الناجي</h2><p>الموارد المتاحة في ملجئك الآن. التصنيع من ورشة العمل فقط.</p></div><b class="facility-level">الجرد</b></header>
  <div class="bag-body">${vehicleEnabled()?vehicleBagCard():""}${archery}${SKILLS&&skillRank("carry")?`<p>جراب الحمل · <bdi>${pouchCount} / ${SKILLS.carryLimit(skillRank("carry"))}</bdi></p>`:""}<ul class="bag-list">${items.map(([ico,label,n,note])=>`<li>${ico.startsWith("assets/")?`<img class="ui-glyph" src="${ico}" alt="" draggable="false">`:equipmentGlyph(ico)}<div><b>${label}</b><small>${note}</small></div><bdi>${n}</bdi></li>`).join("")}</ul>
   ${cooked.length?`<h3 class="kitchen-bag-title">وجبات مطبوخة</h3><ul class="bag-list kitchen-list">${cooked.map(r=>`<li>${mealPicture(r)}<div><b>${r.name} · ${r===HUNT?.meal?h.stew:mealsData()[r.id]}</b><small>يعيد حتى ${mealEnergy(r)} طاقة</small></div><button type="button" class="secondary" id="eat-${r.id}" ${energy()>=100?"disabled":""}>تناول</button></li>`).join("")}</ul>`:""}
  </div>
  <footer class="facility-footer"><div class="building-actions">
   ${fieldGuideAvailable()?`<button class="secondary" type="button" id="bagFieldGuide">${glyph("book")} دليل الميدان</button>`:""}
   ${LOOT?`<button class="secondary" id="bagGuide">${glyph("book")} دليل الملتقطات</button>`:""}
   <button class="secondary" id="bagShop">${glyph("warehouse")} متجر الملجأ</button>
   <button class="primary" id="bagClose">${glyph("play")} متابعة اللعب</button>
  </div></footer>
 </div>`);
 if(vehicleEnabled()&&vehicleMissionAvailable()&&$("bagVehicleOpen"))$("bagVehicleOpen").onclick=showVehicle;
 for(const r of cooked)$("eat-"+r.id).onclick=()=>eatMeal(r.id);
 if(h&&a.bow){
   if(!h.done)$("huntTrack").onclick=trackBear;
   if(crewOpts.length)$("huntCrewBow").onchange=e=>{
    if(!crewOpts.some(([id])=>id===e.target.value)&&e.target.value!=="")return;
    if(game.crewActors?.[a.bowGuard])game.crewActors[a.bowGuard].bowCharge=null;
    a.bowGuard=e.target.value;if(a.bowGuard)window.LastShelterBowArt?.preload?.(a.bowGuard);
    persist();
   };
 }
 if(fieldGuideAvailable())$("bagFieldGuide").onclick=()=>showFieldGuide();
 if(LOOT)$("bagGuide").onclick=()=>showLootGuide();
 $("bagShop").onclick=()=>openPiShop("bag");
 $("bagClose").onclick=resumeGame;
}
function rebuildAllowed(){
 return !!(REBUILD&&storyAllowed()&&storyData().stage==="done");
}
function openRebuild(){
 if(rebuildAllowed()&&!game.work&&freezeForPanel())showRebuild();
}
function canStageWallReserve(state){
 if(state.phase!=="preparing"||REBUILD.targets(state.round).task.id!=="walls"||state.progress>=REBUILD.targets(state.round).work)return false;
 return !game.wallSites.some(site=>{
  if(state.marks.includes(site.id))return false;
  const b=game.barricades.find(w=>w.site===site.id&&w.hp>0);
  return !b||b.hp<wallHP(b)||!b.gate&&!b.reinforced;
 });
}
function showRebuild(from=""){
 if(!rebuildAllowed()||!game.paused)return;
 const state=REBUILD.read(save.reconstruction),plan=REBUILD.targets(state.round),{task}=plan;
 const atCamp=withinCamp(game.player)&&game.phase==="day"&&!game.work;
 const labels={wood:"خشب",scrap:"خردة",stone:"حجر"};
 const phase={idle:"مشروع جديد",preparing:REBUILD.ready(state)?"جاهز لليلة الدفاع":"التجهيز",defense:"ليلة الدفاع",reward:"المكافأة جاهزة"}[state.phase];
 const advice=state.phase==="idle"?"ابدأ مشروعًا من الملجأ نهارًا. لا توجد مهلة للتجهيز."
  :state.phase==="reward"?"صمدت حتى الفجر. استلم مواد الإعمار لفتح المشروع التالي."
  :state.phase==="defense"?"استمر في الدفاع حتى الفجر. يُحسب وقت الحراسة وأنت قرب الملجأ."
  :REBUILD.ready(state)?"التجهيز مكتمل. ستبدأ ليلة دفاع المشروع عند حلول الليل."
  :"أنجز أعمال المشروع وسلّم المواد لفتح ليلة الدفاع.";
 const clock=fmt(Math.min(REBUILD.campSeconds,Math.floor(game.defenseWatch||0)));
 const showWork=state.phase==="preparing"||state.phase==="defense";
 const opts=state.phase==="reward"?'<button type="button" class="primary" id="rebuildClaim" '+(atCamp?"":"disabled")+'>استلم مكافأة الإعمار</button>'
  :state.phase==="idle"?'<button type="button" class="primary" id="rebuildStart" '+(atCamp?"":"disabled")+'>ابدأ المشروع</button>'
  :state.phase==="preparing"&&!state.paid?'<button type="button" class="primary" id="rebuildContribute" '+(atCamp&&save[task.material]>=plan.cost?"":"disabled")+'>سلّم المواد</button>'
  :REBUILD.ready(state)?'<button type="button" class="primary" id="rebuildNight" '+(atCamp&&!starterLeft()?"":"disabled")+'>ابدأ ليلة الدفاع</button>':"";
 const things=Object.keys(plan.reward).filter(k=>k!=="coins"||COINS).map(k=>costBadge(k==="coins"?"coin":k,plan.reward[k],k==="coins"?"عملات":labels[k])).join("");
 showModal(`<section class="building-panel facility-sheet rebuild-sheet" aria-labelledby="rebuildTitle">
  <header class="facility-header"><div><h2 class="facility-title" id="rebuildTitle">${glyph("build")} إعمار ما بعد النداء</h2><p>بناء ودفاع في ملجئك الحالي بعد نهاية القصة</p></div><b class="facility-level">${phase}</b></header>
  <div class="bag-body rebuild-body" id="rebuildBody" tabindex="0">
   <div class="rebuild-stats"><div><span>المشروع</span><bdi>${state.round+1}</bdi></div><div><span>مشاريع مكتملة</span><bdi>${state.round}</bdi></div><div><span>رتبة الإعمار</span><bdi>${plan.tier+1}</bdi></div></div>
   <article class="rebuild-project"><h3><img class="ui-glyph" alt="" src="assets/ui/icons/${task.icon}"> ${task.title}</h3><p>${task.brief}</p>
   <p class="rebuild-advice">${advice}</p>
   ${showWork?`<div class="rebuild-progress"><span>أعمال المشروع</span><progress value="${state.progress}" max="${plan.work}" aria-label="أعمال المشروع"></progress><bdi>${state.progress} / ${plan.work}</bdi></div>`:""}
   <div class="rebuild-progress"><span>مواد المشروع</span>${costBadge(task.material,plan.cost,labels[task.material])}<b>${state.paid?"تم التسليم":"لم تُسلّم"}</b></div>
   ${state.phase==="defense"?`<div class="rebuild-progress"><span>الحراسة قرب الملجأ</span><progress value="${Math.min(REBUILD.campSeconds,game.defenseWatch||0)}" max="${REBUILD.campSeconds}" aria-label="الحراسة قرب الملجأ"></progress><bdi>${clock} / 03:00</bdi></div>`:""}
   <p>اصمد حتى الفجر، واقضِ 3 دقائق على الأقل قرب الملجأ. عند التعثّر تبقى الأعمال والمواد محفوظة.</p>
   ${canStageWallReserve(state)?`<p>كل القطع المتاحة سليمة ومدعّمة. جهّز دعامة احتياطية بدلًا من ذلك.</p><button type="button" class="secondary" id="rebuildReserve" ${atCamp&&save.wood>=5&&save.stone>=2?"":"disabled"}>جهّز دعامة · 5 خشب + 2 حجر</button>`:""}
   ${!atCamp&&state.phase!=="defense"?'<p>ارجع إلى الملجأ نهارًا للبدء أو التسليم.</p>':""}</article>
   <section class="rebuild-rewards"><h3>مكافأة المشروع</h3><div class="building-cost">${things}</div></section>
  </div>
  <footer class="facility-footer"><div class="building-actions">${from==="story"||from==="missions"||from==="pause"?'<button type="button" class="secondary" id="rebuildBack">رجوع</button>':""}<button type="button" class="secondary" id="rebuildClose">متابعة اللعب</button>${opts}</div></footer>
 </section>`);
 attachFarmScroll($("rebuildBody"),true);
 $("rebuildClose").onclick=resumeGame;
 if($("rebuildBack"))$("rebuildBack").onclick=()=>{if(from==="story")showStory();else if(from==="missions")showMissions();else showPausePanel();};
 const handle=(id,action)=>{const el=$(id);if(el)el.onclick=()=>{
  if(!rebuildAllowed()||!game.paused||game.phase!=="day"||!withinCamp(game.player)||game.work||game.driving)return;
  if(action()){persist();refreshHud();showRebuild(from);}
 };};
 handle("rebuildStart",()=>{const next=REBUILD.start(save.reconstruction);if(!next)return false;save.reconstruction=next;return true;});
 handle("rebuildContribute",()=>{const q=REBUILD.contribute(save.reconstruction,save[task.material]);if(!q)return false;save[q.material]-=q.cost;save.reconstruction=q.next;return true;});
 handle("rebuildReserve",()=>{
  const now=REBUILD.read(save.reconstruction);
  if(!canStageWallReserve(now)||save.wood<5||save.stone<2)return false;
  const next=REBUILD.event(now,{type:"construction",wall:"reserve:"+(now.progress+1)});
  if(!next)return false;
  save.wood-=5;save.stone-=2;save.reconstruction=next;return true;
 });
 handle("rebuildClaim",()=>{const q=REBUILD.claim(save.reconstruction);if(!q)return false;for(const [key,n] of Object.entries(q.reward)){
  if(key==="coins"){if(COINS)save.coins=COINS.read(wallet()+n);}else save[key]+=n;
 }save.reconstruction=q.next;playSfx("pickup",{gain:.62});return true;});
 if($("rebuildNight"))$("rebuildNight").onclick=()=>{resumeGame();startNight();};
}
function storyAllowed(){return !!(STORY&&WORLD&&game&&!game.lab&&(!game.buildTrial||game.photoStudio))}
let normalizedStorySave=null;
function storyData(){
 if(!STORY)return null;
 if(normalizedStorySave!==save||!save.story){save.story=STORY.read(save.story);normalizedStorySave=save;}
 return save.story;
}
function storyPlan(){return storyAllowed()?STORY.settings(storyData()):null;}
let cinematic=null,storyNotice="";
function playStoryScene(id,next=showStory){
 const renderer=typeof window!=="undefined"?window.LastShelterCinematics:null;
 if(!renderer?.play){next();return;}
 cinematic=renderer.play({id,showModal,onDone:()=>{cinematic=null;next()},playSfx});
 if(!cinematic)next();
}
function openStory(){
 if(!storyAllowed()||game.paused||game.work||!freezeForPanel())return;
 storyNotice="";showStory();
}
function storyAdvance(action,value){
 if(!storyAllowed()||!game.paused||game.work)return false;
 const s=storyData(),res=STORY.advance(s,{action,value,nearby:STORY.near(s,game.player),day:game.phase==="day",wood:save.wood,scrap:save.scrap});
 if(!res)return false;
 if(res.bad){storyNotice=res.bad;showStory();return false;}
 if(res.cost){save.wood-=res.cost.wood;save.scrap-=res.cost.scrap;}
 save.story=res.next;storyNotice="";persist();refreshHud();
 playSfx(action==="tune"?"radio":"button",{gain:.45});
 if(res.scene)playStoryScene(res.scene);else showStory();
 return true;
}
function showStoryArchive(){
 if(!storyAllowed()||!game.paused)return;
 const ids=STORY.readNotes(save.storyNotes);
 if(ids.length===1){showStoryNote(ids[0]);return;}
 if(!ids.length){showStory();return;}
 showModal('<section class="building-panel facility-sheet story-sheet" aria-labelledby="storyArchiveTitle">'
  +'<header class="facility-header"><div><h2 class="facility-title" id="storyArchiveTitle">'+glyph("book")+' أرشيف الناجين</h2></div></header>'
  +'<div class="bag-body story-body" id="storyArchiveBody" tabindex="0">'+ids.map(id=>'<button class="secondary" type="button" id="storyArchive-'+id+'">'+STORY.notes[id].title+'</button>').join("")+'</div>'
  +'<footer class="facility-footer"><div class="building-actions"><button type="button" class="primary" id="storyArchiveBack">دفتر القصة</button></div></footer></section>');
 attachFarmScroll($("storyArchiveBody"));
 for(const id of ids)$("storyArchive-"+id).onclick=()=>showStoryNote(id);
 $("storyArchiveBack").onclick=showStory;
}
function showStoryNote(id){
 if(!storyAllowed()||!game.paused)return;
 const note=STORY.notes[id],known=STORY.readNotes(save.storyNotes);
 if(!note)return;
 if(!known.includes(id)){
  if(game.driving)return;
  const next=STORY.collectNote(known,id,game.player);
  if(!next.includes(id))return;
  save.storyNotes=next;persist();
 }
 showModal('<article class="building-panel facility-sheet story-sheet story-note" aria-labelledby="storyNoteTitle">'
  +'<header class="facility-header"><div><h2 class="facility-title" id="storyNoteTitle">'+glyph("book")+' '+note.title+'</h2><p>'+note.source+'</p></div><b class="facility-level">'+(note.audio?"تسجيل محفوظ":"مذكّرة محفوظة")+'</b></header>'
  +'<div class="bag-body story-body" id="storyNoteBody" tabindex="0">'+(note.audio?'<audio controls preload="metadata" id="storyTapeAudio" aria-label="تشغيل تسجيل المحطة" src="'+note.audio+'"></audio><h3>نص التسجيل</h3>':"")+note.text.map(t=>'<p>'+t+'</p>').join("")+'</div>'
  +'<footer class="facility-footer"><div class="building-actions"><button type="button" class="secondary" id="storyNoteBack">دفتر القصة</button><button type="button" class="primary" id="storyNoteClose">متابعة اللعب</button></div></footer></article>');
 attachFarmScroll($("storyNoteBody"));
 const tape=$("storyTapeAudio"),mix=window.LastShelterGameAudio?.snapshot();
 if(tape){tape.muted=!sound;tape.volume=(mix?.master??1)*(mix?.effects??1);}
 $("storyNoteBack").onclick=showStory;
 $("storyNoteClose").onclick=resumeGame;
}
function showStory(){
 if(!storyAllowed()||!game.paused)return;
 const data=storyData(),step=STORY.info(data),spot=STORY.target(data),distance=spot?Math.round(Math.hypot(game.player.x-spot.x,game.player.y-spot.y)):0;
 const near=STORY.near(data,game.player),day=game.phase==="day",can=near&&day&&!game.work;
 const rt=STORY.branches[data.route],stage=data.stage;
 const button=(id,label,unused=false)=>'<button type="button" class="secondary" id="'+id+'"'+(unused?" disabled":"")+'>'+label+'</button>';
 const guidance=stage==="done"?"":!day&&stage!=="watch"?"تابع العمل على الإشارة عند الفجر.":!near?"اقترب من العلامة على الخريطة لتتفاعل معها.":"";
 const timing=STORY.watchTiming(game.storyWatch,nightDuration());
 const watchClock=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
 const guardBrief="اصمد حتى الفجر واجمع قرب الملجأ "+watchClock(timing.minimum)+" على الأقل من أصل "+watchClock(timing.full)+". الوقت يُحسب فقط وأنت قريب.";
 const nightBrief=!day?(timing.ready?"حقّقت وقت الحراسة. اصمد حتى الفجر لإكمال الفصل.":"حراسة مكتملة قرب الملجأ: "+watchClock(timing.spent)+" من "+watchClock(timing.minimum)+"."):(starterLeft()?"أكمل السور الأول لتبدأ ليلة الحراسة.":"تبدأ المهمة عندما تختار بدء ليلة الحراسة.");
 const actions={
  start:()=>button("storyListen","شغّل اللاسلكي",!can),
  tower:()=>'<div class="story-clue"><b>لوحة الصيانة</b><p>القناة 07 تعيد التسجيل. قناة الرد الحي أعلى منها بأربع درجات.</p></div><div class="story-band">'+STORY.towerBands.map(v=>button("storyTune-"+v,"القناة "+v,!can)).join("")+'</div>',
  depot:()=>button("storyRestore",glyph("tools")+" أعد تشغيل المستقبل",!can||save.wood<2||save.scrap<3),
  relay:()=>button("storyConnect",glyph("tools")+" أعد توصيل اللوحة",!can||save.wood<5||save.scrap<5),
  shelter:()=>'<div class="story-branches">'+Object.entries(STORY.branches).map(([id,v])=>button("storyChoice-"+id,'<b>'+v.name+'</b><small>'+v.summary+'</small>',!can)).join("")+'</div>',
  watch:()=>'<div class="story-clue"><b>'+rt.name+'</b><p>'+rt.result+'</p><p>'+guardBrief+'</p><p>'+nightBrief+'</p></div>'+button("storyStartNight","ابدأ ليلة الحراسة",!can||!!starterLeft()),
  done:()=>'<div class="story-clue"><b>'+rt.name+'</b><p>'+rt.result+'</p></div>'+button("storyReplay","شاهد المشهد الأخير")+(rebuildAllowed()?button("storyRebuild","إعمار ما بعد النداء"):"")
 };
 const journey=STORY.journey(data);
 const chapterLabel={done:"مكتمل",active:"أنت هنا",upcoming:"لاحقًا"};
 const chapters='<ol class="story-chapters" aria-label="فصول النداء الأخير">'+journey.chapters.map(c=>
  '<li class="story-chapter story-chapter--'+c.status+'"'+(c.status==="active"?' aria-current="step"':'')+'><span class="story-chapter-num">'+c.number+'</span><span><b>'+c.name+'</b><small>'+chapterLabel[c.status]+'</small></span></li>'
 ).join("")+'</ol>';
 const costs=step.cost?'<div class="building-cost">'+costBadge("wood",step.cost.wood,"خشب")+costBadge("scrap",step.cost.scrap,"خردة")+'</div>':"";
 const notes=STORY.readNotes(save.storyNotes);
 const nearbyNote=!game.driving?STORY.nearNote(game.player):null;
 const unfiled=nearbyNote&&!notes.includes(nearbyNote.id)?nearbyNote:null;
 const noteButton=(unfiled?button("storyFindNote",unfiled.audio?"افحص التسجيل القريب":"اقرأ الورقة القريبة"):"")
  +(notes.length?button("storyReadNote",notes.some(id=>STORY.notes[id].audio)?"أرشيف الناجين":"مذكّرات الناجين"):"");
 const targetInfo=spot?'<span class="story-position">'+spot.name+(near?" · أنت هنا":" · "+distance+" خطوة")+'</span>':"";
 showModal('<div class="building-panel facility-sheet story-sheet" aria-labelledby="storyTitle">'
  +'<header class="facility-header"><div><h2 class="facility-title" id="storyTitle">'+glyph("story-radio")+' '+STORY.title+'</h2><p>دفتر القصة · عالم واحد مستمر</p></div>'
  +'<b class="facility-level">'+(journey.complete?"اكتمل النداء":"المحطة "+(journey.step+1)+" من 6")+'</b></header>'
  +'<div class="bag-body story-body" id="storyBody" tabindex="0">'+chapters+'<h3>'+step.title+'</h3><p>'+step.body+'</p><div class="story-goal"><b>الهدف</b><p>'+step.goal+'</p>'+targetInfo+'</div>'
  +(guidance?'<p class="story-hint">'+guidance+'</p>':"")+costs+actions[stage]()+ (storyNotice?'<p role="status" class="story-notice">'+storyNotice+'</p>':"")+'</div>'
  +'<footer class="facility-footer"><div class="building-actions">'+(spot&&stage!=="watch"?button("storyTrack","تتبّع الهدف"):"")
  +noteButton+'<button type="button" class="primary" id="storyClose">متابعة اللعب</button></div></footer></div>');
 attachFarmScroll($("storyBody"));
 $("storyClose").onclick=resumeGame;
 if($("storyRebuild"))$("storyRebuild").onclick=()=>showRebuild("story");
 if(unfiled)$("storyFindNote").onclick=()=>showStoryNote(unfiled.id);
 if(notes.length)$("storyReadNote").onclick=showStoryArchive;
 if(spot&&stage!=="watch")$("storyTrack").onclick=()=>{
  if(stage==="start"){save.waypoint="base";}
  else{delete save.waypoint;storyData().tracking=true;}
  persist();refreshHud();resumeGame();
 };
 if(stage==="start")$("storyListen").onclick=()=>storyAdvance("listen");
 if(stage==="tower")for(const v of STORY.towerBands)$("storyTune-"+v).onclick=()=>storyAdvance("tune",v);
 if(stage==="depot")$("storyRestore").onclick=()=>storyAdvance("restore");
 if(stage==="relay")$("storyConnect").onclick=()=>storyAdvance("connect");
 if(stage==="shelter")for(const id of Object.keys(STORY.branches))$("storyChoice-"+id).onclick=()=>storyAdvance("choose",id);
 if(stage==="watch")$("storyStartNight").onclick=()=>{if(!can||starterLeft())return;resumeGame();startNight()};
 if(stage==="done")$("storyReplay").onclick=()=>playStoryScene(data.route);
}
function drawStoryRoute(cam,vw,vh){
 if(!storyAllowed())return;
 const plan=storyPlan();
 const visible=(x,y)=>x>=cam.x-45&&x<=cam.x+vw+45&&y>=cam.y-55&&y<=cam.y+vh+68;
 if(visible(900,666))WORLD_ART?.prop(ctx,"story-radio",900,669,36,{maxHeight:37,ax:.45,ay:.97});
 for(const n of Object.values(STORY.notes)){
  if(!visible(n.x,n.y))continue;
  ctx.save();ctx.translate(n.x,n.y-7);ctx.rotate(-.23);
  ctx.fillStyle="#25241e7e";ctx.fillRect(-12,-5,28,15);
  if(n.audio){
   ctx.fillStyle="#514d42";ctx.fillRect(-14,-10,28,18);ctx.strokeStyle="#bcb08f";ctx.strokeRect(-14,-10,28,18);
   ctx.fillStyle="#b5a77f";ctx.fillRect(-11,-7,22,9);ctx.fillStyle="#3c382e";
   for(const x of [-6,6]){ctx.beginPath();ctx.arc(x,-3,3.4,0,Math.PI*2);ctx.fill();}
   ctx.fillRect(-6,4,12,1.5);
  }else{
   ctx.fillStyle="#ae9164";ctx.fillRect(-14,-9,27,16);
   ctx.fillStyle="#e4d09c";ctx.fillRect(-13,-8,24,13);
   ctx.fillStyle="#857253";for(const j of [-4,0,3])ctx.fillRect(-9,j,14-(j&3),1);
  }
  ctx.restore();
  if(!game.driving&&STORY.nearNote(game.player)?.id===n.id){
   ctx.save();ctx.font="bold 13px sans-serif";ctx.textAlign="center";
   ctx.lineWidth=3;ctx.strokeStyle="#322719";ctx.fillStyle="#ffe2a0";
   const label=worldText(n.audio?"تسجيل":"مذكّرة");ctx.strokeText(label,n.x,n.y+21);ctx.fillText(label,n.x,n.y+21);ctx.restore();
  }
 }
 if(!plan)return;
 ctx.save();
 if(plan===STORY.branches.beacon&&visible(972,628)){
  const x=972,y=628,night=game.phase==="night",beaconY=y-43;
  if(night){
   const spread=reduceStoryMotion.matches?1:(.75+.22*Math.sin(performance.now()/370));
   const g=ctx.createRadialGradient(x,beaconY,2,x,beaconY,48*spread);
   g.addColorStop(0,"#f0c37390");g.addColorStop(1,"#ebba6a00");
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,beaconY,48*spread,0,Math.PI*2);ctx.fill();
  }
  if(!WORLD_ART?.prop(ctx,"story-beacon",x,y+2,42,{maxHeight:60,ax:.53,ay:.98})){
   ctx.fillStyle="#2a2821";ctx.fillRect(x-2,y-33,4,34);
   ctx.fillStyle=night?"#ffe4a0":"#d6ab64";ctx.beginPath();ctx.arc(x,y-36,4,0,Math.PI*2);ctx.fill();
  }
 }
 if(plan===STORY.branches.quiet)for(const [x,y,sign] of [[941,727,1],[934,828,-1],[920,931,1]]){
  if(!visible(x,y)||WORLD_ART?.prop(ctx,"story-sign",x,y+1,30,{maxHeight:37,flip:sign<0,ax:.43,ay:.976}))continue;
  ctx.fillStyle="#61492e";ctx.fillRect(x-1,y-15,3,16);
  ctx.fillStyle="#af8c56";ctx.fillRect(x-7,y-16,14,7);
  ctx.strokeStyle="#f2d28a";ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(x-4*sign,y-12);ctx.lineTo(x+4*sign,y-12);
  ctx.lineTo(x+2*sign,y-14);ctx.moveTo(x+4*sign,y-12);ctx.lineTo(x+2*sign,y-10);ctx.stroke();
 }
 ctx.restore();
}
function drawMissionMarker(cam,vw,vh){
 if(!missionsAllowed())return;
 const c=MISSIONS.camp,x=c.x-43,y=c.y+1;
 if(x>=cam.x-70&&x<=cam.x+vw+70&&y>=cam.y-25&&y<=cam.y+vh+68)WORLD_ART?.prop(ctx,"mission-board",x,y,38,{maxHeight:51});
 const m=missionActive(),q=m?.step?.type==="search"?m.target:null;
 if(!q||q.x<cam.x-30||q.x>cam.x+vw+30||q.y<cam.y-35||q.y>cam.y+vh+43)return;
 ctx.save();ctx.strokeStyle="#fae2a1";ctx.fillStyle="#403822b3";ctx.lineWidth=1.8;
 ctx.beginPath();ctx.ellipse(q.x,q.y,12,6,0,0,Math.PI*2);ctx.fill();ctx.stroke();
 if(m.step.speaker){
  window.LastShelterCrewArt?.draw(ctx,"medic",q,{action:"idle",dx:0,dy:1});
  ctx.font="bold 13px sans-serif";ctx.textAlign="center";ctx.lineWidth=3;ctx.strokeStyle="#322719";ctx.fillStyle="#ffe2a0";
  const name=worldText(m.step.speaker);
  ctx.strokeText(name,q.x,q.y-48);ctx.fillText(name,q.x,q.y-48);
 }else WORLD_ART?.prop(ctx,"mission-kit",q.x,q.y-3,26,{maxHeight:23});
 ctx.restore();
}
function drawStoryMarker(cam,vw,vh){
 if(!storyAllowed()||game.phase!=="day")return;
 const data=storyData(),t=STORY.target(data);
 if(!t||data.stage==="watch"||t.x<cam.x-25||t.x>cam.x+vw+25||t.y<cam.y-25||t.y>cam.y+vh+32)return;
 const n=reduceStoryMotion.matches?0:Math.sin(performance.now()/410)*2;
 ctx.save();ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(t.x,t.y,12+n,6+n*.4,0,0,Math.PI*2);
 ctx.fillStyle="#27291f91";ctx.strokeStyle="#ffe4a6";ctx.fill();ctx.stroke();
 const y=t.y-(data.stage==="start"&&WORLD_ART?.asset("story-radio")?42:21)+n;ctx.beginPath();ctx.moveTo(t.x,y-7);ctx.lineTo(t.x+6,y);ctx.lineTo(t.x,y+7);ctx.lineTo(t.x-6,y);ctx.closePath();
 ctx.fillStyle="#eec980";ctx.fill();ctx.strokeStyle="#51452c";ctx.stroke();
 if(STORY.near(data,game.player)){
  ctx.textAlign="center";ctx.font="bold 11px system-ui";ctx.lineWidth=3;ctx.strokeStyle="#27291f";ctx.strokeText(worldText(t.name),t.x,y-11);
  ctx.fillStyle="#fff1ca";ctx.fillText(worldText(t.name),t.x,y-11);
 }
 ctx.restore();
}
const reduceStoryMotion=matchMedia("(prefers-reduced-motion: reduce)");

function showPausePanel(){
 if(game?.vehicleLab){exitVehicleLab();return;}
 if(game?.lab){showLabPause();return;}
 if(game?.photoStudio){showPhotoPanel();return;}
 if(game?.buildTrial){showConstructionPause();return;}
 showModal(`<h2>إيقاف مؤقت</h2><p>تقدّم الملجأ محفوظ، والحشد يتوقف أثناء التوقف.</p><small>Pi Network · ${BUILD_REV}</small><button class="primary" id="resume"><img class="ui-glyph" src="assets/ui/icons/play.webp" alt="" draggable="false"> متابعة</button><button class="secondary" id="exitGame">${glyph("save")}حفظ والعودة</button><button class="secondary" id="pauseSound">${glyph(sound?"sound-on":"sound-off")}${sound?"كتم الصوت":"تفعيل الصوت"}</button><button type="button" class="secondary" id="pauseMix">إعدادات الصوت</button><button class="secondary" id="pauseShop">${glyph("warehouse")}متجر الملجأ</button>`);
 $("resume").onclick=resumeGame;
 $("pauseSound").onclick=toggleSound;
 if($("pauseMix"))$("pauseMix").onclick=()=>showAudioMix(showPausePanel);
 $("pauseShop").onclick=()=>openPiShop(true);
 $("exitGame").onclick=()=>{persist();game?.carFX?.sfx?.destroy();document.body.classList.remove("vehicle-driving");closeModal();cancelAnimationFrame(raf);game=null;show("home");refreshHome()};
}
$("pauseBtn").onclick=()=>{
 if(freezeForPanel())showPausePanel();
};
$("sideStory").onclick=openStory;
 $("homeStory").onclick=()=>{if(!STORY||!WORLD||game||!playerMayEnter())return;unlockSound();enterWorld();openStory();};
$("homeStory").hidden=!STORY||!WORLD;
$("sideWall").onclick=()=>{if(!game?.lab)showWallExpansion()};
$("sideFarm").onclick=()=>{if(!game?.lab)openFarm()};
if($("farmNearby"))$("farmNearby").onclick=useFarmNearby;
$("sideMissions").onclick=openMissions;
if($("worldMissionOffer"))$("worldMissionOffer").onclick=openMissionOffer;
if($("rebuildLive"))$("rebuildLive").onclick=openRebuild;
$("missionInteract").onclick=()=>{
 const m=missionActive();
 if(!m||game.paused||game.work||game.phase!=="day")return;
 if(m.status==="ready"||m.step?.speaker){if(m.step?.speaker)game.missionTab="original";openMissions();}
 else if(m.step?.type==="search")missionResult(MISSIONS.advance(save.missions,{type:"search"},missionCtx()),{explain:true});
};
if($("vehicleInteract"))$("vehicleInteract").onclick=interactVehicle;
$("worldClock").onclick=cycleHelp;
$("sideMap").hidden=!WORLD;
$("sideMap").onclick=()=>{if(!game?.lab&&WORLD&&freezeForPanel())showExpedition()};

$("sideCrew").onclick=()=>openCrew();
$("sideBag").onclick=()=>{if(!game?.lab&&freezeForPanel())showBackpack()};
function openLeaderboard(){
 const rank=window.LastShelterLeaderboard;
 if(!rank||!leaderboardStats()||!playerMayEnter())return;
 if(game&&!freezeForPanel())return;
 rank.open({getStats:leaderboardStats,showModal,modalRoot:$("modalContent"),onClose:game?resumeGame:closeModal});
}
if($("homeLeaderboard"))$("homeLeaderboard").onclick=openLeaderboard;
if($("sideLeaderboard"))$("sideLeaderboard").onclick=openLeaderboard;

$("sideShop").onclick=()=>{if(!game?.lab&&freezeForPanel())openPiShop()};
$("sideSound").onclick=()=>toggleSound();
$("homeShop").onclick=()=>openPiShop();
const TRIAL_STOCK=Object.freeze({});
function refillConstruction(){
 if(!game?.buildTrial||!constructionSave)return false;
 for(const [key,amount] of Object.entries(TRIAL_STOCK))save[key]=Math.max(save[key],amount);
 save.energyDay=Date.now();refreshHud();resumeGame();toast("تعبأت موارد الاختبار");return true;
}
function exitConstructionTrial(){
 if(!game?.buildTrial||!constructionSave)return false;
 const previewSafe=!!game.photoStudio;closeModal();cancelAnimationFrame(raf);
 game=null;save=constructionSave;constructionSave=null;document.body.classList.remove("build-trial-active");
 sound=save.soundEnabled!==false;syncSoundControl();show("home");refreshHome(previewSafe);return true;
}
function showConstructionPause(){
 showModal(`<h2>${game?.crewTrial?"تجربة فريق الملجأ":"اختبار البناء"}</h2><p>التجربة لا تغيّر حفظ الملجأ الأساسي.</p>
 <button type="button" class="primary" id="trialResume">متابعة</button><button type="button" class="secondary" id="trialRefill">تعبئة الموارد</button>
 ${game?.crewTrial?'<button type="button" class="secondary" id="trialCrewPanel">فريق الملجأ</button><button type="button" class="secondary" id="trialCrewShop">متجر التجربة</button>':""}
 <button type="button" class="secondary" id="trialExit">خروج من الاختبار</button>`);
 if(game?.crewTrial){$("trialCrewPanel").onclick=openCrew;$("trialCrewShop").onclick=()=>openPiShop(true,"crewboost");}
 $("trialResume").onclick=resumeGame;$("trialRefill").onclick=refillConstruction;$("trialExit").onclick=exitConstructionTrial;
}

/* Store imagery uses an isolated maximum-progress save, never the player's campaign. */
const PHOTO_SCENES=Object.freeze({
 camp:Object.freeze({label:"الملجأ من بعيد",x:900,y:665,fx:900,fy:584,w:1220,h:850}),
 crew:Object.freeze({label:"الحقول وفريق الملجأ",x:705,y:880,fx:679,fy:823,w:670,h:460}),
 gate:Object.freeze({label:"بوابة الحراسة",x:960,y:935,fx:906,fy:943,w:605,h:415}),
 lodge:Object.freeze({label:"المقر الرئيسي عن قرب",facility:"hq",w:480,h:300}),
 diner:Object.freeze({label:"المطعم عن قرب",facility:"restaurant",w:465,h:292}),
 depot:Object.freeze({label:"مخزن الموارد عن قرب",facility:"scavenger",w:420,h:265}),
 leader:Object.freeze({label:"مواجهة قائد الزومبي",x:839,y:1079,fx:926,fy:1048,w:470,h:312,boss:{x:1014,y:1058}})
});
function photoProfile(){
 const record=structuredClone(defaults), sites=allWallSites(), now=Date.now();
 for(const f of buildings)record.upgrades[f.id]=f.max;
 const hp=145+20*record.upgrades.wall+35*record.upgrades.mason;
 const armory=readArmory({armory:{owned:{rifle:true,pistol:true},equipped:"rifle",ammo:950,bow:true,arrows:150}});
 Object.assign(record,TRIAL_STOCK,{photoFixture:true,practiceCrew:true,energyDay:now,night:41,bestNight:40,
  accountXP:accountNeed(50),playerXP:playerNeed(50),expandedRings:2,finishedRings:[1,2],wallLayoutRev:1,
  armory,forage:Object.fromEntries(Object.keys(FORAGE_TYPES).map(id=>[id,60])),
  base:{layout:BASE_LAYOUT,phase:"day",player:{x:900,y:665,dirY:1},ever:sites.map(f=>f.id),
   walls:sites.filter(f=>f.ring===2).map(f=>({site:f.id,hp:hp+(f.gate?0:STONE_WALL_HP),reinforced:!f.gate,open:false}))}});
 if(CREW){
  record.crew=CREW.read();
  for(const r of CREW.roles){
   CREW.recruit(record.crew,r.id,50);CREW.assign(record.crew,r.id,true);
  }
 }
 if(SKILLS)record.skills=SKILLS.read(Object.fromEntries(SKILLS.list.map(s=>[s.id,SKILLS.rankMax])));
 if(CYCLE)record.calendar=CYCLE.read({day:41,elapsed:118,total:14518});
 if(STORY){record.story=STORY.read({stage:"done",route:"beacon",tracking:false});record.storyNotes=STORY.readNotes(Object.keys(STORY.notes));}
 if(MISSIONS)record.missions=MISSIONS.read({claimed:MISSIONS.missions.map(m=>m.id)});
 if(REBUILD)record.reconstruction=REBUILD.read({round:12,phase:"reward",paid:true,progress:3});
 if(FARM){
  const beds=Object.fromEntries(FARM.plots.map((p,i)=>{
   const c=FARM.crops[i%FARM.crops.length];
   // Keep one bed ready for the gardener, while the neighbouring crops show their full art.
   return [p.id,{crop:c.id,wateredAt:i===1?0:now-c.ms-1000,duration:c.ms}];
  }));
  record.farm=FARM.read({beds,seeds:Object.fromEntries(FARM.crops.map(c=>[c.id,18])),produce:Object.fromEntries(FARM.crops.map(c=>[c.id,24]))});
 }
 if(KITCHEN)record.meals=KITCHEN.read(Object.fromEntries(KITCHEN.recipes.map(r=>[r.id,4])));
 if(HUNT)record.hunt=HUNT.read({done:true,meat:8,stew:4});
 return record;
}
function photoTitle(){return worldText("ساحة تصوير المتاجر")}
function photoSafePoint(point,r){
 const clear=(x,y)=>x>=r+2&&x<=WW-r-2&&y>=r+2&&y<=HH-r-2&&
  !solids({x,y}).some(b=>hits(x,y,r,b));
 for(let d=0;d<=108;d+=12)for(let i=0;i<(d?12:1);i++){
  const a=i*Math.PI/6,x=point.x+Math.cos(a)*d,y=point.y+Math.sin(a)*d;
  if(clear(x,y))return {x,y};
 }
 return null;
}
function setPhotoScene(scene,leader=game?.photoStudio?.leader){
 const g=game,studio=g?.photoStudio;if(!studio||!Object.hasOwn(PHOTO_SCENES,scene))return false;
 const preset=PHOTO_SCENES[scene],spec=scene==="leader"?LEADERS?.get(leader):null;
 let framing=preset;
 if(preset.facility){
  const f=facilities().find(p=>p.id===preset.facility);if(!f||!level(f.id))return false;
  const floor=f.y+f.hh+2,art=shelterDesign(f.id,level(f.id));
  framing={x:f.x+58,y:floor+27,fx:f.x,fy:floor-(art?.maxH??160)*.34};
 }
 if(scene==="leader"&&!spec)return false;
 const pos=photoSafePoint(framing,g.player.r+3);if(!pos)return false;
 let portrait=null;
 if(spec){
  const at=photoSafePoint(preset.boss,spec.r+4);
  if(!at||Math.hypot(at.x-pos.x,at.y-pos.y)<spec.r+g.player.r+45)return false;
  portrait=Object.assign(LEADERS.make(leader,at.x,at.y),{lookX:pos.x-at.x,lookY:pos.y-at.y,isWalking:false,siege:false});
 }
 Object.assign(studio,{scene,leader,focus:{x:framing.fx,y:framing.fy},zoom:1});
 Object.assign(g.player,pos,{dirX:portrait?1:0,dirY:portrait?0:1,visualGait:"idle",walkX:0,walkY:0});
 g.zombies=portrait?[portrait]:[];g.bullets=[];g.traces=[];g.falls=[];g.work=null;
 g.damageFlash=0;g.elapsed=0;g.health=g.maxHealth;g.kills=0;
 if(portrait)window.LastShelterZombieArt?.preload([spec.art]);
 keys={};resetPad();clearAttack();
 refreshHud();render();return true;
}
function photoLighting(){
 const g=game,studio=g?.photoStudio;if(!studio)return;
 g.phase=g.phase==="day"?"night":"day";g.elapsed=0;
 tickCrew(g,0);
 syncPhotoToolbar();refreshHud();render();
}
function photoClean(enabled){
 const studio=game?.photoStudio;if(!studio)return;
 studio.clean=enabled===true;
 document.body.classList.toggle("photo-studio-clean",studio.clean);
 syncPhotoToolbar();render();
}
function syncPhotoToolbar(){
 const g=game,p=g?.photoStudio;if(!p)return;
 const tone=$("photoLighting"),clean=$("photoClean"),status=$("photoSceneLabel");
 if(tone)tone.textContent=worldText(g.phase==="day"?"إضاءة ليلية":"إضاءة نهارية");
 if(clean){clean.textContent=worldText(p.clean?"إظهار الواجهة":"إخفاء الواجهة");clean.setAttribute("aria-pressed",String(p.clean));}
 if(status)status.textContent=worldText(PHOTO_SCENES[p.scene].label);
}
function savePhotoPNG(){
 const g=game,p=g?.photoStudio;if(!p||!canvas.toBlob)return false;
 const pristine=p.clean,shot=p.scene+(p.scene==="leader"?"-"+p.leader:""),tone=g.phase;
 try{
  const view=viewFrame(),cam=camera(),w=1920,h=1080;
  if(!view.w||!view.h)return false;
  const scale=Math.min(w/view.w,h/view.h);
  const output=document.createElement("canvas");output.width=w;output.height=h;
  const sink=output.getContext("2d");
  if(!sink||!output.toBlob)throw Error("canvas unavailable");
  p.clean=true;
  // Keep the entire preview composition. Add only the extra field needed for 16:9.
  p.exportFrame={w:w/scale,h:h/scale,scale,center:{x:cam.x+view.w/2,y:cam.y+view.h/2}};
  canvas.width=w;canvas.height=h;ctx.setTransform(1,0,0,1,0,0);
  render();sink.drawImage(canvas,0,0);
  output.toBlob(blob=>{
   if(!blob){toast(worldText("تعذّر حفظ الصورة"));return;}
   const url=URL.createObjectURL(blob),link=document.createElement("a");
   link.href=url;link.download="last-shelter-"+shot+"-"+tone+".png";document.body.appendChild(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),30000);
  },"image/png");
 }catch(_){toast(worldText("تعذّر حفظ الصورة"));return false;}
 finally {p.clean=pristine;delete p.exportFrame;resizeCanvas();render();}
 return true;
}
function mountPhotoToolbar(){
 const place=$("gameScreen"),bar=document.createElement("div");bar.id="photoStudioTools";bar.setAttribute("role","group");bar.setAttribute("aria-label",photoTitle());
 const b=(id,key)=>'<button type="button" id="'+id+'">'+worldText(key)+'</button>';
 bar.innerHTML='<b id="photoSceneLabel"></b>'+b("photoSettings","مشاهد التصوير")+b("photoLighting","إضاءة ليلية")+b("photoClean","إخفاء الواجهة")+b("photoSave","حفظ الصورة")+b("photoExit","خروج من التصوير");
 place.appendChild(bar);
 $("photoSettings").onclick=showPhotoPanel;$("photoLighting").onclick=photoLighting;
 $("photoClean").onclick=()=>photoClean(!game?.photoStudio?.clean);
 $("photoSave").onclick=savePhotoPNG;$("photoExit").onclick=exitPhotoStudio;
 syncPhotoToolbar();
}
function showPhotoPanel(){
 const p=game?.photoStudio;if(!p)return;
 if(!game.paused&&!freezeForPanel())return;
 const tr=worldText;
 showModal(`<section class="building-panel facility-sheet photo-studio-panel" aria-labelledby="photoStudioTitle">
  <header class="facility-header"><div><h2 id="photoStudioTitle">${photoTitle()}</h2><p>${tr("هذه ساحة خاصة للتصوير فقط. تقدّمك الحقيقي لا يتغيّر.")}</p></div></header>
  <div class="bag-body">
   <div class="photo-scenes">${Object.entries(PHOTO_SCENES).filter(([id])=>id!=="leader").map(([id,s])=>`<button type="button" class="secondary" id="photoScene-${id}">${tr(s.label)}</button>`).join("")}</div>
   <div class="photo-leader-picker"><label for="photoLeader">${tr("قائد الزومبي")}</label><select id="photoLeader">${LEADERS.entries.map((q,i)=>`<option value="${q.id}"${p.leader===q.id?" selected":""}>${i+1}. ${LEADERS.name(q)}</option>`).join("")}</select><button type="button" class="primary" id="photoScene-leader">${tr(PHOTO_SCENES.leader.label)}</button></div>
   <p>${tr("اختر مشهدًا، ثم استخدم عصا الحركة أو أزرار الكاميرا لتعديل اللقطة.")}</p>
  </div><footer class="facility-footer"><div class="building-actions"><button type="button" class="secondary" id="photoBack">${tr("متابعة")}</button><button type="button" class="secondary" id="photoPanelExit">${tr("خروج من التصوير")}</button></div></footer></section>`);
 const go=(scene,leader)=>{
  if(!setPhotoScene(scene,leader)){toast(tr("تعذّر تجهيز اللقطة"));return;}
  syncPhotoToolbar();resumeGame();
 };
 for(const id of Object.keys(PHOTO_SCENES).filter(id=>id!=="leader"))$("photoScene-"+id).onclick=()=>go(id);
 $("photoScene-leader").onclick=()=>go("leader",$("photoLeader").value);
 $("photoBack").onclick=resumeGame;$("photoPanelExit").onclick=exitPhotoStudio;
}
function updatePhotoStudio(g,dt){
 const p=g.player,x=p.x,y=p.y;
 if(g.farmGesture)tickFarmGesture(g,dt);
 const {dx,dy,pace}=g.farmGesture?{dx:0,dy:0,pace:0}:movementIntent();
 if(pace){
  const step=controlledFootStep(p,pace,dt);moveBody(p,dx*step,dy*step);
  p.dirX=dx;p.dirY=dy;g.photoStudio.focus=null;
 }
 const travel=Math.hypot(p.x-x,p.y-y),gait=travel>.04?(pace>=WALK_GAIT_THRESHOLD?"run":"walk"):"idle";
 p.visualGait=gait;p.visualStride=gait==="idle"?0:((p.visualStride||0)+travel/playerStrideLength(gait))%1;
 // Keep the working poses available for the entire session, with real task progress but no downtime.
 if(CREW)for(const m of Object.values(crewState().members))if(m.assigned)m.rest=0;
 tickCrew(g,dt);
}
function exitPhotoStudio(){
 if(!game?.photoStudio||!constructionSave)return false;
 $("photoStudioTools")?.remove?.();document.body.classList.remove("photo-studio-active","photo-studio-clean");
 return exitConstructionTrial();
}
function startZombieLab(){return false;}
function tryShopPack(sku){
 const fail=error=>({ok:false,error,state:weaponStoreState()});
 if(!game?.shopTrial||!game.paused||!arenaSave)return fail("الشراء التجريبي متاح فقط في ساحة تجربة المتجر.");
 if(typeof sku!=="string"||!Object.hasOwn(TRIAL_WEAPON_PRICES,sku))return fail("هذه الحزمة غير موجودة في تجربة العتاد.");
 const tool=sku==="weapon"?"rifle":sku==="pistol"?"pistol":null,price=TRIAL_WEAPON_PRICES[sku];
 if(tool&&save.armory.owned[tool])return fail("اشتريت هذا السلاح بالفعل في التجربة.");
 if(!Number.isSafeInteger(save.shopCredits)||save.shopCredits<price)return fail("رصيد التجربة غير كافٍ.");
 if(sku==="coins"){
  const pack=window.LastShelterShop?.products.find(p=>p.id===sku);
  if(!COINS||!Number.isSafeInteger(pack?.coins)||pack.coins<=0)return fail("لم تُضف الحزمة.");
  if(wallet()+pack.coins>COINS.MAX)return fail("بلغ رصيد العملات الحد الأقصى.");
  save.shopCredits-=price;applyTrialPackCoins(sku);return {ok:true,state:weaponStoreState()};
 }
 const receiptId="shop-trial:"+(++save.shopSequence);
 if(!grantWeaponPack({weapon:tool,ammo:tool?50:100,receiptId}))return fail("لم تُضف الحزمة.");
 save.shopCredits-=price;applyTrialPackCoins(sku);
 return {ok:true,state:weaponStoreState()};
}
function exitZombieLab(){
 if(!game?.lab||!arenaSave)return;
 closeModal();cancelAnimationFrame(raf);game=null;save=arenaSave;arenaSave=null;
 document.body.classList.remove("zombie-lab-active");if($("labTools"))$("labTools").hidden=true;show("home");refreshHome();
}
function showLabPause(){
 showModal(`<h2>${game?.shopTrial?"تجربة متجر العتاد":"ساحة الاختبار"}</h2><p>الموارد والنتيجة هنا لا تنتقل إلى الملجأ.</p>
 <button type="button" class="primary" id="labResume">متابعة</button><button type="button" class="secondary" id="labAgain">إعادة المواجهة</button>
 ${game?.shopTrial?'<button type="button" class="secondary" id="labTrialShop">متجر التجربة</button>':""}
 <button type="button" class="secondary" id="labHome">الخروج من الساحة</button>`);
 if(game?.shopTrial)$("labTrialShop").onclick=()=>openPiShop(true);
 $("labResume").onclick=resumeGame;$("labAgain").onclick=()=>startZombieLab(game.lab.mode);$("labHome").onclick=exitZombieLab;
}
const VL=window.LastShelterVehicleLab;
const vehicleHome=$("homeVehicleTest");
if(vehicleHome){
 vehicleHome.onclick=()=>{if(!playerMayEnter()||game)return;unlockSound();startVehicleLab();};
}

const vf=()=>window.LastShelterVehicleFrames;
const vlText=(ar,en)=>defenseText(ar,en);
const vlNames=[["الناجي","Survivor"],["سامر","Samer"],["ليان","Layan"],["ندى","Neda"],["يونس","Younes"],["كريمة","Karima"]];
function vehicleLabCard(){
 if(!VL||!ROSTER)return "";
 return `<article class="fog-card vehicle-challenge-card"><small>${vlText("ساحة تدريب · تجربة منفصلة","Test grounds · Isolated trial")}</small><h3>${vlText("اختبار قيادة السيارة","Vehicle test")}</h3><p>${vlText("جرّب فتح الباب والركوب والقيادة فوق التراب، واختبر الاصطدام بالزومبي. اختر أي شخصية من الفريق.","Open the door, climb in and kick up dust on dirt. Test collisions with zombies using any crew member.")}</p><button type="button" class="primary" id="startVehicleChallenge">${vlText("ابدأ اختبار السيارة","Play the vehicle test")}</button></article>`;
}
function paintLabText(id,t){const el=$(id);if(el&&el.textContent!==t)el.textContent=t;}
function vehicleLabCollision(x,y,r,h){
 if(x<VL.bounds.left+r||x>VL.bounds.right-r||y<VL.bounds.top+r||y>VL.bounds.bottom-r)return true;
 // Test both ends of the illustrated car; a railing cannot pass through the hood.
 if(!Number.isFinite(h))return VL.obstacles.some(b=>hits(x,y,r,b));
 const ax=Math.cos(h),ay=Math.sin(h),radius=r*.77,margin=radius+29;
 if(x-ax*29< VL.bounds.left+radius||x+ax*29<VL.bounds.left+radius||
    x+ax*29> VL.bounds.right-radius||x-ax*29>VL.bounds.right-radius||
    y+ay*29> VL.bounds.bottom-radius||y-ay*29>VL.bounds.bottom-radius||
    y+ay*29< VL.bounds.top+radius||y-ay*29<VL.bounds.top+radius)return true;
 return VL.obstacles.some(b=>Math.abs(x-b.x)<b.hw+margin+2&&Math.abs(y-b.y)<b.hh+margin+2&&
  [-29,0,29].some(step=>hits(x+ax*step,y+ay*step,radius,b)));
}
function refreshVehicleLab(s){
 if(!s)return;
 const {stage}=s, action=$("vehicleLabAction");
 const parked=stage==="walk",driving=stage==="driving",door=window.LastShelterVehicleTurnArt?.station(s.car)||s.car,near=Math.hypot(s.player.x-door.x,s.player.y-door.y)<120;
 const hints={walk:near?["اضغط «اركب السيارة» لفتح الباب.","Tap “Get in” to open the door."]:["اقترب من جهة باب السائق.","Approach the driver’s door."],settle:["الشخصية تتجه إلى باب السائق.","Walking to the driver’s door."],entry:["فتح الباب ثم الركوب.","Opening the door and getting in."],ignition:["تشغيل المحرّك…","Starting the engine…"],driving:s.kills===s.zombies.length?["انتهت المواجهة. جرّب المسارات أو أعد الاختبار.","Course clear. Try more routes or restart."]:["قد بعصا الحركة. اتركها لتخفّف السرعة وتنزل.","Steer with the joystick. Release it to slow down and exit."],exit:["النزول وإغلاق الباب.","Getting out and closing the door."]};
 paintLabText("vehicleLabHint",vlText(...hints[stage]));
 paintLabText("vehicleLabStats",vlText(`الزومبي ${s.kills}/${s.zombies.length} · السرعة ${Math.round(s.speed/VL.speedLimit*100)}٪`,`Zombies ${s.kills}/${s.zombies.length} · Speed ${Math.round(s.speed/VL.speedLimit*100)}%`));
 action.hidden=!parked&&!driving;
 action.disabled=parked?!near:driving?s.speed>35:true;
 pickupLimitControl("vehicleLabSpeedLimit",driving,s,"speedCap");
 paintLabText("vehicleLabAction",parked?vlText("اركب السيارة","Get in"):vlText(s.speed>35?"خفّف السرعة":"انزل من السيارة",s.speed>35?"Slow down":"Get out"));
 const role=$("vehicleLabRole");role.disabled=!parked;$("vehicleLabSkin").disabled=!parked;
 if(role.value!==s.role)role.value=s.role;
 $("vehicleLabMute").setAttribute("aria-pressed",String(s.muted));
 paintLabText("vehicleLabMute",s.muted?vlText("شغّل الصوت","Unmute"):vlText("اكتم الصوت","Mute"));
}
function startVehicleLab(role="survivor",muted,skin="rust"){
 if(!VL||!ROSTER||game&&!game.vehicleLab||constructionSave||window.LastShelterCloudSave?.restoring||!playerMayEnter())return false;
 const s=VL.make(ROSTER,role,skin==="classic"?"classic":"rust");
 if(game?.vehicleLab){game.vehicleLab.sfx?.destroy?.();cancelAnimationFrame(raf);}
 else {if(arenaSave)return false;arenaSave=save;save=structuredClone(defaults);}
 closeModal();keys={};resetPad();clearAttack();
 s.muted=muted??!sound;
 const volume=window.LastShelterGameAudio?.snapshot?.();
 s.sfx=window.VehicleLabAudio?.create({volume:(volume?.master??1)*(volume?.effects??1)*.87});
 if(!s.muted)s.sfx?.unlock();
 vf()?.preload(VL.roles,VL.types);
 window.LastShelterZombieArt?.preload([...new Set(VL.types)]);
 window.LastShelterCrewArt?.preload(VL.roles.filter(r=>r!=="survivor"));
 window.LastShelterClassicFrames?.preload?.();
 window.LastShelterVehicleTurnArt?.prefetch(s.car.skin);window.LastShelterVehicleTurnArt?.warmDoor(0);
 game={vehicleLab:s,lab:{mode:"vehicle",bounds:VL.bounds,obstacles:VL.obstacles,count:s.zombies.length},
  player:s.player,zombies:s.zombies,phase:"day",elapsed:0,kills:0,health:145,maxHealth:145,
  work:null,paused:false,ended:false,bullets:[],falls:[],traces:[],supplies:[],trees:[],rocks:[],barricades:[],wallSites:[],built:new Set(),damageFlash:0};
 show("gameScreen");
 document.body.classList.add("vehicle-lab-active");
 const hud=$("vehicleLabHUD");hud.hidden=false;hud.dir=defenseText("rtl","ltr");
 paintLabText("vehicleLabTitle",vlText("اختبار قيادة السيارة","Vehicle test"));
 paintLabText("vehicleLabReset",vlText("إعادة","Restart"));
 paintLabText("vehicleLabExit",vlText("خروج","Exit"));
 const select=$("vehicleLabRole"),style=$("vehicleLabSkin");
 style.setAttribute("aria-label",vlText("شكل سيارة الاختبار","Test truck artwork"));
 style.replaceChildren(new Option(vlText("السيارة الجديدة","Rust pickup"),"rust"),new Option(vlText("السيارة الزرقاء","Original blue pickup"),"classic"));style.value=s.car.skin;
 style.onchange=()=>{if(s.stage==="walk")startVehicleLab(s.role,s.muted,style.value);};
 select.setAttribute("aria-label",vlText("اختر السائق","Choose driver"));
 select.replaceChildren(...VL.roles.map((id,i)=>new Option(vlText(...vlNames[i]),id)));
 $("vehicleLabAction").onclick=useVehicleLab;
 $("vehicleLabReset").onclick=()=>startVehicleLab(s.role,s.muted,s.car.skin);
 $("vehicleLabExit").onclick=exitVehicleLab;
 $("vehicleLabMute").onclick=()=>{
  s.muted=!s.muted;
  if(s.muted)VL.stopAudio(s);else s.sfx?.unlock();
  refreshVehicleLab(s);
 };
 select.onchange=()=>{if(s.stage==="walk"&&VL.roles.includes(select.value))s.role=select.value;};
 resizeCanvas();refreshVehicleLab(s);last=performance.now();render();raf=requestAnimationFrame(loop);return true;
}
function useVehicleLab(){
 const s=game?.vehicleLab;if(!s||game.paused)return false;
 if(!s.muted)s.sfx?.unlock();
 const result=VL.interact(s,vehicleLabCollision);
 if(!result&&s.stage==="walk")toast(defenseText("باب السائق محجوب. اقترب من الجهة الأخرى.","The driver’s door is blocked. Approach from the other side."));
 if(!result&&s.stage==="driving"&&s.speed<=35)toast(vlText("حرّك السيارة قليلًا لترك مساحة عند الباب.","Move the car to leave more room by the door."));
 refreshVehicleLab(s);return result;
}
function exitVehicleLab(){
 if(!game?.vehicleLab||!arenaSave)return false;
 game.vehicleLab.sfx?.destroy?.();cancelAnimationFrame(raf);resetPad();keys={};closeModal();
 game=null;save=arenaSave;arenaSave=null;
 $("vehicleLabHUD").hidden=true;
 document.body.classList.remove("vehicle-lab-active","vehicle-driving");
 show("home");refreshHome(true);return true;
}
function drawVehicleLab(s,cam,w,h){
 VL.ground(ctx,s,cam,w,h,WORLD_ART);
 VL.dust(ctx,s,cam,w,h);
 if(s.stage==="walk"){
  const q=window.LastShelterVehicleTurnArt?.station(s.car);
  if(q){
   ctx.save();ctx.strokeStyle="#ffe0a481";ctx.fillStyle="#e0b77427";ctx.lineWidth=1.25;
   ctx.beginPath();ctx.ellipse(q.x,q.y,11,6,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
  }
 }
 const art=window.LastShelterZombieArt,frames=vf(),time=s.time*1000,car=s.car,p=s.player;
 const pose=VL.actorPose(s),turnArt=window.LastShelterVehicleTurnArt;let paintedTurn=false;
 for(const z of s.zombies){
  const hit=z.vehicleImpact;if(!hit||s.time-hit.since<.25)continue;
  const elapsed=s.time-hit.since, t=Math.min(1,elapsed/.42),roll=s.time-(hit.rollAt??-1);
  if(!frames?.zombie(ctx,{type:z.type,x:z.x,y:z.y,r:z.r,dx:hit.dx,dy:hit.dy,t:roll<.29&&t>=.65?roll/.29:t,phase:roll<.29&&t>=.65?"roll":t<1?"impact":"ground"})){
   art?.drawFall?.(ctx,{...z,age:elapsed,dx:hit.dx,dy:hit.dy});
  }
 }
 const layers=[...VL.obstacles.map(b=>({y:b.y+b.hh,k:"obstacle",q:b})),
  ...s.zombies.filter(z=>!z.vehicleImpact||s.time-z.vehicleImpact.since<.25).map(z=>({y:z.y,k:"zombie",q:z})),
  {y:car.y+8,k:"car",q:car}];
 if(s.stage==="walk"||s.stage==="settle")layers.push({y:p.y,k:"driver",q:p});
 if(pose)layers.push({y:car.y+23,k:"pose",q:pose});
 layers.sort((a,b)=>a.y-b.y);
 for(const {k,q} of layers){
  if(q.x<cam.x-90||q.x>cam.x+w+90||q.y<cam.y-42||q.y>cam.y+h+105)continue;
  if(k==="obstacle"){
   ctx.fillStyle="#1c21176b";ctx.beginPath();ctx.ellipse(q.x,q.y+9,q.hw+5,12,0,0,Math.PI*2);ctx.fill();
   if(!WORLD_ART?.prop(ctx,"arena-barrier",q.x,q.y+10,q.hw*2,{maxHeight:47})){
    ctx.fillStyle="#8b7859";ctx.fillRect(q.x-q.hw,q.y-16,q.hw*2,26);
   }
  }else if(k==="car"){
   const open=VL.doorAmount(s),rolling=s.stage==="driving"&&s.speed>18;
   paintedTurn=!!turnArt?.paint(ctx,car,rolling,time);
   if(!paintedTurn)CAR?.draw(ctx,car,car.x,car.y,false,time);

   if(open>.004){if(car.skin==="rust")turnArt?.door(ctx,car,open,pose?"cabin":"both");else frames?.door(ctx,{x:car.x,y:car.y,heading:car.heading,t:open,layer:pose?"cabin":"both"});}
  }else if(k==="driver"){
   if(s.role==="survivor")drawPlayer(p);
   else drawCrewActor({id:s.role,x:p.x,y:p.y,dx:p.dirX,dy:p.dirY,action:p.visualGait==="idle"||!p.visualGait?"idle":"walk",moveSpeed:p.visualGait==="run"?174:85,karima:s.role==="guard"},time);
  }else if(k==="pose"){
   ctx.save();if(car.skin==="rust")turnArt?.clipActor(ctx,car,q.t);
   if(!frames?.actor(ctx,q)&&q.t<.83){
    ctx.save();ctx.globalAlpha=1-q.t;
    if(s.role==="survivor")drawPlayer({...p,x:q.x,y:q.y,dirX:q.facing,dirY:0,visualGait:"idle"});
    else drawCrewActor({id:s.role,x:q.x,y:q.y,action:"idle",dx:q.facing,dy:0},time);
    ctx.restore();
   }
   ctx.restore();
   const open=VL.doorAmount(s);if(open>.004){if(car.skin==="rust")turnArt?.door(ctx,car,open,"flap");else frames?.door(ctx,{x:car.x,y:car.y,heading:car.heading,t:open,layer:"flap"});}
  }else if(q.vehicleImpact){
   const hit=q.vehicleImpact,t=(s.time-hit.since)/.42;
   frames?.zombie(ctx,{type:q.type,x:q.x,y:q.y,r:q.r,dx:hit.dx,dy:hit.dy,t,phase:"impact"})||
    art?.draw(ctx,q,{dx:-hit.dx,dy:-hit.dy,now:time});
  }else if(k==="zombie"){
   art?.draw(ctx,q,{dx:q.lookX,dy:q.lookY,moving:q.isWalking,now:time});
  }
 }
 VL.particles(ctx,s);
}

$("continueBtn").onclick=()=>{unlockSound();enterWorld()};
$("closeModal").onclick=()=>{
 if(cinematic){cinematic.skip();return;}
 const shopClose=$("modalContent").querySelector?.("#piShopClose,#piAccountClose,#lootGuideBack,#fortExit,#soundClose");
 if(shopClose)shopClose.click();else resumeGame();
};
$("homeProgress").onclick=progressPanel;$("worldProgress").onclick=()=>{if(!game?.lab)progressPanel()};
$("nightBtn").onclick=startNight;
$("menuBtn").onclick=$("fullscreenBtn").onclick;
const MIX_NAMES=Object.freeze({master:"مستوى الصوت العام",music:"موسيقى الخلفية",ambience:"أصوات البيئة",effects:"المؤثرات الصوتية",voices:"أصوات الزومبي"});
function showAudioMix(back=null){
 const m=window.LastShelterGameAudio;if(!m)return;
 if(game&&!game.paused&&!freezeForPanel())return;
 const shown=m.snapshot();
 showModal(`<section class="building-panel facility-sheet sound-mix-panel" aria-labelledby="soundMixTitle">
  <header class="facility-header"><div><h2 id="soundMixTitle" tabindex="-1">إعدادات الصوت</h2><p>تتحكم بكل مجموعة لوحدها. الإعدادات محفوظة على هذا الجهاز.</p></div></header>
  <div class="bag-body sound-mix-body">${m.channels.map(k=>`<div class="sound-mix-row"><label for="soundMix-${k}">${MIX_NAMES[k]}</label><input type="range" min="0" max="100" step="1" id="soundMix-${k}" value="${Math.round(shown[k]*100)}"><output id="soundMixOut-${k}" for="soundMix-${k}">${Math.round(shown[k]*100)}%</output></div>`).join("")}</div>
  <footer class="facility-footer"><div class="building-actions"><button type="button" class="secondary" id="soundTest">معاينة مستوى الصوت</button><button type="button" class="secondary" id="soundReset">إعادة المستويات الافتراضية</button><button type="button" class="primary" id="soundClose">${back?"ارجع لقائمة التوقف":"إغلاق"}</button></div></footer>
 </section>`);
 const sync=()=>{const p=m.snapshot();for(const k of m.channels){const n=Math.round(p[k]*100);$("soundMix-"+k).value=String(n);$("soundMixOut-"+k).textContent=n+"%";}};
 for(const k of m.channels)$("soundMix-"+k).oninput=e=>{m.volume(k,Number(e.target.value)/100);$("soundMixOut-"+k).textContent=e.target.value+"%";};
 $("soundTest").onclick=()=>{if(!sound){toast("الصوت مكتوم. فعّله أولًا من زر السماعة.");return;}unlockSound();playSfx("ui_confirm",{gain:.8});};
 $("soundReset").onclick=()=>{m.reset();sync();toast("أُعيدت مستويات الصوت الافتراضية");};
 $("soundClose").onclick=()=>{if(back){back();$("pauseMix")?.focus?.();}else{resumeGame();$("soundMixBtn")?.focus?.();}};
 $("soundMixTitle")?.focus?.();
}
if($("soundMixBtn"))$("soundMixBtn").onclick=()=>showAudioMix();
const soundButton=$("soundBtn");
function syncSoundControl(){
 const icon=sound?"sound-on":"sound-off",label=sound?"كتم الصوت":"تفعيل الصوت";
 $("soundGlyph").src=glyphPath(icon);
 $("sideSoundGlyph").src="assets/ui/hud-v141/"+(sound?"sound":"sound-off")+".svg";
 $("sideSound").setAttribute("aria-label",label);$("sideSound").setAttribute("title",label);$("sideSound").setAttribute("aria-pressed",String(sound));
 if(typeof window!=="undefined"){
  window.LastShelterAudio?.setMuted(!sound);
  window.LastShelterGameAudio?.setMuted(!sound);
  window.LastShelterGameAudio?.apply();
 }
 const tape=$("modalContent")?.querySelector?.("#storyTapeAudio");if(tape)tape.muted=!sound;
 soundButton.setAttribute("aria-pressed",String(sound));
 soundButton.setAttribute("aria-label",label);
 const pause=$("pauseSound");if(pause){pause.innerHTML=glyph(icon)+label}
}
function toggleSound(){sound=!sound;if(game?.carFX){if(sound)game.carFX.sfx?.unlock();else game.carFX.sfx?.stop();}save.soundEnabled=sound;syncSoundControl();persist();if(sound){unlockSound();playSfx("uiClick",{gain:.68})}toast(sound?"الصوت مفعّل":"الصوت مكتوم")}
soundButton.onclick=toggleSound;
document.addEventListener("click",event=>{
 if(!event.isTrusted||!sound)return;
 const button=event.target?.closest?.("button:not(:disabled),summary");
 if(!button||game?.vehicleLab||/^vehicleLab|^startVehicleChallenge|^labVehicle$/.test(button.id)||["soundBtn","sideSound","pauseSound","soundTest"].includes(button.id))return;
 unlockSound();playSfx("uiClick",{gain:.66});
},true);
syncSoundControl();
addEventListener("fullscreenchange",()=>{
 const full=!!document.fullscreenElement;
 const fullscreen=$("fullscreenBtn");if(fullscreen?.dataset)fullscreen.dataset.paintedIcon=full?"legacy":"fullscreen";
 for(const [btn,mark] of [["fullscreenBtn","fullscreenGlyph"],["menuBtn","menuGlyph"]]){
  $(mark).src=glyphPath(full?"exit-fullscreen":"fullscreen");
  $(btn).setAttribute("aria-label",full?"إنهاء ملء الشاشة":"ملء الشاشة");
 }
});
addEventListener("pagehide",()=>{window.LastShelterGameAudio?.stop();if(game)persist()});
setupOriginalConsole();
refreshHome();
})();
