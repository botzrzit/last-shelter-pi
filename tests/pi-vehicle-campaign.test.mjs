import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const js=name=>readFileSync(new URL('../web/client/js/'+name+'.js',import.meta.url),'utf8');

const levelFiveXP=556, ref="pi_"+"a".repeat(48);
function boot(raw,saved=new Map(raw?[['lastShelterWorldV1',JSON.stringify(raw)]]:[]),pi=false,fx=false){
 const events=[];
 if(pi&&raw)saved.set("lastShelterWorldV1:pi:"+ref,JSON.stringify(raw));
 const elements=new Map(),eles=id=>{
  if(!elements.has(id))elements.set(id,{style:{setProperty(){},removeProperty(){}},dataset:{},addEventListener(){},setAttribute(){},replaceChildren(){},classList:{add(){},remove(){},contains(){return false},toggle(){}}});
  return elements.get(id);
 };
 const canvas=eles('arena'),visual=[];canvas.clientWidth=780;canvas.clientHeight=450;
 canvas.getContext=()=>new Proxy({globalAlpha:1},{get(o,k){return o[k]??((...args)=>{if(k==="drawImage")visual.push(args[0]?.path);if(String(k).endsWith("Gradient"))return {addColorStop(){}};});}});
 const c={window:pi?{addEventListener(){},LastShelterPiLogin:{isVerified:()=>true,identity:{accountRef:ref}}}:{},Option:class{constructor(text,value){this.text=text;this.value=value}},Image:class{set src(s){this.path=s;this.complete=true;this.naturalWidth=s.includes("bow-v47")?720:s.includes("locomotion")?1632:s.includes("survivor-idle")?96:1536;this.naturalHeight=s.includes("bow-v47")?640:448;this.onload?.()}},
  document:{documentElement:{lang:"en"},getElementById:eles,body:eles('body'),querySelectorAll:()=>[],addEventListener(){}},
  localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},structuredClone,
  ResizeObserver:class{observe(){}},performance:{now:()=>1},devicePixelRatio:1,
  matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){},setTimeout(){},clearTimeout(){},
  requestAnimationFrame:()=>1,cancelAnimationFrame(){}};
 for(const f of ['shelter-cycle','zombie-roster','world-expansion','world-encounters','crew','farm-art','farm','restaurant','bow-art','bear-hunt','vehicle','vehicle-trial-sprites'])
  vm.runInNewContext(js(f),c);
 if(fx){
  vm.runInNewContext(js('vehicle-lab'),c);
  c.window.VehicleLabAudio={create:()=>({unlock(){},engine(){},event(x){events.push(x)},stop(){},destroy(){}})};
 }
 vm.runInNewContext(js('game').replace(/\}\)\(\);\s*$/,`globalThis.qa={enterWorld,startVehicleLab,useVehicleLab,exitVehicleLab,update,render,showBackpack,trackVehicle,interactVehicle,vehicleData,vehicleDestinations,vehicleScenery,vehicleAction,showVehicle,currentWaypoint,account,startDriving,driveStep,tickCampaignVehicle,carTransition,parkVehicle,fire,persist,solids,hits,rect,
  get g(){return game},get s(){return save},get restaurant(){return effectivePlot(buildings.find(f=>f.id==="restaurant"))}};})();`),c);
 if(!fx||fx!=="lab")c.qa.enterWorld();
 return {q:c.qa,e:eles,saved,h:c.window.LastShelterBearHunt,cars:c.window.LastShelterVehicle,visual,events};
}
test('campaign discovers the wreck and three physical stashes, spends scrap once and reloads the same owned vehicle',()=>{
 const {q,e,cars,saved}=boot({accountXP:levelFiveXP});
 q.g.paused=true;q.showBackpack();assert.match(e('modalContent').innerHTML,/bagVehicleOpen/);
 q.trackVehicle(cars.WRECK.id);assert.equal(q.currentWaypoint().id,cars.WRECK.id);
 const moveTo=p=>Object.assign(q.g.player,{x:p.x,y:p.y});
 assert.equal(q.g.carParts.length,3);
 moveTo(q.g.carWreck);q.interactVehicle();assert.equal(q.vehicleData().inspected,true);
 assert.match(e('modalContent').innerHTML,/carFix.*disabled/);
 q.g.paused=false;
 for(const spot of q.g.carParts){
  moveTo(spot);q.interactVehicle();
 }
 assert.equal(q.vehicleData().parts.length,3);assert.equal(q.currentWaypoint().id,cars.WRECK.id);
 moveTo(q.g.carWreck);q.interactVehicle();
 const scrap=q.s.scrap;
 assert.doesNotMatch(e('modalContent').innerHTML,/id="carFix"[^>]*disabled/);
 e('carFix').onclick();assert.equal(q.s.scrap,scrap-8);
 assert(q.vehicleData().owned);assert.equal(q.vehicleData().fuel,65);
 assert.equal(boot(null,saved).q.vehicleData().parts.length,3);
});
test('repair unlocks at account level 5, not character level; older unfinished work stays parked',()=>{
 const {q,e,cars}=boot({accountXP:levelFiveXP-1,playerXP:5000,waypoint:'vehicle-part-motor',
  vehicle:{started:true,inspected:true,parts:['vehicle-part-wheelset']}});
 const moveTo=p=>Object.assign(q.g.player,{x:p.x,y:p.y});
 const {g}=q;assert.equal(q.account(),4);
 moveTo(g.carWreck);const marker=q.vehicleScenery(g);
 assert.equal(marker.length,1);assert.equal(marker[0].kind,'vehicle');
 assert.equal(q.vehicleAction(g),null);assert.equal(q.vehicleDestinations(g).length,0);
 assert.notEqual(q.currentWaypoint()?.id,cars.PARTS[0].id);
 q.g.paused=true;q.showBackpack();
 assert.match(e('modalContent').innerHTML,/مستوى الحساب ٥/);assert.doesNotMatch(e('modalContent').innerHTML,/bagVehicleOpen/);
 q.trackVehicle(cars.WRECK.id);assert.equal(q.s.waypoint,'vehicle-part-motor');
 const html=e('modalContent').innerHTML;q.showVehicle();assert.equal(e('modalContent').innerHTML,html);
 q.g.paused=false;moveTo(g.carParts.find(x=>x.id===cars.PARTS[0].id));q.interactVehicle();
 assert.deepEqual(Array.from(q.vehicleData().parts),['vehicle-part-wheelset']);
 q.s.accountXP=levelFiveXP;assert.equal(q.account(),5);
 assert.equal(q.currentWaypoint()?.id,cars.PARTS[0].id);
 assert.equal(q.vehicleAction(g)?.kind,'part');
 q.interactVehicle();assert(q.vehicleData().parts.includes(cars.PARTS[0].id));
 assert.equal(q.vehicleScenery(g).length,2);
});
test('locked route cannot start by assigning an early tracking target or inspecting the wreck',()=>{
 const {q,cars}=boot(),g=q.g;
 Object.assign(g.player,g.carWreck);
 assert.equal(q.account(),1);q.interactVehicle();
 assert.equal(q.vehicleData().started,false);assert.equal(q.vehicleData().inspected,false);
 q.g.paused=true;q.trackVehicle(cars.WRECK.id);assert.equal(q.vehicleData().started,false);
 assert.equal(q.vehicleDestinations(g).length,0);
});
test('a previously repaired Pi pickup keeps its ownership and does not debit cargo again',()=>{
 const old=boot({vehicle:{owned:true,x:1720,y:1870,fuel:72,cargo:{wood:3}},base:{player:{x:1720,y:1870}}},undefined,true);
 assert.equal(old.q.account(),1); assert.equal(old.q.vehicleAction(old.q.g)?.kind,'car');
 assert.equal(old.q.vehicleData().cargo.wood,3);assert.equal(old.q.vehicleData().fuel,72);
 const {q,cars}=boot({accountXP:levelFiveXP},undefined,true);
 assert.equal(q.account(),5); assert.equal(q.g.carParts.length,3);
 q.g.paused=true;q.trackVehicle(cars.WRECK.id); assert.equal(q.currentWaypoint()?.id,cars.WRECK.id);
});
test('driving uses collision bounds, spends fuel only on displacement and stores the parking location',()=>{
 const {q,cars,saved}=boot({vehicle:{owned:true,x:1720,y:1870,fuel:100},base:{player:{x:1720,y:1870}}});
 q.g.paused=true;assert(q.startDriving());
 const p=q.g.player,old=p.x;
 q.driveStep(q.g,1,0,1,.04);
 assert(p.x>old+10);assert(p.r===cars.RADIUS);assert(q.vehicleData().fuel<100);assert.equal(q.fire(null),false);
 const before=q.vehicleData().fuel,x=p.x;
 q.g.barricades.push({x:p.x+29,y:p.y,hp:100});
 q.driveStep(q.g,1,0,1,.04);
 assert.equal(p.x,x);assert.equal(q.vehicleData().fuel,before);
 q.g.barricades=[];
 assert(q.parkVehicle(q.g));assert.equal(p.r,12);assert(!q.g.driving);
 assert.equal(boot(null,saved).q.vehicleData().x,x);
});
const gateFixture=(ring,open=false,carAt=null)=>{
 const prefix=ring?'r'+ring+':':'', y=600+[245,320,385][ring], x=900;
 return {prefix,x,y,raw:{expandedRings:ring,finishedRings:ring?Array.from({length:ring},(_,i)=>i+1):[],wallLayoutRev:1,
  vehicle:{owned:true,x,y:y+41,fuel:100,...carAt},base:{layout:7,player:{x,y:y+53},walls:[
   ...[-1,0,1].map(i=>({site:prefix+'h'+i+':1',x:x+i*[78,100,124][ring],y,
    hw:[39,50,62][ring],hh:8,hp:123,open:!i&&open}))]}}};
};
test('all three old-build gates get a real two-way pickup lane while closed gates still block',()=>{
 for(let ring=0;ring<3;ring++){
  const {raw,prefix,x,y}=gateFixture(ring);
  const {q,e,cars,saved}=boot(raw),p=q.g.player,gate=q.g.barricades.find(b=>b.site===prefix+'h0:1');
  const left=q.g.barricades.find(b=>b.site===prefix+'h-1:1'),right=q.g.barricades.find(b=>b.site===prefix+'h1:1');
  assert.equal(gate.hp,123);
  assert.equal(left.x+left.hw,gate.x-gate.hw);
  assert.equal(right.x-right.hw,gate.x+gate.hw);
  q.g.paused=true;assert(q.startDriving());
  for(let n=0;n<9;n++)q.driveStep(q.g,0,-1,1,.018);
  assert(p.y>=y+gate.hh+cars.RADIUS-.001);
  const fuel=q.vehicleData().fuel;
  e('fieldButton').onclick();assert(gate.open);
  const jambs=q.solids(p).filter(s=>s.gateJamb&&s.wall===gate).sort((a,b)=>a.x-b.x);
  assert.equal(jambs.length,2);
  const clear=jambs[1].x-jambs[1].hw-jambs[0].x-jambs[0].hw;
  assert(clear>=cars.DISPLAY_WIDTH+10,'visual car width must fit with comfortable margin');
  assert(!q.solids(p).some(o=>q.hits(x,y,p.r,o)));
  for(let n=0;n<15;n++)q.driveStep(q.g,0,-1,1,.018);
  assert(p.y<y-44,`pickup did not enter ring ${ring} from road`);
  for(let n=0;n<31;n++)q.driveStep(q.g,0,1,1,.018);
  assert(p.y>y+56,`pickup did not exit ring ${ring}`);
  assert(q.vehicleData().fuel<fuel);
  const restored=boot(null,saved).q.g.barricades.find(b=>b.site===gate.site);
  assert(restored.open&&restored.hp===gate.hp&&restored.hw===gate.hw);
 }
});
test('pickup cannot clip a gate pier, and closing the traversable gate clears and saves the car',()=>{
 const {raw,x,y}=gateFixture(0,true);
 const {q,e,cars,saved}=boot(raw),p=q.g.player,gate=q.g.barricades.find(b=>b.gate);
 q.g.paused=true;assert(q.startDriving());
 // The old foot-sized collider would accept this off-centre approach.
 Object.assign(p,{x:x+36,y:y+57});
 for(let n=0;n<14;n++)q.driveStep(q.g,0,-1,1,.018);
 assert(p.y>=y+20);
 Object.assign(p,{x,y:y+3});
 e('fieldButton').onclick();
 assert(!gate.open&&p.y>=y+gate.hh+cars.RADIUS+2);
 assert.equal(q.vehicleData().y,p.y);
 assert(!q.solids(p).some(o=>q.hits(p.x,p.y,p.r,o)));
 const restored=boot(null,saved).q;
 assert(restored.g.barricades.some(b=>b.gate&&!b.open));
 assert.equal(restored.vehicleData().y,p.y);
});
test('closing a garage gate also clears a pickup parked across the threshold',()=>{
 const {raw,x,y}=gateFixture(0,true,{y:847});
 const {q,e,cars}=boot(raw),gate=q.g.barricades.find(b=>b.gate);
 q.g.player.y=y+33;
 e('fieldButton').onclick();
 assert(!gate.open);
 const space=cars.footprint(q.vehicleData());
 assert(Math.abs(space.y-y)>=space.hh+gate.hh);
 assert.equal(q.vehicleData().x,x);
});
test('fuel reserves are once per dawn and cargo is capped without duplicating inventory',()=>{
 const {cars}=boot();
 const s=cars.read({owned:true,fuel:10}),stock={wood:45,scrap:80,stone:3};
 assert(cars.takeFuel(s,1));assert(!cars.takeFuel(s,1));
 assert(cars.fill(s));assert.equal(s.fuel,65);assert(!cars.takeFuel(s,1));assert(cars.takeFuel(s,2));
 for(let k=0;k<8;k++)cars.store(s,stock,'wood',true);
 for(let k=0;k<3;k++)cars.store(s,stock,'scrap',true);
 assert.equal(cars.total(s),50);assert.equal(stock.wood+s.cargo.wood,45);assert.equal(stock.scrap+s.cargo.scrap,80);
 assert.equal(cars.store(s,stock,'stone',true),0);
 assert.equal(cars.store(s,stock,'wood',false),5);assert.equal(cars.store(s,stock,'stone',true),3);
 assert.equal(cars.total(s),48);assert.equal(cars.read(s).cargo.stone,3);
});

test('mobile controls point at real campaign markup',()=>{
 const html=readFileSync(new URL('../web/client/index.html',import.meta.url),'utf8');
 assert.match(html,/id="vehicleInteract"/);assert.match(html,/id="vehicleFuel"/);
});

async function loadVehicleLanguage() {
 const root=new URL('../web/client/',import.meta.url);
 const document={documentElement:{nodeType:1,getAttribute:()=>null,closest:()=>null,querySelectorAll:()=>[]},
  createTreeWalker:()=>({nextNode:()=>null})};
 const window={dispatchEvent(){}};
 const fetch=async path=>({ok:true,json:()=>JSON.parse(readFileSync(new URL(path.split('?')[0],root),'utf8'))});
 vm.runInNewContext(js('i18n'),{window,document,fetch,NodeFilter:{SHOW_TEXT:4},CustomEvent:class{}});
 await window.ShelterI18n.setLanguage('en');
 return window.ShelterI18n;
}
const arabicScript=/\p{Script=Arabic}/u;
const translatedText=(i18n,html)=>html.split(/<[^>]*>/).map(x=>i18n.tr(x.trim())).filter(Boolean);

test('backpack mission card and actual repair dialog stay fully English at every parts count',async()=>{
 const i18n=await loadVehicleLanguage(),{q,e,cars}=boot({accountXP:levelFiveXP});
 const html=()=>e('modalContent').innerHTML;
 const english=()=>{
  const strings=translatedText(i18n,html());
  for(const str of strings)assert.doesNotMatch(str,arabicScript);
  return strings;
 };
 q.g.paused=true;q.showBackpack();
 assert(english().includes('Find an abandoned pickup near the southern road.'));
 assert(english().includes('Pickup mission'));
 for(let count=0;count<=cars.PARTS.length;count++){
  q.vehicleData().inspected=true;
  q.vehicleData().parts=cars.PARTS.slice(0,count).map(p=>p.id);
  q.showBackpack();
  assert(english().includes('Collected '+count+' of 3 repair parts.'));
  q.showVehicle();
  const strings=english();
  assert(strings.includes('Repair the pickup · 8 scrap'));
  assert(strings.includes('Repair requires all three parts and 8 scrap. Return to the pickup during daylight.'));
  assert(strings.includes('Engine'));
 }
 await i18n.setLanguage('ar');
 q.showBackpack();
 assert(translatedText(i18n,html()).includes('جمعت 3 من ٣ قطع للإصلاح.'));
 assert(translatedText(i18n,html()).includes('مهمة السيارة'));
});

test('pickup cargo, fuel, pickup notifications and navigation names translate without Arabic leftovers',async()=>{
 const i18n=await loadVehicleLanguage();
 const {q,e,cars}=boot({vehicle:{owned:true,x:1720,y:1870,fuel:72,cargo:{wood:3}},base:{player:{x:1720,y:1870}}});
 q.g.paused=true;q.showVehicle();
 const strings=translatedText(i18n,e('modalContent').innerHTML);
 for(const str of strings)assert.doesNotMatch(str,arabicScript);
 assert(strings.includes('Fuel 72%'));
 assert(strings.includes('· No fuel can in the backpack.'));
 assert(strings.some(str=>/Backpack \d+ · Cargo 3/.test(str)));
 assert.equal(i18n.tr('وقود السيارة · 72٪'),'Pickup fuel · 72%');
 assert.equal(i18n.tr('حصلت على المحرّك'),'Engine collected');
 assert.equal(i18n.tr('استلم البطارية'),'Collect the battery');
 assert.equal(i18n.tr('وصلت إلى سيارة الاستكشاف'),'Arrived at Exploration pickup');
 for(const target of [cars.WRECK,cars.DEPOT,...cars.PARTS]){
  assert.doesNotMatch(i18n.tr(target.name),arabicScript);
  assert.doesNotMatch(i18n.tr(target.label),arabicScript);
 }
});

test('locked pickup mission level is shown in English with no actionable button',async()=>{
 const i18n=await loadVehicleLanguage(),{q,e}=boot();
 q.g.paused=true;q.showBackpack();
 const strings=translatedText(i18n,e('modalContent').innerHTML);
 assert(strings.includes('The pickup repair mission unlocks at account level 5.'));
 assert(!strings.includes('Pickup mission'));
});

test('campaign reuses the tested rust-truck boarding, one ignition, dust wake, then exit',()=>{
 const {q,events}=boot({vehicle:{owned:true,x:1720,y:1870,fuel:65,heading:0},base:{player:{x:1720,y:1890}}},undefined,false,true);
 const g=q.g;
 g.paused=true;assert(q.startDriving());assert.equal(g.carFX.car.skin,"rust");assert(q.carTransition(g));
 for(let i=0;i<210;i++)q.tickCampaignVehicle(g,.02);
 assert.equal(g.carFX.stage,"driving");assert.deepEqual(events,["door-close","ignition"]);
 const fuel=q.vehicleData().fuel;
 for(let i=0;i<18;i++){q.tickCampaignVehicle(g,.02);q.driveStep(g,1,0,1,.02);}
 assert(q.vehicleData().fuel<fuel);assert(g.carFX.dustTrail.length>0);assert(!("tracks" in g.carFX));
 g.barricades=[];
 assert(q.parkVehicle(g));assert.equal(g.carFX.stage,"exit");assert(q.carTransition(g));
 for(let i=0;i<70;i++)q.tickCampaignVehicle(g,.02);
 assert.equal(g.carFX.stage,"walk");assert.deepEqual(events,["door-close","ignition","door-close"]);
});
test('moderate repair is atomic and a daytime fuel can tops up the tank once',()=>{
 const {q,cars,e}=boot({accountXP:levelFiveXP,scrap:7,calendar:{day:5},vehicle:{inspected:true,parts:["vehicle-part-motor","vehicle-part-wheelset","vehicle-part-battery"]}});
 Object.assign(q.g.player,q.g.carWreck);q.interactVehicle();
 e("carFix").onclick();assert.equal(q.s.scrap,7);assert.equal(q.vehicleData().owned,false);
 q.s.scrap=8;e("carFix").onclick();assert.equal(q.s.scrap,0);assert.equal(q.vehicleData().fuel,65);
 q.g.paused=false;Object.assign(q.g.player,q.g.carDepot);q.interactVehicle();
 e("carFuel").onclick();assert(q.vehicleData().can);
 q.g.paused=false;Object.assign(q.g.player,q.g.carWreck);q.interactVehicle();e("carFill").onclick();
 assert.equal(q.vehicleData().fuel,100);assert(!q.vehicleData().can);
 q.g.paused=false;Object.assign(q.g.player,q.g.carDepot);q.interactVehicle();e("carFuel").onclick();
 assert(!q.vehicleData().can);
});
test("story speed cap changes displacement and fuel consumption in matching proportion",()=>{
 let previous=0;
 for(const [mode,factor] of [["slow",.35],["normal",.65],["full",1]]){
  const {q,cars}=boot({vehicle:{owned:true,x:1720,y:1870,fuel:65},base:{player:{x:1720,y:1890}}},undefined,false,true);
  const g=q.g;g.paused=true;assert(q.startDriving());g.pickupPace=mode;
  for(let i=0;i<215;i++)q.tickCampaignVehicle(g,.02);
  const start=g.player.x,fuel=q.vehicleData().fuel;
  q.driveStep(g,1,0,1,.04);
  const travel=g.player.x-start;
  assert(travel>previous);
  assert(Math.abs(travel-factor*cars.SPEED*.04)<1e-8);
  assert(Math.abs(fuel-q.vehicleData().fuel-travel*cars.RATE)<1e-8);
  previous=travel;
 }
});

test("from the authenticated Pi home button, lab boarding, animation tick, and exit preserve the campaign save",()=>{
 const {q,e,saved}=boot({accountXP:levelFiveXP,wood:108},undefined,true,"lab");
 const before=saved.get("lastShelterWorldV1:pi:"+ref);
 e("homeVehicleTest").onclick(); assert(q.g?.vehicleLab);
 assert(q.useVehicleLab());
 for(let i=0;i<150;i++)q.update(.035);
 assert.equal(q.g.vehicleLab.stage,"driving");assert(q.g.driving);
 q.render();
 assert(q.exitVehicleLab());assert.equal(q.g,null);assert.equal(q.s.wood,108);
 assert.equal(saved.get("lastShelterWorldV1:pi:"+ref),before);
});

test("campaign draws the visible truck sprite in the world canvas",()=>{
 const {q,visual}=boot({vehicle:{owned:true,x:1720,y:1870,fuel:100},base:{player:{x:1753,y:1903}}});
 q.render(); assert(visual.some(f=>f?.includes("vehicle-trial/truck-isolated-")), "approved pickup canvas sprite");
 assert(!visual.some(f=>f?.includes("car-11")));
});
