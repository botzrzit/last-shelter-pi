/* Last Shelter: illustrated, eight-direction zombie motion, separate from gameplay. */
(()=>{
"use strict";
const WIDTH=112,HEIGHT=120, PIVOT_X=.5;
const WALK_FRAMES=8, IDLE_START=8,IDLE_FRAMES=4, HIT_START=12,HIT_FRAMES=5;
const variants={
 walker:{size:1},
 runner:{size:.92},
 tank:{size:1.19}
};
const aliases={walker:"walker",runner:"runner",tank:"tank",spitter:"runner",brute:"tank"};
const fallbackKinds={armored:"tank",spore:"walker",sprinter:"runner",lurker:"walker",crawler:"walker"};
const legacyType=id=>Object.hasOwn(aliases,id)?aliases[id]:roster?.get(id)?.fallback??
 (Object.hasOwn(fallbackKinds,id)?fallbackKinds[id]:"walker");
const sheets=Object.fromEntries(Object.keys(variants).map(type=>{
 const image=new Image();image.src="assets/zombies/"+type+".webp";
 return [type,image];
}));
// Painted atlases for the two core appearances; legacy atlases remain decode fallbacks.
const united=new Image();united.src="assets/zombies/walker-painted-v127.webp";
const heavy=new Image();heavy.src="assets/zombies/tank-painted-v127.webp";
const paintedTank=id=>id==="tank"||id==="brute";
const roster=window.LastShelterZombieRoster;
const extraArt=new Map();
function atlas(type){
 if(type==="walker"||!type)return united;
 if(paintedTank(type))return heavy;
 if(!roster?.get(type))return null;
 const warmed=window.LastShelterAssetLoader?.image(`assets/zombies/${type}-full.webp`);if(warmed)return warmed;
 if(!extraArt.has(type)){const img=new Image();img.decoding="async";img.src=`assets/zombies/${type}-full.webp`;extraArt.set(type,img);}
 return extraArt.get(type);
}
function preload(types){for(const type of types)atlas(type);}
const WALK_SCALE=.44,CELL_W=192,CELL_H=160,GROUND_X=96,GROUND_Y=145;
const FALL_MS=570,BODY_MS=1920;
// Per-cell crown/face center and head radius (atlas pixels), sampled from the
// opaque crown bands of the five living rows; row 4 mirrors with the attack.
const HEADS=Object.freeze({
 'armored':[97,34,16,95,34,16,97,36,16,96,33,16,78,35,16,80,34,17,78,38,17,79,36,16,113,35,16,112,34,16,112,38,17,112,36,16,96,29,16,95,29,16,96,32,16,96,29,16,128,38,15,128,40,15,132,42,15,131,41,15],
 'climber':[94,30,13,96,29,13,96,32,13,98,29,13,75,30,12,76,30,13,76,34,13,76,32,13,116,31,13,114,29,13,114,34,13,116,31,13,94,23,12,96,24,13,94,27,13,96,24,13,124,34,13,124,35,13,126,37,13,126,37,13],
 'crawler':[99,68,12,96,69,13,98,70,12,96,68,12,60,80,18,52,79,16,64,83,16,58,81,17,134,79,18,136,79,16,129,83,16,130,81,17,96,68,12,94,68,12,96,71,12,94,68,12,148,72,13,151,74,12,136,77,13,148,76,13],
 'drifter':[94,31,12,96,30,13,94,32,13,98,30,12,74,31,12,78,31,13,74,35,12,79,33,12,118,32,13,114,30,12,117,35,12,113,32,13,93,24,12,96,25,12,93,29,12,97,26,12,128,35,13,128,36,13,130,38,13,130,38,13],
 'drowned':[96,33,13,96,33,13,96,35,13,98,32,13,80,34,13,82,33,13,81,37,14,82,35,13,110,34,13,110,33,13,110,37,14,110,35,13,94,27,13,96,28,13,94,31,13,98,27,13,126,37,13,126,39,13,130,41,13,129,40,13],
 'ember':[98,32,11,96,33,12,98,35,12,97,32,12,80,34,13,80,33,13,80,37,12,80,35,12,112,34,12,112,33,13,111,37,12,111,35,12,94,32,12,94,32,12,94,36,12,94,32,12,126,38,12,126,40,11,130,42,11,128,42,12],
 'ferryman':[96,33,14,94,33,14,96,35,14,95,32,14,80,34,14,82,33,14,80,36,14,81,35,14,111,34,14,110,33,14,111,36,14,110,35,14,95,27,14,94,28,14,95,31,14,95,27,14,126,36,13,126,38,13,131,40,14,130,39,14],
 'herder':[98,25,9,96,25,9,98,27,9,96,24,9,80,26,10,80,26,10,81,29,10,81,28,11,111,26,10,110,25,9,110,29,10,110,27,9,96,19,9,96,20,9,96,23,9,96,19,9,127,29,9,128,31,9,132,33,9,130,32,9],
 'lurker':[96,29,11,94,29,12,96,31,11,94,28,11,82,30,12,82,29,12,82,33,12,82,31,12,110,30,12,110,29,12,110,33,12,110,31,12,98,23,11,97,24,11,98,27,10,98,23,11,126,33,12,126,35,12,130,37,12,129,36,12],
 'medic':[97,33,13,96,32,13,98,35,13,97,32,13,74,33,13,76,33,13,76,37,13,76,35,13,118,34,13,116,32,13,116,37,13,116,34,14,96,26,13,96,27,13,96,30,13,96,27,13,124,37,13,124,38,13,127,40,13,127,40,13],
 'miner':[96,30,15,94,30,15,96,32,15,96,29,15,80,31,15,82,30,15,80,34,15,82,32,15,110,31,15,110,30,15,110,34,15,110,32,15,96,24,15,94,25,15,96,28,15,96,24,15,126,34,15,126,36,15,130,38,15,130,37,15],
 'scavenger':[96,23,12,98,22,12,96,25,12,98,22,13,74,23,12,76,23,12,76,27,12,76,25,12,118,24,12,116,22,12,116,27,12,116,24,12,94,17,12,96,18,12,94,21,12,96,18,12,125,27,12,125,28,12,128,30,12,128,30,12],
 'spore':[95,39,14,96,39,14,99,39,14,95,39,14,72,41,16,72,41,15,74,43,15,70,42,14,116,44,16,116,44,16,114,46,16,118,45,15,98,37,12,96,37,13,98,39,13,100,38,13,113,46,16,112,49,18,116,49,16,120,47,16],
 'sprinter':[99,36,11,100,39,11,103,40,11,100,40,10,72,43,14,74,43,12,78,43,12,78,42,12,123,41,12,122,43,12,120,43,12,124,42,12,97,40,10,94,39,10,96,43,10,96,39,10,124,45,12,131,46,12,132,48,12,132,47,12],
 'straggler':[97,32,16,95,32,16,97,34,16,96,31,16,78,33,15,80,32,16,79,36,16,80,34,15,113,33,16,112,32,15,112,36,16,112,34,15,96,26,16,94,27,15,96,30,16,96,26,16,128,36,14,128,38,14,132,40,14,130,39,14],
 'walker':[92,39,12,93,39,12,91,40,12,93,40,12,89,39,12,71,39,12,70,39,12,75,42,12,103,39,12,121,39,12,122,39,12,117,42,12,92,34,12,94,36,12,96,36,12,99,36,12,115,43,12,111,42,12,110,39,12,117,39,12],
 'tank':[92,40,13,95,41,13,92,38,13,91,38,13,107,45,13,95,45,13,107,46,13,96,46,13,85,45,13,97,45,13,85,46,13,96,46,13,93,34,13,92,37,13,92,36,13,92,38,13,120,51,13,103,52,13,102,52,13,124,50,13],
 'warden':[97,34,16,95,34,16,98,36,15,96,33,15,79,33,16,80,32,16,77,37,17,80,34,15,112,33,16,111,32,16,112,36,16,114,35,18,96,25,14,94,26,14,96,30,14,96,25,14,128,36,14,128,38,14,133,40,14,134,40,16],
 'watchman':[98,32,18,96,32,18,98,34,18,96,31,18,79,33,18,80,32,18,79,36,18,80,34,18,112,33,18,112,32,18,112,36,18,112,34,18,96,26,18,96,27,18,96,30,18,96,26,18,128,36,18,128,38,18,132,40,18,131,39,18],
 'welder':[100,34,15,98,34,15,100,36,15,99,33,15,77,35,16,78,34,16,78,38,16,78,36,16,114,35,16,114,34,16,114,38,17,113,36,16,95,28,16,94,29,16,95,32,16,95,28,16,128,38,15,130,40,14,133,42,14,132,41,14],
});
const scaleFor=z=>WALK_SCALE*((paintedTank(figure(z))?1.13:roster?.get(figure(z))?.scale)||1)*(z.leaderScale||1);
const figure=z=>z.leaderArt||z.type;
const regular=z=>(figure(z)||"walker")==="walker"||paintedTank(figure(z))||!!roster?.get(figure(z));
// World distance per complete stride, gait contact fractions, lateral lean, and
// the four painted stages of a swing. These alter rendering only, not hit timing.
const gaits=Object.freeze({
 shuffle:{stride:42,contacts:[.24,.53,.69],lean:.024,sway:.016,strike:[125,255,435,700]},
 scramble:{stride:43,contacts:[.12,.34,.61],lean:.071,sway:.008,strike:[75,172,300,530]},
 drag:{stride:31,contacts:[.34,.50,.82],lean:.029,sway:.029,strike:[138,267,443,723]},
 stomp:{stride:42,contacts:[.35,.47,.77],lean:.013,sway:.034,strike:[175,315,509,810]},
 stagger:{stride:39,contacts:[.19,.47,.82],lean:.020,sway:.050,strike:[120,270,457,735]}
});
const gaitIds=Object.freeze({
 runner:"scramble",sprinter:"scramble",ember:"scramble",climber:"scramble",medic:"scramble",scavenger:"scramble",lurker:"scramble",
 crawler:"drag",drowned:"drag",tank:"stomp",brute:"stomp",armored:"stomp",warden:"stomp",miner:"stomp",
 watchman:"stomp",welder:"stomp",straggler:"stomp",spore:"stagger",drifter:"stagger"
});
const gaitFor=z=>gaits[Object.hasOwn(gaitIds,figure(z))?gaitIds[figure(z)]:"shuffle"];
const memories=new WeakMap();
const twoPi=Math.PI*2;
const mod1=n=>n-Math.floor(n);
function memory(z,dx,dy,moving,attack,now,gait){
 let m=memories.get(z);
 if(!m){
  const seed=Math.abs(((z.x*1913|0)^(z.y*823|0))%1907)/1907;
  m={dx:0,dy:1,x:z.x,y:z.y,at:now,phase:seed,attackAt:null,awake:now};
  memories.set(z,m);
 }
 const mx=z.x-m.x,my=z.y-m.y,dist=Math.hypot(mx,my),dt=now-m.at,realStep=moving&&!attack&&dt>=0&&dt<=180&&dist>.005&&dist<Math.max(8,dt*.24+4);
 if(realStep){
  m.phase=mod1(m.phase+dist/gait.stride);
  m.awake=now;
 }
 if(moving&&!attack&&Number.isFinite(z.walkX)&&Number.isFinite(z.walkY)&&Math.hypot(z.walkX,z.walkY)>.03){
  m.dx=z.walkX;m.dy=z.walkY;
 }
 else if(!attack&&realStep){m.dx=mx;m.dy=my;}
 else if(Number.isFinite(dx)&&Number.isFinite(dy)&&Math.hypot(dx,dy)>.0005){m.dx=dx;m.dy=dy;}
 m.x=z.x;m.y=z.y;m.at=now;
 // A shared sample lets collision/embedded arrows read the exact same pose as
 // drawing. A second same-position read never advances the stride.
 if(attack){
  if(m.attackAt===null){m.attackAt=now;m.flip=(Number.isFinite(dx)&&dx!==0?dx:m.dx)<0;}
 }else {m.attackAt=null;m.attackRow=null;}
 return m;
}
function walkRow(m){
 const {dx,dy}=m,ax=Math.abs(dx),ay=Math.abs(dy),wasSide=m.row===1||m.row===2;
 // Holding the preceding axis in a small diagonal deadband stops cornering
 // and wall-sliding from flashing between front and side on consecutive frames.
 const side=m.row==null?ax>ay:wasSide?ax*1.19>=ay:ax>ay*1.19;
 return m.row=side?(dx<0?1:2):(dy<0?3:0);
}
function angleRow(m){
 const angle=Math.atan2(m.dy,m.dx),dir=(Math.round(angle/(Math.PI/4))+8)%8;
 if(m.dir8!=null&&Math.cos(angle-m.dir8*Math.PI/4)>.877)return m.dir8;
 return m.dir8=dir;
}
function shadow(ctx,z,fallen=false){
 ctx.beginPath();
 ctx.ellipse(z.x+.8,z.y+.7,fallen?20:Math.max(7,z.r*.79),fallen?5:Math.max(4,z.r*.41),0,0,Math.PI*2);
 ctx.fillStyle="#10141469";ctx.fill();
}
function frame(ctx,z,row,col,flip=false,lean=0){
 const type=figure(z),source=atlas(type)??(z.leaderArt?united:null),scale=scaleFor(z);
 ctx.save();ctx.translate(z.x,z.y+1);
 if(lean)ctx.transform(1,0,lean,1,0,0);
 if(flip)ctx.scale(-1,1);
 ctx.imageSmoothingEnabled=true;
 ctx.drawImage(source,col*CELL_W,row*CELL_H,CELL_W,CELL_H,
  -GROUND_X*scale,-GROUND_Y*scale,CELL_W*scale,CELL_H*scale);
 ctx.restore();
}
function livingCell(m,moving,attack,now,gait){
 if(attack){
  const [load,reach,recoil,len]=gait.strike;
  const cycle=Math.max(0,now-m.attackAt)%len,col=cycle<load?0:cycle<reach?1:cycle<recoil?2:3;
  return {row:4,col,flip:m.flip,lean:0};
 }
 const row=walkRow(m),direction=row===1?-1:row===2?1:0;
 const planted=!moving||now-m.awake>115;
 const [a,b,c]=gait.contacts,q=m.phase,col=planted?0:q<a?0:q<b?1:q<c?2:3;
 const lean=planted?0:-direction*gait.lean+gait.sway*Math.sin(q*twoPi);
 return {row,col,flip:false,lean};
}
// Crown-center X/Y and lowest planted pixel from each original 8-direction
// atlas; one triplet per cell (17 columns). Compact digits offset 32/29/90.
const ANCHORS=Object.freeze({
 walker:[
  'uf9ue7ud5ue7uf9ue8ud8ue8ue9uf9ufauf9ue9wh9Eiawh9ue9',
  'siashasgashasiash6sg5sh6sh9siasibsiash9vlayobvlash9',
  'oj9oiboiboiboj9oiboiboiboi9oj9okaoj9oi9on9nqaon9oi9',
  'kiajh6ig5ih6iiaihaigajhajh9iiaiibiiajh9gladobglajh9',
  'hf9he8hd8ge8gf9ge7hd5he7he9hf9gfahf9he9gh96iagh9he9',
  'kc9jbbiacibbic9ib5ia6jb5jb8ic9ic9ic9jb8gc9gc9gc9jb8',
  'oa7o9bo9co9bna7o9bo9co9boa7oa7ob8oa7oa7sa7mb8sa7oa7',
  'sc9sb5sa6sb5sc9sbbsacsbbsb8sc9sc9sc9sb8uc9ud9uc9sb8',
 ],
 runner:[
  'uf9ue6ue5ue6uf9ue8ue7ue8uf8uf9ug9uf9uf8wh9Ej9wh9uf8',
  'si9shashbshasi9sh6sh6sh6si9si9sjasi9si9vm9woavm9si9',
  'ok9ojboicojbnk9ojboicojboj9ok9okaok9oj9oo9oqaoo9oj9',
  'ji9jh6jh6jh6ii9jhajhbjhaji9ji9jjaji9ji9gm9eoagm9ji9',
  'hf9he8he7he8gf9he6he5he6hf8hf9hg9hf9hf8gh95j9gh9hf8',
  'jc8jbbjbcjbbic8jb6jb8jb6jc8jc8jd9jc8jc8gd8ed9gd8jc8',
  'ob7oaboadoabnb7oaboadoaboa7ob7oc8ob7oa7ob7mb8ob7oa7',
  'sc8sb6sb8sb6sc8sbbsbcsbbsc8sc8sd9sc8sc8vd8wd9vd8sc8',
 ],
 tank:[
  'teauc7sc6sc7seasc9sc9uc9td9seasebseatd9ufaDhbufatd9',
  'uhbtfatfasfashbsf8tf6tf8ugathbshcthbugawkbymcwkbuga',
  'oiaohbogbohboiaohbogbohbohaoiaoiboiaohaomanobomaoha',
  'ihbif8if6if8ihbifaifaifaigaihbihcihbigaekbcmcekbiga',
  'ieaic9ic9ic9ieaic7ic6ic7id9ieaiebieaid9gfa6hbgfaid9',
  'jaaj9bi9bi9biaai95i95j95ja9iaaibaiaaja9gbagaagbaja9',
  'o98o8bo8co8bo98o8bo8co8bo98o98oa9o98o98s98m99s98o98',
  'saas95s95s95saas9bs9bs9bsa9saasbasaasa9ubascaubasa9',
 ],
});
const anchorDigits="0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_";
function legacyCell(type,m,moving,attack,now,gait){
 // Hold attack direction once the wind-up has started, including the octant.
 const row=attack?(m.attackRow??=angleRow(m)):angleRow(m);
 let col;
 if(attack){
  const cycle=Math.max(0,now-m.attackAt)%gait.strike[3];
  col=HIT_START+Math.min(HIT_FRAMES-1,Math.floor(cycle*HIT_FRAMES/gait.strike[3]));
 }else if(moving&&now-m.awake<=115)col=Math.floor(m.phase*WALK_FRAMES);
 else col=IDLE_START+(Math.floor((now+m.phase*825)/290)%IDLE_FRAMES);
 const coords=ANCHORS[type][row],i=col*3;
 return {row,col,x:32+anchorDigits.indexOf(coords[i]),y:29+anchorDigits.indexOf(coords[i+1]),foot:90+anchorDigits.indexOf(coords[i+2])};
}
function walker(ctx,z,m,moving,attack,now,gait){
 const source=atlas(figure(z));
 if(!source?.complete||!source.naturalWidth)return false;
 const {row,col,flip,lean}=livingCell(m,moving,attack,now,gait);
 shadow(ctx,z);frame(ctx,z,row,col,flip,lean);
 return true;
}
function head(z,{dx=z?.dirX,dy=z?.dirY,moving=true,attack=false,now=performance.now()}={}){
 if(!z||z.dead||!Number.isFinite(z.x)||!Number.isFinite(z.y))return null;
 const id=figure(z)||"walker",gait=gaitFor(z),m=memory(z,dx,dy,moving,attack,now,gait),source=atlas(id);
 if(source?.complete&&source.naturalWidth){
  const {row,col,flip,lean}=livingCell(m,moving,attack,now,gait),i=(row*4+col)*3;
  const coords=HEADS[paintedTank(id)?"tank":id]??HEADS.walker,s=scaleFor(z),localY=(coords[i+1]-GROUND_Y)*s;
  return {x:z.x+(coords[i]-GROUND_X)*s*(flip?-1:1)+lean*localY,y:z.y+1+localY,r:Math.max(4.5,coords[i+2]*s)};
 }
 const type=legacyType(id);
 if(!sheets[type]?.complete||!sheets[type]?.naturalWidth)return null;
 const pose=legacyCell(type,m,moving,attack,now,gait),s=68*variants[type].size*(z.leaderScale||1)/WIDTH;
 return {x:z.x+(pose.x-WIDTH/2)*s,y:z.y+1+(pose.y-pose.foot)*s,r:Math.max(4.5,8.2*s)};
}
function drawFall(ctx,z){
 const source=atlas(figure(z))??(z.leaderArt?united:null);
 if(!source?.complete||!source.naturalWidth||!Number.isFinite(z.age)||z.age>=BODY_MS)return false;
 const col=Math.min(3,Math.max(0,Math.floor(z.age*4/FALL_MS)));
 ctx.save();ctx.globalAlpha*=Math.min(1,(BODY_MS-z.age)/390);
 shadow(ctx,z,true);frame(ctx,z,z.cause==="axe"?6:5,col,!!z.flip);ctx.restore();return true;
}
function draw(ctx,z,{dx=z?.dirX,dy=z?.dirY,moving=true,attack=false,now=performance.now()}={}){
 if(!z||z.dead||!Number.isFinite(z.x)||!Number.isFinite(z.y))return false;
 const type=legacyType(figure(z)),profile=variants[type],art=sheets[type],gait=gaitFor(z),m=memory(z,dx,dy,moving,attack,now,gait);
 if(regular(z)&&walker(ctx,z,m,moving,attack,now,gait))return true;
 if(!art.complete||!art.naturalWidth)return false;
 const {col,row,foot}=legacyCell(type,m,moving,attack,now,gait),
  w=68*profile.size*(z.leaderScale||1),s=w/WIDTH,h=s*HEIGHT;
 ctx.save();
 ctx.beginPath();ctx.ellipse(z.x+.8,z.y+.7,Math.max(7,z.r*.79),Math.max(4,z.r*.41),0,0,Math.PI*2);
 ctx.fillStyle="#10141469";ctx.fill();
 ctx.imageSmoothingEnabled=true;
 ctx.drawImage(art,col*WIDTH,row*HEIGHT,WIDTH,HEIGHT,z.x-w*PIVOT_X,z.y+1-foot*s,w,h);
 ctx.restore();
 return true;
}
window.LastShelterZombieArt=Object.freeze({draw,drawFall,head,preload,fallLifetime:BODY_MS});
})();
