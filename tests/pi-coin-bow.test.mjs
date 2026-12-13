import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const read=p=>fs.readFileSync(new URL("../web/client/"+p,import.meta.url),"utf8");
const game=read("js/game.js");
function init(){
 const env={window:{}};vm.runInNewContext(read("js/fort-market.js"),env);
 return env.window.LastShelterFort;
}
test("the shelter purchase is priced in coins and gives a bow and eight starter arrows",()=>{
 const market=init(),q=market.order({},1,"camp","bow",120,{bow:false,arrows:5});
 assert.equal(q.cost,28);assert.equal(q.p.qty,1);assert.equal(q.p.starterArrows,8);
 assert.equal(q.next.camp.bow,1);assert.equal(q.next.fort.bow,0);
 assert.equal(market.quote({},1,"fort","bow").price,20);
 assert.equal(market.order({},1,"camp","bow",27,{bow:false}).error,"funds");
 assert.equal(market.order({},1,"camp","bow",120,{bow:true}).error,"owned");
 assert.equal(market.order({},2,"fort","bow",120,{bow:true}).error,"owned");
 assert.equal(market.order({},1,"camp","bow",120,{bow:false,arrows:99995}).error,"carry");
});
test("actual market purchase button persists one bow and rejects a second purchase",()=>{
 const nodes=new Map(),FORT=init(),save={coins:120,armory:{bow:false,arrows:1}};
 const el=id=>{if(!nodes.has(id))nodes.set(id,{scrollTop:0,focus(){}});return nodes.get(id)};
 let writes=0,html="";
 const c={FORT,COINS:{read:x=>x},save,game:null,$:el,marketDay:()=>1,wallet:()=>save.coins,
   marketStock:()=>({bow:save.armory.bow,arrows:save.armory.arrows}),marketAvailability:()=>true,
   defenseText:(a,b)=>b,showModal:x=>html=x,attachFarmScroll(){},glyph:()=>"",playSfx(){},persist(){writes++},armoryAmmo:x=>x};
 const start=game.indexOf('function showFortMarket('),end=game.indexOf('const CREW_BOOST_PRICE',start);
 vm.runInNewContext(game.slice(start,end),c);
 c.showFortMarket("camp","bow");
 const bu=el("fortBuy");assert.match(html,/Hunting bow/);assert.match(html,/1 bow \+ 8 arrows/);
 bu.onclick();assert.equal(save.coins,92);assert.equal(save.armory.bow,true);assert.equal(save.armory.arrows,9);
 assert.equal(writes,1);assert.match(html,/Already owned/);
 bu.onclick();assert.equal(save.coins,92);assert.equal(writes,1);
 c.showFortMarket("camp","bow");assert.match(html,/already own a hunting bow/);
});
