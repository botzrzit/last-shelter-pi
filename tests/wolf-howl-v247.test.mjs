import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root=new URL('../web/client/',import.meta.url);
const code=fs.readFileSync(new URL('js/wolf.js',root),'utf8');
const atlas='assets/wildlife/wolf/howl-v247.webp';
const manifest=JSON.parse(fs.readFileSync(new URL('assets/pi-entry-files-v247.json',root)));
for(const [dir,dx,dy,row] of [['north',0,-220,0],['south',0,220,1],['east',220,0,2],['west',-220,0,3]]){
 test('howl: '+dir+' draws all eight cels, stays planted, and plays audio once',()=>{
  class Image{set src(p){this.path=p;this.complete=true;this.naturalWidth=1184;this.naturalHeight=592;}}
  const box={window:{},Image};vm.runInNewContext(code,box);
  const cues=[],draws=[],ctx={globalAlpha:1,save(){},restore(){},beginPath(){},ellipse(){},fill(){},drawImage(...args){draws.push(args);}};
  const p={x:600+dx,y:600+dy};
  const q=box.window.LastShelterWolf.create({spawns:[{id:'wolf',x:600,y:600,heading:'east'}],fixedHomes:true,sound:k=>cues.push(k)});
  q.update(.05,p);
  const w=q.entities[0];assert.equal(w.state,'howl');
  const seen=new Set();
  for(let k=0;k<54;k++){
   assert.equal(w.heading,dir);assert.equal(w.x,600);assert.equal(w.y,600);
   assert(q.draw(ctx,w));const [sheet,x,y]=draws.at(-1);assert.equal(sheet.path,atlas);assert.equal(y,row*148);seen.add(x/148);
   q.update(.05,p);
  }
  assert.deepEqual([...seen],[0,1,2,3,4,5,6,7]);
  assert.deepEqual(cues,['wolfHowl']);assert.equal(w.state,'howl');
  q.update(.05,p);assert.equal(w.state,'walk');assert.equal(cues.length,1);
 });
}
test('game preloads the compact atlas and current wolf script',()=>{
 const bytes=fs.readFileSync(new URL(atlas,root));
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 assert(bytes.length<180000);
 assert(manifest.includes(atlas));
 const boot=JSON.parse(fs.readFileSync(new URL('assets/pi-boot-files-v247.json',root)));
 assert(boot.includes(atlas));
 assert.match(fs.readFileSync(new URL('index.html',root),'utf8'),/js\/wolf\.js\?v=247/);
});
