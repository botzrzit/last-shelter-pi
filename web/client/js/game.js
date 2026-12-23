(()=>{
"use strict";
const $=id=>document.getElementById(id),canvas=$("arena"),ctx=canvas.getContext("2d");
const rasterIcons=new Set(["axe","book","build","camp","close","home","hq","lock","med","pause","play","scrap","tools","unlock","water","wood"]);
const LOOT=typeof window!=="undefined"?window.LastShelterLoot:null;
const lootAsset=(id,kind)=>LOOT?.asset(id,kind);
const lootGlyph=Object.freeze({wood:"wood",scrap:"scrap",stone:"stone",med:"med",backpack:"backpack",ammo:"ammo"});
const glyphPath=id=>id.startsWith("defense-")?defenseGlyphPath(id):(lootGlyph[id]||id.startsWith("forage-")?lootAsset(lootGlyph[id]||id.slice(7),"icon"):null)||`assets/ui/icons/${id}.${rasterIcons.has(id)?"webp":"svg"}`;
const glyph=(id,extra="")=>`<img class="ui-glyph ${extra}" src="${glyphPath(id)}" alt="" draggable="false">`;
const WORLD_ART=typeof window!=="undefined"?window.LastShelterWorldArt:null;
const WORLD=typeof window!=="undefined"?window.LastShelterWorld:null;
const FORT=typeof window!=="undefined"?window.LastShelterFort:null;
const FRONT=typeof window!=="undefined"?window.LastShelterFrontier:null;
const RAIL=window.LastShelterRailExpansion,EAST=window.LastShelterEastVillages;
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
const CAR=window.LastShelterVehicle;
const TOW=window.LastShelterTowTruck;
const DEFENSE=window.LastShelterDefensePrep;
const CLEAR_GATE=window.LastShelterClearGate;
function clearedEntrance(){return !!CLEAR_GATE&&!PI_MODE;}
function defenseEnabled(g=game){return !!(DEFENSE&&g&&!PI_MODE&&!g.lab&&!g.photoStudio&&(g.buildTrial||account()>=15));}
function defenseLanguage(){return (window.ShelterI18n?.getLanguage?.()??document.documentElement?.lang??"en")==="ar"?"ar":"en";}
function defenseText(ar,en){return defenseLanguage()==="ar"?ar:en;}
function localizedUiText(ar,en){
 if(defenseLanguage()==="ar")return ar;
 const value=window.ShelterI18n?.tr?.(ar);
 return value&&!/\p{Script=Arabic}/u.test(value)?value:en;
}
function defenseSouthGate(g=game){
 const ring=activePerimeter();
 return g?.barricades?.find(w=>w.gate&&w.ring===ring&&w.hp>0)||
  g?.wallSites?.find(w=>w.gate&&w.ring===ring);
}
function defenseTrapSites(g=game,gate=defenseSouthGate(g)){
 if(clearedEntrance()||!defenseEnabled(g)||!save.defensePrep)return [];
 const v=DEFENSE.read(save.defensePrep),key=[v.step,v.ring,gate?.ring,gate?.x,gate?.y,gate?.hw].join(":");
 if(g.trapView?.key!==key)g.trapView={key,sites:DEFENSE.traps(save.defensePrep,HOME_X,BASE_H/2,circleConfigs,gate)};
 return g.trapView.sites;
}
function defenseBarricadeSites(g=game,gate=defenseSouthGate(g)){
 if(clearedEntrance()||!defenseEnabled(g)||!save.defensePrep)return [];
 const v=DEFENSE.read(save.defensePrep),key=[v.step,v.ring,gate?.ring,gate?.x,gate?.y,gate?.hw].join(":");
 if(g.gateDefenseView?.key!==key)g.gateDefenseView={key,sites:DEFENSE.barricades(save.defensePrep,HOME_X,BASE_H/2,circleConfigs,gate)};
 return g.gateDefenseView.sites;
}
function defenseSite(id,g=game){return DEFENSE?.site(save.defensePrep,id,HOME_X,BASE_H/2,circleConfigs,defenseLanguage(),id==="trap"||id==="barricade"?defenseSouthGate(g):undefined);}
function defenseTarget(){return defenseEnabled()&&game.phase==="day"?defenseSite(DEFENSE.stage(save.defensePrep)?.id):null;}
function defenseBuilt(g){
 if(!defenseEnabled(g)||!save.defensePrep)return [];
 const v=DEFENSE.read(save.defensePrep),gate=v.step>=3?defenseSouthGate(g):null;
 const key=[v.step,v.ring,v.trenchDone,gate?.ring,gate?.x,gate?.y,gate?.hw].join(":");
 if(g.defenseView?.key!==key)g.defenseView={key,sites:DEFENSE.stages.slice(1,v.step).flatMap(q=>q.id==="trench"?DEFENSE.sections(save.defensePrep,HOME_X,BASE_H/2,circleConfigs):q.id==="trap"?defenseTrapSites(g,gate):q.id==="barricade"?defenseBarricadeSites(g,gate):[defenseSite(q.id,g)]).filter(Boolean)};
 return g.defenseView.sites;
}
function civilTrapCount(j){
 return j?.target?.defenseId==="trap"&&!j.walk?Math.min(DEFENSE.TRAP_COUNT,Math.floor(j.time/j.duration*DEFENSE.TRAP_COUNT)):0;
}

const HORDE = Object.freeze({level:15, minimum:300, maximum:300, blocked:24, cap:18, wave:50,start:3,period:49});
// Keep in-progress legacy raids on their original schedule after a reload.
const HORDE_V2=Object.freeze({...HORDE,maximum:600,cap:22,wave:200,waves:3,period:100});
const hordeRules=q=>q?.format===2?HORDE_V2:HORDE;
const hordeWave=(sent,rules)=>Math.min(rules.waves??6,Math.max(1,Math.ceil(sent/rules.wave)));
const hordeKinds = Object.freeze({trench:1,barricade:2,trap:4});
const boundedHordeInt=(n,limit)=>Number.isSafeInteger(n)?Math.max(0,Math.min(limit,n)):0;
const GATE_TRAP_COUNT=10,GATE_TRAP_MASK=(1<<GATE_TRAP_COUNT)-1;
function hordeTrapBit(id){
 const part=/^defense-trap-(0[1-9]|10)$/.exec(id);
 return part?1<<(Number(part[1])-1):0;
}
function hordeTrapSpent(g,id){
 const wave=g.horde??(save.hordeChallenge?.result==="won"?save.hordeChallenge:null);
 return !!(boundedHordeInt(wave?.trapMask,GATE_TRAP_MASK)&hordeTrapBit(id));
}
function hordeTrapsLeft(horde){
 let mask=boundedHordeInt(horde?.trapMask,GATE_TRAP_MASK),count=GATE_TRAP_COUNT;
 while(mask){mask&=mask-1;count--;}
 return count;
}
function restoreHorde(g){
 const q=save.hordeChallenge;
 if(!defenseEnabled(g)||account()<HORDE.level||!g.assault||g.phase!=="night"||g.buildTrial||
    q?.result!=="active"||q.night!==save.night||DEFENSE.read(save.defensePrep).step!==DEFENSE.stages.length)return null;
 const contactAt=Number.isFinite(q.contactAt)&&q.contactAt>=0&&q.contactAt<=g.elapsed?q.contactAt:q.contactAt===undefined&&q.blocked>0?Math.min(12,g.elapsed):null;
 const rules=hordeRules(q);
 return {result:"active",night:save.night,...(q.format===2?{format:2}:{}),sent:boundedHordeInt(q.sent,rules.maximum),blocked:boundedHordeInt(q.blocked,rules.maximum),trapMask:boundedHordeInt(q.trapMask,GATE_TRAP_MASK),contactAt};
}
function hordeReady(g=game){
 return !!(defenseEnabled(g)&&!g.buildTrial&&CYCLE&&ROSTER&&g.phase==="day"&&
  account()>=HORDE.level&&!g.work&&!g.driving&&!g.fortHidden&&!g.fortVisit&&!g.defenseBriefing&&
  g.health>0&&facilityCondition("hq")>0&&inShelterLootZone(g.player.x,g.player.y)&&!starterLeft(g)&&
  !(save.hordeChallenge?.result==="won"&&Number(save.hordeChallenge.sent)>=HORDE.minimum)&&save.hordeChallenge?.result!=="active"&&
  DEFENSE.read(save.defensePrep).step===DEFENSE.stages.length);
}
function openHordeWarning(){
 if(!game?.paused||!hordeReady())return;
 const ar=defenseLanguage()==="ar";
 showModal('<section class="building-panel" aria-labelledby="hordeTitle"><h2 id="hordeTitle">'+
 (ar?'القطيع على الأبواب':'The horde is coming')+'</h2><p>'+
 (clearedEntrance()?defenseText("يونس: ٦٠٠ زومبي قادمون من الجنوب في ثلاث موجات. بعضهم يتجه مباشرة إلى البوابة. يبدأ عدّ خمس دقائق عند أول ملامسة للدفاعات.","Younes: 600 zombies are coming from the south in three waves. Some are heading straight for the gate. The five-minute clock starts on first contact with our defenses."):(ar?'يونس: أحصيت 300 زومبي يتحرّكون من الجنوب. يبدأ عدّ خمس دقائق عند أول اصطدام بالدفاعات.':'Younes: I counted 300 zombies moving in from the south. The five-minute clock starts on first contact with our defenses.'))+'</p><p>'+
 (ar?'صدّ القطيع واحمِ المقر. الدفاعات يجب أن تعرقل ما لا يقل عن 24 زومبي. لا يكفي إطلاق النار وحده.':'Repel the horde and keep HQ standing. Your defenses must stop or slow at least 24 zombies. Gunfire alone is not enough.')+
 '</p><p>'+(clearedEntrance()?defenseText("مدخل البوابة خالٍ. الخندق يصدّ الزومبي عند الواجهة، والفريق يقاتل إلى جانبك.","The gate passage is clear. The trench stops zombies at the front, and your team fights alongside you."):(ar?'عشرة فخاخ تحمي جانبي المدخل. أفراد الفريق المكلّفون يتصدّون لمن يتجاوزها.':'Ten traps cover both sides of the entrance. Assigned survivors stop the zombies that make it past them.'))+'</p><p><strong>'+
 (game.hordeCardTrial?defenseText("هذه نسخة اختبار: النتيجة لا تغيّر حفظ القصة أو الموارد.","This is a separate trial: the outcome will not affect your campaign or resources."):(ar?'إذا خسرت التحدي، سيسقط السور والخندق وتتوقف مباني الملجأ حتى إصلاحها. الحساب والفريق والعملات والمشتريات تبقى محفوظة.':'If you lose, the wall and trench fall and shelter buildings stop working until repaired. Your account, crew, currencies and purchases stay.'))+
 '</strong></p><div class="building-actions"><button class="secondary" type="button" id="hordeLater">'+
 (ar?'ليس الآن':'Not now')+'</button><button class="primary" type="button" id="acceptHorde">'+
 (ar?'أقبل وأبدأ الهجوم الآن':'Accept and start the raid')+'</button></div></section>');
 $("hordeLater").onclick=game.hordeCardTrial?()=>exitHordeCardTrial():showWorkshop;
 const accept=$("acceptHorde");
 accept.onclick=()=>{if($("acceptHorde")===accept&&hordeReady())beginHordeChallenge();};
}
function beginHordeChallenge(){
 const g=game;
 if(!g?.paused||!hordeReady())return false;
 g.paused=false;
 // The special raid bypasses the usual story-watch variant without changing that mission.
 if(!startNight({horde:true})){g.paused=true;return false;}
 keys={};closeModal();unlockSound();last=performance.now();raf=requestAnimationFrame(loop);
 persist();refreshHud();
 toast(defenseText("يونس: القطيع قادم من الجنوب. راقبوا الواجهة والبوابة.","Younes: The horde is coming from the south. Watch the front and the gate."),{urgent:true});
 return true;
}

const HORDE_GATE_LINE=Object.freeze([
 {id:"guard",side:-1,flank:0,spread:1.97,damage:13,aim:.25},
 {id:"scout",side:1,flank:0,spread:2.34,damage:10,aim:.31},
 {id:"builder",side:-1,flank:1,spread:2.62,damage:9,aim:.37},
 {id:"gardener",side:1,flank:1,spread:3.35,damage:7,aim:.45,brief:.20},
 {id:"medic",side:1,flank:2,spread:3.65,damage:6,aim:.53,brief:.16}
].map(Object.freeze));
function hordeGateSprite(id){
 return ({guard:window.LastShelterKarimaCombat,scout:window.LastShelterYounesCombat,builder:window.LastShelterSamerCombat,
  gardener:window.LastShelterLayanClassicCombat,medic:window.LastShelterNedaClassicCombat})[id];
}
const hordeTeamDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function hordeGateTeam(g){
 if(!g?.horde||g.phase!=="night"||!defenseEnabled(g)||g.buildTrial)return null;
 const ring=activePerimeter(),gate=g.wallSites?.find(w=>w.gate&&w.ring===ring);
 if(!gate)return null;
 const available=HORDE_GATE_LINE.filter(p=>save.crew?.members?.[p.id]?.assigned&&(p.id!=="scout"||!crewScoutAway()));
 const key=gate.id+":"+available.map(s=>s.id).join(",");
 if(g.hordeGatePlan?.key===key)return g.hordeGatePlan;
 const old=g.hordeGatePlan?.posts||[],posts=[],actors=g.crewActors??={};
 const parts=hordeTrenchParts(g),cut=DEFENSE.stages[1].hh;
 for(const spec of available){
  const role=HORDE_GATE_LINE.indexOf(spec),prior=old.find(p=>p.id===spec.id),existing=actors[spec.id];
  if(prior){posts.push(prior);continue;}
  let actor=existing&&!existing.away?existing:null;
  if(!actor){
   // Reloading a raid has no live crew coordinates; replaying or starting one does.
   const options=[];
   for(const y of [-32,-63,-93,38,63])for(const x of [0,23,46,69,92]){
    options.push({x:gate.x+(38+spec.flank*34+x)*spec.side,y:gate.y+y});
   }
   const spot=options.find(q=>![g.player,...posts,...Object.values(actors)].some(p=>p&&!p.away&&hordeTeamDistance(q,p)<25)&&
    !trenchHit(q.x,q.y,parts,cut+9)&&!solids(q).some(b=>(!b.wall||b.wall.hp>0)&&hits(q.x,q.y,9,b)));
   if(!spot)continue;
   actor=actors[spec.id]={id:spec.id,...spot,dx:0,dy:1,r:9,away:false};
  }
  Object.assign(actor,spec,{slot:role,action:"idle",moveSpeed:0,motionSpeed:0,willing:false,refresh:-1,path:[],
   hordeRoute:[],hordeRouteAt:0,readyAt:g.elapsed+.28+spec.flank*.21+(spec.brief||0),treatment:null,shotAt:null,lockedAt:0,target:null});
  posts.push(actor);
  hordeGateSprite(spec.id)?.preload?.("rifle");
 }
 return g.hordeGatePlan={key,gate,posts};
}
function hordeGateThreat(target,player){
 // Facade ranks still get their chance to reach the real trench; gunfire
 // must not erase the authored first contact or the final contact-timed fall.
 return !target.dead&&target.horde===true&&!target.trenchFall&&target.hordeFront?.band!=="facade"&&hordeTeamDistance(target,player)<=238;
}
function hordeFormationGoals(g,plan,member){
 const p=g.player,gate=plan.gate,offset=member.side*(36+25*member.flank),rear=member.flank===2?72:30+member.flank*11;
 const extents=circleConfigs[gate.ring];
 const atGate=Math.abs(p.x-gate.x)<extents.bx+12&&Math.abs(p.y-gate.y)<95;
 const edge=gate.hh+member.r+4,side=p.y>gate.y+8?1:p.y<gate.y-8?-1:0;
 const goals=[];
 for(const [x,y] of [[offset,rear],[offset,rear-48],[offset*1.30,rear],[offset*.76,-31],[offset*1.54,-20],[offset,-64],[offset*.62,51]]){
  const a={x:p.x+x,y:p.y+y};
  if(atGate&&side>0)a.y=Math.max(a.y,gate.y+edge);
  if(atGate&&side<0)a.y=Math.min(a.y,gate.y-edge);
  if(hordeTeamDistance(a,p)>=24)goals.push(a);
 }
 return goals;
}
function hordeTeamRoute(g,plan,member,obstacles){
 const gate=plan.gate,p=g.player,extents=circleConfigs[gate.ring],body=g.barricades.find(b=>b.site===gate.id&&b.hp>0);
 const inside=q=>Math.abs(q.x-gate.x)<extents.bx+10&&q.y<gate.y;
 const useful=Math.abs(member.y-gate.y)<250&&Math.abs(p.y-gate.y)<250;
 const approaching=useful&&inside(member)!==inside(p)&&Math.abs(p.x-gate.x)<extents.bx+135;
 let goals=hordeFormationGoals(g,plan,member);
 if(approaching){
  const side=member.y<gate.y?-1:1,exit=gate.hh+member.r+11;
  const lane=gate.x+[-34,17,-17,34,0][member.slot];
  const waiting={x:lane,y:gate.y+side*exit};
  const across={x:lane,y:gate.y-side*exit};
  // Hold on this side of a closed gate, and line up before taking an open lane.
  if(body&&!body.open)goals=[waiting];
  else if(Math.abs(member.x-lane)>6&&Math.abs(member.y-gate.y)>gate.hh+member.r+4)goals=[waiting];
  else goals=[across];
 }
 const free=q=>q.x>member.r&&q.y>member.r&&q.x<WW-member.r&&q.y<HH-member.r&&
  !obstacles.some(b=>hits(q.x,q.y,member.r+1,b));
 const clear=goals.filter(free);
 if(!clear.length)return [];
 const near=obstacles.filter(b=>Math.abs(b.x-member.x)<362+b.hw&&Math.abs(b.y-member.y)<362+b.hh);
 const first=clear[0];
 if(!zombieTrace(member,first,member.r,near))return [first];
 const bounds={left:0,right:WW,top:0,bottom:HH};
 const found=zombieDetour(member,first,near,bounds);
 if(found.complete)return found.points;
 const direct=clear.slice(1).find(q=>!zombieTrace(member,q,member.r,near));
 return direct?[direct]:found.points;
}
function moveHordeGateMember(g,plan,m,dt,obstacles){
 if(!(dt>0))return;
 const drift=m.hordeRouteAnchor?hordeTeamDistance(m.hordeRouteAnchor,g.player):Infinity;
 if(g.elapsed>=m.hordeRouteAt&&(!m.hordeRoute.length||drift>18||m.hordeRouteGeometry!==plan.geometry)){
  m.hordeRouteAt=g.elapsed+.26+m.slot*.043;
  m.hordeRouteAnchor={x:g.player.x,y:g.player.y};m.hordeRouteGeometry=plan.geometry;
  m.hordeRoute=hordeTeamRoute(g,plan,m,obstacles);
 }
 while(m.hordeRoute.length&&hordeTeamDistance(m,m.hordeRoute[0])<3)m.hordeRoute.shift();
 const next=m.hordeRoute[0];
 if(!next){m.motionSpeed*=Math.max(0,1-dt*7);return;}
 const d=hordeTeamDistance(m,next),dx=(next.x-m.x)/d,dy=(next.y-m.y)/d;
 const speed=47+Math.min(46,Math.max(0,hordeTeamDistance(m,g.player)-61)*.76);
 m.motionSpeed+=(speed-m.motionSpeed)*Math.min(1,dt*8);
 const step=Math.min(d,m.motionSpeed*dt),x=m.x,y=m.y;
 const friends=[g.player,...plan.posts.filter(a=>a!==m)];
 const open=q=>friends.every(a=>hordeTeamDistance(a,q)>=Math.min(a===g.player?21:17,hordeTeamDistance(a,m)-.025));
 const bounds={left:0,right:WW,top:0,bottom:HH};
 const local=obstacles.filter(b=>Math.abs(b.x-m.x)<=m.r+step+b.hw&&Math.abs(b.y-m.y)<=m.r+step+b.hh);
 // Personal space is soft and only affects the next footstep; do not reserve an entire gate lane.
 for(const angle of [0,.36,-.36,.69,-.69,1.02,-1.02]){
  const c=Math.cos(angle),s=Math.sin(angle),point={x:x+(dx*c-dy*s)*step,y:y+(dy*c+dx*s)*step};
  if(!open(point)||zombieTrace(m,point,m.r,local))continue;
  zombieStep(m,point,step,local,bounds);
  break;
 }
 const moved=Math.hypot(m.x-x,m.y-y);
 if(moved>.01){
  m.dx=(m.x-x)/moved;m.dy=(m.y-y)/moved;
  m.moveSpeed=moved/dt;m.action=m.moveSpeed>63?"run":"walk";
 }else {m.motionSpeed*=Math.max(0,1-dt*6);m.hordeRoute.length=0;}
}
function hordeTeamObstacles(g,plan){
 const p=g.player,gate=g.barricades.find(b=>b.site===plan.gate.id&&b.hp>0);
 const geometry=g.barricades.length+":"+(gate?Number(gate.open):"gap");
 if(geometry!==plan.geometry||g.elapsed>=(plan.obstaclesAt??-1)||!plan.obstacleAnchor||hordeTeamDistance(plan.obstacleAnchor,p)>38){
  plan.geometry=geometry;plan.obstaclesAt=g.elapsed+.14;plan.obstacleAnchor={x:p.x,y:p.y};
  // One real local collision collection for the formation, not five copies every frame.
  plan.obstacles=solids(plan.obstacleAnchor);
 }
 return plan.obstacles;
}
function tickHordeGateTeam(g,dt=0){
 const plan=hordeGateTeam(g);
 if(!plan?.posts.length)return 0;
 hordeTrenchParts(g);
 const p=g.player,targets=g.zombies.filter(z=>hordeGateThreat(z,p)),claimed=new Set(),nearby=hordeTeamObstacles(g,plan);
 let shots=0;
 for(const member of plan.posts){
  member.action="idle";member.moveSpeed=0;
  if(g.elapsed<(member.shotAt??-100)+.34){member.motionSpeed=0;continue;}
  const apart=hordeTeamDistance(member,p);
  // A straggler outside the player's local scenery query gets its own real blockers.
  const physical=(apart>222?solids(member):nearby).filter(b=>!b.wall||b.wall.hp>0);
  const live=target=>target&&!target.dead&&!target.trenchFall&&hordeTeamDistance(target,member)<=181&&hordeGateThreat(target,p);
  const clear=target=>!zombieTrace(member,target,1.4,physical);
  const cost=z=>hordeTeamDistance(z,p)*.58+hordeTeamDistance(z,member)*.54+(claimed.has(z)?31:0);
  const ready=g.elapsed>=member.readyAt-member.aim;
  const target=apart<=152&&ready?((live(member.target)&&clear(member.target))?member.target:
   targets.filter(live).sort((a,b)=>cost(a)-cost(b)).find(clear)):null;
  if(!target){
   member.target=null;
   // The trench is a walking hazard, not a bullet blocker. Ordinary terrain still blocks both.
   const banks=(g.trenchZombiePath?.bands||[]).filter(b=>!hits(member.x,member.y,member.r,b));
   moveHordeGateMember(g,plan,member,dt,[...physical,...banks]);
   continue;
  }
  claimed.add(target);
  if(target!==member.target){member.target=target;member.lockedAt=g.elapsed;}
  const x=target.x-member.x,y=target.y-member.y,n=Math.max(.01,Math.hypot(x,y));
  member.dx=x/n;member.dy=y/n;member.motionSpeed=0;
  if(g.elapsed<member.readyAt||g.elapsed-member.lockedAt+1e-9<member.aim)continue;
  member.readyAt=g.elapsed+member.spread;member.shotAt=g.elapsed;member.shotX=member.dx;member.shotY=member.dy;
  const muzzleX=member.x+member.dx*24,muzzleY=member.y+member.dy*14-18;
  g.traces.push({x:muzzleX,y:muzzleY,tx:target.x,ty:target.y-13,life:.12});
  if(apart<335&&nightRifleAudible(g))playSfx("rifle",{gain:.09+.29*(1-apart/335),pan:Math.max(-.86,Math.min(.86,(member.x-p.x)/170))});
  hurtZombie(target,member.damage,"gun"); // Companion kit: no deductions from the player's armory.
  shots++;
 }
 return shots;
}
function drawHordeGateActor(p,g,now){
 const age=g.elapsed-(p.shotAt??-100),fired=age>=0&&age<.34;
 if(!fired&&(p.action==="walk"||p.action==="run")){drawCrewActor(p,now);return;}
 const paint=hordeGateSprite(p.id),dx=fired?p.shotX:p.dx,dy=fired?p.shotY:p.dy;
 const scale=paint?.scale??.44;
 ctx.save();ctx.fillStyle="#19171158";ctx.beginPath();ctx.ellipse(p.x+1,p.y+3,10,4.6,0,0,Math.PI*2);ctx.fill();
 const drawn=paint?.draw(ctx,"rifle",p,{dx,dy,carry:!fired,elapsed:Math.max(0,age),scale});
 if(drawn&&fired&&age>.032&&age<.14){
  ctx.fillStyle="#f8bd62a1";ctx.beginPath();ctx.ellipse(p.x+dx*24,p.y+dy*14-18,5,2.6,Math.atan2(dy,dx),0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
 if(!drawn)drawCrewActor(p,now);
}


function hordeDeadline(g){
 return Number.isFinite(g.horde?.contactAt)?g.horde.contactAt+nightDuration():Infinity;
}
function hordeTimeLeft(g){
 const until=hordeDeadline(g);
 return Number.isFinite(until)?Math.max(0,until-g.elapsed):nightDuration();
}
function noteHordeContact(g,z){
 if(g.horde&&z.horde===true&&!Number.isFinite(g.horde.contactAt))g.horde.contactAt=g.elapsed;
}
function hordeDueAt(g,serial){
 const rules=hordeRules(g.horde),w=Math.floor(serial/rules.wave),slot=serial%rules.wave;
 if(rules===HORDE_V2){
  const start=w===0?rules.start:(g.horde.contactAt??rules.start)+w*rules.period;
  // 10 ranks of twenty in each wave, with a short breather between them.
  // The last actual enemy arrives just ahead of the same five-minute deadline.
  return start+Math.floor(slot/20)*8.9+(slot%20)*.395+(serial===rules.maximum-1?.55:0);
 }
 const beginning=w===0?HORDE.start:Number.isFinite(g.horde.contactAt)?g.horde.contactAt:HORDE.start;
 // Broad staggered rows of up to twelve, with breathing room between lines.
 return beginning+w*HORDE.period+[0,8.6,17.7,27.1,36][Math.floor(slot/12)]+(slot%12)*.095+(slot%3)*.025+(serial===HORDE.maximum-1?8.5:0);
}
function hordeFrontLane(g,serial){
 hordeTrenchParts(g);
 const b=g.trenchZombiePath.bounds;
 if(!b)return null;
 const rules=hordeRules(g.horde),slot=serial%rules.wave,w=Math.floor(serial/rules.wave);
 const mid=(b.openLeft+b.openRight)/2,gate=defenseSouthGate(g);
 const n=(serial*73%101)/100;
 if(serial===rules.maximum-1){const x=b.right-14;return {x,y:b.bottom-12,bottom:b.bottom,band:"facade",startX:x};}
 if(rules===HORDE_V2&&slot%8===5&&gate){
  const side=slot%16===5?-1:1;
  // Their routes start on the same side of the trench opening as their contact point.
  const x=mid+side*(9+18*n);
  return {x,y:b.bottom-47,bottom:b.bottom,band:"gate",startX:x};
 }
 if(rules===HORDE&& (slot===11||slot===36)){
  const x=mid+(slot===11?-1:1)*(22+13*n+(w%3)*3);
  return {x,y:b.bottom-47,bottom:b.bottom,band:"gate",startX:x+(n-.5)*24};
 }
 // Keep a few shoulder lanes aligned with the actual outer trap banks; the
 // other columns occupy the full southern facade almost to both corners.
 if(gate&&[5,17,30,43].includes(slot)){
  const traps=defenseTrapSites(g,gate),t=traps[(w*3+slot)%Math.max(1,traps.length)];
  if(t)return {x:t.x,y:b.bottom-12,bottom:b.bottom,band:"trap",startX:t.x+(n-.5)*32};
 }
 const left=(slot+w)%2===0;
 const inner=left?b.openLeft-28:b.openRight+28,far=left?b.left+39:b.right-39;
 const ratio=.035+.93*((slot*17+w*7)%50)/49;
 const x=inner+(far-inner)*ratio;
 return {x,y:b.bottom-12,bottom:b.bottom,band:"facade",startX:x+(n-.5)*38};
}
function hordeNightSpawnPoint(g,serial){
 const lane=hordeFrontLane(g,serial);if(!lane)return null;
 const points=defenseBuilt(g),clear=(x,y)=>!trenchSweep(g,{r:18},{x,y},{x,y})&&!points.some(t=>
  t.defenseId==="barricade"?DEFENSE.barricadeContact(t,x,y,23):
  t.defenseId==="trap"&&Math.abs(x-t.x)<=t.hw+23&&Math.abs(y-t.y)<=t.hh+23);
 const {left,right}=g.trenchZombiePath.bounds;
 const baseY=lane.bottom+(g.horde.format===2&&lane.band==="gate"?125:159)+(serial*67%83),offsets=[0,18,-18,36,-36,55,-55,77,-77];
 for(const preferClear of [true,false])for(const gap of [0,28,62,97])for(const d of offsets){
  const x=Math.max(left+24,Math.min(right-24,lane.startX+d)),y=baseY+gap;
  if(x<26||x>WW-26||y>HH-26||!clear(x,y)||Math.hypot(x-g.player.x,y-g.player.y)<107||
     g.zombies.some(z=>!z.dead&&Math.hypot(x-z.x,y-z.y)<31))continue;
  const p={x,y},obs=solids(p);
  if(obs.some(b=>hits(x,y,19,b))||preferClear&&zombieTrace(p,{x:lane.x,y:lane.y},18,obs))continue;
  return {...p,hordeFront:{x:lane.x,y:lane.y,band:lane.band}};
 }
 return null;
}
function tickHordeSpawn(g){
 const q=g.horde,rules=hordeRules(q),active=g.zombies.filter(z=>!z.dead);
 if(g.spawn>0||q.sent>=rules.maximum||g.elapsed>=hordeDeadline(g)||g.elapsed+1e-7<hordeDueAt(g,q.sent)||active.length>=rules.cap)return false;
 const types=Math.max(20,save.night),occupied=new Set(active.map(z=>z.type));
 const choice=ROSTER.nextNight(types,g.nightRosterCursor,occupied);
 const type=choice?.type;
 if(!type){g.spawn=.19;return false;}
 const spot=hordeNightSpawnPoint(g,q.sent);
 if(!spot){g.spawn=.14;return false;}
 const scale=1.06+Math.floor(q.sent/rules.wave)*.056,tempo=(q.sent*.73)%2.1;
 const z=ROSTER.make(type,spot.x,spot.y,scale,tempo);
 const base={walker:[34,48,11,12],runner:[26,73,11,12],tank:[78,37,19,17]}[type];
 if(!z&&!base){g.spawn=.21;return false;}
 const enemy=z||{x:spot.x,y:spot.y,type,hp:base[0]*scale,maxHp:base[0]*scale,speed:base[1],damage:base[2],r:base[3],attack:.4,tempo};
 enemy.damage*=.49;enemy.speed*=.94+(q.sent*7%17)*.014;
 enemy.siege=true;enemy.horde=true;enemy.hordeDefense=0;enemy.hordeSerial=q.sent+1;enemy.hordeFront=spot.hordeFront;
 g.nightRosterCursor=choice.cursor;g.zombies.push(enemy);q.sent++;g.spawn=.073;
 return true;
}
function restoreHordeSerials(g){
 if(!g.horde)return;
 const q=g.horde,used=new Set();
 for(const z of g.zombies)if(z.horde&&Number.isInteger(z.hordeSerial)&&z.hordeSerial>=1&&z.hordeSerial<=q.sent&&!used.has(z.hordeSerial))used.add(z.hordeSerial);
 else if(z.horde)delete z.hordeSerial;
 let tail=q.sent;
 for(const z of g.zombies)if(z.horde&&!z.hordeSerial){
  while(tail>0&&used.has(tail))tail--;
  if(tail>0){z.hordeSerial=tail;used.add(tail--);}
 }
}

const TRENCH_DROP=Object.freeze({settle:.70,end:1.56});
const trench01=n=>Math.min(1,Math.max(0,n));
function trenchEase(n){const t=trench01(n);return t*t*(3-2*t);}
function hordeTrenchParts(g){
 const s=DEFENSE.read(save.defensePrep),key=s.ring+":"+s.trenchDone;
 if(g.trenchZombiePath?.key!==key){
  const parts=DEFENSE.trenchSectors(s,HOME_X,BASE_H/2,circleConfigs).slice(0,s.trenchDone),half=DEFENSE.stages[1].hh;
  // The authored centerline joins at right angles. Close both sides of each
  // completed miter, but never extend a strip lengthwise into either gate end.
  const bands=parts.map((part,i)=>{
   const from=i>0?-half:0,to=part.length+(i<parts.length-1?half:0);
   return {part,x:part.a.x+part.dx*(from+to)/2,y:part.a.y+part.dy*(from+to)/2,
    hw:part.dx? (to-from)/2:half,hh:part.dy?(to-from)/2:half};
  });
  const bounds=parts.length===5?{ring:s.ring,left:parts[1].a.x,right:parts[3].a.x,top:parts[2].a.y,bottom:parts[0].a.y,
   openLeft:parts[0].a.x,openRight:parts[4].b.x}:null;
  g.trenchZombiePath={key,parts,bands,bounds};
 }
 return g.trenchZombiePath.parts;
}
function trenchCoordinates(x,y,part){
 const dx=x-part.a.x,dy=y-part.a.y;
 return {along:dx*part.dx+dy*part.dy,cross:dx*part.nx+dy*part.ny};
}
function trenchHit(x,y,parts,half){
 if(!Number.isFinite(x)||!Number.isFinite(y))return null;
 let selected=null,closest=Infinity;
 for(const part of parts){
  const {along,cross}=trenchCoordinates(x,y,part);
  if(along<0||along>part.length||Math.abs(cross)>half||Math.abs(cross)>=closest)continue;
  closest=Math.abs(cross);selected={part,along,cross,x:part.a.x+part.dx*along,y:part.a.y+part.dy*along};
 }
 return selected;
}
function trenchSweep(g,z,from,to,only=null){
 hordeTrenchParts(g);
 const r=Math.max(.1,Math.min(8,(z.r??12)*.6));
 let hit=null,first=Infinity;
 for(const band of g.trenchZombiePath.bands){
  if(only!==null&&band.part.index!==only)continue;
  const t=zombieSegmentHit(from,to,r+(only!==null?.075:0),band);
  if(t<first){hit=band.part;first=t;}
 }
 if(!hit)return null;
 const x=from.x+(to.x-from.x)*first,y=from.y+(to.y-from.y)*first;
 const q=trenchCoordinates(x,y,hit),along=Math.max(0,Math.min(hit.length,q.along));
 return {part:hit,x,y,aX:hit.a.x+hit.dx*along,aY:hit.a.y+hit.dy*along,cross:q.cross,t:first};
}
function trenchIsEnforced(g,z){
 return !!(DEFENSE&&g.phase==="night"&&defenseEnabled(g)&&!g.buildTrial&&(g.horde?z.horde===true:hordeHasPermanentDefense()));
}
function trenchIsInside(bounds,p){
 return !!bounds&&p.x>bounds.left&&p.x<bounds.right&&p.y>bounds.top&&p.y<bounds.bottom;
}
function trenchGateLane(bounds,x,z){
 const margin=Math.min(8,(z.r??12)*.6);
 return Number.isFinite(x)&&x>bounds.openLeft+margin&&x<bounds.openRight-margin;
}
function trenchHasGatePass(bounds,z){
 return !!bounds&&z.trenchGatePass?.ring===bounds.ring&&trenchGateLane(bounds,z.trenchGatePass.x,z);
}
function trenchMarkGateCrossing(bounds,z,from,to){
 if(!bounds||from.y===to.y||(from.y>=bounds.bottom)===(to.y>=bounds.bottom))return false;
 const f=(bounds.bottom-from.y)/(to.y-from.y),x=from.x+(to.x-from.x)*f;
 if(!trenchGateLane(bounds,x,z))return false;
 if(to.y<bounds.bottom)z.trenchGatePass={ring:bounds.ring,x};else delete z.trenchGatePass;
 return true;
}
function restoreTrenchIngress(g){
 if(!DEFENSE||g.phase!=="night"||!defenseEnabled(g)||g.buildTrial||(!g.horde&&!hordeHasPermanentDefense()))return;
 hordeTrenchParts(g);const {bounds}=g.trenchZombiePath;
 if(!bounds)return;
 g.zombies=g.zombies.filter(z=>{
  if(!trenchIsEnforced(g,z)||!trenchIsInside(bounds,z)||trenchHasGatePass(bounds,z)||
   z.trenchFall&&Number.isInteger(z.trenchFall.sector)&&trenchSweep(g,z,z.trenchFall,z.trenchFall,z.trenchFall.sector)||trenchSweep(g,z,z,z))return true;
  // Old versions did not save ingress. Adopt only the bounded inner mouth
  // of the visible gate; a deep inside enemy with no provenance is discarded
  // before the first rendered frame. It is never moved into a fake trench.
  if(z.trenchGatePass===undefined&&z.y>=bounds.bottom-90&&trenchGateLane(bounds,z.x,z)){
   z.trenchGatePass={ring:bounds.ring,x:z.x};return true;
  }
  return false;
 });
}
function startTrenchDrop(g,z,hit,wave){
 const part=hit.part,alongMotion=(z.walkX||0)*part.nx+(z.walkY||0)*part.ny;
 const f=z.trenchFall={sector:part.index,x:hit.x,y:hit.y,side:Math.sign(hit.cross)||-Math.sign(alongMotion)||1,age:0,checked:false};
 if(wave){
  noteHordeContact(g,z);
  const prior=boundedHordeInt(z.hordeDefense,7);
  z.hordeDefense=prior|hordeKinds.trench;
  if(!prior)g.horde.blocked=Math.min(hordeRules(g.horde).maximum,g.horde.blocked+1);
 }
 z.x=hit.x;z.y=hit.y;
 return f;
}
function tickTrenchFall(g,z,dt,wave){
 const f0=z.trenchFall;
 let f=f0,hit=f&&Number.isInteger(f.sector)&&trenchSweep(g,z,f,f,f.sector);
 if(f&&(!hit||!Number.isFinite(f.age)||f.age<0||f.age>TRENCH_DROP.end||f.side!==1&&f.side!==-1)){
  delete z.trenchFall;f=null;
 }
 if(!f){
  hit=trenchSweep(g,z,z,z);
  if(!hit){
   const bounds=g.trenchZombiePath.bounds;
   if(trenchIsInside(bounds,z)&&!trenchHasGatePass(bounds,z)){z.dead=true;return true;}
   return false;
  }
  f=startTrenchDrop(g,z,hit,wave);
 }
 const before=f.age;
 f.age=Math.max(0,Math.min(TRENCH_DROP.settle,f.age+Math.min(.075,Math.max(0,dt))));
 const {part}=hit,descend=trenchEase(f.age/.40);
 z.lookX=-part.nx*f.side;z.lookY=-part.ny*f.side;z.isWalking=false;z.isStriking=false;
 z.x=f.x+(hit.aX-f.x)*descend;z.y=f.y+(hit.aY-f.y)*descend;z.walkX=0;z.walkY=0;
 if(before<.28&&f.age>=.28)zombieSound("zombieWallImpact",z,.6);
 if(g.horde&&z.hordeSerial===hordeRules(g.horde).maximum&&f.age>=TRENCH_DROP.settle-.14){
  if(g.elapsed+1e-7>=hordeDeadline(g))f.age=TRENCH_DROP.settle;
  else f.age=Math.min(f.age,TRENCH_DROP.settle-.10);
 }
 if(f.age>=TRENCH_DROP.settle){
  // A fall traps every archetype, even leaders and tanks that resist bullets.
  f.checked=true;z.hp=1;hurtZombie(z,1e6,"trench");
 }
 return true;
}
function sweepMovedZombie(g,z,ox,oy){
 if(!z||z.dead||!trenchIsEnforced(g,z)||z.x===ox&&z.y===oy)return false;
 const from={x:ox,y:oy},hit=trenchSweep(g,z,from,z);
 if(hit){
  z.walkX=z.x-ox;z.walkY=z.y-oy;
  startTrenchDrop(g,z,hit,!!g.horde);tickTrenchFall(g,z,0,!!g.horde);
  return true;
 }
 trenchMarkGateCrossing(g.trenchZombiePath.bounds,z,from,z);
 return false;
}
function tickHordeDefense(g,z,dt){
 if(!trenchIsEnforced(g,z))return false;
 const wave=!!g.horde;
 if(tickTrenchFall(g,z,dt,wave))return true;
 if(!wave)return false;
 if(z.hordePinned>0){z.hordePinned=Math.max(0,z.hordePinned-dt);z.isWalking=false;z.isStriking=false;return true;}
 const prior=boundedHordeInt(z.hordeDefense,7),points=defenseBuilt(g);
 const padding=Math.min(10,(z.r??12)*.6);
 const contains=s=>Math.abs(z.x-s.x)<=s.hw+padding&&Math.abs(z.y-s.y)<=s.hh+padding;
 const trap=points.find(s=>s.defenseId==="trap"&&hordeTrapBit(s.id)&&!hordeTrapSpent(g,s.id)&&contains(s));
 const barricadeMask=boundedHordeInt(z.hordeBarricades,0xfffff);
 const barricadeBit=id=>{
  const n=Number(/^defense-barricade-(0[1-9]|1[0-9]|20)$/.exec(id)?.[1]);
  return n?1<<(n-1):0;
 };
 const barrier=!trap&&points.find(s=>{
  if(s.defenseId!=="barricade")return false;
  const bit=barricadeBit(s.id);
  if(!bit)return !(prior&hordeKinds.barricade)&&contains(s);
  return !(barricadeMask&bit)&&DEFENSE.barricadeContact(s,z.x,z.y,padding);
 });
 const spot=trap||barrier;
 if(!spot)return false;
 noteHordeContact(g,z);
 if(barrier&&z.hordeFront?.band==="facade"){
  const bit=barricadeBit(barrier.id);
  if(bit)z.hordeBarricades=barricadeMask|bit;
  z.hordePinned=.12;
  const graze=Math.max(0,Math.min(6,z.hp-1));
  if(graze>0)hurtZombie(z,graze,"defense");
  return true; // The wide front can force through spikes; firm shoulder hits keep original rules.
 }
 if(barrier)z.hordeBarricades=barricadeMask|barricadeBit(barrier.id);
 z.hordeDefense=prior|hordeKinds[spot.defenseId];
 if(!prior)g.horde.blocked=Math.min(hordeRules(g.horde).maximum,g.horde.blocked+1);
 if(trap){
  g.horde.trapMask=boundedHordeInt(g.horde.trapMask,GATE_TRAP_MASK)|hordeTrapBit(trap.id);
  zombieSound("zombieWallImpact",z,.68);
 }
 z.hordePinned=trap?1.8:1.6;
 z.isWalking=false;z.isStriking=false;
 hurtZombie(z,trap?113:58,"defense");
 if(trap&&g===game)persist();
 return true;
}
function drawTrenchFallingZombie(g,z,art,now){
 const f=z.trenchFall;
 if(!Number.isFinite(f.age)||!Number.isInteger(f.sector))return false;
 const at=trenchSweep(g,z,f,f,f.sector);
 if(!at)return false;
 const t=f.age,depth=trenchEase((t-.06)/.36);
 const scale=1-.08*depth;
 ctx.save();
 if(depth>.06){
  ctx.beginPath();ctx.rect(z.x-56,at.aY-98,112,106);ctx.clip();
 }
 ctx.translate(z.x,z.y+depth*(z.type==="crawler"?31:45));
 ctx.rotate((z.lookX||.72)*Math.sin(Math.PI*trench01(t/.68))*.51);
 ctx.scale(scale,scale);
 ctx.globalAlpha=1-.92*trenchEase((t-.42)/.28);
 const poses={dx:z.lookX,dy:z.lookY,moving:t<.44,attack:false,now};
 ctx.translate(-z.x,-z.y);
 if(!art?.draw(ctx,z,poses)&&PI_MODE){
  ctx.fillStyle="#75806a";ctx.beginPath();ctx.ellipse(z.x,z.y-11,z.r*.75,z.r*1.1,-.21,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
 if(t>.22&&t<.76){
  const age=(t-.22)/.54;
  for(let i=0;i<9;i++){
   const a=i*2.399,travel=5+(i%3)*4+age*13;
   ctx.save();ctx.globalAlpha=(1-age)*(.28+i%3*.08);ctx.fillStyle=i%2?"#b38c62":"#91704f";
   ctx.beginPath();ctx.ellipse(at.aX+Math.cos(a)*travel,at.aY+Math.sin(a)*travel*.46-age*8,1.6+(i%3)*1.05,1.1+i%3*.57,.1,0,Math.PI*2);ctx.fill();ctx.restore();
  }
 }
 return true;
}
function hordeHasPermanentDefense(){return save.hordeChallenge?.result==="won"&&DEFENSE.read(save.defensePrep).step===DEFENSE.stages.length;}
function hordeOutcome(g){
 if(!g.horde)return null;
 if(g.health<=0||facilityCondition("hq")<=0)return "lost";
 const live=g.zombies.some(z=>!z.dead&&z.horde),until=hordeDeadline(g),rules=hordeRules(g.horde);
 if(g.elapsed+1e-7>=until)return g.horde.sent===rules.maximum&&g.horde.blocked>=HORDE.blocked&&!live?"won":"lost";
 if(!Number.isFinite(until)&&g.horde.sent===rules.maximum&&!live)return "lost"; // Gunfire alone never triggered the battlefield defenses.
 return null;
}
function applyHordeOutcome(g,outcome){
 const q=g.horde;if(!q||outcome!=="won"&&outcome!=="lost")return null;
 g.horde=null;g.hordeGatePlan=null;save.hordeChallenge={...q,result:outcome};
 if(outcome==="lost"){
  // Ruins are repairable. Keep account state, purchases, items, building levels and foundation IDs.
  for(const b of g.barricades)if(b.hp>0&&b.site){CYCLE.tag(g.raid,"walls",b.site);CYCLE.tag(g.raid,"broken",b.site);}
  g.barricades=[];
  for(const f of buildings)if(level(f.id)>0){(save.conditions??={})[f.id]=0;CYCLE.tag(g.raid,"buildings",f.id);}
  delete save.defensePrep;delete save.defenseBriefed;delete save.trenchRemains;g.defenseView=null;
  if(save.waypoint==="defense-prep")delete save.waypoint;
 }
 return outcome;
}
function hordeDawnNote(outcome){
 return outcome==="won"?defenseText("صمد الملجأ أمام "+save.hordeChallenge.sent+" زومبي. الخندق يبقى دفاعًا دائمًا، والبوابة الجنوبية هي المدخل الوحيد.","The shelter held against "+save.hordeChallenge.sent+" zombies. The trench remains a permanent defense, with the south gate as the only entrance."):
  defenseText("انهار السور والخندق، وتحتاج مباني الملجأ إلى إصلاح. حسابك وفريقك وعملاتك ومشترياتك محفوظة.","The wall and trench fell, and shelter buildings need repair. Your account, crew, currencies and purchases are safe.");
}

function defenseGlyphPath(id){return DEFENSE.art(id.replace(/^defense-/,""));}
function availableDiggers(){
 return (CREW?.roles||[]).map(r=>r.id).filter(id=>save.crew?.members?.[id]?.assigned&&(id!=="scout"||!crewScoutAway()));
}

const BUILD_REV="259", AUTO_APPROACH=170, PLAN_PHASE=.28, BASE_LAYOUT=7;
const PI_NETWORK=!!$("piLoginGate");
const PI_MODE=false; // Original 2 gameplay render path, not a login switch.
const ORIGINAL_PLAYSTYLE=document.body?.dataset?.originalAudit==="2";
const ORIGINAL_GEM_SHOP=ORIGINAL_PLAYSTYLE&&!PI_NETWORK;
const WORLD_LIFE=!PI_MODE?window.LastShelterLivingWorld:null;
const HOUSE_FLOOR=!PI_MODE?window.LastShelterHouseFloor:null;
const LOGISTICS=!PI_MODE?window.LastShelterLogistics:null;
const PLACE_ART=!PI_MODE?window.LastShelterPlaceArt:null;
if(!PI_MODE){
 $("gameScreen")?.classList?.add("original-edge-layout");

}
const originalSurvivorSheets=()=>!PI_MODE?window.LastShelterSurvivorV150:null;
const FIELD_ACTIONS=!PI_MODE?window.LastShelterFarmActions:null;

const equipmentIcon=id=>originalSurvivorSheets()?.icon(id);
const equipmentGlyph=(id,fallback=id)=>equipmentIcon(id)?`<img class="ui-glyph" src="${equipmentIcon(id)}" alt="" draggable="false">`:glyph(fallback);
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
const defaults={coins:120,...(ORIGINAL_GEM_SHOP?{gems:0}:{}),crew:CREW?.read(),armory:readArmory(null),forage:{...emptyForage},wood:80,scrap:55,stone:0,med:3,upgrades:{hq:1,wall:0,bench:0,health:0,scavenger:0,workshop:0,sentinel:0,"sentinel-2":0,sawmill:0,mason:0,cistern:0,"produce-store":0,restaurant:0},
 playerXP:0,accountXP:0,totalKills:0,night:1,energy:100,energyDay:0,energyRegenAt:0,sprintDistance:0,bestNight:0,recyclingAt:0,sawmillAt:0};
let save=load(),game=null,arenaSave=null,constructionSave=null,raf=0,last=0,keys={},sound=save.soundEnabled!==false,audio=null;
window.LastShelterWildlifeAudio?.listen?.(()=>game?.player);
function homeMusicReady(){return !!(!document.hidden&&$("home")?.classList?.contains?.("active")&&!$("app")?.hidden);}
function unlockSound(uiOnly=Boolean(game?.hordeCardTrial||game?.doorTrial||(game?.fogRescue&&!game.fogRescue.campaign)||game?.vehicleLab)){
 if(!sound||typeof window==="undefined")return;
 const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return;
 try{
  if(!audio||audio.state==="closed")audio=new Context();
  if(audio.state==="suspended")audio.resume().catch(()=>{});
  window.LastShelterGameAudio?.setMuted(!sound);
  window.LastShelterGameAudio?.attach(audio,{natureGain:PI_MODE?1:.70,uiOnly});
  if(homeMusicReady())window.LastShelterGameAudio?.menu?.(true);
  window.LastShelterAudio?.setMuted(!sound);
  if(uiOnly!==true)window.LastShelterAudio?.init(audio);
 }catch(_){}
}
function playSfx(name,settings){
 if(!sound||typeof window==="undefined")return;
 const mixer=window.LastShelterGameAudio;
 if(mixer?.play(name,settings))return true;
 const oldName=({eventLevelUp:"eventRank",eventMedkitOpen:"heal",eventLocked:"ui_error",pistol:"shot",rifle:"shot",bow:"wood",melee:"attack",arrow_hit:"mine",harvest:"pickup",cook:"pickup",water_crop:"button",coins:"pickup",mission:"pickup",ui_confirm:"button",radio:"button"})[name]??name;
 const played=window.LastShelterAudio?.play(oldName,settings);
 if(!played){
  const fallback={eventCraft:"pickup",eventLoot:"pickup",eventDamage:"melee",zombieWallImpact:"zombieAttack"}[name];
  if(fallback)return playSfx(fallback,settings);
 }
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
// Preserve stored building supplies once when upgrading a save from the retired pickup.
function retireVehicleFromSave(record){
 if(CAR&&!PI_MODE){if(record.vehicle)record.vehicle=CAR.read(record.vehicle,WW,HH);if(record.towTruck)record.towTruck=TOW?.read(record.towTruck,WW,HH)??null;return record;}
 const retired=record.vehicle;
 if(retired&&retired.owned===true&&retired.cargo&&typeof retired.cargo==="object"){
  let slots=50;
  for(const id of ["wood","scrap","stone"]){
   const cargo=retired.cargo[id];
   const amount=Number.isFinite(cargo)?Math.min(slots,Math.max(0,Math.trunc(cargo))):0;
   if(amount){
    const held=Number.isFinite(record[id])?Math.max(0,Math.trunc(record[id])):0;
    record[id]=Math.min(Number.MAX_SAFE_INTEGER,held+amount);slots-=amount;
   }
  }
 }
 delete record.vehicle;
 if(typeof record.waypoint==="string"&&/^vehicle-(?:wreck|depot|part-[\w-]+)$/.test(record.waypoint))delete record.waypoint;
 return record;
}
function load(){
 try{
  const fresh=localStorage.getItem(SAVEKEY),prev=fresh?null:(LEGACY?JSON.parse(localStorage.getItem(LEGACY)||"null"):null);
  if(fresh){const data=JSON.parse(fresh);const skills=SKILLS?.read(data.skills);return retireVehicleFromSave({...defaults,...data,totalKills:readTotalKills(data.totalKills),skills,fieldPouch:SKILLS?.pouch(data.fieldPouch,skills?.carry),crew:CREW?.read(data.crew)??data.crew,armory:readArmory(data),hunt:HUNT?.read(data.hunt)??data.hunt,forage:readForage(data.forage),stone:Number.isFinite(data.stone)?Math.max(0,Math.floor(data.stone)):0,upgrades:readUpgrades(data.upgrades),legacyFireLevel:preservedFireLevel(data.legacyFireLevel??data.upgrades?.gun)})}
  if(prev){
   const record=prev.stageOneConstruction,oldWalls=Array.isArray(record?.walls)?record.walls:[],oldTrees=Array.isArray(record?.trees)?record.trees:[];
   const upgrades=readUpgrades(prev.upgrades), builtLevels=Object.entries(upgrades).filter(([id])=>id!=="hq").reduce((a,[_,v])=>a+(Number(v)||0),0);
   return {...defaults,armory:readArmory(prev),wood:prev.wood??80,scrap:prev.scrap??55,med:prev.med??3,energy:prev.energy??100,
    energyDay:prev.energyDay??0,sprintDistance:0,recyclingAt:prev.recyclingAt??0,sawmillAt:prev.sawmillAt??0,upgrades,legacyFireLevel:preservedFireLevel(prev.upgrades?.gun),playerXP:Math.max(0,(prev.bestKills||0)*6),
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
 // Only an earned survivor level restores energy. Keep any paid surplus and
 // discard the old partial regeneration interval once the meter is full.
 if(next>old&&energyRegenAllowed()){
  save.energy=Math.max(ENERGY_REGEN_CAP,Number.isFinite(save.energy)?save.energy:0);
  save.energyRegenAt=0;
 }
 if(game&&next>old)syncSurvivorStats(game);
 if(game&&now>prior){playSfx("eventLevelUp",{gain:.67});toast("الحساب وصل إلى المستوى "+now+" · راجع الفتح الجديد")}
 else if(game&&next>old){playSfx("eventLevelUp",{gain:.54});toast("الشخصية وصلت إلى المستوى "+next);}
}
const ENERGY_REGEN_CAP=100, ENERGY_REGEN_MS=5*60*1000;
// Persist a wall-clock checkpoint, not a daily refill. A full meter has no
// pending regeneration, and excess purchased energy is never truncated.
function settleEnergy(record,now=Date.now()){
 if(!record||!Number.isFinite(record.energy)||!Number.isFinite(now)||now<=0)return false;
 if(record.energy>=ENERGY_REGEN_CAP){
  if(record.energyRegenAt===0)return false;
  record.energyRegenAt=0;return true;
 }
 const at=record.energyRegenAt;
 // energyDay only marked the old daily refill, not the time of expenditure.
 // For a legacy save, preserve its balance and start its first new interval now.
 if(!Number.isFinite(at)||at<=0){record.energyRegenAt=now;return true;}
 // Never move the checkpoint backwards or grant energy twice after a clock rollback.
 if(now<at)return false;
 const restored=Math.floor((now-at)/ENERGY_REGEN_MS);
 if(restored<1)return false;
 record.energy=Math.min(ENERGY_REGEN_CAP,record.energy+restored);
 record.energyRegenAt=record.energy>=ENERGY_REGEN_CAP?0:at+restored*ENERGY_REGEN_MS;
 return true;
}
function energyRegenAllowed(){
 return !(game?.lab||game?.buildTrial||game?.photoStudio||game?.vehicleLab||arenaSave||constructionSave||window.LastShelterCloudSave?.restoring)
  &&(!PI_NETWORK||!!window.LastShelterPiLogin?.isVerified())&&(!window.LastShelterLegal||window.LastShelterLegal.ready());
}
function energy(){
 if(energyRegenAllowed()&&settleEnergy(save))persist();
 return save.energy;
}
function refreshEnergyClock(){
 if(document.hidden||!energyRegenAllowed())return;
 const current=String(energy());
 for(const id of ["homeEnergy","energy"]){
  const node=$(id);if(node&&node.textContent!==current)node.textContent=current;
 }
}
function capture(){
 const g=game;if(!g)return;
 if(g.work?.gateSupply)save.gateSupply=gateSupplyCheckpoint(g.work.gateSupply);
 if(g.horde)save.hordeChallenge={...g.horde};
 if(g.driving&&vehicleEnabled(g)){const driven=g.towDriving?save.towTruck:vehicleData();driven.x=g.player.x;driven.y=g.player.y;}
 const p=g.player,saveSpot=(g.fortVisit||g.fortHidden)&&FORT?{...p,...FORT.exit}:g.towerRide?.entry||g.homeRoom?.outside||p;
 save.base={layout:BASE_LAYOUT,ever:[...g.built],walls:g.barricades.filter(w=>w.hp>0).map(w=>({...w})),
  trees:Object.fromEntries(g.trees.filter(t=>t.cut).map(t=>[t.id,t.regrow])),
  rocks:Object.fromEntries(g.rocks.filter(r=>r.cut).map(r=>[r.id,r.regrow])),
  nodeYield:Object.fromEntries([...g.trees,...g.rocks].filter(t=>!t.cut&&savedNodeYield(t.harvestLeft)).map(t=>[t.id,t.harvestLeft])),
  mining:g.work?.target.kind==="rock"?{id:g.work.target.id,time:g.work.walk?(g.work.savedTime||0):g.work.time}:null,
  defenseJob:g.work?.target.kind==="horde-prep"?{id:g.work.target.defenseId,sector:g.work.target.sector,transitFrom:g.work.trenchTransit,movingFronts:g.work.trench?2:undefined,time:g.work.walk?(g.work.savedTime||0):g.work.time}:null,
  pendingWall:g.work&&["wall","reinforce","repair"].includes(g.work.target.kind)?{id:g.work.target.site||g.work.target.id,kind:g.work.target.kind,time:g.work.walk?(g.work.savedTime||0):g.work.time}:null,
  forageRemainders:Object.fromEntries([...g.forage,...g.caches].filter(f=>f.remaining).map(f=>[f.id,f.remaining])),
  forageCooldowns:Object.fromEntries([...g.forage,...g.caches].filter(f=>f.nextAt>Date.now()).map(f=>[f.id,f.nextAt])),
  player:{x:saveSpot.x,y:saveSpot.y,dirX:p.dirX,dirY:p.dirY},health:g.health,packTime:g.packTime,packDelay:g.packDelay,packCursor:g.packCursor,
  phase:g.phase,elapsed:g.elapsed,kills:g.kills,spawn:g.spawn,spawnSerial:g.spawnSerial,nightRosterCursor:g.nightRosterCursor,leaderSpawned:!!g.leaderSpawned,storyWatch:g.storyWatch,raid:g.raid,assault:!!g.assault,defenseWatch:g.defenseWatch,
  construction:g.work&&!g.work.target.kind?{id:g.work.target.id,level:level(g.work.target.id),time:g.work.walk?(g.work.savedTime||0):g.work.time}:null,
  roamingPack:campaignRoamingHorde(g)?REMOTE_ROAMERS.campaignRecord(g.nightPatrols)??g.roamingCheckpoint:undefined,
  zombies:g.zombies.filter(z=>!z.dead).map(z=>({...z})),supplies:g.supplies.filter(outsideSupply).map(s=>({...s}))};
}
function wallet(){return COINS?.read(save.coins)??120}
function earnCoins(reason,night){
 if(!COINS||game?.lab)return 0;
 const amount=COINS.reward(reason,night);
 if(amount){save.coins=COINS.read(wallet()+amount);if(reason!=="kill"&&typeof document!=="undefined"&&document.body?.dataset?.originalAudit==="2")playSfx("coins",{gain:.67});}
 return amount;
}
function leaderboardStats(){
 if(game?.lab||game?.buildTrial||game?.photoStudio||arenaSave||constructionSave)return null;
 return {level:character(),kills:readTotalKills(save.totalKills),coins:wallet()};
}
function persist(){
 if(window.LastShelterCloudSave?.restoring)return;
 if(PI_NETWORK&&!window.LastShelterPiLogin?.isVerified())return;
 if(window.LastShelterLegal&&!window.LastShelterLegal.ready())return;
 if(game?.lab||arenaSave||constructionSave)return;
 if(energyRegenAllowed())settleEnergy(save);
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
  (toast.queue??=window.LastShelterNotices.create(el,{quiet:!PI_MODE})).push(msg,options);
  return;
 }
 el.textContent=msg;el.classList.add("show");clearTimeout(toast.tm);
 toast.tm=setTimeout(()=>{el.textContent="";el.classList.remove("show");},2600);
}
function show(id){if(id!=="gameScreen"){fogArrivalPanel(null);window.LastShelterHordeCinema?.hide($("hordeCinematic"));endDefenseBriefing(game);$("gameScreen")?.classList?.remove("defense-briefing-active");defenseBriefingPanel(null,null);}toast.queue?.clear();keys={};resetPad();clearAttack();if(id!=="gameScreen"&&id!=="home")window.LastShelterGameAudio?.stop();if(id==="gameScreen")window.LastShelterGameAudio?.menu?.(false);window.LastShelterPlayHud?.reset();document.querySelectorAll(".screen").forEach(x=>x.classList.remove("active"));$(id).classList.add("active");document.body.classList.toggle("game-active",id==="gameScreen");if(id==="home"&&sound)window.LastShelterGameAudio?.menu?.(true)}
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
const FIELD_LOAD_KEYS=["wood","scrap","stone","med",...Object.keys(FORAGE_TYPES)];
const WOOD_PER_TREE=14,TREE_RECOVERY=18*60_000;
const STONE_PER_ROCK=8, STONE_WALL_COST=8, STONE_WALL_HP=55, ROCK_RECOVERY=20*60_000;
const gateAnimations=new WeakMap(), GATE_MOTION_MS=360, REPAIR_HP=50, REPAIR_WOOD=3;
const wallHP=(b)=>145+20*level("wall")+35*level("mason")+(b?.reinforced?STONE_WALL_HP:0);
function openedRing(){return Math.max(0,Math.min(2,Math.trunc(save.expandedRings)||0))}
// The outermost completed ring is the one permanent perimeter. The next ring is
// visible while it is under construction, with the old perimeter protecting the camp.
function activePerimeter(){return ringFinished(2)?2:ringFinished(1)?1:0}
function alignFinishedTrenchToWall(){
 if(!DEFENSE||PI_MODE||!save.defensePrep)return;
 const old=DEFENSE.read(save.defensePrep),ring=activePerimeter();
 const prep=clearedEntrance()?CLEAR_GATE.preparation(old,DEFENSE.stages.length):old;
 if(old.step>=2&&ring>old.ring)save.defensePrep={...prep,ring};
 else if(prep!==old)save.defensePrep=prep;
 if(clearedEntrance()&&old.step>=2){delete save.gateSupply;if(save.waypoint==="defense-prep")delete save.waypoint;}
}
// Field loot uses the actual physical wall bounds, not the enlarged defense/return zone.
function inShelterLootZone(x,y,ring=activePerimeter(),margin=0){
 const {bx,by}=circleConfigs[ring];
 return Math.abs(x-HOME_X)<=bx+margin&&Math.abs(y-BASE_H/2)<=by+margin;
}
function trenchResourceBlocked(resource,pad=10,g=game){
 if(!DEFENSE||PI_MODE||!g||g.lab||g.photoStudio||!save.defensePrep||save.defensePrep.step<1||
    !Number.isFinite(resource?.x)||!Number.isFinite(resource?.y))return false;
 const ring=DEFENSE.read(save.defensePrep).ring;
 if(g.trenchResourceSpace?.ring!==ring){
  const points=DEFENSE.perimeter(save.defensePrep,HOME_X,BASE_H/2,circleConfigs);
  g.trenchResourceSpace={ring,points};
 }
 const P=g.trenchResourceSpace.points;
 if(P.length<2)return false;
 const r=46+Math.min(20,Math.max(0,pad)),{x,y}=resource;
 if(x<P[1].x-r||x>P[3].x+r||y<P[2].y-r||y>P[1].y+r)return false;
 for(let i=1;i<P.length;i++){
  const a=P[i-1],b=P[i];
  const dx=Math.max(0,Math.min(a.x,b.x)-x,x-Math.max(a.x,b.x)),dy=Math.max(0,Math.min(a.y,b.y)-y,y-Math.max(a.y,b.y));
  if(dx*dx+dy*dy<=r*r)return true;
 }
 return false;
}
function trenchTreeBlocked(t,g=game){
 if(!DEFENSE||!g||!save.defensePrep?.step)return false;
 return trenchResourceBlocked(t,14,g)||trenchResourceBlocked({x:t.x,y:t.y-47},17,g)||
  trenchResourceBlocked({x:t.x,y:t.y-80},16,g);
}
function outsideSupply(s){
 if(!s||s.dead||!Number.isFinite(s.x)||!Number.isFinite(s.y))return false;
 if(s.harvest)return ["wood","stone"].includes(s.type)&&Number.isInteger(s.remaining)&&s.remaining>0&&s.remaining<=60;
 return s.life>0&&!inShelterLootZone(s.x,s.y,activePerimeter(),30)&&!trenchResourceBlocked(s,8);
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
 alignFinishedTrenchToWall();
 retireInnerWalls(game);
 game.supplies=game.supplies.filter(outsideSupply);
 playSfx("eventVictory",{gain:.59});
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
 const tr=(ar,en)=>localizedUiText(ar,en);
 const identity=ORIGINAL_PLAYSTYLE?`<header class="profile-identity" data-no-i18n><img src="assets/crew/survivor-portrait-v121.webp" alt=""><div><small>${tr("ملف اللاعب","PLAYER PROFILE")}</small><h2>${tr("الناجي","Survivor")}</h2><p><span>${tr("مستوى الحساب","Account level")}</span> <bdi>${a}</bdi> · <span>${tr("مستوى الشخصية","Character level")}</span> <bdi>${c}</bdi></p></div></header>`:`<h2>تقدّم الملجأ</h2>`;
 const progress=(xp,l,need)=>l>=50?"أقصى مستوى":`${xp-need(l)} / ${need(l+1)-need(l)} خبرة للمستوى التالي`;
 const roster=buildings.map(f=>{
  const l=level(f.id),status=l?`المستوى ${l}`:unlockedBuilding(f)?"جاهز للبناء":(expansionPlots[f.id]&&!ringFinished(expansionPlots[f.id].ring))?`يتطلب إكمال الحلقة ${expansionPlots[f.id].ring+1}`:`يفتح عند مستوى الحساب ${f.unlock}`;
  return `<li>${glyph(f.icon)}<span><b>${f.name}</b><small>${status}</small></span>${!unlockedBuilding(f)?glyph("lock","roster-lock"):""}</li>`;
 }).join("");
 showModal(`<div class="building-panel">
  ${identity}<p>الحفظ محلي على هذا المتصفح</p>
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
  carry:LOGISTICS?LOGISTICS.used(fieldCargo())+" / "+carryCapacity():carried+" / "+SKILLS.carryLimit(ranks.carry),stamina:SKILLS.staminaSeconds(ranks.stamina).toFixed(1)+" "+worldText("ثانية")};
 showModal(`<section class="building-panel facility-sheet survivor-skills" aria-labelledby="skillsTitle">
  <header class="facility-header"><div class="survivor-skills-identity"><span class="survivor-skills-portrait"><img src="${(PI_MODE||ORIGINAL_GEM_SHOP)?"assets/crew/survivor-portrait-v121.webp":"assets/survivor-v150/portrait-v151.webp"}" alt="" decoding="async"></span><div><h2 class="facility-title" id="skillsTitle" tabindex="-1">${glyph("character")} مهارات الناجي</h2><p>نقطة مهارة لكل مستوى جديد للشخصية. لا تُشترى النقاط بالعملات.</p></div></div><b class="facility-level"><bdi id="skillsPoints">${points}</bdi> نقاط متاحة</b></header>
  <div class="bag-body skills-body" id="skillsBody" tabindex="0">
   <ul>${SKILLS.list.map(q=>{
    const automatic=q.id==="carry"&&!!LOGISTICS;
    const cap=automatic||ranks[q.id]>=SKILLS.rankMax||q.id==="health"&&healthMaximum()>=200;
    return `<li><img src="assets/ui/icons/${q.icon}" alt="" class="ui-glyph"><div><b>${q.name}</b><p>${q.id==="carry"&&LOGISTICS?defenseText("سعة الحقيبة تزيد تلقائيًا مع مستوى الشخصية، إلى ٦٠ عند المستوى ٢٠.","Backpack capacity grows with character level, up to 60 at level 20."):q.info}</p><bdi>${details[q.id]}</bdi></div>
     <div class="skill-up"><bdi>${ranks[q.id]} / ${SKILLS.rankMax}</bdi><button type="button" class="secondary" id="skill-${q.id}" ${cap||!points?"disabled":""}>${automatic?defenseText("تلقائي","Automatic"):cap?"الحد الأقصى":"ترقية"}</button></div></li>`;
   }).join("")}</ul>
  </div>
  <footer class="facility-footer"><div class="building-actions"><button class="primary" type="button" id="skillsClose">${back?"العودة إلى فريق الملجأ":"إغلاق"}</button></div></footer></section>`);
 attachFarmScroll($("skillsBody"),true);
 for(const q of SKILLS.list)$("skill-"+q.id).onclick=()=>{
  if(q.id==="carry"&&LOGISTICS)return;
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
// Old saves sometimes contain expanded buildings without the matching wall ring.
 // Keep those buildings, with a compact fallback plan entirely inside the current wall.
const compactShelterPlots=Object.freeze({
 hq:[0,-116],bench:[-200,-121],health:[200,-121],
 workshop:[-245,-33],cistern:[245,-33],sentinel:[112,-36],"sentinel-2":[-112,-36],
 sawmill:[-230,57],scavenger:[223,61],mason:[249,170],
 restaurant:[-210,159],"produce-store":[126,140]
});
function effectivePlot(f){
 const plot=expansionPlots[f.id];
 if(PI_MODE)return plot?{...f,...plot}:f;
 const ring=activePerimeter();
 const compact=Object.entries(expansionPlots).some(([id,p])=>p.ring>ring&&
  (level(id)>0||save.legacyPlots?.includes(id)));
 if(!compact)return plot?{...f,...plot}:f;
 const [dx,dy]=compactShelterPlots[f.id]??[f.dx,f.dy];
 return {...f,...plot,dx,dy,x:HOME_X+dx,y:BASE_H/2+dy};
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
// Every workbench level improves salvage/refining output, not merely its appearance.
const benchBonus=l=>Math.min(10,Math.max(0,Math.trunc(l)||0));
// HQ logistics include reinforcement for all shelter buildings. It does not affect fences or player health.
const shelterReinforcement=(l=level("hq"))=>Math.min(19,Math.max(0,(Math.trunc(l)||1)-1))*1.5;
const shelterStructureDamage=damage=>damage*(1-shelterReinforcement()/100);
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
 if(!l)return [defenseText("لم يُبنَ بعد","Not built yet")];
 switch(id){
  case "hq":{const n=shelterReinforcement(l);return [defenseText("ضرر الزومبي على مباني الملجأ: −"+n+"٪","Zombie damage to shelter buildings: −"+n+"%")];}
  case "bench":return [defenseText("خردة أو حجر إضافي في وصفات التفكيك: +"+(benchBonus(l)+(perks(id,l).craftMaterial||0)),"Extra scrap or stone per salvage recipe: +"+(benchBonus(l)+(perks(id,l).craftMaterial||0)))];
  case "health":{const hp=healthMaximum(l),med=medHeal(l);return [defenseText("أقصى صحة: "+hp+" / 200","Maximum health: "+hp+" / 200"),defenseText("العلاج من كل حقيبة: "+med+" صحة","Healing per medkit: "+med+" HP")];}
  case "scavenger":return [defenseText("خشب وخردة إضافيان عند النجاة حتى الفجر: +"+8*l+"٪","More wood and scrap for surviving the night: +"+8*l+"%") ];
  case "workshop":{const q=facilitySupply.workshop.yield(l);return [defenseText("كل ٤ دقائق: "+q.wood+" خشب و"+q.scrap+" خردة","Every 4 min: "+q.wood+" wood and "+q.scrap+" scrap")];}
  case "sentinel":case "sentinel-2":{const q=patrol(l);return [defenseText("الضرر لكل زومبي: "+q.damage,"Damage per zombie: "+q.damage),defenseText("المدى: "+q.range,"Range: "+q.range),defenseText("الفاصل بين الضربات: "+q.interval.toFixed(2)+" ث","Attack interval: "+q.interval.toFixed(2)+" s"),defenseText("عدد الأهداف في الضربة: "+q.targets,"Targets per attack: "+q.targets)];}
  case "sawmill":{const q=facilitySupply.sawmill.yield(l);return [defenseText("كل ٤ دقائق: "+q.wood+" خشب","Every 4 min: "+q.wood+" wood")];}
  case "mason":return [defenseText("متانة إضافية لكل قطعة سور: +"+35*l,"Durability per wall segment: +"+35*l)];
  case "cistern":return [defenseText("وقت النمو للمحاصيل عند ريّها بعد الترقية: −"+l*10+"٪","Growth time for crops watered after upgrading: −"+l*10+"%")];
  case "restaurant":{const recipes=KITCHEN?.recipes??[],crops=FARM?.crops??[],n=recipes.filter(r=>r.unlock<=l).length;return [defenseText("وصفات مفتوحة: "+n+" / "+recipes.length,"Recipes available: "+n+" / "+recipes.length),...crops.filter(c=>c.unlock===l).map(c=>defenseText("زراعة جديدة: "+c.name,"New crop: "+worldText(c.name))),...recipes.filter(r=>r.unlock===l).map(r=>defenseText("وصفة جديدة: "+r.name,"New recipe: "+worldText(r.name)))];}
  case "produce-store":return [defenseText("وحدات إضافية لكل حقل عند الحصاد: +"+l,"Extra units harvested per plot: +"+l)];
  default:return [];
 }
}
const facilityPerkEnglish=Object.freeze({
 chopWood:n=>"+".concat(n," wood per felled tree"),
 mineStone:n=>"+".concat(n," stone per mined rock"),
 cacheScrap:n=>"+".concat(n," scrap in compatible supply caches"),
 dawnCoins:n=>"+".concat(n," coins on surviving until dawn"),
 dawnMed:n=>"+".concat(n," medkit on surviving until dawn"),
 buildingEnergyDiscount:n=>"Up to ".concat(n," less energy per building project"),
 craftCloth:n=>"+".concat(n," cloth from wild crafting ingredients"),
 craftMed:n=>"+".concat(n," medkit from wild crafting ingredients"),
 dawnHeal:n=>"+".concat(n," HP restored on surviving until dawn"),
 recycleStone:n=>"+".concat(n," stone in each recycling batch"),
 towerSlowPercent:(n,e)=>"Tower hits slow zombies by ".concat(n,"% for ",e.towerSlowSeconds," s"),
 wallWoodDiscount:n=>n+" less wood per permanent wall segment",
 repairHp:n=>"+".concat(n," durability restored per wall repair"),
 waterEnergyRestore:n=>"+".concat(n," energy when watering an unwatered plot"),
 harvestSeeds:n=>"+".concat(n," seed per harvest"),
 mealEnergy:n=>"+".concat(n," energy from cooked meals")
});
function facilityPerkLines(id,l){
 const e=perks(id,l);
 if(defenseLanguage()==="ar"){
  // Material bonus is already included in the workbench's live salvage output.
  return (PERKS?.lines(id,l)||[]).filter(line=>(id!=="bench"||!line.includes("الخردة أو الحجر"))&&(!HOUSE_FLOOR||!line.includes("صناديق الخريطة")));
 }
 return Object.entries(facilityPerkEnglish).flatMap(([key,describe])=>e[key]>0&&(!HOUSE_FLOOR||key!=="cacheScrap")?[describe(e[key],e)]:[]);
}
function benefits(id,l){return [...basicBenefits(id,l),...facilityPerkLines(id,l)]}
function facilityRequirements(c,req,duration,active){
 if(active)return '<aside class="facility-requirements" data-no-i18n><strong>'+defenseText("الموارد مدفوعة لهذه الترقية","Resources paid for this upgrade")+'</strong></aside>';
 const row=(icon,ar,en,stock,needed)=>needed>0?`<li data-short="${stock<needed}">${glyph(icon)}<span>${defenseText(ar,en)}</span> <bdi dir="ltr">${stock} / ${needed}</bdi></li>`:"";
 const heading=defenseText("متطلبات البناء والترقية","Build and upgrade requirements");
 const balance=defenseText("المتوفر / المطلوب","Available / required");
 return `<aside class="facility-requirements" data-no-i18n aria-label="${heading}">
 <header><strong>${heading}</strong><small>${balance}</small></header>
 <ul>${row("wood","خشب","Wood",save.wood,c.w)}${row("scrap","خردة","Scrap",save.scrap,c.s)}${row("stone","حجر","Stone",save.stone,c.stone)}${row("energy","طاقة","Energy",energy(),c.e)}${row("account","مستوى الحساب","Account level",account(),req)}<li>${glyph("timer")}<span>${defenseText("مدة العمل","Build time")}</span> <bdi>${duration}</bdi></li></ul></aside>`;
}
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
function sites(){return [...facilities(),...game.trees.filter(t=>!t.cut&&!trenchTreeBlocked(t)),...game.rocks.filter(r=>!r.cut&&!trenchResourceBlocked(r,18)),...game.wallSites.filter(t=>!game.barricades.some(b=>b.site===t.id))]}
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
function playerGateDefenseSolids(g,focus){
 return focus===g?.player&&save.defensePrep?.step>=3?defenseBarricadeSites(g):[];
}
// Match the trunk and its exposed roots, not the whole canopy sprite.
function harvestTreeFootprint(t){
 return [{x:t.x,y:t.y+2,hw:14,hh:7,harvestTrunk:true},
         {x:t.x,y:t.y-11,hw:9,hh:10,harvestTrunk:true}];
}
function harvestTreeRegrowClear(t,bodies){
 const footprint=harvestTreeFootprint(t);
 return !bodies.some(p=>footprint.some(b=>hits(p.x,p.y,p.r,b)));
}
function solids(focus=game?.player){if(game?.lab)return game.lab.obstacles;return [...facilities().filter(f=>level(f.id)>0||(game.work?.target.id===f.id&&!game.work.walk)),...game.trees.filter(t=>!t.cut&&!trenchTreeBlocked(t)).flatMap(harvestTreeFootprint),...game.rocks.filter(r=>!r.cut&&!trenchResourceBlocked(r,18)),...game.barricades.flatMap(shelterWallSolids),...playerGateDefenseSolids(game,focus),...landmarkSolids.filter(b=>!b.digResource||!trenchPropBlocked(b.digResource)),...(HUNT?[HUNT.obstacle]:[]),...frontierSolids(focus),...parkedVehicleObstacle(game),...towLandmarkSolids(game,focus),...(RIVER?.solids(focus,390)||[]),...(PONDS?.solids(focus,390)||[]),...(MARSH?.solids(focus,390)||[]),...(REGIONS?.solids(focus)||[]),...(!game?.buildTrial?FORT?.solids(focus===game?.player&&!game?.driving,(game?.fortGateSlide||0)>.9,focus)||[]:[])]}
function hits(x,y,r,b){if(b.kind==="horde-barricade")return DEFENSE.barricadeContact(b,x,y,r);let dx=Math.max(Math.abs(x-b.x)-b.hw,0),dy=Math.max(Math.abs(y-b.y)-b.hh,0);return dx*dx+dy*dy<r*r}
function trunkSeparation(x,y,b){
 const dx=Math.abs(x-b.x)-b.hw,dy=Math.abs(y-b.y)-b.hh;
 return Math.hypot(Math.max(dx,0),Math.max(dy,0))+Math.min(0,Math.max(dx,dy));
}
function moveBody(p,dx,dy,obs=solids(p)){const bounds=game?.fogRescue?FOG_BOUNDS:game?.doorTrial?(DOOR.inCamp(game.doorTrial)?DOOR.campBounds:DOOR.bounds):game?.lab?.bounds;
 const drive=!!(CAR&&game?.driving&&p===game.player);
 const blocked=(x,y,b)=>drive&&b.gateJamb
  ?(Math.max(Math.abs(x-b.x)-b.hw,0)/(CAR.DISPLAY_WIDTH/2-5))**2+(Math.max(Math.abs(y-b.y)-b.hh,0)/p.r)**2<1
  :hits(x,y,p.r,b)&&(!b.harvestTrunk||!hits(p.x,p.y,p.r,b)||
    trunkSeparation(x,y,b)<=trunkSeparation(p.x,p.y,b));
 let x=Math.max((bounds?.left||0)+p.r,Math.min((bounds?.right||WW)-p.r,p.x+dx)),y=Math.max((bounds?.top||0)+p.r,Math.min((bounds?.bottom||HH)-p.r,p.y+dy));const bx=dx&&obs.find(b=>blocked(x,p.y,b));if(!bx&&(bounds||FRONT?.insidePlayable?.(x,p.y,p.r)!==false))p.x=x;
 const by=dy&&obs.find(b=>blocked(p.x,y,b));if(!by&&(bounds||FRONT?.insidePlayable?.(p.x,y,p.r)!==false))p.y=y;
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
 const defense=defenseTarget();
 if(defense&&interactionDistance(defense)<=55)return {...defense,d:interactionDistance(defense)};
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
 if(u.kind==="horde-prep")return {w:u.wood,s:u.scrap,e:u.energy};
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
 if(u.kind&&!["wall","rock","reinforce","repair","horde-prep"].includes(u.kind))return distanceTo(u);
 const p=game.player;
 // Retain the old reach for small targets, measure larger ones from the actual foundation.
 return Math.hypot(Math.max(0,Math.abs(p.x-u.x)-u.hw),Math.max(0,Math.abs(p.y-u.y)-u.hh))+20;
}
const facilityBuildArea={bench:580,health:494,scavenger:720,workshop:667,sentinel:437,sawmill:725,mason:754,cistern:442,restaurant:1488,"produce-store":704};
const timedBuildAllowed=(g=game)=>!!(LOGISTICS&&g&&!g.lab&&!g.photoStudio&&!g.vehicleLab&&!g.fogRescue&&!g.doorTrial&&!g.ended);
const housesOnly=(g=game)=>!!(HOUSE_FLOOR&&LOGISTICS&&!PI_MODE&&g&&!g.lab&&!g.buildTrial&&!g.photoStudio&&!g.vehicleLab&&!g.fogRescue&&!g.doorTrial&&!g.hordeCardTrial);
const fieldBagAllowed=(g=game)=>timedBuildAllowed(g)&&!g.buildTrial&&!g.hordeCardTrial;
const fieldBagHere=()=>fieldBagAllowed()&&!withinCamp(game.player);
const carryCapacity=()=>LOGISTICS?.capacity(character())??0;
function fieldCargo(record=save){return LOGISTICS?.readBag(record.fieldCargo,FIELD_LOAD_KEYS)??{};}
function fieldFree(){return Math.max(0,carryCapacity()-LOGISTICS.used(fieldCargo()));}
function fullFieldBag(){
 const now=Date.now();if(now<(game.fullBagAudioAt??0))return;
 game.fullBagAudioAt=now+2600;playSfx("inventoryFull",{gain:.58});
 toast(defenseText("الحقيبة ممتلئة. توجّه إلى مخزن الموارد لتفريغها.","Backpack full. Visit the supply depot to unload."));
}
const CARGO_NAMES={wood:["خشب","Wood"],scrap:["خردة","Scrap"],stone:["حجر","Stone"],med:["إسعاف","Medkits"]};
const cargoName=k=>CARGO_NAMES[k]?defenseText(...CARGO_NAMES[k]):worldText(FORAGE_TYPES[k].label);
const storageRecord=k=>Object.hasOwn(FORAGE_TYPES,k)?save.forage:save;
const storageStock=()=>Object.fromEntries(FIELD_LOAD_KEYS.map(k=>[k,storageRecord(k)[k]||0]));
function atBagStorage(){
 if(!fieldBagAllowed()||game.driving||game.work||game.towerRide||!withinCamp(game.player))return false;
 const depot=facilities().find(f=>f.id==="scavenger");
 return !!depot&&(game.homeRoom?game.homeRoom.plan.source==="shelter"&&game.homeRoom.plan.id===depot.id:interactionDistance(depot)<=55);
}
function transferFieldCargo(direction,id,quantity){
 if(!game?.paused||!atBagStorage()||id&&!FIELD_LOAD_KEYS.includes(id))return 0;
 const result=LOGISTICS.transfer(fieldCargo(),storageStock(),carryCapacity(),FIELD_LOAD_KEYS,{direction,id,quantity});
 if(!result.count)return 0;
 for(const [k,v] of Object.entries(result.changes))storageRecord(k)[k]=v;
 save.fieldCargo=result.carried;persist();refreshHud();
 return result.count;
}
function showBagStorage(){
 if(!game?.paused||!atBagStorage())return;
 const bag=fieldCargo(),stock=storageStock(),total=LOGISTICS.used(bag),max=carryCapacity();
 const show=FIELD_LOAD_KEYS.filter(id=>stock[id]>0||bag[id]>0), selections=new Map();
 showModal(`<section class="building-panel facility-sheet depot-cargo" data-no-i18n dir="${defenseText("rtl","ltr")}" aria-labelledby="depotCargoTitle">
 <header class="facility-header"><div><h2 class="facility-title" id="depotCargoTitle">${glyph("warehouse")} ${defenseText("مخزن الموارد","Supply depot")}</h2><p>${defenseText("انقل المؤن بين المخزن والحقيبة.","Move supplies between storage and your backpack.")}</p></div></header>
 <div class="bag-body"><section class="field-carry"><h3>${defenseText("حمولة الحقيبة","Backpack load")} · <bdi>${total} / ${max}</bdi></h3><progress max="${max}" value="${total}" aria-label="${defenseText("سعة الحقيبة","Backpack capacity")}"></progress>
 ${total>max?`<p>${defenseText("أغراضك القديمة محفوظة. أفرغ الفائض قبل أخذ مؤن جديدة.","Your existing cargo is safe. Unload the excess before taking more.")}</p>`:""}</section>
 <ul class="depot-list">${show.map(k=>{
 const deposit=Math.min(bag[k]||0,999999-stock[k]),take=Math.min(stock[k],Math.max(0,max-total)),limit=Math.max(deposit,take);
 const value=limit?1:0;
 selections.set(k,{value,limit});
 const title=cargoName(k),amount=defenseText("الكمية","Amount")+": "+title;
 return `<li><strong>${title}</strong><small>${defenseText("في المخزن","In storage")}: <bdi>${stock[k]}</bdi> · ${defenseText("في الحقيبة","In backpack")}: <bdi>${bag[k]||0}</bdi></small>
 <div class="depot-actions"><div class="depot-stepper" role="group" aria-label="${amount}" dir="ltr">
 <button type="button" class="secondary" id="depot-minus-${k}" aria-label="${defenseText("إنقاص كمية","Decrease amount")}: ${title}" disabled>−</button>
 <output id="depot-qty-${k}" aria-label="${amount}">${value}</output>
 <button type="button" class="secondary" id="depot-plus-${k}" aria-label="${defenseText("زيادة كمية","Increase amount")}: ${title}" ${limit<=1?"disabled":""}>+</button></div>
 <button type="button" class="secondary" id="depot-put-${k}" ${deposit?"":"disabled"}>${defenseText("أودع","Deposit")}</button>
 <button type="button" class="primary" id="depot-get-${k}" ${take?"":"disabled"}>${defenseText("خذ","Take")}</button>
 <button type="button" class="secondary" id="depot-fill-${k}" ${take?"":"disabled"}>${defenseText("املأ بهذا","Fill with this")}</button></div></li>`;
 }).join("")}</ul>
 ${show.length?"":`<p>${defenseText("الحقيبة والمخزن فارغان.","Storage and backpack are empty.")}</p>`}</div>
 <footer class="facility-footer"><div class="building-actions"><button type="button" class="secondary" id="depot-empty" ${show.some(k=>(bag[k]||0)>0&&stock[k]<999999)?"":"disabled"}>${defenseText("أفرغ الحقيبة","Empty backpack")}</button><button type="button" class="primary" id="depot-close">${defenseText("متابعة اللعب","Resume")}</button></div></footer>
 </section>`);
 const run=(dir,k,qty,id)=>{if(!transferFieldCargo(dir,k,qty))return; const body=document.querySelector?.(".depot-cargo .bag-body"),scroll=body?.scrollTop||0;
 playSfx("eventCargo",{gain:.68});showBagStorage();
 const next=document.querySelector?.(".depot-cargo .bag-body");if(next)next.scrollTop=scroll;
 const b=$(id);(b&&!b.disabled?b:$("depot-close"))?.focus?.({preventScroll:true});
 };
 for(const k of show){
  const selection=selections.get(k),out=$("depot-qty-"+k),minus=$("depot-minus-"+k),plus=$("depot-plus-"+k);
  const step=delta=>{
   if(!selection.limit)return;
   const next=Math.max(1,Math.min(selection.limit,selection.value+delta));
   if(next===selection.value)return;
   selection.value=next;out.textContent=String(next);
   minus.disabled=next<=1;plus.disabled=next>=selection.limit;
   const other=delta>0?minus:plus;
   if(document.activeElement===(delta>0?plus:minus)&&(delta>0?plus:minus).disabled)other.focus?.({preventScroll:true});
  };
  minus.onclick=()=>step(-1);plus.onclick=()=>step(1);
  for(const [kind,dir] of [["put","deposit"],["get","take"],["fill","take"]]){
   const id="depot-"+kind+"-"+k;
   $(id).onclick=()=>run(dir,k,kind==="fill"?undefined:selection.value,id);
  }
 }
 $("depot-empty").onclick=()=>run("deposit",undefined,undefined,"depot-empty");
 $("depot-close").onclick=resumeGame;
}
function carryPickup(items,{inside=false}={}){
 if(!fieldBagHere()&&!(inside&&fieldBagAllowed()))return null;
 const max=carryCapacity(),cargo=fieldCargo(),p=LOGISTICS.take(cargo,items,max,FIELD_LOAD_KEYS);
 if(!p.count){fullFieldBag();return {count:0,left:items,picked:{}};}
 save.fieldCargo=p.carried;if(LOGISTICS.used(p.left)>0)fullFieldBag();
 return p;
}
function storeHarvest(kind,amount){
 const found=carryPickup({[kind]:amount});
 if(!found){save[kind]+=amount;return amount;}
 const left=found.left[kind];
 if(left){
  const {x,y}=game.player;
  game.supplies.push({x,y,type:kind,harvest:true,remaining:left,life:16});
 }
 return found.count;
}
const sourceResourceMode=g=>!!(PI_NETWORK&&housesOnly(g));
const savedNodeYield=n=>Number.isInteger(n)&&n>0&&n<=60?n:undefined;
function gatherFromNode(g,site,kind,full){
 if(!sourceResourceMode(g)){return {taken:storeHarvest(kind,full),exhausted:true};}
 const amount=savedNodeYield(site.harvestLeft)??full;
 const found=carryPickup({[kind]:amount});
 if(!found){save[kind]+=amount;delete site.harvestLeft;return {taken:amount,exhausted:true};}
 const left=found.left[kind]||0;
 if(left)site.harvestLeft=left;else delete site.harvestLeft;
 return {taken:found.count,exhausted:!left};
}
const supplyMed=()=>fieldBagHere()?(fieldCargo().med||0):save.med+(fieldBagAllowed()?(fieldCargo().med||0):0);
const logisticsText=n=>LOGISTICS.format(n,defenseLanguage()==="ar");
function timedJobs(){
 return LOGISTICS?(save.timedBuilds??=Object.create(null)):Object.create(null);
}
function sanitizeTimedJobs(){
 if(!LOGISTICS)return;
 save.timedBuilds=LOGISTICS.jobs(save.timedBuilds,buildings.map(b=>b.id));
 save.fieldCargo=fieldCargo();
}
function activeTimedBuild(g,id){return timedBuildAllowed(g)?timedJobs()[id]:null;}
function activeBuilderProject(g){return timedBuildAllowed(g)?Object.entries(timedJobs()).find(([,j])=>j.worker==="builder")??null:null;}
function samerCanBuild(g){
 if(!CREW||!timedBuildAllowed(g)||g.work?.trench||g.work?.gateSupply||g.horde||g.defenseBriefing)return false;
 return !!(crewState()?.members.builder||CREW.canRecruit(crewState(),"builder",account()));
}
function startTimedBuilding(f,worker="survivor"){
 const g=game,l=level(f.id),c=cost(f);
 if(!timedBuildAllowed(g)||g.work||g.driving||g.towerRide||interactionDistance(f)>AUTO_APPROACH||l>=f.max||
  account()<requiredLevel(f)||!allowedFacility(f.id)||!canPay(c)||!prepBudget(c)||activeTimedBuild(g,f.id))return false;
 if(worker==="builder"&&!samerCanBuild(g))return false;
 if(Object.values(timedJobs()).some(j=>j.worker===worker)){toast(defenseText("هذا البنّاء لديه عمل قائم.","That builder already has a project."));return false;}
 const next=LOGISTICS.job(l+1,worker);if(!next)return false;
 if(worker==="builder"&&!crewState().members.builder&&!CREW.recruit(crewState(),"builder",account()))return false;
 save.wood-=c.w;save.scrap-=c.s;save.energy-=c.e;save.stone-=c.stone||0;
 timedJobs()[f.id]=next;persist();
 toast(defenseText("بدأت ترقية "+f.name+" · "+logisticsText(LOGISTICS.duration(next.level)),"Construction started · "+logisticsText(LOGISTICS.duration(next.level))));
 return true;
}
function finishTimedBuilding(id,{rush=false,now=Date.now()}={}){
 const g=game,q=activeTimedBuild(g,id),f=buildings.find(b=>b.id===id);
 if(!q||!f)return false;
 const left=LOGISTICS.remaining(q,now),price=rush?LOGISTICS.price(q,now):0;
 if(left&&!rush||price&&(wallet()<price||!COINS))return false;
 if(level(id)+1!==q.level||q.level>f.max){delete timedJobs()[id];persist();return false;}
 if(price)save.coins=wallet()-price;
 const initial=q.level===1;
 delete timedJobs()[id];save.upgrades[id]=q.level;
 if(save.conditions)delete save.conditions[id];
 if(id==="health"){save.med++;syncSurvivorStats(g);}
 if(id==="mason")for(const b of g.barricades)b.hp=Math.min(wallHP(b),b.hp+35);
 playCue("build");gain(8,10+2*q.level);
 missionEvent({type:"construction",facility:id,amount:1});
 if(!initial)missionEvent({type:"upgrade",facility:id,amount:1});
 persist();
 emitFacilityCompletionDust(g,f,q.level);
 toast(defenseText("اكتملت ترقية "+f.name+" · المستوى "+q.level,"Finished: "+worldText(f.name)+" · Level "+q.level));
 return true;
}
function tickTimedBuildings(g,now=Date.now()){
 if(!timedBuildAllowed(g)||now<(g.checkBuildAt??0))return;
 g.checkBuildAt=now+240;
 for(const [id,j] of Object.entries(timedJobs()))if(!LOGISTICS.remaining(j,now))finishTimedBuilding(id,{now});
}
function timedBuildCard(id){
 const q=activeTimedBuild(game,id);if(!q)return "";
 const f=buildings.find(b=>b.id===id),span=LOGISTICS.duration(q.level),left=LOGISTICS.remaining(q),price=LOGISTICS.price(q);
 const name=q.worker==="builder"?defenseText("سامر","Samer"):defenseText("الناجي","Survivor");
 return `<section class="timed-project" data-project="${id}" data-no-i18n><header><strong>${worldText(f.name)} · ${q.level} · ${name}</strong><bdi data-build-count>${logisticsText(left)}</bdi></header><progress max="${span}" value="${span-left}" aria-label="${defenseText("تقدّم البناء","Construction progress")}"></progress><button class="secondary" type="button" data-rush-project="${id}" ${price>wallet()||!price?"disabled":""}>${defenseText("إنهاء بالعملات","Finish with coins")} · ${price}</button></section>`;
}
let timedModalTicker=0;
function stopTimedModal(){if(timedModalTicker){clearInterval(timedModalTicker);timedModalTicker=0;}}
function bindTimedCards(reopen){
 const root=$("modalContent"),cards=root?.querySelectorAll?.("[data-project]");if(!cards?.length)return;
 const g=game;
 for(const card of cards){
  const id=card.dataset.project,btn=card.querySelector("[data-rush-project]");
  btn.onclick=()=>{if(game===g&&g.paused&&finishTimedBuilding(id,{rush:true}))reopen();};
 }
 if(typeof setInterval!=="function")return;
 timedModalTicker=setInterval(()=>{
  if(game!==g||!g.paused){stopTimedModal();return;}
  const now=Date.now();tickTimedBuildings(g,now);
  for(const card of cards){
   const q=activeTimedBuild(g,card.dataset.project);if(!q){reopen();return;}
   const left=LOGISTICS.remaining(q,now),price=LOGISTICS.price(q,now);
   card.querySelector("[data-build-count]").textContent=logisticsText(left);
   card.querySelector("progress").value=LOGISTICS.duration(q.level)-left;
   const b=card.querySelector("[data-rush-project]");
   b.disabled=!price||price>wallet();b.textContent=defenseText("إنهاء بالعملات","Finish with coins")+" · "+price;
  }
 },300);
}
function showBuildQueue(){
 if(!timedBuildAllowed()||!game.paused)return;
 const ids=Object.keys(timedJobs());showModal(`<section class="building-panel facility-sheet" data-no-i18n dir="${defenseText("rtl","ltr")}"><header><h2>${defenseText("الترقيات الجارية","Construction queue")}</h2><p>${defenseText("الوقت يستمر حتى عند إغلاق اللعبة.","Timers keep running when you close the game.")}</p></header><div class="bag-body">${ids.length?ids.map(timedBuildCard).join(""):`<p>${defenseText("لا توجد ترقيات جارية.","No active projects.")}</p>`}</div><footer><button type="button" class="primary" id="timedBuildClose">${defenseText("متابعة اللعب","Resume")}</button></footer></section>`);
 $("timedBuildClose").onclick=resumeGame;
 bindTimedCards(showBuildQueue);
}
function buildQueuePauseButton(){
 return timedBuildAllowed()&&Object.keys(timedJobs()).length?
  '<button type="button" class="secondary" id="pauseBuildQueue" data-no-i18n>'+glyph("timer")+defenseText("الترقيات الجارية","Construction queue")+'</button>':"";
}
function bindBuildQueuePauseButton(){
 const button=$("pauseBuildQueue");if(button)button.onclick=showBuildQueue;
}
// Completion effects are runtime-only; a settled job never emits again when reopening the save.
function emitFacilityCompletionDust(g,f,l){
 if(!g||!FACILITY_VIZ||!f||!l)return;
 const plot=effectivePlot(f),b=facilityBounds(plot,l);
 const particles=FACILITY_VIZ.burst(plot.x,plot.y+plot.hh+2,b.w*.33,false,Math.random,matchMedia("(prefers-reduced-motion: reduce)").matches);
 g.buildDust=[...(g.buildDust||[]),...particles].slice(-72);
}
function workDuration(u){
 const gather=SKILLS?.gatherMult(skillRank("gather"))??1;
 if(u.kind==="rock")return 2.5*gather;
 if(u.kind==="reinforce"||u.kind==="repair")return 2.5;
 if(u.kind==="tree")return 3*gather;
 if(u.kind==="wall")return 3+(u.ring||0);
 if(u.kind==="horde-prep")return u.time;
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
function planTreeApproach(tree,p){
 const side=p.x<tree.x?-1:1;
 const goals=[side,-side].map(dir=>({side:dir,x:tree.x+dir*CHOP_DX,y:tree.y+CHOP_DY}));
 return planWorkRoute(p,goals,solids(p));
}
function originalRockImpact(){
 return !PI_MODE&&document.body?.dataset?.originalAudit==="2"?window.LastShelterRockImpact:null;
}
function planMiningApproach(r,p){
 const impact=originalRockImpact();
 if(impact){
  const spots=impact.goals(r,p).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
  const preferred=spots.length?planWorkRoute(p,spots,solids(),r):null;
  if(preferred)return preferred;
 }
 // The legacy rock frames face sideways. Use the original route if the new art or stance is unavailable.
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
function trenchTransitBlocked(){
 return defenseText("توقف الفريق أمام عائق. اتبع السهم إلى القطاع التالي، ثم أعد المحاولة. لم تُخصم طاقته.","The team stopped at an obstacle. Follow the arrow to the next sector and retry; no energy was spent on it.");
}
function resumeTrenchTransit(g,target,saved){
 if(target?.defenseId!=="trench"||saved?.transitFrom!==target.sector-1)return false;
 const edge=circleConfigs[DEFENSE.read(save.defensePrep).ring],p=g.player;
 return Math.abs(p.x-HOME_X)<=edge.bx+240&&Math.abs(p.y-BASE_H/2)<=edge.by+240;
}
function startNextTrenchSector(g,fromSector){
 const u=defenseTarget();
 if(g!==game||g.ended||g.paused||u?.defenseId!=="trench"||u.sector!==fromSector+1)return "";
 if(!canPay(cost(u))||!prepBudget(cost(u)))return defenseText("اكتمل القطاع. توقفت الفرق: القطاع التالي يحتاج 7 طاقة متاحة.","Sector complete. The team stopped: the next sector needs 7 available energy.");
 if(availableDiggers().length!==5)return defenseText("اكتمل القطاع. توقفت الفرق حتى يتوفر الناجون الخمسة.","Sector complete. The team stopped until all five survivors are available.");
 beginWork(u,{trenchTransit:fromSector,quiet:true});
 if(g.work?.trenchTransit!==fromSector)return trenchTransitBlocked();
 return defenseText("اكتمل القطاع. تتحرك الفرق إلى القطاع التالي · ","Sector complete. Teams moving to the next sector · ")+(fromSector+2)+" / 5";
}
// The first guided march can take the open south gate along its centerline.
// Three checked path legs avoid the near-pier corner cut from a distant workshop.
function planTrenchWalk(g,p,goal,obstacles,viaSouthGate=false){
 if(!viaSouthGate)return planWorkRoute(p,[goal],obstacles);
 const ring=DEFENSE.read(save.defensePrep).ring,edge=circleConfigs[ring];
 const gate=g.barricades.find(b=>b.gate&&b.ring===ring&&b.open&&b.hp>0);
 if(!gate||p.y>gate.y+15||Math.abs(p.x-gate.x)>edge.bx)return planWorkRoute(p,[goal],obstacles);
 const near={x:gate.x,y:gate.y-43},far={x:gate.x,y:gate.y+43};
 const legs=p.y<=near.y?[near,far,goal]:[far,goal];
 let from=p;const route=[];
 for(const q of legs){
  const part=planWorkRoute(from,[q],obstacles);
  if(!part)return null;
  route.push(...part.route.filter(z=>Math.hypot(z.x-from.x,z.y-from.y)>.12));
  from={...p,x:q.x,y:q.y};
 }
 return {goal,route:route.length?route:[goal]};
}
function handleBlockedTrenchTransit(g,j){
 if(!Number.isInteger(j.trenchTransit)||!j.trench)return false;
 const attempts=j.transitReplans||0;
 if(attempts<2){
  j.transitReplans=attempts+1;
  const plan=planTrenchWalk(g,g.player,j.trench.hero,solids(),j.trenchTransit===-1);
  if(plan){j.route=plan.route;j.spot=plan.route[0];j.contact=plan.goal.contact;return true;}
 }
 g.work=null;persist();toast(trenchTransitBlocked());return true;
}

const GATE_SUPPLY_CRAFT=Object.freeze({barricade:8,trap:6});
function gateSupplyKind(id){return Object.hasOwn(GATE_SUPPLY_CRAFT,id);}
function gateSupplyBench(){
 const bench=facilities().find(f=>f.id==="bench"&&level(f.id)&&allowedFacility(f.id));
 return bench?{...bench,x:bench.x,y:bench.y+bench.hh+27,name:defenseText("ورشة تجهيز الدفاعات","Defense workshop")}:null;
}
function gateSupplyCheckpoint(q){
 return q?{v:1,id:q.id,ring:q.ring,phase:q.rejoin?"install":q.phase,craft:q.craft,placed:[...q.placed]}:null;
}
function validatedGateSupply(g,u,raw){
 if(!gateSupplyKind(u?.defenseId)||raw?.v!==1||raw.id!==u.defenseId||raw.ring!==activePerimeter()||
    !["craft","haul","install"].includes(raw.phase))return null;
 const list=u.defenseId==="trap"?defenseTrapSites(g):defenseBarricadeSites(g);
 return {phase:raw.phase,craft:raw.phase==="craft"&&Number.isFinite(raw.craft)?Math.max(0,Math.min(GATE_SUPPLY_CRAFT[u.defenseId],raw.craft)):GATE_SUPPLY_CRAFT[u.defenseId],
  placed:raw.phase==="install"?list.filter(t=>Array.isArray(raw.placed)&&raw.placed.includes(t.id)).map(t=>t.id):[]};
}
function startGateSupply(g=game,{restore=false}={}){
 const u=defenseTarget(),bench=gateSupplyBench(),gate=defenseSouthGate(g);
 if(g!==game||!gateSupplyKind(u?.defenseId)||g.work||g.ended||g.driving||g.towerRide||g.defenseBriefing||!bench)return false;
 const c=cost(u),prior=validatedGateSupply(g,u,save.gateSupply),p=g.player;
 if(!gate?.hp){toast(defenseText("أكمل البوابة الجنوبية قبل نقل الدفاعات.","Finish the south gate before moving defenses."));return false;}
 if(!canPay(c)||!prepBudget(c)){toast(defenseText("الموارد أو الطاقة غير كافية لتجهيز الدفعة.","Not enough resources or energy to prepare this batch."));return false;}
 const atBench=Math.hypot(p.x-bench.x,p.y-bench.y)<=100,atGate=Math.abs(p.x-gate.x)<=550&&Math.abs(p.y-gate.y)<=350;
 if((!prior||prior.phase==="craft")?!atBench&&!restore:!atGate&&!atBench&&!restore)return false;
 const end=circleConfigs[activePerimeter()];
 if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.abs(p.x-HOME_X)>end.bx+360||Math.abs(p.y-BASE_H/2)>end.by+360)return false;
 const items=u.defenseId==="trap"?defenseTrapSites(g,gate):defenseBarricadeSites(g,gate);
 if(!items.length)return false;
 const ids=["survivor",...availableDiggers()],actors=Object.fromEntries(ids.map((id,i)=>[id,{i,queue:items.filter(t=>t.index%ids.length===i),route:null,held:0,stuck:0}]));
 const q={id:u.defenseId,ring:activePerimeter(),bench,gate,items,ids,actors,clock:0,rejoin:prior?.phase==="install",phase:prior?.phase==="craft"||!prior?"craft":"haul",
  craft:prior?.craft||0,placed:new Set(prior?.placed||[])};
 g.work={target:u,...c,time:0,duration:workDuration(u),walk:false,gateSupply:q};
 save.gateSupply=gateSupplyCheckpoint(q);
 save.waypoint="defense-prep";keys={};resetPad();clearAttack();
 if(!restore){resumeGame();persist();}
 return true;
}
function gateSupplyAdvancePhase(g,q,phase){
 q.phase=phase;q.wait=0;
 for(const m of Object.values(q.actors)){m.key=null;m.route=null;m.stuck=0;m.held=0;m.obsAt=undefined;}
 save.gateSupply=gateSupplyCheckpoint(q);persist();
}
function gateSupplyMove(g,q,m,p,key,goals,through=false,dt=0){
 const isHero=p===g.player;
 if(!isHero){p.willing=false;p.path=[];p.action="idle";p.moveSpeed=0;p.bowPose=null;p.meleePose=null;}
 if(m.obsAt===undefined||m.obsAt<=q.clock){
  m.obsAt=q.clock+.22;
  m.blocks=solids(p);
  if(!isHero)m.blocks.push(...playerGateDefenseSolids(g,g.player));
  if(q.id==="barricade"&&q.phase==="install")m.blocks.push(...q.items);
 }
 if(m.key!==key||!m.route){
  const goal=goals[0],lane=q.gate.x+(m.i%3-1)*16;
  const inside=p.y<q.gate.y+15&&Math.abs(p.x-q.gate.x)<circleConfigs[q.ring].bx;
  const legs=through==="out"&&inside?[...(p.y<q.gate.y-38?[{x:lane,y:q.gate.y-40}]:[]),{x:lane,y:q.gate.y+44},goal]:
   through==="in"&&p.y>q.gate.y+15?[...(p.y>q.gate.y+40?[{x:lane,y:q.gate.y+44}]:[]),{x:lane,y:q.gate.y-40},goal]:null;
  let plan=null;
  if(legs){
   let source=p;const route=[];
   for(const b of legs){
    const leg=planWorkRoute(source,[b],m.blocks);
    if(!leg)break;
    route.push(...leg.route);source={...p,x:b.x,y:b.y};
   }
   if(source.x===goal.x&&source.y===goal.y)plan={route};
  }else plan=planWorkRoute(p,goals,m.blocks);
  m.key=key;m.route=plan?.route?.slice()||null;
 }
 if(!m.route){m.stuck+=dt;return false;}
 while(m.route.length&&Math.hypot(p.x-m.route[0].x,p.y-m.route[0].y)<1.4)m.route.shift();
 if(!m.route.length){m.stuck=0;return true;}
 const to=m.route[0],dx=to.x-p.x,dy=to.y-p.y,d=Math.hypot(dx,dy),speed=isHero?91:84;
 if(dt<=0)return false;
 const step=Math.min(d,speed*dt),x=p.x,y=p.y;
 moveBody(p,dx/d*step,dy/d*step,m.blocks);
 const gained=Math.hypot(p.x-x,p.y-y),advance=d-Math.hypot(to.x-p.x,to.y-p.y);
 if(gained<.01||advance<.005){m.route=null;m.stuck+=dt;}
 else{
  m.stuck=0;
  if(isHero){p.dirX=(p.x-x)/gained;p.dirY=(p.y-y)/gained;p.flip=p.dirX<0;}
  else {p.dx=(p.x-x)/gained;p.dy=(p.y-y)/gained;p.action="walk";p.moveSpeed=gained/dt;}
 }
 return false;
}
function stopGateSupply(g,q,notice){
 save.gateSupply=gateSupplyCheckpoint(q);g.work=null;persist();
 if(notice)toast(notice);
}
function gateSupplyPhaseLabel(q){
 if(q.phase==="craft")return defenseText("الورشة: تصنيع الدفاعات","Workshop: crafting defenses")+" · "+gateSupplyMade(q)+" / "+q.items.length;
 if(q.phase==="haul")return defenseText("نقل الدفعة عبر البوابة الجنوبية","Carrying the batch through the south gate");
 return defenseText("التركيب حول البوابة","Installing around the gate")+" · "+q.placed.size+" / "+q.items.length;
}
function gateSupplyMade(q){return Math.min(q.items.length,Math.floor(q.craft/GATE_SUPPLY_CRAFT[q.id]*q.items.length));}
function gateSupplyPlaced(g,id){
 const u=defenseTarget();
 if(u?.defenseId!==id)return new Set();
 const q=g.work?.gateSupply;
 return q?.id===id?q.placed:new Set(validatedGateSupply(g,u,save.gateSupply)?.placed||[]);
}
function advanceGateSupply(g,j,dt){
 const q=j.gateSupply;
 if(g.phase!=="day"||q.ring!==activePerimeter()){stopGateSupply(g,q);return false;}
 q.clock+=dt;q.wait=(q.wait||0)+dt;
 if(q.phase==="haul")openDefenseDepartureGate(g);
 let arrivals=0,readyToPlace=false;
 const made=gateSupplyMade(q);
 for(const id of q.ids){
  const m=q.actors[id],p=id==="survivor"?g.player:g.crewActors?.[id];
  m.pose=null;
  if(!p||p.away)continue;
  if(q.phase==="craft"){
   const side=m.i%2?-1:1,n=Math.ceil(m.i/2),x=q.bench.x+(m.i?side*(31+n*25):0),y=q.bench.y+(m.i?18+n%2*15:0);
   const goals=[{x,y},{x,y:y+35},{x:x+side*22,y:y+22}];
   if(p.y>q.gate.y+15)openDefenseDepartureGate(g);
   if(gateSupplyMove(g,q,m,p,"craft",goals,"in",dt)){
    arrivals++;m.pose={x:q.bench.x+(x-q.bench.x)*.9,y:q.bench.y-21,age:q.clock};
   }
  }else if(q.phase==="haul"){
   const x=q.gate.x+(m.i%3-1)*26,y=q.gate.y+109+Math.floor(m.i/3)*20;
   if(gateSupplyMove(g,q,m,p,"haul",[{x,y}],"out",dt))arrivals++;
  }else{
   const t=m.queue.find(item=>!q.placed.has(item.id));
   if(!t){if(id!=="survivor"){p.action="idle";p.moveSpeed=0;}continue;}
   const offset=t.hh+p.r+6;
   const targets=[{x:t.x,y:t.y+offset},{x:t.x,y:t.y-offset},{x:t.x+t.hw+p.r+6,y:t.y},{x:t.x-t.hw-p.r-6,y:t.y}];
   if(gateSupplyMove(g,q,m,p,t.id,targets,false,dt)){
    m.pose={x:t.x,y:t.y,age:m.held};m.held+=dt;
    if(m.held>=(q.id==="barricade"?.73:.58)){
     q.placed.add(t.id);m.held=0;readyToPlace=true;
     for(const member of Object.values(q.actors)){member.obsAt=undefined;}
    }
   }
  }
 }
 if(q.ids.some(id=>q.actors[id].stuck>3.3)||q.wait>180){
  stopGateSupply(g,q,defenseText("تعذّر مرور إحدى الفرق. بقيت الدفعة محفوظة ولم تُخصم الموارد.","A route is blocked. The batch is saved; no resources were spent."));return false;
 }
 if(q.phase==="craft"&&arrivals===q.ids.length){
  q.craft=Math.min(GATE_SUPPLY_CRAFT[q.id],q.craft+dt);
  const count=gateSupplyMade(q);
  if(count!==made&&(count%Math.max(1,Math.round(q.items.length/7))===0||count===q.items.length))playSfx("eventCraft",{gain:.54});
  if(count===q.items.length){gateSupplyAdvancePhase(g,q,"haul");openDefenseDepartureGate(g);}
 }else if(q.phase==="haul"&&arrivals===q.ids.length){q.rejoin=false;gateSupplyAdvancePhase(g,q,"install");}
 if(readyToPlace){save.gateSupply=gateSupplyCheckpoint(q);playSfx("build",{gain:.40});persist();}
 if(q.phase==="install"&&q.placed.size===q.items.length)return true;
 return false;
}
function drawGateSupplyStock(g,cam,vw,vh){
 const q=g.work?.gateSupply;
 if(q?.phase!=="craft"||q.bench.x<cam.x-145||q.bench.x>cam.x+vw+145||q.bench.y<cam.y-80||q.bench.y>cam.y+vh+80)return;
 for(let i=0;i<gateSupplyMade(q);i++){
  const column=i%10,row=Math.floor(i/10),x=q.bench.x+(column-4.5)*15,y=q.bench.y+48+row*14;
  DEFENSE.drawGateSupplyItem(ctx,q.id,x,y,19,0);
 }
}
function drawGateSupplyCarry(g,p){
 const q=g.work?.gateSupply,id=p===g.player?"survivor":p.id,m=q?.actors[id];
 if(!m||q.phase==="craft"||!m.queue.some(s=>!q.placed.has(s.id)))return false;
 const facing=p.dirX??p.dx??1;
 return DEFENSE.drawGateSupplyItem(ctx,q.id,p.x+(facing<0?-13:13),p.y-14,28,facing<0?.17:-.17);
}

function beginWork(u,{trenchTransit,quiet=false,viaSouthGate=false,restoreFrontTime=0}={}){
 if(gateSupplyKind(u?.defenseId)){
  const prior=validatedGateSupply(game,u,save.gateSupply);
  if(prior&&prior.phase!=="craft"&&startGateSupply())return true;
  if(defenseTarget()?.id===u.id){
   save.waypoint="defense-prep";persist();
   toast(defenseText("صنّع الدفعة في الورشة أولًا ثم ينقلها الفريق إلى البوابة.","Craft the batch at the workshop first, then carry it to the gate."));
  }
  return false;
 }
 if(game?.driving){toast("انزل من السيارة لبدء العمل");return false;}
 if(game?.towerRide)return;
 if(!u.kind&&timedBuildAllowed())return startTimedBuilding(u);
 if(fieldBagHere()&&["rock","tree"].includes(u.kind)&&!fieldFree()){fullFieldBag();return false;}
 const c=cost(u);
 if(u.kind==="horde-prep"&&(defenseTarget()?.id!==u.id||!prepBudget(c)))return false;
 if(u.defenseId==="trench"&&availableDiggers().length!==5){toast(defenseText("عيّن الناجين الخمسة لتشكيل ثلاثة فرق حفر","Assign all five survivors to form three digging pairs"));return false;}
 if(u.kind==="rock"&&!game.rocks.some(r=>r.id===u.id&&!r.cut))return;
 if(u.kind==="reinforce"&&!game.barricades.some(b=>b.site===u.site&&b.site&&!b.gate&&!b.reinforced))return;
 if(u.kind==="tree"&&trenchTreeBlocked(u)||u.kind==="rock"&&trenchResourceBlocked(u,18))return false;
 if(!canPay(c)||(!u.kind&&(level(u.id)>=u.max||account()<requiredLevel(u)||!prepBudget(c)))||(u.kind==="wall"&&u.ring>0&&!prepBudget(c)))return;
 if(u.kind==="repair"&&!findRepairTarget(u))return;
 if(u.kind==="wall"&&(!game.wallSites.some(w=>w.id===u.id)||game.barricades.some(b=>b.site===u.id)))return;
 game.work={target:u,...c,time:0,duration:workDuration(u),walk:true};$("workProgress").value=0;
 if(u.kind==="tree"){
  const tr=game.trees.find(t=>t.id===u.id&&!t.cut),p=game.player;
  const plan=tr&&planTreeApproach(tr,p);
  if(!plan){game.work=null;if(!quiet)toast(defenseText("لا يوجد طريق آمن إلى جذع الشجرة","No clear path to the tree trunk"));return false;}
  const j=game.work;
  j.route=plan.route;j.side=plan.goal.side;j.spot=plan.route[0];tr.flip=j.side===1;
 }else{
  const p=game.player,j=game.work,trench=u.kind==="horde-prep"&&u.defenseId==="trench";
  if(trench){
   j.trenchAssigned=availableDiggers();
   j.savedTime=Math.max(0,restoreFrontTime);
   j.trenchPass=DEFENSE.trenchWorkPose(j.savedTime).pass;
   j.trench=DEFENSE.trenchWorkSpots(u,j.trenchAssigned,j.trenchPass);
   j.trenchFronts=DEFENSE.trenchFronts(u,j.savedTime);
   j.trenchImpacts=[];
   j.time=j.savedTime;
   if(viaSouthGate&&u.sector===0)j.trenchTransit=-1;
   else if(Number.isInteger(trenchTransit)&&trenchTransit>=-1&&u.sector===trenchTransit+1)j.trenchTransit=trenchTransit;
   for(const pair of j.trench.pairs)for(const worker of pair)window.LastShelterTrenchArt?.preload?.(worker.id);
  }
  const plan=trench?planTrenchWalk(game,p,j.trench.hero,solids(),j.trenchTransit===-1):u.kind==="rock"?planMiningApproach(u,p):u.kind?planFoundationApproach(u,p):planFrontApproach(u,p),spot=plan?.goal;
  if(!spot){game.work=null;if(!quiet)toast("لا يوجد طريق آمن إلى موقع العمل");return}
  j.route=plan.route;j.spot=plan.route[0];j.contact=spot.contact;j.walk=plan.route.length>1||Math.hypot(spot.x-p.x,spot.y-p.y)>.5;
  if(u.kind==="rock"){
   const art=originalRockImpact();
   if(art){
    j.pick=spot.pick;
    j.pickCycle=art.schedule(j.duration,j.pick);
    if(!j.pick&&Math.abs(j.contact.x-spot.x)>5)j.pickPoint={x:spot.x+Math.sign(j.contact.x-spot.x)*8.5,y:spot.y+5.5};
   }
  }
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
 if(!g||g.paused||g.ended||g.lab||!COINS||j?.target.kind==="horde-prep")return false;
 const price=COINS.rushCost(j);
 if(!price||wallet()<price||!canPay(j))return false;
 j.acceleration=price;j.time=j.duration;
 fieldUpdate(0);refreshHud();
 return !g.work;
}
function fieldUpdate(dt){
 const g=game,box=$("fieldUpgrade"),btn=$("fieldButton"),bar=$("workProgress"),repair=$("repairBtn"),rush=$("rushWork");
 repair.hidden=true;
 if(g.towerRide||g.driving){box.hidden=bar.hidden=rush.hidden=true;return;}
 const rushPrice=g.work?.target.kind==="horde-prep"?0:COINS?.rushCost(g.work)||0;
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
    if(solids().some(b=>hits(j.spot.x,j.spot.y,p.r,b))){if(handleBlockedTrenchTransit(g,j))return;g.work=null;const t=g.trees.find(t=>t.id===j.target.id);if(t)t.flip=false;return}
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
    if(Math.hypot(p.x-ox,p.y-oy)<.01){if(handleBlockedTrenchTransit(g,j))return;g.work=null;const tr=g.trees.find(t=>t.id===j.target.id);if(tr)tr.flip=false;toast(tr?"لا يمكن الوصول إلى جذع الشجرة":"الطريق إلى الأساس مسدود");return}
    p.dirX=dx/d;p.dirY=dy/d;if(Math.abs(dx)>.5)p.flip=dx<0;
   }
   box.hidden=false;bar.hidden=false;btn.hidden=true;
   $("fieldInfo").textContent=Number.isInteger(j.trenchTransit)?defenseText("تتحرك الفرق إلى قطاع الخندق التالي…","Teams moving to the next trench sector…"):"جارٍ الاقتراب…";
   return;
  }
  if(j.trench&&j.trenchReady!==3){
   j.rallyTime=(j.rallyTime||0)+dt;
   if(j.rallyTime>=58){
    g.work=null;persist();toast(defenseText("لم تصل الفرق الثلاثة. افتح البوابة وأعد المحاولة؛ لم تُخصم الموارد.","The three teams could not arrive. Open the gate and retry; nothing was spent."));return;
   }
   box.hidden=bar.hidden=false;btn.hidden=true;bar.value=j.time/j.duration;
   $("fieldInfo").textContent=defenseText("تتجمّع فرق الحفر","Digging teams gathering")+" · "+(j.trenchReady||0)+" / 3";return;
  }
  if(j.trench)j.rallyTime=0;
  const before=j.time;
  if(j.gateSupply){
   if(!advanceGateSupply(g,j,dt)){
    if(g.work===j){
     const q=j.gateSupply;
     box.hidden=bar.hidden=false;btn.hidden=true;
     bar.value=q.phase==="craft"?q.craft/GATE_SUPPLY_CRAFT[q.id]*.3:q.phase==="haul"?.4:.55+.45*q.placed.size/q.items.length;
     $("fieldInfo").textContent=gateSupplyPhaseLabel(q);
    }
    return;
   }
   j.time=j.duration;
  }else if(j.trench){
   if(!advanceTrenchFronts(g,j,dt)){
    if(g.work===j){
     box.hidden=bar.hidden=false;btn.hidden=true;bar.value=j.time/j.duration;
     $("fieldInfo").textContent=defenseText("الفرق تتقدم على امتداد الخندق…","Crews moving along the trench…");
    }
    return;
   }
  }else j.time+=dt*crewBuildSupport(g,j);
  bar.value=j.time/j.duration;
  const crossed=(period,offset)=>Math.floor((before-offset)/period)<Math.floor((j.time-offset)/period);
  const target=j.target,kind=target.kind;
  // Trigger on the same contact phase as the pick/tool animation, not on tapping the action.
  if(kind==="rock"){
   if(j.pickCycle){
    const art=originalRockImpact(),hit=art?.hitSince(before,j.time,j.pickCycle);
    // Saves contain only elapsed work time. Recreate the visible phase without replaying a previous strike.
    const visible=hit||(!j.pickHit&&before>0?art?.hitSince(-1,j.time,j.pickCycle):null);
    if(visible){
     const point=j.pickPoint||j.contact||target;
     j.pickHit={...visible,x:point.x,y:point.y,side:Math.sign(point.x-g.player.x)||1};
     if(hit)playSfx("mine",{gain:.9,maxDelay:.10});
    }
   }else if(crossed(MINE_SWING_PERIOD,MINE_HIT*MINE_SWING_PERIOD))playSfx("mine",{gain:.9});
  }
  if(kind==="tree"&&crossed(CHOP_CYCLE,CHOP_HIT)){
   const lastHit=Math.floor((j.time-CHOP_HIT)/CHOP_CYCLE)*CHOP_CYCLE+CHOP_HIT;
   // Near completion the trunk crack is the final contact; do not stack a wood hit on top.
   if(j.duration-lastHit>TREE_CONTACT_CROSSFADE)playSfx("wood",{gain:.58,maxDelay:.12});
  }
  if(kind==="wall"&&j.time>=1.5&&crossed(.44,1.58))playSfx("build",{gain:.54});
  if((kind==="repair"||kind==="reinforce")&&crossed(.46,.29))playSfx("repair",{gain:.58});
  if(!kind&&j.time>=j.duration*.53&&crossed(.66,j.duration*.53))playSfx("build",{gain:.48});
  if(kind==="horde-prep"&&!j.gateSupply&&target.defenseId!=="trench"&&crossed(.92,.60))playSfx("build",{gain:.52});
  if(j.time>=j.duration&&kind==="horde-prep"){
   g.work=null;
   const advance=defenseEnabled(g)&&g.phase==="day"&&DEFENSE.advance(save.defensePrep,target.defenseId,null,target.sector);
   const next=clearedEntrance()?CLEAR_GATE.preparation(advance,DEFENSE.stages.length):advance;
   if(next&&canPay(j)&&prepBudget(j)){
    save.wood-=j.w;save.scrap-=j.s;save.energy-=j.e;save.defensePrep=next;
    if(j.gateSupply)delete save.gateSupply;
    if(target.defenseId==="trench"||target.defenseId==="barricade")save.waypoint="defense-prep";
    if(save.waypoint==="defense-prep"&&!DEFENSE.stage(next))delete save.waypoint;
    const transition=target.defenseId==="trench"&&next.step===1?startNextTrenchSector(g,target.sector):"";
    persist();playCue("build");
    toast(transition||(next.step===DEFENSE.stages.length?(game.buildTrial?defenseText("اكتملت استعدادات القطيع","Horde preparations complete"):defenseText("الدفاعات جاهزة. تقرير يونس بانتظارك في الورشة.","Defenses ready. Younes’s report is at the workshop.")):target.defenseId==="trench"&&next.step===1
     ?defenseText("اكتمل قطاع من الخندق · ","Trench sector complete · ")+next.trenchDone+" / 5"
     :defenseText("اكتمل العمل. اتبع السهم إلى المرحلة التالية","Work complete. Follow the arrow to the next stage")));
   }else toast(defenseText("لم يُخصم شيء: تحقّق من الطاقة أو وقت النهار","Nothing spent: check energy or daylight"));
   return;
  }
  if(j.time>=j.duration){
   g.work=null;
   if(canPay(j)&&(!j.acceleration||wallet()>=j.acceleration)){
    const f=j.target;
    const rock=f.kind==="rock"?g.rocks.find(r=>r.id===f.id&&!r.cut):null;
    const wall=f.kind==="reinforce"?g.barricades.find(b=>b.site===f.site&&b.site&&!b.gate&&!b.reinforced):null;
    const damaged=f.kind==="repair"?game.barricades.find(b=>b.site===f.site&&b.hp>0&&b.hp<wallHP(b)):null;
    if((f.kind==="rock"&&!rock)||(f.kind==="reinforce"&&!wall)||(f.kind==="repair"&&!damaged)
      ||(f.kind==="wall"&&g.barricades.some(b=>b.site===f.id))||(!f.kind&&level(f.id)>=f.max))return;
    if(fieldBagHere()&&(rock||f.kind==="tree")&&!fieldFree()){fullFieldBag();return;}
    if(j.acceleration)save.coins=wallet()-j.acceleration;
    save.stone-=j.stone||0;
    save.wood-=j.w;save.scrap-=j.s;save.energy-=j.e;
    if(rock){
     const stones=STONE_PER_ROCK+(perks("scavenger").mineStone||0);
     const {taken,exhausted}=gatherFromNode(g,rock,"stone",stones);
     if(exhausted){
      rock.cut=true;rock.regrow=Date.now()+ROCK_RECOVERY;
      if(j.pickCycle&&j.pickHit?.final)rock.breakFx={...j.pickHit,elapsed:Math.max(0,j.time-j.pickHit.at)};
      gain(5,0);
     }
     missionEvent({type:"gather",resource:"stone",amount:taken});
     playCue("stone");toast(`جمعت ${taken} حجرًا · اضغط على قطعة سور لتدعيمها`);
    }else if(wall){
     wall.reinforced=true;wall.hp=Math.min(wallHP(wall),wall.hp+STONE_WALL_HP);gain(3,0);
     toast(`دُعّم السور بالحجر · +${STONE_WALL_HP} متانة`);missionEvent({type:"reinforce",wall:wall.site,amount:1});
    }else if(damaged){
     const fixed=Math.min(repairPower(),wallHP(damaged)-damaged.hp);
     damaged.hp+=fixed;playCue("repair");toast(`أُصلح ${damaged.gate?"الباب":"السور"} · +${Math.round(fixed)} متانة`);missionEvent({type:"repair",wall:damaged.site,amount:1});
    }else if(f.kind==="tree"){
     const t=g.trees.find(t=>t.id===f.id),wood=WOOD_PER_TREE+(perks("scavenger").chopWood||0);
     const {taken,exhausted}=gatherFromNode(g,t,"wood",wood);
     if(exhausted){t.cut=true;t.regrow=Date.now()+TREE_RECOVERY;t.fallElapsed=0;playSfx("treeFallStart",{gain:.61,maxDelay:.12});gain(8,0);}
     missionEvent({type:"gather",resource:"wood",amount:taken});toast(`جمعت ${taken} خشبًا`);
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
    if(!f.kind)emitFacilityCompletionDust(g,f,level(f.id));
    else if(FACILITY_VIZ&&!["tree","rock"].includes(f.kind)){
     const dust=FACILITY_VIZ.burst(f.x,f.y+f.hh+3,rect(f).hw,!!j.acceleration,Math.random,matchMedia("(prefers-reduced-motion: reduce)").matches);
     g.buildDust=[...(g.buildDust||[]),...dust].slice(-72);
    }
    if(FACILITY_VIZ&&j.acceleration&&!["tree","rock"].includes(f.kind))playSfx("build",{gain:.69});
    persist();
    rush.hidden=true;
    if(j.acceleration)toast("اكتمل العمل فورًا · خُصمت "+j.acceleration+" عملة");
    else if(!f.kind)toast(`اكتمل ${f.name} · مستوى ${level(f.id)}`);
   }else{persist();toast("الموارد أو الطاقة غير كافية")}
  }
 }
 const u=nearby();
 const reach=(u?.id===g.selectedFoundation||u?.site===g.selectedReinforcement)?AUTO_APPROACH:55;
 box.hidden=!g.work&&(!u||u.d>reach);bar.hidden=!g.work;btn.hidden=!!g.work;
 if(box.hidden)return;
 if(g.work){
  const u=g.work.target;
  const remaining=Math.max(1,Math.ceil(g.work.duration-g.work.time));
  const planning=!u.kind&&g.work.time/g.work.duration<PLAN_PHASE;
  if(u.kind==="horde-prep"){$("fieldInfo").textContent=u.name+" · "+remaining+defenseText(" ث"," s");return;}
  if(!u.kind){
   const stage=g.work.walk?defenseText("جارٍ التوجّه إلى المبنى…","Approaching the building…"):planning?defenseText("مراجعة المخطط","Reviewing the plan"):level(u.id)?defenseText("جارٍ الترقية","Upgrading"):defenseText("جارٍ البناء","Building");
   $("fieldInfo").textContent=worldText(u.name)+" · "+stage;
  }else $("fieldInfo").textContent=g.work.walk?"جارٍ الاقتراب…":`${u.kind==="tree"?"قطع الشجرة":u.kind==="rock"?"استخراج الحجر":u.kind==="reinforce"?"تدعيم السور":u.kind==="repair"?u.name:"بناء "+u.name} · ${remaining} ث`;
  return;
 }
 const damaged=findRepairTarget(u);
 if(damaged){repair.hidden=false;repair.disabled=!canPay(cost(damaged));$("repairLabel").textContent=`إصلاح · ${REPAIR_WOOD} خشب + 1 طاقة`}
 if(!u.kind){const j=activeTimedBuild(g,u.id);$("fieldInfo").textContent=j?worldText(u.name)+" · "+(level(u.id)?defenseText("جارٍ الترقية","Upgrading"):defenseText("جارٍ البناء","Building")):`${u.name} · مستوى ${level(u.id)}`;fieldAction(u.icon,"الوظائف والترقية");btn.disabled=false;return}
 if(u.kind==="gate"){$("fieldInfo").textContent=u.name;fieldAction(u.open?"lock":"unlock",u.open?"إغلاق":"فتح");btn.disabled=false;return}
 const c=cost(u), info=$("fieldInfo");
 if(u.kind==="horde-prep"){
  const label=glyph("defense-"+u.defenseId)+" "+u.name+` <span class="field-cost">${c.w?costBadge("wood",c.w,defenseText("خشب","wood"),true):""}${c.s?costBadge("scrap",c.s,defenseText("خردة","scrap"),true):""}${costBadge("energy",c.e,defenseText("طاقة","energy"),true)}</span>`;
  const needTeam=u.defenseId==="trench"&&availableDiggers().length!==5;
  const text=needTeam?label+"<br><small>"+defenseText("عيّن الناجين الخمسة لتشكيل ثلاثة أزواج","Assign all five survivors for three pairs")+"</small>":label;
  if(info.innerHTML!==text)info.innerHTML=text;
  btn.disabled=needTeam||!canPay(c)||!prepBudget(c);
  const prior=validatedGateSupply(g,u,save.gateSupply);
  fieldAction("defense-"+u.defenseId,gateSupplyKind(u.defenseId)?(prior&&prior.phase!=="craft"?defenseText("تابع تجهيز الدفعة","Resume the defense batch"):defenseText("تتبّع الورشة","Track the workshop")):defenseText("ابدأ العمل","Start work"));return;
 }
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
 const timed=timedBuildAllowed(),project=activeTimedBuild(game,f.id);
 const safe=reachable&&next&&working&&account()>=req&&affordable&&prepBudget(c)&&!project;
 const busy=timed?Object.values(timedJobs()):[];
 const selfBusy=busy.some(q=>q.worker==="survivor"),samerBusy=busy.some(q=>q.worker==="builder"),samer=timed&&samerCanBuild(game);
 const builders=[
  {id:"survivor",enabled:!selfBusy,name:defenseText("الناجي","Survivor"),status:selfBusy?defenseText("مشغول","Busy"):""},
  {id:"builder",enabled:samer&&!samerBusy,name:defenseText("سامر","Samer"),status:!samer?defenseText("يفتح عند مستوى الحساب ٢","Unlocks at account level 2"):samerBusy?defenseText("مشغول","Busy"):""}
 ];
 const defaultWorker=builders.find(({enabled})=>enabled)?.id;
 const builderPicker=timed&&next&&!project?`<fieldset class="timed-builder" data-no-i18n>
  <legend>${defenseText("اختر البنّاء","Choose a builder")}</legend>
  <div class="timed-builder-options">${builders.map(({id,enabled,name,status})=>`<label class="timed-builder-option" for="facility-worker-${id}"><input type="radio" name="facilityWorker" id="facility-worker-${id}" value="${id}"${enabled?"":" disabled"}${id===defaultWorker?" checked":""}><span>${name}${status?`<small>${status}</small>`:""}</span></label>`).join("")}</div>
 </fieldset>`:"";
 const source=facilitySupply[f.id],wait=source?supplyTimeLeft(source):0;
 const milestone=PERKS?.nextUnlock(f.id,next?l+1:l);
 const upcoming=milestone?facilityPerkLines(f.id,milestone.level).filter(line=>!facilityPerkLines(f.id,milestone.level-1).includes(line)):[];
 const currentBenefits=benefits(f.id,l);
 const fresh=next?benefits(f.id,l+1).filter(line=>!currentBenefits.includes(line)):[];
 if(next&&f.id==="health")fresh.push(defenseText("+١ حقيبة إسعاف عند اكتمال الترقية","+1 medkit on completion"));
 const requirements=next?facilityRequirements(c,req,timed?logisticsText(LOGISTICS.duration(l+1)):workDuration(f)+defenseText(" ث"," s"),project):"";
 const list=items=>"<ul>"+items.map(t=>"<li>"+t+"</li>").join("")+"</ul>";
 const note=!reachable?"المبنى خارج نطاق العمل.":!next?"بلغ هذا المبنى أقصى مستوى.":!working?"أصلح المبنى أولًا قبل الترقية.":account()<req?`لفل الحساب المطلوب: ${req}`:!affordable?"الموارد أو الطاقة غير كافية.":!safe?"احتفظ بالخشب والطاقة اللازمة لإكمال السور أولاً.":!near?"ستتجه الشخصية إلى واجهة المبنى تلقائيًا.":"";
 game.paused=true;keys={};cancelAnimationFrame(raf);
 showModal(`<div class="building-panel facility-sheet">
  <header class="facility-header">
   <div><h2 class="facility-title">${glyph(f.icon)} ${f.name}</h2><p>${f.role}</p></div>
   <span class="facility-level">المستوى <bdi>${l} / ${f.max}</bdi></span>
  </header>
  <div class="facility-body" id="facilityBody" tabindex="0" aria-label="${defenseText("وظائف المبنى ومستويات الترقية","Building functions and upgrade levels")}">
   ${requirements}
   <figure class="facility-plan">
    <figcaption>${glyph("blueprint")} مخطط البناء</figcaption>
  <svg class="building-blueprint" viewBox="0 0 120 66" role="img" aria-label="مخطط أساس ${f.name}">
    <path class="plan-grid" d="M0 8H120M0 18H120M0 28H120M0 38H120M0 48H120M0 58H120M10 0V66M20 0V66M30 0V66M40 0V66M50 0V66M60 0V66M70 0V66M80 0V66M90 0V66M100 0V66M110 0V66"/>
    <path class="plan-lines" d="${floorplans[f.id]} M52 47V36A11 11 0 0 1 63 47M60 62V51M56 55L60 51L64 55"/>
  </svg>
   </figure>
  <div class="building-levels" data-no-i18n dir="${defenseText("rtl","ltr")}"><section><b>${defenseText("الوظائف الحالية","Current benefits")}</b>${list(currentBenefits)}</section>
  ${next?`<section><b>${defenseText("ما يتحسن في المستوى","Improvements at level")} <bdi>${l+1}</bdi></b>${list(fresh)}</section>`:""}</div>
   ${upcoming.length?`<aside class="facility-milestone" data-no-i18n><b>${defenseText("ميزة قادمة · المستوى","Future perk · level")} <bdi>${milestone.level}</bdi></b>${list(upcoming)}</aside>`:""}
  </div>
  <footer class="facility-footer">
  ${condition<100&&l?`<p class="building-note">متانة المبنى: ${Math.floor(condition)}٪${working?"":" · متوقف حتى الإصلاح"}</p>`:""}
  ${!project&&note?`<p class="building-note">${note}</p>`:""}
  ${project?timedBuildCard(f.id):builderPicker}
  <div class="building-actions">
  ${condition<100&&l?`<button class="secondary" id="fixFacility" ${!near||game.phase!=="day"||save.wood<rw||save.scrap<rs?"disabled":""}>${glyph("tools")}إصلاح · ${rw} خشب و${rs} خردة</button>`:""}
  ${next&&!project?`<button class="primary" id="commitBuilding" ${!safe||timed&&!defaultWorker?"disabled":""}>${glyph(l?"upgrade":"build")}${l?"ترقية":"بناء"}</button>`:""}
  ${source&&l?`<button type="button" class="secondary" id="collectRecycling" ${!near||wait||!working?"disabled":""}>${glyph("collect")}<span id="supplyStatus">${wait?"دفعة بعد":"استلم الدفعة"}</span> <bdi dir="ltr" id="supplyClock" ${wait?"":"hidden"}>${fmt(wait)}</bdi></button>`:""}
  ${f.id==="scavenger"&&fieldBagAllowed()? `<button type="button" class="secondary" data-no-i18n id="openBagStorage" ${atBagStorage()?"":"disabled"}>${glyph("backpack")} ${defenseText("الحقيبة والمخزن","Backpack & storage")}</button>`:""}
  ${f.id==="restaurant"&&l?`<button class="secondary" id="restaurantCook" ${!near||!working?"disabled":""}>${glyph("restaurant")} قائمة الطبخ</button>`:""}
  ${f.id==="bench"&&l?`<button class="secondary" id="benchCraft" ${!near||!working||game.driving||game.lab?"disabled":""}>${glyph("bench")} وصفات ورشة العمل</button>`:""}
  <button class="secondary" id="closeBuilding">${glyph("close")}إغلاق</button></div></footer></div>`);
 attachFarmScroll($("facilityBody"));
 $("closeBuilding").onclick=resumeGame;
 if(f.id==="scavenger"&&fieldBagAllowed())$("openBagStorage").onclick=showBagStorage;
 if(condition<100&&l)$("fixFacility").onclick=()=>repairFacility(f);
 if($("restaurantCook"))$("restaurantCook").onclick=()=>showKitchen(f);
 if($("benchCraft"))$("benchCraft").onclick=showWorkshop;
 if($("commitBuilding"))$("commitBuilding").onclick=()=>{
  if(timed){
   const actor=builders.find(({id,enabled})=>enabled&&$("facility-worker-"+id)?.checked)?.id;
   if(actor&&startTimedBuilding(f,actor))resumeGame();
  }
  else {resumeGame();if(interactionDistance(f)<=AUTO_APPROACH)beginWork(f);}
 };
 if(project)bindTimedCards(()=>{if(game?.paused){game.paused=false;openBuilding(f);}});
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
   const relocatable=towEnabled(game)?[...towObstacles(game,true),...towLandmarkSolids(game,slab).filter(v=>v.parkedVehicle),
    ...(towScoutAttached()&&vehicleMarker(game)?[CAR.footprint(vehicleMarker(game))]:[])]:[];
   if(relocatable.some(v=>Math.abs(v.x-slab.x)<v.hw+slab.hw&&Math.abs(v.y-slab.y)<v.hh+slab.hh)){
    toast(localizedUiText("أبعد الشاحنة أو السيارة عن البوابة.","Move the truck or car clear of the gate."));return;
   }
   for(const body of [game.player,...game.zombies,...(game.hordeGatePlan?.posts||[])]){
    if(!body.dead&&hits(body.x,body.y,body.r,slab))clearGateBody(body,slab,solids(body),outward||1);
   }
   if(game.driving){const s=game.towDriving?save.towTruck:vehicleData();s.x=game.player.x;s.y=game.player.y;}
   else clearParkedShelterCar(game,slab,outward||1);
  }
  const now=performance.now(),from=gateMotion(b,now);b.open=!b.open;
  for(const z of game.zombies)zombieNavigation.delete(z);
  gateAnimations.set(b,{from,to:Number(b.open),at:now});
  const pan=Math.max(-.78,Math.min(.78,(b.x-game.player.x)/116));
  playSfx(b.open?"woodGateOpen":"woodGateClose",{gain:.84,pan});playCue("gate");persist();return;
 }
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
 const photo=game?.photoStudio,preset=photo?PHOTO_SCENES[photo.scene]:null;
 if(photo?.exportFrame)return photo.exportFrame;
 const fit=preset?Math.min(canvas.clientWidth/preset.w,canvas.clientHeight/preset.h):1;
 const labBounds=game?.vehicleLab?game.lab.bounds:null;
 const baseScale=labBounds?Math.max(1.06,canvas.clientWidth/(labBounds.right-labBounds.left),canvas.clientHeight/(labBounds.bottom-labBounds.top)):photo?Math.min(4,Math.max(.14,fit*photo.zoom)):game?.lab?1:CAMERA_ZOOMS[zoomIndex];
 const room=game?.roofFade,blend=room?.value||0;
 const roomScale=room?Math.min(4.2,canvas.clientWidth/(room.plan.width+32),canvas.clientHeight/(room.plan.height+20)):baseScale;
 const insideScale=Math.max(baseScale*1.18,roomScale,room?.plan.large?1.55:0);
 const scale=baseScale+(insideScale*(room?.zoom??1)-baseScale)*blend;
 return {scale,w:canvas.clientWidth/scale,h:canvas.clientHeight/scale};
}
function camera(){
 const intro=game.fogArrival;
 const lead=intro&&!reduceStoryMotion.matches?Math.min(.36,intro.time*.24):0,p=game.homeRoom?.avatar||game.player;
 const room=game.roofFade;
 const focus=lead?{x:p.x+(intro.actor.x-p.x)*lead,y:p.y+(intro.actor.y-p.y)*lead}:
  room?{x:p.x+(room.plan.x-p.x)*room.value*(room.plan.large?.28:.84),y:p.y+(room.plan.y+room.plan.height*.54-p.y)*room.value*(room.plan.large?.28:.84)}:null;
 const {x,y}=game.fogRescue?FOG_RESCUE.camera(game.fogRescue,p,reduceStoryMotion.matches):focus||game.photoStudio?.exportFrame?.center||game.photoStudio?.focus||p,{w,h}=viewFrame();
 if(game.vehicleLab){const b=game.lab.bounds;return{x:Math.max(b.left,Math.min(b.right-w,x-w*.43)),y:Math.max(b.top,Math.min(b.bottom-h,y-h/2))};}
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
 const out=$("zoomOut"),inn=$("zoomIn"),meter=$("zoomReset"),photo=game?.photoStudio,room=game?.homeRoom&&game.roofFade,roomZoom=room?.zoom??1;
 const txt=Math.round((photo?.zoom??(room?roomZoom:CAMERA_ZOOMS[zoomIndex]))*100)+"%";
 if(meter.textContent!==txt)meter.textContent=txt;
 out.disabled=photo?photo.zoom<=.58:room?roomZoom<=.85:zoomIndex===CAMERA_ZOOMS.length-1;
 inn.disabled=photo?photo.zoom>=1.65:room?roomZoom>=1.45:zoomIndex===0;
}
function setCameraZoom(delta){
 if(!game||game.lab||![-1,0,1].includes(delta))return;
 if(game.homeRoom&&game.roofFade){
  const room=game.roofFade;
  room.zoom=delta===0?1:Math.max(.85,Math.min(1.45,(room.zoom??1)-delta*.15));
  syncCameraZoom();if(game.paused)render();return;
 }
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
canvas.addEventListener("click",ev=>{
 if(!game||game.paused||game.ended||game.work||game.towerRide)return;
 if(game.lab&&!game.vehicleLab||game.photoStudio||game.homeRoom)return;
 const {x,y}=worldPoint(ev.clientX,ev.clientY,matchMedia("(orientation: portrait)").matches);
 if(game.vehicleLab){const s=game.vehicleLab,c=s.car;if(s.stage==="walk"&&Math.abs(x-c.x)<=52&&y>=c.y-49&&y<=c.y+30)useVehicleLab();return;}
 const car=!game.driving&&vehicleEnabled(game)&&vehicleMarker(game);
 if(car&&vehicleMissionAvailable()&&CAR.near(game.player,car,60)&&Math.abs(x-car.x)<=49&&y>=car.y-49&&y<=car.y+28){
  const s=vehicleData();
  if(!s.inspected&&game.phase!=="day"){toast("افحص السيارة بعد الفجر");return;}
  if(!s.inspected){s.started=s.inspected=true;persist();}
  if(freezeForPanel())showVehicle();return;
 }
 const board=missionsAllowed()?MISSIONS.camp:null;
 const m=missionActive(),mTarget=m?.step?.type==="search"?m.target:null;
 if(board&&Math.hypot(x-(board.x-43),y-(board.y-3))<26&&Math.hypot(game.player.x-board.x,game.player.y-board.y)<=board.r){openMissions();return;}
 if(mTarget&&Math.hypot(x-mTarget.x,y-mTarget.y)<27&&Math.hypot(game.player.x-mTarget.x,game.player.y-mTarget.y)<=mTarget.r){
  if(game.phase==="day"){if(m.step.speaker){game.missionTab="original";openMissions();}else missionEvent({type:"search"});}else toast("افحص الموقع عند الفجر");
  return;
 }
 const clue=storyAllowed()&&!game.driving?STORY.nearNote(game.player):null;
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
 const rock=game.rocks.find(r=>!r.cut&&interactionDistance(r)<=AUTO_APPROACH&&Math.abs(r.x-x)<=r.hw+9&&y>=r.y-r.hh-18&&y<=r.y+r.hh+8);
 if(rock){beginWork(rock);return}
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
 if(game?.driving)return false;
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
  g.health=Math.max(1,g.health-12);g.damageFlash=.24;playSfx("eventWallDown",{gain:.71});
  toast("انهار سطح البرج · نزلت إلى الأرض");
 }
 keys={};resetPad();clearAttack();refreshWeaponHud();refreshTowerHud(g);
 return true;
}
// Access stays on the world map: entry switches only the nearby building's roof
// and the player's movement limits, not the camera, inventory, or surrounding world.
const housePlayer=(g)=>g.homeRoom?.avatar||g.player;
let mapHomeGrid=null;
const houseCell=320,homeCell=(x,y)=>Math.floor(x/houseCell)+":"+Math.floor(y/houseCell);
function homesAt(p){
 if(!mapHomeGrid){
  mapHomeGrid=new Map();
  for(const item of LAND?.items??[]){
   const q=HOUSE_FLOOR.placeRoom(item,"map");if(!q)continue;
   for(let x=Math.floor((q.doorX-31)/houseCell);x<=Math.floor((q.doorX+31)/houseCell);x++){
    for(let y=Math.floor((q.doorY-14)/houseCell);y<=Math.floor((q.doorY+47)/houseCell);y++){
     const k=x+":"+y;if(!mapHomeGrid.has(k))mapHomeGrid.set(k,[]);
     mapHomeGrid.get(k).push(q);
    }
   }
  }
 }
 return (mapHomeGrid.get(homeCell(p.x,p.y))??[]).filter(q=>HOUSE_FLOOR.onPorch(q,p));
}
function homeAccessEnabled(g){
 return HOUSE_FLOOR&&g&&!g.lab&&!g.vehicleLab&&!g.fogRescue&&!g.fogArrival&&!g.doorTrial&&!g.photoStudio&&!g.fortHidden&&!g.fortVisit&&!g.defenseBriefing&&!g.towerRide&&!g.driving&&!carTransition(g)&&!g.ended;
}
function roomSupplies(room){return (housesOnly()||RAIL?.stages.includes(room?.id)||RAIL?.address(room?.id)||EAST?.address(room?.id))?(HOUSE_FLOOR.supplySpots?.(room)||[]):[];}
function remainingHouseSupply(box){
 if(!box)return null;
 const record=save.houseSupply;
 if(!record||!Object.hasOwn(record,box.id))return box.contents;
 if(record[box.id]===0)return null;
 const left=fieldCargo({fieldCargo:record[box.id]});
 const safe=Object.fromEntries(Object.entries(box.contents).map(([k,v])=>[k,Math.min(v,left[k]||0)]).filter(([,v])=>v>0));
 return LOGISTICS.used(safe)>0?safe:null;
}
function nearbyHouseSupply(g){
 const h=g.homeRoom;if(!h?.loot?.length)return null;
 const loc=HOUSE_FLOOR.fromWorld(h.plan,housePlayer(g));
 return h.loot.find(q=>{
  const d=Math.hypot(q.x-loc.x,q.y-loc.y);
  if(d>61||!remainingHouseSupply(q))return false;
  for(let t=.16;t<1;t+=.16)if(!HOUSE_FLOOR.allowed(h.plan.plan,loc.x+(q.x-loc.x)*t,loc.y+(q.y-loc.y)*t,5,h.doors))return false;
  return true;
 })??null;
}
function collectHouseSupply(g,box){
 const contents=remainingHouseSupply(box);
 if(!contents||nearbyHouseSupply(g)!==box)return false;
 const found=carryPickup(contents,{inside:true});
 if(!found?.count)return false;
 if(!save.houseSupply||typeof save.houseSupply!=="object"||Array.isArray(save.houseSupply))save.houseSupply=Object.create(null);
 const left=LOGISTICS.used(found.left)>0;
 save.houseSupply[box.id]=left?found.left:0;
 for(const [k,n] of Object.entries(found.picked)){
  if(k==="wood"||k==="stone")missionEvent({type:"gather",resource:k,amount:n});
  if(Object.hasOwn(FORAGE_TYPES,k))missionEvent({type:"forage",amount:n});
 }
 if(!left)missionEvent({type:"cache",amount:1});
 playSfx("eventLoot",{gain:.66});
 toast(Object.entries(found.picked).map(([k,n])=>cargoName(k)+" +"+n).join(" · "));
 persist();refreshHud();return true;
}
const HOUSE_LOOT_ART=Object.create(null);
function loadHouseGroundArt(kind){
 const key=kind;
 return HOUSE_LOOT_ART[key]??=loadSprite(lootAsset(key,"ground")||"assets/loot-a/wood-crate-ground.webp");
}
function drawHouseSupplies(g,h){
 const active=nearbyHouseSupply(g),reading=railSurveyRecord(g);
 if(reading){
  const {x,y}=HOUSE_FLOOR.toWorld(h.plan,450,reading);
  ctx.save();ctx.fillStyle="#292b26";ctx.fillRect(x-5,y-4,10,8);
  ctx.fillStyle="#e6c775";ctx.fillRect(x-4,y-3,8,6);ctx.fillStyle="#745b36";ctx.fillRect(x-2,y-1,5,1);
  ctx.restore();
 }
 for(const q of h.loot||[]){
  const contents=remainingHouseSupply(q);if(!contents)continue;
  const {x,y}=HOUSE_FLOOR.toWorld(h.plan,q.x,q.y);
  const small=PI_NETWORK;
  const width=small?Math.max(11,Math.min(16,h.plan.width*.106)):Math.max(15,Math.min(27,h.plan.width*.178));
  const kind=Object.keys(contents)[0]||"wood";
  const art=loadHouseGroundArt(small?(kind==="wood"?"wood-crate":["stone","scrap"].includes(kind)?"metal-crate":kind):kind);
  // Ground items are distinct from furnishings, even while the artwork loads.
  ctx.save();ctx.fillStyle=small?"#1716118a":"#171611d9";ctx.strokeStyle="#e4b66f";ctx.lineWidth=1.2;
  ctx.beginPath();ctx.ellipse(x,y+3,width*.46,width*(small?.18:.29),0,0,Math.PI*2);ctx.fill();if(!small)ctx.stroke();
  if(!drawGroundLoot(art,x,y+4,width)&&!drawGroundLoot(cacheSprite("wood-crate","ground"),x,y+4,width)){
   ctx.fillStyle="#ffdf8d";ctx.beginPath();ctx.moveTo(x,y-9);ctx.lineTo(x+6,y-3);ctx.lineTo(x,y+3);ctx.lineTo(x-6,y-3);ctx.closePath();ctx.fill();
  }
  ctx.restore();
  if(q===active){
   ctx.strokeStyle="#edcb83";ctx.lineWidth=1.3;ctx.beginPath();ctx.ellipse(x,y+4,width*.61,5,0,0,Math.PI*2);ctx.stroke();
  }
 }
}
function railSurveyRecord(g){
 const room=g?.homeRoom?.plan;
 if(!room||!RAIL||!COINS||g.buildTrial||g.hordeCardTrial||arenaSave||constructionSave||room.source!=="map")return null;
 const next=RAIL.visit(save.railSurvey,room.id)??EAST?.visit(save.eastSurveys,room.id);if(!next)return null;
 return [348,338,360,326].find(y=>HOUSE_FLOOR.allowed(room.plan,450,y,22))??null;
}
function homeAccess(g){
 if(!homeAccessEnabled(g)||g.paused||g.homeCross)return null;
 const p=g.player;
 if(g.homeRoom){
  const plan=g.homeRoom.plan,box=nearbyHouseSupply(g);
  const reading=railSurveyRecord(g),loc=reading&&HOUSE_FLOOR.fromWorld(plan,housePlayer(g));
  return reading&&Math.hypot(loc.x-450,loc.y-reading)<47?{inside:true,plan,rail:true}:box?{inside:true,plan,box}:HOUSE_FLOOR.atExit(plan,housePlayer(g))?{inside:true,plan}:null;
 }
 const homes=homesAt(p);
 if(Math.abs(p.x-HOME_X)<630&&Math.abs(p.y-BASE_H/2)<410)for(const f of facilities()){
  if(!level(f.id)||facilityCondition(f.id)<=0)continue;
  const room=HOUSE_FLOOR.placeRoom(f,"shelter");
  if(room&&HOUSE_FLOOR.onPorch(room,p))homes.push(room);
 }
 homes.sort((a,b)=>Math.hypot(a.doorX-p.x,a.doorY-p.y)-Math.hypot(b.doorX-p.x,b.doorY-p.y));
 return homes.length?{inside:false,plan:homes[0]}:null;
}
function refreshHomeAccess(g){
 const button=$("houseDoorAction");if(!button)return;
 const access=homeAccess(g);button.hidden=!access;
 const area=$("houseRoomName"),room=g?.homeRoom?.plan;
 if(area){
  area.hidden=!room||!!g.paused||!!g.ended;
  if(!area.hidden){
   const {x,y}=HOUSE_FLOOR.fromWorld(room,housePlayer(g)),[en,ar]=HOUSE_FLOOR.nameRoom(room.plan,x,y);
   const label=defenseText(ar,en);if(area.textContent!==label)area.textContent=label;
  }
 }
 if(room&&$("fieldUpgrade"))$("fieldUpgrade").hidden=true;
 if(!access)return;
 const title=access.rail?defenseText("افحص السجل","Inspect record"):access.box?defenseText("اجمع المؤن","Collect supplies"):access.inside?defenseText("اخرج من المبنى","Exit building"):defenseText("ادخل من الباب","Enter building");
 const text=$("houseDoorLabel");if(text&&text.textContent!==title)text.textContent=title;
 button.dataset.building=access.plan.id;
 button.dataset.mode=access.rail?"record":access.box?"loot":access.inside?"exit":"enter";
}
function railSurveyArrival(g,plan){
 if(!RAIL||!COINS||g.buildTrial||g.hordeCardTrial||arenaSave||constructionSave||plan.source!=="map")return;
 const local=EAST?.visit(save.eastSurveys,plan.id);if(local)return eastSurveyArrival(local);
 const next=RAIL.visit(save.railSurvey,plan.id);if(!next)return;
 const prior=save.railSurvey,coins=save.coins,oldPin=save.waypoint;
 save.railSurvey={stage:next.stage};
 if(!oldPin||oldPin===RAIL.town.id){if(next.stage!==4&&next.stage!==8)save.waypoint=RAIL.town.id;else delete save.waypoint;}
 if(next.coins)save.coins=COINS.read(wallet()+next.coins);
 if(!persist()){save.railSurvey=prior;save.coins=coins;save.waypoint=oldPin;return false;}
 const cues={
  start:["مسح مفرق مورو: ابحث عن سجل عامل السكة في الكوخ غرب المكتب.","Morrow survey: find the line keeper’s log in the cottage west of the office."],
  house:["وجدت سجل العامل. تحقق من كشف المؤن في المتجر بين الكوخ والمكتب.","Log located. Check the supply ledger in the store between the cottage and the office."],
  shop:["تطابق السجلان. عد إلى مكتب الإشارات لتسليم نتيجة المسح.","The records match. Return to the signal office to file the survey."],
  reward:["اكتمل مسح خط مورو · +45 عملة ملجأ. مهمة جديدة في صالة التذاكر.","Morrow line survey complete · +45 Shelter Coins. A new lead awaits at the ticket hall."],
  missing:["الطرد رقم ٢٧ لم يصل إلى المحطة. ابحث عنه في مستودع الطرود شرقها.","Parcel 27 never reached the platform. Search the parcel depot east of the ticket hall."],
  parcel:["وجدت سجل الطرد. راجع نسخة البرقية في مكتب التلغراف شرق المستودع.","You found the parcel ledger. Cross-check the wire copy at the telegraph annex east of the depot."],
  wire:["البرقية تثبت أن الطرد حُوّل إلى خطّ آخر. عد إلى صالة التذاكر لإقفال السجل.","The wire confirms a route diversion. Return to the ticket hall to close the record."],
  resolved:["أُغلق سجل الطرد رقم ٢٧ · +65 عملة ملجأ","Parcel 27 traced · +65 Shelter Coins"],
 };
 const [ar,en]=cues[next.event];
 playSfx(next.coins?"eventLoot":"eventDiscovery",{gain:.58});toast(defenseText(ar,en),{urgent:true});refreshHud();return true;
}
function eastSurveyArrival(next){
 const prior=save.eastSurveys,coins=save.coins,pin=save.waypoint;
 save.eastSurveys={...(prior??{}),[next.town.id]:next.stage};
 if(next.coins){
  save.coins=COINS.read(wallet()+next.coins);
  if(pin===next.town.id)delete save.waypoint;
 }else if(!pin||pin===next.town.id)save.waypoint=next.town.id;
 if(!persist()){save.eastSurveys=prior;save.coins=coins;save.waypoint=pin;return false;}
 const dest=next.next&&EAST.address(next.next.buildingId),s=next.stage;
 const text=next.coins?defenseText(`اكتمل مسح ${next.town.name} · +${next.coins} عملة ملجأ`,`${next.town.english} survey complete · +${next.coins} Shelter Coins`):
  defenseText(`سجل ${s} / 4 · تابع إلى ${dest?.ar??next.town.name}`,`${next.evidence}. Record ${s} / 4 · Next: ${dest?.en??next.town.english}`);
 playSfx(next.coins?"eventLoot":"eventDiscovery",{gain:.58});toast(text,{urgent:true});refreshHud();return true;
}
function toggleHomeAccess(){
 const g=game,action=homeAccess(g);if(!action)return false;
 const p=g.player,actor=housePlayer(g),from={x:actor.x,y:actor.y};
 if(action.rail)return railSurveyArrival(g,action.plan);
 if(action.box){collectHouseSupply(g,action.box);refreshHomeAccess(g);return true;}
 if(action.inside){
  Object.assign(p,g.homeRoom.outside,{dirX:0,dirY:1});g.homeRoom=null;
 }else{
  const {plan}=action,outside={x:p.x,y:p.y};
  g.homeRoom={plan,outside,doors:HOUSE_FLOOR.doorStates(plan.plan),loot:roomSupplies(plan)};g.roofFade={plan,value:0};
  const avatar=plan.large?(g.homeRoom.avatar={...p}):p;
  Object.assign(avatar,HOUSE_FLOOR.toWorld(plan,450,444),{dirX:0,dirY:-1,visualGait:"idle",visualStride:0,axeSwing:null,pendingArrow:null,bowPose:null,shotAt:undefined});
  p.axeSwing=null;p.pendingArrow=null;p.bowPose=null;
 }
 if(!reduceStoryMotion.matches){
  const door=action.plan,arrive=housePlayer(g);g.homeCross={age:0,duration:.27,from,to:{x:arrive.x,y:arrive.y},threshold:{x:door.doorX,y:door.y+door.height},entering:!action.inside};
 }
 if(g.work?.gateSupply)save.gateSupply=gateSupplyCheckpoint(g.work.gateSupply);
 g.work=null;keys={};resetPad();clearAttack();playSfx("door_latch",{gain:.63});refreshHomeAccess(g);
 return true;
}
function homeActor(g){
 const p=housePlayer(g),c=g.homeCross;if(!c)return p;
 const t=Math.min(1,c.age/c.duration),k=t*t*(3-2*t);
 // Quadratic route passes through the doorway's center. The normal gait frames
 // follow its distance rather than swapping to a separate actor artwork.
 const v=1-k;
 return {...p,x:v*v*c.from.x+2*v*k*c.threshold.x+k*k*c.to.x,
  y:v*v*c.from.y+2*v*k*c.threshold.y+k*k*c.to.y,visualGait:"walk",visualStride:t*.9};
}
function drawHouseOccupants(g,h){
 const residents=[];
 if(h.plan.large&&CREW){
  const members=crewState().members;
  for(const member of CREW.roles){
   if(!members[member.id]?.assigned||g.crewActors?.[member.id]?.away||member.id==="scout"&&crewScoutAway())continue;
   const pos=HOUSE_FLOOR.residentPosition(h.plan,member.order);
   if(pos)residents.push({...pos,id:member.id,dx:member.order%2?-.4:.4,dy:1,action:"idle"});
  }
 }
 const p=homeActor(g),size=h.plan.large?1:Math.max(.50,Math.min(.64,h.plan.width/260));
 for(const actor of [...residents,p].sort((a,b)=>a.y-b.y)){
  if(actor===p){
   ctx.save();ctx.translate(p.x,p.y);ctx.scale(size,size);ctx.translate(-p.x,-p.y);drawPlayer(p);ctx.restore();
  }else drawCrewActor(actor,performance.now());
 }
}
function drawHouseInterior(g,cam,w,h){
 const room=g.homeRoom,plan=room.plan;
 ctx.fillStyle="#211b16";ctx.fillRect(cam.x,cam.y,w,h);
 HOUSE_FLOOR.worldFloor(ctx,plan,room.doors);
 drawHouseSupplies(g,room);
 drawHouseOccupants(g,room);
}
function drawOpenHouse(g,source,id,roof){
 const f=g.roofFade;
 if(!f||f.plan.source!==source||f.plan.id!==id||!HOUSE_FLOOR)return false;
 const inside=g.homeRoom?.plan===f.plan;
 ctx.save();ctx.globalAlpha*=f.value;HOUSE_FLOOR.worldFloor(ctx,f.plan,inside?g.homeRoom.doors:null);ctx.restore();
 if(inside){
  drawHouseSupplies(g,g.homeRoom);drawHouseOccupants(g,g.homeRoom);
 }
 ctx.save();ctx.globalAlpha*=1-f.value*.80;roof();ctx.restore();
 // Preserve grounded material at the foot of the wall rather than letting the
 // entire facade, threshold and bottom wall vanish with its upper roof.
 if(f.value>.03){
  const b=f.plan,foot=b.y+b.height;
  ctx.save();ctx.beginPath();ctx.rect(b.x-b.width*.53,foot-b.height*.045,b.width*1.06,b.height*.11);
  ctx.clip();ctx.globalAlpha*=f.value*.54;roof();ctx.restore();
 }
 return true;
}
if($("houseDoorAction"))$("houseDoorAction").onclick=toggleHomeAccess;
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
 if(z.trenchFall&&!PI_MODE&&DEFENSE&&!g.lab&&!g.buildTrial){
  const part=hordeTrenchParts(g)[z.trenchFall.sector];
  if(part?.length>0){
   const ratio=trenchCoordinates(z.x,z.y,part).along/part.length;
   const mark=window.LastShelterHordeCinema?.record(save.trenchRemains,DEFENSE.read(save.defensePrep).ring,part.index,ratio,z.type);
   if(mark)save.trenchRemains=mark;
  }
 }
 z.dead=true;g.kills++;
 if(z.patrolId&&g.nightPatrols){
  g.nightPatrols.killed.add(z.patrolId);
  save.nightPatrolLosses={night:save.night,ids:[...g.nightPatrols.killed].slice(-512)};
 }
 if(!g.lab&&!g.buildTrial&&!g.photoStudio&&!arenaSave&&!constructionSave)save.totalKills=readTotalKills(readTotalKills(save.totalKills)+1);
 if(!g.lab){gain(leader?19:7,leader?11:0);earnCoins("kill");missionEvent({type:"kill",amount:1});}
 if(leader&&!g.lab){toast(window.ShelterI18n?.getLanguage?.()==="ar"?"هُزم القائد: "+leader.name:"Commander defeated: "+leader.en);persist();}
 if(cause!=="trench"&&!z.trenchFall&&Number.isFinite(z.x)&&Number.isFinite(z.y)&&(!PI_MODE||leader||z.type==="walker"||!z.type||ROSTER?.get(z.type))){
  if(g.falls.length>=(PI_MODE?18:72))g.falls.shift();
  g.falls.push({kind:"zombie-fall",type:z.type||"walker",x:z.x,y:z.y,r:z.r,...(leader?{leaderArt:leader.art,leaderScale:leader.scale}:{}),age:0,cause,flip:(z.lookX??(g.player.x-z.x))<0});
 }
 if(!g.lab&&!housesOnly(g)&&!inShelterLootZone(z.x,z.y,activePerimeter(),30)&&!trenchResourceBlocked(z,8,g)&&Math.random()<.12){
  const type=Math.random()<.6?"wood":"scrap",point=zombieDropPoint(z,g);
  if(point)g.supplies.push({...point,type,life:16});
 }
}
const MAIN_NIGHT_SECONDS=CYCLE?.NIGHT_SECONDS??300;
const nightDuration=(trial=!!game?.buildTrial)=>trial?Math.min(65,24+4*(save.night-1)):MAIN_NIGHT_SECONDS;
function restoreNightEnemies(saved,{expanded=false}={}){
 const seen=new Set(),serials=new Set();
 return (Array.isArray(saved)?saved:[]).filter(z=>{
  if(!z||z.dead)return false;
  const type=typeof z.type==="string"?z.type:"walker";
  if(type.startsWith("leader-")&&!LEADERS?.get(type))return false;
  if(expanded&&!type.startsWith("leader-")&&Number.isInteger(z.raidSpawnId)&&z.raidSpawnId>=0){
   if(serials.has(z.raidSpawnId))return false;serials.add(z.raidSpawnId);return true;
  }
  if(seen.has(type))return false;seen.add(type);return true;
 });
}
// Tree IDs and regrowth don't change. Reserve room for the full left/right fall
// and the crown even outside the largest possible wall (x342–1458, y215–985).
const treeLocations=[[180,600],[1636,600],[486,126],[1360,1166],[169,902],[1500,300],[605,1160],[1150,160],[1124,1169]]
 .map(([x,y],i)=>({id:"tree"+i,x,y})).filter(t=>t.id!=="tree5"&&t.id!=="tree7");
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
 return !LAND?.lakeInside?.(x,y)&&!RIVER?.wet?.(x,y,16)&&!PONDS?.wet?.(x,y,16)&&!MARSH?.wet?.(x,y,16)&&(!g||!trenchResourceBlocked({x,y},8,g));
}
function zombieDropPoint(z,g){
 return safeLootPoint(z.x,z.y,34,{trees:g.trees,stumps:g.treeStumps,dropGame:g,ring:activePerimeter(),margin:30});
}
function restoreLooseSupplies(g,supplies){
 return (Array.isArray(supplies)?supplies:[]).filter(outsideSupply).flatMap(s=>{
  if(s.harvest)return [{...s}];
  const point=zombieDropPoint(s,g);
  return point?[{...s,...point}]:[];
 });
}
const ALL_LOOT_WALLS=()=>{
 if(!ALL_LOOT_WALLS.cache)ALL_LOOT_WALLS.cache=allWallSites().map(rect);
 return ALL_LOOT_WALLS.cache;
};
const playerMayEnter=(scope="campaign")=>{
 // Only gameplay entry waits: menu panels remain available during download.
 const assets=window.LastShelterAssetLoader;
 if((assets||document.documentElement&&document.getElementById("originalAssetBoot"))&&!(PI_NETWORK?assets?.ready:assets?.readyFor?.(scope))){
  assets?.start(scope);assets?.show();
  toast(document.documentElement.lang.startsWith("ar")?"التحميل مستمر. ستتمكن من اللعب بعد اكتمال جميع الملفات.":"Still downloading. You can play once all files are ready.");
  return false;
 }
 if(PI_NETWORK&&!window.LastShelterPiLogin?.isVerified())return false;
 return !window.LastShelterLegal||window.LastShelterLegal.ready()||(window.LastShelterLegal.open(),false);
};
const worldText=s=>window.ShelterI18n?.tr(s)??s;
const wildlifePlacement=window.LastShelterWildlifePlacement;
const wildlifeShelter={x:HOME_X,y:BASE_H/2};
const outsideWildlifeShelter=(x,y,r=0)=>wildlifePlacement?.outsideShelter(x,y,wildlifeShelter,r)??true;
function wildlifeGround(x,y,r,obstacles){
 const edge=r+4;
 return x>edge&&y>edge&&x<WW-edge&&y<HH-edge&&FRONT?.insidePlayable?.(x,y,edge)!==false&&
  outsideWildlifeShelter(x,y,r)&&!inShelterLootZone(x,y,2,r+145)&&!LAND?.lakeInside?.(x,y)&&
  !RIVER?.wet?.(x,y,edge)&&!PONDS?.wet?.(x,y,edge)&&!MARSH?.wet?.(x,y,edge)&&
  !trenchResourceBlocked({x,y},r)&&!(obstacles??solids({x,y})).some(b=>hits(x,y,edge,b));
}
function setupWildlife(g,scope){
 const campaign=scope==="campaign"&&!constructionSave&&(PI_MODE||document.body?.dataset?.originalAudit==="2");
 const layout=g.wildlifeLayout=campaign?wildlifePlacement?.create():null;
 const deer=window.LastShelterDeer,wolf=window.LastShelterWolf;
 const reserved=[],bounds={width:WW,height:HH,home:wildlifeShelter};
 // At launch validate only the cheap terrain shape. Local obstacle scans
 // happen when an animal is close enough to be simulated or drawn.
 const ground=(x,y,r)=>wildlifeGround(x,y,r,[]);
 if(WORLD&&deer){
  const spawns=layout?layout.wideHomes("deer",bounds,ground,reserved,WORLD.deerSpawns):WORLD.deerSpawns;
  g.deer=deer.create(spawns,{width:WW,height:HH,cooldowns:save.deerCooldowns,
   resolveHome:layout?d=>{
    const obs=solids(d);
    const clear=(x,y)=>wildlifeGround(x,y,d.r,obs)&&reserved.every(o=>o.x===d.homeX&&o.y===d.homeY||
      Math.abs(x-o.x)>=54||Math.abs(y-o.y)>=54||Math.hypot(x-o.x,y-o.y)>=54);
    for(const radius of [0,26,52,79,103])for(let i=0;i<(radius?8:1);i++){
     const a=i*Math.PI/4,x=d.homeX+Math.cos(a)*radius,y=d.homeY+Math.sin(a)*radius;
     if(clear(x,y))return {x,y};
    }
    return null;
   }:undefined,activeRadius:layout?1150:undefined,startPlayer:layout?g.player:null,canRespawn:layout?(x,y,r)=>wildlifeGround(x,y,r):null,
   onAlarm:campaign?position=>{
    if(!game?.homeRoom&&!game?.homeCross&&!game?.fogArrival)window.LastShelterWildlifeAudio?.play("deerAlarm",position);
   }:null});
 }
 if(campaign&&wolf){
  const spawns=layout?.wideHomes("wolf",bounds,ground,reserved,wolf.spawns);
  g.wolves=wolf.create({spawns,cooldowns:save.wolfCooldowns});
 }
}
let campaignLaunch=null;
function startCampaign(afterEnter){
 if(campaignLaunch||game)return campaignLaunch;
 const assets=window.LastShelterAssetLoader;
 if(!assets?.prepareOpening){
  if(!playerMayEnter())return;
  unlockSound();if(enterWorld()!==false)afterEnter?.();return;
 }
 if(!playerMayEnter())return;
 unlockSound();
 const originalSave=save,home=$("home");
 campaignLaunch=(async()=>{
  try{
   await assets.start("campaign");
   if(game||save!==originalSave||!home.classList.contains("active"))return;
   const opened=await enterWorld("campaign",{waitForOpening:true});
   if(!opened&&!game&&home.classList.contains("active"))toast(defenseText("تعذّر تجهيز صور المباني. اضغط دخول الملجأ للمحاولة مجددًا.","Some buildings could not be prepared. Press Enter Shelter to retry."));
   if(opened)afterEnter?.();
  }finally{campaignLaunch=null;}
 })();
 return campaignLaunch;
}
function openingBuildingPaths(g){
 const paths=facilities().flatMap(f=>level(f.id)>0?[buildingAsset(f,level(f.id))]:[]);
 for(const key of ["wood","metal","gate"])paths.push("assets/buildings/wall-"+key+".webp");
 for(const key of ["facility-plot","facility-worksite","wall-foundation","side-timber","side-metal","recycler","water-tower","freight-depot","shipping-rust","shipping-olive","quarry","relay","marsh-bridge"]){
  paths.push("assets/world-art/"+key+".webp"+(key==="side-timber"||key==="side-metal"?"?v=34":""));
 }
 // The arena is still hidden. Its landscape dimensions can't exceed the larger
 // viewport edge on either axis, including rotation while entering on a phone.
 const span=Math.max(window.innerWidth||0,window.innerHeight||0,600)/CAMERA_ZOOMS[zoomIndex]+180;
 return [...paths,...(LAND?.openingAssets?.({x:g.player.x-span/2,y:g.player.y-span/2},span,span)||[])];
}
function enterWorld(scope="campaign",{waitForOpening=false}={}){
 if(!playerMayEnter(scope))return false;
 if(LOGISTICS)sanitizeTimedJobs();
 if(scope==="campaign"&&!PI_MODE){window.LastShelterSurvivorV150?.preload?.();WORLD_LIFE?.preload();FIELD_ACTIONS?.preload();originalAxeArt()?.preload();}
 if(CYCLE){save.calendar=CYCLE.read(save.calendar);save.conditions=CYCLE.readCondition(save.conditions);}
 if(MISSIONS)save.missions=MISSIONS.read(save.missions);
 document.body.classList.remove("zombie-lab-active");$("labTools").hidden=true;
 document.body.classList.toggle("build-trial-active",!!constructionSave);
 const base=save.base||{}, legacy=save.legacy;
 migrateWallExpansion(base);
 alignFinishedTrenchToWall();
 if(farmVisible())save.farm=FARM.read(save.farm);
 if(KITCHEN)save.meals=KITCHEN.read(save.meals);
 const wallSites=wallSitesForSave();
 const entryGate=wallSites.find(w=>w.gate&&w.ring===activePerimeter());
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
 walls.push(...validWalls.filter(b=>!b.site&&b.hp>0&&Number.isFinite(b.x)&&Number.isFinite(b.y)&&!(clearedEntrance()&&CLEAR_GATE.inPassage(entryGate&&rect(entryGate),b))).slice(0,70));
 const player={x:HOME_X,y:BASE_H/2+64,r:12,speed:playerSpeed(),fire:0,dirX:0,dirY:-1};
 if(base.player&&Number.isFinite(base.player.x)&&Number.isFinite(base.player.y)){
  Object.assign(player,{x:Math.min(WW-16,Math.max(16,base.player.x)),y:Math.min(HH-16,Math.max(16,base.player.y)),dirX:base.player.dirX||0,dirY:base.player.dirY||0});
  const safe=!PI_MODE&&FRONT?.restorePlayable?.(player.x,player.y,16);if(safe)Object.assign(player,safe);
 }
 const phase=base.phase==="night"?"night":"day",indoorStock=!!(HOUSE_FLOOR&&LOGISTICS&&!PI_MODE&&!constructionSave);
 game={photoStudio:constructionSave&&save.photoFixture?{scene:"camp",focus:null,leader:LEADERS?.entries.at(-1)?.id,zoom:1,clean:false}:null,
  buildTrial:!!constructionSave,pickupTrial:!!constructionSave&&save.pickupTrial===true,crewTrial:!!constructionSave&&save.practiceCrew===true,crewActors:{},raid:CYCLE?.report(phase==="night"?base.raid:null),assault:phase==="night"&&!!base.assault,defenseWatch:phase==="night"?Math.max(0,Math.min(nightDuration(!!constructionSave),Number(base.defenseWatch)||0)):0,storyWatch:phase==="night"?Math.max(0,Math.min(nightDuration(!!constructionSave),Number(base.storyWatch)||0)):0,phase,elapsed:phase==="night"?Math.max(0,base.elapsed||0):0,kills:phase==="night"?base.kills||0:0,
  maxHealth,health:Math.max(1,Math.min(maxHealth,base.health??maxHealth)),player,zombies:restoreNightEnemies(base.zombies,{expanded:!PI_MODE&&!constructionSave}).filter(z=>phase==="night"||z.day&&z.pack),
  packTime:Math.max(0,Math.min(3600,Number(base.packTime)||0)),packDelay:Math.max(0,Math.min(8,Number(base.packDelay)||0)),
  packCursor:Math.max(0,Math.trunc(Number(base.packCursor)||0)),
  roamingCheckpoint:base.roamingPack,
  leaderSpawned:phase==="night"&&(base.leaderSpawned===true||(Array.isArray(base.zombies)&&base.zombies.some(z=>LEADERS?.get(z?.type)))),
  bullets:[],traces:[],falls:[],spawnSerial:Math.max(0,Math.trunc(base.spawnSerial)||0),nightRosterCursor:Math.max(0,Math.trunc(base.nightRosterCursor??base.spawnSerial)||0),combatMode:"axe",supplies:[],
  deer:null,
  forage:indoorStock?[]:forageLocations.flatMap(([id,type,x,y,amount])=>{
   const t=base.forageCooldowns?.[id],now=Date.now(),n=base.forageRemainders?.[id];
   const remaining=Number.isFinite(n)&&n>0?Math.min(amount,Math.trunc(n)):undefined;
   const point=safeLootPoint(x,y,34);
   return point?[{id,type,...point,amount,remaining,nextAt:Number.isFinite(t)&&t>now?Math.min(t,now+FORAGE_TYPES[type].cooldown):0}]:[];
  }),caches:indoorStock?[]:WORLD_CACHES.flatMap(([id,type,x,y,contents])=>{
   const t=base.forageCooldowns?.[id],now=Date.now(),partial=base.forageRemainders?.[id];
   const normalized=LOGISTICS?.readBag(partial,FIELD_LOAD_KEYS);
   const remaining=normalized&&Object.keys(normalized).length?normalized:undefined;
   const point=safeLootPoint(x,y,type==="locker"?62:56);
   return point?[{id,type,...point,contents,remaining,nextAt:Number.isFinite(t)&&t>now?Math.min(t,now+CACHE_COOLDOWN):0}]:[];
  }),spawn:base.spawn??.7,paused:false,ended:false,
  damageFlash:0,autosave:0,trees:treeLocations.map(({id,x,y})=>{
   const regrow=base.trees?.[id]||(legacy?.trees?.includes(id)?Date.now()+TREE_RECOVERY:0);
   return {id,kind:"tree",name:"شجرة",x,y,regrow,cut:regrow>Date.now(),harvestLeft:savedNodeYield(base.nodeYield?.[id])};
  }),rocks:rockLocations.map(({id,x,y,art,w})=>{
   const regrow=Number.isFinite(base.rocks?.[id])?base.rocks[id]:0;
   return {id,x,y,art,w,hw:15,hh:9,kind:"rock",name:"صخور",regrow,cut:regrow>Date.now(),harvestLeft:savedNodeYield(base.nodeYield?.[id])};
  }),wallSites,barricades:walls,built:new Set(base.ever||oldIDs)};
 if(sourceResourceMode(game)){
  // Preserve existing earned overflow once without leaving loose markers.
  for(const item of Array.isArray(base.supplies)?base.supplies:[]){
   if(item?.harvest&&outsideSupply(item))save[item.type]+=item.remaining;
  }
  if(Array.isArray(base.supplies))base.supplies=[];
 }else game.supplies=restoreLooseSupplies(game,housesOnly()?base.supplies?.filter?.(s=>s.harvest):base.supplies);
 game.spawnSerial=Math.max(game.spawnSerial,...game.zombies.map(z=>Number.isSafeInteger(z.raidSpawnId)?z.raidSpawnId+1:0));
 game.horde=restoreHorde(game);
 restoreHordeSerials(game);
 if(!game.horde&&game.phase==="night")game.zombies=game.zombies.filter(z=>!z.horde);
 if(campaignRoamingHorde(game)&&!game.horde)game.zombies=game.zombies.filter(z=>!z.pack||z.siege||z.persistentPursuit===true);
 restoreTrenchIngress(game);
 if(!PI_MODE&&!game.buildTrial&&!game.horde&&save.hordeChallenge?.result==="active")delete save.hordeChallenge;
 if(game.phase==="night")for(const z of game.zombies)if(z.day&&z.pack){
  z.day=false;z.dayAggro=false;delete z.heardStep;z.siege=!z.persistentPursuit&&!!(game.assault&&withinCamp(player));
 }
 if(vehicleEnabled(game)){
  setupVehicle(game);
  if(game.pickupTrial)placeTrialPickup(game,player,!!save.pickupTrialDirect);
  const car=vehicleData();if(car.owned)recoverNewTerrainPosition(car,CAR.RADIUS);
 }
 recoverNewTerrainPosition(player,player.r);
 if(legacy){delete save.legacy;const reserve=Math.max(0,starterLeft()*5-treeLocations.length*WOOD_PER_TREE);save.wood=Math.max(save.wood,reserve)}
 placeOnFreeGround(player);
 setupWildlife(game,scope);
 const job=base.construction;
 const facility=job&&facilities().find(f=>f.id===(job.id==="gun"?"bench":job.id)&&level(f.id)===job.level);
 const rev=base.layout||0,priorPlot=facility&&buildings.find(f=>f.id===facility.id);
 const oldOffset=facility&&(rev<BASE_LAYOUT?oldFacilityOffset(facility.id,rev):
  priorPlot&&interactionDistance(facility)>AUTO_APPROACH?[priorPlot.dx,priorPlot.dy]:null);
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
 const defenseResume=base.defenseJob,target=defenseTarget(),trenchAutoResume=resumeTrenchTransit(game,target,defenseResume);
 if(!game.work&&validatedGateSupply(game,target,save.gateSupply))startGateSupply(game,{restore:true});
 if(!game.work&&target&&!gateSupplyKind(target.defenseId)&&defenseResume?.id===target.defenseId&&(target.defenseId!=="trench"||(defenseResume.sector??0)===target.sector)&&(interactionDistance(target)<=AUTO_APPROACH||trenchAutoResume)&&Number.isFinite(defenseResume.time)&&defenseResume.time>=0&&defenseResume.time<workDuration(target)){
  const frontTime=target.defenseId==="trench"?DEFENSE.trenchSavedTime(defenseResume.time,defenseResume.movingFronts):0;
  beginWork(target,{trenchTransit:trenchAutoResume?defenseResume.transitFrom:undefined,restoreFrontTime:frontTime});
  if(game.work&&!game.work.trench){game.work.savedTime=defenseResume.time;if(!game.work.walk)game.work.time=defenseResume.time;}
 }
 for(const f of facilities())if(level(f.id))facilitySprite(f,level(f.id));
 for(const id of ["facility-plot","facility-worksite","wall-foundation","side-timber","side-metal","farm-strip","story-radio","recycler"])WORLD_ART?.asset(id);
 const g=game;
 const reveal=()=>{
  show("gameScreen");$("fieldUpgrade").hidden=true;resizeCanvas();setCombatMode(constructionSave?"rifle":save.armory.equipped,{remember:false});tickTimedBuildings(game);refreshHud();persist();
  last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);
 };
 if(waitForOpening){
  const paths=openingBuildingPaths(g),record=save;
  // The scene must not run input, autosave, or animation while still covered.
  game=null;
  return window.LastShelterAssetLoader.prepareOpening(paths).then(ready=>{
   if(!ready||game||save!==record||!$("home").classList.contains("active"))return false;
   game=g;reveal();render();return true;
  });
 }
 reveal();
}
function withinCamp(p){const g=circleConfigs[activePerimeter()];return Math.abs(p.x-HOME_X)<=Math.max(510,g.bx+70)&&Math.abs(p.y-BASE_H/2)<=Math.max(415,g.by+65);}
function startNight({auto=false,horde=false}={}){
 const g=game;
 if(!g||g.photoStudio||g.fogArrival||g.defenseBriefing||g.paused||g.phase!=="day"||(!auto&&(g.work||g.driving||starterLeft())))return false;
 if(horde&&!hordeReady(g))return false;
 if(!auto&&!withinCamp(g.player)){toast("ارجع قرب الملجأ لبدء الليل");return false;}
 if(g.work){
  if(g.work.gateSupply)save.gateSupply=gateSupplyCheckpoint(g.work.gateSupply);
  const tr=g.trees.find(t=>t.id===g.work.target.id);if(tr)tr.flip=false;g.work=null;
 }
 g.assault=!!CYCLE&&!g.buildTrial&&(horde||!(storyAllowed()&&storyData().stage==="watch"&&!starterLeft()));
 g.raid=CYCLE?.report();g.defenseWatch=0;g.siegeChoices=null;
 const rebuild=!horde&&rebuildAllowed()&&REBUILD.arm(save.reconstruction,save.night);
 if(rebuild)save.reconstruction=rebuild;
 g.phase="night";g.elapsed=0;g.kills=0;g.storyWatch=0;g.spawn=storyPlan()?.spawnStart??.8;
 g.bullets=[];g.zombies=horde?[]:expeditionPack(g);
 if(save.nightPatrolLosses?.night!==save.night)delete save.nightPatrolLosses;
 if(horde){g.horde=save.hordeChallenge={result:"active",night:save.night,sent:0,blocked:0,trapMask:0,contactAt:null,...(clearedEntrance()?{format:2}:{})};g.spawn=HORDE.start;g.hordeFrameDebt=0;window.LastShelterZombieArt?.preload(ROSTER.nightTypes(Math.max(20,save.night)));}
 // Roamers kept their daytime restriction at sunset. When a pack already
 // occupied the night slots, it could wait harmlessly outside all night.
 for(const z of g.zombies)if(z.day){
  z.day=false;z.dayAggro=false;delete z.heardStep;z.siege=!z.persistentPursuit&&!!(g.assault&&withinCamp(g.player));
  // Routes have a phase-relative clock; a prior day route cannot expire at night.
  zombieNavigation.delete(z);zombieShoreRoutes.delete(z);
 }
 if(PI_MODE||g.buildTrial||g.horde)g.falls=[];g.spawnSerial=!PI_MODE&&!g.buildTrial&&!horde?g.zombies.reduce((serial,z)=>
  Number.isSafeInteger(z.raidSpawnId)?Math.max(serial,z.raidSpawnId+1):serial,0):0;
 g.nightRosterCursor=0;g.leaderSpawned=false;g.player.axeSwing=null;g.player.pendingArrow=null;g.player.bowPose=null;g.huntBear=null;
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
function finishNight(won,hordeResult=null){
 const g=game;if(g.phase!=="night")return;
 if(g.towerRide)leaveCombatTower(g);
 if(g.homeRoom&&(!won||g.buildTrial||g.lab||g.hordeCardTrial)){Object.assign(g.player,g.homeRoom.outside);g.homeRoom=null;g.roofFade=null;g.homeCross=null;}
 g.zombieBiteRecovery=0;
 const n=save.night,k=g.kills,stock=perks("scavenger"),bonus=Math.floor((30+4*n)*(1+(stock.nightBonusPercent??level("scavenger")*8)/100));
 const stockCoins=COINS?(stock.dawnCoins||0):0,stockMed=stock.dawnMed||0;
 const stockNote=[stockCoins?`+${stockCoins} عملات`:"",stockMed?`+${stockMed} إسعاف`:""].filter(Boolean).join(" و");
 const duration=nightDuration();
 const rebuildResult=!hordeResult&&rebuildAllowed()&&REBUILD.dawn(save.reconstruction,{night:n,won,seconds:g.defenseWatch||0});
 if(rebuildResult)save.reconstruction=rebuildResult;
 const tale=!hordeResult&&storyAllowed()?STORY.dawn(storyData(),{won,time:g.storyWatch||0,duration}):null;
 const nightEvent=won&&!hordeResult?{type:"night-win",night:n,campSeconds:g.defenseWatch||0,duration,kills:k}:null;
 if(CYCLE&&!g.buildTrial){save.lastRaid=CYCLE.report(g.raid);CYCLE.dawn(save.calendar);}
 g.assault=false;g.siegeChoices=null;
 if(tale&&tale.next.stage!==storyData().stage)save.story=tale.next;
 g.phase="day";g.elapsed=0;g.daySpawn=undefined;g.kills=0;g.zombies=won?expeditionPack(g).map(z=>{
  z.day=true;zombieNavigation.delete(z);zombieShoreRoutes.delete(z);return z;
 }):[];if(PI_MODE||!won||g.buildTrial||g.horde)g.falls=[];g.bullets=[];g.traces=[];g.player.axeSwing=null;g.work=null;g.damageFlash=0;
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
  if(campaignRoamingHorde(g))REMOTE_ROAMERS.clearPursuit(g.nightPatrols);
  g.player.x=HOME_X;g.player.y=BASE_H/2+64;
  placeOnFreeGround(g.player);
 }
 g.health=won?Math.min(g.maxHealth,g.health+30+(perks("health").dawnHeal||0)):g.maxHealth;
 g.paused=true;keys={};persist();refreshHud();
 if(g.hordeCardTrial){showHordeCardPanel(hordeResult||"lost");return;}
 showModal(`<div class="building-panel"><h2>${hordeResult?(won?defenseText("صمد الملجأ","Shelter defended"):defenseText("سقط الملجأ","Shelter overrun")):won?"أشرقت الشمس!":"عدت إلى الملجأ"}</h2><p>${hordeResult?hordeDawnNote(hordeResult):won?`نجوت من الليلة ${n} · ${k} زومبي · +${bonus} خشب و+${Math.floor(bonus*.55)} خردة${stockNote?" · من المخزن: "+stockNote:""}`:`لم تنجُ في الليلة ${n}. تقدمك ومبانيك محفوظة، والسور المتضرر يحتاج إصلاحًا.`}</p>${raidSummary(g.raid)}${rebuildResult?'<p>'+(rebuildResult.phase==="reward"?"اكتمل مشروع الإعمار. استلم جائزته من لوحة الإعمار.":"محاولة الدفاع لم تكتمل. تجهيزات المشروع محفوظة للمحاولة التالية.")+'</p>':""}<div class="building-actions">${rebuildAllowed()?'<button type="button" class="secondary" id="rebuildDawn">لوحة الإعمار</button>':""}<button class="primary" id="backToDay">${glyph("play")}متابعة النهار</button></div></div>`);
 if($("rebuildDawn"))$("rebuildDawn").onclick=()=>showRebuild("dawn");
 if(tale?.scene){$("backToDay").textContent="شاهد نهاية النداء الأخير";$("backToDay").onclick=()=>playStoryScene(tale.scene,resumeGame);return;}
 if(tale?.missed)$("modalContent").querySelector?.(".building-panel")?.insertAdjacentHTML("beforeend","<p>لم تُؤمّن طريق الناجين قرب الملجأ مدة كافية. حاول مجددًا في الليلة التالية.</p>");
 $("backToDay").onclick=resumeGame;
}
function refreshHud(){
 const g=game,night=g.phase==="night";
 if(g.suppressRaidHud)return;
 if(g.batchingHud){g.batchingHud.pending=true;return;}
 const brief=!PI_MODE?window.LastShelterQuietCards:null,now=brief?performance.now():0;
 refreshFogCampaign(g);syncCameraZoom();refreshHomeAccess(g);refreshRunControl(g);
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
 refreshTowerHud(g);refreshVehicleHud(g);
 const dayClock=$("worldClock"),missionsBtn=$("sideMissions"),interact=$("missionInteract");
 dayClock.hidden=!CYCLE||!!g.lab||!!g.buildTrial;
 missionsBtn.hidden=!missionsAllowed();
 $("sideCrew").hidden=!crewAllowed(g);
 $("sideStory").hidden=!storyAllowed();
 $("coinWallet").hidden=!COINS||!!g.lab;
 if(COINS&&!g.lab){
  const count=wallet();$("coinCount").textContent=count;
  const supplyCoins=$("supplyCoinCount");if(supplyCoins&&supplyCoins.textContent!==String(count))supplyCoins.textContent=count;
 }
 if(g.lab){
  $("nightBtn").hidden=true;$("waypointHint").hidden=true;g.wayfinderTarget=null;$("worldMission").hidden=true;interact.hidden=true;
  if($("worldMissionOffer"))$("worldMissionOffer").hidden=true;
  $("accountTag").textContent="ساحة الاختبار";$("characterTag").textContent=g.lab.mode==="all"?`الأنواع ${g.lab.count}`:ROSTER.get(g.lab.mode).name;

  if(brief)brief.mark(g,$("tutorial"),"tutorial",g.lab.result||"lab-intro",now,3600);
  $("tutorial").textContent=g.lab.result||(g.shopTrial?"تجربة المتجر · لا تخصم Pi ولا تغيّر حفظك":"تجربة منفصلة · لا تغيّر حفظك");
  $("health").textContent=Math.max(0,Math.ceil(g.health));$("kills").textContent=g.kills;$("timer").textContent=fmt(Math.floor(g.elapsed));
  $("waveProgress").style.width=Math.min(100,100*g.kills/g.lab.count)+"%";
  return;
 }
 $("sideFarm").hidden=!farmVisible();
 $("accountTag").textContent="الحساب "+account();$("characterTag").textContent="الشخصية "+character();
 if(ORIGINAL_PLAYSTYLE&&$("portraitLevel")){
  $("portraitLevel").textContent=character();
  $("survivorProfile").setAttribute("aria-label",localizedUiText("ملف الناجي والترقيات","Survivor profile and upgrades"));
 }
 const atCamp=withinCamp(g.player);
 const wallIncomplete=starterLeft()>0;
 $("nightBtn").hidden=!!g.photoStudio||night||!atCamp||wallIncomplete;$("nightBtn").disabled=wallIncomplete||!!g.work||!!g.driving;
 const nav=$("waypointHint"),target=currentWaypoint(),wayfinder=window.LastShelterHudWayfinder;
 const language=window.ShelterI18n?.getLanguage?.()??document.documentElement?.lang??"en";
 const steps=wayfinder?.remainingSteps(g.player,target)??null;
 g.wayfinderTarget=target;g.wayfinderLanguage=language;
 const hint=steps===null?"":wayfinder.formatSteps(steps,language)+" "+worldText("خطوة");
 nav.hidden=!hint||!!g.buildTrial&&!g.defenseTrial||!!g.photoStudio||!!window.LastShelterPlayHud?.isHidden?.();
 if(nav.textContent!==hint)nav.textContent=hint;
 const displayElapsed=g.horde?Math.max(0,g.elapsed-(g.horde.contactAt??g.elapsed)):g.elapsed;
 const firstContact=!!g.horde&&Number.isFinite(g.horde.contactAt);
 if(!dayClock.hidden){
  const remaining=Math.max(0,night?nightDuration()-displayElapsed:CYCLE.DAY_SECONDS-save.calendar.elapsed);
  const text=g.horde?defenseText(firstContact?"القتال · "+fmt(Math.ceil(remaining)):"القطيع في الطريق",firstContact?"Defense · "+fmt(Math.ceil(remaining)):"Horde approaching"):
   `${CYCLE.clock(save.calendar,g.phase,g.elapsed,nightDuration())} · ${night?"الفجر":"الظلام"} ${fmt(Math.ceil(remaining))}`;
  const value=$("worldClockTime");if(value.textContent!==text)value.textContent=text;
  dayClock.classList.toggle("urgent",remaining<=20);
 }
 const missionTag=$("worldMission"),m=missionActive(),offerBtn=$("worldMissionOffer");
 missionTag.hidden=!m||!!night;
 const onFoot=!g.homeRoom&&!g.towerRide&&!g.work&&!g.driving&&!g.photoStudio&&!g.ended;
 const mc={position:g.player,day:!night};
 const canAct=onFoot&&m?.target&&(m.status==="ready"||m.step?.type==="search")&&!night&&missionNear(m.target,mc);
 interact.hidden=!canAct;
 if(canAct){
  const x=$("missionInteractLabel"),label=m.status==="ready"?defenseText("تسليم المهمة","Turn in mission"):m.step?.speaker?defenseText("تحدّث مع سلمى","Talk to Salma"):defenseText("افحص موقع المهمة","Inspect mission site");
  if(x.textContent!==label)x.textContent=label;
 }
 if(offerBtn)offerBtn.hidden=!missionsAllowed()||!onFoot||!!canAct||!missionNear(MISSIONS.camp,mc);
 const openLabel=$("worldMissionOfferLabel");if(openLabel){const text=defenseText("المهام","Missions");if(openLabel.textContent!==text)openLabel.textContent=text;}
 if(m&&!night){const text=missionStepCopy(m,mc);const progress=m.step&&(m.contract||missionMetric(m.step))?" · "+m.progress+" / "+m.total:"";const value=text+progress;if(missionTag.textContent!==value)missionTag.textContent=value;}
 $("nightLabel").textContent="ابدأ الليلة "+save.night;
 const raidRules=hordeRules(g.horde),raidWave=g.horde?hordeWave(g.horde.sent,raidRules):0;
 $("tutorial").textContent=g.horde?defenseText("الجنوب · القطيع: "+g.horde.sent+" / "+raidRules.maximum+" · موجة "+raidWave+" / "+(raidRules.waves??6)+(clearedEntrance()?"":" · الفخاخ: "+hordeTrapsLeft(g.horde)+" / 10"),"South · Horde: "+g.horde.sent+" / "+raidRules.maximum+" · Wave "+raidWave+" / "+(raidRules.waves??6)+(clearedEntrance()?"":" · Traps: "+hordeTrapsLeft(g.horde)+" / 10")):g.photoStudio?photoTitle():(g.buildTrial?"اختبار البناء · ":"")+(night?"الليلة "+save.night+" · اصمد حتى الفجر":explorationLabel(g.player)||goalText());
 if(brief){
  const note=$("tutorial"),tipKey=g.horde?"horde-"+raidWave:night?"night-"+save.night:note.textContent;
  brief.mark(g,note,"tutorial",tipKey,now,3900);
  const missionKey=!m||night?null:[m.id??m.contract?.id,m.step?.label,m.status,m.progress].join("|");
  brief.mark(g,missionTag,"mission",missionKey,now,4300);
 }
 $("health").textContent=Math.max(0,Math.ceil(g.health))+" / "+g.maxHealth;
 const meter=$("sprintSkillMeter"),charge=SKILLS?.staminaSeconds(skillRank("stamina"))||0;
 if(meter){meter.hidden=!charge||!canUseRun(g)||!originalRunEnabled();if(!meter.hidden){meter.max=charge;meter.value=g.player.sprintCharge??charge;}}
 $("kills").textContent=g.kills;$("timer").textContent=fmt(night?Math.max(0,Math.ceil(nightDuration()-displayElapsed)):0);
 $("waveProgress").style.width=(night?Math.min(1,displayElapsed/nightDuration())*100:0)+"%";
 $("energy").textContent=energy();$("wood").textContent=save.wood;$("scrap").textContent=save.scrap;$("med").textContent=supplyMed();$("stone").textContent=save.stone;
}
function nightSpawnPoint(siege,clearance=18,avoidEnemies=false){
 const angle=Math.floor(Math.random()*8)*Math.PI/4;
 const defended=defenseEnabled(game)&&!game.buildTrial&&hordeHasPermanentDefense();
 const ring=defended?Math.max(activePerimeter(),DEFENSE.read(save.defensePrep).ring):activePerimeter();
 const edge=circleConfigs[ring],player=game.player,margin=defended?132:55;
 const remote=WORLD&&!withinCamp(player)&&!siege;
 const origin=remote?player:{x:HOME_X,y:BASE_H/2};
 // Evaluate the intersection separately for each bearing. Reusing the
 // first bearing's distance skipped some walls and stranded other waves.
 const view=avoidEnemies&&!PI_MODE?viewFrame():null,cam=view?camera():null;
 let fallback=null;
 for(const extra of (view?[0,58,116,178,242]:[0,58,116]))for(let i=0;i<8;i++){
  const theta=angle+i*Math.PI/4,vx=Math.cos(theta),vy=Math.sin(theta);
  const reach=remote?244+extra:Math.min((edge.bx+margin+extra)/Math.max(.001,Math.abs(vx)),(edge.by+margin+extra)/Math.max(.001,Math.abs(vy)));
  const x=Math.max(clearance,Math.min(WW-clearance,origin.x+vx*reach+(Math.random()-.5)*24));
  const y=Math.max(clearance,Math.min(HH-clearance,origin.y+vy*reach+(Math.random()-.5)*24));
  if((remote||Math.abs(x-origin.x)>edge.bx+clearance||Math.abs(y-origin.y)>edge.by+clearance)&&
     (!defended||!trenchHit(x,y,hordeTrenchParts(game),DEFENSE.stages[1].hh+clearance))&&
     Math.hypot(x-player.x,y-player.y)>(remote?145:104)&&!solids({x,y}).some(b=>hits(x,y,clearance,b))&&
     (!avoidEnemies||!game.zombies.some(z=>!z.dead&&Math.hypot(z.x-x,z.y-y)<z.r+clearance+6))){
   if(!view||x<cam.x-45||x>cam.x+view.w+45||y<cam.y-45||y>cam.y+view.h+45)return {x,y};
   fallback??={x,y};
  }
 }
 return fallback;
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
function nightWave(g=game){
 const route=storyPlan(),earlyBeacon=!!route&&route===STORY?.branches.beacon&&g.elapsed<10;
 const normal=ENCOUNTERS?.night(save.night,{story:storyAllowed()&&storyData().stage==="watch",earlyBeacon})||
  {cap:Math.min(11,5+Math.floor(save.night/2)),interval:Math.max(.60,(1.9-.045*(save.night-1))*(earlyBeacon?.72:1))};
 const expanded=!PI_MODE&&!g.buildTrial&&!g.lab&&!g.horde;
 return {cap:expanded?Math.min(30,normal.cap*2+Math.floor(save.night/5)):normal.cap,interval:normal.interval,expanded};
}
function spawnZombie(){
 const n=save.night,live=new Set(game.zombies.filter(z=>!z.dead).map(z=>z.type||"walker"));
 const cursor=game.nightRosterCursor??0,rule=nightWave(game),bigger=rule.expanded;
 if(bigger&&game.zombies.filter(z=>!z.dead).length>=rule.cap-(pendingLeader(game)?1:0))return false;
 const types=bigger?ROSTER?.nightTypes(n):null;
 const choice=ROSTER?.nextNight(n,cursor,live)
  ??(types?.length?{type:types[cursor%types.length],cursor:(cursor+1)%types.length}:!ROSTER&&(bigger||!live.has("walker"))?{type:"walker",cursor:0}:null);
 if(!choice)return false;
 const siege=!!game.assault&&game.spawnSerial%3!==2,spot=nightSpawnPoint(siege,18,bigger);
 if(!spot)return false;
 const {x,y}=spot,serial=game.spawnSerial++,scale=1+Math.min(n-1,20)*.05,type=choice.type;
 game.nightRosterCursor=choice.cursor;
 const fresh=ROSTER?.make(type,x,y,scale,(serial*.73)%2.1);
 if(fresh){fresh.siege=siege;if(bigger)fresh.raidSpawnId=serial;game.zombies.push(fresh);return true;}
 const stats={walker:[24,56,17],runner:n===1?[17,72,12]:[20,80,19],tank:[64,42,24]}[type];
 game.zombies.push({x,y,type,hp:stats[0]*scale,maxHp:stats[0]*scale,speed:stats[1],damage:stats[2]*scale,r:type==="tank"?17:12,attack:0,siege,...(bigger?{raidSpawnId:serial}:{})});
 return true;
}
function resizeCanvas(){
 const d=Math.min(devicePixelRatio||1,2);
 const w=Math.floor(canvas.clientWidth*d),h=Math.floor(canvas.clientHeight*d);
 // A transient zero-size layout or no-op resize should not erase a valid scene.
 if(w<1||h<1)return false;
 if(canvas.width!==w)canvas.width=w;
 if(canvas.height!==h)canvas.height=h;
 ctx.setTransform(d,0,0,d,0,0);
 return true;
}
function redrawCanvasWhenIdle(){
 if(game&&(game.paused||game.ended))requestAnimationFrame(()=>{if(game&&(game.paused||game.ended))render();});
}
new ResizeObserver(()=>{if($("gameScreen").classList.contains("active")&&resizeCanvas())redrawCanvasWhenIdle();}).observe(canvas);
canvas.addEventListener("contextlost",()=>resetPad());
canvas.addEventListener("contextrestored",()=>{if(game&&resizeCanvas())redrawCanvasWhenIdle();});
const AXE_DURATION=.78, AXE_CONTACT=.43, AXE_RANGE=53;
function weaponsUnlockedForTest(){return !!(game?.buildTrial&&!game.towerTrial||game?.lab&&!game.shopTrial)}
function ownsFirearm(id){return FIREARMS.includes(id)&&(weaponsUnlockedForTest()||save.armory.owned[id])}
function vehicleEnabled(g=game){return !!(CAR&&!PI_MODE&&WORLD&&g&&!g.lab&&(!g.buildTrial||g.pickupTrial)&&!g.photoStudio&&!g.fogRescue&&!g.doorTrial&&g.forage);}
function towEnabled(g=game){return !!(TOW&&vehicleEnabled(g)&&!g.buildTrial&&!arenaSave&&!constructionSave);}
function towTruck(){return save.towTruck?.owned?save.towTruck:null;}
function towWrecks(g){
 const s=towTruck();
 return (g.towSites||[]).filter(w=>!s?.delivered.includes(w.id)).map(w=>({...w,heading:-.5,...s?.moved[w.id]}));
}
const WRECK_SCRAP_PER_DAY=6;
function wreckScrapRemaining(id){
 const record=save.wreckScrap,amount=record?.day===marketDay()?record.used?.[id]:0;
 return Math.max(0,WRECK_SCRAP_PER_DAY-(Number.isInteger(amount)&&amount>=0?amount:0));
}
function nearbyScrapWreck(g){
 if(!sourceResourceMode(g)||!towEnabled(g)||g.phase!=="day"||g.driving||g.homeRoom||g.towerRide||g.fortHidden)return null;
 const p=g.player,attached=towTruck()?.attached;
 const nearby=towWrecks(g).filter(w=>w.id!==attached&&wreckScrapRemaining(w.id)>0&&CAR.near(p,w,56));
 if(!nearby.length)return null;
 const obstacles=solids(p);
 return nearby.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))
  .find(w=>!zombieTrace(p,w,3,obstacles.filter(o=>o.towId!==w.id&&TOW.landmarkObstacleId(o)!==w.id)))||null;
}
function collectWreckScrap(g,w){
 if(g!==game||g.paused||nearbyScrapWreck(g)?.id!==w.id)return false;
 const n=wreckScrapRemaining(w.id),prior={cargo:save.fieldCargo,scrap:save.scrap,wreck:save.wreckScrap};
 const found=carryPickup({scrap:n}),taken=found?found.count:n;
 if(!taken)return false;
 if(!found)save.scrap+=taken;
 const day=marketDay(),used=prior.wreck?.day===day?prior.wreck.used:{};
 save.wreckScrap={day,used:{...used,[w.id]:WRECK_SCRAP_PER_DAY-n+taken}};
 if(!persist()){save.fieldCargo=prior.cargo;save.scrap=prior.scrap;save.wreckScrap=prior.wreck;return false;}
 playSfx("pickup",{gain:.66});refreshHud();toast(cargoName("scrap")+" +"+taken);return true;
}
// The collision index owns the original fixed landmark boxes. Replace only
// cars that have moved, with the same boxes translated to the new position.
function towLandmarkSolids(g,focus){
 const fixed=LAND?.solids(focus,390)||[];
 const s=towEnabled(g)&&towTruck();
 if(!s||!focus)return fixed;
 const moved=s.moved,cars=TOW.landmarkCars();
 if(!cars.some(car=>moved[car.id]))return fixed;
 const result=fixed.filter(b=>!moved[TOW.landmarkObstacleId(b)]);
 for(const car of cars){
  const at=moved[car.id];
  if(!at||Math.abs(focus.x-at.x)>520||Math.abs(focus.y-at.y)>520)continue;
  const center=towCarAnchor(car);
  for(const b of car.bounds)result.push({...b,x:b.x+at.x-center.x,y:b.y+at.y-center.y,parkedVehicle:true,towId:car.id});
 }
 return result;
}
function towCarAnchor(s){
 const b=s.bounds[0];return {id:s.id,x:b?.x??s.x,y:b?.y??s.y,heading:s.angle||0};
}
function towLandmarksVisible(g,cam,w,h){
 const scenery=LAND?.visible(cam,w,h)||[],s=towEnabled(g)&&towTruck();
 if(!s)return scenery;
 const cars=TOW.landmarkCars();if(!cars.some(car=>s.moved[car.id]))return scenery;
 const rest=scenery.filter(car=>!s.moved[car.id]);
 for(const car of cars){
  const at=s.moved[car.id];if(!at)continue;
  const ref=towCarAnchor(car),x=car.x+at.x-ref.x,y=car.y+at.y-ref.y;
  if(x+car.w<cam.x||x-car.w>cam.x+w||y+car.w*.12<cam.y||y-car.w*car.ratio>cam.y+h)continue;
  rest.push({...car,x,y});
 }
 return rest;
}
function towScoutAttached(){return towTruck()?.attached===CAR?.WRECK.id;}
function towObstacles(g,withDriven=false){
 if(!towEnabled(g))return [];
 const s=towTruck(),truck=s&&(!g.towDriving||withDriven);
 return [...(truck?[TOW.footprint(s,TOW.RADIUS,"truck")]:[]),
  ...towWrecks(g).filter(w=>withDriven||!g.towDriving||s?.attached!==w.id).map(w=>TOW.footprint(w,TOW.WRECK_R,w.id))];
}
function towDestinations(g){
 if(!towEnabled(g)||!towTruck())return [];
 return [
  ...(g.towYard?[{...g.towYard,name:localizedUiText("ساحة الخردة في الملجأ","Shelter scrap yard"),label:localizedUiText("سلّم السيارات المسحوبة هنا.","Deliver recovered wrecks here.")}]:[]),
  ...(!g.towDriving?[{...towTruck(),id:"tow-truck",name:localizedUiText("شاحنة السحب","Tow truck")}]:[]),
  ...towWrecks(g).filter(w=>w.id!==towTruck().attached).map((w)=>({...w,name:localizedUiText("سيارة خردة","Salvage wreck"),label:localizedUiText("اسحبها إلى الملجأ.","Tow it back to the shelter.")})),
 ];
}
function towScenery(g){
 if(!towEnabled(g))return [];
 return [...(towTruck()?[{...towTruck(),kind:"tow-truck"}]:[]),...towWrecks(g).map(w=>({...w,kind:"tow-wreck"}))];
}
function towClear(g,a,b,r=TOW.WRECK_R){
 const d=Math.hypot(b.x-a.x,b.y-a.y),steps=Math.max(1,Math.ceil(d/8));
 const obs=solids(g.player).filter(q=>q.towId!==towTruck()?.attached||!q.towId);
 for(let i=1;i<=steps;i++){
  const x=a.x+(b.x-a.x)*i/steps,y=a.y+(b.y-a.y)*i/steps;
  if(x<r||y<r||x>WW-r||y>HH-r||FRONT?.insidePlayable?.(x,y,r)===false||obs.some(q=>hits(x,y,r,q)))return false;
 }
 return true;
}
function towAction(g){
 if(!towEnabled(g)||!g.towDriving||g.ended||g.paused)return null;
 const s=towTruck(),yard=g.towYard;if(!s)return null;
 const scrap=id=>TOW.SITES.some(w=>w.id===id);
 if(s.attached){
  const w=s.moved[s.attached],recovery=scrap(s.attached);
  if(recovery&&w&&yard&&CAR.near(s,yard,68)&&CAR.near(w,yard,142)&&inShelterLootZone(w.x,w.y,activePerimeter(),-5))return {op:"deliver",label:localizedUiText("سلّم الخردة","Deliver wreck")};
  return {op:"release",label:recovery?localizedUiText("افصل الخردة","Detach wreck"):localizedUiText("افصل السيارة","Detach vehicle")};
 }
 const scout=vehicleMarker(g);
 const w=[...towWrecks(g),...(scout?[{...scout,heading:vehicleScoutHeading(g)}]:[]),
  ...TOW.landmarkCars().map(car=>({...towCarAnchor(car),...s.moved[car.id]}))]
  .filter(w=>{const d=Math.hypot(w.x-s.x,w.y-s.y);return d>=TOW.MIN_GAP&&d<=TOW.MAX_GAP;})
  .sort((a,b)=>Math.hypot(a.x-s.x,a.y-s.y)-Math.hypot(b.x-s.x,b.y-s.y))[0];
 return w?{op:"hook",w,recovery:scrap(w.id),label:scrap(w.id)?localizedUiText("اربط الخردة","Hook wreck"):localizedUiText("اربط السيارة","Hook vehicle")}:null;
}
function useTow(){
 const g=game,q=towAction(g);
 if(!q)return false;
 const s=towTruck();
 if(q.op==="deliver"){
  const reward=TOW.deliver(s,true);if(!reward)return false;
  save.scrap+=reward;delete save.waypoint;playSfx("eventCargo",{gain:.7});
  toast(localizedUiText("تم تسليم السيارة إلى الملجأ · +"+reward+" خردة","Wreck delivered to the shelter · +"+reward+" scrap"));
 }else if(q.op==="hook"){
  // Clear line before attaching; ignore only this wreck's own body.
  const obs=solids(g.player).filter(o=>o.towId!==q.w.id&&TOW.landmarkObstacleId(o)!==q.w.id);
  if(zombieTrace(s,q.w,4,obs)){toast(localizedUiText("العائق يمنع ربط الكابل.","An obstacle blocks the tow cable."));return true;}
  if(!TOW.hook(s,q.w))return false;
  if(q.recovery&&g.towYard)save.waypoint=g.towYard.id;
  playSfx("eventCargo",{gain:.55});
  toast(q.recovery?localizedUiText("السيارة مربوطة. اتجه إلى ساحة الخردة.","Wreck attached. Head to the scrap yard."):
   localizedUiText("السيارة مربوطة. اسحبها أينما تريد ثم افصل الكابل.","Vehicle attached. Tow it where you want, then detach."));
 }else{
  const scout=towScoutAttached();
  if(!TOW.release(s))return false;
  if(scout&&vehicleData().owned)delete s.moved[CAR.WRECK.id];
 }
 persist();refreshHud();return true;
}
function boardTow(g){
 const p=g.player,s=towTruck();
 if(!s||!CAR.near(p,s,54)||g.driving||g.homeRoom||g.paused||g.ended)return false;
 const obs=solids(p).filter(b=>b.towId!=="truck");
 if(obs.some(b=>hits(s.x,s.y,TOW.RADIUS,b))||zombieTrace(p,s,8,obs))return false;
 if(g.carFX){g.carFX.sfx?.stop();g.carFX=null;}
 p.x=s.x;p.y=s.y;p.r=TOW.RADIUS;p.axeSwing=null;p.pendingArrow=null;p.bowPose=null;
 g.towDriving=g.driving=true;
 if(save.waypoint==="tow-truck")delete save.waypoint;
 persist();refreshHud();return true;
}
function parkTow(g,forced){
 const p=g.player,s=towTruck(),obs=solids(p),w=s.attached&&s.moved[s.attached];
 if(w)obs.push(towScoutAttached()?CAR.footprint(w):TOW.footprint(w,TOW.WRECK_R));
 const free=q=>q.x>=12&&q.y>=12&&q.x<=WW-12&&q.y<=HH-12&&FRONT?.insidePlayable?.(q.x,q.y,12)!==false&&!obs.some(b=>hits(q.x,q.y,12,b))&&!zombieTrace(p,q,7,obs);
 let exit=null;
 for(const d of [41,53,68]){
  exit=[2,-2,1,-1,3,-3,0,4].map(i=>{const a=s.heading+i*Math.PI/4;return {x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d};}).find(free);
  if(exit)break;
 }
 if(!exit&&!forced){toast(localizedUiText("حرّك الشاحنة قليلًا قبل النزول.","Move the truck a little before exiting."));return false;}
 s.x=p.x;s.y=p.y;g.towDriving=g.driving=false;p.r=12;
 if(exit&&!forced)Object.assign(p,exit);
 if(!forced){persist();refreshHud();}return true;
}
function driveTow(g,dx,dy,pace,dt){
 const p=g.player,s=towTruck(),x=p.x,y=p.y,step=TOW.SPEED*pace*(VL?.limit(g.pickupPace)??1)*(s.attached?TOW.LOADED_SPEED:1)*dt;
 moveBody(p,dx*step,dy*step);
 if(Math.hypot(p.x-x,p.y-y)<=.001)return;
 const scout=towScoutAttached();
 if(!TOW.follow(s,p,(a,b)=>towClear(g,a,b,scout?CAR.RADIUS:TOW.WRECK_R))){p.x=x;p.y=y;return;}
 if(scout&&vehicleData().owned)Object.assign(vehicleData(),s.moved[CAR.WRECK.id]);
 s.heading=Math.atan2(p.y-y,p.x-x);s.x=p.x;s.y=p.y;p.dirX=dx;p.dirY=dy;
}
function towShopPicture(){return `<svg class="tow-shop-art" width="92" height="92" viewBox="443 443 444 444" overflow="hidden" aria-hidden="true"><image href="assets/vehicle-trial/willow-tow-right.png" width="1774" height="887"></image></svg>`;}
function showTowShop(back){
 const g=game,s=towTruck(),yard=g?.towYard;
 const can=!!(g&&g.paused&&towEnabled(g)&&!g.ended&&g.phase==="day"&&!g.driving&&!g.homeRoom&&inShelterLootZone(g.player.x,g.player.y));
 const t=(ar,en)=>localizedUiText(ar,en),gem=ORIGINAL_GEM_SHOP,funds=gem?gemWallet():wallet(),price=gem?TOW.GEM_PRICE:TOW.PRICE;
 const status=s?t("مملوكة. ستجد الشاحنة على الخريطة.","Owned. Find your truck on the map."):!can?t("الشراء متاح داخل الملجأ أثناء النهار.","Buy it at the shelter during the day."):!yard?t("لا توجد مساحة آمنة للتسليم الآن.","No clear delivery space right now."):funds<price?(gem?t("رصيد الجواهر غير كافٍ.","Not enough gems."):t("رصيد العملات غير كافٍ.","Not enough shelter coins.")):t("ستجد الشاحنة في ساحة الخردة بعد الشراء.","The truck will be waiting at the scrap yard.");
 showModal(`<section class="building-panel facility-sheet" aria-labelledby="towShopTitle"><header class="facility-header"><div><h2 class="facility-title" id="towShopTitle">${glyph("vehicle")} ${t("شاحنة السحب","Tow truck")}</h2><p>${t("اسحب سيارات الخردة إلى الملجأ وفكّكها لمواد البناء.","Recover wrecks and turn them into building scrap at the shelter.")}</p></div><b class="facility-level">${gem?"💎":glyph("coin")} <bdi>${funds}</bdi></b></header><div class="bag-body">${towShopPicture()}<p><strong>${gem?"💎":glyph("coin")} <bdi>${price}</bdi> ${gem?t("جوهرة","gems"):t("عملة من اللعبة","shelter coins")}</strong></p><p role="status">${status}</p></div><footer class="facility-footer"><div class="building-actions"><button id="towShopBack" type="button" class="secondary">${t("رجوع","Back")}</button><button id="towShopBuy" type="button" class="primary" ${s||!can||!yard||funds<price?"disabled":""}>${t("اشترِ شاحنة السحب","Buy tow truck")}</button></div></footer></section>`);
 $("towShopBack").onclick=back;
 $("towShopBuy").onclick=()=>{
  if(game!==g||!g?.paused||!can||!yard||towTruck()||(gem&&(!gemCampaign()||gemWallet()<price)))return;
  const p=CAR.freePoint(yard,TOW.RADIUS+5,(x,y,r)=>CAR.near({x,y},yard,65)&&inShelterLootZone(x,y,0,-28)&&
   !hits(x,y,r,{x:g.player.x,y:g.player.y,hw:12,hh:12})&&!solids(g.player).some(b=>hits(x,y,r,b)));
  const purchase=gem?TOW.purchaseWithGems(towTruck(),gemWallet(),p):TOW.purchase(towTruck(),wallet(),p);if(!purchase){toast(t("أخلِ مساحة قرب ساحة الخردة.","Clear space near the scrap yard."));return;}
  const currency=gem?"gems":"coins",balance=save[currency],prior=save.towTruck,wp=save.waypoint;
  save.towTruck=purchase.truck;save[currency]=purchase[currency];save.waypoint="tow-truck";
  if(!persist()){save.towTruck=prior;save[currency]=balance;save.waypoint=wp;toast(t("لم يُخصم الرصيد لأن الحفظ تعذّر.","Balance was not charged because saving failed."));return;}
  playSfx(document.body?.dataset?.originalAudit==="2"?"ui_confirm":"coins",{gain:.6});refreshHud();showTowShop(back);
 };
}

function gemWallet(){return Number.isSafeInteger(save.gems)&&save.gems>=0?save.gems:0;}
function gemCampaign(){return !!(ORIGINAL_GEM_SHOP&&game?.paused&&!game.ended&&!game.lab&&!game.buildTrial&&!game.vehicleLab&&!game.photoStudio&&!arenaSave&&!constructionSave);}
const GEM_OFFERS=Object.freeze([
 {id:"pistol",ar:"مسدس",en:"Pistol",price:80,icon:"pistol"},
 {id:"rifle",ar:"بندقية",en:"Rifle",price:100,icon:"rifle"},
 {id:"ammo",ar:"١٠٠ رصاصة",en:"100 rounds",price:10,icon:"ammo"},
 {id:"fuel",ar:"علبة وقود",en:"Fuel can",price:10,icon:"fuel"},
 {id:"med",ar:"٥ حقائب إسعاف",en:"5 medkits",price:25,icon:"med"},
 {id:"materials",ar:"مواد بناء",en:"Building supplies",price:5,icon:"wood",detail:["١٠٠ خشب، ٥٠ خردة، ٢٥ حجرًا","100 wood, 50 scrap, 25 stone"]},
]);
function gemOfferBlock(id){
 if(id==="ammo"&&save.armory.ammo>ARMORY_AMMO_CAP-100)return ["لا مساحة لـ١٠٠ رصاصة.","Not enough room for 100 rounds."];
 if(id==="fuel"){
  if(!save.vehicle?.owned)return ["أصلح سيارة الاستكشاف أولًا.","Repair the scout vehicle first."];
  if(save.vehicle.can)return ["لديك علبة وقود بالفعل.","You already carry a fuel can."];
 }
 return null;
}
function buyGemOffer(id){
 const o=GEM_OFFERS.find(x=>x.id===id),before=gemWallet();
 if(!gemCampaign()||!o||before<o.price||save.armory.owned[id]||gemOfferBlock(id))return false;
 const prior={gems:save.gems,armory:save.armory,med:save.med,wood:save.wood,scrap:save.scrap,stone:save.stone,vehicle:save.vehicle};
 save.gems=before-o.price;
 if(id==="pistol"||id==="rifle")save.armory={...save.armory,owned:{...save.armory.owned,[id]:true}};
 else if(id==="ammo")save.armory={...save.armory,ammo:armoryAmmo(save.armory.ammo+100)};
 else if(id==="med")save.med+=5;
 else if(id==="fuel")save.vehicle={...save.vehicle,can:true};
 else {save.wood+=100;save.scrap+=50;save.stone+=25;}
 if(!persist()){Object.assign(save,prior);return false;}
 refreshHud();playSfx("ui_confirm",{gain:.6});return true;
}
function showGemShop(back=resumeGame,notice=""){
 if(!ORIGINAL_GEM_SHOP)return;
 const t=localizedUiText,balance=gemWallet(),can=gemCampaign();
 const offer=o=>{
  const block=gemOfferBlock(o.id),owned=save.armory.owned[o.id];
  return `<button class="secondary fort-sku" type="button" id="gemOffer-${o.id}" ${!can||balance<o.price||owned||block?"disabled":""}>${o.id==="fuel"?'<img class="ui-glyph" src="assets/loot-a/fuel-icon.webp" alt="">':equipmentGlyph(o.icon,o.id==="pistol"||o.id==="rifle"?"attack":o.icon)}<span><b>${t(o.ar,o.en)}</b>${owned?`<small>${t("مملوك","Owned")}</small>`:block?`<small>${t(...block)}</small>`:o.detail?`<small>${t(...o.detail)}</small>`:""}</span><bdi>💎 ${o.price}</bdi></button>`;
 };
 showModal(`<section class="building-panel facility-sheet fort-shop" aria-labelledby="gemShopTitle">
 <header class="facility-header"><div><h2 class="facility-title" id="gemShopTitle">💎 ${t("متجر الجواهر","Gem Shop")}</h2><p>${t("الجواهر رصيد مستقل عن عملات الملجأ.","Gems are separate from shelter coins.")}</p></div><b class="facility-level">💎 <bdi>${balance}</bdi></b></header>
 <div class="bag-body fort-shop-body" id="gemShopBody" tabindex="0">
 <p role="status">${notice||t("إعلانات المكافآت غير متاحة في هذه النسخة حاليًا.","Rewarded ads are currently unavailable in this build.")}</p>
 <button type="button" class="secondary" disabled>▶ ${t("شاهد إعلانًا: +١٠ جواهر","Watch an ad: +10 gems")}</button>
 <div class="fort-catalog">${GEM_OFFERS.map(offer).join("")}
 ${TOW?`<button class="secondary fort-sku fort-tow-sku" type="button" id="gemOffer-tow">${towShopPicture()}<span><b>${t("شاحنة السحب","Tow truck")}</b>${towTruck()?`<small>${t("مملوكة","Owned")}</small>`:""}</span><bdi>💎 ${TOW.GEM_PRICE}</bdi></button>`:""}</div></div>
 <footer class="facility-footer"><div class="building-actions"><button id="gemShopClose" class="secondary" type="button">${t("رجوع","Back")}</button></div></footer></section>`);
 attachFarmScroll($("gemShopBody"),true);
 $("gemShopClose").onclick=back;
 if(TOW)$("gemOffer-tow").onclick=()=>showTowShop(()=>showGemShop(back));
 for(const o of GEM_OFFERS)$("gemOffer-"+o.id).onclick=()=>{
  const ok=buyGemOffer(o.id);showGemShop(back,ok?t("تم الشراء.","Purchase complete."):t("لم يكتمل الشراء. لم يُخصم الرصيد.","Purchase not completed. No gems were charged."));
 };
}

function vehicleData(){return save.vehicle??=CAR.read(null,WW,HH);}
const VEHICLE_REPAIR_ACCOUNT_LEVEL=5;
const vehicleMissionLockText="تُفتح مهمة إصلاح السيارة عند بلوغ مستوى الحساب ٥.";
// Keep the wreck as scenery and retain older collections. Only the mission is gated;
// already-owned vehicles and the Pi release keep their existing behavior.
function vehicleMissionAvailable(){return !PI_MODE&&(save.vehicle?.owned===true||account()>=VEHICLE_REPAIR_ACCOUNT_LEVEL);}
function setupVehicle(g){
 const free=(x,y,r)=>x>r&&x<WW-r&&y>r&&y<HH-r&&!solids({x,y}).some(b=>hits(x,y,r,b));
 const supplyGround=(x,y,r)=>!inShelterLootZone(x,y,circleConfigs.length-1,54)&&free(x,y,r)&&
  !lootPlacementBoxes({x,y},0,g.trees,g.treeStumps||[]).some(b=>lootBoxesOverlap(lootArtBox(x,y,r*2),b));
 g.carWreck=CAR.freePoint(CAR.WRECK,CAR.RADIUS+8,free);
 g.carDepot=CAR.freePoint(CAR.DEPOT,22,supplyGround);
 g.carParts=CAR.PARTS.map(p=>CAR.freePoint(p,20,supplyGround)).filter(Boolean);
 if(towEnabled(g)){
  TOW.prefetch();
  // Parked movable vehicles must not change permanent waypoint identities after a reload.
  const clear=(x,y,r)=>x>r&&x<WW-r&&y>r&&y<HH-r&&
   !solids({x,y}).some(b=>!b.parkedVehicle&&hits(x,y,r,b))&&!hits(x,y,r,CAR.footprint(g.carWreck||CAR.WRECK));
  g.towYard=CAR.freePoint(TOW.DEPOT,30,(x,y,r)=>inShelterLootZone(x,y,0,-38)&&clear(x,y,r)&&
   !facilities().some(f=>hits(x,y,r+14,f)));
  g.towSites=TOW.SITES.map(site=>CAR.freePoint(site,29,(x,y,r)=>!inShelterLootZone(x,y,2,36)&&clear(x,y,r)))
   .filter(Boolean);
 }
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
 if(!vehicleEnabled(g))return [];
 const vehicle=(!g.driving||g.towDriving)&&vehicleMarker(g);
 return [...(vehicle&&!(g.towDriving&&towScoutAttached())?[{...CAR.footprint(vehicle),towId:CAR.WRECK.id}]:[]),...towObstacles(g)];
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
 if(!s.owned){
  const at=towEnabled(g)&&towTruck()?.moved[CAR.WRECK.id];
  return at?{...(g.carWreck||CAR.WRECK),...at}:g.carWreck;
 }
 const p=g.driving&&!g.towDriving?g.player:s;
 return {id:CAR.WRECK.id,name:"سيارتك",label:"المركبة التي أصلحتها ومكان ركنها الحالي.",x:p.x,y:p.y};
}
function vehicleDestinations(g=game){
 if(!vehicleEnabled(g))return [];
 const rows=towDestinations(g);
 if(!vehicleMissionAvailable())return rows;
 const s=vehicleData();
 if(!s.started)return rows;
 const marker=vehicleMarker(g);
 if(marker&&!g.driving)rows.push(marker);
 if(s.inspected&&!s.owned)rows.push(...(g.carParts||[]).filter(p=>!s.parts.includes(p.id)));
 if(s.owned&&g.carDepot)rows.push(g.carDepot);
 return rows;
}
function vehicleScoutHeading(g){
 const s=vehicleData(),m=vehicleMarker(g);
 return Number.isFinite(m?.heading)?m.heading:s.heading;
}
function vehicleScenery(g){
 if(!vehicleEnabled(g))return [];
 const s=vehicleData(),m=vehicleMarker(g),rows=towScenery(g);
 if(m)rows.push({kind:"vehicle",x:m.x,y:m.y,art:{...s,heading:vehicleScoutHeading(g)}});
 if(vehicleMissionAvailable()&&s.inspected&&!s.owned)for(const p of g.carParts||[])if(!s.parts.includes(p.id))rows.push({...p,kind:"vehicle-point"});
 if(s.owned&&g.carDepot)rows.push({...g.carDepot,kind:"vehicle-point"});
 return rows;
}
function vehicleAction(g=game){
 if(g?.homeRoom)return null;
 if(!vehicleEnabled(g)||g.ended||g.work||g.towerRide||g.fortVisit||g.farmGesture||carTransition(g))return null;
 if(g.driving)return {kind:"park",label:g.towDriving?localizedUiText("انزل من شاحنة السحب","Exit tow truck"):"انزل من السيارة"};
 const p=g.player;
 if(towEnabled(g)&&towTruck()&&CAR.near(p,towTruck(),54))return {kind:"tow-board",label:localizedUiText("قد شاحنة السحب","Drive tow truck")};
 const wreck=nearbyScrapWreck(g);if(wreck)return {kind:"wreck-scrap",wreck,label:localizedUiText("فكّك خردة السيارة","Salvage wreck")};
 if(!vehicleMissionAvailable())return null;
 const s=vehicleData(),marker=vehicleMarker(g);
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
 const bar=$(id);if(!bar||!VL||typeof bar.querySelector!=="function")return;
 bar.hidden=!visible;if(!visible)return;
 const down=bar.querySelector("[data-pace-down]"),up=bar.querySelector("[data-pace-up]"),read=bar.querySelector("[data-pace-read]");
 if(!down||!up||!read)return;
 bar.setAttribute("aria-label",localizedUiText("حد سرعة السيارة","Vehicle speed limit"));
 down.setAttribute("aria-label",localizedUiText("خفّض حد السرعة","Lower speed limit"));
 up.setAttribute("aria-label",localizedUiText("ارفع حد السرعة","Raise speed limit"));
 const steps=["slow","normal","full"],i=steps.indexOf(VL.cap(owner[key]));
 down.disabled=i===0;up.disabled=i===2;
 const value=["35%","65%","100%"][i];if(read.textContent!==value)read.textContent=value;
 const change=n=>{owner[key]=steps[Math.max(0,Math.min(2,i+n))];pickupLimitControl(id,true,owner,key);};
 down.onclick=()=>change(-1);up.onclick=()=>change(1);
}
function refreshVehicleHud(g){
 const control=$("vehicleInteract"),badge=$("vehicleFuel");
 if(!control||!badge)return;
 const q=vehicleAction(g);
 const ring=$("driveExitRing"),park=ORIGINAL_PLAYSTYLE&&q?.kind==="park";
 control.hidden=!q||park;badge.hidden=!g.driving||!vehicleEnabled(g);
 if(ring){
  ring.hidden=!park;
  if(park){
   const label=g.towDriving?localizedUiText("انزل من شاحنة السحب","Exit tow truck"):localizedUiText("انزل من السيارة","Get out");
   ring.setAttribute("aria-label",label);ring.title=label;
   const text=ring.querySelector?.("span");if(text)text.textContent=label;
  }
 }
 const action=towAction(g),hook=$("towInteract");
 if(hook){hook.hidden=!action;if(action&&hook.textContent!==action.label)hook.textContent=action.label;}
 pickupLimitControl("vehicleSpeedLimit",!!g.driving&&vehicleEnabled(g)&&!carTransition(g),g,"pickupPace");
 if(q&&$("vehicleInteractLabel").textContent!==q.label)$("vehicleInteractLabel").textContent=q.label;
 if(g.driving&&vehicleEnabled(g)){
  const t=g.towDriving?(towTruck()?.attached?localizedUiText("سيارة مربوطة","Vehicle attached"):localizedUiText("شاحنة السحب","Tow truck")):"وقود السيارة · "+Math.ceil(vehicleData().fuel)+"٪";
  if(badge.textContent!==t)badge.textContent=t;
 }
 document.body.classList.toggle("vehicle-driving",!!g.driving);
}
function driveStep(g,dx,dy,pace,dt){
 if(g.towDriving){driveTow(g,dx,dy,pace,dt);return;}
 const p=g.player,s=vehicleData();if(s.fuel<=0){
  const now=performance.now();
  if(pace>0&&now>=(g.emptyCrankAt??-1)){g.emptyCrankAt=now+1250;playSfx("campaignIgnitionFail",{gain:.70});}
  return;
 }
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
  const fx=g.carFX;if(fx){fx.speed=d/dt;fx.car.wheelDistance=((fx.car.wheelDistance||0)+d)%4096;VL?.kickDust(fx,x,y,d,(p.x-x)/d,(p.y-y)/d,(x,y)=>playerOnSoil(g,{x,y},true));}
  if(CAR.spend(s,d)<=0){playSfx("ui_error",{gain:.52});persist();toast("نفد الوقود · انزل وزوّد السيارة بالعلبة");}}
}
function carTransition(g){return !!g?.carFX&&["settle","entry","ignition","exit"].includes(g.carFX.stage);}
function startDriving(){
 const g=game,s=vehicleEnabled(g)&&vehicleData(),m=vehicleMarker(g),p=g?.player;
 if(!s?.owned||!g.paused||g.ended||g.driving||carTransition(g)||!CAR.near(p,m,60))return false;
 if(towScoutAttached()){toast(localizedUiText("افصل كابل السحب قبل القيادة.","Detach the tow cable before driving."));return false;}
 if(solids(m).some(b=>(!b.parkedVehicle||b.towId&&b.towId!==CAR.WRECK.id)&&hits(m.x,m.y,CAR.RADIUS,b))){toast("لا توجد مساحة كافية للقيادة هنا");return false;}
 if(VL){
  const art=window.LastShelterVehicleTurnArt,car={...s,skin:"rust"},obstacles=solids(m).filter(b=>!b.parkedVehicle||b.towId&&b.towId!==CAR.WRECK.id);
  const plan=VL.boardingPlan(car,p,(a,b)=>!!zombieTrace(a,b,10,obstacles));
  const emptySide=!plan&&s.fuel<=0&&!zombieTrace(p,m,10,obstacles);
  if(!plan&&!emptySide){toast(localizedUiText("باب السائق محجوب. اقترب من الجهة الأخرى.","The driver’s door is blocked. Approach from the other side."));return false;}
  const fx=g.carFX??={time:0,dustTrail:[],dustDistance:0,dustSerial:0,speed:0};
  fx.car=car;fx.doorSpot=plan?.spot;fx.boardPath=plan?.path??[];
  fx.actor={x:p.x,y:p.y,dirX:p.dirX,dirY:p.dirY};
  fx.role="survivor";fx.stage=emptySide?"driving":"settle";fx.phaseTime=0;
  if(!fx.sfx){
   const volume=window.LastShelterGameAudio?.snapshot?.();
   fx.sfx=window.VehicleLabAudio?.create({volume:(volume?.master??1)*(volume?.effects??1)*.87,reviewed:window.LastShelterReviewedAudio});
  }
  if(sound)fx.sfx?.unlock();
  art?.warmDoor(s.heading);vf()?.preload(["survivor"],[]);
 }
 p.x=m.x;p.y=m.y;p.r=CAR.RADIUS;p.axeSwing=null;p.pendingArrow=null;p.bowPose=null;g.driving=true;g.emptyCrankAt=-1;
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
  if(t>=1.19){const hasFuel=vehicleData().fuel>0;fx.stage=hasFuel?"ignition":"driving";fx.phaseTime=0;if(sound&&hasFuel)fx.sfx?.event("ignition");}
 }else if(fx.stage==="ignition"&&t>=1.82){fx.stage="driving";fx.phaseTime=0;}
 else if(fx.stage==="exit"){
  if(sound&&t>=.86&&t-dt<.86)fx.sfx?.event("door-close");
  if(t>=1.05){fx.stage="walk";fx.phaseTime=0;}
 }
}
function parkVehicle(g=game,forced=false){
 if(!g?.driving||(!forced&&carTransition(g)))return false;
 if(g.towDriving)return parkTow(g,forced);
 const p=g.player,s=vehicleData(),obs=solids(p),footprint=CAR.footprint(p);
 const angles=[1,-1,2,-2,0,3,-3,4].map(z=>s.heading+z*Math.PI/4);
 const preferred=window.LastShelterVehicleTurnArt?.station(s);
 const isFree=q=>q.x>=12&&q.y>=12&&q.x<=WW-12&&q.y<=HH-12&&FRONT?.insidePlayable?.(q.x,q.y,12)!==false&&!hits(q.x,q.y,12,footprint)&&!obs.some(b=>hits(q.x,q.y,12,b))&&!zombieTrace(p,q,10,obs);
 const doorExit=preferred&&isFree(preferred);
 let exit=doorExit?preferred:null;
 for(const d of [36,47,63]){
  if(exit)break;
  exit=angles.map(a=>({x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d})).find(isFree);
  if(exit)break;
 }
 if(!exit&&!forced){toast("لا يوجد مكان آمن للنزول · حرّك السيارة قليلًا");return false;}
 s.x=p.x;s.y=p.y;g.driving=false;p.r=12;
 if(exit&&!forced){p.x=exit.x;p.y=exit.y;}
 const fx=g.carFX;
 if(fx){
  fx.sfx?.engine(0,false);fx.dustDistance=0;
  fx.car={...s,skin:"rust",wheelDistance:fx.car?.wheelDistance||0};fx.phaseTime=0;fx.stage=forced||preferred&&!doorExit?"walk":"exit";
  const q=window.LastShelterVehicleTurnArt?.station(fx.car);
  if(q&&doorExit&&exit)fx.doorSpot={...q,x:exit.x,y:exit.y};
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
 if(q.kind==="tow-board"){boardTow(g);return;}
 if(q.kind==="wreck-scrap"){collectWreckScrap(g,q.wreck);return;}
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
 const linked=towScoutAttached();
 const day=g.phase==="day",canFix=!linked&&day&&near&&s.inspected&&!s.owned&&!CAR.needs(s).length&&save.scrap>=CAR.REPAIR_SCRAP;
 const parts=(g.carParts||[]).map(q=>`<li><strong>${q.name}</strong><small>${q.place} · ${s.parts.includes(q.id)?"تم العثور عليها":"لم تجمعها"}</small>${!s.parts.includes(q.id)?`<button class="secondary" type="button" data-track-car="${q.id}">تتبّع</button>`:""}</li>`).join("");
 const carried=fieldBagAllowed()?fieldCargo():save;
 const cargo=CAR.ITEMS.map(id=>`<li><div><strong>${CAR.labels[id]}</strong><small>الحقيبة ${carried[id]||0} · الصندوق ${s.cargo[id]}</small></div><div><button class="secondary" type="button" data-car-put="${id}" ${!near||g.driving||!(carried[id]>0)||CAR.total(s)>=CAR.CAPACITY?"disabled":""}>خزّن ٥</button> <button class="secondary" type="button" data-car-get="${id}" ${!near||g.driving||s.cargo[id]<=0||fieldBagAllowed()&&!fieldFree()?"disabled":""}>اسحب ٥</button></div></li>`).join("");
 showModal(`<div class="building-panel facility-sheet vehicle-sheet"><header class="facility-header"><div><h2 class="facility-title">${glyph("vehicle")} ${s.owned?"سيارة الاستكشاف":"رحلة السيارة المهجورة"}</h2><p>${s.owned?"القيادة ونقل المؤن · من دون شراء":s.inspected?"صيانة ميدانية على الطريق الجنوبي":"ابدأ بتحديد السيارة على الخريطة ثم اقترب واضغط «افحص السيارة» نهارًا."}</p></div><b class="facility-level">${s.owned?"الوقود "+Math.ceil(s.fuel)+"٪":s.parts.length+" / ٣"}</b></header>
 <div class="bag-body">
 ${s.owned?`<div class="vehicle-drive-top"><button class="primary" type="button" id="carDrive" ${!near||g.driving||linked?"disabled":""}>${glyph("vehicle")} قد السيارة</button></div>`:""}
 ${s.owned?`<p>صندوق السيارة: <bdi>${CAR.total(s)} / ${CAR.CAPACITY}</bdi> · ${s.can?"معك علبة وقود":"لا علبة وقود في الحقيبة"}.</p><ul class="vehicle-list">${cargo}</ul>`:
 s.inspected?`<ul class="vehicle-list">${parts}</ul><p>الإصلاح يحتاج القطع الثلاث و${CAR.REPAIR_SCRAP} خردة، قرب السيارة وفي النهار.</p>`:""}
 <div class="building-actions">
 ${s.owned?` <button class="secondary" type="button" id="carFill" ${!near||g.driving||!s.can||s.fuel>=CAR.MAX_FUEL?"disabled":""}>زوّد السيارة بالعلبة</button>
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
  const id=btn.dataset.carPut||btn.dataset.carGet,put=!!btn.dataset.carPut;
  if(!CAR.ITEMS.includes(id))return;
  let changed=false;
  if(!fieldBagAllowed())changed=CAR.store(s,save,id,put);
  else if(put){const bag=fieldCargo();changed=CAR.store(s,bag,id,true);if(changed)save.fieldCargo=bag;}
  else {const n=Math.min(5,s.cargo[id]);if(n){const gained=LOGISTICS.take(fieldCargo(),{[id]:n},carryCapacity(),FIELD_LOAD_KEYS);if(gained.count){save.fieldCargo=gained.carried;s.cargo[id]-=gained.count;changed=true;}}}
  if(changed){playSfx("eventCargo",{gain:.68});persist();refreshHud();showVehicle();}
 };
 wire("carFix",()=>{
  const marker=vehicleMarker(g);
  if(!vehicleEnabled()||!vehicleMissionAvailable()||!game.paused||game.phase!=="day"||towScoutAttached()||!CAR.near(game.player,marker,60)||!CAR.repair(s,save,marker))return;
  if(towTruck()?.moved[CAR.WRECK.id])delete towTruck().moved[CAR.WRECK.id];
  gain(8,12);playSfx("build",{gain:.56});persist();refreshHud();showVehicle();toast("أصلحت السيارة · الوقود ٦٥٪");
 });
 wire("carDrive",startDriving);
 wire("carFuel",()=>{if(game?.paused&&!game.driving&&game.phase==="day"&&CAR.near(game.player,g.carDepot,52)&&CAR.takeFuel(s,marketDay())){playSfx("eventCargo",{gain:.63});persist();showVehicle();toast("علبة الوقود في حقيبتك");}});
 wire("carFill",()=>{if(game?.paused&&!game.driving&&CAR.near(game.player,vehicleMarker(game),60)&&CAR.fill(s)){playSfx("eventFuel",{gain:.71});persist();showVehicle();toast("تم تزويد السيارة بالوقود");}});
 wire("carClose",()=>{if(s.owned)playSfx("eventStorageClose",{gain:.56});resumeGame();});
}
function huntData(){return save.hunt??=HUNT.read();}
function huntEnabled(g=game){return !!(HUNT&&WORLD&&g&&!g.lab&&(!g.buildTrial||g.photoStudio)&&g.forage);}
function canUseBow(g=game){return huntEnabled(g)&&save.armory.bow;}
function availableTools(){return ["axe",...(canUseBow()?["bow"]:[]),...FIREARMS.filter(ownsFirearm)];}
function equippedTool(){return availableTools().includes(game?.combatMode)?game.combatMode:"axe";}
function visibleBear(g){return huntEnabled(g)&&g.phase==="day"?(g.huntBear??null):null;}
const REMOTE_ROAMERS=!PI_MODE&&window.LastShelterRemoteRoamers;
function campaignRoamingHorde(g){
 return !!(g&&!g.lab&&!g.buildTrial&&REMOTE_ROAMERS?.campaignTick&&document.body?.dataset?.originalAudit==="2");
}
function currentRemoteRoamers(g){
 return g.phase==="night"||campaignRoamingHorde(g)?g.nightPatrols:g.remoteRoamers;
}
function combatTargets(g){
 const bear=visibleBear(g),remote=currentRemoteRoamers(g)?.near;
 const targets=remote?.length?[...g.zombies,...remote]:g.zombies;
 const wolves=g.phase==="day"&&!g.homeRoom&&!g.towerRide?g.wolves?.targets():null;
 const wildlife=[...(bear&&!bear.dead?[bear]:[]),...(wolves||[])];
 return wildlife.length?[...targets,...wildlife]:targets;
}
function tickRemoteRoamers(g,dt){
 if(!REMOTE_ROAMERS||!ROSTER||g.lab||g.buildTrial||g.horde||g.player.dead)return;
 const hit=z=>{
  if(g.homeRoom||zombieTrace(z,g.player,1,solids(z)))return false;
  g.health-=z.damage;g.damageFlash=.12;
  zombieSound("zombieAttack",z,.83);zombieSound("zombiePlayerImpact",z,.93);
 };
 // The free-roaming horde keeps one trail from day through night. The
 // dedicated shelter siege/challenge above still uses its own enemies.
 if(campaignRoamingHorde(g)){
  const open=(x,y,r)=>!inShelterLootZone(x,y,2,r+380)&&!trenchResourceBlocked({x,y},r)&&
   !LAND?.lakeInside?.(x,y,r)&&!RIVER?.wet?.(x,y,r)&&!PONDS?.wet?.(x,y,r)&&!MARSH?.wet?.(x,y,r);
  const p=g.nightPatrols??=REMOTE_ROAMERS.campaignCreate(WW,HH,save.night,{
   playable:(x,y,r)=>FRONT?.insidePlayable?.(x,y,r)!==false,checkpoint:g.roamingCheckpoint
  });
  const exposed=!g.homeRoom&&!g.towerRide;
  const target=g.homeRoom?.outside||g.towerRide?.entry||g.player;
  REMOTE_ROAMERS.campaignTick(p,dt,target,ROSTER,solids,open,hit,(z,p)=>
   exposed&&!inShelterLootZone(p.x,p.y,2,380)&&!zombieTrace(z,p,4,solids(z)),save.night,exposed,survivorWalkSpeed(g));
 }else if(g.phase==="night"&&REMOTE_ROAMERS.nightTick){
   if(!g.nightPatrols||g.nightPatrols.night!==save.night){
   const p=g.nightPatrols=REMOTE_ROAMERS.nightCreate(WW,HH,save.night);
   p.time=g.elapsed||0;
   const prior=save.nightPatrolLosses;
   if(prior?.night===save.night&&Array.isArray(prior.ids))for(const id of prior.ids.slice(-512)){
    if(typeof id==="string"&&/^\d{1,3}:\d{1,3}:\d{1,2}$/.test(id))p.killed.add(id);
   }
  }
  REMOTE_ROAMERS.nightTick(g.nightPatrols,dt,g.player,ROSTER,solids,
   (x,y,r,chase)=>!inShelterLootZone(x,y,2,r+(chase?110:620))&&!trenchResourceBlocked({x,y},r)&&
    !LAND?.lakeInside?.(x,y,r)&&!RIVER?.wet?.(x,y,r)&&!PONDS?.wet?.(x,y,r)&&!MARSH?.wet?.(x,y,r),hit,(z,p)=>!g.homeRoom&&!g.towerRide&&!zombieTrace(z,p,4,solids(z)));
 }else REMOTE_ROAMERS.tick(g.remoteRoamers??=REMOTE_ROAMERS.create(),dt,g.player,ROSTER,solids,hit);
}
function bowWildlife(g){
 return g.phase==="day"&&!g.lab&&!g.buildTrial?(g.deer?.huntables?.()??[]):[];
}
function zombieBowHead(g,z,now=performance.now()){
 if(z.kind==="deer"||z.kind==="hunt-bear"||z.kind==="wolf")return null;
 return window.LastShelterZombieArt?.head?.(z,{dx:z.lookX??g.player.x-z.x,dy:z.lookY??g.player.y-z.y,
  moving:z.isWalking!==false,attack:!!z.isStriking,now})??null;
}
function bowBodyAnchor(g,z,head=null){
 if(z.kind==="deer")return g.deer?.impact(z)??{x:z.x,y:z.y-25};
 if(z.kind==="hunt-bear")return {x:z.x,y:z.y-23};
 if(z.kind==="wolf")return {x:z.x,y:z.y-9};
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
 if(z.kind==="wolf"){
  const g=game,w=g?.wolves;
  if(w?.strike(z,damage,g.player)?.killed){save.wolfCooldowns=w.cooldowns();persist();}
  return;
 }
 if(z.kind!=="hunt-bear")return hurtZombie(z,damage,cause==="bow"?"gun":cause,soundCause);
 if(!visibleBear(game)||z.dead)return;
 const won=HUNT.strike(huntData(),z,damage);
 if(won){
  if(save.waypoint===HUNT.den.id)delete save.waypoint;
  gain(12,10);
  playSfx("eventVictory",{gain:.57});playSfx("pickup",{gain:.65});toast("اكتمل صيد الدب الشرس · +3 لحم صيد للمطعم");
 }
 persist();
}
function updateHunt(g,dt){
 if(!huntEnabled(g))return;
 const h=huntData(),p=g.player;
 if(g.phase!=="day"){g.huntBear=null;return;}
 if(!h.started)return;
 if(!g.huntBear&&!h.done&&Math.hypot(p.x-HUNT.den.x,p.y-HUNT.den.y)<550){
  g.huntBear=HUNT.spawn(h,(pos,r)=>g.wildlifeLayout?!wildlifeGround(pos.x,pos.y,r):solids(pos).some(b=>hits(pos.x,pos.y,r,b)),g.wildlifeLayout,p);
 }
 const b=g.huntBear;if(!b)return;
 if(!b.dead&&!b.reviewedGrowl&&Math.hypot(b.x-p.x,b.y-p.y)<147){b.reviewedGrowl=true;playSfx("bearGrowl",{gain:.56});}
 HUNT.tick(b,p,dt,{
  day:!g.towerRide&&(!g.wildlifeLayout||outsideWildlifeShelter(p.x,p.y,p.r)),
  clear:(a,b)=>!zombieTrace(a,b,1,solids(a)),
  move:(a,x,y)=>{
   if(!g.wildlifeLayout)return moveBody(a,x,y);
   const obs=solids(a);
   if(wildlifeGround(a.x+x,a.y,a.r,obs))moveBody(a,x,0,obs);
   if(wildlifeGround(a.x,a.y+y,a.r,obs))moveBody(a,0,y,obs);
  },
  hurt:damage=>{
   g.health=Math.max(0,g.health-damage);g.damageFlash=.17;playSfx("eventDamage",{gain:.69});
   if(g.health<=0){
    if(g.driving)parkVehicle(g,true);
    if(campaignRoamingHorde(g))REMOTE_ROAMERS.clearPursuit(g.nightPatrols);
    p.x=HOME_X;p.y=BASE_H/2+66;placeOnFreeGround(p);g.health=g.maxHealth;
    g.work=null;g.bullets=[];g.huntBear=null;g.zombies=[];g.falls=[];g.daySpawn=undefined;p.axeSwing=null;p.pendingArrow=null;
    playSfx("eventDefeat",{gain:.67});persist();toast("عدت إلى الملجأ بعد مواجهة الدب · تقدمك محفوظ");
   }
  }
 });
}

function tickWolves(g,dt){
 const wolves=g.wolves;if(!wolves)return;
 const p=g.player,exposed=!g.homeRoom&&!g.homeCross&&!g.towerRide&&!g.driving&&!p.dead&&(!g.wildlifeLayout||outsideWildlifeShelter(p.x,p.y,p.r));
 const cache=new WeakMap();
 const near=a=>{
  let list=cache.get(a);
  if(!list){list=solids(a);cache.set(a,list);}
  return list;
 };
 wolves.update(dt,p,{
  day:g.phase==="day",exposed,
  free:(x,y,r,zone)=>g.wildlifeLayout?
   wildlifeGround(x,y,r,near(zone))&&!g.deer?.entities.some(d=>!d.dead&&Math.hypot(x-d.x,y-d.y)<d.r+r+7):
   FRONT?.insidePlayable?.(x,y,r+2)!==false&&!inShelterLootZone(x,y,2,r+160)&&!near(zone).some(b=>hits(x,y,r+3,b)),
  clear:(a,b)=>!zombieTrace(a,b,2,near(a)),
  move:(a,dx,dy)=>{
   const obs=near(a);
   if(wildlifeGround(a.x+dx,a.y,a.r,obs))moveBody(a,dx,0,obs);
   if(wildlifeGround(a.x,a.y+dy,a.r,obs))moveBody(a,0,dy,obs);
  },
  hurt:(damage)=>{
   if(g.homeRoom||g.driving||g.towerRide)return;
   g.health=Math.max(0,g.health-damage);g.damageFlash=.17;playSfx("eventDamage",{gain:.52});
   if(g.health>0)return;
   p.x=HOME_X;p.y=BASE_H/2+66;placeOnFreeGround(p);g.health=g.maxHealth;
   g.work=null;g.bullets=[];p.axeSwing=null;p.pendingArrow=null;p.bowPose=null;
   playSfx("eventDefeat",{gain:.60});persist();
   toast(localizedUiText("عدت إلى الملجأ بعد مواجهة الذئب · تقدمك محفوظ","Returned to the shelter after the wolf encounter. Your progress is saved."));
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
function deliverPiPack(receipt){
 if(!PI_NETWORK||!window.LastShelterPiLogin?.isVerified()||window.LastShelterCloudSave?.restoring||arenaSave||constructionSave
   ||receipt?.state!=="verified"||receipt.network!=="mainnet"||!/^[0-9a-f]{32}$/.test(receipt.orderId))return false;
 return deliverShelterShopGrant("pi:"+receipt.orderId,receipt.grants);
}
function deliverGemPack(receipt){
 if(!PI_NETWORK||!window.LastShelterPiLogin?.isVerified()||window.LastShelterCloudSave?.restoring||arenaSave||constructionSave||
    !["pistol","rifle","ammo","med","builder"].includes(receipt?.sku))return false;
 // Keep the historic SKU receipt IDs unchanged for older purchases. A new
 // consumable order has its own ID; replaying it never delivers twice.
 if(receipt.orderId!==undefined){
  if(!["ammo","med","builder"].includes(receipt.sku)||typeof receipt.orderId!=="string"||
     !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(receipt.orderId))return false;
  return deliverShelterShopGrant("gems:repeat:"+receipt.orderId,receipt.grants);
 }
 return deliverShelterShopGrant("gems:"+receipt.sku,receipt.grants);
}
if(PI_NETWORK)window.LastShelterGemReceiptVersion=2;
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
if(PI_NETWORK){
 window.addEventListener("online",recoverPiPacks);
 window.addEventListener("pageshow",recoverPiPacks);
 setTimeout(recoverPiPacks,0);
}
const paintedTool=id=>["pistol","rifle","bow"].includes(id)?id:"legacy";
if(!PI_MODE&&typeof Image==="function"){
 const hudAtlas=new Image();
 hudAtlas.onload=()=>$("gameScreen")?.classList?.add("painted-hud-ready");
 hudAtlas.src="assets/ui/painted-hud/atlas.png";
}
function refreshWeaponHud(){
 if(!game)return;
 updateOriginalLoadout();
 const tool=equippedTool(),p=PLAYER_TOOLS[tool],infinite=weaponsUnlockedForTest();
 const towerStone=tool==="axe"&&game.towerRide?.mode==="top";
 const details=tool==="axe"?"":` · ${tool==="bow"?save.armory.arrows:infinite?"∞":save.armory.ammo}`;
 const next=availableTools();
 const hint=next.length>1?"تبديل السلاح (X)":huntEnabled()?defenseText("اشترِ قوس الصيد من المتجر أو اصنعه في ورشة العمل.","Buy a hunting bow in the shop or craft it at the workshop."):"الفأس هو السلاح المتاح.";
 const mode=$("weaponMode"),action=$("attackBtn"),icon=equipmentIcon(tool)||glyphPath(p.icon);
 refreshRunControl(game);
 if(!PI_MODE&&action.dataset)action.dataset.paintedIcon=towerStone?"legacy":paintedTool(tool);
 mode.setAttribute("aria-pressed",String(tool==="axe"));
 mode.setAttribute("aria-label",p.name+details+" · "+hint);
 mode.setAttribute("title",hint);
 action.setAttribute("aria-label",towerStone?"ارمِ حجرًا من البرج":tool==="axe"?"اضرب بالفأس":tool==="bow"?`إطلاق سهم · السهام ${save.armory.arrows}`:`إطلاق ${p.name} · الذخيرة ${infinite?"غير محدودة":save.armory.ammo}`);
 $("weaponGlyph").src=icon;$("attackGlyph").src=towerStone?glyphPath("stone"):icon;$("attackLabel").textContent=towerStone?"رمي حجر":p.action+details;
}
function setCombatMode(mode,{remember=true}={}){
 if(!game)return false;
 const tool=availableTools().includes(mode)?mode:"axe";
 if(game.combatMode!==tool){clearAttack();game.player.pendingArrow=null;game.player.bowPose=null;game.player.sheetAim=null;}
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
 if(next.length===1){toast(huntEnabled()?defenseText("اشترِ قوس الصيد بعملات الملجأ من المتجر أو اصنعه في الورشة.","Buy a hunting bow with Shelter Coins or craft one in the workshop."):"الفأس متاح. المسدس والبندقية يُفتحان من المتجر.");return;}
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
function originalAxeArt(){
 return !PI_MODE&&typeof document!=="undefined"&&document.body?.dataset?.originalAudit==="2"?window.LastShelterAxeImpact:null;
}
function originalAxeCandidate(p,z,obs,dx,dy,requireAngle){
 const x=z.x-p.x,y=z.y-p.y,d=Math.hypot(x,y),limit=36+Math.min(13,(z.r||12)*.72);
 if(d>limit||!axeCanReach(p,z,obs))return false;
 return !requireAngle||d<8||(x*dx+y*dy)/d>=.53;
}
function startAxe(aim){
 const g=game,p=g.player;
 if(p.fire>0||g.work||g.towerRide||p.axeSwing)return;
 if(!PI_MODE){
  if(g.homeRoom)return;
  const obs=solids(p),given=Math.hypot(aim?.x||0,aim?.y||0)>.01;
  const a=given?Math.atan2(aim.y,aim.x):Math.atan2(p.dirY||0,p.dirX||0);
  let dx=Math.cos(a),dy=Math.sin(a);
  const target=combatTargets(g).filter(z=>originalAxeCandidate(p,z,obs,dx,dy,given))
   .sort((u,v)=>Math.hypot(p.x-u.x,p.y-u.y)-Math.hypot(p.x-v.x,p.y-v.y))[0];
  if(target&&!given){const angle=Math.atan2(target.y-p.y,target.x-p.x);dx=Math.cos(angle);dy=Math.sin(angle);}
  const side=Math.abs(dx)>=.16?(dx<0?-1:1):(p.sheetFacingSide===4?-1:1);
  p.dirX=dx;p.dirY=dy;p.shotAt=undefined;p.fire=AXE_DURATION;
  p.axeSwing={time:0,target,dx,dy,side,original:true};
  const art=originalAxeArt();
  if(art){art.preload();p.axeSwing.artDir=target?art.direction(target.x-p.x,target.y-p.y):art.direction(dx,dy);}
  playSfx("eventAxeSwish",{gain:.30});
  return;
 }
 if(g.phase!=="night"&&!combatTargets(g).some(z=>!z.dead&&(z.day||z.kind==="hunt-bear")))return;
 const obstacles=solids(p);
 const target=combatTargets(g).filter(z=>axeCanReach(p,z,obstacles))
  .sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y))[0];
 if(!target){
  p.fire=.28;playSfx("eventAxeSwish",{gain:.44});
  toast("اقترب من الهدف لاستخدام الفأس");return;
 }
 p.fire=AXE_DURATION;
 p.shotAt=undefined;
 const dir=Math.atan2(target.y-p.y,target.x-p.x);
 p.dirX=Math.cos(dir);p.dirY=Math.sin(dir);
 p.axeSwing={time:0,target,dx:p.dirX,dy:p.dirY,flip:p.dirX<0};
}
function resolveOriginalAxe(g,p,a){
 const obs=solids(p),targets=combatTargets(g);
 const valid=z=>!!z&&originalAxeCandidate(p,z,obs,a.dx,a.dy,true);
 const target=valid(a.target)?a.target:targets.filter(valid).sort((u,v)=>Math.hypot(u.x-p.x,u.y-p.y)-Math.hypot(v.x-p.x,v.y-p.y))[0];
 if(!target)return false;
 const art=originalAxeArt(),zombie=!["wolf","hunt-bear","deer"].includes(target.kind),priorFall=g.falls?.at(-1);
 let hit=null;
 if(art){
  a.artDir=art.direction(target.x-p.x,target.y-p.y);
  if(zombie)hit=art.contact(p,target,bowBodyAnchor(g,target,zombieBowHead(g,target)),a.artDir,performance.now());
 }
 hurtTarget(target,27+Math.min(20,(character()-1)*2),"axe");
 if(hit){
  const fall=g.falls?.at(-1);
  if(!target.dead)art.mark(target,hit);
  else if(fall&&fall!==priorFall&&fall.cause==="axe")art.mark(fall,hit);
 }
 playSfx("melee",{gain:.48});return true;
}
function tickAxe(g,dt){
 const p=g.player,a=p.axeSwing;
 if(!a)return;
 if(g.work){p.axeSwing=null;return;}
 const prev=a.time;a.time+=dt;
 if(a.original){if(prev<AXE_CONTACT&&a.time>=AXE_CONTACT)resolveOriginalAxe(g,p,a);}
 else if(prev<AXE_CONTACT&&a.time>=AXE_CONTACT){
  if(axeCanReach(p,a.target,solids(p))){hurtTarget(a.target,27+Math.min(20,(character()-1)*2),"axe");playSfx("melee",{gain:.59});}
  else playSfx("eventAxeSwish",{gain:.65});
 }
 if(a.time>=AXE_DURATION)p.axeSwing=null;
}
function attackCurrent(aim=attackAim.vector){
 if(game?.homeRoom)return false;
 if(game?.doorTrial&&(DOOR.inCamp(game.doorTrial)||game.doorTrial.stage==="treating"||!game.doorTrial.alarm&&!game.zombies.some(z=>z.doorAlert&&!z.dead)))return false;
 if(game?.fogArrival||game?.defenseBriefing||game?.work?.gateSupply||["brief","bandage","treat","win","fail"].includes(game?.fogRescue?.phase))return false;
 if(!game||game.photoStudio||game.paused||game.ended||game.driving||game.player.axeSwing)return;
 if(game.towerRide){
  if(game.towerRide.mode!=="top")return;
  return equippedTool()==="axe"?throwTowerStone(aim):fire(aim);
 }
 if(equippedTool()==="axe")startAxe(aim);else fire(aim);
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
 const sheetTip=!crew&&originalSurvivorSheets()?.origin("bow",dx,dy,v.heading);
 const tip=sheetTip?{x:sheetTip.x*scale,y:sheetTip.y*scale}:!PI_MODE&&!crew?
  window.LastShelterBowArt?.tip?.(dx,dy,bowScale*scale,"survivor",v.heading,true):
  window.LastShelterBowArt?.tip?.(dx,dy,bowScale*scale,crew?p.id:"survivor",v.heading);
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
 p.pendingArrow={age:0,aim,...v};p.bowPose={age:0,resume:!!originalSurvivorSheets()?.held(p,"bow",performance.now())};bowPoseAim(p,p.pendingArrow);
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
  p.dirX=q.dx;p.dirY=q.dy;p.pendingArrow=null;
  if(newArrow(g,p,q)&&originalSurvivorSheets())p.sheetAim={id:"bow",dx:q.dx,dy:q.dy,heading:q.heading,at:performance.now()};
 }
}
function firearmTargetClear(p,z,d,perch){
 const body=zombieSegmentHit(p,z,(z.r||12)+3,{x:z.x,y:z.y,hw:0,hh:0});
 const obstacles=[...solids(p),...(d>285?solids(z):[])];
 return !obstacles.some(o=>{
  if(perch&&o.id===perch.towerId)return false;
  const f=zombieSegmentHit(p,z,1,o);
  if(f>=body)return false;
  const height=perch?perch.altitude*Math.max(0,1-d*f/Math.max(45,d)):0;
  return !(o.wall&&height>(o.wall.gate?24:28));
 });
}
function fire(aim=null){
 if(!game||game.ended||game.paused||game.driving)return false;
 const tool=equippedTool(),weapon=PLAYER_TOOLS[tool],p=game.player;
 if(tool==="axe"||p.fire>0||game.work||p.axeSwing||game.towerRide&&game.towerRide.mode!=="top")return false;
 if(tool==="bow")return beginBow(aim);
 const infinite=!game.fogRescue&&!game.doorTrial&&weaponsUnlockedForTest();
 if(!infinite&&save.armory.ammo<=0){p.fire=.38;playSfx("eventEmpty",{gain:.67});toast("نفدت الذخيرة · بدّل إلى الفأس");return false;}
 p.fire=tool==="rifle"?shotDelay(save.legacyFireLevel||0):weapon.delay;
 if(aim&&(!Number.isFinite(aim.x)||!Number.isFinite(aim.y)||Math.hypot(aim.x,aim.y)<.001))aim=null;
 const perch=towerShotSpec(game);
 let target=null,dist=weapon.range;
 if(!aim)for(const z of combatTargets(game)){
  if(z.dead)continue;
  const d=Math.hypot(z.x-p.x,z.y-p.y);if(d<dist&&(PI_MODE||firearmTargetClear(p,z,d,perch))){dist=d;target=z}
 }
 const angle=aim?Math.atan2(aim.y,aim.x):target?Math.atan2(target.y-p.y,target.x-p.x):Math.atan2(p.dirY||0,p.dirX||0);
 const dx=Math.cos(angle),dy=Math.sin(angle);
 p.shotX=dx;p.shotY=dy;p.dirX=dx;p.dirY=dy;
 p.shotWeapon=tool;p.shotAt=performance.now();playSfx(tool==="pistol"?"pistol":"rifle",{gain:weapon.volume});
 const sheets=originalSurvivorSheets();
 if(sheets)p.sheetAim={id:tool,dx,dy,at:p.shotAt};
 const oldMuzzle=typeof window!=="undefined"?window.LastShelterSurvivorFire?.muzzle?.(dx,dy,tool,!PI_MODE):null;
 const muzzle=sheets?.origin(tool,dx,dy)??oldMuzzle;
 const scale=perch?TOWER_RIDER_DRAW_SCALE:1;
 const offX=(muzzle?.x??dx*21)*scale+(perch?perch.deck.x-p.x:0),offY=(muzzle?.y??(dy*16-24))*scale+(perch?perch.deck.y-p.y:0);
 game.bullets.push({x:p.x,y:p.y,vx:dx*weapon.speed,vy:dy*weapon.speed,offX,offY,travel:0,
  life:weapon.range/weapon.speed,damage:weapon.damage+(tool==="rifle"?(save.legacyFireLevel||0)*7:0)+(character()-1)*2,tool,
  ...(perch?{tower:perch.towerId,altitude:perch.altitude,drop:dist,gauge:dist}:{})});
 if(!infinite){save.armory.ammo--;refreshWeaponHud();persist();}
 return true;
}
function build(){if(!game||game.homeRoom||game.fogArrival||game.defenseBriefing||game.lab||game.ended||game.paused||game.work||game.towerRide||game.driving)return;
 const selected=selectedFoundation();
 if(selected){beginWork(selected);return}
 const near=nearby();
 if(near&&!near.kind&&near.d<=55){openBuilding(near);return}
 const site=game.wallSites.filter(f=>interactionDistance(f)<=55&&!game.barricades.some(b=>b.site===f.id)).sort((a,b)=>interactionDistance(a)-interactionDistance(b))[0];
 if(site){beginWork(site);return}
 if(!prepBudget({w:20,e:2})){toast("احتفظ بالخشب والطاقة لإكمال السور");return}if(energy()<2){toast("الطاقة غير كافية");return}if(save.wood<20||save.scrap<8){toast("تحتاج 20 خشب و8 خردة للبناء");return}let p=game.player;let candidate={x:p.x+p.dirX*55,y:p.y+p.dirY*55,hw:18,hh:8};if(clearedEntrance()){const gate=defenseSouthGate(game);if(CLEAR_GATE.inPassage(gate&&rect(gate),candidate)){toast(defenseText("اترك ممرّ البوابة خاليًا","Keep the gate passage clear"));return;}}if([...solids(),...game.wallSites.map(rect),...buildings.map(effectivePlot),...(farmVisible()?farmPlots().map(p=>({...p,hw:p.w/2,hh:p.h/2})):[])].some(b=>Math.abs(b.x-candidate.x)<b.hw+18&&Math.abs(b.y-candidate.y)<b.hh+8)||hits(p.x,p.y,p.r,candidate)){toast('المكان غير مناسب للبناء');return}save.wood-=20;save.scrap-=8;save.energy-=2;game.barricades.push({x:p.x+Math.cos(Math.atan2(p.dirY,p.dirX))*55,y:p.y+Math.sin(Math.atan2(p.dirY,p.dirX))*55,hp:wallHP()});persist();toast("تم وضع حاجز دفاعي");missionEvent({type:"construction",amount:1})}
function heal(){if(!game||game.fogArrival||game.lab||game.ended||game.paused)return;if(supplyMed()<=0){toast("لا توجد حقائب إسعاف");return}if(game.health>=game.maxHealth){toast("الصحة ممتلئة");return}if(fieldBagAllowed()&&fieldCargo().med>0)save.fieldCargo.med--;else save.med--;if($("med"))$("med").textContent=supplyMed();const before=game.health;game.health=Math.min(game.maxHealth,game.health+medHeal(level("health")));$("health").textContent=Math.ceil(game.health);playSfx("eventMedkitOpen",{gain:.66});playSfx("survivorRecovery",{gain:.32});playCue("heal");persist();toast("استعدت "+Math.round(game.health-before)+" نقطة صحة");missionEvent({type:"heal",amount:1})}
function stopStoryAudio(){window.LastShelterSoundTest?.close?.();$("modalContent").querySelector?.("#storyTapeAudio")?.pause?.()}
function showModal(html){stopTimedModal();if(game?.paused)window.LastShelterGameAudio?.stop();stopStoryAudio();stopSupplyTicker();resetPad();clearAttack();$("modalContent").innerHTML=html;$("modal").classList.remove("hidden")}
function closeModal(){window.LastShelterGameAudio?.menu?.(homeMusicReady()&&sound);stopTimedModal();stopStoryAudio();stopSupplyTicker();stopFarmTicker();$("modal").classList.add("hidden")}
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
 else {refreshEnergyClock();if(sound&&(homeMusicReady()||game?.paused&&$("resume")&&!$("modal").classList.contains("hidden")))window.LastShelterGameAudio?.menu?.(true);}
});

function advanceHordeFrame(g,seconds){
 if(!g.horde||g.paused||g.ended||document.hidden||!Number.isFinite(seconds)||seconds<=0)return 0;
 g.hordeFrameDebt=(g.hordeFrameDebt||0)+seconds;
 const budget=Math.min(g.hordeFrameDebt,.42);
 let advanced=0;g.suppressRaidHud=true;
 try{
  while(game===g&&g.horde&&!g.paused&&!g.ended&&budget-advanced>1e-8){
   const step=Math.min(.035,budget-advanced,Math.max(0,hordeDeadline(g)-g.elapsed));
   if(step<=1e-8){update(0);break;}
   update(step);advanced+=step;
  }
 }finally{g.suppressRaidHud=false;}
 g.hordeFrameDebt=g.horde?Math.max(0,g.hordeFrameDebt-advanced):0;
 if(game===g)refreshHud();
 return advanced;
}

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
  for(let i=0;i<count&&game===g&&!g.ended&&!g.paused&&!g.horde;i++){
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
 if(!game||game.ended||game.paused||PI_NETWORK&&!window.LastShelterPiLogin?.isVerified()){
  window.LastShelterGameAudio?.stop();return;
 }
 const activeSeconds=Math.max(0,(now-last)/1000);last=now;
 if(document.hidden){raf=requestAnimationFrame(loop);return;}
 const dt=game.horde?advanceHordeFrame(game,activeSeconds):advanceActiveFrame(game,activeSeconds);
 if(game){
  if(!PI_MODE)window.LastShelterHordeCinema?.tick(game,$("hordeCinematic"),defenseLanguage()==="ar",wave=>{
   if(wave===-1)playSfx("radio",{gain:.49});
   else if(wave===0||wave===5)playCue("night");
   else playSfx("radio",{gain:.25});
  });
  updateSoundscape(game,dt);
 }
 render();if(game&&!game.paused&&!game.ended)raf=requestAnimationFrame(loop);
}
function collectSupplies(dt){
 const g=game,p=g.player;
 for(const supply of g.supplies){
  if(!supply.harvest)supply.life-=dt;
  if(!outsideSupply(supply)||Math.hypot(p.x-supply.x,p.y-supply.y)>=25)continue;
  const bonus=pickupBonus(level("scavenger")),kind=supply.type==="wood"?"wood":supply.type==="stone"?"stone":"scrap";
  const n=Number.isFinite(supply.remaining)?supply.remaining:(kind==="wood"?3:2)+bonus;
  const found=carryPickup({[kind]:n});
  if(found&&!found.count)continue;
  if(found&&found.left[kind])supply.remaining=found.left[kind];
  else supply.dead=true;
  if(!found)save[kind]+=n;
  playSfx("pickup",{gain:.72});if(!supply.harvest)gain(3,0);else missionEvent({type:"gather",resource:kind,amount:found?.count??n});persist();
 }
 g.supplies=g.supplies.filter(outsideSupply);
}
function collectForage(){
 const g=game,p=g.player,now=Date.now(),gained=[];
 let forageCount=0,cacheCount=0;
 for(const spot of g.forage){
  if(trenchResourceBlocked(spot,8)||spot.nextAt>now||Math.hypot(p.x-spot.x,p.y-spot.y)>=23)continue;
  const type=FORAGE_TYPES[spot.type],before=save.forage[spot.type],n=Number.isFinite(spot.remaining)?spot.remaining:spot.amount;
  const found=carryPickup({[spot.type]:n});
  if(!found)save.forage[spot.type]=Math.min(999_999,before+n);
  const added=found?found.count:save.forage[spot.type]-before;
  if(added<=0){
   if(now>=(g.fullBagAudioAt??0)){g.fullBagAudioAt=now+2600;playSfx("inventoryFull",{gain:.53});}
   continue;
  }
  if(found?.left?.[spot.type])spot.remaining=found.left[spot.type];
  else {delete spot.remaining;spot.nextAt=now+type.cooldown;}
  gained.push(`+${added} ${type.label}`);forageCount++;
 }
 for(const cache of g.caches){
  if(trenchResourceBlocked(cache,16)||cache.nextAt>now||Math.hypot(p.x-cache.x,p.y-cache.y)>=29)continue;
  const draft=cache.remaining??(PERKS?.cacheLoot(cache.contents,level("scavenger"))??cache.contents);
  const found=carryPickup(draft);if(found&&!found.count)continue;
  const contents=found?found.picked:draft;
  if(!found)for(const [id,n] of Object.entries(contents)){
   if(Object.hasOwn(FORAGE_TYPES,id))save.forage[id]=Math.min(999_999,save.forage[id]+n);
   else save[id]+=n;
  }
  if(!found&&SKILLS&&skillRank("carry")&&!withinCamp(p)){
   const bonus=SKILLS.collectPouch(save.fieldPouch,skillRank("carry"),contents);
   if(bonus.added){save.fieldPouch=bonus.next;gained.push("مواد إضافية في جراب الحمل");}
  }
  if(found&&LOGISTICS.used(found.left))cache.remaining=found.left;
  else {delete cache.remaining;cache.nextAt=now+CACHE_COOLDOWN;}
  cache.openAt=now;cacheCount++;
  const label=LOOT.items.find(p=>p.id===cache.type)?.label||"صندوق";
  gained.push(`فتحت ${label}: ${Object.entries(contents).map(([id,n])=>`+${n} ${FORAGE_TYPES[id]?.label|| (id==="wood"?"خشب":id==="med"?"إسعاف":"خردة")}`).join("، ")}`);
 }
 if(gained.length){
  playSfx(cacheCount?"eventLoot":"pickup",{gain:.69});persist();toast(gained.join(" · "));
  if(forageCount)missionEvent({type:"forage",amount:forageCount});
  if(cacheCount)missionEvent({type:"cache",amount:cacheCount});
 }
}
const K=.143,loadSprite=src=>{
 const loader=window.LastShelterAssetLoader;
 let img;
 return {get img(){return loader?.image(src)??(img??=Object.assign(new Image(),{src}));},
  get ready(){const a=this.img;return !!(a.complete&&a.naturalWidth&&a.naturalHeight);}};
};
const FORAGE_ART=Object.create(null);
const forageArt=type=>FORAGE_ART[type]??=loadSprite(lootAsset(type,"ground")||glyphPath("forage-"+type));
const ROCK_LOOT_ART=LOOT?loadSprite(lootAsset("stone","ground")):null;
const CACHE_ART=Object.create(null);
function cacheSprite(id,phase){
 const key=id+"-"+phase;
 return CACHE_ART[key]??=loadSprite("assets/loot-a/"+key+".webp");
}
const PLAYER_SPRITE=PI_MODE?Object.assign(loadSprite("assets/sprites/player.png"),{frames:8,fw:95,fh:129,dw:40,dh:54}):null;
// The supplied sheet contains right, left and away; keep our existing front view for down.
const WALK_DIRECTIONS=PI_MODE?Object.assign(loadSprite("assets/sprites/player_walk_directions.webp"),{frames:8,fw:96,fh:120,dw:40,dh:50}):null;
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
if(PI_MODE){window.LastShelterSurvivorTeamArt?.preload();window.LastShelterSurvivorTeamArt?.preloadPair();}
const SURVIVOR_IDLE=PI_MODE?loadSprite("assets/sprites/survivor-idle-v40.webp"):null;
const SURVIVOR=PI_MODE?loadSprite("assets/sprites/survivor-locomotion-v10.webp"):null;
const SURVIVOR_FALLBACK=PI_MODE?loadSprite("assets/sprites/survivor-poses-v7.webp"):null;
const BUILD_SPRITE=PI_MODE?Object.assign(loadSprite("assets/sprites/player_build.png"),{fw:136,fh:116,cw:400,ch:340,hx:170,hy:90}):null;
const CHOP_SPRITE=PI_MODE?Object.assign(loadSprite("assets/sprites/player_chop.png"),{fw:112,fh:131,cx:140,cy:220,cw:330,ch:384}):null;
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
const DROP_ART=Object.fromEntries(["wood","scrap","stone"].map(id=>[id,loadSprite(lootAsset(id,"ground")||glyphPath(id))]));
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
 const b=facilityNaturalBounds(f,l);
 if(PI_MODE||!l)return b;
 // The porch stays attached to the collision footprint. Contract only the sprite,
 // only as much as necessary to keep full eaves and towers clear of the wall.
 const ring=circleConfigs[activePerimeter()],foot=b.y+b.h;
 const maxW=2*(ring.bx-Math.abs(f.x-HOME_X)-15);
 const maxH=foot-(BASE_H/2-ring.by+16);
 const scale=Math.min(1,Math.max(1,maxW)/b.w,Math.max(1,maxH)/b.h);
 if(scale>=1)return b;
 const w=Math.floor(b.w*scale),h=Math.floor(b.h*scale);
 return {w,h,y:foot-h};
}
function facilityNaturalBounds(f,l){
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
const TREE_IDLE=7,TREE_STUMP=14,TS=.7,CHOP_DX=24,CHOP_DY=-14,CHOP_CYCLE=1,CHOP_HIT=.5;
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
const WALK_GAIT_THRESHOLD=.74, WALK_STRIDE=94, RUN_STRIDE=110, ORIGINAL_RUN_STRIDE=65;
function drawSurvivorPose(p,row,frame=0,gait="idle"){
 const normalized=typeof PI_MODE!=="undefined"&&!PI_MODE,ms=window.LastShelterSurvivorMetrics;
 let heading=p.artHeading;
 if(normalized&&Math.hypot(p.dirX||0,p.dirY||0)>.01){
  const step=Math.PI/4,a=Math.atan2(p.dirY||0,p.dirX||0),diff=a-(heading??-10)*step;
  if(heading==null||Math.abs(Math.atan2(Math.sin(diff),Math.cos(diff)))>step*.63)heading=(Math.round(a/step)+8)%8;
  p.artHeading=heading;
 }
 const opts={row,gait,phase:(frame+.1)/8,originalEastWalk:!PI_MODE,normalized,heading};
 if(normalized&&window.LastShelterSurvivorV150?.motion(ctx,p,{...opts,now:performance.now()}))return true;
 if(normalized&&window.LastShelterSurvivorRegistered?.draw(ctx,p,opts))return true;
 if(!normalized||!window.LastShelterSurvivorRegistered){
  if(window.LastShelterClassicFrames?.draw(ctx,p,opts))return true;
  if(normalized&&ms&&window.LastShelterSurvivorTeamArt?.draw(ctx,p,{row,gait,frameIndex:frame,normalized}))return true;
  if(window.LastShelterSurvivorTeamArt?.draw(ctx,p,{row,gait,frameIndex:frame}))return true;
 }
 const s=ms?.size("legacyFallback",SURVIVOR_SCALE,normalized)??SURVIVOR_SCALE,sw=SURVIVOR_CELL_W,sh=SURVIVOR_CELL_H;
 if(gait==="idle"&&SURVIVOR_IDLE.ready){
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.drawImage(SURVIVOR_IDLE.img,0,row*sh,sw,sh,p.x-48*s,p.y+5-102*s,sw*s,sh*s);
  return true;
 }
 const current=SURVIVOR.ready, art=current?SURVIVOR:SURVIVOR_FALLBACK;
 if(!art.ready)return false;
 const moving=gait!=="idle",col=current?(gait==="run"?9+frame:gait==="walk"?1+frame:0):(moving?frame:0);
 const srcRow=current?row:row+(moving?0:4);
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
 const heelX=[43,44,43,38,40,42,41,44][f],heelY=[120,120,121,120,120,120,120,120][f];
 const original=typeof PI_MODE!=="undefined"&&!PI_MODE;
 const fallback=window.LastShelterSurvivorMetrics?.size("chop",.45,original)??.45;
 const reg=original&&window.LastShelterSurvivorRegistered?.fit("chop",0,f,heelX,heelY,fallback);
 const scale=reg?.s??fallback;
 ctx.save();ctx.translate(p.x,p.y+5);
 if(flip??(point.x<p.x))ctx.scale(-1,1);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(B.img,f*B.fw,0,B.fw,B.fh,-(reg?.x??heelX)*scale,-(reg?.y??heelY)*scale,B.fw*scale,B.fh*scale);
 ctx.restore();return true;
}
function drawOriginalPlayer(p){
 const now=performance.now(),art=originalSurvivorSheets(),bp=p.bowPose;
 // The original art has its own ground contact; a separate painted oval
 // detached during quick poses and stacked during scripted joins.
 if(game?.farmGesture?.onPlot&&FIELD_ACTIONS?.draw(ctx,p,game.farmGesture))return true;
 const src=game?.work,point=src?.contact||src?.target;
 let work=null;
 if(src&&!src.walk){
  const dx=(point?.x??p.x)-p.x,time=src.time;
  if(src.trench&&src.trenchPlayer)work={...src.trenchPlayer,kind:"trench",total:src.trenchPlayer.duration??.92,impact:window.LastShelterTrenchArt?.impact??.58};
  else if(src.target?.kind==="tree")work={kind:"tree",dx,time,period:CHOP_CYCLE,impact:CHOP_HIT};
  else if(src.target?.kind==="rock"){
   if(src.pick&&originalRockImpact()?.draw(ctx,p,src))return true;
   work={kind:"rock",dx,time,period:src.pickCycle?.period??MINE_SWING_PERIOD,impact:src.pickCycle?.impact??MINE_HIT*MINE_SWING_PERIOD};
  }
  else if(src.target||src.gateSupply)work={kind:"build",dx,time,working:!!src.gateSupply?.actors?.survivor?.pose||
   ["reinforce","repair"].includes(src.target?.kind)||time/src.duration>=PLAN_PHASE};
 }
 const a=p.axeSwing,axe=a&&{dx:a.dx??p.dirX,dy:a.dy??p.dirY,elapsed:a.time,impact:AXE_CONTACT,total:AXE_DURATION,side:a.side};
 if(axe&&a.artDir&&!work&&originalAxeArt()?.draw(ctx,p,{...axe,dir:a.artDir}))return true;
 const bow=bp&&bp.age<(window.LastShelterBowArt?.duration??.76)?{
  ...bp,id:"bow",elapsed:bp.resume&&bp.age<BOW_RELEASE?Math.max(.22,bp.age):bp.age
 }:null;
 const activeTool=equippedTool(),id=p.shotWeapon??"rifle",elapsed=(now-(p.shotAt??-1e9))/1000;
 const shot=elapsed>=0&&elapsed<(window.LastShelterSurvivorFire?.durationFor?.(id)??.26)?
  {id,dx:p.shotX??p.dirX,dy:p.shotY??p.dirY,elapsed}:null;
 const aim=(!p.visualGait||p.visualGait==="idle"||p.towerRaised)?art?.held(p,activeTool,now):null;
 if(!work&&!axe&&!bow&&!shot&&p.visualSprint&&p.visualGait==="run"){
  const r=window.LastShelterPiRunArt;
  const heading=(Math.round(Math.atan2(p.dirY||0,p.dirX||0)/(Math.PI/4))+8)%8;
  if(r?.draw(ctx,p,{heading,gait:"run",phase:p.visualStride}))return true;
 }
 return art?.drawOriginal(ctx,p.visualSprint?{...p,visualGait:"walk"}:p,{now,work,axe,bow,shot,aim});
}
function drawPlayer(p){
 if(typeof PI_MODE!=="undefined"&&!PI_MODE)return drawOriginalPlayer(p);
 const S=PLAYER_SPRITE,now=performance.now(),normalized=typeof PI_MODE!=="undefined"&&!PI_MODE;
 const teamArt=window.LastShelterClassicFrames?.ready()||window.LastShelterSurvivorTeamArt?.ready();
 if(!p.towerRaised){
  ctx.fillStyle=teamArt?"rgba(25,23,17,.34)":"rgba(5,12,14,.38)";
  ctx.beginPath();ctx.ellipse(p.x+1,p.y+(teamArt?4:5),teamArt?10:14,teamArt?4.6:10,0,0,Math.PI*2);ctx.fill();
 }
 const bow=window.LastShelterBowArt,bp=p.bowPose,sheets=normalized?window.LastShelterSurvivorV150:null;
 const shot=bp&&bp.age<bow?.duration;
 if(shot&&sheets?.fire(ctx,p,{id:"bow",dx:bp.dx,dy:bp.dy,heading:bp.heading,elapsed:bp.resume&&bp.age<BOW_RELEASE?Math.max(.22,bp.age):bp.age}))return;
 if(shot&&bow.draw(ctx,"survivor",p,{dx:bp.dx,dy:bp.dy,elapsed:bp.age,heading:bp.heading,gait:"idle",normalized}))return;
 if(!S.ready&&!SURVIVOR.ready&&!SURVIVOR_FALLBACK.ready&&!SURVIVOR_IDLE.ready&&!teamArt){ctx.fillStyle="#d6d8c7";ctx.beginPath();ctx.arc(p.x,p.y,12,0,7);ctx.fill();return}
 if(p.flip===undefined)p.flip=false;
 const w=game&&game.work;
 if(w&&!w.walk&&w.target?.kind==="rock"&&sheets?.mine(ctx,p,{dx:(w.contact||w.target).x-p.x,time:w.time,period:MINE_SWING_PERIOD,impact:MINE_HIT*MINE_SWING_PERIOD}))return;
 if(w&&!w.walk&&w.target.kind==="rock"&&drawMiningChop(p,w))return;
 if(w?.trench&&!w.walk&&w.trenchPlayer&&sheets?.dig(ctx,p,{...w.trenchPlayer,total:w.trenchPlayer.duration??.92,impact:window.LastShelterTrenchArt?.impact??.58}))return;
 if(w?.trench&&!w.walk&&w.trenchPlayer&&window.LastShelterTrenchArt?.draw(ctx,"survivor",p,{...w.trenchPlayer,normalized}))return;
 const supplyPose=w?.gateSupply?.actors.survivor.pose;
 if(supplyPose){
  const angle=Math.atan2(supplyPose.y-p.y,supplyPose.x-p.x);
  if(window.LastShelterSurvivorBuild?.draw(ctx,p,{row:2,frame:1+Math.floor(supplyPose.age*9)%7,angle,normalized}))return;
 }
 if(w&&!w.trench&&!w.gateSupply&&!w.walk&&w.target&&w.target.kind!=="tree"&&BUILD_SPRITE.ready){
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
  if(typeof window!=="undefined"&&window.LastShelterSurvivorBuild?.draw(ctx,p,{row,frame:fi,angle:targetAngle,normalized}))return;
  if(drawSurvivorPose(p,walkRow(p.dirX,p.dirY)))return;
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.ang);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.drawImage(B.img,fi*B.fw,row*B.fh,B.fw,B.fh,-B.hx*K,-4.8-B.hy*K,B.cw*K,B.ch*K);
  ctx.restore();return;
 }
 if(w&&!w.walk&&w.target?.kind==="tree"&&sheets?.tree(ctx,p,{dx:w.target.x-p.x,time:w.time,period:CHOP_CYCLE,impact:CHOP_HIT}))return;
 if(w&&!w.walk&&w.target.kind==="tree"&&CHOP_SPRITE.ready){
  if(w.target&&Math.abs(w.target.x-p.x)>3)p.flip=w.target.x<p.x;
  const fi=w.target&&w.target.kind==="tree"?Math.min(7,Math.floor((w.time%CHOP_CYCLE)/CHOP_CYCLE*8)):Math.floor(now/110)%8;
  if(normalized&&drawMiningChop(p,{...w,time:fi/8*MINE_SWING_PERIOD+1e-6},p.flip))return;
  drawSide(p,CHOP_SPRITE,fi,p.flip);return;
 }
 if(p.axeSwing){
  const a=p.axeSwing,melee=window.LastShelterHumanAction;
  if(sheets?.axe(ctx,p,{dx:a.dx??p.dirX,dy:a.dy??p.dirY,elapsed:a.time,impact:AXE_CONTACT,total:AXE_DURATION}))return;
  if(window.LastShelterClassicFrames?.drawAxe(ctx,p,{dx:a.dx??p.dirX,dy:a.dy??p.dirY,elapsed:a.time,impact:AXE_CONTACT,total:AXE_DURATION,normalized}))return;
  if(melee?.draw(ctx,"survivor",p,{dx:a.dx??p.dirX,dy:a.dy??p.dirY,elapsed:a.time,
   impact:AXE_CONTACT,total:AXE_DURATION,gait:p.visualGait,stride:p.visualStride,normalized}))return;
  // Never substitute mining or assemble animated arms when the combat sheet is loading.
  if(drawSurvivorPose(p,fullBodyMoveRow(p)))return;
 }
 const aimed=sheets?.held(p,equippedTool(),now);
 if(aimed&&!w&&(!p.visualGait||p.visualGait==="idle"||p.towerRaised)){
  const {id,dx,dy,heading}=aimed,elapsed=(now-aimed.at)/1000;
  if(id==="bow"){
   if(sheets.fire(ctx,p,{id,dx,dy,heading,hold:true})||
      bow?.draw(ctx,"survivor",p,{dx,dy,heading,elapsed:.49,gait:"idle",normalized}))return;
  }else if(elapsed>=(window.LastShelterSurvivorFire?.durationFor?.(id)??.26)){
   if(sheets.fire(ctx,p,{id,dx,dy,hold:true})||
      window.LastShelterSurvivorFire?.draw(ctx,p,{dx,dy,elapsed:.135,weapon:id,normalized}))return;
  }
 }
 if((p.visualGait==null||p.visualGait==="idle"||p.towerRaised)&&(!game?.towerRide||p.towerRaised)&&equippedTool()==="bow"&&bow?.draw(ctx,"survivor",p,{
  dx:p.dirX||0,dy:p.dirY||(!p.dirX?1:0),carry:true,gait:"idle",normalized
 }))return;
 const since=(now-(p.shotAt??-1e9))/1000,shotDX=p.shotX??p.dirX,shotDY=p.shotY??p.dirY;
 const shotArt=typeof window!=="undefined"?window.LastShelterSurvivorFire:null,shotTool=p.shotWeapon??"rifle";
 if(since>=0&&since<(shotArt?.durationFor?.(shotTool)??.26)){
  if(sheets&&equippedTool()===shotTool&&sheets.fire(ctx,p,{id:shotTool,dx:shotDX,dy:shotDY,elapsed:since}))return;
  if(shotArt?.draw(ctx,p,{dx:shotDX,dy:shotDY,elapsed:since,weapon:shotTool,normalized}))return;
 }
 const row=fullBodyMoveRow(p),gait=p.visualGait||"idle";
 const fi=gait==="idle"?0:Math.min(S.frames-1,Math.floor((p.visualStride||0)*S.frames));
 if(drawSurvivorPose(p,row,fi,gait))return;
 if(row!==3&&WALK_DIRECTIONS.ready){drawWalkFrame(p,WALK_DIRECTIONS,fi,row);return;}
 if(S.ready)drawWalkFrame(p,S,fi,3);
}
// Only the new complete atlas enables sprint; never substitute old run frames.
function originalRunEnabled(){
 return typeof PI_MODE!=="undefined"&&!PI_MODE&&window.LastShelterPiRunArt?.ready?.()===true;
}
function canUseRun(g){
 return !!g&&!g.lab&&!g.buildTrial&&!g.driving&&!g.homeRoom&&!g.homeCross&&!g.towerRide&&!g.photoStudio&&!g.vehicleLab&&!g.hordeCardTrial&&!g.doorTrial&&!g.fogRescue&&!g.fogArrival&&!g.fortVisit&&!g.fortHidden&&!g.defenseBriefing&&!g.ended;
}
function refreshRunControl(g){
 const run=$("runBtn");
 if(!run)return;
 const usable=canUseRun(g)&&originalRunEnabled(),funded=usable&&LOGISTICS?.sprintRange(save.sprintDistance,energy())>0;
 const label=localizedUiText("جري","Run");
 const hint=funded?localizedUiText("٣ طاقة لكل ١٠٠٠ قدم من الجري","3 energy per 1,000 feet of sprinting"):
  localizedUiText("تحتاج ٣ طاقة للجري","You need 3 energy to sprint");
 if((!usable||!funded)&&keys.sprint)keys.sprint=false;
 if(run.hidden===usable)run.hidden=!usable;
 const disabled=!funded||g?.paused===true;
 if(run.disabled!==disabled)run.disabled=disabled;
 const pressed=String(usable&&!!keys.sprint);
 if(run.getAttribute?.("aria-pressed")!==pressed)run.setAttribute("aria-pressed",pressed);
 if(run.getAttribute?.("aria-label")!==label)run.setAttribute("aria-label",label);
 if(run.getAttribute?.("title")!==hint)run.setAttribute("title",hint);
 if(run.getAttribute?.("aria-description")!==hint)run.setAttribute("aria-description",hint);
 if(run.textContent!==label)run.textContent=label;
}
function toggleSprint(g=game){
 if(!canUseRun(g)||!originalRunEnabled()||g.paused||!LOGISTICS?.sprintRange(save.sprintDistance,energy()))return false;
 keys.sprint=!keys.sprint;refreshRunControl(g);return true;
}
function accountSprintDistance(g,travel){
 if(!Number.isFinite(travel)||travel<=0||!LOGISTICS)return;
 const bill=LOGISTICS.sprintUse(save.sprintDistance,travel,energy());
 save.sprintDistance=bill.remainder;
 if(bill.cost){
  save.energy-=bill.cost;
  persist();
  if(save.energy<3){
   keys.sprint=false;refreshRunControl(g);
   toast(localizedUiText("توقّف الجري: تحتاج ٣ طاقة.","Sprint stopped: you need 3 energy."));
  }
 }
}
function controlledFootStep(p,pace,dt,boost=1){
 return p.speed*pace*dt*boost*(pace<WALK_GAIT_THRESHOLD?.8:1);
}
// Shorter visual running strides never multiply movement, stamina, or audible/noise travel.
function playerStrideLength(gait){return gait==="run"?(originalRunEnabled()?ORIGINAL_RUN_STRIDE:RUN_STRIDE):WALK_STRIDE;}
const CAMPAIGN_WALK_PACE=.72;
function survivorWalkSpeed(g){return controlledFootStep(g.player,CAMPAIGN_WALK_PACE,1);}
function movementIntent(){
 const kx=(keys.right?1:0)-(keys.left?1:0),ky=(keys.down?1:0)-(keys.up?1:0);
 const keyboard=kx!==0||ky!==0;
 const x=keyboard?kx:movePadState.x,y=keyboard?ky:movePadState.y,n=Math.hypot(x,y);
 const ordinary=keyboard?(keys.walk?.59:1):Math.min(1,n);
 const onFoot=!(typeof game!=="undefined"&&(game?.driving||game?.vehicleLab?.stage==="driving"));
 const campaign=typeof game==="undefined"?null:game;
 const sprinting=onFoot&&keys.sprint&&canUseRun(campaign)&&originalRunEnabled()&&LOGISTICS?.sprintRange(save.sprintDistance,energy())>0;
 const pace=typeof PI_MODE!=="undefined"&&!PI_MODE&&onFoot&&!sprinting?Math.min(CAMPAIGN_WALK_PACE,ordinary):ordinary;
 return n?{dx:x/n,dy:y/n,pace}:{dx:0,dy:0,pace:0};
}
function zombieSound(cue,z,gain=.75){
 if(!game||!z||!sound)return false;
 const p=game.player,dx=z.x-p.x,d=Math.hypot(dx,z.y-p.y);
 const range=cue==="zombieAlert"?255:cue==="zombieStep"?154:cue==="zombieWallImpact"?235:cue==="zombieClawSwish"?105:245;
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
 const step=PI_MODE?(run?54:39):(run?46:37);
 p.stepTravel=(p.stepTravel||0)+travel;
 if(p.stepTravel<step)return false;
 p.stepTravel%=step;
 const soil=playerOnSoil(g,p);
 const rich=typeof window!=="undefined"&&window.LastShelterGameAudio;
 const cue=rich?surfaceCue(g,p,soil):soil?"dirtStep":null;if(!cue)return false;
 const side=p.sfxFootSide=p.sfxFootSide===1?-1:1;
 // Running on loose ground has its own softer foley, not a faster version of the walking impact.
 const softRun=run&&(cue==="step_dirt"?"run_dirt":cue==="step_grass"?"run_grass":null);
 if(!PI_MODE){
  const key=softRun||cue;
  return playSfx(key,{baseFootsteps:true,gain:run?.30:.22,rate:side===1?1.025:.975,pan:side*.08,maxDelay:.095});
 }
 if(softRun&&playSfx(softRun,{gain:softRun==="run_dirt"?.49:.48,pan:side*.12}))return true;
 return playSfx(cue,{gain:softRun?.49:run?.57:.43*.5,rate:softRun?1:run?1.10:.99,pan:side*.12});
}
function insideAudioBox(p,b,pad=0){
 return !!b&&p.x>=b.left-pad&&p.x<=b.right+pad&&p.y>=b.top-pad&&p.y<=b.bottom+pad;
}
function surfaceCue(g,p,soil){
 if(g.homeRoom)return g.homeRoom.plan?.id==="hq"?"step_wood":"step_hard";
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
 if(!sound||document.hidden||g.photoStudio||g.lab||g.doorTrial||g.paused||g.ended||g.fortHidden||g.fortVisit||!g.player){mixer.stop();return;}
 g.soundscapePoll=(g.soundscapePoll??0)-dt;if(g.soundscapePoll>0)return;
 g.soundscapePoll=.38;
 const p=g.player,a=LAND?.audioZones,night=g.phase==="night";
 const river=RIVER?.bridge;
 const nearRiver=river&&Math.abs(p.x-(river.left+river.right)/2)<540&&Math.abs(p.y-river.y)<380;
 const nearPonds=PONDS?.ponds?.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<310);
 let zone="forest";
 if(g.homeRoom?.plan?.source==="shelter"||inShelterLootZone(p.x,p.y))zone="shelter";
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
 const tension=PI_MODE?pressure:window.LastShelterHordeCinema?.intensity(g,pressure)??pressure;
 mixer.scene({zone,night,campfire,threat:tension,driving:!!(g.driving&&g.carFX?.onLooseRoad),raining:g.weather?.kind==="rain"||g.weather==="rain"});
 g.soundEventPoll=(g.soundEventPoll??8)-.38;
 if(g.soundEventPoll<=0){
  g.soundEventPoll=13+Math.random()*13;
  const deer=!night&&!g.driving&&g.deer?.entities?.find(d=>!d.dead&&!d.unresolvedHome&&!d.inactive&&d.speed<35&&Math.hypot(d.x-p.x,d.y-p.y)<110);
  if(deer)playSfx("deerSnort",{gain:.31,pan:Math.max(-.8,Math.min(.8,(deer.x-p.x)/135))});
  else if(zone==="town"&&!night&&!g.driving)playSfx("distant_dog",{gain:.31,pan:.53});
  else if(zone==="forest"&&p.visualGait!=="idle"&&!g.driving)playSfx("foliage",{gain:.32,pan:-.38});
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
  const rate=CYCLE.damageRate(z,save.night),breach=LEADERS?.get(z.type)?.breach??1,next=Math.max(0,old-shelterStructureDamage(dt*z.damage*rate.structure*breach));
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
function zombieTravelPace(g,z,d,base,chasing,walkSpeed){
 if(chasing&&Number.isFinite(walkSpeed)&&walkSpeed>0)return walkSpeed;
 const pace=z.pack&&!z.persistentPursuit&&chasing&&ENCOUNTERS?ENCOUNTERS.packPace(z,d,base):base;
 // Scale travel only: retain relative archetype speeds, chase behavior and attack cadence.
 return Math.min(g.horde&&z.horde?70:64,pace*(g.horde&&z.horde?.79:.74));
}
function tickZombie(g,z,dt,dayCamp=CAMP_DAY){
 if(z.dead||tickHordeDefense(g,z,dt))return;
 const hidden=!g.lab&&!!g.homeRoom,p=hidden?(g.homeRoom.outside||g.player):g.player,ox=z.x,oy=z.y,d=Math.hypot(p.x-z.x,p.y-z.y);
 if(g.phase==="night"&&z.heardStep)delete z.heardStep;
 const continuous=campaignRoamingHorde(g)&&!g.horde&&!g.hordeCardTrial&&!g.doorTrial&&!g.fogRescue;
 let intent=z.day&&!z.pack&&ENCOUNTERS?ENCOUNTERS.dayIntent(z,p,dayCamp,save.night,g.dayElapsed||0):null;
 if(continuous&&!hidden&&((z.day&&intent?.chasing)||(!z.day&&!g.towerRide&&!z.siege&&!LEADERS?.get(z.type)&&d<=230))&&!z.persistentPursuit){
  if(!zombieTrace(z,p,2,solids(z))){z.persistentPursuit=true;z.pack=true;z.dayAggro=true;delete z.heardStep;}
  else if(z.day)intent=ENCOUNTERS.dayIntent(z,null,dayCamp,save.night,g.dayElapsed||0);
 }
 z.investigating=!!intent?.investigating;
 if(!hidden&&!g.lab&&!g.buildTrial&&ENCOUNTERS&&intent?.chasing&&!z.pack&&!campaignRoamingHorde(g)){z.pack=true;z.dayAggro=true;}
 if(z.pack&&z.day&&ENCOUNTERS)intent=ENCOUNTERS.packIntent(z,p);
 const tower=g.towerRide?occupiedCombatTower(g):null;
 const towerAim=tower&&!z.day&&(!z.siege||d<310)?{...tower,kind:"structure"}:null;
 // Keep assigned night raids for sheltered targets; a committed daytime
 // pack still tracks the player outside, in the same court, or through an open gate.
 const siege=!!(z.siege&&g.assault&&CYCLE&&(!z.pack||packShelteredByGate(g,z,p)));
 const raidAim=towerAim||(siege?CYCLE.objective(z,p,pressureTargets(g)):null);
 const front=z.horde&&g.horde&&z.hordeFront;
 const gate=front?.band==="gate"&&g.horde?.format===2?defenseSouthGate(g):null;
 const gateBreach=gate&&gate.hp>0&&!gate.open&&z.y>=gate.y?
  {x:Math.max(gate.x-gate.hw+9,Math.min(gate.x+gate.hw-9,front.x)),y:gate.y}:null;
 const gateAim=gateBreach||(front&&Number.isFinite(front.x)&&Number.isFinite(front.y)&&z.y>front.y+3?front:null);
 if(front&&!gateAim)delete z.hordeFront;
 const aim=intent||gateAim||raidAim||p,angle=Math.atan2(aim.y-z.y,aim.x-z.x);
 const chasing=!gateBreach&&!raidAim&&(!intent||intent.chasing);if(intent)z.dayAggro=chasing;
 z.lookX=Math.cos(angle);z.lookY=Math.sin(angle);z.isStriking=false;
 if(chasing&&d<166&&!z.audioAlert){z.audioAlert=true;zombieSound("zombieAlert",z,.69);}
 else if(!chasing||d>242)z.audioAlert=false;
 const slowed=z.towerSlowUntil>g.elapsed?(z.towerSlowPercent||0)/100:0;
 const t=(z.day?g.dayElapsed:g.elapsed)||0;
 const q=LEADERS?.get(z.type),baseSpeed=(q?LEADERS.movement(q,z,d,t):(ROSTER?.speed(z,d,t)??z.speed))*(intent?.speedScale??1);
 const speed=zombieTravelPace(g,z,d,baseSpeed,chasing,continuous?survivorWalkSpeed(g):undefined)*(1-slowed);
 const margin=ZOMBIE_LOOKAHEAD+96;
 const obs=solids(z).filter(b=>(!b.wall||b.wall.hp>0)&&Math.abs(z.x-b.x)<=margin+b.hw&&Math.abs(z.y-b.y)<=margin+b.hh);
 if(z.day&&!z.pack&&dayCamp)obs.push(dayCamp);
 const bounds=g.fogRescue?FOG_BOUNDS:g.doorTrial?(DOOR.inCamp(g.doorTrial)?DOOR.campBounds:DOOR.bounds):g.lab?.bounds||{left:0,right:WW,top:0,bottom:HH};
 const inReach=()=>!hidden&&Math.hypot(z.x-p.x,z.y-p.y)<z.r+Math.max(18,(p.r||12)+7)&&!zombieTrace(z,p,1,obs);
 const target=zombieContactTarget(z,aim,bounds);
 const nearAim=Math.hypot(target.x-z.x,target.y-z.y);
 const raidBlock=raidAim?zombieTrace(z,target,1,obs)?.hit:null;
 const towerEdge=towerAim?Math.hypot(Math.max(0,Math.abs(z.x-tower.x)-tower.hw),Math.max(0,Math.abs(z.y-tower.y)-tower.hh)):Infinity;
 const pressingTower=towerAim&&towerEdge<=z.r+6&&(!raidBlock||raidBlock.id===tower.id);
 if(pressingTower){
  const old=facilityCondition(tower.id),armor=1-.05*Math.min(4,level(tower.id)-1);
  const next=Math.max(0,old-shelterStructureDamage(z.damage*dt*.86*armor));
  (save.conditions??={})[tower.id]=next;
  if(g.raid&&CYCLE)CYCLE.tag(g.raid,"buildings",tower.id);
  z.isStriking=true;
  if(next===0){leaveCombatTower(g,true);persist();}
 }
 const pauseForRaid=!gateAim&&(pressingTower||raidAim&&!towerAim&&pressureImpact(g,z,raidAim,raidBlock,dt));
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
  obstacle=steerZombie(z,travel,speed*dt,obs,bounds,t,siege||!!gateBreach,!z.day||!!(z.pack&&chasing));
 }
 if(sweepMovedZombie(g,z,ox,oy))return;
 if(obstacle?.wall){
  if(g.horde)noteHordeContact(g,z);
  const wall=obstacle.wall,id=wall.site||`barrier:${Math.floor(wall.x)}:${Math.floor(wall.y)}`;
  wall.hp=Math.max(0,wall.hp-dt*z.damage*(siege?CYCLE.damageRate(z,save.night).wall:.30)*(q?.breach??1)*(wall===gate&&gateBreach ? .16 : 1));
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
 const gapToSurvivor=Math.hypot(z.x-p.x,z.y-p.y);
 const melee=chasing&&!obstacle&&inReach();
 const ready=!hidden&&chasing&&!obstacle&&!p.dead&&gapToSurvivor<z.r+45&&z.attack<=.22&&!zombieTrace(z,p,1,obs);
 if(ready&&!z.audioWindup){
  z.audioWindup=true;
  zombieSound("zombieAttack",z,.92);
 }else if(z.audioWindup&&!ready&&!melee){
  if(!hidden&&chasing&&!obstacle&&gapToSurvivor<z.r+65)zombieSound("zombieClawSwish",z,.72);
  z.audioWindup=false;
 }
 if(melee){
  z.isStriking=true;z.attack-=dt;
  if(z.attack<=0){
   z.attack=q?LEADERS.cadence(q,z):z.pack&&!z.persistentPursuit?.62:.7;
   // Brief shared campaign contact recovery: overlapping zombies still attack,
   // but their hits do not all land on the same frame. Dedicated trials retain their rules.
   const campaign=!g.lab&&!g.buildTrial&&!g.hordeCardTrial&&!g.doorTrial&&!g.fogRescue;
   if(campaign&&((g.zombieBiteRecovery||0)>0||g.health<=0)){z.audioWindup=false;return;}
   if(campaign)g.zombieBiteRecovery=.16;
   g.health-=z.damage;g.damageFlash=.12;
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
   const dist=Math.hypot(b.x-g.player.x,b.y-g.player.y),hitSomething=!!(target||hit),audible=hitSomething?255:330;
   if(dist<audible)playSfx(hitSomething?"arrow_hit":"eventArrowLand",{gain:.60*(1-dist/audible),pan:Math.max(-.85,Math.min(.85,(b.x-g.player.x)/140))});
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
 g.falls=g.falls.filter(z=>z.age<(PI_MODE?1920:(window.LastShelterZombieArt?.fallLifetime??5600)));
}
function expeditionPack(g){
 return !g.lab&&!g.buildTrial?g.zombies.filter(z=>z.pack&&!z.dead):[];
}
function tickPack(g,dt){
 if(!ENCOUNTERS||!WORLD||g.lab||g.buildTrial||g.homeRoom||campaignRoamingHorde(g))return;
 const p=g.player,n=save.night,protectedPlayer=ENCOUNTERS.isProtected(p,CAMP_DAY,20);
 const active=g.zombies.filter(z=>z.pack&&!z.dead);
 if(!active.length){g.packTime=0;g.packDelay=3;return;}
 if(protectedPlayer||g.phase==="night"&&withinCamp(p))return;
 g.packTime=Math.min(3600,(g.packTime||0)+dt);
 g.packDelay=(g.packDelay??3)-dt;
 const rule=ENCOUNTERS.chaseBand(g.packTime,n);
 if(g.packDelay>0||active.length>=rule.cap||g.phase==="night"&&pendingLeader(g)&&g.zombies.length>=ENCOUNTERS.night(n).cap-1)return;
 if(!PI_MODE&&g.phase==="night"){
  const cap=nightWave(g).cap-(pendingLeader(g)?1:0);
  if(g.zombies.filter(z=>!z.dead).length>=cap)return;
 }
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
function nightRifleAudible(g){return PI_MODE||g.phase!=="night"||save.armory?.owned?.rifle===true;}
function tickKeep(g,dt){
 if(!LAND?.nearKeep||g.lab||g.buildTrial||g.homeRoom)return;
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
  if(nightRifleAudible(g))playSfx("shot",{gain:.52});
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
 if(g.zombieBiteRecovery>0)g.zombieBiteRecovery=Math.max(0,g.zombieBiteRecovery-dt);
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
function defenseBriefingPanel(line,stage){
 const box=$("defenseBriefingHud");if(!box)return;
 box.hidden=!stage;if(!stage)return;
 const title=$("defenseBriefingTitle"),speaker=$("defenseBriefingSpeaker"),body=$("defenseBriefingLine");
 const name=stage==="gather"?defenseText("نداء الناجي","Survivor’s call"):
  stage==="brief"?defenseText("خطة الفريق","The plan"):
  stage==="workshop"||stage==="collect"?defenseText("استلام المعاول","Collect the hoes"):
  defenseText("التحرك إلى الخندق","Move to the trench");
 const value=line?.text||(stage==="gather"?defenseText("الفريق يتجمع عند الناجي…","The crew is gathering…"):
  stage==="workshop"?defenseText("الفريق يتجه إلى الورشة…","The crew is heading to the workshop…"):
  defenseText("يبقى الفريق معًا حتى يصل أول قطاع.","The crew stays together to the first sector."));
 if(title.textContent!==name)title.textContent=name;
 if(speaker.textContent!==(line?.speaker||""))speaker.textContent=line?.speaker||"";
 if(body.textContent!==value)body.textContent=value;
}
function endDefenseBriefing(g,message){
 if(!g?.defenseBriefing)return;
 g.defenseBriefing=null;
 $("gameScreen")?.classList?.remove("defense-briefing-active");
 defenseBriefingPanel(null,null);
 for(const a of Object.values(g.crewActors||{}))a.refresh=-1;
 if(message)toast(message);
}
function setupDefenseBriefingStage(g,stage,center){
 const q=g.defenseBriefing,p=g.player,B=window.LastShelterDefenseBriefing;
 const slots=B.group(center,stage==="workshop"?"workshop":"meeting");
 const plan=planWorkRoute(p,[slots.survivor],solids(p));
 if(!plan)return false;
 Object.assign(q,{stage,slots,time:0,stuck:0,route:plan.route.slice(),line:null});
 for(const a of Object.values(g.crewActors||{}))a.refresh=-1;
 return true;
}
function startDefenseBriefing(g=game){
 if(!window.LastShelterDefenseBriefing||!defenseEnabled(g)||g.phase!=="day"||g.work||g.towerRide||g.driving||g.defenseBriefing)return false;
 const step=DEFENSE.read(save.defensePrep);
 if(step.step!==1||step.trenchDone!==0||save.defenseBriefed===true)return false;
 if(availableDiggers().length!==5){toast(defenseText("عيّن الناجين الخمسة ثم اجمع الفريق من الورشة.","Assign all five survivors, then gather them from the workshop."));return false;}
 const bench=facilities().find(f=>f.id==="bench"&&level(f.id));
 if(!bench||interactionDistance(bench)>55)return false;
 const ground={x:bench.x,y:bench.y+bench.hh+29};
 g.defenseBriefing={bench:ground,geared:false};
 const rally=[{x:ground.x+102,y:ground.y+64},{x:ground.x-102,y:ground.y+57},{x:ground.x,y:ground.y+104}];
 if(!rally.some(center=>setupDefenseBriefingStage(g,"gather",center))){
  endDefenseBriefing(g,defenseText("مكان الاجتماع مزدحم؛ جرّب مجددًا من الورشة.","The meeting space is blocked. Try again from the workshop."));
  return false;
 }
 resumeGame();keys={};resetPad();clearAttack();g.player.fire=0;
 $("gameScreen")?.classList?.add("defense-briefing-active");
 playSfx("radio",{gain:.6});defenseBriefingPanel(window.LastShelterDefenseBriefing.line("gather",0,defenseLanguage()),"gather");
 return true;
}
function moveBriefingSurvivor(g,q,dt){
 const p=g.player,a=q.route[0];
 if(!a)return;
 const dx=a.x-p.x,dy=a.y-p.y,d=Math.hypot(dx,dy);
 if(d<1.3){q.route.shift();return;}
 const ax=p.x,ay=p.y,step=Math.min(d,103*dt);
 moveBody(p,dx/d*step,dy/d*step,solids(p));
 const change=Math.hypot(p.x-ax,p.y-ay);
 q.stuck=change<.015?q.stuck+dt:0;
 if(change>.015){
  p.dirX=dx/d;p.dirY=dy/d;p.visualGait="walk";
  p.visualStride=((p.visualStride||0)+change/WALK_STRIDE)%1;
 }
}
function briefingAssembled(g,q){
 if(q.route.length)return false;
 return availableDiggers().length===5&&availableDiggers().every(id=>{
  const a=g.crewActors?.[id],spot=a?.spot;
  return a&&!a.away&&spot?.briefingStage===q.stage&&Math.hypot(a.x-spot.x,a.y-spot.y)<9;
 });
}
function briefingSpeaker(g){
 const q=g.defenseBriefing,id=q?.line?.id;
 return id==="survivor"?g.player:id?g.crewActors?.[id]:null;
}
function openDefenseDepartureGate(g){
 const b=g.barricades.find(b=>b.gate&&b.ring===activePerimeter()&&b.hp>0);
 if(!b||b.open)return;
 const now=performance.now(),from=gateMotion(b,now);b.open=true;
 gateAnimations.set(b,{from,to:1,at:now});g.crewObsAt=-1;
 playCue("gate");
}
function tickDefenseBriefing(g,dt){
 const q=g.defenseBriefing,B=window.LastShelterDefenseBriefing,p=g.player;
 if(!q||!B)return false;
 if(g.phase!=="day"||g.ended){endDefenseBriefing(g);return false;}
 p.visualGait="idle";p.fire=0;
 q.time+=dt;moveBriefingSurvivor(g,q,dt);tickCrew(g,dt);
 if(q.stuck>1.6||q.time>32){
  endDefenseBriefing(g,defenseText("تعذّر وصول الفريق. أُعيد التحكم إليك دون خصم طاقة.","A route is blocked. Control restored; no energy was spent."));
  return true;
 }
 let line=B.line(q.stage,q.time,defenseLanguage());
 if(line){
  q.line=line;
  const who=briefingSpeaker(g);
  if(!q.route.length&&who&&who!==p){const dx=who.x-p.x,dy=who.y-p.y,d=Math.hypot(dx,dy);if(d>1){p.dirX=dx/d;p.dirY=dy/d;}}
 }else q.line=null;
 defenseBriefingPanel(line,q.stage);
 if(q.stage==="gather"&&q.time>=B.duration("gather")&&briefingAssembled(g,q)){
  q.stage="brief";q.time=0;return true;
 }
 if(q.stage==="brief"&&q.time>=B.duration("brief")){
  if(!setupDefenseBriefingStage(g,"workshop",q.bench))endDefenseBriefing(g,defenseText("طريق الورشة مغلق.","The route to the workshop is blocked."));
  return true;
 }
 if(q.stage==="workshop"&&briefingAssembled(g,q)){
  q.geared=true;q.stage="collect";q.time=0;
  playSfx("eventCraft",{gain:.57});return true;
 }
 if(q.stage==="collect"&&q.time>=B.duration("collect")){
  save.defenseBriefed=true;openDefenseDepartureGate(g);
  endDefenseBriefing(g);
  const target=defenseTarget();
  if(target)beginWork(target,{viaSouthGate:true});
  if(!g.work)toast(defenseText("المعاول جاهزة. اتبع السهم إلى موقع الحفر.","Hoes ready. Follow the arrow to the dig site."));
  persist();return true;
 }
 return true;
}
let defenseHoeDisplay;
function drawDefenseCarry(g,p){
 if(drawGateSupplyCarry(g,p))return;
 if(!g.defenseBriefing?.geared&&!(g.work?.trench&&(g.work.walk||g.work.trenchReady!==3||g.work.trenchWalking)))return;
 if(p!==g.player){
  const participants=g.work?.trench?.pairs?.flat();
  if(g.defenseBriefing?.geared?!availableDiggers().includes(p.id):!participants?.some(w=>w.id===p.id))return;
 }
 if(!defenseHoeDisplay&&typeof Image==="function"){
  defenseHoeDisplay=new Image();defenseHoeDisplay.src="assets/defense-prep/hoe.webp";
 }
 if(!defenseHoeDisplay?.complete||!defenseHoeDisplay.naturalWidth)return;
 const facing=p.dirX??p.dx??1;
 ctx.save();ctx.translate(p.x+(facing<0?-12:12),p.y-17);
 if(facing<0)ctx.scale(-1,1);
 ctx.rotate(-.38);ctx.drawImage(defenseHoeDisplay,-10,-16,23,27);ctx.restore();
}
function drawDefenseCall(g,cam,scale){
 const p=briefingSpeaker(g);if(!p)return;
 const x=(p.x-cam.x)*scale,y=(p.y-cam.y-51)*scale,a=Math.sin((g.defenseBriefing?.time||0)*5);
 ctx.save();
 ctx.fillStyle="#312215d9";ctx.strokeStyle="#f0d2a7";ctx.lineWidth=1.2;
 ctx.beginPath();ctx.ellipse(x,y-5-a*1.7,12,8,0,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.fillStyle="#fff0d1";for(let i=-1;i<=1;i++){ctx.beginPath();ctx.arc(x+i*4,y-5-a*1.7,1.1,0,Math.PI*2);ctx.fill();}
 ctx.restore();
}
const ROOF_CROWS=window.LastShelterRoofCrows;
function roofCrowsEnabled(g){
 return ROOF_CROWS&&(PI_MODE||document.body?.dataset?.originalAudit==="2")&&g&&!constructionSave&&
  !g.lab&&!g.vehicleLab&&!g.buildTrial&&!g.photoStudio&&!g.fogRescue&&!g.fogArrival&&!g.doorTrial&&
  !g.fortVisit&&!g.fortHidden;
}
function campaignRoofCrows(g){
 if(!roofCrowsEnabled(g))return null;
 return g.roofCrows??=ROOF_CROWS.create({
  play:(key,pos)=>{if(sound)window.LastShelterWildlifeAudio?.play(key,{...pos,listener:g.player});},
  sites:v=>{
   const out=[],selected=ROOF_CROWS.selected(LAND?.items,g.wildlifeLayout);
   for(const s of LAND?.visible(v,v.w,v.h,0)??[]){
    if(!selected.has(s.id))continue;
    const roof=ROOF_CROWS.mapSite(s,LAND.crowRoof(s));
    // Give the fleeing bird enough buffer to remain outside the radius for its entire short flight.
    if(roof&&outsideWildlifeShelter(roof.x,roof.y,372))out.push(roof);
   }
   return out;
  }
 });
}
function update(dt){
 const g=game,p=g.player,px0=p.x,py0=p.y;
 if(g.phase==="night"&&g.zombieBiteRecovery>0)g.zombieBiteRecovery=Math.max(0,g.zombieBiteRecovery-dt);
 tickTimedBuildings(g);
 if(g.homeCross&&(g.homeCross.age+=dt)>=g.homeCross.duration)g.homeCross=null;
 if(g.homeRoom){
  const h=g.homeRoom,{x,y}=HOUSE_FLOOR.fromWorld(h.plan,housePlayer(g));
  if(HOUSE_FLOOR.tickDoors(h.plan.plan,h.doors,x,y,Math.min(.065,dt)))playSfx("door_latch",{gain:.30});
 }
 if(g.roofFade){
  const f=g.roofFade;f.value=Math.max(0,Math.min(1,f.value+(g.homeRoom?1:-1)*dt*4.8));
  if(!g.homeRoom&&f.value===0)g.roofFade=null;
 }
 if(g.vehicleLab){VL.update(g.vehicleLab,movementIntent(),dt,moveBody,vehicleLabCollision);g.driving=g.vehicleLab.stage==="driving";refreshVehicleLab(g.vehicleLab);return;}
 if(g.fogRescue){tickFogRescue(g,dt);return;}
 if(g.doorTrial){tickDoorTrial(g,dt);return;}
 if(g.fogArrival){tickFogArrival(g,dt);return;}
 if(!g.homeRoom&&!g.homeCross&&fogEligible(g)&&fogCampaignStatus()==="new"){
  g.fogArrivalRetry=(g.fogArrivalRetry??1.35)-dt;
  if(g.fogArrivalRetry<=0&&startFogArrival(g))return;
 }

 if(g.photoStudio){updatePhotoStudio(g,dt);return;}
 if(g.defenseBriefing&&tickDefenseBriefing(g,dt))return;
 if(tickFort(g,dt))return;
 const climbing=!!g.towerRide;
 if(climbing)tickCombatTower(g,dt);
 p.fire=Math.max(0,p.fire-dt);
 if(g.farmGesture)tickFarmGesture(g,dt);
 tickCampaignVehicle(g,dt);
 const {dx,dy,pace}=g.homeCross||g.work?.gateSupply||g.farmGesture||carTransition(g)||(p.axeSwing?.original&&p.axeSwing.time<AXE_CONTACT+.04)?{dx:0,dy:0,pace:0}:movementIntent();
 const sprinting=!!keys.sprint&&pace>=WALK_GAIT_THRESHOLD&&canUseRun(g)&&originalRunEnabled()&&LOGISTICS?.sprintRange(save.sprintDistance,energy())>0;
 const boost=(!g.lab&&!g.buildTrial&&SKILLS)?SKILLS.stride(p,skillRank("stamina"),sprinting,dt):1;
 let pacedTravel=0;
 const walker=housePlayer(g),wx=walker.x,wy=walker.y;
 if(pace&&!climbing){
  if(g.work){const wt=g.work.target;if(wt&&wt.kind==="tree"){const tr=g.trees.find(t=>t.id===wt.id);if(tr)tr.flip=false}g.work=null;toast("تم إلغاء العمل")}
  if(g.driving)driveStep(g,dx,dy,pace,dt);
  else {const desired=controlledFootStep(p,pace,dt,boost);
   const step=sprinting?Math.min(desired,LOGISTICS.sprintRange(save.sprintDistance,energy())):desired;
   if(g.homeRoom)HOUSE_FLOOR.move(g.homeRoom.plan,walker,dx*step*.64,dy*step*.64,g.homeRoom.doors);
   else moveBody(p,dx*step,dy*step);
   pacedTravel=Math.hypot(walker.x-wx,walker.y-wy);walker.dirX=dx;walker.dirY=dy;
   if(sprinting)accountSprintDistance(g,pacedTravel);}
 }
 if(g.carFX?.stage==="driving"){
  const fx=g.carFX,s=vehicleData();Object.assign(fx.car,{x:s.x,y:s.y,heading:s.heading,wheelSP:fx.speed/CAR.SPEED});
  if(sound)fx.sfx?.engine(fx.speed/CAR.SPEED,s.fuel>0);
 }
 for(const t of g.trees)if(t.cut&&Date.now()>=t.regrow&&harvestTreeRegrowClear(t,[p,...g.zombies])){t.cut=false;delete t.fallElapsed;t.flip=false}
 for(const r of g.rocks){
  if(r.breakFx&&(r.breakFx.elapsed+=dt)>=(originalRockImpact()?.breakLife??.62))delete r.breakFx;
  if(r.cut&&Date.now()>=r.regrow&&![p,...g.zombies].some(b=>hits(b.x,b.y,b.r,r))){r.cut=false;delete r.breakFx;}
 }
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
 const traversed=climbing?0:Math.hypot(walker.x-wx,walker.y-wy),gait=traversed>.04?(pace>=WALK_GAIT_THRESHOLD?"run":"walk"):"idle";
 walker.visualGait=gait;walker.visualSprint=sprinting&&gait==="run";
 updatePlayerFootfall(g,pacedTravel,pace);
 // Advance by actual travel, not elapsed render time, so wall contact never walks in place.
 walker.visualStride=gait==="idle"?0:((walker.visualStride||0)+traversed/playerStrideLength(gait))%1;
 if(!g.lab&&!climbing&&!g.homeRoom){if(!g.driving)collectSupplies(dt);if(traversed>.04){if(!g.driving)collectForage();tickDiscovery(g);}}
 if(!g.lab&&!g.buildTrial&&SKILLS&&save.fieldPouch&&withinCamp(p)){
  const cargo=save.fieldPouch;
  if(cargo.wood||cargo.scrap||cargo.stone){
   for(const id of ["wood","scrap","stone"])save[id]+=cargo[id]||0;
   delete save.fieldPouch;persist();toast("أُضيفت مواد جراب الحمل إلى مخزن الملجأ");
  }
 }
 campaignRoofCrows(g)?.update(dt,p,{canStart:!g.homeRoom&&!g.homeCross});
 if(g.deer){
  const nearbyObstacles=new Map();
  g.deer.update(dt,p,(x,y,r,deer)=>{
   if(!nearbyObstacles.has(deer))nearbyObstacles.set(deer,solids(g.wildlifeLayout?deer:p));
   const obstacles=nearbyObstacles.get(deer);
   return g.wildlifeLayout?wildlifeGround(x,y,r,obstacles):!obstacles.some(b=>hits(x,y,r,b));
  });
 }
 tickWolves(g,dt);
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
 g.elapsed=Math.min(g.horde?hordeDeadline(g):Infinity,g.elapsed+dt);g.spawn-=dt;
 if(withinCamp(p)){
  g.defenseWatch=(g.defenseWatch||0)+dt;
  if(storyAllowed()&&storyData().stage==="watch")g.storyWatch=(g.storyWatch||0)+dt;
 }
 ageFalls(g,dt);
 const wave=nightWave(g),baseInterval=CYCLE?.raidInterval(wave.interval)??wave.interval;
 const vanillaInterval=wave.expanded?Math.max(1.45,baseInterval*.62):baseInterval;
 const rebuildPressure=rebuildAllowed()?REBUILD.pressure(save.reconstruction,save.night,g.elapsed,vanillaInterval):null;
 const raidOpen=(g.buildTrial||(CYCLE?.raidCanSpawn(g.elapsed)??true))&&(!rebuildPressure||rebuildPressure.open);
 // Keep one slot available on a commander night, rather than overcrowding the wave.
 const commander=!g.horde&&pendingLeader(g);
 if(g.horde)tickHordeSpawn(g);
 if(commander&&raidOpen&&g.zombies.length<wave.cap)spawnLeader(g,commander);
 if(!g.horde&&!g.lab&&raidOpen&&g.elapsed<nightDuration()&&g.spawn<=0&&g.zombies.length<wave.cap-(pendingLeader(g)?1:0)){
  const spawned=spawnZombie();
  g.spawn=spawned?(g.buildTrial?wave.interval:(rebuildPressure?.interval??vanillaInterval)):.8;
 }
 if(!g.lab)towerTick(dt);for(const t of g.traces)t.life-=dt;g.traces=g.traces.filter(t=>t.life>0);
 for(const z of g.zombies){
  if(!g.lab&&!g.buildTrial&&!campaignRoamingHorde(g)&&!withinCamp(p)&&!z.siege&&!LEADERS?.get(z.type)&&Math.hypot(p.x-z.x,p.y-z.y)<230)z.pack=true;
  tickZombie(g,z,dt);
 }
 if(g.horde)tickHordeGateTeam(g,dt);else tickPack(g,dt);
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
 if(g.horde){
  const outcome=hordeOutcome(g);
  if(outcome){applyHordeOutcome(g,outcome);finishNight(outcome==="won",outcome);return;}
  if(g.damageFlash>0)g.damageFlash-=dt;
  return;
 }
 if(g.health<=0){finishNight(false);return}
 // The timer determines dawn. Enemies retreat; a trapped distant zombie cannot block progress.
 if(g.elapsed>=nightDuration()){finishNight(true);return}
 if(g.damageFlash>0)g.damageFlash-=dt;
}
function fmt(t){let m=Math.floor(t/60),s=Math.floor(t%60);return String(m).padStart(2,"0")+":"+String(s).padStart(2,"0")}
// Same origin as the previous build; additional terrain is appended below y = BASE_H.
const imageAsset=path=>{const url="assets/terrain/"+path+(path.includes("ground")?"?v=16":"");const i=window.LastShelterAssetLoader?.image(url);if(i)return i;const a=new Image();a.src=url;return a};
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
function houseSuppliesRemaining(forage=false){
 // Menu-only finite cap: stop once the largest contract is satisfiable.
 let left=0;
 for(const building of LAND?.items??[]){
  const room=HOUSE_FLOOR.placeRoom(building,"map");if(!room)continue;
  for(const box of roomSupplies(room)){
   const items=remainingHouseSupply(box);if(!items)continue;
   left+=forage?Object.entries(items).reduce((n,[k,v])=>n+(Object.hasOwn(FORAGE_TYPES,k)?v:0),0):1;
   if(left>=6)return left;
  }
 }
 return left;
}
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
   discover:pointsOfInterest.filter(f=>!seen.has(f.id)).length,cache:housesOnly()?houseSuppliesRemaining():game.caches.filter(x=>x.nextAt<=now).length,forage:housesOnly()?houseSuppliesRemaining(true):game.forage.filter(x=>x.nextAt<=now).length}
 };
}
function missionActive(){
 if(!missionsAllowed())return null;
 const row=MISSIONS.current(save.missions,missionCtx());
 if(!row||row.target||!row.targetFacility||row.status!=="active")return row;
 const f=buildings.find(q=>q.id===row.targetFacility);
 if(!f)return row;
 const plot=effectivePlot(f);
 return {...row,target:{id:"mission-facility-"+f.id,name:f.name,x:plot.x,y:plot.y+plot.hh+18,r:64}};
}
function missionOffer(g=game,{panel=false}={}){
 if(!missionsAllowed()||g!==game||g.lab||g.buildTrial||g.photoStudio||g.phase!=="day")return null;
 if(!panel&&(g.work||g.driving||g.towerRide))return null;
 return MISSIONS.recommended?.(save.missions,missionCtx())??null;
}
function openMissionOffer(){
 if(!missionsAllowed()||!freezeForPanel())return false;
 showMissions("original");
 ($("missionNextAction")||$("missionBody"))?.focus?.();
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
 if(r.message&&(explain||(r.ok&&r.code!=="progress")))toast(missionFeedback(r));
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
function missionFeedback(r){
 const en={accepted:"Mission accepted. See Next action.",progress:"Mission progress recorded.",step:"Objective complete. See the next action.",ready:"Objectives complete. Return to the shelter board in daylight for the reward.",claimed:"Mission reward collected.",expired:"Time ran out before turn-in. Retry at the shelter board.",abandoned:"Mission dropped. You can try it again.",active:"Finish or drop the current mission first.",day:"Accept or turn in missions during daylight.",camp:"Move closer to the shelter mission board.",target:"Move closer to the marked objective.",unready:"Complete the remaining objectives before claiming.",locked:"Complete and claim the prerequisite missions first.",done:"This reward was already collected.",cooldown:"This contract returns on the next game day.",prerequisite:"The contract requirements are not met yet."};
 return defenseText(r.message,en[r.code]||r.message);
}
function missionRewardText(r){
 const labels={wood:["خشب","wood"],scrap:["خردة","scrap"],stone:["حجر","stone"],med:["إسعاف","medkits"],coins:["عملة","coins"]};
 return Object.entries(r).filter(([k])=>k!=="coins"||COINS).map(([k,v])=>"+ "+v+" "+defenseText(...labels[k])).join(" · ");
}
function houseContractCopy(id){
 if(!housesOnly())return null;
 if(id==="contract-cache")return {title:defenseText("صناديق البيوت","House supplies"),brief:defenseText("ادخل البيوت، اقترب من صندوق مؤن واضغط «اجمع المؤن» حتى يفرغ.","Enter a building, approach a crate, and press Collect supplies until it is empty.")};
 if(id==="contract-forage")return {title:defenseText("مؤن البيوت","Indoor salvage"),brief:defenseText("ادخل البيوت واجمع القماش أو الأعشاب أو القطع من صناديق المؤن.","Enter houses and collect cloth, herbs, or parts from the supply crates.")};
 return null;
}
const missionStoryEnglish=Object.freeze({
 "orchard-note":["A Note in the Orchard","Recover the note with the orchard route and return to the mission board.","Search the leaning fence in the southern orchard."],
 "stone-reserve":["Wall Reserves","Mine fresh stone for shelter repairs. Stone gathered before accepting does not count.","Mine 24 stone from rocks."],
 "ridge-marker":["Eyes on the Ridge","Check the approach, then examine the trail marker.","Reach the lower ridge path.","Inspect the marked stone behind the slope."],
 "camp-watch":["Gate Watch","Hold the shelter until dawn and report back.","Survive one night and stay near the shelter for at least 55% of it."],
 "depot-ledger":["The Shipping Ledger","The ledger tracks undelivered parcels. Look behind the freight depot.","Reach the east loading road.","Search the loading corner for the ledger."],
 "relay-road":["The Broken Wire","Cross the marsh and record the marked pole number near the relay station.","Reach the marsh bridge entrance.","Inspect the wire pole behind the relay station."],
 "road-supplies":["Supplies for Travellers","Find firewood and secure the cedar clearing. No supplies will be taken from your bag.","Cut trees to gather 28 new wood.","Inspect the woodpile in the cedar clearing.","Survive one night and stay near the shelter for at least 65% of it."],
 "reed-missing-ferrier":["The Missing Ferrier","Find Salma at Reed Dock and report back. There is no deadline.","Follow the path to the entrance to Reed Dock.","Talk to Salma at Reed Dock."]
});
const missionContractEnglish=Object.freeze({
 wood:"Firewood for the Shelter",stone:"Stone Delivery",construction:"Shelter Construction",upgrade:"Facility Upgrade",repair:"Repairs",reinforce:"Reinforce the Walls",craft:"Workshop Duty",recycler:"Recycler Supplies",mill:"Sawmill Supplies",treatment:"Field Treatment",water:"Water the Fields",harvest:"Fresh Harvest",kitchen:"Kitchen Supplies",meal:"A Meal for the Road",crew:"Crew Duty",scout:"The Scout Returns",explore:"New Horizons",cache:"Roadside Crates",forage:"Wild Supplies",hunt:"Clear the Roads",tower:"Tower Watch",guard:"Hold Until Dawn"
});
const missionContractActions=Object.freeze({
 wood:["اقترب من شجرة قابلة للقطع واضغط «قطع الشجرة».","Approach a cuttable tree and press Chop tree."],
 stone:["اقترب من صخرة واضغط «استخراج الحجر».","Approach a rock and press Mine stone."],
 construction:["ابنِ قطعة سور أو أكمل بناء منشأة أو ترقيتها. يبدأ الاحتساب عند اكتمال العمل.","Build a wall segment or finish a facility build/upgrade. Starting it does not count."],
 upgrade:["اقترب من المنشأة المحددة، افتح وظائفها واختر «ترقية». انتظر اكتمالها.","Approach the named facility, open its actions, and choose Upgrade. Wait for it to finish."],
 repair:["اقترب من سور أو مبنى متضرر واضغط «إصلاح».","Approach a damaged wall or building and press Repair."],
 reinforce:["اقترب من قطعة سور غير مدعّمة واضغط «تدعيم بالحجر».","Approach an unreinforced wall segment and press Reinforce with stone."],
 craft:["افتح ورشة العمل، واختر وصفة واضغط «نفّذ الوصفة».","Open the workbench, choose a recipe, and press Craft."],
 recycler:["افتح ورشة التدوير واضغط «استلم الدفعة» عندما تصبح جاهزة.","Open the recycler and press Collect batch when it is ready."],
 mill:["افتح المنشرة واضغط «استلم الدفعة» عندما تصبح جاهزة.","Open the sawmill and press Collect batch when it is ready."],
 treatment:["استخدم زر العلاج بحقيبة إسعاف عندما تكون صحتك أقل من الحد الأقصى.","Press Heal with a medkit when your health is below maximum."],
 water:["افتح حقول الملجأ واسقِ حقلًا مزروعًا وجافًا.","Open the shelter fields and water a planted, dry plot."],
 harvest:["افتح حقول الملجأ واحصد محصولًا مكتمل النمو.","Open the shelter fields and harvest a fully grown crop."],
 kitchen:["افتح المطعم واختر وصفة لديك مكوّناتها واضغط «اطبخ».","Open the restaurant, choose a recipe you have ingredients for, and cook it."],
 meal:["افتح الحقيبة أو قائمة الطعام وتناول وجبة مطبوخة عندما تنقص طاقتك.","Open the bag or food menu and eat a cooked meal while below full energy."],
 crew:["افتح فريق الملجأ واستلم مستحقات عضو عندما تصبح جاهزة.","Open Shelter Crew and collect a member’s payout when ready."],
 scout:["أرسل الكشّاف في رحلة، ثم استلم مؤنها عند عودته.","Send the scout on a trip and collect the supplies when he returns."],
 explore:["افتح الخريطة واتجه إلى منطقة لم تزرها بعد حتى يُسجَّل اكتشافها.","Open the map and enter a location you have not visited yet until discovery is recorded."],
 cache:["اقترب من صندوق مؤن على الخريطة وافتحه.","Approach and open a supply crate on the map."],
 forage:["اجمع الموارد التي تلتقطها أثناء استكشاف المنطقة.","Collect supplies while exploring outside the shelter."],
 hunt:["اهزم الزومبي بعد قبول المهمة ليُحتسبوا.","Defeat zombies after accepting the mission."],
 tower:["اصعد إلى برج مراقبة وصوّب نحو الزومبي حتى تسجّل إصابات.","Climb a watchtower and land shots on zombies."],
 guard:["ابقَ قرب الملجأ بالنسبة المطلوبة واصمد حتى الفجر. تُحسب النوبات الناجحة فقط.","Stay near the shelter for the required portion and survive until dawn. Only successful nights count."]
});
const missionMetric=step=>step?.type==="gather"||step?.total>1;
const missionEsc=value=>consoleEscape(value);
const missionTitle=m=>houseContractCopy(m.id)?.title??defenseText(m.title,missionStoryEnglish[m.id]?.[0]??missionContractEnglish[m.id.slice(9)]??worldText(m.title));
const missionBrief=m=>houseContractCopy(m.id)?.brief??(m.contract?defenseText(...(missionContractActions[m.id.slice(9)]??[m.brief,worldText(m.brief)])):defenseText(m.brief,missionStoryEnglish[m.id]?.[1]??worldText(m.brief)));
const missionBoardDistance=c=>Math.max(0,Math.ceil(Math.hypot(c.position.x-MISSIONS.camp.x,c.position.y-MISSIONS.camp.y)-MISSIONS.camp.r));
function missionNear(target,c){return !!target&&Math.hypot(c.position.x-target.x,c.position.y-target.y)<=target.r;}
function missionStepCopy(m,c){
 if(m.status==="ready")return c.day?
  missionNear(MISSIONS.camp,c)?defenseText("اضغط «استلم المكافأة» لتسليم المهمة.","Press Claim reward to turn in the mission."):defenseText("عُد إلى لوحة المهمات في الملجأ واتّبع السهم حتى يظهر زر «استلم المكافأة».","Follow the arrow to the shelter board until Claim reward is available."):
  defenseText("الهدف مكتمل. عُد إلى الملجأ وانتظر الصباح لتستلم المكافأة.","Objective complete. Return to the shelter and wait until daylight to claim.");
 if(!m.step)return missionBrief(m);
 if(m.contract)return missionBrief(m);
 return defenseText(m.step.label,missionStoryEnglish[m.id]?.[2+m.steps.indexOf(m.step)]??worldText(m.step.label));
}
function missionUnlockCopy(q,rows){
 const missing=q.requires.map(id=>rows.find(r=>r.id===id)).filter(r=>r&&r.status!=="claimed");
 if(missing.length)return defenseText("أنهِ واستلم مكافأة: ","Finish and claim the reward for: ")+missing.map(missionTitle).join(defenseText("، ",", "));
 const b=q.block;if(!b)return defenseText("تحقّق من المرحلة السابقة.","Check the previous stage.");
 const f=b.facility&&buildings.find(r=>r.id===b.facility);
 if(f){
  const n=worldText(f.name);
  if(level(f.id)>0&&!allowedFacility(f.id))return defenseText("أصلح المنشأة: ","Repair the facility: ")+n;
  const ring=expansionPlots[f.id]?.ring,need=requiredLevel(f);
  return defenseText("ابنِ المنشأة: ","Build the facility: ")+n+
   (account()<need?defenseText(" · مستوى الحساب المطلوب: "," · Required account level: ")+need:"")+
   (ring&&!ringFinished(ring)?defenseText(" · أكمل السور رقم "," · Finish wall ring ")+(ring+1):"");
 }
 const en={wood:"Find a cuttable tree; some regrow over time.",stone:"Find a mineable rock; some regenerate over time.",construction:"Find an unbuilt wall foundation or an eligible building.",repair:"Requires a damaged, repairable wall or building.",reinforce:"Build an unreinforced wall segment first.",discover:"No undiscovered regions remain.",cache:"Find an unopened supply crate.",forage:"Find uncollected supplies.",facilityChoice:"Raise your account level or unlock a building with an available upgrade.",farm:"Complete the third wall ring and build the restaurant to open the fields.",crew:"Recruit at least one survivor in the Shelter Crew menu.",scout:"Recruit Younes, the scout, in the Shelter Crew menu.",tower:"Build or repair a watchtower."};
 if(housesOnly()&&b.key==="cache")return defenseText("يلزم صندوق مؤن غير فارغ في أحد البيوت.","Requires a non-empty supply crate inside a building.");
 if(housesOnly()&&b.key==="forage")return defenseText("يلزم صندوق بيت فيه قماش أو أعشاب أو قطع.","Requires an indoor crate containing cloth, herbs, or parts.");
 return defenseText(b.label,en[b.key]??worldText(b.label));
}
function showMissions(tab=game?.missionTab||(save.missions?.active?.id?.startsWith("contract-")?"contracts":"original")){
 if(!missionsAllowed()||!game.paused)return;
 const g=game;
 g.missionTab=tab==="original"?"original":"contracts";
 const c=missionCtx(true);missionResult(MISSIONS.tick(save.missions,c));
 const active=missionActive(),rows=MISSIONS.list(save.missions,c,{includeContracts:true});
 const near=target=>missionNear(target,c);
 const local=near(MISSIONS.camp),contracts=g.missionTab==="contracts",day=c.day;
 const a=(id,ar,en,disabled=false,primary=false)=>`<button type="button" class="${primary?"primary":"secondary"}" id="${id}"${disabled?" disabled":""}>${defenseText(ar,en)}</button>`;
 const st={locked:["مغلقة","Locked"],available:["متاحة","Available"],active:["جارية","In progress"],ready:["جاهزة للتسليم","Ready to turn in"],claimed:["مُنجزة","Completed"],failed:["متاحة للإعادة","Retry available"],cooldown:["أُنجز اليوم","Completed today"]};
 const recommended=!contracts?missionOffer(g,{panel:true}):null;
 const visible=rows.filter(q=>!!q.contract===contracts);
 const priority=q=>q.id===recommended?.id?0:["available","failed"].includes(q.status)?1:q.status==="locked"?3:2;
 visible.sort((u,v)=>priority(u)-priority(v));
 const catalog=visible.map(q=>{
  const next=q.id===recommended?.id, facility=q.facilityName||(q.targetFacility?missionFacilityName(q.targetFacility):"");
  const share=q.steps[0]?.minCampShare||0;
  const accept=["available","failed"].includes(q.status)&&!active;
  return `<article class="mission-contract${next?" mission-recommended":""}" data-mission-state="${q.status}">
   <header><b>${missionEsc(missionTitle(q))}</b><small>${next?defenseText("ابدأ هنا","Start here"):defenseText(...st[q.status])}</small></header>
   <p>${missionEsc(missionBrief(q))}</p>
   ${q.contract?`<small>${defenseText("الهدف","Target")}: <bdi>${q.goal}</bdi>${share?" · "+defenseText("قرب الملجأ","Time near shelter")+" "+Math.round(share*100)+"%":""}</small>`:""}
   ${facility?`<small>${defenseText("المنشأة المطلوبة","Required facility")}: ${missionEsc(worldText(facility))}</small>`:""}
   <small>${defenseText("المكافأة","Reward")}: ${missionRewardText(q.reward)}${q.timeLimit?" · "+defenseText("مهلة التسليم","Turn-in deadline")+" "+fmt(q.timeLimit):""}</small>
   ${q.status==="locked"?`<p class="mission-unlock">${missionEsc(missionUnlockCopy(q,rows))}</p>`:""}
   ${q.status==="cooldown"?`<p class="mission-unlock">${defenseText("يعود في اليوم","Returns on game day")} <bdi>${q.cooldown}</bdi></p>`:""}
   ${accept?a("accept-"+q.id,q.status==="failed"?"إعادة المحاولة":"قبول المهمة",q.status==="failed"?"Retry":"Accept mission",!local||!day,next):""}
  </article>`;
 }).join("");
 const speaker=active?.step?.speaker&&near(active.target)&&day;
 const receipt=g.missionReceipt;
 const notice=receipt?`<aside class="mission-receipt" role="status" tabindex="-1"><strong>✓ ${defenseText("تم استلام المكافأة","Reward collected")}</strong> · ${missionEsc(receipt.title)}<p>${missionRewardText(receipt.reward)}</p>${receipt.unlock.length?`<small>${defenseText("فُتحت الآن","Now unlocked")}: ${missionEsc(receipt.unlock.join(defenseText("، ",", ")))}</small>`:""}</aside>`:"";
 const ready=active?.status==="ready",search=active?.step?.type==="search",visit=active?.step?.type==="visit";
 const label=active?.step?(active.contract||missionMetric(active.step)?`${active.progress} / ${active.total}`:`${active.steps.indexOf(active.step)+1} / ${active.steps.length}`):"";
 const activeShare=active?.step?.minCampShare||0;
 const guide=active?missionStepCopy(active,c):"";
 const stageHint=ready?"":search?(day?
  near(active.target)?defenseText("أنت في المكان المطلوب. اضغط الزر أدناه.","You are in the right spot. Press the button below."):
  defenseText("اتبع السهم الذهبي حتى تصل إلى العلامة، ثم اضغط زر الفحص أو التحدث.","Follow the gold arrow to the marker, then use Inspect or Talk."):
  defenseText("الفحص والتحدث نهارًا فقط.","Inspecting and talking require daylight.")):
  visit?defenseText("اتبع السهم. تُحسب الخطوة تلقائيًا عند وصولك إلى المنطقة نهارًا.","Follow the arrow. This step registers automatically when you reach the area in daylight."):"";
 const state=active?`<section class="mission-current">
  <header><h3>${missionEsc(missionTitle(active))}</h3><span>${defenseText(...st[active.status])}</span></header>
  <div id="missionNextAction" tabindex="-1"><b>${defenseText("خطوتك الآن","Next action")}</b>
  <p>${missionEsc(guide)}${label?" · <bdi>"+label+"</bdi>":""}</p></div>
  ${stageHint?`<p>${stageHint}</p>`:""}
  ${activeShare?`<p>${defenseText("الحد الأدنى قرب الملجأ","Minimum time near shelter")}: ${Math.round(activeShare*100)}%</p>`:""}
  ${speaker?`<div class="story-clue"><b>${defenseText(active.step.speaker,"Salma")}</b><p>${missionEsc(defenseText(active.step.line,"I’m fine. My oar broke, so I walked back to the dock. Tell the shelter I’ll return along the reed path today."))}</p></div>`:""}
  ${active.targetFacility?`<p>${defenseText("المنشأة المطلوبة","Required facility")}: ${missionEsc(worldText(missionFacilityName(active.targetFacility)))}</p>`:""}
  ${active.remaining!==null?`<p>${defenseText("الوقت المتبقي حتى التسليم","Time left to turn in")}: <bdi>${fmt(Math.ceil(active.remaining))}</bdi> · ${defenseText("يتوقف في القوائم","Pauses in menus")}</p>`:""}
  <div class="building-actions">
  ${ready?a("missionClaim","استلم المكافأة","Claim reward",!local||!day,true):search?a("missionSearch",speaker?"أكمِل الحديث":"افحص الموقع",speaker?"Finish talking":"Inspect site",!near(active.target)||!day,true):""}
  ${active.target&&(!ready||!local)?a("missionTrack",ready?"اتبع السهم إلى لوحة الملجأ":"اتبع سهم المهمة",ready?"Track the shelter board":"Track objective"):""}
  ${a("missionAbandon","إلغاء المهمة","Drop mission")}</div>
  <div id="missionAbandonAsk" hidden><p>${defenseText("إلغاء المهمة يمسح تقدّمها الحالي فقط. هل تريد الإلغاء؟","Dropping this mission resets only its current progress. Drop it?")}</p>
  ${a("missionAbandonYes","نعم، ألغِها","Yes, drop mission")}${a("missionAbandonNo","احتفظ بالمهمة","Keep mission")}</div></section>`:"";
 const guideCard=!active?`<section class="mission-start-guide"><h3 id="missionNextAction" tabindex="-1">${defenseText("كيف تبدأ؟","How to start")}</h3>
  <p>${defenseText("١. اقبل مهمة من لوحة الملجأ نهارًا. ٢. نفّذ الهدف الظاهر فوق القائمة. ٣. ارجع نهارًا واضغط «استلم المكافأة» لتُفتح المهام التالية.","1. Accept a mission at the shelter board in daylight. 2. Follow the objective shown above the list. 3. Return in daylight and claim the reward to unlock follow-up missions.")}</p>
  ${!local?`<p>${defenseText("أنت خارج نطاق اللوحة بـ ","You are outside the board’s range by ")}<bdi>${missionBoardDistance(c)}</bdi> ${defenseText("خطوة.","steps.")}</p>${a("offerReturn","وجّهني إلى لوحة المهمات","Guide me to the mission board")}`:""}
  ${!day?`<p>${defenseText("الآن ليل. عد عند الفجر للقبول أو التسليم.","It’s night. Return at dawn to accept or turn in a mission.")}</p>`:""}
 </section>`:"";
 showModal(`<div class="building-panel facility-sheet mission-sheet" data-no-i18n dir="${defenseText("rtl","ltr")}">
  <header class="facility-header"><div><h2 class="facility-title" id="missionHeading">${glyph("book")} ${defenseText("المهام","Missions")}</h2><p>${local&&day?defenseText("أنت عند لوحة الملجأ · النهار","At the shelter board · Daylight"):day?defenseText("أنت بعيد عن لوحة الملجأ","Away from the shelter board"):defenseText("ليل · القبول والتسليم عند الفجر","Night · Accept and turn in at dawn")}</p></div></header>
  <div class="bag-body mission-body" id="missionBody" role="region" aria-label="${defenseText("قائمة المهام","Mission list")}" tabindex="0">${notice}${state}${guideCard}
   <nav class="expedition-tabs" aria-label="${defenseText("أنواع المهام","Mission types")}">
   <button type="button" class="secondary" id="mission-original" aria-pressed="${!contracts}">${defenseText("مهام الملجأ","Shelter missions")}</button>
   <button type="button" class="secondary" id="mission-contracts" aria-pressed="${contracts}">${defenseText("تكليفات يومية","Daily contracts")}</button>
   ${rebuildAllowed()?a("missionRebuild","لوحة الإعمار","Reconstruction board"):""}</nav>
   ${contracts?`<p>${defenseText("يعود التكليف في اليوم التالي لاستلام مكافأته. يُحسب فقط ما تنجزه بعد القبول.","A contract returns on the day after you claim it. Only actions after accepting count.")}</p>`:""}
   <div class="mission-catalog">${catalog}</div></div>
  <footer class="facility-footer"><div class="building-actions">${sheetScrollControls("missionBody")}${a("missionClose","متابعة اللعب","Resume",false,true)}</div></footer></div>`);
 attachPanelListScroll($("missionBody"));
 const bind=(id,fn)=>{const b=$(id);if(b)b.onclick=()=>{if(game===g&&g.paused&&$(id)===b&&!b.disabled)fn();};};
 const track=board=>{if(board)save.waypoint="mission-camp";else delete save.waypoint;window.LastShelterPlayHud?.reset?.();persist();resumeGame();};
 const focusNext=()=>$("missionNextAction")?.focus?.();
 bind("missionClose",resumeGame);
 bind("offerReturn",()=>track(true));
 bind("missionRebuild",()=>showRebuild("missions"));
 for(const mode of ["contracts","original"])bind("mission-"+mode,()=>{showMissions(mode);$("mission-"+mode)?.focus?.();});
 for(const q of visible)bind("accept-"+q.id,()=>{
  if(missionResult(MISSIONS.accept(save.missions,q.id,missionCtx(true)),{explain:true})){
   delete save.waypoint;delete g.missionReceipt;playSfx("eventMissionStart",{gain:.62});persist();
  }
  showMissions();focusNext();
 });
 if(!active)return;
 bind("missionTrack",()=>track(ready));
 bind("missionClaim",()=>{
  const result=MISSIONS.claim(save.missions,missionCtx());
  if(missionResult(result,{explain:true})&&result.reward){
   // The mission engine seals and commits claims once; this receipt is display-only, never a second award.
   const before=new Set(rows.filter(r=>!r.contract&&r.status==="locked").map(r=>r.id));
   const unlock=active.contract?[]:MISSIONS.list(save.missions,missionCtx()).filter(r=>r.status==="available"&&before.has(r.id)).map(missionTitle);
   g.missionReceipt={title:missionTitle(active),reward:result.reward,unlock};
   if(save.waypoint==="mission-camp"){delete save.waypoint;persist();}
  }
  showMissions();
  ($("missionBody")?.querySelector?.(".mission-receipt")??$("missionNextAction"))?.focus?.();
 });
 bind("missionSearch",()=>{missionResult(MISSIONS.advance(save.missions,{type:"search"},missionCtx()),{explain:true});showMissions();focusNext();});
 bind("missionAbandon",()=>{$("missionAbandonAsk").hidden=false;$("missionAbandonNo").focus();});
 bind("missionAbandonNo",()=>{$("missionAbandonAsk").hidden=true;$("missionAbandon").focus();});
 bind("missionAbandonYes",()=>{missionResult(MISSIONS.abandon(save.missions,missionCtx()),{explain:true});if(save.waypoint==="mission-camp"){delete save.waypoint;persist();}showMissions();focusNext();});
}
function cycleHelp(){
 if(!CYCLE||!game||game.lab||game.buildTrial||!freezeForPanel())return;
 const c=save.calendar,night=game.phase==="night",raid=game.horde;
 const elapsed=raid?Math.max(0,game.elapsed-(raid.contactAt??game.elapsed)):game.elapsed;
 const remaining=night?nightDuration()-elapsed:CYCLE.DAY_SECONDS-c.elapsed;
 const combatLine=raid?(Number.isFinite(raid.contactAt)?defenseText("القتال المتبقي: ","Defense time left: ")+fmt(Math.max(0,Math.ceil(remaining))):
  defenseText("القطيع قادم من الجنوب. يبدأ العدّ عند أول اصطدام.","The horde approaches from the south. The clock starts on first contact.")):null;
 showModal(`<div class="building-panel"><h2>ساعة الملجأ</h2><p>${combatLine??`اليوم ${c.day} · <bdi>${CYCLE.clock(c,game.phase,game.elapsed,nightDuration())}</bdi> · ${night?"الفجر":"الظلام"} بعد <bdi>${fmt(Math.max(0,Math.ceil(remaining)))}</bdi>`}</p>
 <p>يحلّ الظلام تلقائيًا عند 20:00 حتى لو كنت بعيدًا. الساعة تتوقف في القوائم وعند إغلاق اللعبة. يبدأ الحصار خارج السور؛ أغلق البوابة وأصلح الثغرات قبل الغروب.</p>
 ${save.lastRaid?raidSummary(save.lastRaid):""}
 <div class="building-actions"><button class="secondary" id="clockHome">وجّهني إلى الملجأ</button><button class="primary" id="clockClose">متابعة اللعب</button></div></div>`);
 $("clockHome").onclick=()=>{save.waypoint="base";persist();resumeGame();};$("clockClose").onclick=resumeGame;
}
function currentWaypoint(){
 if(save.waypoint==="defense-prep"){
  const u=defenseTarget();
  if(gateSupplyKind(u?.defenseId)){
   const prior=validatedGateSupply(game,u,save.gateSupply);
   if(!prior||prior.phase==="craft")return gateSupplyBench()||u;
  }
  return u;
 }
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
 if(RAIL&&save.waypoint===RAIL.town.id){
  const stage=RAIL.survey(save.railSurvey).stage;
  const r=stage<4?RAIL.rooms[[2,0,1,2][stage]]:RAIL.address(["morrow-station","morrow-parcels","morrow-telegraph","morrow-station","morrow-station"][stage-4]);
  const i=RAIL.rooms.indexOf(r);
  return {id:RAIL.town.id,x:r.x,y:r.y+25,name:defenseText(r.ar??["الكوخ","متجر المؤن","مكتب الإشارات"][i],r.en??["Keeper’s cottage","Supply store","Signal office"][i])};
 }
 const eastTown=EAST?.town(save.waypoint);
 if(eastTown){
  const step=eastTown.exploration.steps[EAST.progress(save.eastSurveys,eastTown.id)],loc=step&&EAST.address(step.buildingId);
  if(loc)return {id:eastTown.id,x:loc.x,y:loc.y+25,name:defenseText(loc.ar,loc.en)};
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
function waypointText(p){
 const target=currentWaypoint();if(!target)return "";
 const dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy);
 const name=target.name;
 if(target.id.startsWith("story-")&&STORY.near(storyData(),p))return "وصلت إلى "+name+" · افتح الدفتر";
 if(d<48)return `وصلت إلى ${name}`;
 return `${name} · ${bearings[(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8]} · ${Math.round(d)} خطوة`;
}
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
const isDigResourceProp=id=>typeof id==="string"&&/oak|palm|pine|bush|berries|stump|branch|rock|stones|stonePair|^log$|^ridge$/i.test(id);
function groundPropHitboxes(row){
 const boxes=landmarkHitboxes(row);
 return isDigResourceProp(row[0])?boxes.map(b=>({...b,digResource:row})):boxes;
}
const landmarkSolids=[...propOrder.flatMap(groundPropHitboxes),...newProps.flatMap(groundPropHitboxes),...(WORLD?.solids||[])];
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
function trenchPropBlocked(row){
 if(!DEFENSE||!game||!save.defensePrep?.step||!isDigResourceProp(row?.[0]))return false;
 const [id,x,y,w]=row,h=landmarkHeight(row)||w*.7;
 if(trenchResourceBlocked({x,y},14))return true;
 if(!/oak|palm|pine|bush|berries/i.test(id))return false;
 // A tall prop whose canopy hangs over the trench is also cleared.
 return [.38,.68].some(frac=>[-.17,0,.17].some(dx=>{
  return trenchResourceBlocked({x:x+w*dx,y:y-h*frac},9);
 }));
}
function drawLandmark(row,cam,vw,vh){
 if(trenchPropBlocked(row))return;
 const [id,x,y,w]=row,r=landmarkArtMap[id];
 if(r&&!game?.fogRescue&&WORLD_LIFE?.tree(ctx,row,cam,vw,vh,w*r[3]/r[2]))return;
 if(LAND?.drawBroadleaf?.(ctx,row,cam,vw,vh)||LAND?.drawBerry?.(ctx,row,cam,vw,vh)||LAND?.drawMossRock?.(ctx,row,cam,vw,vh))return;
 if(!r||!landmarkArt.complete||!landmarkArt.naturalWidth)return;
 const h=w*r[3]/r[2];
 if(x+w/2<cam.x||x-w/2>cam.x+vw||y<cam.y||y-h>cam.y+vh)return;
 ctx.drawImage(landmarkArt,...r,x-w/2,y-h,w,h);
}
function drawRockStanding(r,cam,vw,vh){
 if(!sourceResourceMode(game)&&ROCK_LOOT_ART?.ready&&["rock0","rock1","rock3"].includes(r.id))drawGroundLoot(ROCK_LOOT_ART,r.x,r.y+8,r.w);
 else drawLandmark([r.art,r.x,r.y+8,r.w],cam,vw,vh);
}
function drawRock(r,cam,vw,vh){
 const j=game.work,art=originalRockImpact();
 const strike=!r.cut&&j?.target.id===r.id&&!j.walk?j.pickHit:null;
 const lastPortion=!sourceResourceMode(game)||!fieldBagHere()||fieldFree()>=(r.harvestLeft??STONE_PER_ROCK+(perks("scavenger").mineStone||0));
 const fx=r.breakFx||(strike?.final&&lastPortion?strike:null);
 if(fx&&art){
  if(r.x<cam.x-85||r.x>cam.x+vw+85||r.y<cam.y-85||r.y>cam.y+vh+85)return;
  const t=fx.elapsed??Math.max(0,j.time-fx.at),fade=Math.min(1,t/.23);
  if(fade<1){
   ctx.save();ctx.globalAlpha=1-fade;
   ctx.translate(r.x+fx.side*fade*2,r.y+8);ctx.scale(1-fade*.11,1-fade*.32);ctx.translate(-r.x,-r.y-8);
   drawRockStanding(r,cam,vw,vh);ctx.restore();
  }
  ctx.save();ctx.globalAlpha=fade;
  drawLandmark(["stones",r.x,r.y+8,r.w*.46],cam,vw,vh);
  ctx.restore();
  art.paint(ctx,fx,t,true);
  return;
 }
 if(r.cut)drawLandmark(["stones",r.x,r.y+8,r.w*.46],cam,vw,vh);
 else drawRockStanding(r,cam,vw,vh);
 if(j?.pickCycle){
  if(strike)art?.paint(ctx,strike,j.time-strike.at);
  return;
 }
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
 const active=activeTimedBuild(game,f.id);
 const building=!!active||!!job&&job.time/job.duration>=PLAN_PHASE;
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
 if(active){const t=logisticsText(LOGISTICS.remaining(active));ctx.font="bold 11px sans-serif";ctx.textAlign="center";ctx.fillStyle="#f8d683";ctx.fillText(t,f.x,f.y-f.hh-6);}
 ctx.restore();
}
// The resource plates float over the arena. Move their overlapping labels into
// the visible area without changing building positions or camera movement.
let facilityLabelHud=[];
function resourceLabelObstacles(cam,scale){
 if(!canvas.getBoundingClientRect||!document.querySelectorAll)return [];
 const frame=canvas.getBoundingClientRect(),portrait=matchMedia("(orientation: portrait)").matches;
 const sx=canvas.clientWidth/Math.max(1,portrait?frame.height:frame.width)/scale;
 const sy=canvas.clientHeight/Math.max(1,portrait?frame.width:frame.height)/scale;
 const rectangles=[];
 for(const el of document.querySelectorAll("#topSupplyDock .quick-resources,.game-footer .quick-resources,#survivorDock")){
  const r=el.getBoundingClientRect();
  if(!r.width||!r.height||getComputedStyle(el).visibility==="hidden")continue;
  const left=portrait?r.top-frame.top:r.left-frame.left;
  const right=portrait?r.bottom-frame.top:r.right-frame.left;
  const top=portrait?frame.right-r.right:r.top-frame.top;
  const bottom=portrait?frame.right-r.left:r.bottom-frame.top;
  rectangles.push({left:cam.x+left*sx,right:cam.x+right*sx,top:cam.y+top*sy,bottom:cam.y+bottom*sy,upper:top+bottom<(portrait?frame.width:frame.height)});
 }
 return rectangles;
}
function safeFacilityLabelY(x,y,halfWidth,obstacles){
 for(const r of obstacles){
  if(x+halfWidth<=r.left||x-halfWidth>=r.right||y+16<=r.top||y-16>=r.bottom)continue;
  y=r.upper?r.bottom+20:r.top-20;
 }
 return y;
}
function drawFacilityLabel(f,l,next,j,y){
 if(game?.photoStudio?.clean)return;
 ctx.textAlign="center";ctx.font="bold 11px sans-serif";ctx.lineJoin="round";ctx.lineWidth=3;
 const name=worldText(f.name);
 y=safeFacilityLabelY(f.x,y,Math.max(j?21:12,(ctx.measureText?.(name)?.width??name.length*6)/2+2),facilityLabelHud);
 ctx.strokeStyle="#202622";ctx.strokeText(name,f.x,y-3);ctx.fillStyle="#eff5d9";ctx.fillText(name,f.x,y-3);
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
  if(PLACE_ART&&!game.fogRescue&&!COMBAT_TOWERS.includes(f.id))PLACE_ART.shade(ctx,a.img,x,b.y,b.w,b.h);
  else ctx.drawImage(a.img,x,b.y,b.w,b.h);
  if(f.id==="workshop"&&fraction===1&&!sourceResourceMode(game)){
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
 const timed=activeTimedBuild(game,f.id);
 if(timed){ctx.font="bold 11px sans-serif";ctx.textAlign="center";ctx.fillStyle="#efcc7d";ctx.fillText(logisticsText(LOGISTICS.remaining(timed)),f.x,baseY+14);}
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
  const easternDay=!PI_MODE&&document.body?.dataset?.originalAudit==="2"&&!g.buildTrial&&!g.fogRescue&&!g.doorTrial&&
   FRONT?.eastMainland&&px>FRONT.legacyWidth+350;
  const crafted=PLACE_ART&&!g.fogRescue&&(WORLD_LIFE?.strength?.(px,py,Math.hypot(vw,vh)*.55)??0)>.99;
  if(easternDay){
   // Let native flower/road color show through inland daylight. The night,
   // dusk, rescue haze, and fog on the actual world boundary are unchanged.
   light.addColorStop(0,"#e8bd6509");light.addColorStop(.68,"#6751340a");light.addColorStop(1,"#28241f2c");
  }else if(crafted){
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
function harvestTreeLayers(g,cam,vw,vh){
 const active=g.work?.target,working=active?.kind==="tree"&&!g.work.walk;
 return (g.trees||[]).filter(t=>!t.cut&&t.x+65>=cam.x&&t.x-65<=cam.x+vw&&t.y+16>=cam.y&&t.y-126<=cam.y+vh&&
  !trenchTreeBlocked(t,g)).map(t=>({kind:"harvest-tree",t,y:working&&active.id===t.id?g.player.y-.1:t.y+2}));
}
function drawWorldCharacters(g,cam,vw,vh){
 if(!g.lab)LAND?.prefetch(cam,vw,vh);
 const gateSupport=hordeGateTeam(g)?.posts||[];
 const care=g.lab?null:visibleMedicTreatment(g),playerLayer=care?{kind:"paired-care",y:Math.max(care.medic.y,g.player.y)}:g.player;
 const scenery=g.lab?g.lab.obstacles.map((b,i)=>({kind:"lab-obstacle",y:b.y+b.hh,b,i})):[
  ...shelterWallLayers(g,cam,vw,vh),
  ...harvestTreeLayers(g,cam,vw,vh),
  ...facilities().map(f=>({kind:"facility",y:f.y+f.hh+2,f})),
  ...(g.fogGuest?[{kind:"crew",y:g.fogGuest.y,p:g.fogGuest}]:[]),
  ...Object.values(g.crewActors||{}).filter(p=>!p.away&&!(g.fogGuest&&p.id==="scout")&&p!==care?.medic&&!gateSupport.some(a=>a.id===p.id)).map(p=>({kind:"crew",y:p.y,p})),
  ...gateSupport.map(p=>({kind:"horde-gate-crew",y:p.y,p})),
  ...newProps.concat(LAND?.townPlants||[],LAND?.cityPlants||[],LAND?.industrialPlants||[],RIVER?.props||[],PONDS?.props||[],FRONT?.visible("props",cam.x,cam.y,vw,vh,PONDS&&cam.x+vw>6550&&cam.x<8720&&cam.y+vh>4020&&cam.y<6790?615:RIVER&&cam.x+vw>22400&&cam.x<25800&&cam.y+vh>2370&&cam.y<5070?660:cam.x+vw>29400&&cam.x<33600&&cam.y+vh>11100&&cam.y<14000?835:cam.x+vw>23100&&cam.x<27000&&cam.y+vh>4400&&cam.y<8500?790:cam.x+vw>38100&&cam.x<40700&&cam.y+vh>25000&&cam.y<27100?600:cam.x+vw>10200&&cam.x<13400&&cam.y+vh>4450&&cam.y<6900?785:cam.x+vw>3650&&cam.x<5450&&cam.y+vh>4700&&cam.y<6600?420:180)||[]).map(row=>LAND?.propMargin?.(row)||row).map(row=>RIVER?.margin?.(row)||row).map(row=>PONDS?.margin?.(row)||row).filter(row=>FORT?.clears(row)!==false&&LAND?.lakeSceneryClear?.(row)!==false&&MARSH?.allowProp(row)!==false&&LAND?.railSceneryClear?.(row)!==false).filter(([,x,y,w])=>x+w/2>=cam.x&&x-w/2<=cam.x+vw&&y>=cam.y&&y-w*1.6<=cam.y+vh).map(row=>({kind:"landmark",y:row[2],row})),
  ...(WORLD?.structures||[]).map(s=>({kind:"structure",y:s.y,s})),
  ...(huntEnabled(g)?[{kind:"hunt-cave",y:HUNT.den.y-14}]:[]),
  ...vehicleScenery(g),
  ...towLandmarksVisible(g,cam,vw,vh).map(s=>({kind:"frontier-sprite",y:s.y,s})),
  ...(LAND?.keepWallSprites?.(cam,vw,vh)||[]).map(s=>({kind:"keep-wall",y:s.y,s})),
  ...(LAND?.keepGuards||[]).filter(m=>m.x>cam.x-60&&m.x<cam.x+vw+60&&m.y>cam.y-20&&m.y<cam.y+vh+70)
   .map(m=>({kind:"keep-guard",y:m.y,m})),
  ...(REGIONS?.visible(cam,vw,vh)||[]).map(s=>({kind:"region-feature",y:s.y,s})),
  ...(!g.buildTrial?FORT?.visible(cam,vw,vh,g,performance.now())||[]:[])
 ];
 const towing=towEnabled(g)&&towTruck();
 if(towing?.attached){
  const w=towing.moved[towing.attached],d=w&&Math.hypot(w.x-towing.x,w.y-towing.y);
  if(d&&towing.x>cam.x-140&&towing.x<cam.x+vw+140&&towing.y>cam.y-140&&towing.y<cam.y+vh+140){
   const dx=(w.x-towing.x)/d,dy=(w.y-towing.y)/d;
   ctx.save();ctx.lineWidth=2.5;ctx.strokeStyle="#e0c18c";ctx.setLineDash([4,2]);ctx.beginPath();ctx.moveTo(towing.x+dx*27,towing.y+dy*14);ctx.lineTo(w.x-dx*24,w.y-dy*12);ctx.stroke();ctx.restore();
  }
 }
 const yard=towing&&g.towYard;
 if(yard&&Math.abs(yard.x-g.player.x)<520&&Math.abs(yard.y-g.player.y)<430){
  ctx.save();ctx.strokeStyle="#e5b761a8";ctx.lineWidth=2;ctx.setLineDash([7,6]);ctx.strokeRect(yard.x-49,yard.y-31,98,62);ctx.setLineDash([]);ctx.font="bold 12px system-ui";ctx.fillStyle="#ffe8af";ctx.textAlign="center";ctx.fillText(localizedUiText("ساحة الخردة","SCRAP YARD"),yard.x,yard.y-38);ctx.restore();
 }
 const fx=g.carFX;
 if(fx?.stage==="settle")scenery.push({kind:"car-boarding-walk",y:fx.actor.y,p:fx.actor});
 const boardPose=fx&&VL?.actorPose(fx);
 if(boardPose)scenery.push({kind:"car-boarding-pose",y:fx.car.y+23,p:boardPose});
 const now=performance.now(),art=typeof window!=="undefined"&&window.LastShelterZombieArt;
 const deer=g.lab?[]:(g.deer?.entities||[]).filter(z=>!z.unresolvedHome&&!z.inactive&&z.x>=cam.x-60&&z.x<=cam.x+vw+60&&z.y>=cam.y-22&&z.y<=cam.y+vh+78),bear=visibleBear(g);
 const wolves=g.phase==="day"?(g.wolves?.entities||[]):[];
 const roamerView={x:cam.x-54,y:cam.y-24,w:vw+108,h:vh+108};
 const roam=currentRemoteRoamers(g);
 const extra=g.lab||g.buildTrial||g.horde||!roam?[]:roam===g.nightPatrols?REMOTE_ROAMERS.nightQuery(roam,roamerView):REMOTE_ROAMERS.query(roam,roamerView);
 for(const z of [...g.zombies,...extra,...g.falls,...deer,...wolves,...(bear?[bear]:[]),...scenery,playerLayer].sort((a,b)=>a.y-b.y)){
  if(z.kind==="harvest-tree"){drawTree(z.t);continue;}
  if(z.kind==="shelter-gate-sill"){drawGateSill(z.b,z.r,now);continue;}
  if(z.kind==="shelter-wall"){drawShelterWall(z,cam,vw,vh,now);continue;}
  if(z.kind==="paired-care"){
   const a=care.medic,p=g.player;
   ctx.save();ctx.fillStyle="rgba(9,14,11,.30)";ctx.beginPath();
   ctx.ellipse(a.x+1,a.y+4,10,4.6,0,0,Math.PI*2);ctx.fill();ctx.beginPath();
   ctx.ellipse(p.x+1,p.y+4,10,4.6,0,0,Math.PI*2);ctx.fill();ctx.restore();
   if(!PI_MODE){
    drawCrewActor({...a,dx:p.x-a.x,dy:0,action:"work"},now);drawPlayer(p);
   }else if(!window.LastShelterSurvivorTeamArt.drawPair(ctx,a,p,care.elapsed,false)){drawCrewActor(a,now);drawPlayer(p);}
   continue;
  }
  if(z.fortdraw){FORT.draw(ctx,z,g,now);continue;}
  if(z.kind==="keep-wall"){LAND?.drawKeepWall?.(ctx,z.s);continue;}
  if(z.kind==="keep-guard"){
   const a=g.keepAlert,m=z.m,watch=a?.guard===m.id,p=g.player;
   const dx=watch?p.x-m.x:m.dx,dy=watch?p.y-m.y:m.dy;
   drawCrewActor({id:"guard",karima:false,x:m.x,y:m.y,dx,dy,action:a?.flash?.some(f=>f.id===m.id)?"work":"idle"},now);
   continue;
  }
  if(z.kind==="car-boarding-walk"){drawPlayer({...g.player,...z.p});continue;}
  if(z.kind==="car-boarding-pose"){
   const turn=window.LastShelterVehicleTurnArt,open=VL.doorAmount(fx);
   ctx.save();turn?.clipActor(ctx,fx.car,z.p.t);
   if(!vf()?.actor(ctx,z.p)&&z.p.t<.8)drawPlayer({...g.player,x:z.p.x,y:z.p.y,r:12,dirX:z.p.facing,dirY:0,visualGait:"idle"});
   ctx.restore();if(open>.004)turn?.door(ctx,fx.car,open,"flap");continue;
  }
  if(z.kind==="tow-wreck"||z.kind==="tow-truck"){
   if(z.x>cam.x-85&&z.x<cam.x+vw+85&&z.y>cam.y-60&&z.y<cam.y+vh+85)TOW.draw(ctx,z,z.kind==="tow-truck"?"truck":"wreck");
   continue;
  }
  if(z.kind==="vehicle"||z.kind==="vehicle-point"){
   if(z.x>cam.x-75&&z.x<cam.x+vw+75&&z.y>cam.y-35&&z.y<cam.y+vh+85){
    if(z.kind==="vehicle"){
     const turning=window.LastShelterVehicleTurnArt,car={...z.art,x:z.x,y:z.y,skin:"rust",wheelSP:fx?.car?.wheelSP||0,wheelDistance:fx?.car?.wheelDistance||0};
     turning?.prefetch("rust");
     turning?.paint(ctx,car,!!g.driving&&!g.towDriving&&fx?.speed>16,now);
     if(!z.art.owned){ctx.fillStyle="#4c392ab3";ctx.beginPath();ctx.ellipse(z.x+6,z.y+10,12,4,.12,0,Math.PI*2);ctx.fill();}
     const open=fx?VL.doorAmount(fx):0;
     if(open>.004)turning?.door(ctx,car,open,boardPose?"cabin":"both");
    }
    else CAR.drawPoint(ctx,z,z.id===CAR.DEPOT.id);
   }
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
  if(z.kind==="horde-gate-crew"){
   const p=z.p;
   if(p.x>=cam.x-48&&p.x<=cam.x+vw+48&&p.y>=cam.y-18&&p.y<=cam.y+vh+65)drawHordeGateActor(p,g,now);
   continue;
  }
  if(z.kind==="crew"){
   const p=z.p;
   if(p.x>=cam.x-48&&p.x<=cam.x+vw+48&&p.y>=cam.y-18&&p.y<=cam.y+vh+65){drawCrewActor(p,now);drawDefenseCarry(g,p);}
   continue;
  }
  if(z.kind==="facility"){
   const f=z.f,l=level(f.id),b=facilityBounds(f,l);
   if(f.x+b.w/2<cam.x||f.x-b.w/2>cam.x+vw||z.y<cam.y-24||b.y>cam.y+vh+50)continue;
   const obscures=!ORIGINAL_PLAYSTYLE&&!!l&&!care&&!g.towerRide&&!g.driving&&facilityOccludesPlayer(f,b,z.y,g.player);
   if(drawOpenHouse(g,"shelter",f.id,()=>drawFacility(f)))continue;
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
   if(drawOpenHouse(g,"map",z.s.id,()=>LAND.draw(ctx,z.s,null,g.fogRescue?null:WORLD_LIFE,g.fogRescue?null:PLACE_ART)))continue;
   const drawn=LAND.draw(ctx,z.s,g.player,g.fogRescue?null:WORLD_LIFE,g.fogRescue?null:PLACE_ART),cut=drawn&&LAND.roofClip?.(z.s,g.player);
   if(drawn&&g.doorTrial)DOOR.dock(ctx,g.doorTrial,z.s);
   if(!ORIGINAL_PLAYSTYLE&&cut&&!care&&!g.driving&&!g.towerRide){
    ctx.save();ctx.beginPath();ctx.rect(cut.x,cut.y,cut.w,cut.h);ctx.clip();
    ctx.globalAlpha*=.63;drawPlayer(g.player);ctx.restore();
   }
   continue;
  }
  if(z.kind==="structure"){WORLD.drawStructure(ctx,z.s,cam,vw,vh);continue;}
  if(z===g.player){if(!g.towerRide&&!g.driving&&!carTransition(g)&&!g.fortHidden&&!g.homeRoom){drawPlayer(homeActor(g));drawDefenseCarry(g,z);}continue}
  if(z.kind==="zombie-fall"){
   if(z.x>=cam.x-85&&z.x<=cam.x+vw+85&&z.y>=cam.y-45&&z.y<=cam.y+vh+60){
    const impact=originalAxeArt(),paint=()=>art?.drawFall(ctx,z);
    if(impact)impact.withReaction(ctx,z,now,paint);else paint();
   }
   continue;
  }
  if(z.kind==="wolf"){
   if(z.x>cam.x-55&&z.x<cam.x+vw+55&&z.y>cam.y-30&&z.y<cam.y+vh+65)g.wolves?.draw(ctx,z);
   continue;
  }
  if(z.kind==="deer"){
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
  if(z.trenchFall&&g.phase==="night"&&defenseEnabled(g)&&drawTrenchFallingZombie(g,z,art,now))continue;
  if(q&&!g.photoStudio?.clean)LEADERS.ring(ctx,z,q);
  const arriving=g.fogRescue&&Number.isFinite(z.fogArrival);
  if(arriving){ctx.save();ctx.globalAlpha*=Math.min(1,Math.max(.08,(g.fogRescue.total-z.fogArrival)/1.4));}
  const impact=originalAxeArt();
  if(impact)impact.withReaction(ctx,z,now,()=>art?.draw(ctx,z,{dx,dy,moving:z.isWalking!==false,attack:!!z.isStriking,now}));
  else if(!art?.draw(ctx,z,{dx,dy,moving:z.isWalking!==false,attack:!!z.isStriking,now})&&PI_MODE){
   ctx.fillStyle="#77866a";ctx.beginPath();ctx.ellipse(z.x,z.y-8,z.r*.75,z.r*1.1,0,0,Math.PI*2);ctx.fill();
  }
  if(arriving)ctx.restore();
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
  if(trenchResourceBlocked(spot,8,g)||spot.nextAt>now||x<cam.x-20||y<cam.y-16||x>cam.x+vw+20||y>cam.y+vh+20)continue;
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
  if(trenchResourceBlocked(cache,16,g)||x+35<cam.x||x-35>cam.x+vw||y+12<cam.y||y-58>cam.y+vh)continue;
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
function render(){const g=game,{scale,w:vw,h:vh}=viewFrame(),w=WW,h=HH;if(!vw||!vh)return;ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight);ctx.save();const cam=camera();facilityLabelHud=g.photoStudio?[]:resourceLabelObstacles(cam,scale);if(!PI_MODE)refreshFarmNearby(g,cam,scale);ctx.scale(scale,scale);ctx.translate(-cam.x,-cam.y);
 if(g.vehicleLab){drawVehicleLab(g.vehicleLab,cam,vw,vh);ctx.restore();return;}
 if(g.lab){drawLab(g,cam,vw,vh);ctx.restore();return;}
 if(g.homeRoom){drawHouseInterior(g,cam,vw,vh);ctx.restore();return;}
 drawGroundBase(cam,vw,vh);
 const livable=WORLD_LIFE&&!g.fogRescue,environmentTime=livable?performance.now()/1000:0;
 const nightWorld=g.phase==="night";
 if(livable)WORLD_LIFE.base(ctx,cam,vw,vh,nightWorld);
 LAND?.drawGround?.(ctx,cam,vw,vh,!!PLACE_ART&&!g.fogRescue);
 if(PLACE_ART&&!g.fogRescue){
  PLACE_ART.industrial(ctx,cam,vw,vh,LAND?.industrialFrontages||[]);
  PLACE_ART.landmarkGround(ctx,cam,vw,vh,LAND?.visible?.(cam,vw,vh,40)||[]);
 }
 if(g.fogRescue)FOG_RESCUE.ground(ctx,g.fogRescue,cam,vw,vh,reduceStoryMotion.matches);
 RIVER?.draw?.(ctx,cam,vw,vh,performance.now()/1000);
 PONDS?.draw?.(ctx,cam,vw,vh,performance.now()/1000);
 MARSH?.draw(ctx,cam,vw,vh,performance.now()/1000);
 if(!g.buildTrial)FORT?.ground(ctx,cam,vw,vh);
 if(livable)WORLD_LIFE.grass(ctx,cam,vw,vh,nightWorld,livingGroundClear);
 if(livable)WORLD_LIFE.details(ctx,cam,vw,vh,environmentTime,nightWorld,reduceStoryMotion.matches,livingGroundClear);
 ctx.save();ctx.globalAlpha=.48;
 for(const row of wornTrail)drawLandmark(row,cam,vw,vh);
 if(farmUnlocked()&&PI_MODE&&farmPlots().length>=5)for(const row of farmAisle)drawLandmark(row,cam,vw,vh);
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

 if(!PI_MODE&&document.body?.dataset?.originalAudit==="2"&&!g.buildTrial&&!g.fogRescue)window.LastShelterFrontierBloom?.draw(ctx,cam,vw,vh);
 const inFrame=d=>d.x+d.hw+40>=cam.x&&d.x-d.hw-40<=cam.x+vw&&d.y+d.hh+45>=cam.y&&d.y-d.hh-45<=cam.y+vh;
 const built=defenseBuilt(g),prep=defenseTarget();
 const reveal=window.LastShelterTrenchReveal,digging=g.work?.trench&&!g.work.walk&&g.work.trenchReady===3;
 if(reveal&&defenseEnabled(g)&&save.defensePrep?.step>=1){
  const points=DEFENSE.perimeter(save.defensePrep,HOME_X,BASE_H/2,circleConfigs);
  const v=DEFENSE.read(save.defensePrep),completed=v.step>=2?points.length-1:v.trenchDone;
  const activeJob=g.work?.trench&&g.work.target.sector===completed?g.work:null;
  const paths=reveal.revealed(points,completed,activeJob?.trenchFronts??[],activeJob?.time);
  const trenchBand=work=>DEFENSE.renderTrench(ctx,save.defensePrep,HOME_X,BASE_H/2,circleConfigs,true,work);
  if(reveal.inFrame(paths.fixed,cam,vw,vh)){
   trenchBand(paths.fixed);
   if(!PI_MODE)window.LastShelterHordeCinema?.remains(ctx,save.trenchRemains,v.ring,points,completed,cam,vw,vh,window.LastShelterZombieArt);
  }
  for(const work of paths.active)if(reveal.inFrame(work,cam,vw,vh))reveal.organicCut(ctx,work,trenchBand);
  if(digging)reveal.veil?.(ctx,g.work.trenchImpacts,g.work.time);
 }
 for(const d of built)if(d.defenseId!=="trench"&&inFrame(d)){
  // A spent tile is resolved by its individual ID; neighboring traps still look ready.
  const spent=d.defenseId==="trap"&&typeof hordeTrapSpent==="function"&&hordeTrapSpent(g,d.id);
  DEFENSE.render(ctx,d,true,spent);
 }
 drawGateSupplyStock(g,cam,vw,vh);
 if(prep?.defenseId==="trap"||prep?.defenseId==="barricade"){
  const installed=gateSupplyPlaced(g,prep.defenseId);
  const slots=prep.defenseId==="trap"?defenseTrapSites(g):defenseBarricadeSites(g);
  for(const d of slots)if(inFrame(d))DEFENSE.render(ctx,d,installed.has(d.id));
 }else if(prep&&prep.defenseId!=="trench"&&inFrame(prep))DEFENSE.render(ctx,prep,false);
 if(PLACE_ART&&!g.fogRescue){
  if(cam.x<1510&&cam.x+vw>290&&cam.y<1020&&cam.y+vh>160){
   const plots=facilities().map(f=>({...f,built:level(f.id)>0}));
   const crops=farmVisible()?farmPlots():[];
   const reserveSpot=(x,y,pad)=>!trenchResourceBlocked({x,y},pad,g)&&
    !g.wallSites.some(s=>{const b=rect(s);return Math.abs(x-b.x)<b.hw+pad&&Math.abs(y-b.y)<b.hh+pad;})&&
    !plots.some(b=>Math.abs(x-b.x)<b.hw+pad&&Math.abs(y-b.y)<b.hh+pad)&&
    !crops.some(b=>Math.abs(x-b.x)<(b.w||70)/2+pad&&Math.abs(y-b.y)<(b.h||38)/2+pad);
   PLACE_ART.shelter(ctx,cam,vw,vh,plots,{homeX:HOME_X,reserveSpot,night:nightWorld});
  }
 }
 for(const f of facilities())drawFacilityFoundation(f,cam,vw,vh);
 for(const row of propOrder)if(row[2]<=g.player.y||overlapsPlayerSprite(row,g.player))drawLandmark(row,cam,vw,vh);
 for(const rock of g.rocks)if(!trenchResourceBlocked(rock,18,g))drawRock(rock,cam,vw,vh);
 for(const t of g.trees)if(t.cut&&!trenchTreeBlocked(t,g))drawTree(t);for(const t of g.wallSites)if(!g.barricades.some(b=>b.site===t.id)){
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
  if(!s.harvest&&trenchResourceBlocked(s,8,g))continue;
  const art=DROP_ART[s.type];ctx.fillStyle="#28352dbc";ctx.beginPath();ctx.ellipse(s.x,s.y+3,10,6,0,0,Math.PI*2);ctx.fill();
  drawGroundLoot(art,s.x,s.y+5,34);
 }
 drawForage(g,cam,vw,vh);
 drawLootCaches(g,cam,vw,vh);
 if(!g.photoStudio?.clean)drawStoryRoute(cam,vw,vh);

 // The foreground layer can be lit with the rest of the scenery: these pieces never obscure the survivor.
 for(const row of propOrder)if(row[2]>g.player.y&&!overlapsPlayerSprite(row,g.player))drawLandmark(row,cam,vw,vh);
 if(livable&&!g.horde)WORLD_LIFE.particles(ctx,cam,vw,vh,environmentTime,nightWorld,reduceStoryMotion.matches);
 if(!PI_MODE&&g.horde)window.LastShelterHordeCinema?.haze(ctx,g,defenseSouthGate(g),cam,vw,vh);
 drawArrowAim(g);
 if(g.doorTrial){
  if(DOOR.inCamp(g.doorTrial))WORLD_ART?.prop(ctx,"story-radio",DOOR.P.radio.x,DOOR.P.radio.y,42,{maxHeight:30});
  else if(g.doorTrial.stage==="trace")drawGroundLoot(DROP_ART.scrap,DOOR.P.clue.x,DOOR.P.clue.y,31);
  DOOR.markers(ctx,g.doorTrial,g.elapsed,reduceStoryMotion.matches);
 }
 if(g.carFX)VL?.dust(ctx,g.carFX,cam,vw,vh);
 drawWorldCharacters(g,cam,vw,vh);
 campaignRoofCrows(g)?.draw(ctx,{...cam,w:vw,h:vh});
 if(digging)reveal?.dust(ctx,g.work.trenchImpacts,g.work.time);
 if(!g.photoStudio?.clean){drawStoryMarker(cam,vw,vh);drawMissionMarker(cam,vw,vh);}
 if(g.buildDust?.length)FACILITY_VIZ.draw(ctx,g.buildDust);
 drawBullets(g);
 drawKeepShots(g);
 LAND?.drawLakeFog?.(ctx,cam,vw,vh);
 FOG?.draw(ctx,cam,vw,vh,w,h);
 shadeScene(cam,vw,vh,g);
 if(g.doorTrial){
  const s=g.doorTrial;
  ctx.fillStyle=DOOR.inCamp(s)?"#252b4b3b":"#1b30422b";ctx.fillRect(cam.x,cam.y,vw,vh);
  if(DOOR.inCamp(s))DOOR.campLight(ctx);
  else DOOR.light(ctx,s);
 }
 if(g.fogRescue){const s=g.fogRescue;FOG_RESCUE.veil(ctx,s,cam,vw,vh,reduceStoryMotion.matches);FOG_RESCUE.marker(ctx,FOG_RESCUE.target(s),s,fogAr());}
 LAND?.drawLampPools?.(ctx,cam,vw,vh,g.phase==="night");
 if(g.farmGesture?.tilling)FARM.drawTillingDust(ctx,g.farmGesture);
 if(!PI_MODE&&!g.photoStudio?.clean&&farmVisible())FARM.drawClocks(ctx,farmerData(),cam,vw,vh,Date.now(),farmLayout());
 if(livable&&nightWorld)WORLD_LIFE.lamp(ctx,cam,vw,vh,facilities().filter(f=>level(f.id)>0&&facilityCondition(f.id)>0),environmentTime,reduceStoryMotion.matches);
 ctx.restore();
 if(g.defenseBriefing)drawDefenseCall(g,cam,scale);
 if(g.doorTrial)window.LastShelterHudWayfinder?.draw(ctx,g.player,DOOR.target(g.doorTrial),{camera:cam,scale,width:canvas.clientWidth,height:canvas.clientHeight,language:fogAr()?"ar":"en"});
 if(g.fogRescue)window.LastShelterHudWayfinder?.draw(ctx,g.player,FOG_RESCUE.target(g.fogRescue),{camera:cam,scale,width:canvas.clientWidth,height:canvas.clientHeight,language:fogAr()?"ar":"en"});
 if(!g.defenseBriefing&&!g.photoStudio&&!g.doorTrial&&(!g.buildTrial||g.defenseTrial)&&!window.LastShelterPlayHud?.isHidden?.()){
  window.LastShelterHudWayfinder?.draw(ctx,g.player,g.wayfinderTarget,{camera:cam,scale,width:canvas.clientWidth,height:canvas.clientHeight,language:g.wayfinderLanguage});
 }
 if(g.damageFlash>0){ctx.fillStyle="#ff4b4b33";ctx.fillRect(0,0,canvas.clientWidth,canvas.clientHeight)}
}
const movePad=$("movePad"),movePadState={id:null,x:0,y:0,axis:null};
const attackAim={id:null,sx:0,sy:0,vector:null};
const padRotation=matchMedia("(orientation: portrait)");
function resetPad(){
 const id=movePadState.id;
 movePadState.id=null;movePadState.x=movePadState.y=0;movePadState.axis=null;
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
 const distance=Math.hypot(x,y),driving=!!(game?.driving||game?.vehicleLab?.stage==="driving");
 const pace=joystickPace(distance,driving);
 let dirX=0,dirY=0;
 if(pace&&driving){
  movePadState.axis=null;dirX=x/distance;dirY=y/distance;
 }else if(pace){
  const ax=Math.abs(x),ay=Math.abs(y),previous=movePadState.axis;
  const axis=previous==="x"&&ay<ax*1.16?"x":previous==="y"&&ax<ay*1.16?"y":ax>=ay?"x":"y";
  movePadState.axis=axis;
  if(axis==="x")dirX=Math.sign(x);else dirY=Math.sign(y);
 }else movePadState.axis=null;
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
 const exitCancel=$("exitCancel");
 if(e.key==="Escape"&&exitCancel&&!$("modal").classList.contains("hidden")){e.preventDefault();exitCancel.click();return;}
 if(!game||game.paused||e.defaultPrevented||e.target?.closest?.("input,select,textarea,[contenteditable],dialog"))return;
 if(game.vehicleLab&&!e.repeat&&["KeyE","KeyQ","Escape","Space","KeyX","KeyH"].includes(e.code)){if(e.code==="KeyE")useVehicleLab();else if(e.code==="KeyQ")useTrialTow();else if(e.code==="Escape")exitVehicleLab();e.preventDefault();return;}
 if(game.doorTrial&&e.code==="KeyE"&&!e.repeat){const a=DOOR.actions(game.doorTrial,game.player);if(a.length===1&&doorInteract(a[0]))e.preventDefault();return;}
 if(game.fogRescue&&e.code==="KeyE"&&!e.repeat){if(fogAction("aid"))e.preventDefault();return;}
 if(game.photoStudio&&!e.repeat){
  if(e.code==="KeyP"){photoClean(!game.photoStudio.clean);e.preventDefault();return;}
  if(e.key==="Escape"&&game.photoStudio.clean){photoClean(false);e.preventDefault();return;}
 }
 if(!game.photoStudio&&window.LastShelterPlayHud?.shortcut(e)){e.preventDefault();return;}
 if(e.code==="KeyR"&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&toggleSprint()){e.preventDefault();return;}
 if(e.key==="Shift")keys.walk=true;
 if(!game.lab&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&["-","=","+","0"].includes(e.key)){
  setCameraZoom(e.key==="0"?0:e.key==="-"?1:-1);e.preventDefault();return;
 }
 const map={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
 if(map[e.key]){keys[map[e.key]]=true;e.preventDefault();}
 if(e.key===" "&&!game.vehicleLab){attackCurrent();e.preventDefault();}
 if(e.code==="KeyX"&&!e.repeat&&!game.vehicleLab){toggleCombat();e.preventDefault();}
 if(e.code==="KeyQ"&&!e.repeat&&useTow()){e.preventDefault();return;}
 if(e.code==="KeyE"&&!e.repeat){if(toggleHomeAccess()){e.preventDefault();return;}if(!game.photoStudio&&vehicleAction(game)){interactVehicle();e.preventDefault();}}
});
addEventListener("keyup",e=>{if(e.key==="Shift")keys.walk=false;let map={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};if(map[e.key])keys[map[e.key]]=false});

window.LastShelterPlayHud?.mount({screen:$("gameScreen"),button:$("playHudToggle"),
 canToggle:()=>!!game&&!game.paused&&!game.ended&&!game.photoStudio&&!game.fogRescue&&!game.doorTrial,releaseAttack:clearAttack});
if($("zoomOut"))$("zoomOut").onclick=()=>setCameraZoom(1);
if($("zoomIn"))$("zoomIn").onclick=()=>setCameraZoom(-1);
if($("zoomReset"))$("zoomReset").onclick=()=>setCameraZoom(0);
$("fullscreenBtn").onclick=async()=>{try{if(!document.fullscreenElement){await document.documentElement.requestFullscreen?.();try{await screen.orientation?.lock?.("landscape")}catch(e){}}else{await document.exitFullscreen?.()}}catch(e){toast("ملء الشاشة غير مدعوم في هذا المتصفح")}};
$("rushWork").onclick=rushWork;
function showCoinWallet(){
 showModal('<div class="building-panel"><h2>'+glyph("coin")+' عملات الملجأ</h2><p>رصيدك: <bdi>'+wallet()+'</bdi> عملة.</p>'
  +'<p>تكسبها من هزيمة الزومبي واكتشاف المعالم والنجاة من الليل. بعد الوصول لموقع العمل اضغط «إنهاء الآن» لتخطي الوقت. كلفة البناء العادية تبقى كما هي.</p>'
  +'<p>هذه عملة داخلية، ليست Pi ولا تُشترى بمال حقيقي.</p><div class="building-actions">'
  +(FORT?'<button type="button" class="secondary" id="walletSupply">تموين بالعملات</button>':'')
  +'<button type="button" class="primary" id="walletClose">متابعة</button></div></div>');
 const supply=$("walletSupply");
 if(supply)supply.onclick=()=>showFortMarket("camp",null,showCoinWallet);
 $("walletClose").onclick=resumeGame;
}
$("coinWallet").onclick=()=>{
 if(!COINS||game?.lab||!freezeForPanel())return;
 showCoinWallet();
};
$("weaponMode").onclick=toggleCombat;$("attackBtn").onclick=e=>{if(e.detail===0)attackCurrent(null)};$("buildBtn").onclick=build;$("healBtn").onclick=heal;
if($("towerAccess"))$("towerAccess").onclick=toggleTowerAccess;

if($("cancelDefenseBriefing"))$("cancelDefenseBriefing").onclick=()=>endDefenseBriefing(game,defenseText("أُلغي التجمع. يمكنك استئنافه من الورشة.","Assembly canceled. Restart from the workshop."));
const runButton=$("runBtn");
if(runButton)runButton.onclick=()=>toggleSprint();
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
function openPiAccount(fromPause=false){
 if(game?.hordeCardTrial||document.body?.dataset?.originalAudit==="2")return false;
 if(PI_MODE)return;
 if(typeof window==="undefined"||!window.LastShelterPiAccount)return;
 const onClose=()=>fromPause&&game?.paused?showPausePanel():game?.paused?resumeGame():closeModal();
 window.LastShelterPiAccount.show({showModal,onClose,modalRoot:$("modalContent")});
}
function openBowSupplies(back){
 if(!FORT||!COINS||!HUNT||game?.lab||game?.ended||game?.photoStudio||arenaSave||constructionSave)return false;
 if(game&&!game.paused&&!freezeForPanel())return false;
 showFortMarket("camp","bow",back??(()=>game?.paused?resumeGame():closeModal()));return true;
}
function openPiShop(fromPause=false,prefer="pistol"){
 if(PI_NETWORK)recoverPiPacks();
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
 const bowQuote=HUNT&&COINS&&!trial&&!crewTrial&&!arenaSave&&!constructionSave?FORT?.quote(save.marketStock,marketDay(),"camp","bow"):null;
 const bowOffer=bowQuote?{price:bowQuote.price,arrows:bowQuote.p.starterArrows,owned:save.armory.bow===true,
  open:()=>openBowSupplies(()=>openPiShop(fromPause,prefer))}:null;
 window.LastShelterShop.show({showModal,onClose,modalRoot:$("modalContent"),prefer,getGear,
  bindScroll:body=>attachFarmScroll(body,true),
  openGems:PI_NETWORK&&!trial&&!crewTrial&&window.LastShelterGems?()=>window.LastShelterGems.show({
   showModal,modalRoot:$("modalContent"),bindScroll:body=>attachFarmScroll(body,true),
   onBack:()=>openPiShop(fromPause,prefer),onReceipt:deliverGemPack,getOwned:()=>save.armory.owned}):null,
  openCoinSupply:FORT&&COINS&&!trial&&!crewTrial?()=>openCoinSupplyMarket({back:()=>openPiShop(fromPause,prefer)}):null,
  bowOffer,getCrew,onCrewTry:crewTrial?()=>tryCrewBoost():null,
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
 if(g.work?.target.defenseId==="trench")return obstacles;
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
function trenchCrewSlot(g,id){
 const pairs=g.work?.trench?.pairs;
 return pairs?.flat().find(q=>q.id===id)||null;
}
function syncTrenchPairs(g,actors){
 const job=g.work;
 if(job?.trenchActive)return;
 for(const a of Object.values(actors))a.trenchWork=null;
 if(!job?.trench)return;
 job.trenchPlayer=null;job.trenchReady=0;
 if(job.walk||g.phase!=="day")return;
 for(const pair of job.trench.pairs){
  const who=pair.map(s=>s.id==="survivor"?g.player:actors[s.id]);
  if(!who.every((a,i)=>a&&!a.away&&Math.hypot(a.x-pair[i].x,a.y-pair[i].y)<2.25))continue;
  job.trenchReady++;
 }
}
function advanceTrenchFronts(g,j,dt){
 if(g.phase!=="day"){
  g.work=null;persist();toast(defenseText("توقف الحفر عند حلول الليل. لم تُخصم طاقة هذا القطاع.","Night stopped digging. No energy was spent on this sector."));return false;
 }
 j.trenchActive=true;
 const current=DEFENSE.trenchWorkPose(j.time);
 if(j.trenchPass!==current.pass){
  j.trench=DEFENSE.trenchWorkSpots(j.target,j.trenchAssigned,current.pass);j.trenchPass=current.pass;
 }
 const moving=j.trench.pairs.flatMap(pair=>pair.map((point,i)=>({point,i,actor:point.id==="survivor"?g.player:g.crewActors?.[point.id]})));
 const before=j.time,period=DEFENSE.TRENCH_WORK_PERIOD;
 const phaseEnd=current.pass===DEFENSE.TRENCH_WORK_PASSES-1?j.duration:(current.pass+1)*period;
 let next=Math.min(phaseEnd,before+dt),present=0,gained=0;
 j.trenchPlayer=null;j.trenchWalking=false;
 for(const {point,actor} of moving){
  if(!actor||actor.away)continue;
  const hero=actor===g.player,dx=point.x-actor.x,dy=point.y-actor.y,d=Math.hypot(dx,dy);
  if(!hero){actor.trenchWork=null;actor.willing=false;actor.path=[];actor.moveSpeed=0;actor.action="idle";}
  if(d>.26&&dt>0){
   const step=Math.min(d,64*dt),ox=actor.x,oy=actor.y;
   moveBody(actor,dx/d*step,dy/d*step,solids(actor));
   const delta=Math.hypot(actor.x-ox,actor.y-oy);gained+=delta;
   if(delta>.012){
    j.trenchWalking=true;
    if(hero){actor.dirX=(actor.x-ox)/delta;actor.dirY=(actor.y-oy)/delta;actor.flip=actor.dirX<0;}
    else {actor.dx=(actor.x-ox)/delta;actor.dy=(actor.y-oy)/delta;actor.action="walk";actor.moveSpeed=delta/dt;}
   }
  }
  if(Math.hypot(point.x-actor.x,point.y-actor.y)<=.8)present++;
 }
 if(present!==moving.length){
  // Never promote the terrain/clock behind a blocked or still-moving crew.
  next=Math.max(before,Math.min(next,current.pass*period+DEFENSE.TRENCH_WALK_PHASE));
  j.trenchStall=gained>.01?0:(j.trenchStall||0)+dt;
  if(j.trenchStall>=4){
   g.work=null;persist();toast(defenseText("توقفت الفرق عند عائق في الخندق. لم تُخصم طاقة هذا القطاع.","An obstacle stopped the dig teams. No energy was spent on this sector."));return false;
  }
 }else{
  j.trenchStall=0;
  const swing=DEFENSE.TRENCH_SWING_LENGTH;
  for(const {point,i,actor} of moving){
   const elapsed=next-current.pass*period-DEFENSE.TRENCH_WALK_PHASE-i*DEFENSE.TRENCH_SWING_GAP;
   const swingIndex=Math.floor(elapsed/swing);
   if(swingIndex>=0&&swingIndex<DEFENSE.TRENCH_SWINGS){
    const strike=point.hitPoints[swingIndex],dx=strike.x-actor.x,dy=strike.y-actor.y;
    const pose={dx,dy,elapsed:elapsed-swingIndex*swing,duration:swing};
    if(actor===g.player)j.trenchPlayer=pose;
    else {actor.trenchWork=pose;actor.dx=dx;actor.dy=dy;}
   }
   // Both workers swing; use just the lead for the wide earth plume so six
   // characters don't emit duplicate clouds or expose the same bite twice.
   if(i===0)for(let strike=0;strike<point.hitPoints.length;strike++){
    const at=DEFENSE.trenchHitAt(current.pass,i,strike);
    if(before<at&&next>=at){
     const {x,y}=point.hitPoints[strike];
     j.trenchImpacts.push({x,y,dx:x-actor.x,dy:y-actor.y,at,strike});
    }
   }
  }
 }
 j.time=next;j.trenchFronts=DEFENSE.trenchFronts(j.target,next);
 j.trenchImpacts=j.trenchImpacts.filter(p=>next-p.at<=.78);
 if(j.trenchImpacts.some(p=>before<p.at&&next>=p.at))playSfx("mine",{gain:.42});
 return true;
}
function crewRounds(g,spec,home,target){
 if(PI_MODE||g.crewTrial||g.phase!=="day"||g.work?.trench||g.defenseBriefing||g.fogRescue||g.horde)return {...home,target};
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
 const project=spec.id==="builder"?activeBuilderProject(g):null;
 if(project&&!g.horde&&!g.defenseBriefing&&!g.work?.trench&&!g.work?.gateSupply){
  const f=facilities().find(b=>b.id===project[0]);if(f)return {x:f.x+f.hw*.25,y:f.y+f.hh+16,target:f};
 }
 const q=g.defenseBriefing,briefSlot=q?.slots?.[spec.id];
 if(briefSlot&&member.assigned)return {...briefSlot,briefingStage:q.stage,target:q.slots.survivor};
 const dig=g.work?.target;
 const slot=g.phase==="day"&&trenchCrewSlot(g,spec.id);
 if(slot&&member.assigned)return {...slot,target:dig};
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
  const plots=farmPlots(),footing=plots.includes(prior)?prior:crewNearest(plots,rest);
  const now=Date.now(),data=farmerData(),bonuses=farmBoosts();
  const candidates=working&&g.phase==="day"?plots.map(plot=>({plot,job:FARM.automaticTask(data,plot.id,now,bonuses)})).filter(x=>x.job&&x.plot.id!==g.farmGesture?.plot.id):[];
  const priority=Math.min(...candidates.map(x=>x.job.priority));
  const plot=crewNearest(candidates.filter(x=>x.job.priority===priority).map(x=>x.plot),actor??rest)||footing;
  if(plot){const home={x:plot.x,y:plot.y+plot.h/2+12};return candidates.some(x=>x.plot===plot)?{...home,target:plot}:rounds(home,plot);}
 }
 const offset=spec.order%2?-24:24;
 return f?rounds({x:f.x+offset,y:f.y+f.hh+22},f):rounds({x:rest.x+offset,y:rest.y+35},rest);
}
function crewFreeSpot(g,q,obstacles){
 const ring=circleConfigs[activePerimeter()],dig=q.target?.kind==="horde-prep",free=(x,y)=>
  (dig||Math.abs(x-HOME_X)<ring.bx-13&&Math.abs(y-BASE_H/2)<ring.by-13)&&!obstacles.some(b=>hits(x,y,9,b));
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
const LAYAN_ACTIONS=Object.freeze({water:1.52,gather:1.40,dig:1.18});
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
 return !!request&&request.player===p&&!a.away&&!g.driving&&!g.towerRide&&!g.fortHidden&&!g.fortVisit&&!g.work&&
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
 if(g.defenseBriefing)return;
 if(id==="builder"&&g.phase==="day"){
  const wall=g.barricades.find(b=>b===actor.spot?.target&&b.hp>0&&b.hp<wallHP(b));
  if(wall){wall.hp=Math.min(wallHP(wall),wall.hp+12);samerGesture(actor,"hammer",crewState().clock);return;}
 }
 if(id==="gardener"&&g.phase==="day"&&farmUnlocked()){
  const target=actor.spot?.target,field=farmerData(),now=Date.now(),bonuses=farmBoosts();
  const job=target&&target.id!==g.farmGesture?.plot.id&&FARM.automaticTask(field,target.id,now,bonuses);
  const result=job&&FARM.change(field,target.id,job.action,job.value,now,{...bonuses,automated:true});
  if(result){
   if(job.action==="harvest")farmHarvestSeedBonus(field,result.crop.id);
   layanGesture(actor,job.action==="water"?"water":job.action==="prepare"?"dig":"gather",crewState().clock);return;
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
 const crew=crewState(),clock=crew.clock,actors=g.crewActors??={},members=Object.keys(crew.members);
 if(!g.buildTrial&&!g.lab&&save.piCrewBoosts>0&&CREW.boost(crew)){
  save.piCrewBoosts--;persist();
 }
 if(!members.length){CREW.tick(crew,dt,()=>false);return;}
 const phase=g.phase;
 if(g.crewTrial&&phase==="day")g.crewTrialDayElapsed=(g.crewTrialDayElapsed||0)+Math.min(1,Math.max(0,dt));
 if(!g.crewObstacles||clock>=g.crewObsAt){
  g.crewObstacles=solids({x:HOME_X,y:BASE_H/2});g.crewObsAt=clock+.26;
 }
 const obstacles=g.crewObstacles,gateDuty=hordeGateTeam(g)?.posts;
 for(const id of members){
  const r=CREW.role(id),m=crew.members[id],assignedBuild=id==="builder"&&activeBuilderProject(g)&&!g.horde&&!g.work?.trench&&!g.work?.gateSupply,status=assignedBuild?"work":CREW.status(crew,id),working=status==="work";
  const routing=id==="guard"?karimaPathObstacles(g,obstacles):obstacles;
  let actor=actors[id];
  if(gateDuty?.some(p=>p.id===id)){if(actor){actor.willing=false;actor.bowCharge=null;actor.bowPose=null;actor.meleePose=null;}continue;}
  const away=id==="scout"&&crewScoutAway();
  if(away){if(actor){actor.away=true;actor.specialistGesture=null;}continue;}
  if(!actor||actor.away){
   const spawn=crewFreeSpot(g,crewTaskSpot(g,r,m,working&&g.crewTrial),routing);
   if(!spawn)continue;
   const returned=id==="scout"&&actor?.away&&EXPEDITIONS?.view(save.crewExpedition,crewExpeditionClock()).status==="ready";
   actor=actors[id]={id,x:spawn.x,y:spawn.y,r:9,dx:0,dy:1,action:"idle",away:false,refresh:-1,guardAt:0,willing:false};
   if(returned)specialistGesture(actor,"scan",clock);
  }
  if(g.work?.gateSupply?.actors[id]||g.work?.trenchActive&&trenchCrewSlot(g,id)){actor.refresh=-1;continue;}
  if(actor.status!==status||actor.phase!==phase||clock>=actor.refresh||!actor.spot){
   actor.status=status;actor.phase=phase;actor.refresh=clock+.58;
   const spot=crewFreeSpot(g,crewTaskSpot(g,r,m,working),routing);
   const moved=!spot||!actor.spot||Math.hypot(spot.x-actor.spot.x,spot.y-actor.spot.y)>6;
   if(moved||!actor.path?.length&&spot&&Math.hypot(actor.x-spot.x,actor.y-spot.y)>6){
    if(spot){
     const route=g.work?.trenchTransit===-1&&spot.target?.defenseId==="trench"?planTrenchWalk(g,actor,spot,routing,true):planWorkRoute(actor,[spot],routing);
     actor.path=route?.route?.slice()||[];
    }else actor.path=[];
   }
   actor.spot=spot;
  }
  if(id==="gardener")tickLayanGesture(actor,clock);
  if(id==="medic"&&actor.treatment&&!trenchCrewSlot(g,id)&&tickMedicTreatment(g,actor,clock,dt,routing))continue;
  if(id==="medic"||id==="scout")tickSpecialistGesture(actor,clock);
  const trenchSlot=trenchCrewSlot(g,id);
  const posed=!trenchSlot&&!g.defenseBriefing&&(id==="builder"&&actor.samerGesture||id==="gardener"&&actor.layanGesture||actor.specialistGesture);
  const pos=posed?null:actor.path?.[0];
  let gained=0;
  if(pos&&dt>0){
   const dx=pos.x-actor.x,dy=pos.y-actor.y,d=Math.hypot(dx,dy);
   if(d<2.1)actor.path.shift();
   else{
    const terminal=actor.spot?Math.hypot(actor.x-actor.spot.x,actor.y-actor.spot.y):d;
    const onDigRoute=!!g.work?.trench&&actor.spot?.target?.defenseId==="trench";
    const urgent=onDigRoute||working&&((phase==="night"&&id==="guard")||terminal>120);
    const walk=onDigRoute?64:working?51:39, desired=urgent&&terminal>17?Math.min(onDigRoute?94:id==="scout"?88:80,walk+(terminal-17)*.85):walk;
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
  const workSpot=actor.spot?.workAnchor||actor.spot;
  // Moving around a workstation does not interrupt work; specific jobs still require contact.
  actor.willing=!trenchSlot&&!!workSpot&&Math.hypot(actor.x-workSpot.x,actor.y-workSpot.y)<(actor.spot?.workAnchor?47:7)&&working;
  actor.action=(dt>0?gained>.015:actor.path?.length)?((actor.moveSpeed||0)>63?"run":"walk"):actor.willing?"work":status==="rest"||status==="idle"?"rest":"idle";
  if(!gained&&!posed&&!assignedBuild)serveCrewRound(actor,clock);
  if(assignedBuild){actor.bowCharge=null;actor.bowPose=null;if(actor.willing&&clock>=(actor.nextTimedHammer??0)){samerGesture(actor,"hammer",clock);actor.nextTimedHammer=clock+2.1;}continue;}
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
 syncTrenchPairs(g,actors);
 const done=CREW.tick(crew,dt,id=>!!actors[id]?.willing&&!actors[id].away&&!(id==="builder"&&activeBuilderProject(g)));
 for(const {id} of done)settleCrewTask(g,id,actors[id]);
 if(done.length)persist();
}
function crewBuildSupport(g,j){
 const a=g.crewActors?.builder,kind=j.target.kind;
 if(!a?.willing||a.away||CREW?.status(crewState(),"builder")!=="work"||kind==="rock"||kind==="tree"||Math.hypot(a.x-g.player.x,a.y-g.player.y)>78)return 1;
 return 1.18;
}
const salmaRenderTravel=new WeakMap();
function drawCrewActor(p,time){
 ctx.save();
 if(p.doorInjured&&game?.doorTrial){
  if(DOOR.drawInjured(ctx,p)){ctx.restore();return;}
  // The existing whole-body sheet is a fallback if the injury illustration fails.
  ctx.translate(p.x,p.y);ctx.scale(1,.73);ctx.translate(-p.x,-p.y);
 }
 ctx.fillStyle="#19171158";ctx.beginPath();ctx.ellipse(p.x+1,p.y+3,10,4.6,0,0,Math.PI*2);ctx.fill();
 if(p.fogSalma){
  const prev=salmaRenderTravel.get(p)??p.fogTravel;
  salmaRenderTravel.set(p,p.fogTravel);
  if(window.LastShelterSalmaArt?.draw(ctx,p,{pose:p.fogPose,time,dx:p.dx,dy:p.dy,dist:Math.max(0,p.fogTravel-prev),reducedMotion:reduceStoryMotion.matches})){ctx.restore();return;}
 }
 const supply=game?.work?.gateSupply,m=supply?.actors[p.id];
 if(m){
  const q=m.pose,action=q?(p.id==="builder"?"hammer":"gather"):p.action;
  if(window.LastShelterCrewArt?.draw(ctx,p.id,p,{action,dx:q?q.x-p.x:p.dx,dy:q?q.y-p.y:p.dy,speed:p.moveSpeed,time,elapsed:q?.age,scale:.58,karima:p.id==="guard"})){ctx.restore();return;}
 }
 if(game?.work?.trench&&p.trenchWork&&window.LastShelterTrenchArt?.draw(ctx,p.id,p,p.trenchWork)){ctx.restore();return;}
 if(game?.work?.trenchActive&&trenchCrewSlot(game,p.id)&&window.LastShelterCrewArt?.draw(ctx,p.id,p,{action:p.action,dx:p.dx,dy:p.dy,speed:p.moveSpeed,time,scale:.58,karima:p.id==="guard"})){ctx.restore();return;}
 if(p.id==="gardener"&&p.layanGesture?.action==="dig"&&window.LastShelterTrenchArt?.draw(ctx,"gardener",p,{dx:p.layanGesture.dx,dy:-.45,elapsed:p.layanElapsed})){ctx.restore();return;}
 const bow=window.LastShelterBowArt,b=p.bowPose,a=p.meleePose;
 const melee=window.LastShelterHumanAction,isKarima=p.id==="guard"&&p.karima!==false;
 const scale=p.id==="gardener"?(window.LastShelterLayanCombatArt?.scale??.58):isKarima?.54:.58;
 const shot=b&&b.age<bow?.duration&&bow.draw(ctx,p.id,p,{dx:b.dx,dy:b.dy,elapsed:b.age,heading:b.heading,scale});
 if(!shot&&!(a&&melee?.draw(ctx,p.id,p,{dx:a.dx,dy:a.dy,elapsed:a.age,impact:AXE_CONTACT,total:AXE_DURATION,scale}))){
  const signal=isKarima&&p.karimaSignal,field=p.id==="gardener"&&p.layanGesture,special=p.specialistGesture;
  const gesture=special||field||(p.id==="builder"&&p.samerGesture);
  window.LastShelterCrewArt?.draw(ctx,p.id,p,{action:signal?"alert":gesture?gesture.action==="dig"?"gather":gesture.action:p.action,dx:signal?signal.dx:special?special.dx:field?field.dx:p.dx,dy:signal?signal.dy:special?special.dy:p.dy,
   speed:p.moveSpeed,time,scale:.58,karima:isKarima,elapsed:signal?p.karimaSignalAge:special?p.specialistElapsed:field?p.layanElapsed:gesture?p.samerElapsed:undefined});
 }
 ctx.restore();
}

function farmUnlocked(){return !!FARM&&ringFinished(2)}
function progressiveFarm(){return !PI_MODE&&!constructionSave&&!game?.crewTrial&&!game?.photoStudio;}
const farmVisible=()=>farmUnlocked()||!!FARM&&!PI_MODE;
const farmLayout=()=>PI_MODE?false:!farmUnlocked()?true:progressiveFarm()?"organized":"original-trial";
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
 return !PI_MODE&&g?.phase==="day"&&!g.paused&&!g.ended&&!g.work&&!g.farmGesture&&!g.driving&&!g.lab&&!g.fogRescue&&!g.fogArrival&&!g.defenseBriefing&&!g.photoStudio?.clean&&farmVisible()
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
 if(!farmVisible()||!game||game.ended||game.paused||game.work||game.farmGesture||game.driving)return;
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
function farmAction(id,action,arg,autoWater=!PI_MODE&&action==="plant"){
 if(!farmVisible()||!game?.paused||game.ended||game.work||game.farmGesture||game.driving||game.phase!=="day")return false;
 const plot=farmPlots().find(p=>p.id===id),p=game.player;
 if(!plot||!FARM.near(p,plot))return false;
 const clip=FIELD_ACTIONS?.clips?.[action];
 if(clip){
  // Validate against a copy so nothing is consumed before the visible contact.
  if(!FARM.change(structuredClone(farmerData()),id,action,arg,Date.now(),farmBoosts()))return false;
  const harvest=action==="harvest",crop=harvest?FARM.view(farmerData(),id,Date.now()).crop:null;
  const goals=[-1,1].map(side=>({x:plot.x+side*(harvest?plot.w*.29:32),y:plot.y+(harvest?7:9)})).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
  const obstacles=solids(p);
  const passes=!PI_MODE&&action==="prepare"?planFieldTilling(p,plot,obstacles):null;
  const path=!PI_MODE&&action==="prepare"?(passes&&{goal:passes[0].stance,route:passes[0].route}):planWorkRoute(p,goals,obstacles);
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
 if(g.ended||g.phase!=="day"||g.work||g.driving||keys.attack||movementIntent().pace){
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
 if(PI_MODE)return `<img src="${FARM.path(c.id,"seed")}" alt="" draggable="false" loading="lazy">`;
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
 const fieldTabClock=(q,p)=>!PI_MODE?`<bdi data-field-clock="${p.id}" class="farm-tab-clock" ${q.state==="grow"?"":"hidden"}>${q.state==="grow"?countFarmSeconds(q.remaining):""}</bdi>`:"";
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
 showModal(`<div class="building-panel facility-sheet farm-sheet${PI_MODE?"":" farm-packet-sheet"}" aria-labelledby="farmTitle">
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
 if((!PI_MODE||current.state==="grow")&&typeof setInterval==="function")farmTicker=setInterval(()=>{
  if(!$("farmBody")||!game?.paused){stopFarmTicker();return;}
  const t=Date.now(),q=FARM.stage(data.beds[plot.id],t);
  if(current.state==="grow"&&(q.state==="ready"||q.sprite!==current.sprite)){showFarm(plot.id,pageIndex);return;}
  const clock=$("farmClock");
  if(clock)clock.textContent=countFarmSeconds(q.remaining);
  if(!PI_MODE)for(const e of $("farmBody").querySelectorAll("[data-field-clock]")){
   const target=FARM.view(data,e.dataset.fieldClock,t);
   if(!e.hidden&&target.state==="ready"){showFarm(plot.id,pageIndex);return;}
   e.hidden=target.state!=="grow";if(!e.hidden)e.textContent=countFarmSeconds(target.remaining);
  }
 },500);
}

// Original HUD: a single on-demand task sheet replaces floating cards.
function updateOriginalLoadout(){
 if(PI_MODE||!game)return;
 const rack=$("ownedTools");if(!rack?.querySelectorAll)return;
 const tools=availableTools(),equipped=equippedTool(),signature=tools.join(",")+"|"+equipped;
 if(rack.dataset.selection===signature)return;
 rack.dataset.selection=signature;
 rack.innerHTML=tools.map(id=>`<button class="mini" type="button" data-quick-tool="${id}" data-painted-icon="${paintedTool(id)}" aria-label="${worldText(PLAYER_TOOLS[id].name)}" title="${worldText(PLAYER_TOOLS[id].name)}" aria-pressed="${id===equipped}">${equipmentGlyph(id,PLAYER_TOOLS[id].icon)}</button>`).join("");
 for(const button of rack.querySelectorAll("[data-quick-tool]"))button.onclick=()=>{
  if(!game?.paused&&!game?.ended&&availableTools().includes(button.dataset.quickTool))setCombatMode(button.dataset.quickTool);
 };
}
const consoleEscape=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\u0022":"&quot;","'":"&#39;"})[c]);
function nearbyCards(){
 const actions=["worldClock","nightBtn","worldMissionOffer","rebuildLive","missionInteract","towerAccess","vehicleInteract","fogCampaignOffer","farmNearby"];
 const field=$("fieldUpgrade");
 if(field&&!field.hidden)actions.push("fieldButton","repairBtn","rushWork");
 return actions.map(id=>({id,node:$(id)})).filter(x=>x.node&&(!x.node.hidden||x.id==="worldMissionOffer"&&missionOffer(game))&&String(x.node.textContent).trim());
}
function showWorldCards(){
 if(PI_MODE||!game||game.paused||game.ended)return false;
 const cards=nearbyCards(),notes=["tutorial","worldMission","fieldInfo"].map(id=>({id,node:$(id)}))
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
 if(PI_MODE)return;
 const screen=$("gameScreen"),dock=$("topSupplyDock"),lower=$("survivorDock");
 const zoom=$("worldZoom");
 if(screen&&lower&&zoom&&typeof ResizeObserver==="function"){
  const reflow=()=>{
   const w=lower.offsetWidth,h=lower.offsetHeight;
   let shift=0;
   if(w&&h&&zoom.offsetWidth&&lower.offsetTop<zoom.offsetTop+zoom.offsetHeight+3&&zoom.offsetTop<lower.offsetTop+h+3){
    // Use layout coordinates, not rotated phone viewport rectangles.
    const left=lower.offsetLeft-w/2,right=left+w;
    const needed=zoom.offsetLeft+zoom.offsetWidth+9-left;
    const limit=Math.max(0,screen.clientWidth-102-right);
    shift=Math.ceil(Math.max(0,Math.min(needed,limit)));
   }
   const value=shift+"px";
   if(lower.style.getPropertyValue("--tool-zoom-clearance")!==value)lower.style.setProperty("--tool-zoom-clearance",value);
  };
  const observer=new ResizeObserver(reflow);
  for(const e of [screen,lower,zoom])observer.observe(e);
  addEventListener("orientationchange",()=>requestAnimationFrame(reflow),{passive:true});
 }
 const supply=screen?.querySelector?.(".quick-resources"),healButton=$("healBtn"),medCount=$("med");
 if(screen&&typeof Image==="function"){
  const art=new Image();
  art.onload=()=>screen.classList?.add("supply-art-ready");
  art.src="assets/ui/painted-hud/supplies-atlas.png";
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
   btn.setAttribute("aria-label",coin?defenseText("طرق كسب عملات الملجأ","Earn shelter coins"):defenseText("تموين "+labels[stat],"Shop for "+stat));
   btn.onclick=()=>{
    if(!game||game.paused||game.lab||game.ended)return;
    if(coin){openCoinSupplyMarket();return;}
    if(game.phase!=="day"||!withinCamp(game.player)||game.driving){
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
 if(!game||game.vehicleLab||game.ended||game.paused)return false;
 game.paused=true;game.carFX?.sfx?.stop();window.LastShelterGameAudio?.stop();keys={};cancelAnimationFrame(raf);persist();return true;
}
const workshopRecipes=Object.freeze({
 ...(DEFENSE?{"defense-hoe":{from:"save",needs:{wood:DEFENSE.stages[0].wood,scrap:DEFENSE.stages[0].scrap},energy:DEFENSE.stages[0].energy,produces:"defense-hoe",quantity:6,icon:"defense-hoe",defense:true}}:{}),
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
 return (!r.defense||defenseEnabled())&&(!r.archery||huntEnabled())&&(r.from!=="produce"||farmUnlocked());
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
 if(r.defense&&(game.phase!=="day"||DEFENSE.read(save.defensePrep).step!==0))
  return game.phase!=="day"?defenseText("يُجهّز دفاع القطيع نهارًا","Prepare horde defenses in daylight"):defenseText("معاول الفريق جاهزة","The team hoes are ready");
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
 const next=r.defense?DEFENSE.advance(save.defensePrep,"hoe",activePerimeter()):null;
 if(r.defense&&!next)return false;
 const qty=workshopYield(r);
 for(const part of workshopIngredients(r))workshopStock(part.from)[part.id]-=part.qty;
 save.energy-=r.energy;
 if(r.defense){save.defensePrep=next;save.waypoint="defense-prep";}
 else if(r.archery){
  save.armory.arrows+=r.produces==="bow"?HUNT.arrowsPerBatch:qty;
  if(r.produces==="bow"){save.armory.bow=true;setCombatMode("bow");}
  else refreshWeaponHud();
 }else if(Object.hasOwn(FORAGE_TYPES,r.produces))save.forage[r.produces]+=qty;
 else save[r.produces]+=qty;
 // Every completed recipe counts for the workshop mission, including bow and arrows.
 missionEvent({type:"craft",facility:"bench",amount:1});
 persist();refreshHud();playSfx("eventCraft",{gain:.69});toast(r.defense?defenseText("معاول الفريق جاهزة · اتبع السهم إلى الخندق","Team hoes ready. Follow the arrow to the trench"):r.success);
 return true;
}
function defenseWorkshopChecklist(){
 if(!defenseEnabled())return "";
 const {step,trenchDone}=DEFENSE.read(save.defensePrep),lng=defenseLanguage();
 const target=defenseTarget(),logistics=gateSupplyKind(target?.defenseId),prior=logistics?validatedGateSupply(game,target,save.gateSupply):null;
 const rows=DEFENSE.stages.filter((_,i)=>!clearedEntrance()||i<2).map((r,i)=>' <li>'+glyph("defense-"+r.id)+(i<step?"✓ ":i===step?"● ":"")+DEFENSE.label(r,lng)+(r.id==="trench"?" · "+trenchDone+" / 5":r.id==="trap"?" · "+(i<step?DEFENSE.TRAP_COUNT:0)+" / "+DEFENSE.TRAP_COUNT:r.id==="barricade"?" · "+(i<step?DEFENSE.BARRICADE_COUNT:0)+" / "+DEFENSE.BARRICADE_COUNT:"")+"</li>").join("");
 return '<section class="defense-checklist"><h3>'+defenseText("استعدادات القطيع","Horde preparations")+'</h3><ol>'+rows+'</ol>'+
  (hordeReady()?'<button type="button" class="secondary" id="hordeWarning">'+defenseText("تقرير يونس: القطيع قادم","Younes’s report: Horde approaching")+'</button>':'')+
  (step>=3?'<p>'+(clearedEntrance()?defenseText("مدخل البوابة خالٍ. الخندق يحيط بالملجأ والفريق يقاتل مع الناجي.","The gate passage is clear. The trench surrounds the shelter, and the team fights alongside you."):defenseText("الفخاخ على جانبي البوابة الجنوبية، وممر العبور يبقى مفتوحًا.","Traps flank the south gate, leaving the center lane clear."))+'</p>':'')+
  (hordeHasPermanentDefense()?'<p>'+defenseText("الخندق يعمل تلقائيًا","Trench: automatic defense active")+'</p>':'')+
  (logistics?'<p>'+defenseText("التصنيع في الورشة، ثم النقل عبر البوابة، ثم التركيب. تُخصم تكلفة الدفعة مرة واحدة بعد اكتمال التركيب.","Craft at the bench, carry the batch through the gate, then install it. The batch is paid once, after installation.")+'</p><div class="building-cost">'+costBadge("wood",target.wood,defenseText("خشب","wood"))+' '+costBadge("scrap",target.scrap,defenseText("خردة","scrap"))+' '+costBadge("energy",target.energy,defenseText("طاقة","energy"))+'</div><button type="button" class="primary" id="startGateSupply">'+(prior?defenseText("استأنف تجهيز الدفعة","Resume the defense batch"):defenseText("ابدأ التصنيع في الورشة","Start crafting at the workshop"))+'</button>':
   step>0&&step<DEFENSE.stages.length&&game.phase==="day"?'<button type="button" class="secondary" id="trackDefensePrep">'+defenseText("اتبع السهم إلى العمل التالي","Track the next work site")+'</button>':'')+'</section>';
}
function showWorkshop(){
 if(!workshopAvailable())return;
 const prior=$("workshopBody")?.scrollTop||0;
 const rows=Object.entries(workshopRecipes).filter(([,r])=>workshopVisible(r)).map(([id,r])=>{
  const inputs=workshopIngredients(r).map(({from,id,qty})=>{
   const name=from==="forage"?FORAGE_TYPES[id].label:from==="produce"?FARM.crops.find(c=>c.id===id).name:workshopResourceNames[id];
   return `<span>${name} <bdi>${workshopStock(from)[id]||0} / ${qty}</bdi></span>`;
  }).join(" · ");
  const output=r.defense?defenseText("معاول","hoes"):workshopResourceNames[r.produces]||FORAGE_TYPES[r.produces]?.label;
  const label=r.defense?DEFENSE.label(DEFENSE.stages[0],defenseLanguage()):r.label;
  const blocked=workshopBlock(r);
  return `<li>${equipmentGlyph(r.icon)}<div><b>${label}</b><small>${inputs}</small>
   <div class="building-cost">${costBadge("energy",r.energy,"طاقة")} ${costBadge(r.icon,workshopYield(r),output)}${r.produces==="bow"?costBadge("arrow",HUNT.arrowsPerBatch,"سهام"):""}</div>
   ${blocked?`<small class="building-note">${blocked}</small>`:""}</div>
   <button class="secondary" id="workshopRecipe-${id}" type="button" aria-label="${label}" ${blocked?"disabled":""}>نفّذ الوصفة</button></li>`;
 }).join("");
 showModal(`<div class="building-panel facility-sheet kitchen-sheet" aria-labelledby="workshopTitle">
  <header class="facility-header"><div><h2 id="workshopTitle" class="facility-title">${glyph("bench")} وصفات ورشة العمل</h2>
  <p>كل وصفة تستهلك الموارد والطاقة الموضّحتين.</p></div><b class="facility-level">طاقة <bdi>${energy()}</bdi></b></header>
  <div class="bag-body" id="workshopBody">${defenseWorkshopChecklist()}<ul class="bag-list kitchen-list workshop-recipe-list">${rows}</ul></div>
  <footer class="facility-footer"><div class="building-actions">
    <button class="secondary" type="button" id="workshopBack">${glyph("backpack")} الحقيبة</button>
    <button class="primary" type="button" id="workshopClose">${glyph("play")} متابعة اللعب</button></div></footer>
 </div>`);
 const area=$("workshopBody");area.scrollTop=prior;attachFarmScroll(area,true);
 const batch=$("startGateSupply");if(batch)batch.onclick=()=>{if($("startGateSupply")===batch)startGateSupply();};
 if($("trackDefensePrep"))$("trackDefensePrep").onclick=()=>{
  if(!defenseTarget())return;
  if(DEFENSE.read(save.defensePrep).trenchDone===0&&!save.defenseBriefed){
   if(startDefenseBriefing())return;
   if(availableDiggers().length!==5)return;
  }
  save.waypoint="defense-prep";persist();resumeGame();
 };
 if(hordeReady())$("hordeWarning").onclick=openHordeWarning;
 $("workshopBack").onclick=showBackpack;
 $("workshopClose").onclick=resumeGame;
 for(const id of Object.keys(workshopRecipes)){
  const button=$("workshopRecipe-"+id);
  if(button)button.onclick=()=>{
   if($("workshopRecipe-"+id)!==button||button.disabled||!craftWorkshop(id))return;
   if(id==="defense-hoe"&&startDefenseBriefing())return;
   showWorkshop();
   const current=$("workshopRecipe-"+id);
   (current?.disabled?$("workshopClose"):current)?.focus?.();
  };
 }
}
function fieldGuideAvailable(){return !!(ROSTER?.allEntries&&WORLD&&game&&!game.lab&&!game.buildTrial)}
function fieldGuideEntries(group,night=save.night){
 if(group==="wildlife")return [
  {id:"deer",name:"غزال الغابة",description:localizedUiText("يرفع رأسه قبل أن يهرب. ابحث عنه في المروج خارج محيط الملجأ، واصطده بالقوس نهارًا لتحصل على لحم للمطعم.","It raises its head before bolting. Look in meadows away from the shelter and hunt it with a bow in daylight to get meat for the restaurant.")},
  ...(HUNT?[{id:"bear",name:"دبّ التلال",description:defenseText("اشترِ القوس من المتجر أو اصنعه في الورشة، ثم ابدأ مهمة صيد الدب من الحقيبة وواجهه نهارًا.","Buy or craft the bow, then start the bear hunt from the backpack and face it in daylight.")}]:[])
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
 const artwork=p=>p.id==="deer"?'field-art--deer':p.id==="bear"?'field-art--bear':PI_MODE&&p.legacy?'field-art--legacy':'field-art--zombie';
 const art=window.LastShelterZombieArt;
 const artPath=p=>PI_MODE?`assets/zombies/${p.id}${p.legacy?'':'-full'}.webp`:art?.preview?.(p.id)||"assets/zombies/walker-full.webp";
 const image=p=>group==="zombies"?` style="background-image:url('${artPath(p)}')"`:"";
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
  <p>${h.done?"اكتملت المهمة. اطبخ لحم الصيد في مطعم الملجأ.":a.bow?"حدّد الكهف على الخريطة وواجه الدب نهارًا.":defenseText("احصل على قوس الصيد من المتجر أو الورشة لتفتح مهمة الصيد. القوس يأتي مع ٨ سهام.","Buy or craft a hunting bow to unlock the hunt. Your bow comes with 8 arrows.")}</p>
  <div class="building-actions">
  ${!a.bow&&!h.done&&FORT&&COINS&&!arenaSave&&!constructionSave?`<button class="secondary" type="button" id="huntBowShop" data-no-i18n>${defenseText("قوس الصيد في المتجر","Hunting bow in the shop")}</button>`:""}
  ${a.bow&&!h.done?`<button class="primary" id="huntTrack" type="button">${h.started?"تتبّع كهف الدب":"ابدأ مهمة الصيد"}</button>`:""}
  </div>
  ${crewOpts.length?`<label for="huntCrewBow">دعم الدفاع بالقوس ليلًا · يستخدم سهام الحقيبة</label>
   <select id="huntCrewBow"><option value="">بلا دعم بالقوس</option>${crewOpts.map(([id,n])=>`<option value="${id}" ${a.bowGuard===id?"selected":""}>${n}</option>`).join("")}</select>`:""}
 </section>`:"";
 const pouch=SKILLS?.pouch(save.fieldPouch,skillRank("carry"));
 const pouchCount=pouch?pouch.wood+pouch.scrap+pouch.stone:0;
 const cargo=fieldCargo(),n=LOGISTICS?.used(cargo)??0,max=carryCapacity();
 const capacityCard=fieldBagAllowed()?`<section class="field-carry" data-no-i18n dir="${defenseText("rtl","ltr")}"><h3>${defenseText("حمولة الحقيبة","Backpack load")} · <bdi>${n} / ${max}</bdi></h3><progress max="${max}" value="${n}" aria-label="${defenseText("سعة الحقيبة","Backpack capacity")}"></progress><p>${defenseText("المؤن التي تجمعها خارج الملجأ تبقى في حقيبتك حتى تفرّغها في مخزن الموارد.","Loot stays in your backpack until you unload it at the supply depot.")}</p>${n?"<ul>"+Object.entries(cargo).map(([k,v])=>"<li>"+cargoName(k)+" · "+v+"</li>").join("")+"</ul>":""}${atBagStorage()?`<button type="button" class="secondary" id="bagDepotLink">${defenseText("افتح مخزن الموارد","Open supply depot")}</button>`:""}</section>`:"";
 const items=[["wood","خشب",save.wood,"لبناء السور والمنشآت"],["scrap","خردة",save.scrap,"للبناء والترقيات"],
  ["stone","حجر",save.stone,"لتدعيم قطع السور"],["med","حقائب إسعاف",save.med,"لاستعادة صحة الشخصية"],
  ["energy","طاقة",energy(),"للجمع والبناء والترقية"],
  ...[["axe","الفأس",1,equippedTool()==="axe"?"مجهّز الآن · هجوم قريب":"متاح في حلقة تبديل العتاد"],
   ...FIREARMS.filter(ownsFirearm).map(id=>[equipmentIcon(id)||PLAYER_TOOLS[id].icon,PLAYER_TOOLS[id].name,1,equippedTool()===id?"مجهّز الآن":"متاح في حلقة تبديل العتاد"]),
   ...(save.armory.ammo>0||FIREARMS.some(ownsFirearm)?[["ammo","ذخيرة",weaponsUnlockedForTest()?"∞":save.armory.ammo,"تُستخدم مع المسدس والبندقية"]]:[])],
  ...(h?[...(a.bow?[["bow","قوس الصيد",1,equippedTool()==="bow"?"مجهّز الآن":"متاح بالتبديل أو زر X"],["arrow","سهام",a.arrows,"ذخيرة القوس فقط"]]:[]),
   ...(h.meat?[["meat","لحم صيد",h.meat,"يُطبخ في مطعم الملجأ"]]:[])]:[]),
  ...Object.entries(FORAGE_TYPES).filter(([id])=>OLD_BAG_TYPES.has(id)||save.forage[id]>0).map(([id,f])=>["forage-"+id,f.label,save.forage[id],f.note]),
  ...(farmUnlocked()?FARM.crops.filter(c=>farmerData().produce[c.id]>0).map(c=>[FARM.harvestArt(c),c.name,farmerData().produce[c.id],"من حصاد حقول الملجأ"]):[])];
 showModal(`<div class="building-panel facility-sheet backpack-sheet" aria-labelledby="backpackTitle">
  <header class="facility-header"><div><h2 class="facility-title" id="backpackTitle">${glyph("backpack")} حقيبة الناجي</h2><p>الموارد المتاحة في ملجئك الآن. التصنيع من ورشة العمل فقط.</p></div><b class="facility-level">الجرد</b></header>
  <div class="bag-body">${capacityCard}${vehicleEnabled()?vehicleBagCard():""}${archery}${SKILLS&&skillRank("carry")&&(!LOGISTICS||pouchCount)?`<p>جراب الحمل · <bdi>${pouchCount} / ${SKILLS.carryLimit(skillRank("carry"))}</bdi></p>`:""}<ul class="bag-list">${items.map(([ico,label,n,note])=>`<li>${ico.startsWith("assets/")?`<img class="ui-glyph" src="${ico}" alt="" draggable="false">`:equipmentGlyph(ico)}<div><b>${label}</b><small>${note}</small></div><bdi>${n}</bdi></li>`).join("")}</ul>
   ${cooked.length?`<h3 class="kitchen-bag-title">وجبات مطبوخة</h3><ul class="bag-list kitchen-list">${cooked.map(r=>`<li>${mealPicture(r)}<div><b>${r.name} · ${r===HUNT?.meal?h.stew:mealsData()[r.id]}</b><small>يعيد حتى ${mealEnergy(r)} طاقة</small></div><button type="button" class="secondary" id="eat-${r.id}" ${energy()>=100?"disabled":""}>تناول</button></li>`).join("")}</ul>`:""}
  </div>
  <footer class="facility-footer"><div class="building-actions">
   ${fieldGuideAvailable()?`<button class="secondary" type="button" id="bagFieldGuide">${glyph("book")} دليل الميدان</button>`:""}
   ${LOOT?`<button class="secondary" id="bagGuide">${glyph("book")} دليل الملتقطات</button>`:""}
   <button class="secondary" id="bagShop">${glyph("warehouse")} متجر الملجأ</button>
   <button class="primary" id="bagClose">${glyph("play")} متابعة اللعب</button>
  </div></footer>
 </div>`);
 if(atBagStorage())$("bagDepotLink").onclick=showBagStorage;
 if(vehicleEnabled()&&vehicleMissionAvailable()&&$("bagVehicleOpen"))$("bagVehicleOpen").onclick=showVehicle;
 for(const r of cooked)$("eat-"+r.id).onclick=()=>eatMeal(r.id);
 if($("huntBowShop"))$("huntBowShop").onclick=()=>openBowSupplies(showBackpack);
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
 const atCamp=withinCamp(game.player)&&game.phase==="day"&&!game.work&&!game.driving;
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
 if(action==="tune")playSfx("radio",{gain:.45});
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
 if(game?.doorTrial){showDoorPause();return;}
 if(game?.hordeCardTrial){showHordeCardPanel();return;}
 if(game?.lab){showLabPause();return;}
 if(game?.photoStudio){showPhotoPanel();return;}
 if(game?.fogRescue){showFogPause();return;}
 if(game?.buildTrial){showConstructionPause();return;}
 showModal(`<h2>إيقاف مؤقت</h2><p>تقدّم الملجأ محفوظ، والحشد يتوقف أثناء التوقف.</p><small>الإصدار ${BUILD_REV}</small><button class="primary" id="resume"><img class="ui-glyph" src="assets/ui/icons/play.webp" alt="" draggable="false"> متابعة</button><button class="secondary" id="exitGame">${glyph("save")}حفظ والعودة</button><button class="secondary" id="pauseSound">${glyph(sound?"sound-on":"sound-off")}${sound?"كتم الصوت":"تفعيل الصوت"}</button><button type="button" class="secondary" id="pauseMix">إعدادات الصوت</button>${missionsAllowed()?'<button type="button" class="secondary" id="pauseMissions" data-no-i18n>'+glyph("book")+defenseText("المهام","Missions")+'</button>':""}${buildQueuePauseButton()}<button class="secondary" id="pauseShop">${glyph("warehouse")}متجر الملجأ</button><button class="secondary" id="pausePiAccount">${glyph("account")} حساب Pi Network</button>`);
 $("resume").onclick=resumeGame;
 window.LastShelterGameAudio?.menu?.(true);
 $("pauseSound").onclick=toggleSound;
 if($("pauseMix"))$("pauseMix").onclick=()=>showAudioMix(showPausePanel);
 if($("pauseMissions"))$("pauseMissions").onclick=()=>showMissions();
 bindBuildQueuePauseButton();
 $("pauseShop").onclick=()=>openPiShop(true);
 $("pausePiAccount").onclick=()=>openPiAccount(true);if(PI_MODE)$("pausePiAccount").hidden=true;
 $("exitGame").onclick=()=>{
  if(!game?.paused)return;
  const currentGame=game;
  const backToMenu=()=>{persist();game?.carFX?.sfx?.destroy();document.body.classList.remove("vehicle-driving");closeModal();cancelAnimationFrame(raf);game=null;show("home");refreshHome()};
  const backToPause=()=>{showPausePanel();$("exitGame")?.focus();};
  showModal(`<section role="alertdialog" aria-modal="true" aria-labelledby="exitConfirmTitle" aria-describedby="exitConfirmText" data-no-i18n>
   <h2 id="exitConfirmTitle">${defenseText("الخروج من اللعبة؟","Leave the game?")}</h2>
   <p id="exitConfirmText">${defenseText("سيُحفظ تقدّمك وتعود إلى القائمة الرئيسية.","Your progress will be saved and you’ll return to the main menu.")}</p>
   <button type="button" class="primary" id="exitCancel">${defenseText("إلغاء","Cancel")}</button>
   <button type="button" class="secondary" id="exitConfirm">${defenseText("حفظ وخروج","Save and exit")}</button>
  </section>`);
  window.LastShelterGameAudio?.menu?.(true);
  $("exitCancel").onclick=backToPause;
  $("exitConfirm").onclick=()=>{if(game===currentGame&&game.paused)backToMenu();};
  $("exitCancel").focus();
 };
}
$("pauseBtn").onclick=()=>{
 if(freezeForPanel())showPausePanel();
};
$("sideStory").onclick=openStory;
 $("homeStory").onclick=()=>{if(STORY&&WORLD&&!game)startCampaign(openStory);};
$("homeStory").hidden=!STORY||!WORLD;
$("sideWall").onclick=()=>{if(!game?.lab)showWallExpansion()};
$("sideFarm").onclick=()=>{if(!game?.lab)openFarm()};
if($("farmNearby"))$("farmNearby").onclick=useFarmNearby;
$("sideMissions").onclick=openMissions;
if($("worldMissionOffer"))$("worldMissionOffer").onclick=openMissionOffer;
if($("rebuildLive"))$("rebuildLive").onclick=openRebuild;
$("missionInteract").onclick=()=>{
 const m=missionActive();
 if(!m||game.paused||game.work||game.homeRoom||game.driving||game.towerRide||game.phase!=="day"||!missionNear(m.target,missionCtx()))return;
 if(m.status==="ready"||m.step?.speaker){game.missionTab=m.contract?"contracts":"original";openMissions();}
 else if(m.step?.type==="search")missionResult(MISSIONS.advance(save.missions,{type:"search"},missionCtx()),{explain:true});
};
if($("vehicleInteract"))$("vehicleInteract").onclick=interactVehicle;
if($("driveExitRing"))$("driveExitRing").onclick=interactVehicle;
if($("towInteract"))$("towInteract").onclick=()=>useTow();
$("worldClock").onclick=cycleHelp;
if(!PI_MODE&&document.body.dataset?.originalAudit==="2"){
 const dock=window.LastShelterSideShortcuts;
 let uiStorage;try{uiStorage=window.localStorage;}catch{}
 if(dock)for(const [side,id] of [["left","sideFold"],["right","sideFoldRight"]]){
  dock.mount({nav:$("shelterShortcuts"),button:$(id),side,items:dock.rails[side].map($).filter(Boolean),storage:uiStorage,language:defenseLanguage});
 }
 const reward=$("sideRewardAd");
 if(reward&&PI_NETWORK){
  reward.hidden=false;
  reward.onclick=()=>{if(game&&!game.paused&&!game.ended&&!game.lab&&!game.vehicleLab&&freezeForPanel())openPiShop();};
 }else if(reward){
  const copy=()=>{
   const label=defenseText("متجر الجواهر","Gem Shop");
   reward.setAttribute("aria-label",label);reward.title=label;
  };
  reward.hidden=false;copy();
  window.addEventListener("shelterlanguagechange",copy);
  reward.onclick=()=>{
   if(!game||game.paused||game.ended||game.lab||game.vehicleLab||game.photoStudio||arenaSave||constructionSave)return;
   if(freezeForPanel())showGemShop();
  };
 }
}
$("sideMap").hidden=!WORLD;
$("sideMap").onclick=()=>{if(!game?.lab&&WORLD&&freezeForPanel())showExpedition()};
$("homePiAccount").onclick=()=>openPiAccount();if(PI_MODE)$("homePiAccount").hidden=true;
$("sideCrew").onclick=()=>openCrew();
$("sideBag").onclick=()=>{if(!game?.lab&&freezeForPanel())showBackpack()};
function openLeaderboard(){
 if(game?.hordeCardTrial)return false;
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
const TRIAL_STOCK=Object.freeze({wood:12000,scrap:12000,stone:12000,med:40,energy:2400,coins:2500});
/* Standalone rescue trial: the real world and movement, a disposable save and a local script. */
const FOG_RESCUE=window.LastShelterFogRescue;
const fogAr=()=>defenseLanguage()==="ar";
const fogCopy=id=>FOG_RESCUE.txt(id,fogAr());
const FOG_BOUNDS={left:31845,right:32600,top:11692,bottom:12254};
const FOG_TYPES=["lurker","runner","crawler","armored","walker"];
function updateChallengeHome(){
 const button=$("homeChallenges");
 if(!button)return;
 button.hidden=PI_MODE||!FOG_RESCUE||!LAND?.passengerStation||!ROSTER;
 if($("challengeHomeLabel"))$("challengeHomeLabel").textContent=localizedUiText("التحديات","Challenges");
}
/* The campaign scene is separate from the repeatable, no-cost station expedition. */
const FOG_CHAPTER_LEVEL=2;
const fogCampaignStatus=(r=save)=>["offered","rescued"].includes(r?.fogCampaign)?r.fogCampaign:"new";
const FOG_DOCK_LINES=[
 ["يونس","أنا يونس. عدت لتوّي من محطة الحديد. قبل ما يغطي الضباب السكة، لمحت ثلاث ومضات من الرصيف.","Younes","I’m Younes. I just got back from Ironworks station. Before the fog swallowed the tracks, I saw three flashes from the platform."],
 ["الناجي","ثلاث ومضات؟ يعني أن أحدًا هناك يريد أن نراه.","Survivor","Three flashes? Someone wants us to see them."],
 ["يونس","سمعت صوت امرأة تقول إنها عالقة عند المقعد وساقها مصابة. ما عرفت اسمها. إذا قررت تروح، أسبقك من طريق الخدمة وأشعل مصباح الإخلاء. عندنا فرصة قبل الظلام.","Younes","A woman called in. She’s stuck by the bench with an injured leg. I didn’t get her name. If you go, I’ll take the service path ahead of you and light the extraction lamp. We have a chance before dark."]
];
function fogEligible(g){
 return !PI_MODE&&!!FOG_RESCUE&&!!LAND?.passengerStation&&!!ROSTER&&!!g&&!g.lab&&!g.buildTrial&&!g.photoStudio&&account()>=FOG_CHAPTER_LEVEL;
}
function fogArrivalPanel(q){
 const box=$("fogArrival");if(!box)return;
 box.hidden=!q;if(!q)return;
 const kicker=$("fogArrivalKicker"),speaker=$("fogArrivalSpeaker"),line=$("fogArrivalLine");
 const r=q.beat>=0?FOG_DOCK_LINES[q.beat]:null,ar=fogAr();
 const text=(el,t)=>{if(el&&el.textContent!==t)el.textContent=t;};
 box.dir=ar?"rtl":"ltr";
 text(kicker,defenseText("وصول المستكشف · المستوى 2","The scout returns · Level 2"));
 text(speaker,r?r[ar?0:2]:"");
 text(line,r?r[ar?1:3]:defenseText("خطوات سريعة عند الملجأ… يونس يقترب.","Hurried footsteps near the shelter… Younes is approaching."));
}
function startFogArrival(g=game){
 if(!fogEligible(g)||g.phase!=="day"||g.ended||g.paused||g.work||g.driving||g.towerRide||g.defenseBriefing||g.fortVisit||g.fogArrival||!withinCamp(g.player)||fogCampaignStatus()!=="new")return false;
 const p=g.player;
 if(g.zombies.some(z=>!z.dead&&Math.hypot(z.x-p.x,z.y-p.y)<240))return false;
 const obs=solids(p),r=11;
 const starts=[[.1,128],[-115,45],[115,45],[-84,-97],[84,-97]].map(([x,y])=>({x:p.x+x,y:p.y+y,r}));
 const goals=[[0,36],[-35,12],[35,12],[0,-37]].map(([x,y])=>({x:p.x+x,y:p.y+y}));
 let scene;
 for(const a of starts){
  if(!withinCamp(a)||obs.some(o=>hits(a.x,a.y,r,o)))continue;
  const path=planWorkRoute(a,goals,obs);
  if(!path)continue;
  scene={actor:{...a,id:"scout",dx:p.x-a.x,dy:p.y-a.y,action:"run"},route:path.route.slice(),time:0,lineAge:0,beat:-1,stuck:0};break;
 }
 if(!scene){g.fogArrivalRetry=2.4;return false;}
 window.LastShelterCrewArt?.preload("scout");
 g.fogArrival=scene;g.fogGuest=scene.actor;p.visualGait="idle";p.fire=0;
 keys={};resetPad();clearAttack();fogArrivalPanel(scene);
 return true;
}
function tickFogArrival(g,dt){
 const q=g.fogArrival,p=g.player,a=q.actor;
 q.time+=dt;
 if(q.route.length){
  const at=q.route[0],dx=at.x-a.x,dy=at.y-a.y,d=Math.hypot(dx,dy);
  if(d<1){q.route.shift();return;}
  const ox=a.x,oy=a.y,step=Math.min(d,112*dt);moveBody(a,dx*step/d,dy*step/d,solids(a));
  const moved=Math.hypot(a.x-ox,a.y-oy);a.dx=dx/d;a.dy=dy/d;a.action=moved>.02?"run":"idle";a.moveSpeed=112;
  q.stuck=moved<.03?q.stuck+dt:0;
  if(q.stuck>1.2||q.time>8){g.fogArrival=null;g.fogGuest=null;g.fogArrivalRetry=5;fogArrivalPanel(null);}
  return;
 }
 a.action="idle";const dx=a.x-p.x,dy=a.y-p.y;
 const d=Math.max(1,Math.hypot(dx,dy));p.dirX=dx/d;p.dirY=dy/d;a.dx=-dx/d;a.dy=-dy/d;
 q.lineAge+=dt;
 const beat=q.lineAge<4.7?0:q.lineAge<7.45?1:2;
 if(beat!==q.beat){q.beat=beat;fogArrivalPanel(q);playSfx("radio",{gain:beat===0?.42:.26});}
 if(q.lineAge>=14.45){
  save.fogCampaign="offered";g.fogArrival=null;fogArrivalPanel(null);persist();refreshFogCampaign(g);
  toast(defenseText("يونس ينتظر قرارك · نداء وسط الضباب","Younes is waiting · A Call Through the Fog"));
 }
}
function refreshFogCampaign(g){
 const b=$("fogCampaignOffer");if(!b)return;
 b.hidden=!(fogEligible(g)&&g.phase==="day"&&!g.driving&&!g.towerRide&&fogCampaignStatus()==="offered");
 if(!b.hidden)b.textContent=fogCopy("title");
}
function offerFogCampaign(){
 const g=game;
 if(!fogEligible(g)||g.phase!=="day"||g.work||g.driving||g.towerRide||fogCampaignStatus()!=="offered"||!freezeForPanel())return false;
 const ar=fogAr();showModal(`<div class="building-panel facility-sheet" data-no-i18n dir="${ar?"rtl":"ltr"}">
 <header class="facility-header"><div><small class="fog-title">${defenseText("المستوى 2 · مهمة إنقاذ","Level 2 · Rescue mission")}</small><h2>${fogCopy("title")}</h2></div></header>
 <div class="bag-body"><p>${defenseText("ناجية مصابة عالقة عند رصيف محطة الحديد. يونس سيسبقك ويشعل مصباح الإخلاء قرب ممر الخدمة. حقيبة الإسعاف جاهزة، ولن تُسحب موارد من مخزونك.","An injured survivor is stranded on the Ironworks platform. Younes will go ahead and light the extraction lamp by the service path. The field kit is ready; nothing is taken from your inventory.")}</p></div>
 <footer class="facility-footer"><div class="building-actions"><button type="button" class="primary" id="fogDepart">${defenseText("انطلق إلى المحطة","Leave for the station")}</button><button type="button" class="secondary" id="fogLater">${defenseText("لاحقًا","Later")}</button></div></footer></div>`);
 $("fogLater").onclick=resumeGame;
 $("fogDepart").onclick=()=>{
  if(game!==g||!g.paused||fogCampaignStatus()!=="offered")return;
  persist();cancelAnimationFrame(raf);closeModal();game=null;
  if(!startFogRescue({campaign:true})){game=g;show("gameScreen");resumeGame();}
 };
 return true;
}
if($("fogCampaignOffer"))$("fogCampaignOffer").onclick=offerFogCampaign;

function startHordeCardTrial(){
 if(game||arenaSave||constructionSave||PI_MODE||!DEFENSE||!CYCLE||!ROSTER||!CREW||!playerMayEnter("horde"))return false;
 const record=structuredClone(defaults),sites=allWallSites().filter(w=>w.ring===0),gate=sites.find(w=>w.gate);
 if(!gate)return false;
 record.accountXP=accountNeed(20);record.playerXP=playerNeed(12);record.night=10;
 Object.assign(record.upgrades,{hq:6,wall:4,bench:1,health:1});
 record.energy=100;record.energyDay=Date.now();record.med=5;record.soundEnabled=save.soundEnabled;
 record.armory=readArmory({armory:{owned:{pistol:true,rifle:true},equipped:"rifle",ammo:180,bow:true,arrows:40}});
 record.defensePrep={step:DEFENSE.stages.length,ring:0,trenchDone:5};
 record.defenseBriefed=true;
 for(const role of CREW.roles)if(CREW.recruit(record.crew,role.id,20))CREW.assign(record.crew,role.id,true);
 const edge=rect(gate);
 record.base={layout:BASE_LAYOUT,phase:"day",player:{x:edge.x,y:edge.y-64,dirY:1},
  walls:sites.map(w=>({site:w.id,hp:255,open:false})),ever:sites.map(w=>w.id)};
 // arenaSave isolates all persistent progress while using the real campaign raid rules (not construction timing).
 arenaSave=save;save=record;closeModal();unlockSound(true);
 if(enterWorld("horde")===false||!game){save=arenaSave;arenaSave=null;showChallengeMenu();return false;}
 game.hordeCardTrial=true;
 document.body.classList.add("horde-card-trial");
 if(!hordeReady()||!freezeForPanel()){exitHordeCardTrial();return false;}
 openHordeWarning();return true;
}
function exitHordeCardTrial(back=true){
 if(!game?.hordeCardTrial||!arenaSave)return false;
 const original=arenaSave;
 cancelAnimationFrame(raf);closeModal();game=null;save=original;arenaSave=null;
 document.body.classList.remove("horde-card-trial");
 sound=save.soundEnabled!==false;syncSoundControl();show("home");refreshHome(true);
 if(back)showChallengeMenu();
 return true;
}
function retryHordeCardTrial(){if(exitHordeCardTrial(false))startHordeCardTrial();}
function showHordeCardPanel(result=null){
 const ar=fogAr(),stat=save.hordeChallenge;
 showModal(`<section class="building-panel facility-sheet" data-no-i18n dir="${ar?"rtl":"ltr"}">
 <header class="facility-header"><div><small class="fog-title">${defenseText("تحدّي القطيع · تجربة مستقلة","Horde challenge · Isolated trial")}</small>
 <h2>${result==="won"?defenseText("صمد الملجأ","Shelter defended"):result==="lost"?defenseText("سقط ملجأ التجربة","Trial shelter overrun"):defenseText("توقّف التحدّي مؤقتًا","Challenge paused")}</h2></div></header>
 <div class="bag-body"><p>${defenseText("هذه المعركة لا تغيّر مواردك أو تقدّم القصة.","This battle does not affect your resources or campaign progress.")}</p>${result&&stat?`<p>${defenseText("الزومبي القادمون","Incoming zombies")} <bdi>${stat.sent} / ${hordeRules(stat).maximum}</bdi> · ${defenseText("اعترضتهم الدفاعات","Intercepted by defenses")} <bdi>${stat.blocked}</bdi></p>`:""}</div>
 <footer class="facility-footer"><div class="building-actions">${result?"":`<button class="primary" type="button" id="hordeCardResume">${defenseText("متابعة","Resume")}</button>`}
 <button class="secondary" type="button" id="hordeCardAgain">${defenseText("إعادة التجربة","Retry challenge")}</button>
 <button class="secondary" type="button" id="hordeCardExit">${defenseText("العودة للتحديات","Back to challenges")}</button></div></footer></section>`);
 if($("hordeCardResume"))$("hordeCardResume").onclick=resumeGame;
 $("hordeCardAgain").onclick=retryHordeCardTrial;$("hordeCardExit").onclick=()=>exitHordeCardTrial();
}

const DOOR=window.LastShelterBehindDoor;
const doorText=k=>DOOR.text(k,fogAr());
const doorFoes=[["lurker",32350,12386,2.3],["sprinter",32326,12476,5.8],["drifter",32394,12589,9],["crawler",32270,12545,14],["welder",32226,12610,20]];
const doorExitFoes=[["drifter",31596,12651,2.2],["lurker",31646,12287,5.6],["crawler",31715,12682,9.5]];
const doorAssets=["ironworks-loading","ironworks-assembly","ironworks-box-rust","ironworks-freight"];
const doorSounds=["door_knock","door_latch","door_alarm","radio","heal"];
function warmDoor(){if(sound){unlockSound(true);window.LastShelterGameAudio?.warm?.(doorSounds);}}
function applyDoorTravel(g,dt){
 const s=g.doorTrial;
 const ready=s.art?.length&&s.art.every(im=>im.complete&&im.naturalWidth)&&DOOR.injuryReady();
 if(s.assetState==="pending"&&s.age>=2.6&&ready){
  Object.assign(g.player,{...DOOR.P.start,dirX:0,dirY:-1});s.stage="trace";s.age=0;s.assetState="ready";
  g.barricades=[];g.wallSites=[];g.crewActors={};placeOnFreeGround(g.player);
  s.events.push("radio");return;
 }
 if(s.assetState==="pending"&&s.age>=18)s.assetState="failed";
}
function makeDoorEnemy(g,id,x,y,quiet=false){
 const z=ROSTER.make(id,x,y,1,.51*(g.zombies.length+1));if(!z)return null;
 z.damage=Math.min(11,z.damage);z.doorQuiet=quiet;
 placeOnFreeGround(z);g.zombies.push(z);return z;
}
function startDoorTrial(){
 if(game||constructionSave||arenaSave||PI_MODE||!DOOR||!LAND||!ROSTER||!playerMayEnter("door"))return false;
 const profile=structuredClone(defaults);
 const sites=allWallSites().filter(f=>f.ring===0);
 profile.upgrades.hq=4;
 profile.base={layout:BASE_LAYOUT,phase:"day",player:{...DOOR.P.camp,dirY:-1},walls:sites.map(w=>({site:w.id,hp:210,open:false})),ever:sites.map(w=>w.id)};
 profile.med=2;profile.soundEnabled=save.soundEnabled;
 profile.armory=readArmory({armory:{owned:{rifle:true},equipped:"rifle",ammo:36}});
 constructionSave=save;save=profile;
 closeModal();warmDoor();DOOR.preloadInjured();window.LastShelterCrewArt?.preload(["builder","scout","medic"]);
 window.LastShelterZombieArt?.preload([...doorFoes,...doorExitFoes].map(x=>x[0]));
 LAND.landmarkAssets?.(doorAssets);
 LAND?.prefetch?.({x:DOOR.P.door.x-420,y:DOOR.P.door.y-420},840,840);
 if(enterWorld("door")===false||!game){save=constructionSave;constructionSave=null;showChallengeMenu();return false;}
 const g=game;g.doorTrial=DOOR.create();g.crewActors={
  scout:{id:"scout",x:858,y:661,r:11,dx:1,dy:1,action:"idle"},
  medic:{id:"medic",x:799,y:666,r:11,dx:1,dy:1,action:"idle"}
 };
 g.zombies=[];g.rocks=[];g.trees=[];g.forage=[];g.caches=[];g.supplies=[];g.deer=null;g.work=null;
 g.health=g.maxHealth=100;placeOnFreeGround(g.player);
 document.body.classList.add("behind-door-active");refreshDoorHud(g);return true;
}
function exitDoorTrial(back=true){
 if(!game?.doorTrial||!constructionSave)return false;
 document.body.classList.remove("behind-door-active");
 if($("doorHud"))$("doorHud").hidden=true;
 const ok=exitConstructionTrial();
 if(ok&&back)showChallengeMenu();
 return ok;
}
function showDoorPause(result=null){
 const s=game?.doorTrial;if(!s)return;
 const title=result==="win"?defenseText("وصلتم إلى الإخلاء","Extraction reached"):result==="fail"?defenseText("لم يكتمل الإخلاء","Extraction failed"):doorText("title");
 const copy=doorText(result==="win"?(s.cart?"wonLoud":"wonQuiet"):result==="fail"?"fail":"pause");
 showModal(`<section class="building-panel facility-sheet" data-no-i18n dir="${fogAr()?"rtl":"ltr"}"><header class="facility-header"><div><small class="fog-title">${doorText("tag")}</small><h2>${title}</h2></div></header>
 <div class="bag-body"><p>${copy}</p></div><footer class="facility-footer"><div class="building-actions">
 ${result?"":'<button type="button" class="primary" id="doorResume">'+doorText("resume")+'</button>'}
 <button type="button" class="secondary" id="doorRetry">${doorText("restart")}</button><button type="button" class="secondary" id="doorExit">${doorText("leave")}</button>
 </div></footer></section>`);
 if($("doorResume"))$("doorResume").onclick=resumeGame;
 $("doorRetry").onclick=()=>{if(exitDoorTrial(false))startDoorTrial();};
 $("doorExit").onclick=()=>exitDoorTrial();
}
function refreshDoorHud(g){
 const s=g.doorTrial,box=$("doorHud");if(!box)return;
 box.hidden=s.stage==="win"||s.stage==="fail";if(box.hidden)return;
 box.dir=fogAr()?"rtl":"ltr";box.classList.toggle("door-alarm",s.alarm);box.classList.toggle("door-travel",s.stage==="travel");
 const set=(el,text)=>{if(el&&el.textContent!==text)el.textContent=text;};
 set($("doorHudTitle"),doorText("title"));
 const audioButton=$("door-sound");if(audioButton){set(audioButton,doorText(sound?"mute":"unmute"));audioButton.setAttribute("aria-pressed",String(sound));}
 const state=$("doorStageNote");
 const txt=s.stage==="hold"?defenseText("الإخلاء خلال ","Extraction in ")+Math.max(0,Math.ceil((s.alarm?15:6)-s.age))+"s"
  :s.actor&&!s.actor.away?defenseText("حالة سامر: ","Samer: ")+Math.max(0,Math.ceil(s.injury))+"%":"";
 if(state){state.hidden=!txt;set(state,txt);}set($("doorHudLine"),doorText(DOOR.dialogue(s,g.player)));
 set($("health"),Math.max(0,Math.ceil(g.health))+" / "+g.maxHealth);set($("kills"),String(g.kills));
 const opts=DOOR.actions(s,g.player);
 for(const id of ["radioCall","nextBeat","packKit","departGate","retryLoad","inspect","selectQuiet","selectPower","unlatch","switch","bandage","load","signalNeda"]){
  const b=$("door-"+id);if(!b)continue;b.hidden=!opts.includes(id);set(b,doorText(id));
 }
}
function doorInteract(id){
 const g=game,s=g?.doorTrial;if(!s||g.paused||!DOOR.action(s,g.player,id))return false;
 if(id==="departGate"||id==="retryLoad"){
  warmDoor();s.art=LAND.landmarkAssets?.(doorAssets,id==="retryLoad")??[];
  DOOR.preloadInjured(id==="retryLoad");
 }
 if(id==="bandage"){clearAttack();keys={};resetPad();}
 if(s.actor&&!g.crewActors.builder){
  const stand={x:s.actor.x,y:s.actor.y+8};
  if(solids(s.actor).some(b=>hits(s.actor.x,s.actor.y,s.actor.r,b)))Object.assign(s.actor,stand);
  g.crewActors.builder=s.actor;
 }
 if(id==="load")s.trolley={...DOOR.P.cart};
 refreshDoorHud(g);return true;
}
const distanceToDoorActor=(p,a)=>Math.hypot(p.x-a.x,p.y-a.y);
function doorFollow(g,dt){
 const s=g.doorTrial,p=g.player,a=s.actor;if(!a||a.away)return;
 if(["opening","aid","treating"].includes(s.stage)){a.action="idle";a.moveSpeed=0;return;}
 const ready=["cover","escape","hold"].includes(s.stage),gap=ready?(s.cart?31:25):0;
 const dock=s.alarm?DOOR.P.cart:{x:DOOR.P.workerQuiet.x,y:DOOR.P.workerQuiet.y+23};
 if(ready&&(!s.trail.length||!DOOR.near(s.trail.at(-1),p,12))){
  s.trail.push({x:p.x,y:p.y});if(s.trail.length>75)s.trail.shift();
 }
 const obs=solids(a);
 let target=ready?p:dock;
 if(ready&&!DOOR.near(a,p,gap+2)&&zombieTrace(a,p,a.r,obs)){
  target=[...s.trail].reverse().find(q=>!DOOR.near(q,a,9)&&!zombieTrace(a,q,a.r,obs))||
    {x:a.x,y:a.y+12};
 }
 const dx=target.x-a.x,dy=target.y-a.y,d=Math.hypot(dx,dy),keep=target===p?gap:4;
 const speed=s.cart?77:Math.min(82,Math.max(52,50+distanceToDoorActor(p,a)*.18)),amount=Math.min(Math.max(0,d-keep),speed*dt);
 const ox=a.x,oy=a.y;
 if(d>.2&&amount>0){moveBody(a,dx/d*amount,dy/d*amount,obs);a.dx=dx/d;a.dy=dy/d;}
 a.moveSpeed=speed;a.action=Math.hypot(a.x-ox,a.y-oy)>.04?"walk":"idle";
 if(s.trolley){
  const q=s.trolley;q.r=8;
  const aim={x:p.x-(p.dirX||0)*22,y:p.y-(p.dirY||0)*20},x=aim.x-q.x,y=aim.y-q.y,d=Math.hypot(x,y);
  if(d>.8){const k=Math.min(d,110*dt)/d;moveBody(q,x*k,y*k,solids(q));}
 }
}
function tickDoorTrial(g,dt){
 const s=g.doorTrial,p=g.player,px=p.x,py=p.y;
 const lock=s.stage==="travel"||s.stage==="treating"||s.stage==="brief1"||s.stage==="brief2";
 const {dx,dy,pace}=lock?{dx:0,dy:0,pace:0}:movementIntent();
 const step=controlledFootStep(p,pace,dt)*(s.cart?.66:s.actor&&!s.actor.doorInjured?.79:1);
 p.fire=Math.max(0,p.fire-dt);
 if(pace){moveBody(p,dx*step,dy*step);p.dirX=dx;p.dirY=dy;}
 const moved=Math.hypot(p.x-px,p.y-py);
 p.visualGait=moved>.035?(pace>=WALK_GAIT_THRESHOLD&&!s.cart?"run":"walk"):"idle";
 p.visualStride=moved>.035?((p.visualStride||0)+moved/playerStrideLength(p.visualGait))%1:0;
 if(moved>.035)updatePlayerFootfall(g,moved,pace);
 tickAxe(g,dt);tickPlayerBow(g,dt);if(!lock&&keys.attack)attackCurrent();
 g.elapsed=(g.elapsed||0)+dt;g.dayElapsed=g.elapsed;
 tickBullets(g,dt);ageFalls(g,dt);
 doorFollow(g,dt);
 if(s.stage==="travel")applyDoorTravel(g,dt);
 if(!DOOR.inCamp(s)){
  if(!s.quietSpawn){
   s.quietSpawn=1;
   makeDoorEnemy(g,"lurker",31838,12648,true);
   makeDoorEnemy(g,"crawler",32395,12448,true);
  }
  if(s.alarm&&s.spawn<doorFoes.length){
   const [id,x,y,at]=doorFoes[s.spawn];
   if(s.threatTime>=at&&!DOOR.near(p,{x,y},110)){s.spawn++;makeDoorEnemy(g,id,x,y);}
  }
  if(s.stage==="hold"&&s.alarm&&(s.exitSpawn||0)<doorExitFoes.length){
   const n=s.exitSpawn||0,[id,x,y,at]=doorExitFoes[n];
   if(s.age>=at){s.exitSpawn=n+1;makeDoorEnemy(g,id,x,y);}
  }
  for(const z of g.zombies){
   if(z.dead)continue;
   if(z.doorQuiet&&!z.doorAlert&&!s.alarm&&!DOOR.near(z,p,72)&&(!s.actor||s.actor.away||!DOOR.near(z,s.actor,56)))continue;
   z.doorAlert=true;tickZombie(g,z,dt,null);
   z.aidHit=Math.max(0,(z.aidHit||0)-dt);
   if(s.actor&&!s.actor.away&&!z.aidHit&&DOOR.near(z,s.actor,z.r+12)&&!zombieTrace(z,s.actor,1,solids(z))){
    s.injury=Math.max(0,s.injury-7);z.aidHit=1.3;z.isStriking=true;zombieSound("zombiePlayerImpact",z,.65);
   }
  }
 }
 if(g.damageFlash>0)g.damageFlash-=dt;
 DOOR.tick(s,p,dt,g.health);
 if(s.alarm&&s.threatTime>5&&s.threatTime<17&&(!s.lastHorn||s.threatTime-s.lastHorn>=5.3)){
  s.lastHorn=s.threatTime;s.events.push("power");
 }
 for(const cue of s.events.splice(0)){
  const pan=Math.max(-.8,Math.min(.8,(DOOR.P.door.x-p.x)/210));
  if(cue==="power")playSfx("door_alarm",{gain:.96,pan});
  else if(cue==="knock")playSfx("door_knock",{gain:.95,pan,rate:1-(s.knock%3)*.035});
  else if(cue==="latch")playSfx("door_latch",{gain:.74,pan});
  else if(cue==="heal")playSfx("heal",{gain:.60});
  else if(cue==="load")playSfx("metal_gate",{gain:.38});
  else if(cue==="radio")playSfx("radio",{gain:.58,pan:0});
 }
 refreshDoorHud(g);
 if(s.stage==="win"||s.stage==="fail"){
  g.paused=true;g.ended=true;cancelAnimationFrame(raf);clearAttack();showDoorPause(s.stage);
 }
}
for(const id of ["radioCall","nextBeat","packKit","departGate","retryLoad","inspect","selectQuiet","selectPower","unlatch","switch","bandage","load","signalNeda"]){
 const button=$("door-"+id);if(button)button.onclick=()=>doorInteract(id);
}

if($("door-sound"))$("door-sound").onclick=()=>{toggleSound();if(game?.doorTrial){
 warmDoor();refreshDoorHud(game);if(sound&&game.doorTrial.alarm)playSfx("door_alarm",{gain:.80});
}};
function showChallengeMenu(){
 if(game||PI_MODE||!FOG_RESCUE||!LAND?.passengerStation)return;
 const ar=fogAr(),locked=account()<FOG_CHAPTER_LEVEL;
 showModal(`<div class="building-panel facility-sheet" dir="${ar?"rtl":"ltr"}" data-no-i18n>
 <header class="facility-header"><div><h2 class="facility-title">${ar?"التحديات":"Challenges"}</h2><p>${fogCopy("safe")}</p></div></header>
 <div class="bag-body">${window.LastShelterInteriorTrial?`<article class="fog-card"><small>${defenseText("تجربة مستقلة · اللوت في الداخل","Standalone trial · Loot indoors")}</small><h3>${defenseText("تفتيش البيوت","House Search")}</h3><p>${defenseText("ادخل بيتين ومخزنًا من الأبواب واجمع ست مؤن. لا يتغير حفظ القصة.","Enter two homes and a warehouse through their doors and collect six supplies. Your story save is unchanged.")}</p><button class="primary" type="button" id="startInteriorTrial">${defenseText("جرّب دخول البيوت","Try House Search")}</button>${window.LastShelterInteriorTrial.savedCount()?'<button class="secondary" type="button" id="resetInteriorTrial">'+defenseText("جولة جديدة","New run")+'</button>':""}</article>`:""}${DOOR?`<article class="fog-card behind-door-card"><small>${doorText("tag")}</small><h3>${doorText("title")}</h3><p>${doorText("teaser")}</p>
 <button class="primary" type="button" id="startDoorTrial">${defenseText("جرّب الصوت خلف الباب","Play The Sound Behind the Door")}</button></article>`:""}<article class="fog-card"><small>${ar?"محطة الحديد · مهمة إنقاذ":"Ironworks station · Rescue mission"}</small>
 <h3>${fogCopy("title")}</h3><p>${fogCopy("blurb")}</p>
 <p>${locked?defenseText("يفتح في المستوى 2 للحساب.","Unlocks at account level 2."):fogCampaignStatus()==="rescued"?defenseText("اكتمل في القصة · يمكنك إعادة التجربة.","Completed in the story · You can replay it."):""}</p>
 <button class="primary" type="button" id="startFogRescue"${locked?" disabled":""}>${locked?defenseText("مغلق","Locked"):defenseText("جرّب التحدي","Play challenge")}</button></article>
 ${DEFENSE&&CYCLE&&CREW?`<article class="fog-card horde-challenge-card"><small>${defenseText("الملجأ · هجوم من الجنوب","Shelter · Southern assault")}</small>
 <h3>${defenseText("تحدّي القطيع","Horde challenge")}</h3><p>${defenseText("٦٠٠ زومبي في ٣ موجات خلال خمس دقائق من أول ملامسة للدفاعات. بعضهم يهاجم البوابة مباشرة، والفريق يقاتل إلى جانبك. مواجهة القصة تُفتح في المستوى ١٥.","600 zombies in 3 waves over five minutes from first contact. Some attack the gate directly; your crew fights alongside you. The story encounter unlocks at level 15.")}</p>
 <button class="primary" type="button" id="startHordeCardTrial">${defenseText("جرّب تحدّي القطيع","Try the horde challenge")}</button></article>`:""}
 </div>
 <footer class="facility-footer"><button class="secondary" type="button" id="closeChallenges">${ar?"رجوع":"Back"}</button></footer></div>`);
 let selection=0;
 const choices=["startInteriorTrial","resetInteriorTrial","startDoorTrial","startFogRescue","startHordeCardTrial"];
 function trial(id,scope,run){
  const button=$(id);
  if(!button||button.disabled)return;
  button.onclick=async()=>{
   const token=++selection, assets=window.LastShelterAssetLoader;
   const original=button.textContent;
   const disabled=choices.map(k=>$(k)).filter(k=>k&&!k.disabled);
   disabled.forEach(k=>k.disabled=true);
   if(assets&&!assets.readyFor(scope)){button.textContent=defenseText("جارٍ التحميل…","Loading…");await assets.start(scope);}
   if(token!==selection||!button.isConnected||$("modal").classList.contains("hidden")||game){if(selection===token)assets?.hide(scope);return;}
   assets?.hide(scope);button.textContent=original;
   disabled.forEach(k=>k.disabled=false);run();
  };
 }
 function startHouses(reset){
  if(game||PI_MODE||!playerMayEnter("houses"))return;
  closeModal();unlockSound(true);
  window.LastShelterInteriorTrial.open({ar,reset,back:showChallengeMenu,sound:type=>playSfx(type==="loot"?"pickup":"door_latch",{gain:type==="innerDoor"?.28:.44})});
 }
 trial("startInteriorTrial","houses",()=>startHouses(false));
 trial("resetInteriorTrial","houses",()=>startHouses(true));
 trial("startDoorTrial","door",startDoorTrial);
 if(!locked)trial("startFogRescue","fog",()=>startFogRescue());
 trial("startHordeCardTrial","horde",startHordeCardTrial);
 $("closeChallenges").onclick=()=>{selection++;for(const scope of ["houses","door","fog","horde","campaign"])window.LastShelterAssetLoader?.hide(scope);closeModal();};
}
function startFogRescue({campaign=false}={}){
 if(game||constructionSave||arenaSave||PI_MODE||account()<FOG_CHAPTER_LEVEL||!FOG_RESCUE||!LAND?.passengerStation||!ROSTER||WW<FOG_BOUNDS.right||!playerMayEnter(campaign?"campaign":"fog"))return false;
 if(campaign&&fogCampaignStatus()!=="offered")return false;
 const profile=structuredClone(defaults);
 profile.base={layout:BASE_LAYOUT,phase:"day",player:{...FOG_RESCUE.P.start,dirY:-1}};
 profile.med=2;profile.armory=readArmory({armory:{owned:{rifle:true,pistol:true},equipped:"rifle",ammo:30}});
 profile.soundEnabled=save.soundEnabled;
 constructionSave=save;save=profile;
 closeModal();unlockSound(!campaign);window.LastShelterSalmaArt?.preload();window.LastShelterCrewArt?.preload(["guard","scout"]);
 window.LastShelterZombieArt?.preload(FOG_TYPES);
 const start=FOG_RESCUE.P.start;
 LAND?.prefetch?.({x:start.x-500,y:start.y-600},1000,1100);
 enterWorld(campaign?"campaign":"fog");
 if(!game){save=constructionSave;constructionSave=null;return false;}
 const g=game,m=FOG_RESCUE.P;
 g.fogRescue=FOG_RESCUE.create();g.fogRescue.campaign=campaign;g.fogRescue.focus=g.player;g.fogRescue.trail=[];
 if(campaign)FOG_RESCUE.begin(g.fogRescue);
 g.crewActors={
  scout:{...m.guide,id:"scout",dx:1,dy:-.2,action:"idle"},
  rescue:{...g.fogRescue.salma}
 };
 g.crewActors.rescue=g.fogRescue.salma;
 g.wallSites=[];g.zombies=[];g.barricades=[];g.rocks=[];g.trees=[];g.forage=[];g.caches=[];g.supplies=[];g.deer=null;g.work=null;
 placeOnFreeGround(g.player);
 g.maxHealth=100;g.health=100;
 document.body.classList.add("fog-rescue-active");
 refreshFogHud(g);playSfx("radio",{gain:.48});
 return true;
}
function exitFogRescue(backToChallenges=true,returnCampaign=true){
 if(!game?.fogRescue)return false;
 const g=game,campaign=g.fogRescue.campaign;g.fogRescue=null;
 document.body.classList.remove("fog-rescue-active");
 if($("fogHud"))$("fogHud").hidden=true;
 window.LastShelterGameAudio?.stop();
 const ok=exitConstructionTrial();
 if(ok&&campaign&&returnCampaign){persist();enterWorld();}
 else if(ok&&backToChallenges)showChallengeMenu();
 return ok;
}
function retryFogRescue(){const campaign=!!game?.fogRescue?.campaign;if(exitFogRescue(false,false))startFogRescue({campaign});}
function showFogPause(){
 const ar=fogAr();
 showModal(`<div data-no-i18n dir="${ar?"rtl":"ltr"}"><h2>${fogCopy("title")}</h2><p>${ar?"الوقت متوقف.":"The clock is paused."}</p>
 <button class="primary" id="fogResume">${ar?"متابعة":"Resume"}</button>
 <button class="secondary" id="fogPauseRetry">${ar?"إعادة التحدي":"Retry challenge"}</button>
 <button class="secondary" id="fogPauseExit">${game.fogRescue.campaign?defenseText("العودة إلى الملجأ","Back to the shelter"):defenseText("العودة للتحديات","Back to challenges")}</button></div>`);
 $("fogResume").onclick=resumeGame;$("fogPauseRetry").onclick=retryFogRescue;$("fogPauseExit").onclick=()=>exitFogRescue();
}
function fogResult(g){
 const s=g.fogRescue,won=s.phase==="win",ar=fogAr();
 if(won&&s.campaign&&constructionSave){
  // Commit only the story outcome; never serialize the temporary station or its supplies.
  const trial=save,campaign=constructionSave;
  campaign.fogCampaign="rescued";game=null;constructionSave=null;save=campaign;
  try{persist();}finally{game=g;save=trial;constructionSave=campaign;}
 }
 g.paused=true;cancelAnimationFrame(raf);window.LastShelterGameAudio?.stop();
 if($("fogHud"))$("fogHud").hidden=true;
 const route=s.route?fogCopy(s.route):"",time=fmt(Math.min(150,Math.ceil(150-s.time)));
 playSfx(won?"eventVictory":"eventDefeat",{gain:.66});
 showModal(`<div class="building-panel facility-sheet" data-no-i18n dir="${ar?"rtl":"ltr"}">
 <header class="facility-header"><div><small class="fog-title">${fogCopy("title")}</small><h2>${won?fogCopy("won"):ar?"لم يكتمل الإنقاذ":"Rescue incomplete"}</h2></div></header>
 <div class="bag-body"><p>${fogCopy(won?"epilogue":s.result)}</p><p><bdi>${time}</bdi>${route?" · "+route:""}</p><p>${fogCopy("safe")}</p></div>
 <footer class="facility-footer"><div class="building-actions"><button class="primary" id="fogRetry">${ar?"إعادة التحدي":"Retry challenge"}</button><button class="secondary" id="fogExit">${s.campaign?defenseText("العودة إلى الملجأ","Back to the shelter"):defenseText("العودة للتحديات","Back to challenges")}</button></div></footer></div>`);
 $("fogRetry").hidden=won&&s.campaign;
 $("fogRetry").onclick=retryFogRescue;$("fogExit").onclick=()=>exitFogRescue();
}
function fogAction(action){
 const g=game,s=g?.fogRescue;
 if(!s||g.paused||!FOG_RESCUE.interact(s,g.player,action))return false;
 if(action==="aid"){playSfx("heal",{gain:.51});clearAttack();}
 if(action==="signal"){playSfx("eventDiscovery",{gain:.67,pan:.72});playSfx("radio",{gain:.32});}
 if(action==="fast")playSfx("radio",{gain:.35});
 refreshFogHud(g);return true;
}
function refreshFogHud(g){
 const s=g.fogRescue,root=$("fogHud");if(!root)return;
 root.hidden=s.phase==="win"||s.phase==="fail";if(root.hidden)return;
 const set=(id,t)=>{const e=$(id);if(e&&e.textContent!==t)e.textContent=t;};
 root.dir=fogAr()?"rtl":"ltr";root.classList.toggle("fog-brief",s.phase==="brief");root.classList.toggle("fog-low",s.time<=30);
 set("fogTitle",fogCopy("title"));
 set("fogClock",s.phase==="brief"?defenseText("اتصال لاسلكي","Radio contact"):`${fmt(Math.ceil(s.time))}${s.phase==="escort"||s.phase==="treat"?" · "+defenseText("سلمى","Salma")+" "+Math.max(0,s.health):""}`);
 const [name,line]=FOG_RESCUE.line(s,fogAr());set("fogSpeaker",name);set("fogLine",line);
 for(const [id,act,label] of [["fogSkip","skip",defenseText("تخطَّ المقدّمة","Skip intro")],["fogAid","aid",fogCopy("aid")],["fogFast","fast",fogCopy("fast")],["fogSignal","signal",fogCopy("signal")]]){
  const b=$(id);if(!b)continue;b.hidden=!FOG_RESCUE.can(s,g.player,act);set(id,label);
 }
 set("health",Math.max(0,Math.ceil(g.health))+" / "+g.maxHealth);set("kills",String(g.kills));
 set("fogAmmo",defenseText("ذخيرة ","Ammo ")+save.armory.ammo);
}
function fogSpawn(g){
 const s=g.fogRescue,p=g.player,q=s.salma;
 const initial=[[31908,11820],[32277,11775],[32491,11818]];
 const more=s.route==="signal"?[[32547,11914],[32498,12132],[31937,11868]]:[[32003,11862],[32308,11896],[32063,12021],[32484,11903],[32079,12148]];
 const points=initial.concat(more);
 if(s.spawn>=points.length||g.zombies.filter(z=>!z.dead).length>=7)return;
 if(s.phase==="choose"&&s.spawn>=1)return;
 if(s.spawnTime>0)return;
 const [x,y]=points[s.spawn],at={x,y,r:12};
 if(FOG_RESCUE.near(p,at,137)||FOG_RESCUE.near(q,at,82))return;
 const types=FOG_TYPES.filter(id=>ROSTER.get(id));
 if(!types.length)return;
 const z=ROSTER.make(types[s.spawn%types.length],x,y,1,s.spawn*.71);
 if(!z)return;
 z.fogLured=s.route==="signal"&&s.spawn%2===1;z.fogArrival=s.total;
 // Delay non-local reinforcements rather than letting them spawn beside the player.
 if(solids(z).some(b=>hits(z.x,z.y,z.r,b))){s.spawn++;s.spawnTime=.6;return;}
 z.speed*=.88;z.damage=Math.min(12,z.damage);g.zombies.push(z);s.spawn++;s.spawnTime=s.route==="signal"?4.2:2.6;
}
function tickFogRescue(g,dt){
 const s=g.fogRescue,p=g.player,oldPhase=s.phase,beat=s.beat;
 const locked=["brief","bandage","treat"].includes(s.phase);
 const {dx,dy,pace}=locked?{dx:0,dy:0,pace:0}:movementIntent(),px=p.x,py=p.y;
 p.fire=Math.max(0,p.fire-dt);
 if(pace){
  const step=controlledFootStep(p,pace,dt)*(s.phase==="escort"?1:.99);
  moveBody(p,dx*step,dy*step);p.dirX=dx;p.dirY=dy;
 }
 const moved=Math.hypot(p.x-px,p.y-py);
 p.visualGait=moved>.035?(pace>=WALK_GAIT_THRESHOLD?"run":"walk"):"idle";
 p.visualStride=moved>.035?((p.visualStride||0)+moved/playerStrideLength(p.visualGait))%1:0;
 if(moved>.035)updatePlayerFootfall(g,moved,pace);
 const lastPt=s.trail.at(-1);
 if(!lastPt||!FOG_RESCUE.near(p,lastPt,15)){s.trail.push({x:p.x,y:p.y});if(s.trail.length>40)s.trail.shift();}
 tickAxe(g,dt);tickPlayerBow(g,dt);
 if(!locked&&keys.attack)attackCurrent();
 g.dayElapsed=(g.dayElapsed||0)+dt;
 g.elapsed=g.dayElapsed;ageFalls(g,dt);tickBullets(g,dt);
 if(s.phase==="choose"||s.phase==="escort"){
  s.spawnTime=(s.spawnTime??0)-dt;fogSpawn(g);
 }
 for(const z of g.zombies){
  if(z.dead)continue;
  if(s.phase==="treat"||s.phase==="brief")break;
  if(s.route==="signal"&&s.order<2&&s.age<10&&z.fogLured){
   const m=FOG_RESCUE.P.lure,obs=solids(z),ox=z.x,oy=z.y;
   steerZombie(z,m,40*dt,obs,FOG_BOUNDS,g.elapsed,false,true);
   z.lookX=m.x-z.x;z.lookY=m.y-z.y;z.walkX=z.x-ox;z.walkY=z.y-oy;z.isWalking=Math.hypot(z.walkX,z.walkY)>.12;
  }else tickZombie(g,z,dt,null);
  z.fogHit=Math.max(0,(z.fogHit||0)-dt);
  if(!z.fogHit&&["choose","escort"].includes(s.phase)&&FOG_RESCUE.near(z,s.salma,z.r+13)&&!zombieTrace(z,s.salma,1,solids(z))){
   z.fogHit=.95;s.health=Math.max(0,s.health-(z.type==="armored"?11:8));z.isStriking=true;zombieSound("zombiePlayerImpact",z,.62);s.lastCue="hit";
  }
 }
 if(g.damageFlash>0)g.damageFlash-=dt;
 FOG_RESCUE.tick(s,p,dt,{
  playerHealth:()=>g.health,
  cue:id=>playSfx(id==="heal"?"heal":"eventWaypoint",{gain:.53}),
  followPoint(q,dest){
   const obs=solids(q);
   if(!zombieTrace(q,dest,q.r,obs))return dest;
   return [...s.trail].reverse().find(b=>!FOG_RESCUE.near(q,b,11)&&!zombieTrace(q,b,q.r,obs))||dest;
  },
  follow(q,point,delta){
   const dx=point.x-q.x,dy=point.y-q.y,d=Math.hypot(dx,dy),ox=q.x,oy=q.y,speed=(s.health<=20?31:47);
   if(d>.01){const step=Math.min(speed*delta,d);moveBody(q,step*dx/d,step*dy/d);q.dx=dx/d;q.dy=dy/d;}
   const travelled=Math.hypot(q.x-ox,q.y-oy);
   q.fogTravel+=travelled;q.moveSpeed=speed;
   q.fogPose=travelled>.02?"limp":"brace";q.action=travelled>.02?"walk":"idle";
  }
 });
 if(oldPhase!==s.phase||beat!==s.beat){
  if(s.phase==="brief"||s.phase==="search"||s.phase==="choose")playSfx("radio",{gain:.40});
  if(s.phase==="treat"){g.crewActors.scout.action="work";g.crewActors.scout.specialistGesture={action:"work",dx:s.salma.x-g.crewActors.scout.x,dy:s.salma.y-g.crewActors.scout.y};}
  if(s.phase==="escort"&&oldPhase==="treat")g.crewActors.scout.action="idle";
  if(s.phase==="win"||s.phase==="fail")fogResult(g);
 }
 if(s.phase==="treat"){
  const scout=g.crewActors.scout,q=s.salma,dx=q.x-scout.x,dy=q.y-scout.y,d=Math.hypot(dx,dy);
  if(d>20){const step=Math.min(d-20,dt*56);moveBody(scout,dx/d*step,dy/d*step);scout.action="walk";scout.dx=dx;scout.dy=dy;delete scout.specialistGesture;}
  else {scout.action="work";scout.specialistGesture={action:"work",dx,dy};scout.specialistElapsed=s.age;}
 }else if(g.crewActors.scout.specialistGesture){delete g.crewActors.scout.specialistGesture;}
 refreshFogHud(g);
}
if($("homeChallenges"))$("homeChallenges").onclick=showChallengeMenu;
if($("fogSkip"))$("fogSkip").onclick=()=>fogAction("skip");
if($("fogAid"))$("fogAid").onclick=()=>fogAction("aid");
if($("fogFast"))$("fogFast").onclick=()=>fogAction("fast");
if($("fogSignal"))$("fogSignal").onclick=()=>fogAction("signal");
updateChallengeHome();window.addEventListener?.("shelterlanguagechange",updateChallengeHome);

function showConstructionMenu(){
 if(game)return;
 showModal(`<div class="building-panel facility-sheet build-trial-sheet" aria-labelledby="buildTrialTitle">
 <header class="facility-header"><div><h2 class="facility-title" id="buildTrialTitle">${glyph("build")} اختبار البناء والترقية</h2>
 <p>نسخة منفصلة عن الملجأ الأساسي. التغييرات والموارد لا تنتقل إلى حفظك.</p></div></header>
 <div class="bag-body"><div class="building-cost">
 ${costBadge("wood",TRIAL_STOCK.wood,"خشب")}${costBadge("scrap",TRIAL_STOCK.scrap,"خردة")}${costBadge("stone",TRIAL_STOCK.stone,"حجر")}${costBadge("energy",TRIAL_STOCK.energy,"طاقة")}${costBadge("coin",TRIAL_STOCK.coins,"عملات")}
 </div><p>اختر السور الأول لتجربة البناء من الأساس، أو الملجأ الموسّع للوصول إلى المطعم وبقية المنشآت مباشرةً.</p></div>
 <footer class="facility-footer"><div class="building-actions"><button type="button" id="buildTrialWalls" class="secondary">من السور الأول</button>
 <button type="button" id="buildTrialAll" class="primary">الملجأ الموسّع</button>${CAR&&!PI_MODE?`<button type="button" id="buildTrialPickup" class="secondary" data-no-i18n>${localizedUiText("اختبر الشاحنة في الملجأ","Test the pickup at the shelter")}</button>`:""}<button type="button" id="buildTrialWarehouse" class="secondary">المخزن قبل المستوى 10</button><button type="button" id="buildTrialTowers" class="secondary">اختبار الأبراج</button>${DEFENSE&&!PI_MODE?'<button type="button" id="buildTrialDefense" class="secondary">'+localizedUiText("تجربة تجهيزات القطيع","Horde preparation trial")+'</button>':""}<button type="button" id="buildTrialClose" class="secondary">رجوع</button></div></footer></div>`);
 $("buildTrialWalls").onclick=()=>startConstructionTrial(false);
 $("buildTrialAll").onclick=()=>startConstructionTrial(true);
 if(CAR&&!PI_MODE&&$("buildTrialPickup"))$("buildTrialPickup").onclick=()=>startConstructionTrial(true,false,false,false,true);
 $("buildTrialWarehouse").onclick=()=>startConstructionTrial(true,true);
 $("buildTrialTowers").onclick=startTowerTrial;
 if($("buildTrialDefense"))$("buildTrialDefense").onclick=()=>{
  if(!startConstructionTrial(true,false,true))return;
  const bench=facilities().find(f=>f.id==="bench");
  game.defenseTrial=true;
  if(bench){game.player.x=bench.x;game.player.y=bench.y+bench.hh+game.player.r+5;}
  if(freezeForPanel())showWorkshop();
 };
 $("buildTrialClose").onclick=closeModal;
}
function startTowerTrial(){return startConstructionTrial(true,false,false,true);}
function startConstructionTrial(extended,warehouseTrial=false,practiceCrew=false,practiceTowers=false,directPickup=false){
 if(!playerMayEnter())return false;
 if(game||arenaSave||constructionSave)return false;
 const record=structuredClone(defaults),sites=allWallSites();
 const walls=extended?sites.filter(f=>f.ring===2).map(f=>({...f,site:f.id,hp:145,open:!!f.gate})):[];
 Object.assign(record,TRIAL_STOCK,{energyDay:Date.now(),accountXP:accountNeed(25),expandedRings:extended?2:0,
  finishedRings:extended?[1,2]:[],wallLayoutRev:1,
  base:{layout:BASE_LAYOUT,phase:"day",player:{x:900,y:664},walls,ever:extended?sites.map(f=>f.id):[]}});
 if(extended)Object.assign(record.upgrades,{restaurant:1,bench:1,scavenger:1});
 if(CREW&&extended&&practiceCrew){
  record.practiceCrew=true;record.shopCredits=500;
  Object.assign(record.upgrades,{health:1,cistern:1,"produce-store":1,sentinel:1});
  for(const r of CREW.roles)if(CREW.recruit(record.crew,r.id,25))CREW.assign(record.crew,r.id,true);
 }
 if(extended&&practiceTowers){
  Object.assign(record.upgrades,{sentinel:2,"sentinel-2":2});
  const f=buildings.find(b=>b.id==="sentinel");
  record.base.player={x:f.x,y:f.y+f.hh+19,dirY:-1};
 }
 if(CAR&&!PI_MODE&&!warehouseTrial&&!practiceCrew&&!practiceTowers){
  record.pickupTrial=true;record.pickupTrialDirect=!!directPickup;
  record.vehicle=CAR.read({owned:true,x:1100,y:1130,heading:0,fuel:100,can:true},WW,HH);
  if(directPickup)record.base.player={x:945,y:1050,dirY:-1};
 }
 if(extended&&warehouseTrial){record.upgrades.scavenger=9;const f=buildings.find(b=>b.id==="scavenger");record.base.player={x:f.x,y:f.y+f.hh+16,dirY:-1};}
 constructionSave=save;save=record;
 if(practiceCrew)window.LastShelterCrewArt?.preload();
 closeModal();unlockSound();enterWorld();
 if(practiceTowers){game.towerTrial=true;setCombatMode("axe",{remember:false});refreshHud();toast("اختبار الأبراج · اصعد البرج وابدأ الليلة");}
 else if(!practiceCrew)toast("وضع اختبار البناء · موارد تجريبية");
 return true;
}
function startCrewShopTrial(){
 if(!CREW||!startConstructionTrial(true,false,true))return false;
 tickCrew(game,0);
 return freezeForPanel();
}
function refillConstruction(){
 if(!game?.buildTrial||!constructionSave)return false;
 for(const [key,amount] of Object.entries(TRIAL_STOCK))save[key]=Math.max(save[key],amount);
 if(vehicleEnabled(game)&&game.pickupTrial){const car=vehicleData();car.fuel=CAR.MAX_FUEL;car.can=true;}
 save.energyDay=Date.now();refreshHud();resumeGame();toast("تعبأت موارد الاختبار");return true;
}
function exitConstructionTrial(){
 if(!game?.buildTrial||!constructionSave)return false;
 const previewSafe=!!game.photoStudio;game.carFX?.sfx?.destroy();closeModal();cancelAnimationFrame(raf);
 game=null;save=constructionSave;constructionSave=null;document.body.classList.remove("build-trial-active","vehicle-driving");
 sound=save.soundEnabled!==false;syncSoundControl();show("home");refreshHome(previewSafe);return true;
}
function showConstructionPause(){
 showModal(`<h2>${game?.crewTrial?"تجربة فريق الملجأ":"اختبار البناء"}</h2><p>التجربة لا تغيّر حفظ الملجأ الأساسي.</p>
 <button type="button" class="primary" id="trialResume">متابعة</button><button type="button" class="secondary" id="trialRefill">تعبئة الموارد</button>
 ${game?.crewTrial?'<button type="button" class="secondary" id="trialCrewPanel">فريق الملجأ</button><button type="button" class="secondary" id="trialCrewShop">متجر التجربة</button>':""}
 ${buildQueuePauseButton()}<button type="button" class="secondary" id="trialExit">خروج من الاختبار</button>`);
 bindBuildQueuePauseButton();
 if(game?.crewTrial){$("trialCrewPanel").onclick=openCrew;$("trialCrewShop").onclick=()=>openPiShop(true,"crewboost");}
 $("trialResume").onclick=resumeGame;$("trialRefill").onclick=refillConstruction;$("trialExit").onclick=exitConstructionTrial;
}

/* Store imagery uses an isolated maximum-progress save, never the player's campaign. */
const PHOTO_SCENES=Object.freeze({
 camp:Object.freeze({label:"الملجأ من بعيد",x:900,y:665,fx:900,fy:584,w:1220,h:850}),
 crew:Object.freeze({label:"الحقول وفريق الملجأ",x:835,y:366,fx:835,fy:319,w:670,h:460}),
 gate:Object.freeze({label:"بوابة الحراسة",x:960,y:935,fx:906,fy:943,w:605,h:415}),
 meadowVillage:Object.freeze({label:"قرية البئر الحجري",en:"Stonewell Village",x:1882,y:1159,fx:1882,fy:1208,w:950,h:638}),
 willowTown:Object.freeze({label:"بلدة الصفصاف",en:"Willow Town",x:11500,y:5450,fx:11512,fy:5545,w:1120,h:720}),
 ironworks:Object.freeze({label:"مجمع الحديد",en:"Ironworks District",x:31311,y:12272,fx:31402,fy:12322,w:1810,h:1040}),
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
function photoSceneLabel(s){return s.en&&defenseLanguage()!=="ar"?s.en:worldText(s.label);}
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
 if(status)status.textContent=photoSceneLabel(PHOTO_SCENES[p.scene]);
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
   <div class="photo-scenes">${Object.entries(PHOTO_SCENES).filter(([id])=>id!=="leader").map(([id,s])=>`<button type="button" class="secondary" id="photoScene-${id}">${photoSceneLabel(s)}</button>`).join("")}</div>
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
function startPhotoStudio(){
 if(PI_MODE||game||arenaSave||constructionSave||!LEADERS?.entries?.length||!playerMayEnter())return false;
 const record=photoProfile();
 constructionSave=save;save=record;
 try{
  closeModal();window.LastShelterCrewArt?.preload();enterWorld();
  if(!game?.photoStudio)throw Error("photo fixture unavailable");
  document.body.classList.add("photo-studio-active");
  mountPhotoToolbar();
  if(!setPhotoScene("camp"))throw Error("photo scene unavailable");
  tickCrew(game,.001);syncPhotoToolbar();render();return true;
 }catch(_){
  $("photoStudioTools")?.remove?.();document.body.classList.remove("photo-studio-active","photo-studio-clean","build-trial-active");
  cancelAnimationFrame(raf);game=null;save=constructionSave;constructionSave=null;show("home");refreshHome(true);return false;
 }
}
function exitPhotoStudio(){
 if(!game?.photoStudio||!constructionSave)return false;
 $("photoStudioTools")?.remove?.();document.body.classList.remove("photo-studio-active","photo-studio-clean");
 return exitConstructionTrial();
}


const LAB_ARENA=Object.freeze({left:2520,right:3280,top:2390,bottom:2980});
const LAB_X=2900,LAB_Y=2700;
function showLabMenu(){
 if(!ROSTER||game)return;
 const all=ROSTER.allEntries??ROSTER.entries;
 const entries=all.map(z=>`<button type="button" class="secondary lab-row" id="lab-${z.id}">
 <span class="lab-avatar" aria-hidden="true"><img src="assets/zombies/${z.id}-full.webp" alt="" draggable="false" loading="lazy" decoding="async"></span>
 <span><b>${z.name}</b><small>${z.description}</small></span><bdi>ليلة ${z.night}</bdi></button>`).join("");
 showModal(`<div class="building-panel facility-sheet lab-sheet" aria-labelledby="labTitle">
 <header class="facility-header"><div><h2 class="facility-title" id="labTitle">${glyph("skull")} ساحة اختبار الزومبي</h2><p>اختبر أي نوع الآن. لا تُحفظ نتيجة التجربة ولا تتغير موارد الملجأ.</p></div></header>
 <div class="bag-body lab-list" id="labRoster" role="region" aria-label="أنواع الزومبي" tabindex="0">${entries}</div>
 <footer class="facility-footer"><div class="building-actions">${sheetScrollControls("labRoster")}${VL&&!PI_MODE?'<button id="labVehicle" class="secondary" type="button" data-no-i18n>'+vlText("اختبار قيادة السيارة","Vehicle test")+'</button>':""}<button id="labAll" class="primary" type="button">كل الأنواع معًا</button><button id="labMenuClose" class="secondary" type="button">رجوع</button></div></footer></div>`);
 attachPanelListScroll($("labRoster"));
 for(const z of all)$("lab-"+z.id).onclick=()=>startZombieLab(z.id);
 if($("labVehicle"))$("labVehicle").onclick=()=>startVehicleLab();
 $("labAll").onclick=()=>startZombieLab("all");$("labMenuClose").onclick=closeModal;
}
function startZombieLab(mode,shopTrial=!!game?.shopTrial){
 if(!playerMayEnter())return false;
 if(!ROSTER||(mode!=="all"&&!ROSTER.get(mode))||(game&&!game.lab))return false;
 const ids=mode==="all"?(ROSTER.allEntries??ROSTER.entries).map(z=>z.id):[mode];
 if(!arenaSave){
  arenaSave=save;save=structuredClone(defaults);
  if(shopTrial){save.shopCredits=500;save.shopSequence=0;}
 }
 closeModal();cancelAnimationFrame(raf);unlockSound();
 window.LastShelterZombieArt?.preload(ids);
 const offsets=[[-155,-90],[151,-102],[-160,96],[153,104],[0,-154]];
 const zombies=ids.map((id,i)=>{
  const split=ids.length>12?(i<6?6:ids.length-6):ids.length;
  const j=ids.length>12&&i>=6?i-6:i;
  const theta=(j+(i>=6&&ids.length>12?.5:0))*Math.PI*2/split-Math.PI/2;
  const radius=ids.length>12?(i<6?110:186):166;
  const [dx,dy]=mode==="all"?(ids.length>5?[Math.cos(theta)*radius,Math.sin(theta)*radius*.87]:offsets[i]):[110,-30];
  return ROSTER.make(id,LAB_X+dx,LAB_Y+dy,1,i*.31);
 });
 game={shopTrial,lab:{mode,count:ids.length,bounds:LAB_ARENA,result:"",
  obstacles:[{x:2670,y:2700,hw:28,hh:24},{x:3135,y:2700,hw:28,hh:24}]},
  player:{x:LAB_X,y:LAB_Y,r:12,speed:LAB_SURVIVOR_SPEED,fire:0,dirX:1,dirY:0},zombies,
  phase:"night",elapsed:0,kills:0,spawn:0,health:145,maxHealth:145,paused:false,ended:false,combatMode:"axe",
  bullets:[],falls:[],traces:[],supplies:[],rocks:[],trees:[],barricades:[],wallSites:[],built:new Set(),damageFlash:0,autosave:0};
 show("gameScreen");document.body.classList.add("zombie-lab-active");$("labTools").hidden=false;$("fieldUpgrade").hidden=true;
 resizeCanvas();setCombatMode(shopTrial?save.armory.equipped:"rifle",{remember:false});refreshHud();last=performance.now();raf=requestAnimationFrame(loop);return true;
}
function startWeaponShopTrial(){
 if(game||arenaSave||constructionSave)return false;
 if(!startZombieLab("lurker",true))return false;
 return freezeForPanel();
}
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
 document.body.classList.remove("zombie-lab-active");$("labTools").hidden=true;show("home");refreshHome();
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
const vf=()=>window.LastShelterVehicleFrames;
const vlText=(ar,en)=>defenseText(ar,en);
const vlNames=[["الناجي","Survivor"],["سامر","Samer"],["ليان","Layan"],["ندى","Neda"],["يونس","Younes"],["كريمة","Karima"]];
function vehicleLabCard(){
 if(!VL||!ROSTER||PI_MODE)return "";
 return `<article class="fog-card vehicle-challenge-card"><small>${vlText("ساحة تدريب · تجربة منفصلة","Test grounds · Isolated trial")}</small><h3>${vlText("اختبار قيادة السيارة","Vehicle test")}</h3><p>${vlText("جرّب فتح الباب والركوب والقيادة فوق التراب، واختبر الاصطدام بالزومبي. اختر أي شخصية من الفريق.","Open the door, climb in and leave tracks on dirt. Test collisions with zombies using any crew member.")}</p><button type="button" class="primary" id="startVehicleChallenge">${vlText("ابدأ اختبار السيارة","Play the vehicle test")}</button></article>`;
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
 const parked=stage==="walk",driving=stage==="driving",door=s.tow?s.car:(window.LastShelterVehicleTurnArt?.station(s.car)||s.car),near=Math.hypot(s.player.x-door.x,s.player.y-door.y)<120;
 const hints={walk:near?["اضغط «اركب السيارة» لفتح الباب.","Tap “Get in” to open the door."]:["اقترب من جهة باب السائق.","Approach the driver’s door."],settle:["الشخصية تتجه إلى باب السائق.","Walking to the driver’s door."],entry:["فتح الباب ثم الركوب.","Opening the door and getting in."],ignition:["تشغيل المحرّك…","Starting the engine…"],driving:s.kills===s.zombies.length?["انتهت المواجهة. جرّب المسارات أو أعد الاختبار.","Course clear. Try more routes or restart."]:["قد بعصا الحركة. اتركها لتخفّف السرعة وتنزل.","Steer with the joystick. Release it to slow down and exit."],exit:["النزول وإغلاق الباب.","Getting out and closing the door."]};
 const towMode=$("vehicleLabMode"),hook=$("vehicleLabTow"),towOp=VL.towAction?.(s,vehicleLabCollision);
 if(towMode){towMode.hidden=!TOW;towMode.disabled=!parked;paintLabText("vehicleLabMode",s.tow?vlText("جرّب السيارة","Try pickup"):vlText("جرّب شاحنة السحب","Try tow truck"));}
 if(hook){hook.hidden=!towOp;if(towOp)paintLabText("vehicleLabTow",towOp==="hook"?vlText("اربط الخردة","Hook wreck"):towOp==="detach"?vlText("افصل الخردة","Detach wreck"):vlText("سلّم الخردة","Deliver wreck"));}
 const towHint=s.tow&&driving?(s.car.delivered.length?["تم تسليم السيارة في ساحة التدريب.","Wreck delivered in the test grounds."]:s.car.attached?["اسحب السيارة إلى الساحة المحددة.","Tow the wreck to the marked yard."]:["اقترب من السيارة المهجورة واضغط «اربط الخردة».","Approach the wreck and tap Hook wreck."]):null;
 paintLabText("vehicleLabHint",vlText(...(towHint||hints[stage])));
 paintLabText("vehicleLabStats",vlText(`الزومبي ${s.kills}/${s.zombies.length} · السرعة ${Math.round(s.speed/VL.speedLimit*100)}٪`,`Zombies ${s.kills}/${s.zombies.length} · Speed ${Math.round(s.speed/VL.speedLimit*100)}%`));
 action.hidden=!parked&&!driving;
 action.classList.toggle("beside-car",parked);
 action.classList.toggle("drive-exit-ring",driving&&ORIGINAL_PLAYSTYLE);
 action.setAttribute("aria-label",parked?vlText("اركب السيارة","Get in"):vlText(s.speed>35?"خفّف السرعة":"انزل من السيارة",s.speed>35?"Slow down":"Get out"));
 if(parked){
  const cam=camera(),{scale}=viewFrame(),x=Math.min(canvas.clientWidth-110,Math.max(8,(s.car.x-cam.x)*scale+42)),y=Math.min(canvas.clientHeight-57,Math.max(66,(s.car.y-cam.y)*scale-24));
  action.style.setProperty("--parked-x",x+"px");action.style.setProperty("--parked-y",y+"px");
 }
 action.disabled=parked?!near:driving?s.speed>35:true;
 pickupLimitControl("vehicleLabSpeedLimit",driving,s,"speedCap");
 paintLabText("vehicleLabAction",parked?vlText("اركب السيارة","Get in"):vlText(s.speed>35?"خفّف السرعة":"انزل من السيارة",s.speed>35?"Slow down":"Get out"));
 const role=$("vehicleLabRole");role.disabled=!parked;
 if(role.value!==s.role)role.value=s.role;
 $("vehicleLabMute").setAttribute("aria-pressed",String(s.muted));
 paintLabText("vehicleLabMute",s.muted?vlText("شغّل الصوت","Unmute"):vlText("اكتم الصوت","Mute"));
}
function startVehicleLab(role="survivor",muted,mode="pickup"){
 if(!VL||!ROSTER||PI_MODE||game&&!game.vehicleLab||constructionSave||!playerMayEnter("vehicle"))return false;
 const s=VL.make(ROSTER,role,mode);
 if(s.tow)TOW.prefetch();
 if(game?.vehicleLab){game.vehicleLab.sfx?.destroy?.();cancelAnimationFrame(raf);}
 else {if(arenaSave)return false;arenaSave=save;save=structuredClone(defaults);}
 closeModal();keys={};resetPad();clearAttack();
 s.muted=muted??!sound;
 const volume=window.LastShelterGameAudio?.snapshot?.();
 s.sfx=window.VehicleLabAudio?.create({volume:(volume?.master??1)*(volume?.effects??1)*.87,reviewed:window.LastShelterReviewedAudio});
 if(!s.muted)s.sfx?.unlock();
 vf()?.preload(VL.roles,VL.types);
 window.LastShelterZombieArt?.preload([...new Set(VL.types)]);
 window.LastShelterCrewArt?.preload(VL.roles.filter(r=>r!=="survivor"));
 window.LastShelterClassicFrames?.preload?.();
 window.LastShelterVehicleTurnArt?.prefetch();
 game={vehicleLab:s,lab:{mode:"vehicle",bounds:VL.bounds,obstacles:VL.obstacles,count:s.zombies.length},
  player:s.player,zombies:s.zombies,phase:"day",elapsed:0,kills:0,health:145,maxHealth:145,
  work:null,paused:false,ended:false,bullets:[],falls:[],traces:[],supplies:[],trees:[],rocks:[],barricades:[],wallSites:[],built:new Set(),damageFlash:0};
 show("gameScreen");
 document.body.classList.add("vehicle-lab-active");
 const hud=$("vehicleLabHUD");hud.hidden=false;hud.dir=fogAr()?"rtl":"ltr";
 paintLabText("vehicleLabTitle",vlText("اختبار قيادة السيارة","Vehicle test"));
 paintLabText("vehicleLabReset",vlText("إعادة","Restart"));
 paintLabText("vehicleLabExit",vlText("خروج","Exit"));
 const select=$("vehicleLabRole");
 select.setAttribute("aria-label",vlText("اختر السائق","Choose driver"));
 select.replaceChildren(...VL.roles.map((id,i)=>new Option(vlText(...vlNames[i]),id)));
 $("vehicleLabAction").onclick=useVehicleLab;
 $("vehicleLabReset").onclick=()=>startVehicleLab(s.role,s.muted,s.tow?"tow":"pickup");
 const modeButton=$("vehicleLabMode"),towButton=$("vehicleLabTow");
 if(modeButton)modeButton.onclick=()=>{if(s.stage==="walk")startVehicleLab(s.role,s.muted,s.tow?"pickup":"tow");};
 if(towButton)towButton.onclick=useTrialTow;
 $("vehicleLabExit").onclick=exitVehicleLab;
 $("vehicleLabMute").onclick=()=>{
  s.muted=!s.muted;
  if(s.muted)VL.stopAudio(s);else s.sfx?.unlock();
  refreshVehicleLab(s);
 };
 select.onchange=()=>{if(s.stage==="walk"&&VL.roles.includes(select.value))s.role=select.value;};
 resizeCanvas();refreshVehicleLab(s);last=performance.now();render();raf=requestAnimationFrame(loop);return true;
}
function useTrialTow(){
 const s=game?.vehicleLab;if(!s?.tow||game.paused||!VL.towAction(s,vehicleLabCollision,true))return false;
 if(!s.muted)playSfx("eventCargo",{gain:.62});refreshVehicleLab(s);return true;
}
function useVehicleLab(){
 const s=game?.vehicleLab;if(!s||game.paused)return false;
 if(!s.muted)s.sfx?.unlock();
 const result=VL.interact(s,vehicleLabCollision);
 if(!result&&s.stage==="walk"&&!s.tow)toast(localizedUiText("باب السائق محجوب. اقترب من الجهة الأخرى.","The driver’s door is blocked. Approach from the other side."));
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
 if(s.tow){
  const y=s.tow.yard,wreck=VL.towWreck(s);
  ctx.save();ctx.strokeStyle="#e5b761a8";ctx.lineWidth=2;ctx.setLineDash([7,6]);ctx.strokeRect(y.x-49,y.y-31,98,62);ctx.setLineDash([]);ctx.font="bold 12px system-ui";ctx.fillStyle="#ffe8af";ctx.textAlign="center";ctx.fillText(vlText("ساحة الخردة","SCRAP YARD"),y.x,y.y-38);
  if(wreck&&s.car.attached){ctx.strokeStyle="#dfa85d";ctx.beginPath();ctx.moveTo(s.car.x,s.car.y);ctx.lineTo(wreck.x,wreck.y);ctx.stroke();}ctx.restore();
  if(wreck)TOW.draw(ctx,wreck,"wreck");
 }
 if(s.stage==="walk"&&!s.tow){
  const q=window.LastShelterVehicleTurnArt?.station(s.car);
  if(q){
   ctx.save();ctx.strokeStyle="#ffe0a481";ctx.fillStyle="#e0b77427";ctx.lineWidth=1.25;
   ctx.beginPath();ctx.ellipse(q.x,q.y,11,6,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
  }
 }
 const art=window.LastShelterZombieArt,frames=vf(),time=s.time*1000,car=s.car,p=s.player;
 const pose=VL.actorPose(s),turnArt=window.LastShelterVehicleTurnArt;
 for(const z of s.zombies){
  const hit=z.vehicleImpact;if(!hit||s.time-hit.since<.25)continue;
  const elapsed=s.time-hit.since, t=Math.min(1,elapsed/.42),roll=s.time-(hit.rollAt??-1);
  if(!frames?.zombie(ctx,{type:z.type,x:z.x,y:z.y,r:z.r,dx:hit.dx,dy:hit.dy,t:roll<.29&&t>=.65?roll/.29:t,phase:roll<.29&&t>=.65?"roll":t<1?"impact":"ground"})){
   art?.drawFall?.(ctx,{...z,age:elapsed*1000,dx:hit.dx,dy:hit.dy});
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
   if(s.tow)TOW.draw(ctx,car,"truck");else turnArt?.paint(ctx,car,rolling,time);

   if(open>.004)turnArt?.door(ctx,car,open,pose?"cabin":"both");
  }else if(k==="driver"){
   if(s.role==="survivor")drawPlayer(p);
   else drawCrewActor({id:s.role,x:p.x,y:p.y,dx:p.dirX,dy:p.dirY,action:p.visualGait==="idle"||!p.visualGait?"idle":"walk",moveSpeed:p.visualGait==="run"?174:85,karima:s.role==="guard"},time);
  }else if(k==="pose"){
   ctx.save();turnArt?.clipActor(ctx,car,q.t);
   if(!frames?.actor(ctx,q)&&q.t<.83){
    ctx.save();ctx.globalAlpha=1-q.t;
    if(s.role==="survivor")drawPlayer({...p,x:q.x,y:q.y,dirX:q.facing,dirY:0,visualGait:"idle"});
    else drawCrewActor({id:s.role,x:q.x,y:q.y,action:"idle",dx:q.facing,dy:0},time);
    ctx.restore();
   }
   ctx.restore();
   const open=VL.doorAmount(s);if(open>.004)turnArt?.door(ctx,car,open,"flap");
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


$("continueBtn").onclick=()=>startCampaign();
$("closeModal").onclick=()=>{
 const exitCancel=$("exitCancel");
 if(exitCancel&&!$("modal").classList.contains("hidden")){exitCancel.click();return;}
 if(cinematic){cinematic.skip();return;}
 if(game?.doorTrial&&game.ended){exitDoorTrial();return;}
 const shopClose=$("modalContent").querySelector?.("#piShopClose,#piAccountClose,#lootGuideBack,#fortExit,#soundClose");
 if(shopClose)shopClose.click();else resumeGame();
};
$("homeProgress").onclick=progressPanel;$("worldProgress").onclick=()=>{if(!game?.lab)progressPanel()};
 if(ORIGINAL_PLAYSTYLE&&$("survivorProfile")){
  $("survivorProfile").hidden=false;
  $("survivorProfile").onclick=()=>{if(game&&!game.lab&&!game.vehicleLab&&!game.ended)progressPanel();};
 }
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
  <footer class="facility-footer"><div class="building-actions"><button type="button" class="secondary" id="soundTest">جرّب المؤثرات</button><button type="button" class="secondary" id="soundReset">إعادة المستويات الافتراضية</button><button type="button" class="primary" id="soundClose">${back?"ارجع لقائمة التوقف":"إغلاق"}</button></div></footer>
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
function toggleSound(){sound=!sound;if(game?.carFX){if(sound)game.carFX.sfx?.unlock();else game.carFX.sfx?.stop();}save.soundEnabled=sound;syncSoundControl();persist();if(sound){unlockSound(true);window.LastShelterGameAudio?.play("ui_click",{gain:.66});if(game?.paused&&$("resume")&&!$("modal").classList.contains("hidden"))window.LastShelterGameAudio?.menu?.(true);}toast(sound?"الصوت مفعّل":"الصوت مكتوم")}
soundButton.onclick=toggleSound;
document.addEventListener("click",event=>{
 if(!event.isTrusted||!sound)return;
 // Playback must start or resume only after a genuine user gesture.
 if(homeMusicReady()&&audio?.state!=="running")unlockSound(true);
 const button=event.target?.closest?.("button:not(:disabled),summary");
 if(!button||button.matches(".it-stick")||button.closest?.("#soundTestMount")||button.id==="closeModal"&&$("soundTestMount")||["soundBtn","sideSound","pauseSound","soundTest","startSoundTest"].includes(button.id))return;
 unlockSound(true);window.LastShelterGameAudio?.play("ui_click",{gain:.66});
},true);
syncSoundControl();
addEventListener("fullscreenchange",()=>{
 const full=!!document.fullscreenElement;
 const fullscreen=$("fullscreenBtn");if(!PI_MODE&&fullscreen?.dataset)fullscreen.dataset.paintedIcon=full?"legacy":"fullscreen";
 for(const [btn,mark] of [["fullscreenBtn","fullscreenGlyph"],["menuBtn","menuGlyph"]]){
  $(mark).src=glyphPath(full?"exit-fullscreen":"fullscreen");
  $(btn).setAttribute("aria-label",full?"إنهاء ملء الشاشة":"ملء الشاشة");
 }
});
addEventListener("pagehide",()=>{window.LastShelterGameAudio?.stop();if(game)persist()});
setupOriginalConsole();
refreshHome();
if(typeof window.setInterval==="function")window.setInterval(refreshEnergyClock,1000);
})();
