import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const gameRoot=new URL('../web/client/',import.meta.url);
const read=(f)=>readFileSync(new URL(f,gameRoot),'utf8');
const spec=JSON.parse(readFileSync(new URL('./reviewed-audio-sources.json',import.meta.url)));
const originals=new Set(['wood_chop','gate_open','gate_close','metal_gate','zombiePlayerImpact','coins','ui_confirm','pickaxe']);
function setup(){
 const playback=[],warnings=[],loops=[],groups=[];
 const w={localStorage:{getItem:()=>null,setItem(){}}};
 class AudioDirector{
  constructor(catalog,opts){this.catalog=catalog;this.opts=opts;this.loops=new Map();}
  volume(k,v){groups.push([k,v]);}mute(){} unlock(){this.unlocked=true;return Promise.resolve(true);}
  warm(){} silenceWorld(){} duckMusic(){}
  play(id,opts){playback.push({id,...this.catalog[id],opts});return Promise.resolve(true);}
  world(state){loops.push(state);return Promise.resolve(true);}
 }
 w.LastShelterSoundDirector={AudioDirector,baselines:{ambience:.60,voices:.35,sfx:.78}};
 const ctx=vm.createContext({window:w,performance:{now:()=>1000}});
 for(const f of ['soundscape-catalog','reviewed-audio','game-audio'])vm.runInContext(read('js/'+f+'.js'),ctx);
 return {w,playback,loops,groups,warnings,audio:w.LastShelterGameAudio};
}
test('selected sounds match user files byte-for-byte; no excluded or ambiguous clips',()=>{
 const {w}=setup(), reviewed=w.LastShelterReviewedAudio;
 assert.equal(Object.keys(reviewed).length,46);
 const forbidden=[2,3,7,8,16,24,36,51,87,101,112];
 for(const [cue,m] of Object.entries(spec)){
  assert(!forbidden.includes(m.id));
  assert(!originals.has(cue));
  assert.equal(reviewed[cue].files[0],m.files[0]);
  const mp3=readFileSync(new URL('assets/ls-audio-runtime-v171.dat',gameRoot)).subarray(m.offset,m.offset+m.size);
  assert.equal(createHash('sha256').update(mp3).digest('hex'),m.sha256);
  assert(m.peakDb+20*Math.log10(m.trim)<=-1.43);
 }
 assert.equal(spec.campaignVehicleDoorClose.id,17);
 assert.equal(spec.horde_far.id,1);
 assert.equal(spec.campaignVehicleIdle.variant,2);
 assert(spec.step_dirt.trim>1 && spec.step_grass.trim>1 && spec.bow.trim>1);
});
test('combat, crops and footsteps use reviewed samples, but original gate and axe stay on the original bank',()=>{
 const {audio,playback,w}=setup();
 audio.attach({state:'running'});
 for(const cue of ['pistol','rifle','bow','harvest','farmSow','step_dirt','zombieAlert','woodGateOpen','woodGateClose','wood'])
  assert.equal(audio.play(cue,{gain:.55}),true);
 for(const event of playback.slice(0,-3)){
  assert(event.files[0].startsWith('reviewed-ls-dec19/'));
  assert.equal(event.opts.volume,.55);
 }
 for(const event of playback.slice(-3))assert.deepEqual(event.files,w.LastShelterSoundCatalog[event.id].files);
 audio.setMuted(true);
 assert.equal(audio.play('pistol'),false);
 assert.equal(playback.length,10);
 audio.setMuted(false);
 audio.volume('voices',0);
 assert.equal(audio.play('zombieAttack'),true);
 assert.equal(playback.length,10);
});
test('new cues follow the campaign actions and leave auth/checkouts untouched',()=>{
 const {w}=setup();
 const game=read('js/game.js'),director=read('js/soundscape-director.js'),vehicle=read('js/vehicle-lab-audio.js');
 for(const cue of Object.keys(w.LastShelterReviewedAudio)){
  assert((game+director+vehicle).includes('"'+cue+'"'),cue);
 }
 assert.match(game,/woodGateOpen":"woodGateClose"/);
 assert.match(game,/zombieSound\("zombiePlayerImpact",z,1\)/);
 assert(!game.includes('eventStorePurchase'));
});
