import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const path=(file,extension='.webp')=>new URL('../web/client/assets/frontier/ironworks-'+file+extension,import.meta.url);
const files=['steel','assembly','loading','dispatch','workshop','box-blue','box-rust','box-sand','box-olive','freight','forklift'];
function layout(b){
 assert.equal(b.toString('ascii',0,4),'RIFF');
 assert.equal(b.toString('ascii',12,16),'VP8X');
 assert.equal(b[20]&16,16);
 return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];
}
test('all eleven painted replacements preserve the transparent sprite canvas',()=>{
 let total=0;
 for(const f of files){
  const before=readFileSync(path(f)),after=readFileSync(path(f+'-painted'));
  assert.deepEqual(layout(after),layout(before),f);
  assert.notDeepEqual(before,after,f); total+=after.length;
 }
 assert(total<1_200_000);
});
test('district assets use the new selective art path with legacy loading fallback',()=>{
 const js=readFileSync(new URL('../web/client/js/frontier-landmarks.js',import.meta.url),'utf8');
 for(const f of files)assert.ok(js.includes('"'+f+'"'),f);
 assert.match(js,/if\(variant\)img\.onerror=/);
 assert.match(js,/variant\?"-painted":""/);
 assert.match(js,/const fresh=paintedIronworks\.has\(s\.file\)/);
});
