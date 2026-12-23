import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {test} from 'node:test';
const game=fs.readFileSync(new URL('../web/client/js/game.js',import.meta.url),'utf8');
const REGEN=5*60*1000,T0=1_800_000_000_000;
function env(record,{now=T0,gameState=null,trial=false,verified=true,restoring=false}={}){
 const nodes={homeEnergy:{textContent:''},energy:{textContent:''},saveStatus:{}};
 const writes=[],cloud=[];
 const context=vm.createContext({Date:{now:()=>now},save:structuredClone(record),game:gameState,arenaSave:trial?{}:null,constructionSave:null,PI_NETWORK:true,
  syncSurvivorStats(){},playSfx(){},toast(){},document:{hidden:false},window:{LastShelterPiLogin:{isVerified:()=>verified},LastShelterLegal:{ready:()=>true},LastShelterCloudSave:{restoring,schedule:()=>cloud.push(true)}},
  localStorage:{setItem:(_key,data)=>writes.push(JSON.parse(data))},SAVEKEY:'fixture',capture(){},leaderboardStats(){return null},$:id=>nodes[id],
 });
 vm.runInContext(game.slice(game.indexOf('const ENERGY_REGEN_CAP='),game.indexOf('function capture()')),context);
 vm.runInContext(game.slice(game.indexOf('function persist(){'),game.indexOf('function cleanPlayerName')),context);
 vm.runInContext(game.slice(game.indexOf('const accountNeed='),game.indexOf('const skillRank=')),context);
 vm.runInContext(game.slice(game.indexOf('function gain(p,a){'),game.indexOf('const ENERGY_REGEN_CAP=')),context);
 return {ctx:context,advance:delta=>{now+=delta},setTime:value=>{now=value},record:()=>context.save,writes,cloud,nodes};
}
test('one energy every five minutes, carries partial intervals and persists balance with checkpoint',()=>{
 const e=env({energy:50,energyRegenAt:T0});
 e.advance(REGEN-1);assert.equal(e.ctx.energy(),50);assert.equal(e.writes.length,0);
 e.advance(1);assert.equal(e.ctx.energy(),51);assert.equal(e.record().energyRegenAt,T0+REGEN);
 e.advance(2*REGEN+1234);assert.equal(e.ctx.energy(),53);
 assert.equal(e.record().energyRegenAt,T0+3*REGEN);
 assert.equal(e.writes.length,2);assert.equal(e.cloud.length,2);
 const saved=e.writes.at(-1);assert.equal(saved.energy,53);assert.equal(saved.energyRegenAt,T0+3*REGEN);
 const reopened=env(saved,{now:T0+3*REGEN+1234});
 assert.equal(reopened.ctx.energy(),53);assert.equal(reopened.writes.length,0);
 reopened.advance(REGEN-1234);assert.equal(reopened.ctx.energy(),54);
});
test('full meter neither accrues hidden time nor writes constantly; first spend anchors before reload',()=>{
 const e=env({energy:100,energyRegenAt:0});
 e.advance(8*REGEN);assert.equal(e.ctx.energy(),100);assert.equal(e.writes.length,0);
 // Existing economic deduction, then existing persistence.
 e.record().energy-=3;assert(e.ctx.persist());assert.equal(e.record().energyRegenAt,T0+8*REGEN);
 const reopened=env(e.writes.at(-1),{now:T0+8*REGEN+REGEN-1});
 assert.equal(reopened.ctx.energy(),97);
 reopened.advance(1);assert.equal(reopened.ctx.energy(),98);
 reopened.advance(20*REGEN);assert.equal(reopened.ctx.energy(),100);assert.equal(reopened.record().energyRegenAt,0);
 reopened.record().energy-=1;reopened.ctx.persist();
 assert.equal(reopened.ctx.energy(),99);
});
test('legacy daily refill migrates without resetting balance or using ambiguous historical day timestamp',()=>{
 const legacy=env({energy:19,energyDay:T0-4*24*60*60*1000});
 assert.equal(legacy.ctx.energy(),19);assert.equal(legacy.record().energyRegenAt,T0);assert.equal(legacy.writes.length,1);
 legacy.advance(REGEN);assert.equal(legacy.ctx.energy(),20);
 const full=env({energy:100,energyDay:T0-86400000});
 assert.equal(full.ctx.energy(),100);assert.equal(full.record().energyRegenAt,0);
});
test('excess purchased energy remains intact and regeneration starts only below 100',()=>{
 const e=env({energy:170,energyRegenAt:T0-20*REGEN});
 assert.equal(e.ctx.energy(),170);assert.equal(e.record().energyRegenAt,0);
 e.advance(24*REGEN);assert.equal(e.ctx.energy(),170);
 e.record().energy-=70;e.ctx.persist();assert.equal(e.record().energy,100);assert.equal(e.record().energyRegenAt,0);
 e.record().energy-=2;e.ctx.persist();assert.equal(e.record().energy,98);
 e.advance(REGEN);assert.equal(e.ctx.energy(),99);
 e.record().energy+=30;e.ctx.persist();assert.equal(e.record().energy,129);assert.equal(e.record().energyRegenAt,0);
});
test('clock rollback does not grant extra energy or rewind the persisted checkpoint',()=>{
 const e=env({energy:52,energyRegenAt:T0});
 e.setTime(T0-3*REGEN);assert.equal(e.ctx.energy(),52);
 assert.equal(e.record().energyRegenAt,T0);assert.equal(e.writes.length,0);
 e.setTime(T0+REGEN-1);assert.equal(e.ctx.energy(),52);
 e.advance(1);assert.equal(e.ctx.energy(),53);assert.equal(e.record().energyRegenAt,T0+REGEN);
});
test('isolated trials, unverified account and cloud restoration never regenerate or write real saves',()=>{
 for(const options of [{trial:true},{gameState:{buildTrial:true}},{gameState:{lab:true}},{gameState:{photoStudio:true}},{gameState:{vehicleLab:true}},{verified:false},{restoring:true}]){
  const e=env({energy:40,energyRegenAt:T0-10*REGEN},options);
  assert.equal(e.ctx.energy(),40);e.ctx.refreshEnergyClock();assert.equal(e.writes.length,0);
 }
 const e=env({energy:2400,energyRegenAt:T0-100*REGEN},{trial:true});
 assert.equal(e.ctx.energy(),2400);assert.equal(e.record().energyRegenAt,T0-100*REGEN);
});
test('idle HUD updates and suspended browser settles offline once on return',()=>{
 const e=env({energy:30,energyRegenAt:T0});
 e.ctx.refreshEnergyClock();assert.equal(e.nodes.homeEnergy.textContent,'30');assert.equal(e.nodes.energy.textContent,'30');
 e.ctx.document.hidden=true;e.advance(3*REGEN);e.ctx.refreshEnergyClock();
 assert.equal(e.record().energy,30);assert.equal(e.writes.length,0);
 e.ctx.document.hidden=false;e.ctx.refreshEnergyClock();assert.equal(e.nodes.homeEnergy.textContent,'33');assert.equal(e.nodes.energy.textContent,'33');
 assert.equal(e.writes.length,1);e.ctx.refreshEnergyClock();assert.equal(e.writes.length,1);
 assert.match(game,/visibilitychange[\s\S]*?else \{refreshEnergyClock\(\);/);
 assert.match(game,/window\.setInterval\(refreshEnergyClock,1000\)/);
});

test('earned character level restores exactly 100 and clears the old partial checkpoint',()=>{
 const e=env({playerXP:49,accountXP:0,energy:24,energyRegenAt:T0-REGEN/2},{gameState:{}});
 e.ctx.gain(1,0);assert.equal(e.record().playerXP,50);
 assert.equal(e.record().energy,100);assert.equal(e.record().energyRegenAt,0);
 assert(e.ctx.persist());const reopened=env(e.writes.at(-1),{now:T0+REGEN});
 assert.equal(reopened.ctx.energy(),100);
 reopened.record().energy-=3;reopened.ctx.persist();assert.equal(reopened.record().energy,97);
 reopened.ctx.gain(0,0);reopened.ctx.gain(1,0);
 assert.equal(reopened.record().energy,97);assert.equal(reopened.record().energyRegenAt,T0+REGEN);
});
test('account-only threshold, ordinary construction XP and capped character level do not refill',()=>{
 const e=env({playerXP:0,accountXP:84,energy:30,energyRegenAt:T0});
 e.ctx.gain(0,1);assert.equal(e.record().energy,30);
 e.ctx.gain(8,12);assert.equal(e.record().energy,30);
 const capped=env({playerXP:1000000,accountXP:0,energy:40,energyRegenAt:T0});
 capped.ctx.gain(100,0);assert.equal(capped.record().energy,40);
});
test('level-up preserves paid surplus and isolated trial stock; no real refill in unverified/restoring contexts',()=>{
 const e=env({playerXP:49,accountXP:0,energy:160,energyRegenAt:T0});
 e.ctx.gain(1,0);assert.equal(e.record().energy,160);assert.equal(e.record().energyRegenAt,0);
 for(const options of [{trial:true},{gameState:{lab:true}},{gameState:{buildTrial:true}},{gameState:{photoStudio:true}},{verified:false},{restoring:true}]){
  const t=env({playerXP:49,accountXP:0,energy:27,energyRegenAt:T0},options);
  t.ctx.gain(1,0);assert.equal(t.record().energy,27);assert.equal(t.record().energyRegenAt,T0);assert.equal(t.writes.length,0);
 }
});
