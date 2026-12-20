import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const root=fs.existsSync('dist/js/game.js')?'dist':'web/client';
const game=fs.readFileSync(root+'/js/game.js','utf8');
test('the actual touch aim snaps survivor up/down/right/left and retains vehicle steering',()=>{
 let calls={};
 const box={movePad:{getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),style:{setProperty:(k,v)=>calls[k]=v}},movePadState:{id:1,x:0,y:0,axis:null},padRotation:{matches:false},game:{}};
 vm.createContext(box);vm.runInContext(game.slice(game.indexOf('function joystickPace('),game.indexOf('movePad.addEventListener("pointerdown"'))+'\nglobalThis.aim=aimPad;',box);
 const directions=[[[31,30],1,0],[[31,-32],0,-1],[[-36,30],-1,0],[[-31,35],0,1]];
 for(const [[x,y],dx,dy] of directions){box.movePadState.axis=null;box.aim({clientX:x+50,clientY:y+50});assert.equal(box.movePadState.x,dx);assert.equal(box.movePadState.y,dy);}
 box.movePadState.axis='x';box.aim({clientX:80,clientY:81});assert.equal(box.movePadState.y,0,'noise near a diagonal should not flip direction');
 box.aim({clientX:50,clientY:50});assert.equal(box.movePadState.x,0);assert.equal(box.movePadState.axis,null);
 box.padRotation.matches=true;box.aim({clientX:80,clientY:75});assert.equal(box.movePadState.x,0);assert.equal(box.movePadState.y,-1);
 box.game.driving=true;box.aim({clientX:80,clientY:80});assert(box.movePadState.x>0&&box.movePadState.y<0);
});
test('the tow thumbnail clips exactly one atlas cell even at the shop aspect ratio',()=>{
 assert.match(game,/class="tow-shop-art" width="92" height="92" viewBox="443 443 444 444" overflow="hidden"/);
});
if(root==='dist')test('Original 2 catalogs have 30 rounds and clearly separate USD preview from Pi pricing',()=>{
 const src=fs.readFileSync('dist/js/pi-shop.js','utf8');
 const sandbox={window:{ShelterI18n:{getLanguage:()=>'en'}}};vm.runInNewContext(src,sandbox);
 const shop=sandbox.window.LastShelterShop;
 assert.equal(shop.products.find(o=>o.id==='ammo').ammo,30);
 assert.equal(shop.products.find(o=>o.id==='ammo').amount,'0.3');
 let markup;shop.show({showModal:html=>markup=html,onClose(){},modalRoot:{querySelectorAll:()=>[],querySelector:()=>({})},displayCurrency:'USD'});
 assert.match(markup,/Preview prices only/);assert.match(markup,/\$0\.99/);assert.match(markup,/\$4\.99/);assert.doesNotMatch(markup,/\$0\.30/);
 assert.match(game,/const GEM_AMMO_ROUNDS=30/);assert.match(game,/armory\.ammo\+GEM_AMMO_ROUNDS/);assert.match(game,/ARMORY_AMMO_CAP-GEM_AMMO_ROUNDS/);
});
