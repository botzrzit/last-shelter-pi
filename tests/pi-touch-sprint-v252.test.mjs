import fs from "node:fs";
import vm from "node:vm";
import {test} from "node:test";
import assert from "node:assert/strict";
const root=new URL("../web/client/",import.meta.url);
const read=p=>fs.readFileSync(new URL(p,root),"utf8");
const engine=read("js/game.js");
const movement=engine.slice(engine.indexOf("function originalRunEnabled()"),engine.indexOf("function zombieSound("));
const click=engine.slice(engine.indexOf('const runButton=$("runBtn");'),engine.indexOf('const attack=$("attackBtn");'));
function gameVM(){
 let ready=true;
 const button={hidden:true,disabled:true,textContent:"",attrs:new Map(),getAttribute(k){return this.attrs.get(k);},setAttribute(k,v){this.attrs.set(k,v);}};
 const context={PI_MODE:false,game:{},keys:{},movePadState:{x:1,y:0},window:{LastShelterPiRunArt:{ready:()=>ready}},$:()=>button,localizedUiText:(ar,en)=>en,WALK_GAIT_THRESHOLD:.74};
 vm.runInNewContext(movement+click,context);
 return {...context,context,button,isReady:b=>{ready=b;}};
}
test("on-foot Pi sprint is synchronized with the button and changes actual movement",()=>{
 const f=gameVM(),g=f.context;
 g.refreshRunControl(g.game);
 assert.equal(f.button.hidden,false);
 assert.equal(f.button.attrs.get("aria-pressed"),"false");
 assert.equal(g.movementIntent().pace,.72);
 f.button.onclick();
 assert.equal(g.movementIntent().pace,1);
 assert.equal(f.button.attrs.get("aria-pressed"),"true");
 assert.ok(g.controlledFootStep({speed:150},1,1)>g.controlledFootStep({speed:150},.72,1));
 f.button.onclick();
 assert.equal(g.movementIntent().pace,.72);
 assert.equal(f.button.attrs.get("aria-pressed"),"false");
});
test("sprint leaves joystick direction, driving, houses, and trial rules intact",()=>{
 const f=gameVM(),g=f.context;
 f.button.onclick(); // remains disabled until the setup refreshes
 assert.equal(g.keys.sprint,undefined);
 g.refreshRunControl(g.game);f.button.onclick();
 for(const key of ["driving","homeRoom","towerRide","buildTrial","vehicleLab","photoStudio","lab","doorTrial","fogRescue","hordeCardTrial"]){
  g.game={[key]:true};g.refreshRunControl(g.game);
  assert.equal(f.button.hidden,true,key);
  assert.equal(g.keys.sprint,false,key);
  assert.equal(g.movementIntent().pace,key==="driving"?1:.72,key);
 }
 g.game={};f.isReady(false);g.refreshRunControl(g.game);
 assert.equal(f.button.hidden,true);
});
test("actual registered survivor artwork paints dedicated running cels, without a sprite transform",()=>{
 const sheet=fs.readFileSync(new URL("assets/sprites/survivor-motion-registered.webp",root));
 const kind=sheet.toString("ascii",12,16);
 assert.equal(kind,"VP8L");
 const word=sheet.readUInt32LE(21);
 const image={src:"loaded",complete:true,naturalWidth:(word&0x3fff)+1,naturalHeight:((word>>14)&0x3fff)+1};
 const requests=[];
 const window={LastShelterAssetLoader:{image:p=>{requests.push(p);return image;}}};
 vm.runInNewContext(read("js/pi-run-art.js"),{window,Image:class{constructor(){assert.fail("Preloaded art should be reused");}}});
 const sprites=window.LastShelterPiRunArt;
 assert.equal(sprites.ready(),true);
 assert.equal(requests.length,1);
 const draws=[];
 const ctx={save(){},restore(){},translate(){},drawImage(...args){draws.push(args);}};
 for(const heading of [0,2,4,6]){
  assert(sprites.draw(ctx,{x:25,y:48},{heading,gait:"run",phase:.4}));
  assert.equal(draws.at(-1)[1],12*144);
  assert.equal(draws.at(-1)[2],heading*140);
 }
 assert.match(engine,/if\(!work&&!axe&&!bow&&!shot&&p\.visualGait==="run"\)/);
});
test("a rotated portrait and coarse landscape both reserve a real Android navigation gutter",()=>{
 const css=read("css/pi-touch-controls.css"),html=read("index.html"),layout=read("css/style.css");
 assert.match(html,/href="css\/pi-touch-controls\.css\?v=252"/);
 assert.match(html,/id="runBtn"[^>]*aria-pressed="false"/);
 assert.match(html,/pi-run-art\.js\?v=252/);
 assert.match(layout,/transform:rotate\(90deg\)/);
 assert.match(css,/@media \(orientation:portrait\)\{[^]*?--original-hud-end:max\(58px,calc\(env\(safe-area-inset-bottom,0px\)/);
 assert.match(css,/@media \(orientation:landscape\) and \(pointer:coarse\)\{[^]*?--original-hud-end:max\(58px,calc\(env\(safe-area-inset-right,0px\)/);
 assert.match(css,/\.shelter-shortcuts\{\s*right:var\(--edge-right\)/);
 assert.match(css,/#runBtn\{\s*position:static;order:2;/);
});
