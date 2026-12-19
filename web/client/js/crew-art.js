/* Painted survivors. Preserve the original sprites and project separate diagonal poses. */
(()=>{
"use strict";
const IDS=Object.freeze(["builder","gardener","medic","scout","guard"]);
const known=new Set(IDS),sheets=new Map(),poses=new WeakMap(),projected=new WeakMap();
const W=112,H=124,AX=56,AY=110,SCALE=.54,TOTAL=25;
const MOTION=Object.freeze({
 idle:[0,1,1],walk:[1,8,105],run:[9,8,70],work:[17,5,176],rest:[22,3,420]
});
const ACTIONS=Object.freeze({stand:"idle",walking:"walk",running:"run",working:"work",resting:"rest"});
// East, South-East, South, South-West, West, North-West, North, North-East.
const FACINGS=Object.freeze([
 [0,0],[3,1],[3,0],[3,-1],[1,0],[2,-1],[2,0],[2,1]
]);
const SLICE=Math.PI/4;
const round8=n=>(Math.round(n)%8+8)%8;
const facing=(dx,dy,current=2)=>{
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<.002)return current;
 const a=Math.atan2(dy,dx),offset=Math.atan2(Math.sin(a-current*SLICE),Math.cos(a-current*SLICE));
 return Math.abs(offset)<SLICE*.64?current:round8(a/SLICE);
};
const move=k=>k==="walk"||k==="run";
const atlas=id=>`assets/crew/${id}-atlas.webp`;
const portrait=id=>known.has(id)?`assets/crew/${id}-portrait.webp`:null;
function sheet(id){
 if(!known.has(id))return null;
 const warmed=window.LastShelterAssetLoader?.image(atlas(id));if(warmed)return warmed;
 let img=sheets.get(id);
 if(!img){img=new Image();img.decoding="async";img.src=atlas(id);sheets.set(id,img);}
 return img;
}
function preload(ids=IDS){
 const load=id=>{if(id==="guard")window.LastShelterKarimaArt?.preload();if(id==="builder")window.LastShelterSamerArt?.preload();if(id==="gardener"){window.LastShelterLayanArt?.preload();window.LastShelterLayanCombatArt?.preload("bow");window.LastShelterLayanCombatArt?.preload("axe");}if(id==="medic"||id==="scout")window.LastShelterSpecialistArt?.preload(id);sheet(id);};
 if(typeof ids==="string"){load(ids);return;}
 if(ids?.[Symbol.iterator])for(const id of ids)load(id);
}
function surface(w,h){
 if(typeof OffscreenCanvas==="function")return new OffscreenCanvas(w,h);
 if(typeof document==="undefined"||!document.createElement)return null;
 const c=document.createElement("canvas");c.width=w;c.height=h;return c;
}
const poseType=k=>Object.hasOwn(ACTIONS,k)?ACTIONS[k]:Object.hasOwn(MOTION,k)?k:"idle";
function frame(p,key,dx,dy,time,speed){
 const t=Number.isFinite(time)?time:0;
 const prev=poses.get(p),fresh=!prev||t<prev.time||t-prev.time>330;
 const initial=Number.isFinite(dx)&&Number.isFinite(dy)&&Math.hypot(dx,dy)>=.002?round8(Math.atan2(dy,dx)/SLICE):2;
 const f=facing(dx,dy,fresh?initial:prev.dir);
 const state=fresh?{kind:key,dir:f,time:t,cycle:0,since:t,lastCol:0,settle:null}:prev;
 const step=t-state.time;
 if(key!==state.kind){
  state.settle=move(state.kind)&&!move(key)?{col:state.lastCol,dir:state.dir,until:t+58}:null;
  if(!move(key)||!move(state.kind))state.cycle=0;
  state.kind=key;state.since=t;
 }
 if(move(key)){
  const ref=key==="run"?88:50;
  const rate=Number.isFinite(speed)?Math.min(1.4,Math.max(.62,speed/ref)):1;
  state.cycle=(state.cycle+step/MOTION[key][2]*rate)%8;
 }else state.cycle=(t-state.since)/MOTION[key][2];
 state.time=t;state.dir=f;poses.set(p,state);
 if(state.settle&&t<state.settle.until&&state.settle.dir===f)return [state.settle.col,f];
 const [start,count]=MOTION[key];
 const col=start+Math.floor(state.cycle+1e-8)%count;state.lastCol=col;
 return [col,f];
}
// A narrow 3/4 projection of the painted front or back, rather than horizontally
// flipping an outfit. Head, shoulders and boots rotate at different depths.
function diagonal(img,col,row,turn){
 let cells=projected.get(img);
 if(!cells){cells=new Map();projected.set(img,cells);}
 const code=(row*TOTAL+col)*2+(turn>0?1:0);
 if(cells.has(code))return cells.get(code);
 const tile=surface(W,H),ink=tile?.getContext("2d");
 if(!ink)return null;
 ink.imageSmoothingEnabled=true;
 for(let y=0;y<H;y++){
  const neck=Math.exp(-(((y-37)/15)**2)),chest=Math.exp(-(((y-60)/37)**2));
  const center=AX+turn*(neck*4.2+chest*2.5);
  const tapered=.16*chest+.11*neck;
  const left=.78+turn*tapered,right=.78-turn*tapered;
  // Perspective narrows the far arm and far cheek more than the near side.
  ink.drawImage(img,col*W,row*H+y,AX,1,center-AX*left,y,AX*left+.31,1);
  ink.drawImage(img,col*W+AX,row*H+y,W-AX,1,center,y,(W-AX)*right,1);
 }
 cells.set(code,tile);
 return tile;
}
function draw(ctx,id,p,{action="idle",dx=0,dy=1,time=performance.now(),speed,elapsed,scale=SCALE,karima=true}={}){
 if(!ctx||!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return false;
 const key=poseType(action);
 if((id==="medic"||id==="scout")&&window.LastShelterSpecialistArt?.draw(ctx,id,p,{action,dx,dy,time,speed,elapsed}))return true;
 if(id==="gardener"&&window.LastShelterLayanArt?.draw(ctx,p,{action,dx,dy,time,speed,elapsed}))return true;
 if(id==="builder"&&window.LastShelterSamerArt?.draw(ctx,p,{action,dx,dy,time,speed,elapsed}))return true;
 if(id==="guard"&&karima&&window.LastShelterKarimaArt?.draw(ctx,p,{action:action==="alert"||action==="gate"?action:key==="work"?"watch":key,dx,dy,time,elapsed}))return true;
 const img=sheet(id);
 if(!img?.complete||img.naturalWidth!==W*TOTAL||img.naturalHeight!==H*4)return false;
 const [col,face]=frame(p,poseType(action),dx,dy,time,speed),[row,turn]=FACINGS[face];
 const s=Number.isFinite(scale)&&scale>0?scale:SCALE;
 const box=[p.x-AX*s,p.y+5-AY*s,W*s,H*s];
 ctx.save();
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 const tile=turn&&diagonal(img,col,row,turn);
 if(tile)ctx.drawImage(tile,...box);
 else ctx.drawImage(img,col*W,row*H,W,H,...box);
 ctx.restore();
 return true;
}
window.LastShelterCrewArt=Object.freeze({draw,preload,portrait,ids:IDS,facing});
})();
