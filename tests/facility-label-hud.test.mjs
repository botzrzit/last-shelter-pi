import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {test} from 'node:test';
const source=fs.readFileSync(new URL('../web/client/js/game.js',import.meta.url),'utf8');
function getFunctions(portrait,rect,resources){
 const env={
  canvas:{clientWidth:1000,clientHeight:500,getBoundingClientRect:()=>rect},
  document:{querySelectorAll:()=>resources.map(r=>({getBoundingClientRect:()=>r}))},
  getComputedStyle:()=>({visibility:'visible'}),
  matchMedia:()=>({matches:portrait})
 };
 vm.runInNewContext(source.slice(source.indexOf('function resourceLabelObstacles'),source.indexOf('function drawFacilityLabel')), env);
 return env;
}
test('Headquarters label avoids resource dock at 1000×500; outside labels stay put',()=>{
 const e=getFunctions(false,{left:0,right:1000,top:0,bottom:500,width:1000,height:500},[
  {left:216,right:784,top:5,bottom:45,width:568,height:40}
 ]);
 const r=e.resourceLabelObstacles({x:200,y:150},1.25);
 assert.equal(r[0].bottom,186);
 assert.equal(e.safeFacilityLabelY(600,175,40,r),206);
 assert.equal(e.safeFacilityLabelY(250,175,40,r),175);
 assert.equal(e.safeFacilityLabelY(600,230,40,r),230);
});
test('Rotated portrait uses logical coordinates, identical placement and footer avoidance',()=>{
 const e=getFunctions(true,{left:0,right:500,top:0,bottom:1000,width:500,height:1000},[
  {left:455,right:495,top:216,bottom:784,width:40,height:568},
  {left:8,right:48,top:300,bottom:700,width:40,height:400}
 ]);
 const r=e.resourceLabelObstacles({x:200,y:150},1.25);
 assert.equal(r[0].bottom,186);
 assert.equal(e.safeFacilityLabelY(600,175,40,r),206);
 assert.equal(e.safeFacilityLabelY(600,520,40,r),491.6);
});
test('Hidden or zero-size resource docks do not move labels',()=>{
 const e=getFunctions(false,{left:0,right:1000,top:0,bottom:500,width:1000,height:500},[{left:0,right:0,top:0,bottom:0,width:0,height:0}]);
 const r=e.resourceLabelObstacles({x:0,y:0},1);
 assert.equal(r.length,0);assert.equal(e.safeFacilityLabelY(500,35,50,r),35);
});
