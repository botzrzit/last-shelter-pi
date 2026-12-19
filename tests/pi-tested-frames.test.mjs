import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
const root=new URL('../web/client/',import.meta.url),read=f=>fs.readFileSync(new URL(f,root),'utf8');
class Image{
 set src(url){this.path=url;this.complete=true;const b=fs.readFileSync(new URL(url,root));const kind=b.toString('ascii',12,16);
  if(kind==='VP8X'){this.naturalWidth=b.readUIntLE(24,3)+1;this.naturalHeight=b.readUIntLE(27,3)+1;}
  else if(kind==='VP8 '){this.naturalWidth=b.readUInt16LE(26)&0x3fff;this.naturalHeight=b.readUInt16LE(28)&0x3fff;}
  else{const h=b.readUInt32LE(21);this.naturalWidth=(h&0x3fff)+1;this.naturalHeight=((h>>14)&0x3fff)+1;}}
}
const window={};vm.runInNewContext(read('js/pi-survivor-frames.js'),{window,Image});
const F=window.LastShelterPiSurvivorFrames,manifest=JSON.parse(read('assets/pi-entry-files-v'+read('js/game.js').match(/BUILD_REV="(\d+)"/)[1]+'.json'));
test('selected files are present, and the new sheet does not change construction or gate artwork',()=>{
 F.preload();
 assert.equal(new Set(manifest).size,manifest.length);
 assert(manifest.every(f=>fs.existsSync(new URL(f,root))));
 assert(!manifest.some(f=>/survivor-v150\/(dig|build)/.test(f)));
 const game=read('js/game.js'),src=game.slice(game.indexOf('function drawSelectedPiPose'),game.indexOf('function drawPlayer'));
 const stub={window:{LastShelterPiSurvivorFrames:new Proxy({},{get(){throw Error('unexpected new work art');}})},game:{work:null}};
 vm.runInNewContext(src,stub);
 for(const kind of ['build','wall','repair','reinforce']){stub.game.work={walk:false,target:{kind}};assert.equal(stub.drawSelectedPiPose({},1),false);}
 assert.match(game,/w\.target\.kind==="tree"&&CHOP_SPRITE\.ready/);
 assert.match(game,/LastShelterSurvivorBuild\?\.draw/);
});
test('the tested movement works across all headings and mirrors only the left side',()=>{
 const got=[];
 const ctx={save(){},restore(){},translate(){},scale(){},drawImage(i,x){got.push([i.path.split('/').at(-1),x/240]);}};
 for(const [dx,dy,id] of [[0,-1,'north'],[1,-1,'north'],[-1,-1,'north'],[0,1,'south'],[1,0,'side'],[-1,0,'side']]){
  for(let i=0;i<8;i++){
   assert(F.draw(ctx,{x:1,y:2,dirX:dx,dirY:dy,visualGait:'walk',visualStride:(i+.5)/8}));
   assert.deepEqual(got.at(-1),['walk-'+id+'-v153.webp',i]);
  }
 }
 for(const id of ['pistol','rifle','bow']){
  const p={x:1,y:2,dirX:1,dirY:-1,sheetAim:{id,dx:1,dy:-1,at:90}};
  assert(F.draw(ctx,p,{aim:F.held(p,id,3089)}));
  assert.equal(got.at(-1)[0],id+'-ne.webp');
  assert.equal(F.held(p,id,3090),null);
 }
});
test('versioned bootstrap keeps Pi verification and cache generation, without purging unchanged media',()=>{
 const html=read('index.html'),login=read('js/pi-login-gate.js'),loader=read('js/pi-assets-loader.js'),sw=read('pi-static-cache.js');
 assert.match(html,/pi-survivor-frames\.js\?v=\d+[^]*pi-login-gate\.js\?v=\d+/);
 assert.match(login,/if\(!active\|\|loaded\|\|loading/);
 assert.match(login,/if\(!window\.LastShelterAssetLoader\?\.ready\)/);
 const loadRevision=login.match(/script\("js\/game\.js\?v=(\d+)"\)/)?.[1];
 assert.ok(loadRevision);
 assert.equal(loadRevision,read('js/game.js').match(/const BUILD_REV="(\d+)"/)?.[1]);
 assert.match(loader,new RegExp("cacheRelease="+loadRevision+"(?:,|;)"));
 assert.match(sw,new RegExp("generation="+loadRevision+",mediaEpoch=145"));
});
test('the Pi mixer defaults to 60% for just seven nature cues, with untouched stored settings',async()=>{
 const source=[];class AudioDirector{constructor(c,o){this.options=o;source.push(o);}mute(){} volume(){} warm(){} unlock(){return Promise.resolve(true);} }
 const state={master:.77,ambience:.44,effects:.61,music:.5,voices:.94};
 const localStorage={getItem:()=>JSON.stringify(state),setItem:()=>assert.fail('no migration must write settings')};
 const w={LastShelterSoundCatalog:{},LastShelterSoundDirector:{baselines:{},AudioDirector},localStorage};
 vm.runInNewContext(read('js/game-audio.js'),{window:w});
 w.LastShelterGameAudio.attach({state:'running'});
 assert.equal(source[0].natureGain,.60);
 assert.deepEqual({...w.LastShelterGameAudio.snapshot()},state);
 assert.match(read('js/soundscape-director.js'),/NATURE_CUES = new Set\(\["birds","wind","night","water","rain","foliage","distant_dog"\]\)/);
});

test('registered diagonal sprites keep a fixed foot anchor across walking and sprinting',()=>{
 vm.runInNewContext(read('js/survivor-registered.js'),{window,Image});
 const got=[];
 const ctx={save(){},restore(){},translate(x,y){got.push([x,y]);},scale(){},drawImage(i,x,y,w,h,dx,dy,dw,dh){got.push([i.path,x,y,w,h,dx,dy,dw,dh]);}};
 for(const [dx,dy,row] of [[1,1,1],[-1,1,3],[-1,-1,5],[1,-1,7]])for(const [gait,col] of [['walk',3],['run',11]]){
  assert(F.draw(ctx,{x:14,y:23,dirX:dx,dirY:dy,visualGait:gait,visualStride:.3}));
  assert.deepEqual(got.at(-2),[14,28]);
  assert.deepEqual(got.at(-1),['assets/sprites/survivor-motion-registered.webp',col*144,row*140,144,140,-36,-60,72,70]);
 }
});
test('north and south bow/firearm origins resolve to the exact same visible diagonal as held art',()=>{
 const seen=[];
 const ctx={save(){},restore(){},translate(){},scale(){},drawImage(i){seen.push(i.path.split('/').at(-1));}};
 for(const id of ['bow','pistol','rifle'])for(const [dy,left,label,diag] of [[-1,false,'ne',7],[-1,true,'nw',5],[1,false,'se',1],[1,true,'sw',3]]){
  const p={x:2,y:3,dirX:0,dirY:dy,sheetFacingSide:left?4:0};
  assert.deepEqual(F.origin(id,0,dy,undefined,p),F.origin(id,0,dy,diag,p));
  assert(F.draw(ctx,p,{aim:{id,dx:0,dy}}));
  assert.equal(seen.at(-1),id+'-'+label+'.webp');
 }
});
test('wood cutting reaches cell 6 on the original sound contact and uses no extrapolated frames',()=>{
 const got=[];
 const ctx={save(){},restore(){},translate(){},scale(){},drawImage(i,x,w){got.push([i.path,x/240]);}};
 for(const [time,frame] of [[0,0],[.4,4],[.5,5],[.82,5],[1,0]]){
  assert(F.draw(ctx,{x:2,y:3,dirX:-1,dirY:0},{work:{kind:'tree',time,dx:-1,period:1,impact:.5}}));
  assert.deepEqual(got.at(-1),['assets/survivor-v150/tree.webp',frame]);
 }
});
test('art and compact contextual HUD are hooked on the gated Pi entry',()=>{
 const html=read('index.html'),css=read('css/original-bronze-hud.css'),game=read('js/game.js');
 assert.match(html,/survivor-registered\.js[^]*pi-survivor-frames\.js[^]*pi-login-gate/);
 assert.match(css,/#fieldUpgrade:not\(\[hidden\]\)/);
 assert.match(css,/--tool-zoom-clearance/);
 assert.match(game,/if\(!game\|\|game\.paused\|\|game\.ended\)return false;\n const cards=nearbyCards/);
 for(const id of ['bow','arrow','axe','pistol','rifle'])assert(fs.existsSync(new URL(F.icon(id),root)));
});
