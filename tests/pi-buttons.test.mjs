import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const read=p=>fs.readFileSync(new URL("../web/client/"+p,import.meta.url),"utf8");
const game=read("js/game.js");
const extract=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)+1));
test("coin supply is reachable from the Pi store and the resource bar without starting Pi Checkout",()=>{
 const calls=[],state={FORT:{},COINS:{},arenaSave:null,constructionSave:null,game:{paused:false},freezeForPanel(){this.game.paused=true;return true},resumeGame(){calls.push("resume")},closeModal(){calls.push("close")},showFortMarket(...args){calls.push(args)}};
 state.freezeForPanel=()=>{state.game.paused=true;return true;};
 vm.runInNewContext(extract("function openCoinSupplyMarket","function showFortMarket"),state);
 assert(state.openCoinSupplyMarket());
 assert.equal(calls[0][0],"camp");
 calls[0][2]();assert.equal(calls[1],"resume");
 state.game=null;
 const back=()=>calls.push("shop");
 assert(state.openCoinSupplyMarket({back,item:"stone",shelf:"مواد"}));assert.equal(calls[2][1],"stone");calls[2][2]();assert.equal(calls[3],"shop");
 state.game={lab:true};assert.equal(state.openCoinSupplyMarket(),false);
 assert.match(game,/if\(coin\)\{openCoinSupplyMarket\(\)/);
 assert.match(game,/openCoinSupply:FORT&&COINS[^\n]+openCoinSupplyMarket/);
 assert.match(game,/function vehicleMissionAvailable/); // Repair gates fuel, not the whole coins market.
 assert.match(game,/vehicle:.*أصلح السيارة/);
 assert.match(game,/const problem=!marketAvailability\(source\)\?"location"/);
 assert.match(read("js/pi-shop.js"),/piCoinSupply"\)\)\$\("piCoinSupply"\)\.onclick=openCoinSupply/);
});
test("tap either cuttable type, ignore stumps and far targets, and respect energy",()=>{
 const g={trees:[{id:"tree1",x:100,y:100,dist:45},{id:"stump",cut:true,x:200,y:100,dist:45},{id:"far",x:300,y:100,dist:300}],rocks:[{id:"rock",kind:"rock",x:210,y:200,hw:15,hh:9,dist:50}]};
 let enough=true;const notifications=[];
 const c={game:g,interactionDistance:t=>t.dist,AUTO_APPROACH:170,cost:()=>({e:2}),canPay:()=>enough,toast:t=>notifications.push(t),defenseText:(a,b)=>b,beginWork:t=>{g.work=t}};
 vm.runInNewContext(extract("function gatherAt",'canvas.addEventListener("click"'),c);
 assert.equal(c.gatherAt(100,38)?.id,"tree1");assert.equal(c.gatherAt(212,198)?.id,"rock");assert.equal(c.gatherAt(200,48),null);assert.equal(c.gatherAt(300,63),null);
 enough=false;assert.equal(c.startGather(g.rocks[0]),false);assert.equal(notifications[0],"Not enough energy");assert.equal(g.work,undefined);
 enough=true;assert(c.startGather(g.trees[0]));assert.equal(g.work.id,"tree1");
 assert.equal(c.startGather(g.rocks[0]),false);
 assert.match(read("css/original-bronze-hud.css"),/#fieldUpgrade:not\(\[data-work-kind="gather"\]\)/);
 assert.match(game,/if\(u.kind==="tree"\|\|u.kind==="rock"\)\{startGather\(u\)/);
});
test("the main HUD and modal-launch control groups still have distinct IDs and bindings",()=>{
 const html=read("index.html"),all=Array.from(html.matchAll(/<button[^<>]*\sid="([^"]+)"/g),m=>m[1]);
 assert.equal(all.length,new Set(all).size);
 for(const id of ["continueBtn","homeShop","sideBag","sideMap","sideCrew","sideShop","sideWall","sideMissions","sideStory","sideSound","sideCards","pauseBtn","zoomIn","zoomOut","zoomReset","fullscreenBtn","attackBtn","buildBtn","healBtn","farmNearby","repairBtn","fieldButton","nightBtn","towerAccess"]){
  assert(all.includes(id),id+" absent");
  assert.match(game,new RegExp('\\$\\("'+id+'"\\)'),id+" not wired");
 }
});
