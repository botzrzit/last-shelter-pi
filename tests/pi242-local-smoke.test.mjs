import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const file=(f)=>fs.readFileSync(new URL("../web/client/"+f,import.meta.url),"utf8");
const accountRef="pi_"+"1".repeat(48);
const key="lastShelterWorldV1:pi:"+accountRef,initial={coins:421,armory:{owned:{rifle:true},ammo:25,receipts:["pi:"+"1".repeat(32)]},wood:74,accountXP:85,med:3,energy:64,energyDay:Date.now(),upgrades:{hq:1}};
function boot(seed=initial,clear=false,rail=false,east=false){
 const els=new Map(),storage=new Map([[key,JSON.stringify(seed)]]);
 const el=id=>{
  if(!els.has(id))els.set(id,{textContent:"",style:{removeProperty(){},setProperty(){}},setAttribute(){},dataset:{},addEventListener(){},classList:{add(){},remove(){},toggle(){},contains(){return false}}});
  return els.get(id);
 };
 const canvas=el("arena");canvas.clientWidth=922;canvas.clientHeight=475;
 canvas.getContext=()=>new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get(t,k){return t[k]??(()=>{})}});
 class Image{set src(v){this.complete=true;this.naturalWidth=220;this.naturalHeight=190;this.onload?.()}}
 let verified=true;el("body").dataset.originalAudit="2";const c={window:{LastShelterPiLogin:{identity:{accountRef},isVerified:()=>verified},addEventListener(){}},Image,document:{getElementById:el,querySelectorAll:()=>[],body:el("body"),addEventListener(){}},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},structuredClone,ResizeObserver:class{observe(){}},
  performance:{now:()=>1000},devicePixelRatio:1,requestAnimationFrame:()=>7,cancelAnimationFrame(){},
  matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){},setTimeout(){},clearTimeout(){}};
 const files=['loot-catalog','farm-art','farm','restaurant','zombie-roster','shelter-coins','facility-perks','facility-visuals','world-encounters','world-art','frontier','world-expansion','frontier-landmarks','shelter-cycle','missions','crew','defense-prep','fog-rescue','house-floor','shelter-logistics','fort-market'];
 const requestedArt=[];
 const orig=Object.getOwnPropertyDescriptor(Image.prototype,"src").set;
 Object.defineProperty(Image.prototype,"src",{set(v){requestedArt.push(v);orig.call(this,v);}});
 if(east)files.splice(files.indexOf("frontier"),0,"east-villages");
 if(rail)files.splice(files.indexOf("frontier"),0,"vehicle","rail-expansion");
 for(const id of files)vm.runInNewContext(file("js/"+id+".js"),c);
 if(clear)vm.runInNewContext(file("js/clear-gate.js"),c);
 const src=file("js/game.js");
 const tail='globalThis.qa={update,enterWorld,moveBody,driveStep,vehicleData,homeAccess,viewFrame,toggleHomeAccess,refreshHomeAccess,facilities,persist,solids,drawOpenHouse,remainingHouseSupply,nearbyHouseSupply,get save(){return save},get game(){return game}, openPiShop};})();';
 vm.runInNewContext(src.trimEnd().slice(0,-5)+tail,c);
 return {q:c.qa,storage,el,setVerified:v=>verified=v,window:c.window,land:c.window.LastShelterLandmarks,F:c.window.LastShelterHouseFloor,R:c.window.LastShelterRailExpansion,E:c.window.LastShelterEastVillages,FRONT:c.window.LastShelterFrontier,requestedArt};
}

test("isolated Mainnet: requires Pi identity, preserves existing save and routes to the existing Pi shop",()=>{
 const {q,F,storage,window,setVerified}=boot(initial,true,true,true);
 setVerified(false);
 assert.equal(q.enterWorld(),false);
 assert.equal(q.game,null);
 setVerified(true);
 assert.notEqual(q.enterWorld(),false);
 assert.equal(q.save.coins,421);
 assert.equal(q.save.armory.ammo,25);
 assert.equal(q.save.armory.receipts[0],"pi:"+"1".repeat(32));
 assert.equal(q.save.armory.owned.rifle,true);
 const room=F.placeRoom(q.facilities().find(x=>x.id==="hq"),"shelter");
 Object.assign(q.game.player,{x:room.doorX,y:room.doorY+5});
 assert.equal(q.toggleHomeAccess(),true);
 q.persist();
 assert.equal(JSON.parse(storage.get(key)).coins,421);
 assert.equal(storage.has("lastShelterWorldV1"),false);
 let config;
 const checkout=window.LastShelterPiCheckout={recover:()=>Promise.resolve()};
 window.LastShelterShop={show:c=>config=c};
 window.LastShelterGems={show(){},recover(){}};
 q.openPiShop();
 assert.equal(config.checkout,checkout);
 assert.equal(typeof config.openGems,"function");
 assert.equal(typeof config.openCoinSupply,"function");
 assert.equal(config.displayCurrency,undefined);
 assert.equal(window.LastShelterFrontier.insidePlayable(42550,8990,12),true);
});
