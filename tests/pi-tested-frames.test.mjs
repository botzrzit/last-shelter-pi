import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
const root=new URL('../web/client/',import.meta.url),read=f=>fs.readFileSync(new URL(f,root),'utf8');
class Image{
 set src(url){this.path=url;this.complete=true;const b=fs.readFileSync(new URL(url,root));const h=b.readUInt32LE(21);this.naturalWidth=(h&0x3fff)+1;this.naturalHeight=((h>>14)&0x3fff)+1;}
}
const window={};vm.runInNewContext(read('js/pi-survivor-frames.js'),{window,Image});
const F=window.LastShelterPiSurvivorFrames,manifest=JSON.parse(read('assets/pi-entry-files-v156.json'));
test('all selected files are present, and new construction and wood cutting art is excluded',()=>{
 F.preload();
 assert.equal(new Set(manifest).size,manifest.length);
 assert(manifest.every(f=>fs.existsSync(new URL(f,root))));
 assert(!manifest.some(f=>/survivor-v150\/(tree|dig|build)/.test(f)));
 const game=read('js/game.js'),src=game.slice(game.indexOf('function drawSelectedPiPose'),game.indexOf('function drawPlayer'));
 const stub={window:{LastShelterPiSurvivorFrames:new Proxy({},{get(){throw Error('unexpected new work art');}})},game:{work:null}};
 vm.runInNewContext(src,stub);
 for(const kind of ['tree','build','wall','repair','reinforce']){stub.game.work={walk:false,target:{kind}};assert.equal(stub.drawSelectedPiPose({},1),false);}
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
 assert.match(loader,/cacheRelease=157/);
 assert.match(sw,/generation=157,mediaEpoch=145/);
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
