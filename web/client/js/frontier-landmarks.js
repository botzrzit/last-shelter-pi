(()=>{
"use strict";
const FRONT=window.LastShelterFrontier,RAIL=window.LastShelterRailExpansion,EAST=window.LastShelterEastVillages;
if(!FRONT)return;
const byId=id=>FRONT.reserves.find(site=>site.id===id);
const defs=[
 // id, file, ground x/y, drawn width, height / width (loading bound), local footprint boxes.
 ["rural-cottage-amber","village-cottage-amber",1710,1137,172,256/300,[[.025,-.124,.26,.093]]],
 ["rural-cottage-green","village-cottage-green",1870,1159,164,256/300,[[.025,-.124,.26,.093]]],
 ["rural-cottage-stone","village-cottage-stone",1765,1009,172,256/300,[[.025,-.124,.26,.093]]],
 ["rural-cottage-veranda","village-cottage-veranda",1935,1002,204,256/300,[[.02,-.13,.29,.10]]],
 ["rural-cottage-timber","village-cottage-timber",2173,1134,192,256/300,[[.018,-.14,.27,.108]]],
 ["rural-cottage-long","village-cottage-long",1575,1360,200,256/300,[[.03,-.12,.31,.09]]],
 ["rural-cottage-porch","village-cottage-porch",2260,1455,163,256/300,[[.02,-.13,.25,.10]]],
 ["rural-barn","village-barn",1994,1307,218,256/300,[[.015,-.126,.30,.105]]],
 ["rural-stone-well","village-well",1835,1271,98,256/300,[[0,-.154,.167,.075]]],
 ["rural-fence-west","village-fence",1555,1202,139,256/300,[[-.02,-.105,.31,.054]]],
 ["rural-fence-east","village-fence",2078,1210,138,256/300,[[-.02,-.105,.31,.054]]],
 ["rural-fence-barn","village-fence",2022,1389,145,256/300,[[-.02,-.105,.31,.054]]],
 ["abandoned-ruin-west","abandoned-ruin-ash",2589,1433,209,256/300,[[.0,-.123,.31,.096]]],
 ["abandoned-ruin-east","abandoned-ruin-cedar",2842,1463,196,256/300,[[.0,-.123,.30,.09]]],
 ["abandoned-house-stones","abandoned-ruin-11",2415,1295,202,256/300,[[.0,-.12,.31,.09]]],
 ["abandoned-house-chimney","abandoned-ruin-12",2680,1286,228,256/300,[[.0,-.123,.32,.096]]],
 ["abandoned-house-narrow","abandoned-ruin-13",3049,1409,172,256/300,[[.0,-.123,.28,.095]]],
 ["abandoned-house-east","abandoned-ruin-14",3166,1615,218,256/300,[[.0,-.12,.33,.09]]],
 ["abandoned-house-south","abandoned-ruin-15",2712,1730,200,256/300,[[.0,-.12,.30,.085]]],
 ["abandoned-wreck-grey","car-14",2664,1495,126,.94,[[.0,-.16,.33,.12]]],
 ["abandoned-wreck-rust","car-25",2908,1606,136,.94,[[.0,-.16,.33,.12]]],
 ["abandoned-fence","village-fence",2388,1568,154,256/300,[[.0,-.105,.32,.052]]],
 ["mountain-village-crown","mountain-1",40838,8080,790,.77,[[-.27,-.11,.16,.09],[0,-.205,.18,.20],[.27,-.12,.15,.095]]],
 ["mountain-village-crags","mountain-4",41339,8120,586,.77,[[-.27,-.11,.16,.09],[0,-.205,.18,.20],[.27,-.12,.15,.095]]],
 ["mountain-village-lime","stonepass-detail-lime-south",40666,8257,211,434/550,[[.025,-.124,.26,.093]]],
 ["mountain-village-slate","stonepass-detail-slate-east",40845,8251,221,403/550,[[.025,-.122,.26,.095]]],
 ["mountain-village-schist","stonepass-detail-schist-south",41035,8259,208,435/550,[[.025,-.124,.26,.093]]],
 ["mountain-village-cliff","stonepass-detail-cliff-east",41248,8308,210,435/550,[[.02,-.13,.25,.1]]],
 ["mountain-village-ridge","stonepass-detail-ridge-south",40680,8551,227,447/550,[[.025,-.124,.27,.093]]],
 ["mountain-village-quartz","stonepass-detail-quartz-north",40930,8576,209,458/550,[[.02,-.13,.25,.1]]],
 ["mountain-village-copper","stonepass-detail-copper-south",41215,8556,224,440/550,[[.025,-.124,.29,.093]]],
 ["mountain-village-cream","stonepass-detail-cream-south",40680,8890,223,475/550,[[0,-.124,.27,.093]]],
 ["mountain-village-terracotta","stonepass-detail-terracotta-north",40945,8895,223,475/550,[[0,-.124,.27,.093]]],
 ["mountain-village-moss","stonepass-detail-moss-north",41215,8900,220,435/550,[[0,-.124,.27,.093]]],
 ["mountain-village-well","village-well",40960,8472,100,256/300,[[0,-.154,.167,.075]]],
 ["fishing-village-north-bay","fishing-cabin-blue",2961,4150,208,256/300,[[.025,-.12,.28,.086]]],
 ["fishing-village-netters","fishing-cabin-cedar",3175,4151,191,256/300,[[.015,-.125,.28,.091]]],
 ["fishing-village-lookout","village-cottage-timber",3362,4177,195,256/300,[[.02,-.12,.25,.09]]],
 ["fishing-village-storm","village-cottage-long",2738,4395,189,256/300,[[.025,-.126,.29,.091]]],
 ["fishing-village-oak","village-cottage-amber",2773,4526,194,256/300,[[.025,-.125,.27,.091]]],
 ["fishing-village-west","village-cottage-green",2550,4247,185,256/300,[[.025,-.125,.27,.091]]],
 ["fishing-village-shore","village-cottage-veranda",2949,4610,191,256/300,[[.025,-.12,.27,.091]]],
 ["fishing-village-tied-skiff","fishing-skiff-tan",3175,4421,126,256/300,[]],
 ["fishing-village-paddle-skiff","fishing-skiff-paddle",3376,4480,139,256/300,[]],
 ["farmstead-village-hay","village-cottage-long",3400,4718,200,256/300,[[.027,-.12,.31,.089]]],
 ["farmstead-village-thresh","village-cottage-timber",3612,4732,192,256/300,[[.018,-.14,.27,.101]]],
 ["farmstead-village-grain","village-cottage-stone",3823,4721,181,256/300,[[.019,-.13,.26,.093]]],
 ["farmstead-village-oat","fishing-cabin-cedar",4030,4751,191,256/300,[[.015,-.125,.28,.091]]],
 ["farmstead-village-silo","village-barn",3270,5005,218,256/300,[[.016,-.126,.30,.105]]],
 ["farmstead-village-veranda","village-cottage-veranda",3979,4940,204,256/300,[[.025,-.125,.28,.09]]],
 ["farmstead-village-wheat","village-cottage-porch",4083,5090,171,256/300,[[.025,-.125,.26,.09]]],
 ["farmstead-village-mill","farmstead-windmill",3970,5150,211,256/300,[[.025,-.132,.19,.081]]],
 ["farmstead-village-tractor","farmstead-tractor",3530,4890,159,256/300,[[.017,-.16,.29,.10]]],
 ["burned-village-kiln","ashcross-kiln",4116,5714,201,290/360,[[.018,-.145,.26,.102]]],
 ["burned-village-gable","ashcross-gable",4360,5704,184,290/360,[[-.018,-.145,.25,.098]]],
 ["burned-village-cinder","ashcross-cinder",4595,5700,196,290/360,[[.018,-.145,.25,.102]]],
 ["burned-village-slate","ashcross-slate",4824,5713,201,290/360,[[-.018,-.144,.26,.104]]],
 ["burned-village-smith","ashcross-smith",4240,6030,215,290/360,[[.018,-.144,.29,.102]]],
 ["burned-village-porch","ashcross-porch",4500,6062,189,290/360,[[-.018,-.145,.24,.106]]],
 ["burned-village-millhouse","ashcross-millhouse",4770,6048,214,290/360,[[.018,-.145,.26,.106]]],
 ["burned-village-tree-a","ashcross-deadwood-oak",4144,5522,155,395/420,[[0,-.135,.053,.047]]],
 ["burned-village-tree-b","ashcross-deadwood-snag",4781,5537,160,395/420,[[0,-.135,.053,.047]]],
 ["burned-village-tree-c","ashcross-deadwood-oak",4115,5956,174,395/420,[[0,-.135,.053,.047]]],
 ["burned-village-tree-d","ashcross-deadwood-snag",4390,6176,167,395/420,[[0,-.135,.053,.047]]],
 ["burned-village-tree-e","ashcross-deadwood-snag",4908,5951,142,395/420,[[0,-.135,.053,.047]]],
 ["burned-village-tree-f","ashcross-deadwood-oak",4707,6159,155,395/420,[[0,-.135,.053,.047]]],
 ["deadwood-rim-mossy","ashcross-deadwood-long",4420,5577,161,183/480,[[-.23,-.077,.18,.07],[.12,-.14,.16,.075],[.29,-.18,.128,.075]]],
 ["deadwood-rim-hollow","ashcross-deadwood-hollow",4810,6212,146,230/480,[[-.21,-.18,.15,.067],[.06,-.125,.17,.068],[.29,-.07,.13,.07]]],
 ["survivors-village-hall","lastlight-kiln",39267,25667,201,290/360,[[.018,-.145,.26,.102]]],
 ["survivors-village-cottage","lastlight-gable",39555,25675,184,290/360,[[-.018,-.145,.25,.098]]],
 ["survivors-village-pantry","lastlight-cinder",39843,25663,196,290/360,[[.018,-.145,.25,.102]]],
 ["survivors-village-store","lastlight-slate",40127,25689,201,290/360,[[-.018,-.144,.26,.104]]],
 ["survivors-village-forge","lastlight-smith",39327,26024,215,290/360,[[.018,-.144,.29,.102]]],
 ["survivors-village-veranda","lastlight-porch",39895,26056,189,290/360,[[-.018,-.145,.24,.106]]],
 ["survivors-village-lodge","lastlight-millhouse",40160,26034,214,290/360,[[.018,-.145,.26,.106]]],
 ["lastlight-inner-well","village-well",39668,25864,113,256/300,[[0,-.154,.167,.075]]],
 ["lastlight-south-gate","lastlight-gate",39610,26262,280,290/360,[[0,-.14,.32,.07]]],
 ["market-town-grocer","willow-detail-grocer",10665,5313,251,431/550,[[.018,-.135,.30,.107]]],
 ["market-town-supplies","willow-detail-hardware",10910,5313,236,502/550,[[.018,-.137,.28,.102]]],
 ["market-town-books","willow-detail-books",11308,5315,222,583/550,[[-.018,-.137,.25,.108]]],
 ["market-town-school","willow-detail-school",11592,5323,306,475/550,[[.022,-.139,.31,.1]]],
 ["market-town-diner","willow-detail-diner",10825,5803,286,370/550,[[.019,-.128,.31,.12]]],
 ["market-town-house-red","willow-detail-cedar-south",11223,5803,226,447/550,[[.018,-.145,.26,.102]]],
 ["market-town-house-blue","willow-detail-blue-north",11597,5804,211,527/550,[[-.018,-.145,.25,.098]]],
 ["ruined-city-hotel","meridian-hotel",24480,6940,340,475/440,[[.018,-.188,.284,.099]]],
 ["ruined-city-redblock","meridian-redblock",24818,6930,299,475/440,[[.018,-.18,.256,.098]]],
 ["ruined-city-plaza","meridian-plaza",25210,6940,335,475/440,[[.016,-.18,.285,.106]]],
 ["ruined-city-office","meridian-offices",25575,6968,316,475/440,[[.017,-.185,.267,.10]]],
 ["ruined-city-south-block","meridian-corner",24480,7680,331,475/440,[[-.018,-.182,.274,.104]]],
 ["ruined-city-brickyard","meridian-brickyard",24820,7700,315,475/440,[[.018,-.178,.279,.089]]],
 ["ruined-city-clinic","meridian-clinic",25360,7684,320,475/440,[[-.015,-.182,.275,.103]]],
 ["ruined-city-wreck-1","car-29",24670,7081,123,.94,[[0,-.12,.31,.12]],.19,true],
 ["ruined-city-wreck-2","car-21",24792,7290,108,.94,[[0,-.13,.31,.12]],-.28,true],
 ["ruined-city-wreck-3","car-15",25145,7080,117,.94,[[0,-.14,.30,.12]],.25,true],
 ["ruined-city-wreck-4","car-07",25370,7315,121,.94,[[0,-.14,.30,.12]],-.22,true],
 ["ruined-city-wreck-5","car-27",25555,7075,127,.94,[[0,-.12,.31,.12]],.24,true],
 ["ruined-city-wreck-6","car-18",25620,7355,112,.94,[[0,-.12,.31,.12]],-.17,true],
 ["market-town-bakery","willow-detail-bakery",11888,5347,238,387/550,[[.018,-.135,.27,.106]]],
 ["market-town-market-hall","willow-detail-market",12257,5350,275,399/550,[[.018,-.137,.297,.108]]],
 ["market-town-post","willow-detail-post",12528,5348,224,433/550,[[.018,-.137,.26,.102]]],
 ["market-town-workshop","willow-detail-garage",11928,5807,266,359/550,[[.018,-.139,.29,.105]]],
 ["market-town-house-green","willow-detail-sage-north",12376,5808,226,426/550,[[.018,-.143,.26,.102]]],
 ["market-town-house-terrace","willow-detail-ivory-south",12631,5814,239,471/550,[[.018,-.144,.27,.104]]],
 ["market-town-square-willow","willow-market-tree",11334,5692,226,360/390,[[0,-.128,.052,.045]]],
 ["market-town-static-car-1","car-10",10741,5460,123,.94,[[0,-.138,.33,.135]],.32,true],
 ["market-town-static-car-2","car-02",10949,5596,115,.94,[[0,-.136,.33,.135]],.35,true],
 ["market-town-static-car-3","car-31",11695,5424,178,.47,[[0,-.137,.38,.089]],.07,true],
 ["market-town-static-car-4","car-07",11859,5601,117,.94,[[0,-.132,.33,.135]],.31,true],
 ["market-town-static-car-5","car-01",12449,5461,117,.94,[[0,-.13,.33,.135]],.30,true],
 ["market-town-static-car-6","car-14",11307,5882,124,.94,[[0,-.13,.32,.12]],.34,true],
 ["market-town-static-car-7","car-03",12375,6022,119,.94,[[0,-.13,.33,.13]],.32,true],
 ["industrial-steel","ironworks-steel",30775,12242,440,408/505,[[.015,-.153,.31,.112]]],
 ["industrial-assembly","ironworks-assembly",31487,12240,423,408/505,[[-.015,-.148,.30,.103]]],
 ["industrial-loading","ironworks-loading",32025,12268,422,408/505,[[.015,-.15,.30,.105]]],
 ["industrial-dispatch","ironworks-dispatch",30940,12985,333,408/505,[[-.015,-.141,.28,.105]]],
 ["industrial-workshop","ironworks-workshop",31600,12890,363,408/505,[[.015,-.151,.279,.109]]],
 ["industrial-container-blue-1","ironworks-box-blue",30912,12677,156,408/505,[[0,-.15,.31,.104]]],
 ["industrial-container-rust-2","ironworks-box-rust",31078,12677,157,408/505,[[0,-.15,.31,.104]]],
 ["industrial-container-sand-3","ironworks-box-sand",30912,12774,150,408/505,[[0,-.154,.32,.1]]],
 ["industrial-container-olive-4","ironworks-box-olive",31078,12774,154,408/505,[[0,-.154,.31,.101]]],
 ["industrial-container-rust-5","ironworks-box-rust",32114,12666,156,408/505,[[0,-.151,.31,.104]]],
 ["industrial-container-blue-6","ironworks-box-blue",32272,12666,156,408/505,[[0,-.152,.31,.106]]],
 ["industrial-container-olive-7","ironworks-box-olive",32114,12765,151,408/505,[[0,-.153,.31,.103]]],
 ["industrial-container-sand-8","ironworks-box-sand",32272,12765,152,408/505,[[0,-.153,.31,.1]]],
 ["industrial-truck-1","ironworks-freight",31255,12575,221,408/505,[[0,-.151,.323,.077]],0,true],
 ["industrial-forklift-2","ironworks-forklift",32153,12896,117,408/505,[[0,-.145,.257,.075]],0,true],
 ["fuel-stop","station",13040,3845,410,.74,[[-.16,-.19,.25,.115],[.265,-.085,.15,.082]]],
 ["warehouse-west","warehouse-field-1",9140,5135,310,.681,[[-.27,-.18,.16,.085],[0,-.125,.17,.105],[.26,-.175,.15,.09]]],
 ["warehouse-west-2","warehouse-field-2",9445,5430,279,.706,[[-.27,-.20,.145,.09],[0,-.125,.17,.105],[.275,-.165,.146,.09]]],
 ["warehouse-east","warehouse-field-3",30200,11430,326,.722,[[-.265,-.17,.155,.095],[0,-.117,.173,.10],[.275,-.19,.14,.09]]],
 ["warehouse-east-2","warehouse-field-4",30680,11670,302,.665,[[-.275,-.195,.145,.085],[0,-.12,.175,.108],[.265,-.16,.155,.085]]],
 ["mountains-north","highland-slate",22580,2770,1020,.77,[[-.27,-.11,.16,.09],[0,-.205,.18,.20],[.27,-.12,.15,.095]]],
 ["mountains-north-2","highland-granite",23650,2440,1030,.77,[[-.26,-.12,.15,.095],[0,-.215,.185,.21],[.26,-.12,.155,.095]]],
 ["mountains-south","highland-mesa",32780,22560,1070,.77,[[-.28,-.105,.155,.085],[0,-.205,.19,.20],[.28,-.115,.145,.09]]],
 ["mountains-south-2","highland-sandstone",33770,22240,1110,.77,[[-.26,-.105,.175,.08],[0,-.21,.17,.205],[.28,-.12,.15,.095]]]
];
const metadata={
 "oakwood-ponds":["برك السنديان","ثلاث برك صغيرة بين السنديان، تختلف ضفافها بين القصب والصخور.",7656,5900,205,"nature"],
 "northfork-falls":["شلالات المجرى الشمالي","شلالان متدرجان يفتحان على نهر متعرج بين الصخور، مع نقطة مشاهدة على الضفة الغربية.",23522,3225,193,"nature"],
 "industrial-yard":["مجمع سكَّة الحديد","مصنعان ومستودع تحميل وساحتان للحاويات عند طريق مخازن الشروق.",31460,12487,283,"industrial"],
 "ruined-city":["مدينة خطّ الصفر","عمارات مهجورة وشوارع متشققة وسيارات متروكة على أطراف الطريق القديم.",24995,7180,255,"town"],
 "market-town":["بلدة سوق الصفصاف","محلات ومطعم ومدرسة قديمة على شارع تحفّه الأشجار المرتبة.",11110,5520,242,"town"],
 "survivors-village":["قرية آخر ضوء","قرية الناجين في أقصى الجنوب الشرقي؛ بوابتها مغلقة ويحرسها سكانها.",39610,26394,156,"village"],
 "burned-village":["قرية الرماد","سبعة بيوت مسوّدة وشجر متفحّم على طريق سنابل الريح.",4520,5810,228,"village"],
 "farmstead-village":["قرية سنابل الريح","سبعة مبانٍ ريفية بين حقول القمح وطاحونة وجرار قديم جنوب مرسى القصب.",3680,4804,215,"village"],
 "fishing-village":["قرية مرسى القصب","أكواخ الصيادين على بحيرة واسعة، ورصيف وقوارب راسية قبل الضفة المحجوبة بالضباب.",2868,4375,198,"village"],
 "mountain-village":["قرية ممرّ الحجر","بيوت حجرية وراء نهاية الإسفلت عند ممرّ الجبل الشرقي.",40850,8400,204,"village"],
 "abandoned-village":["قرية السقوف الساقطة","بيوت مهدّمة وسيارات صدئة عند الطريق المقطوع.",2749,1551,142,"village"],
 "rural-village":["قرية الساقية","بيوت خشبية وحظيرة حول بئر حجري شرق الملجأ.",1830,1340,133,"village"],
 "fuel-stop":["محطة الوقود القديمة","المضخات الصدئة بجوار الطريق القديم.",13040,4075,244],
 // Test the small approach zones first, before their wider, save-compatible district zones.
 "warehouse-west-2":["المخزن الغربي ذو الباب الأحمر","مخزن مهجور شرق مدخل ساحة المخازن الغربية.",9450,5492,92,"warehouse"],
 "warehouse-west":["المخازن الغربية القديمة","مخزنان مهجوران قرب طريق فسحة السنديان.",9170,5380,350],
 "warehouse-east-2":["المخزن الشرقي ذو المنحدر","مخزن مهجور له منحدر تحميل خشبي.",30700,11731,93,"warehouse"],
 "warehouse-east":["ساحة المخازن الشرقية","مخزنان مهجوران على الممر القادم من منخفض الريح.",30455,11675,400],
 "mountains-north":["جبال الشمال البعيد","اتبع السفح حتى ترى قمم الشمال.",23010,2885,770],
 "mountains-south":["جبال الجنوب البعيد","سلسلة صخرية في نهاية المسار الجنوبي.",33170,22610,810],
 "abandoned-cars":["قطاع السيارات المهجورة","سيارات وركام قرب نهاية الطريق. يبقى ممر للمشي بينها.",37460,8515,690]
};
if(RAIL)metadata[RAIL.town.id]=[RAIL.town.name,"مكتب الإشارات بعد المقعد الشرقي من السكة. ابدأ منه مهمة الاستكشاف.",RAIL.town.x,RAIL.town.y,RAIL.town.r,"rail"];
if(EAST)for(const t of EAST.towns)metadata[t.id]=[t.name,t.label,t.x,t.y,t.r,"village"];
const destinations=Object.freeze(Object.entries(metadata).map(([id,[name,label,x,y,r,type]])=>Object.freeze({id,name,label,x,y,r,type:type??byId(id)?.type})));
const items=[];
function place(id,file,x,y,w,ratio,boxes,angle=0,vehicle=false,artCrop=null){
 const bounds=boxes.map(([u,v,hw,hh])=>Object.freeze({x:x+w*u,y:y+w*v,hw:hw*w,hh:hh*w}));
 items.push(Object.freeze({id,file,x,y,w,ratio,angle,vehicle,bounds,artCrop}));
}
for(const tuple of defs)place(...tuple);
if(RAIL){
 for(const r of [...RAIL.rooms,...RAIL.addresses])place(r.id,r.file,r.x,r.y,r.w,RAIL.art[r.file][4],[[0,-.22,.37,.19]]);
 const t=RAIL.train;place(t.id,t.file,t.x,t.y,t.w,RAIL.art[t.file][4],[[0,-.095,.44,.065]]);
}
if(EAST)for(const t of EAST.towns){
 for(const r of t.rooms)place(r.id,r.file,r.x,r.y,r.w,EAST.art[r.file][4],[[0,-.22,.34,.18]],0,false,EAST.art[r.file]);
 for(const r of t.trains)place(r.id,r.file,r.x,r.y,r.w,RAIL.art[r.file][4],[[0,-.095,.44,.065]]);
 const kinds=["russet","ivory","bracket","ochre"];
 for(const [x,y,w,k] of t.mushrooms)place(`${t.id}-fungi-${x}-${y}`,"oakfungi-"+kinds[k],x,y,w,.8,[]);
}
function drawEastRails(ctx,cam,w,h){
 if(!EAST)return;
 for(const town of EAST.towns){
  if(!town.rails.length)continue;
  const [[l,y],[r]]=town.rails;
  if(cam.x>r||cam.x+w<l||cam.y>y+20||cam.y+h<y-20)continue;
  ctx.save(); ctx.fillStyle="#39362a";ctx.fillRect(l,y-12,r-l,24);
  ctx.fillStyle="#675743";for(let x=l+4;x<r-5;x+=13)ctx.fillRect(x,y-10,5,20);
  ctx.fillStyle="#a19c89";ctx.fillRect(l,y-6,r-l,2.3);ctx.fillRect(l,y+5,r-l,2.3);
  ctx.restore();
 }
}
// Keep the old broadleaves in place; interleave uneven groves between trunk footprints.
const pineBounds=Object.freeze({left:19450,right:21580,top:6370,bottom:8040});
const pineSet=(()=>{
 const prior=FRONT.visible("props",pineBounds.left,pineBounds.top,2130,1670,170);
 const trees=[],blend=(a,b,k)=>a+(b-a)*k;
 let seed=619359;
 const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const palette=[["fir",554/348],["spruce",554/340],["scots",512/464],["young",554/400]];
 for(let j=0;j<10;j++)for(let i=0;i<15;i++){
  const x=Math.round(19520+i*136+blend(-42,42,next())),y=Math.round(6480+j*158+blend(-47,47,next()));
  if(Math.hypot((x-20550)/1120,(y-7210)/805)>1.08||!FRONT.clearOfTravel(x,y,75))continue;
  if(Math.hypot(x-20642,y-7030)<125||prior.some(([,a,b,w])=>Math.hypot(a-x,b-y)<Math.max(48,w*.39)))continue;
  if(trees.some(t=>Math.hypot(t.x-x,t.y-y)<94))continue;
  const [name,ratio]=palette[Math.floor(next()*palette.length)],w=Math.round(blend(96,168,next()));
  trees.push({name,ratio,w,x,y});
 }
 return Object.freeze(trees.map((t,i)=>{
  const {x,y,w,ratio,name}=t;
  place("split-pine-"+i,"splitpine-"+name,x,y,w,ratio,[[0,-.031,.059,.034]]);
  return items.at(-1);
 }));
})();
// These grass patches are scenic, and never create invisible cover or collision.
const grassBanks=(()=>{
 const src=FRONT.visible("props",18140,22340,1560,1420,80);
 const files=["low-green","low-dry","tall-green","tall-dry"];
 const groups=[[18478,22793],[18832,22730],[18980,23040],[18750,23285],[18410,23120],[19211,22810],[19225,23280]];
 const rows=[];
 for(let g=0;g<groups.length;g++){
  for(let j=0;j<14;j++){
   const [cx,cy]=groups[g],d=24+Math.sqrt(j)*31,a=j*2.39996+g*.56;
   const x=Math.round(cx+Math.cos(a)*d),y=Math.round(cy+Math.sin(a)*d*.72);
   const tall=j%3===0||j===13,w=(tall?31:33)+(j*37+g*19)%21;
   const art=(tall?2:0)+((g*3+j)%4<2?1:0);
   if(!FRONT.clearOfTravel(x,y,tall?94:47)||src.some(([,px,py,pw])=>Math.hypot(px-x,py-y)<Math.max(24,pw*.34)))continue;
   place("scrubgrass-"+g+"-"+j,"scrubgrass-"+files[art],x,y,w,tall?1.12:.56,[]);
   rows.push(items.at(-1));
  }
 }
 return Object.freeze(rows);
})();
const fungiPatches=(()=>{
 const ponds=window.LastShelterOakwoodPonds;
 if(!ponds)return Object.freeze([]);
 const species=["russet","ivory","bracket","ochre"];
 const rows=[],roots=ponds.props.filter(([tag])=>/oak/i.test(tag));
 for(let i=0;i<roots.length;i++){
  const [,cx,cy]=roots[i];
  for(let j=0;j<4;j++){
   const theta=j*1.72+i*.58,r=29+j*7;
   const x=Math.round(cx+Math.cos(theta)*r),y=Math.round(cy+Math.sin(theta)*r);
   const w=19+(j*11+i*13)%13;
   if(ponds.wet(x,y,15)||ponds.route.some(([ax,ay],k)=>{
    const next=ponds.route[k+1];if(!next)return false;
    const [bx,by]=next,dx=bx-ax,dy=by-ay,u=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
    return Math.hypot(x-ax-dx*u,y-ay-dy*u)<46;
   }))continue;
   place("oak-fungi-"+i+"-"+j,"oakfungi-"+species[(j+i)%4],x,y,w,.8,[]);
   rows.push(items.at(-1));
  }
 }
 return Object.freeze(rows);
})();
function pineObstacles(p,pad=0){
 if(!within(p.x,p.y,pineBounds,pad))return [];
 return pineSet.flatMap(s=>s.bounds).filter(b=>Math.abs(p.x-b.x)<=b.hw+pad&&Math.abs(p.y-b.y)<=b.hh+pad);
}
function deadwoodObstacles(p,pad=0){
 if(p.x<4200-pad||p.x>5010+pad||p.y<5270-pad||p.y>6360+pad)return [];
 return items.filter(i=>i.id.startsWith("deadwood-rim-")).flatMap(i=>i.bounds).filter(b=>Math.abs(p.x-b.x)<=b.hw+pad&&Math.abs(p.y-b.y)<=b.hh+pad);
}
// Keep each existing mountain and old road in place. Only the short mouth is accessible.
const caves=Object.freeze([
 {id:"cave-slate",asset:"ridge-cave-slate",x:22415,y:2910,w:260,ratio:.83,approach:[[23010,2885],[22875,2958],[22630,2960],[22415,2965],[22415,2898]]},
 {id:"cave-sandstone",asset:"ridge-cave-sandstone",x:32770,y:22640,w:250,ratio:.82,approach:[[32770,22710],[32770,22675],[32770,22629]]}
].map(c=>Object.freeze({...c,approach:Object.freeze(c.approach.map(Object.freeze))})));
const caveStones=Object.freeze(caves.map(c=>{
 place(c.id,c.asset,c.x,c.y,c.w,c.ratio,[[-.27,-.135,.129,.145],[.265,-.14,.125,.143],[0,-.329,.32,.137]]);
 return items.at(-1);
}));
function caveObstacles(p,pad=0){
 return caveStones.filter(c=>Math.abs(p.x-c.x)<c.w+pad&&Math.abs(p.y-c.y)<c.w+pad)
  .flatMap(c=>c.bounds).filter(b=>Math.abs(p.x-b.x)<=b.hw+pad&&Math.abs(p.y-b.y)<=b.hh+pad);
}
function drawCaveApproaches(ctx,cam,w,h){
 for(const cave of caves){
  if(cam.x+w<cave.x-110||cam.x>cave.x+500||cam.y+h<cave.y-75||cam.y>cave.y+120)continue;
  ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
  ctx.beginPath();cave.approach.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle="#766b5361";ctx.lineWidth=41;ctx.stroke();
  ctx.strokeStyle="#a38c6672";ctx.lineWidth=30;ctx.stroke();
  ctx.restore();
 }
}
// Disused utility line: cables are overhead scenery; only the small feet are solid.
const ironPoles=Object.freeze([
 [30655,11714,46],[30972,11714,45],[31293,11714,46],[31608,11700,44],[31915,11659,46],
 [32217,11659,45],[32535,11659,46],
].map(([x,y,w],i)=>{
 place("iron-grid-"+i,"ironworks-grid-pole",x,y,w,505/206,[[0,-.12,.10,.084]]);
 return items.at(-1);
}));
function powerObstacles(p,r=0){
 if(p.x<30620-r||p.x>32570+r||p.y<11610-r||p.y>11775+r)return [];
 return ironPoles.flatMap(o=>o.bounds).filter(b=>Math.abs(b.x-p.x)<=b.hw+r&&Math.abs(b.y-p.y)<=b.hh+r);
}
function drawUtilityLine(ctx,c,w,h){
 if(c.x+w<30590||c.x>32600||c.y+h<11515||c.y>11765)return;
 ctx.save();ctx.lineCap="round";
 for(let i=1;i<ironPoles.length;i++){
  const a=ironPoles[i-1],b=ironPoles[i];
  if(c.x+w<a.x-35||c.x>b.x+35)continue;
  for(const [u,v,color] of [[-.40,.94,"#35342ece"],[.38,.778,"#514c3dbf"]]){
   const x=a.x+a.w*u,y=a.y-a.w*a.ratio*v,xx=b.x+b.w*u,yy=b.y-b.w*b.ratio*v;
   ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+xx)/2,(y+yy)/2+20,xx,yy);ctx.lineWidth=1.7;ctx.strokeStyle=color;ctx.stroke();
   ctx.beginPath();ctx.moveTo(x,y-1);ctx.quadraticCurveTo((x+xx)/2,(y+yy)/2+19,xx,yy-1);ctx.lineWidth=.7;ctx.strokeStyle="#b1a48366";ctx.stroke();
  }
 }
 ctx.restore();
}
const ruinedSignals=Object.freeze([[24403,7270,75,false],[24915,7092,79,false],[25083,7267,75,true],[25608,7270,76,true]].map(([x,y,w,left],i)=>{
 place("meridian-signal-"+i,"streets-signal"+(left?"-left":""),x,y,w,489/329,[[0,-.065,.055,.06]]);
 return items.at(-1);
}));
const streetLamps=Object.freeze([[11203,5628,109],[11473,5664,116],[11791,5685,106],[12030,5626,116]].map(([x,y,w],i)=>{
 place("willow-lamp-"+i,"streets-lamp",x,y,w,489/431,[[0,-.05,.039,.044]]);
 return items.at(-1);
}));
function streetFurnitureObstacles(p,r=0){
 return [...ruinedSignals,...streetLamps].flatMap(s=>s.bounds).filter(b=>Math.abs(p.x-b.x)<=b.hw+r&&Math.abs(p.y-b.y)<=b.hh+r);
}
function drawLampPools(ctx,cam,w,h,night){
 if(!night||cam.x+w<11085||cam.x>12245||cam.y+h<5440||cam.y>5880)return;
 ctx.save();ctx.globalCompositeOperation="screen";
 for(const p of streetLamps){
  const x=p.x+p.w*.39,y=p.y-9,rad=82;
  if(x+rad<cam.x||x-rad>cam.x+w||y+rad<cam.y||y-rad>cam.y+h)continue;
  ctx.save();ctx.translate(x,y);ctx.scale(1,.64);
  const g=ctx.createRadialGradient(0,0,1,0,0,rad);
  g.addColorStop(0,"#e3b86367");g.addColorStop(.49,"#d7a95036");g.addColorStop(1,"#eaaf4a00");
  ctx.fillStyle=g;ctx.fillRect(-rad,-rad,2*rad,2*rad);ctx.restore();
  const wy=p.y-p.w*p.ratio*.925;
  const lit=ctx.createRadialGradient(x,wy,0,x,wy,24);
  lit.addColorStop(0,"#fff8caa6");lit.addColorStop(.29,"#ffd8836e");lit.addColorStop(1,"#e9a83c00");
  ctx.fillStyle=lit;ctx.fillRect(x-24,wy-24,48,48);
 }
 ctx.restore();
}
const yardBarriers=Object.freeze([
 [30812,12595,91],[31150,12605,86],[32046,12602,90],[32358,12605,92],
 [30813,12832,89],[32368,12837,82],
].map(([x,y,w],i)=>{
 place("yard-block-"+i,"ironworks-yard-barrier",x,y,w,.43,[[0,-.094,.436,.097]]);
 return items.at(-1);
}));
function yardBarrierObstacles(p,pad=0){
 if(p.x<30710-pad||p.x>32475+pad||p.y<12523-pad||p.y>12930+pad)return [];
 return yardBarriers.flatMap(s=>s.bounds).filter(b=>Math.abs(p.x-b.x)<=b.hw+pad&&Math.abs(p.y-b.y)<=b.hh+pad);
}
const schoolIronRails=Object.freeze([[11452,5359,111],[11753,5359,107]].map(([x,y,w],i)=>{
 place("school-rail-"+i,"school-iron-rail",x,y,w,.47,[[0,-.043,.47,.049]]);
 return items.at(-1);
}));
place("willow-bus-shelter","willow-bus-shelter",11516,5440,111,.81,
 [[-.37,-.094,.037,.05],[.37,-.094,.037,.05],[0,-.294,.29,.049]]);
const willowBusShelter=items.at(-1);
function schoolFurnitureObstacles(p,r=0){
 if(p.x<11360-r||p.x>11960+r||p.y<5305-r||p.y>5510+r)return [];
 return [...schoolIronRails,willowBusShelter].flatMap(s=>s.bounds).filter(b=>Math.abs(p.x-b.x)<=b.hw+r&&Math.abs(p.y-b.y)<=b.hh+r);
}
function drawIronSchoolRail(ctx,s){
 const {x,y,w}=s,left=x-w/2,right=x+w/2;
 ctx.save();ctx.lineCap="round";
 ctx.fillStyle="#282c2250";ctx.fillRect(left+4,y-2,w,7);
 const line=(a,b,c,d,width,color)=>{ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();};
 for(const h of [12,31]){
  line(left,y-h,right,y-h,4.3,"#42433c");
  line(left,y-h-1,right,y-h-1,1.25,"#a7a59a");
 }
 for(let i=0;i<=10;i++){
  const p=left+i*w/10,h=i%5===0?41:35;
  line(p,y-4,p,y-h,i%5===0?4.2:2.2,"#41433e");
  line(p-.6,y-5,p-.6,y-h,1.04,i%3?"#8d8e7d":"#9a7d64");
 }
 ctx.restore();return true;
}
const emergencyWing=Object.freeze({x:26125,y:7098,w:362,entryX:26125,thresholdY:7110,pathY:7180});
place("emergency-wing","meridian-emergency-wing",emergencyWing.x,emergencyWing.y,emergencyWing.w,.72,[[0,-.144,.395,.11]]);
const emergencyStructure=items.at(-1);
function emergencyObstacles(p,r=0){
 return emergencyStructure.bounds.filter(b=>Math.abs(p.x-b.x)<=b.hw+r&&Math.abs(p.y-b.y)<=b.hh+r);
}
const passengerStation=Object.freeze({x:32105,y:11702,w:330,entryX:32105,platformY:11716,walkX:32362,walkEndY:12146,lotX:32231});
place("passenger-station","ironworks-passenger-station",passengerStation.x,passengerStation.y,passengerStation.w,.62,[[0,-.139,.432,.092]]);
const stationStructure=items.at(-1);
function stationObstacles(p,r=0){
 return stationStructure.bounds.filter(b=>Math.abs(p.x-b.x)<=b.hw+r&&Math.abs(p.y-b.y)<=b.hh+r);
}
function drawStationApproach(ctx,c,w,h){
 const {x,platformY:y,walkX,walkEndY,lotX}=passengerStation;
 if(c.x+w<x-205||c.x>walkX+25||c.y+h<y-36||c.y>walkEndY+30)return;
 ctx.save();
 const road=(width,color)=>{
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();
  ctx.moveTo(x-155,y);ctx.lineTo(walkX,y);ctx.lineTo(walkX,walkEndY);ctx.lineTo(lotX,walkEndY);ctx.stroke();
 };
 road(38,"#a79b7778");road(28,"#918670e8");road(20,"#a2977bbb");
 for(let yy=11849;yy<walkEndY;yy+=8)for(let j=0;j<2;j++){
  const xx=walkX+((yy*13+j*11)%23)-11;
  ctx.fillStyle=j?"#665e4d77":"#d6c7a56d";ctx.fillRect(xx,yy,1+j,1);
 }
 ctx.fillStyle="#827763";ctx.fillRect(x-158,y-21,316,32);
 ctx.fillStyle="#5d5949";ctx.fillRect(x-158,y+9,316,6);
 ctx.fillStyle="#b4aa86";ctx.fillRect(x-158,y+7,316,2);
 for(let i=0;i<42;i++){
  const px=x-155+i*7.5;
  ctx.fillStyle=i%5===0?"#b1a28270":"#514c403f";
  ctx.fillRect(px,y-17+(i%5),1,20-i%4);
 }
 // Timber bench tight to the platform end, off the doorway.
 const bx=x-133,by=y-12;
 ctx.fillStyle="#392f25";ctx.fillRect(bx,by,39,9);
 ctx.fillStyle="#77604b";ctx.fillRect(bx+1,by,37,5);
 ctx.fillStyle="#aca080";ctx.fillRect(bx+1,by,37,1.5);
 ctx.restore();
}
function drawStationRailCrossing(ctx,c,w,h){
 const {walkX:x}=passengerStation;
 if(c.x+w<x-24||c.x>x+24||c.y+h<11731||c.y>11848)return;
 ctx.save();
 for(const y of [11758,11820]){
  // Planks sit between, not over the rail heads.
  for(const [a,b] of [[-23,-14],[-7,7],[14,23]]){
   ctx.fillStyle="#888064";ctx.fillRect(x-17,y+a,34,b-a);
   ctx.fillStyle="#4b473866";
   for(let px=x-13;px<x+17;px+=7)ctx.fillRect(px,y+a,1,b-a);
  }
 }
 ctx.restore();
}
const forestCamp=Object.freeze({x:20701,y:6865,w:132,entryY:6881,pathY:6906,trailX:20610,fireX:20676,fireY:6939});
place("split-woods-camp","split-woods-trail-tent",forestCamp.x,forestCamp.y,forestCamp.w,524/575,[[.02,-.185,.33,.126]]);
const trailTent=items.at(-1);
function campObstacles(p,r=0){
 return trailTent.bounds.filter(b=>Math.abs(p.x-b.x)<=b.hw+r&&Math.abs(p.y-b.y)<=b.hh+r);
}
function drawCampGround(ctx,c,w,h){
 const {x,y,entryY,pathY,trailX,fireX,fireY}=forestCamp;
 if(c.x+w<x-177||c.x>x+139||c.y+h<y-85||c.y>y+115)return;
 ctx.save();
 ctx.beginPath();ctx.moveTo(trailX,pathY);ctx.quadraticCurveTo(x-46,pathY+3,x,pathY);ctx.lineTo(x,entryY-7);
 ctx.lineCap="round";ctx.lineWidth=31;ctx.strokeStyle="#9a8a6454";ctx.stroke();
 ctx.lineWidth=18;ctx.strokeStyle="#a0946c74";ctx.stroke();
 ctx.translate(x+10,y+11);ctx.scale(110,64);
 const dust=ctx.createRadialGradient(0,0,.21,0,0,1);
 dust.addColorStop(0,"#a795696e");dust.addColorStop(.63,"#8d80555c");dust.addColorStop(1,"#5e563c00");ctx.fillStyle=dust;ctx.fillRect(-1,-1,2,2);
 ctx.restore();
 ctx.save();
 ctx.fillStyle="#483d2d85";ctx.beginPath();ctx.ellipse(fireX,fireY,19,10,0,0,Math.PI*2);ctx.fill();
 for(let i=0;i<11;i++){
  const a=i*Math.PI*2/11,px=fireX+Math.cos(a)*18,py=fireY+Math.sin(a)*8;
  ctx.fillStyle=["#7f7860","#a39b7f","#666351"][i%3];ctx.beginPath();ctx.ellipse(px,py,3.8+i%2,2+i%3*.2,a*.2,0,Math.PI*2);ctx.fill();
 }
 ctx.strokeStyle="#312b22";ctx.lineWidth=2.5;
 ctx.beginPath();ctx.moveTo(fireX-9,fireY+2);ctx.lineTo(fireX+8,fireY-2);
 ctx.moveTo(fireX-6,fireY-4);ctx.lineTo(fireX+4,fireY+4);ctx.stroke();
 for(let i=0;i<19;i++){
  const px=x-76+i*7.2,py=y+18+(i*29%52);
  ctx.fillStyle=i%2?"#847855aa":"#57503c9c";ctx.fillRect(px,py,2+i%3,1+i%2);
 }
 ctx.restore();
}
function roadY(x){
 const end=FRONT.highway.findIndex(([a])=>a>=x);
 const [ax,ay]=FRONT.highway[end-1],[bx,by]=FRONT.highway[end];
 // Search actual curved road instead of assuming piecewise linear generation.
 const approx=ay+(by-ay)*(x-ax)/(bx-ax);
 let hits=[];
 for(let y=Math.round(approx)-110;y<=approx+110;y+=4)if(FRONT.surfaceAt(x,y,7))hits.push(y);
 return hits.length?hits.reduce((s,y)=>s+y,0)/hits.length:approx;
}
const parkingX=[13220,13420,13585,30130,30430,30655,34830,35285,35540,35860,36180,36530,36705,36890,37040,37215,37400,37565,37700,37810,37990,38150,38290,38430,38620,38815,39030,39200,39460,39640,39117];
const motorSizes=[62,65,57,68,64,59,68,71,61,64,63,59,60,67,61,66,77,73,71,59,80,74,68,80,63,101,94,101,61,74,108];
for(let i=0;i<parkingX.length;i++){
 const x=parkingX[i],center=roadY(x);
 const offset=(i%2?1:-1)*[69,48,57,47,63,48,79][i%7];
 const foot=center+offset+10, w=Math.round(106+(motorSizes[i]-57)*.62);
 const angle=(i%4-1.5)*.11;
 place("road-wreck-"+(i+1),"car-"+String(i===10?10:i+1).padStart(2,"0"),x,foot,w,.94,[[0,-.17,.32,.13]],angle,true);
}

const roads=Object.freeze([
 {lane:"main",points:[[1600,930],[1600,1071],[1690,1222],[1830,1340],[2390,1340],[2495,1538],[3200,1538]]},
 {lane:"local",points:[[1600,1071],[2040,1071]]},
 {lane:"local",points:[[1690,1222],[1975,1222]]},
 {lane:"local",points:[[1655,1170],[1700,1290],[1700,1418],[2080,1418]]},
 {lane:"broken",points:[[2495,1538],[2495,1358],[2840,1358]]},
 {lane:"broken",points:[[2760,1358],[2760,1538],[2760,1660]]},
 {lane:"broken",points:[[3200,1538],[3200,1480],[2979,1480]]}
].map(road=>Object.freeze({...road,points:Object.freeze(road.points.map(Object.freeze))})));
const eastRoads=Object.freeze([
 {lane:"main",points:[[39942,8710],[40520,8710],[40520,8400],[41310,8400]]},
 {lane:"local",points:[[40520,8316],[41098,8316]]},
 {lane:"local",points:[[40520,8640],[41290,8640],[41310,8550]]},
 {lane:"local",points:[[40520,8710],[40520,8974],[41400,8974],[41400,8770],[40520,8770]]}
].map(road=>Object.freeze({...road,points:Object.freeze(road.points.map(Object.freeze))})));
const stoneEntries=Object.freeze([
 ["lime","south",[[40666,8236],[40666,8316]],[[40666,8267],[40666,8316]]],
 ["slate","east",[[40913,8227],[40942,8227],[40942,8316]],[[40933,8227],[40942,8227],[40942,8316]]],
 ["schist","south",[[41035,8236],[41035,8316]],[[41035,8270],[41035,8316]]],
 ["cliff","east",[[41314,8281],[41341,8281],[41341,8358],[41310,8400]],[[41334,8281],[41341,8281],[41341,8358],[41310,8400]]],
 ["ridge","south",[[40680,8527],[40680,8640]],[[40680,8563],[40680,8640]]],
 ["quartz","north",[[40930,8514],[40928,8482],[40928,8400]],[[40930,8502],[40928,8482],[40928,8400]]],
 ["copper","south",[[41215,8533],[41215,8640]],[[41215,8568],[41215,8640]]],
 ["cream","south",[[40680,8863],[40680,8974]],[[40680,8903],[40680,8974]]],
 ["terracotta","north",[[40945,8848],[40945,8770]],[[40945,8831],[40945,8770]]],
 ["moss","north",[[41215,8855],[41215,8770]],[[41215,8837],[41215,8770]]],
].map(([id,facing,points,walk])=>Object.freeze({id:"mountain-village-"+id,facing,points:Object.freeze(points.map(Object.freeze)),walk:Object.freeze(walk.map(Object.freeze))})));
function drawStoneRoads(ctx,c,w,h,texture){
 ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
 const route=roads=>{
  ctx.beginPath();for(const {points} of roads){
   ctx.moveTo(...points[0]);for(const next of points.slice(1))ctx.lineTo(...next);
  }
 };
 // The three dusty lanes share a stone shoulder; porch paths end at this same material.
 const locals=eastRoads.filter(d=>d.lane!=="main"),main=eastRoads.filter(d=>d.lane==="main");
 for(const [d,color] of [[58,"#9b91728a"],[45,"#887f6866"],[36,"#726e5cb3"]]){
  route(locals);ctx.strokeStyle=color;ctx.lineWidth=d;ctx.stroke();
  route(main);ctx.lineWidth=d+12;ctx.stroke();
 }
 // Stone pedestrian strips on each side of the new residential block.
 for(const y of [8801,8942]){
  ctx.beginPath();ctx.moveTo(40551,y);ctx.lineTo(41369,y);
  ctx.strokeStyle="#6b6556b0";ctx.lineWidth=19;ctx.stroke();
  ctx.strokeStyle="#a79a7c";ctx.lineWidth=14;ctx.stroke();
  ctx.strokeStyle="#79705e";ctx.lineWidth=1;ctx.setLineDash([2,12]);ctx.stroke();ctx.setLineDash([]);
 }
 if(texture){
  route(eastRoads);ctx.strokeStyle=texture;ctx.lineWidth=35;ctx.globalAlpha=.21;ctx.stroke();ctx.globalAlpha=1;
 }
 ctx.restore();
}
function drawStoneAprons(ctx,c,w,h){
 ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
 for(const {points} of stoneEntries){
  const hit=points.some(([x,y])=>x>c.x-78&&x<c.x+w+78&&y>c.y-78&&y<c.y+h+78);
  if(!hit)continue;
  for(const [thick,color] of [[28,"#6966528f"],[24,"#9f9775b0"],[17,"#89816eb8"]]){
   ctx.beginPath();ctx.moveTo(...points[0]);
   for(const next of points.slice(1))ctx.lineTo(...next);
   ctx.strokeStyle=color;ctx.lineWidth=thick;ctx.stroke();
  }
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],[a,b]=points[i],d=Math.hypot(a-x,b-y),dx=(a-x)/d,dy=(b-y)/d;
   for(let j=8;j<d-8;j+=11){
    const ax=x+dx*j,ay=y+dy*j;
    ctx.beginPath();ctx.moveTo(ax-dy*8,ay+dx*8);ctx.lineTo(ax+dy*8,ay-dx*8);
    ctx.strokeStyle="#4e4a395b";ctx.lineWidth=.9;ctx.stroke();
   }
  }
 }
 ctx.restore();
}
const fishingRoads=Object.freeze([
 {lane:"main",points:[[2080,4212],[2295,4316],[2868,4316],[2868,4538]]},
 {lane:"local",points:[[2652,4316],[2652,4200],[2850,4200]]},
 {lane:"local",points:[[2868,4316],[2868,4224],[3344,4224]]},
 {lane:"local",points:[[2868,4375],[2976,4375]]}
].map(road=>Object.freeze({...road,points:Object.freeze(road.points.map(Object.freeze))})));
// Keep the original west bank and boardwalk. The new basin opens east into a fogbound inlet.
const lake=Object.freeze([[3020,4329],[3079,4278],[3190,4254],[3352,4284],[3520,4192],
 [3680,3990],[3870,3870],[4140,3820],[4410,3886],[4650,3940],[4835,4050],[4940,4240],
 [4825,4440],[4580,4555],[4278,4627],[4000,4606],[3755,4578],[3540,4570],[3333,4598],
 [3220,4601],[3068,4552],[3016,4490],[3007,4395]].map(Object.freeze));
const deck=Object.freeze({left:2988,right:3158,top:4358,bottom:4392});
const lakeBounds=Object.freeze({left:3000,right:4950,top:3810,bottom:4640});
const lakeFog=Object.freeze({x:4730,y:4210,rx:640,ry:640,limit:.72});
const midpoint=([x,y],[a,b])=>[(x+a)/2,(y+b)/2];
const waterOutline=Object.freeze(lake.flatMap((p,i)=>{
 const a=midpoint(lake[(i+lake.length-1)%lake.length],p),b=midpoint(p,lake[(i+1)%lake.length]);
 return Array.from({length:8},(_,k)=>{
  const t=k/8,u=1-t;
  return Object.freeze([u*u*a[0]+2*u*t*p[0]+t*t*b[0],u*u*a[1]+2*u*t*p[1]+t*t*b[1]]);
 });
}));
const within=(x,y,b,pad=0)=>x>=b.left-pad&&x<=b.right+pad&&y>=b.top-pad&&y<=b.bottom+pad;
const frameNear=(cam,w,h,b,pad)=>cam.x+w>=b.left-pad&&cam.x<=b.right+pad&&cam.y+h>=b.top-pad&&cam.y<=b.bottom+pad;
function intervalsAt(y){
 const nodes=[];
 for(let i=0,j=waterOutline.length-1;i<waterOutline.length;j=i++){
  const [ax,ay]=waterOutline[i],[bx,by]=waterOutline[j];
  if((ay>y)!==(by>y))nodes.push(ax+(bx-ax)*(y-ay)/(by-ay));
 }
 nodes.sort((a,b)=>a-b);
 return nodes;
}
function lakeInside(x,y){
 if(!within(x,y,lakeBounds))return false;
 const nodes=intervalsAt(y);
 for(let n=0;n<nodes.length;n+=2)if(x>=nodes[n]&&x<nodes[n+1])return true;
 return false;
}
// Merge scanlines into a single slab per crossing, rather than thousands of tiny colliders.
// Water and fog use independent bands: reaching the far shore by land doesn't bypass the fog.
const water=[],fogBars=[];
const rowH=8;
const band=(a,b,y,kind)=>Object.freeze({x:(a+b)/2,y,hw:(b-a)/2,hh:rowH/2,lake:kind});
for(let y=lakeBounds.top+rowH/2;y<lakeBounds.bottom;y+=rowH){
 const nodes=intervalsAt(y);
 for(let n=0;n<nodes.length;n+=2){
  let a=nodes[n],b=nodes[n+1];
  if(y>=deck.top-3&&y<=deck.bottom+3)a=Math.max(a,deck.right);
  if(b>a)water.push(band(a,b,y,"water"));
 }
}
for(let y=lakeFog.y-lakeFog.ry*lakeFog.limit+rowH/2;y<lakeFog.y+lakeFog.ry*lakeFog.limit;y+=rowH){
 const d=(y-lakeFog.y)/lakeFog.ry,dx=lakeFog.rx*Math.sqrt(Math.max(0,lakeFog.limit**2-d*d));
 if(dx>0)fogBars.push(band(lakeFog.x-dx,lakeFog.x+dx,y,"fog"));
}
const fogBounds={left:lakeFog.x-lakeFog.rx,right:lakeFog.x+lakeFog.rx,top:lakeFog.y-lakeFog.ry,bottom:lakeFog.y+lakeFog.ry};
function lakeObstacles(p,r=0){
 if(!p)return [];
 const inRange=b=>Math.abs(p.x-b.x)<=b.hw+r&&Math.abs(p.y-b.y)<=b.hh+r;
 return [...(within(p.x,p.y,lakeBounds,r+8)?water.filter(inRange):[]),
         ...(within(p.x,p.y,fogBounds,r)?fogBars.filter(inRange):[])];
}
// Long-distance navigation only: these loose waypoints go around the entire basin and fog band.
const shoreWaypoints=Object.freeze([[2935,4380],[2980,4205],[3500,3935],[3950,3650],[4570,3675],
 [5110,3770],[5250,4020],[5250,4500],[5090,4715],[4350,4720],[3580,4655],[3030,4635]]
 .map(([x,y])=>Object.freeze({x,y})));
function lakeDetour(from,to,r){
 const mid={x:(from.x+to.x)/2,y:(from.y+to.y)/2},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const barriers=lakeObstacles(mid,dist(from,to)/2+2200);
 if(!barriers.length)return null;
 // Capsule versus scanline boxes. Slab expansion is deliberately conservative at the shore.
 const visible=(a,b)=>!barriers.some(o=>{
  let lo=0,hi=1;
  for(const k of ["x","y"]){
   const half=(k==="x"?o.hw:o.hh)+r+2,d=b[k]-a[k],v=a[k]-o[k];
   if(Math.abs(d)<.001){if(Math.abs(v)>half)return false;continue;}
   const q=(-half-v)/d,p=(half-v)/d;lo=Math.max(lo,Math.min(q,p));hi=Math.min(hi,Math.max(q,p));
   if(lo>hi)return false;
  }
  return true;
 });
 if(visible(from,to))return null;
 const nodes=[from,to,...shoreWaypoints],cost=nodes.map(()=>Infinity),first=nodes.map(()=>null),used=new Set();
 cost[0]=0;
 for(let n=0;n<nodes.length;n++){
  let j=-1;
  for(let i=0;i<nodes.length;i++)if(!used.has(i)&&cost[i]<(j<0?Infinity:cost[j]))j=i;
  if(j<0)return null;
  if(j===1)return first[j];
  used.add(j);
  for(let i=1;i<nodes.length;i++)if(!used.has(i)){
   const next=cost[j]+dist(nodes[j],nodes[i]);
   if(next<cost[i]&&visible(nodes[j],nodes[i])){cost[i]=next;first[i]=j===0?nodes[i]:first[j];}
  }
 }
 return null;
}
function lakeSceneryClear(row){
 const [,x,y,w]=row,pad=Math.min(23,w*.18);
 return ![[x,y],[x-pad,y-6],[x+pad,y-6],[x,y+6]].some(([a,b])=>lakeInside(a,b));
}
function drawLakeFog(ctx,cam,w,h){
 if(!frameNear(cam,w,h,fogBounds,0))return;
 const {x,y,rx,ry}=lakeFog;
 ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
 const mist=ctx.createRadialGradient(0,0,0,0,0,1);
 for(const [t,alpha] of [[0,1],[.57,1],[.68,.984],[.72,.94],[.78,.74],[.86,.34],[.94,.085],[1,0]])
  mist.addColorStop(t,"rgba(173,194,189,"+alpha+")");
 ctx.fillStyle=mist;ctx.fillRect(-1,-1,2,2);
 for(let i=0;i<12;i++){
  const a=i*2.399963,x=Math.cos(a)*(.65+(i%4)*.039),y=Math.sin(a)*(.65+(i%4)*.039);
  ctx.save();ctx.translate(x,y);ctx.scale(.18+(i%3)*.05,.039+(i%4)*.019);
  const veil=ctx.createRadialGradient(0,0,0,0,0,1);
  veil.addColorStop(0,"rgba(211,225,216,.21)");veil.addColorStop(.46,"rgba(203,219,210,.125)");veil.addColorStop(1,"rgba(196,216,211,0)");
  ctx.fillStyle=veil;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 // Long, uneven ribbons give the opaque bank depth without revealing what is behind it.
 for(const [a,b,rw,rh,tilt,light] of [
  [-.36,-.48,.37,.091,.13,true],[-.27,-.22,.45,.082,-.12,false],
  [.06,.11,.49,.086,.04,true],[-.26,.31,.38,.083,-.22,true],
  [.27,.37,.46,.092,.08,false],[.10,.57,.43,.092,-.09,true]
 ]){
  ctx.save();ctx.translate(a,b);ctx.rotate(tilt);ctx.scale(rw,rh);
  const drift=ctx.createRadialGradient(0,0,0,0,0,1);
  drift.addColorStop(0,light?"#d2ddd34d":"#78959535");
  drift.addColorStop(.48,light?"#cbdad225":"#78959518");
  drift.addColorStop(1,light?"#c6d8cf00":"#78959500");
  ctx.fillStyle=drift;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 ctx.restore();
}
// Narrow dry sand shelves on the southern bank. No collision or fog geometry is changed.
const beachOrigins=Object.freeze([[3328,3706,84],[3732,4176,87]].map(Object.freeze));
const southShore=waterOutline.filter(([x,y])=>x>=3295&&x<=4300&&y>4490).slice().sort((a,b)=>a[0]-b[0]);
function beachAt(x){
 const c=beachOrigins.find(([a,b])=>x>=a&&x<=b);
 if(!c)return null;
 const [a,b,width]=c,index=southShore.findIndex(([xx])=>xx>=x);
 if(index<1)return null;
 const [u,p]=southShore[index-1],[v,q]=southShore[index],k=(x-a)/(b-a);
 return {y:p+(q-p)*(x-u)/(v-u),span:width*Math.pow(Math.sin(Math.PI*k),1.19)*(.95+.09*Math.sin(k*11))};
}
function sandy(x,y){
 const c=beachAt(x);
 return !!c&&y>c.y+6&&y<c.y+c.span*.88;
}
const beachGrain=beachOrigins.map(([a,b])=>{
 const rows=[];
 for(let i=0;i<574;i++){
  const x=a+((i*181)%1009)/1009*(b-a),p=beachAt(x);
  if(p&&p.span>10)rows.push([x,p.y+4+((i*233)%739)/739*p.span*.81,i]);
 }
 return rows;
});
function drawSandyShore(ctx,cam,w,h){
 if(cam.x+w<3300||cam.x>4200||cam.y+h<4510||cam.y>4750)return;
 for(let k=0;k<beachOrigins.length;k++){
  const [a,b]=beachOrigins[k];
  const points=[];
  for(let x=a;x<=b;x+=6){const p=beachAt(x);if(p)points.push([x,p.y,p.span]);}
  if(points.length<2)continue;
  const band=f=>{
   ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y+1):ctx.moveTo(x,y+1));
   for(let i=points.length-1;i>=0;i--){const [x,y,depth]=points[i];ctx.lineTo(x,y+1+depth*f);}
   ctx.closePath();
  };
  ctx.save();
  for(const [f,shade] of [[1.04,"#c8ae7540"],[.97,"#c6a9725c"],[.87,"#d8bd849e"],[.75,"#cfb783c7"],[.58,"#c4aa76d7"]]){
   band(f);ctx.fillStyle=shade;ctx.fill();
  }
  band(.83);ctx.clip();
  for(const [x,y,i] of beachGrain[k]){
   ctx.fillStyle=["#745d4932","#f1d7a055","#a488623c","#e4c99770"][i%4];ctx.fillRect(x,y,1+i%3*.7,1+(i%7===1?.6:0));
  }
  ctx.restore();
  ctx.save();ctx.lineCap="round";
  for(const [fraction,shade,width] of [[.16,"#8b775a50",7],[.045,"#a5957155",3]]){
   ctx.beginPath();
   points.forEach(([x,y,s],i)=>{const q=y+1+s*fraction;if(i===0)ctx.moveTo(x,q);else ctx.lineTo(x,q);});
   ctx.strokeStyle=shade;ctx.lineWidth=width;ctx.stroke();
  }
  ctx.restore();
 }
}
function drawLake(ctx,cam,w,h){
 if(!frameNear(cam,w,h,lakeBounds,85))return;
 function outline(){
  ctx.beginPath();
  for(let i=0;i<lake.length;i++){
   const [x,y]=lake[i],[nx,ny]=lake[(i+1)%lake.length];
   if(i===0){const [px,py]=lake.at(-1);ctx.moveTo((px+x)/2,(py+y)/2);}
   ctx.quadraticCurveTo(x,y,(x+nx)/2,(y+ny)/2);
  }
  ctx.closePath();
 }
 ctx.save();
 const paintedBank=window.LastShelterLandscape?.wetland?.(ctx,[lake],cam,w,h);
 if(!paintedBank){outline();ctx.strokeStyle="#8a856377";ctx.lineWidth=31;ctx.stroke();}
 drawSandyShore(ctx,cam,w,h);
 // Break up the smooth shore with the same painted marsh material as the original map.
 const g=ctx.createLinearGradient(3080,4575,4640,3980);
 g.addColorStop(0,"#567e76");g.addColorStop(.23,"#3d686e");g.addColorStop(.62,"#254955");g.addColorStop(1,"#506d70");
 outline();ctx.fillStyle=g;ctx.fill();
 ctx.save();outline();ctx.clip();
 ctx.globalAlpha=.22;window.LastShelterWorldArt?.tile?.(ctx,"surface-marsh",Math.max(2960,cam.x-130),Math.max(3750,cam.y-130),Math.min(4980,cam.x+w+130),Math.min(4680,cam.y+h+130),235);ctx.globalAlpha=1;
 const glint=ctx.createLinearGradient(3250,4020,3650,4570);
 glint.addColorStop(0,"#d4e0b300");glint.addColorStop(.46,"#b9d3bb15");glint.addColorStop(1,"#a9d1c700");
 ctx.fillStyle=glint;ctx.fillRect(lakeBounds.left,lakeBounds.top,lakeBounds.right-lakeBounds.left,lakeBounds.bottom-lakeBounds.top);
 outline();ctx.lineWidth=20;ctx.strokeStyle="#778e6a69";ctx.stroke();
 outline();ctx.lineWidth=3;ctx.strokeStyle="#a6b99a68";ctx.stroke();
 for(let color=0;color<3;color++){
  ctx.strokeStyle=["#cce7bf44","#c4ddd02a","#182f3837"][color];ctx.lineWidth=1+color*.28;ctx.beginPath();
  for(let j=color;j<445;j+=3){
   const x=3000+(j*137%1960),y=3815+(j*73%840);
   ctx.moveTo(x,y);ctx.quadraticCurveTo(x+8+(j%4),y-(j%3),x+13+(j%11)*6,y+.55);
  }
  ctx.stroke();
 }
 ctx.restore();
 // Broken reeds and lighter shore rocks ground the bank without blocking the western approach.
 for(const [rx,ry] of [[3053,4290],[3168,4263],[3380,4219],[3515,4145],[3654,4021],[3824,3889],[4059,3830],[3510,4574],[3745,4580],[4025,4610],[4190,4618],[3297,4591],[3094,4531]]){
  for(let i=0;i<8;i++){
   const ax=rx+i*4-16,ay=ry+(i*3%7);
   ctx.strokeStyle=i%2?"#8b8450":"#657447";ctx.lineWidth=1.6;
   ctx.beginPath();ctx.moveTo(ax,ay);ctx.quadraticCurveTo(ax+1,ay-12,ax+(i%3-1)*6,ay-14-i%3*4);ctx.stroke();
  }
 }
 const {left,right,top,bottom}=deck;
 ctx.fillStyle="#252d295e";ctx.fillRect(left+5,top+9,right-left,bottom-top+4);
 ctx.fillStyle="#524330";ctx.fillRect(left,top,right-left,bottom-top);
 for(let x=left+2;x<right-4;x+=8){
  ctx.fillStyle=x%4===0?"#9d8059":"#8c724d";ctx.fillRect(x,top+2,6,bottom-top-4);
  ctx.fillStyle="#c6a7796d";ctx.fillRect(x+1,top+3,1,bottom-top-7);
 }
 for(let x=left+15;x<right;x+=43)for(const y of [top+3,bottom-1]){
  ctx.fillStyle="#342f24";ctx.fillRect(x,y-5,5,9);ctx.fillStyle="#af9064";ctx.fillRect(x+1,y-5,3,3);
 }
 ctx.restore();
}
const farmsteadRoads=Object.freeze([
 {lane:"main",points:[[2868,4538],[2868,4690],[3060,4804],[4105,4804]]},
 {lane:"local",points:[[3440,4804],[3440,4870],[3330,4870]]},
 {lane:"local",points:[[3638,4804],[3638,5190],[3817,5190]]},
 {lane:"local",points:[[4105,4804],[4105,5021],[3945,5021]]}
].map(road=>Object.freeze({...road,points:Object.freeze(road.points.map(Object.freeze))})));
const ashRoads=Object.freeze([
 {lane:"main",points:[[4105,5021],[4210,5021],[4210,5810],[4965,5810]]},
 {lane:"local",points:[[4330,5810],[4330,5762],[4770,5762]]},
 {lane:"local",points:[[4570,5810],[4570,5930],[4870,5930]]},
 {lane:"local",points:[[4260,5810],[4260,5918],[4390,5918]]}
].map(road=>Object.freeze({...road,points:Object.freeze(road.points.map(Object.freeze))})));
const townRoads=Object.freeze([
 {lane:"main",points:[[11110,4630],[11110,5940]]},
 {lane:"main",points:[[10542,5520],[12764,5520]]},
 {lane:"main",points:[[10542,5940],[12764,5940]]},
 {lane:"main",points:[[10542,5520],[10542,5940]]},
 {lane:"main",points:[[12141,5520],[12141,5940]]},
 {lane:"main",points:[[12764,5520],[12764,5940]]}
].map(road=>Object.freeze({...road,points:Object.freeze(road.points.map(Object.freeze))})));
const townJunctions=Object.freeze([10542,11110,12141,12764].flatMap(x=>[5520,5940].map(y=>[x,y])));
const willowSquare=Object.freeze({x:11334,y:5653,rx:120,ry:76});
const townFrontages=Object.freeze([
 ["grocer","south",5520],["supplies","south",5520],["books","south",5520],
 ["school","south",5520],["bakery","south",5520],["market-hall","south",5520],["post","south",5520],
 ["diner","south",5940],["house-red","south",5940],["house-blue","north",5520],
 ["workshop","south",5940],["house-green","north",5520],["house-terrace","south",5940]
].map(([id,facing,street])=>{
 const s=items.find(v=>v.id==="market-town-"+id),south=facing==="south";
 return Object.freeze({id:s.id,x:s.x,y:s.y,street,facing,
  threshold:s.y-s.w*(south?.116:.306),pathStart:s.y+ (south?21:-s.w*.309-13),
  end:street+(south?-48:48),wide:(id==="school"||id==="workshop")?45:27});
}));
const townBays=Object.freeze([
 [10741,5450,134,34],[10949,5580,127,34],[11695,5410,190,39],[11859,5586,130,35],
 [12449,5449,129,35],[11307,5867,138,36],[12375,6007,131,36],
].map(Object.freeze));
function townStreetPath(ctx){
 ctx.beginPath();
 for(const {points} of townRoads){
  ctx.moveTo(...points[0]);for(const q of points.slice(1))ctx.lineTo(...q);
 }
}
function drawTownStreets(ctx,cam,w,h,texture){
 ctx.save();
 ctx.lineCap="round";ctx.lineJoin="round";
 // Paint the entire network in layers so intersecting curbs never sit over another lane.
 for(const [width,col] of [[106,"#a2957772"],[92,"#a3997bd9"],[78,"#747368"],[70,"#565952"]]){
  townStreetPath(ctx);ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke();
 }
 if(texture){
  townStreetPath(ctx);ctx.strokeStyle=texture;ctx.lineWidth=66;ctx.globalAlpha=.22;ctx.stroke();ctx.globalAlpha=1;
 }
 ctx.lineCap="butt";ctx.strokeStyle="#b7a37793";ctx.lineWidth=1.75;
 for(const {points} of townRoads)for(let i=1;i<points.length;i++){
  const [x,y]=points[i-1],[a,b]=points[i],L=Math.hypot(a-x,b-y),dx=(a-x)/L,dy=(b-y)/L;
  for(let k=10;k<L-13;k+=31){
   const xx=x+dx*k,yy=y+dy*k;
   if(xx<cam.x-30||xx>cam.x+w+30||yy<cam.y-30||yy>cam.y+h+30)continue;
   if(townJunctions.some(([j,l])=>Math.hypot(xx+dx*7-j,yy+dy*7-l)<64))continue;
   ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx+dx*14,yy+dy*14);ctx.stroke();
  }
 }
 for(const row of [5520,5940]){
  // Broken surface paint and fine curb joints add scale without blocking the lane.
  for(let x=10580;x<12730;x+=27){
   if(x<cam.x-24||x>cam.x+w+24)continue;
   for(const side of [-1,1]){
    const y=row+side*(38+(x%5)*.3);
    ctx.strokeStyle="#d4ccb03f";ctx.lineWidth=1;ctx.beginPath();
    ctx.moveTo(x,y);ctx.lineTo(x+3,y+side*9);ctx.stroke();
    if(x%3===0){
     const y2=row+side*((x*19%21)+8),m=(x*11%7)-3;
     ctx.strokeStyle="#272d267c";ctx.beginPath();ctx.moveTo(x-8,y2-4);
     ctx.lineTo(x,y2);ctx.lineTo(x+3+m,y2+4);ctx.lineTo(x+13,y2+3);ctx.stroke();
    }
   }
  }
 }
 for(const [x,y] of townJunctions)for(let j=0;j<6;j++){
  const left=x===10542?x+44:x===12764?x-48:x-47,right=x+44;
  const py=y-24+j*8;ctx.fillStyle="#d2c9a394";
  ctx.fillRect(left,py,5,3.6);if(x!==10542&&x!==12764)ctx.fillRect(right,py,5,3.6);
 }
 ctx.restore();
}
const cityRoads=Object.freeze([
 {lane:"main",points:[[24120,5170],[24120,6025],[24995,6260],[24995,7449]]},
 {lane:"main",points:[[24285,7180],[25720,7180],[26231,7180]]},
 {lane:"local",points:[[24332,7435],[25690,7435]]},
 {lane:"local",points:[[24318,7180],[24318,7435],[24332,7435]]},
 {lane:"local",points:[[25694,7180],[25694,7435],[25690,7435]]},
].map(road=>Object.freeze({...road,points:Object.freeze(road.points.map(Object.freeze))})));
const cityBounds=Object.freeze({left:24250,right:26340,top:6600,bottom:7840});
const cityStreets=cityRoads.flatMap(({points})=>points.slice(1).map((b,i)=>{
 const a=points[i],dx=b[0]-a[0],dy=b[1]-a[1];
 return {x:a[0],y:a[1],dx,dy,d2:dx*dx+dy*dy};
}));
function cityRoadDistance(x,y){
 let best=Infinity;
 for(const s of cityStreets){
  const t=Math.max(0,Math.min(1,((x-s.x)*s.dx+(y-s.y)*s.dy)/s.d2));
  best=Math.min(best,Math.hypot(x-s.x-s.dx*t,y-s.y-s.dy*t));
 }
 return best;
}
const cityLots=Object.freeze([[24310,6802,312,230],[24675,6795,326,226],[25092,6750,284,265],[25400,6795,299,236],
 [24349,7546,285,165],[24670,7546,302,204],[25187,7538,340,202],[25914,6970,412,182]]);
const cityPlants=Object.freeze([
 ["roundRock",24439,7048,54],["stonePair",24883,7017,39],["stonePair",25480,7002,44],
 ["whiteBush",24372,7338,39],["yellowBush",24536,7338,38],["whiteBush",24911,7338,39],
 ["yellowBush",25130,7338,38],["whiteBush",25241,7338,39],["yellowBush",25552,7338,38],
 ["goldOak",24410,7808,100],["oak",24578,7808,106],["goldOak",24746,7808,102],
 ["oak",25320,7808,102],["goldOak",25488,7808,107],["oak",25656,7808,103],
].map(Object.freeze));
const cityPlantSolids=Object.freeze(cityPlants.filter(r=>/oak|rock|stonepair/i.test(r[0])).map(([id,x,y,w])=>
 Object.freeze({x,y:y-w*.13,hw:w*.14,hh:w*.087})));
function drawCityGround(ctx,c,w,h){
 if(!frameNear(c,w,h,cityBounds,195))return;
 ctx.save();
 const soil=ctx.createRadialGradient(25015,7160,336,25015,7160,910);
 soil.addColorStop(0,"#77766aca");soil.addColorStop(.56,"#7d7966ad");soil.addColorStop(1,"#7d796600");
 ctx.fillStyle=soil;ctx.fillRect(24105,6410,1800,1580);
 for(const [x,y,bw,bh] of cityLots){
  if(x+bw<c.x||x>c.x+w||y+bh<c.y||y>c.y+h)continue;
  ctx.fillStyle="#797160b3";ctx.fillRect(x,y,bw,bh);
  ctx.strokeStyle="#a69d84a0";ctx.lineWidth=2;ctx.strokeRect(x,y,bw,bh);
  for(let xx=x+17;xx<x+bw-8;xx+=24){
   ctx.fillStyle="#9b90756c";ctx.fillRect(xx,y+bh-13,1,10);
  }
  for(let k=0;k<39;k++){
   const xx=x+((k*71+92)%bw),yy=y+((k*53+11)%bh);
   ctx.fillStyle=["#4d504765","#aca18b42","#5f645443"][k%3];
   ctx.fillRect(xx,yy,2+k%13,1+k%4);
  }
 }
 ctx.restore();
}
function drawCityWear(ctx,c,w,h){
 if(!frameNear(c,w,h,cityBounds,60))return;
 ctx.save();ctx.fillStyle="#c9bd9a68";
 for(const x of [24949,25040])
  for(let y=7154;y<7205;y+=9)ctx.fillRect(x,y,9,4);
 for(let x=24348;x<25680;x+=103){
  const y=7180+((x*31)%37)-18;
  ctx.strokeStyle="#2b2c2785";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x-5,y-8);
  ctx.lineTo(x,y);ctx.lineTo(x-3,y+8);ctx.lineTo(x+11,y+12);ctx.lineTo(x+17,y+20);ctx.stroke();
  ctx.strokeStyle="#aba18936";ctx.beginPath();ctx.moveTo(x,y+1);ctx.lineTo(x+8,y-3);ctx.lineTo(x+19,y+3);ctx.stroke();
 }
 for(const [id,x,y,w] of cityPlants){
  if(!/bush/.test(id.toLowerCase()))continue;
  ctx.fillStyle="#ac9c7a9a";ctx.fillRect(x-21,y-13,42,19);
  ctx.fillStyle="#655d48";ctx.fillRect(x-18,y-11,36,14);
 }
 ctx.restore();
}
const industrialRoads=Object.freeze([
 {lane:"main",points:[[30400,11640],[30400,12482],[32439,12482]]},
 {lane:"local",points:[[30538,12482],[30538,13075],[32439,13075],[32439,12482]]},
 {lane:"local",points:[[31930,12482],[31930,13075]]},
].map(road=>Object.freeze({...road,points:Object.freeze(road.points.map(Object.freeze))})));
const ironRail=Object.freeze({
 main:Object.freeze([[29930,11835],[30212,11820],[30400,11820],[32712,11820],[33050,11856],...(RAIL?RAIL.tracks.slice(1):[])].map(Object.freeze)),
 spur:Object.freeze([[31590,11820],[31892,11758],[32685,11758]].map(Object.freeze)),
 crossing:Object.freeze({x:30400,y:11820,hw:43,hh:34}),
});
const railSegments=Object.freeze([ironRail.main,ironRail.spur].flatMap((p,branch)=>p.slice(1).map(([x,y],i)=>{
 const [a,b]=p[i],len=Math.hypot(x-a,y-b),dx=(x-a)/len,dy=(y-b)/len;
 return Object.freeze({a,b,x,y,len,dx,dy,branch});
})));
function railDistance(x,y){
 if(x<29740||x>(RAIL?34560:33270)||y<11590||y>12068)return Infinity;
 return Math.min(...railSegments.map(s=>{
  const u=Math.max(0,Math.min(s.len,(x-s.a)*s.dx+(y-s.b)*s.dy));
  return Math.hypot(x-s.a-s.dx*u,y-s.b-s.dy*u);
 }));
}
function railSceneryClear(row){
 const [,x,y,w]=row;
 return railDistance(x,y-w*.45)>38+Math.min(68,w*.43);
}
function drawIronRail(ctx,c,w,h){
 if(c.x+w<29905||c.x>(RAIL?34430:33110)||c.y+h<11690||c.y>11915)return;
 ctx.save();ctx.lineJoin="round";ctx.lineCap="round";
 const drawLine=(s,off)=>{
  ctx.beginPath();ctx.moveTo(s.a-s.dy*off,s.b+s.dx*off);ctx.lineTo(s.x-s.dy*off,s.y+s.dx*off);
 };
 const moving=railSegments.filter(s=>Math.max(s.a,s.x)>c.x-90&&Math.min(s.a,s.x)<c.x+w+90);
 for(const s of moving){
  for(const [width,color] of [[69,"#8a806647"],[58,"#696451c2"],[50,"#77705b"]]){
   drawLine(s,0);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
  }
  const dx=s.dx,dy=s.dy;
  const lo=Math.max(0,Math.floor((c.x-100-s.a)/dx/12)*12),hi=Math.min(s.len,(c.x+w+100-s.a)/dx);
  for(let d=lo;d<hi;d+=5){
   const off=Math.sin(d*1.37+s.a)*29;
   const x=s.a+d*dx-off*dy,y=s.b+d*dy+off*dx;
   ctx.fillStyle=d%3?"#a4977966":"#37392e7a";ctx.fillRect(x,y,2.2+(d%3),1.8);
  }
  for(let d=lo+8;d<hi;d+=16){
   const x=s.a+d*dx,y=s.b+d*dy;
   if(Math.abs(x-30400)<42&&Math.abs(y-11820)<35)continue;
   ctx.beginPath();ctx.moveTo(x+dy*22,y-dx*22);ctx.lineTo(x-dy*22,y+dx*22);
   ctx.lineWidth=5.5;ctx.strokeStyle="#443d31";ctx.stroke();
   ctx.lineWidth=1.6;ctx.strokeStyle="#8d7d6466";ctx.stroke();
  }
 }
 if(c.x+w>30340&&c.x<30460){
  const {x,y,hw,hh}=ironRail.crossing;
  ctx.fillStyle="#685e4d";ctx.fillRect(x-hw,y-hh,2*hw,2*hh);
  for(let u=x-hw+3;u<x+hw;u+=9){ctx.fillStyle=u%2?"#8b806a":"#807360";ctx.fillRect(u,y-hh+3,7,2*hh-6);}
 }
 for(const s of moving)for(const off of [-13,13]){
  drawLine(s,off);ctx.lineWidth=5.5;ctx.strokeStyle="#433a31";ctx.stroke();
  drawLine(s,off-.6);ctx.lineWidth=2.1;ctx.strokeStyle="#91877b";ctx.stroke();
 }
 for(const [x,y] of [[32681,11758],RAIL?[34318,11860]:[33043,11855]]){
  if(x<c.x-22||x>c.x+w+22)continue;
  ctx.fillStyle="#493c34";ctx.fillRect(x-5,y-18,8,36);
  ctx.fillStyle="#98765e";ctx.fillRect(x-4,y-15,3,30);
 }
 ctx.restore();
}
function railOnMap(scale,seen){
 if(!seen.includes("industrial-yard")&&!seen.includes(RAIL?.town.id))return "";
 return [seen.includes(RAIL?.town.id)?ironRail.main:ironRail.main.slice(0,5),ironRail.spur].map(track=>'<polyline points="'+track.map(([x,y])=>(x*scale).toFixed(2)+","+(y*scale).toFixed(2)).join(" ")+'" fill="none" stroke="#a7956f" stroke-width=".55"/>').join("");
}
const industrialBounds=Object.freeze({left:30300,right:32486,top:11880,bottom:13250});
const industrialPlants=Object.freeze([
 ["whiteBush",30570,12415,37],
 ["yellowBush",30975,12415,37],["yellowBush",31643,12415,37],
 ["whiteBush",31778,12415,37],["yellowBush",31913,12415,37],
 ["oak",30636,13186,107],["goldOak",30802,13186,101],["oak",30966,13186,103],
 ["goldOak",31710,13186,107],["oak",31876,13186,101],["goldOak",32042,13186,103],
].map(Object.freeze));
const industrialPlantSolids=Object.freeze(industrialPlants.filter(r=>/oak/i.test(r[0])).map(([,x,y,w])=>
 Object.freeze({x,y:y-w*.15,hw:w*.13,hh:w*.095})));
const industrialLots=Object.freeze([
 [30598,12125,421,250],[31298,12103,438,273],[31835,12126,398,253],
 [30710,12575,556,278],[32015,12574,336,275],[30738,12869,403,152],[31425,12818,397,173],
]);
// Every loading door faces south. These aprons run from the ground-level door
// straight to the matching street, rather than merely touching the edge of its lot.
const industrialFrontages=Object.freeze([
 ["industrial-steel",30775,12219,12482,120],["industrial-assembly",31487,12216,12482,120],
 ["industrial-loading",32025,12243,12482,124],["industrial-dispatch",30940,12963,13075,102],
 ["industrial-workshop",31600,12871,13075,112],
].map(Object.freeze));
const industrialParking=Object.freeze([[31255,12543,176,53],[32153,12880,102,52]].map(Object.freeze));
function industrialStreetPath(ctx){
 ctx.beginPath();
 for(const {points} of industrialRoads){
  ctx.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
 }
}
function drawIndustryStreets(ctx,c,w,h,texture){
 if(!frameNear(c,w,h,industrialBounds,380))return;
 ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
 // Each surface is drawn once across the whole network, so curb lines join cleanly.
 for(const [d,color] of [[94,"#a195758b"],[80,"#928a6ccf"],[67,"#6c6e62"],[56,"#66675c"]]){
  industrialStreetPath(ctx);ctx.strokeStyle=color;ctx.lineWidth=d;ctx.stroke();
 }
 if(texture){industrialStreetPath(ctx);ctx.strokeStyle=texture;ctx.lineWidth=54;ctx.globalAlpha=.14;ctx.stroke();ctx.globalAlpha=1;}
 ctx.fillStyle="#ad9a6c98";
 for(const [a,b,y] of [[30441,32401,12482],[30580,32401,13075]]){
  if(y<c.y-32||y>c.y+h+32)continue;
  for(let x=a;x<b;x+=29){
   if(x+13<c.x||x>c.x+w||[30538,31930,32439].some(j=>Math.abs(x-j)<51))continue;
   ctx.fillRect(x,y-1,13,2);
  }
 }
 ctx.restore();
}
// Road runoff channels: below the curb line, with flush grates on all loading aprons.
const ironDrains=Object.freeze({y:12431,sections:Object.freeze([[30468,31876],[31978,32368]].map(Object.freeze)),
 crossings:Object.freeze([30775,31487,32025]),grateHalf:x=>x===32025?42:62});
function drawIndustryDrains(ctx,c,w,h){
 const {y,sections,crossings}=ironDrains;
 if(c.y+h<y-10||c.y>y+12||c.x+w<30446||c.x>32388)return;
 ctx.save();ctx.lineCap="round";
 for(const [a,b] of sections){
  if(c.x+w<a-14||c.x>b+14)continue;
  ctx.beginPath();ctx.moveTo(a,y);ctx.lineTo(b,y);ctx.lineWidth=15;ctx.strokeStyle="#91856d";ctx.stroke();
  ctx.beginPath();ctx.moveTo(a,y+1);ctx.lineTo(b,y+1);ctx.lineWidth=10;ctx.strokeStyle="#383d37";ctx.stroke();
  ctx.beginPath();ctx.moveTo(a,y+2);ctx.lineTo(b,y+2);ctx.lineWidth=3;ctx.strokeStyle="#71817a77";ctx.stroke();
  for(let x=a+19;x<b;x+=31){
   if(x<c.x-20||x>c.x+w+20)continue;
   ctx.fillStyle=x%2?"#98a2936b":"#b2b09c62";ctx.fillRect(x,y+1,6+x%5,1);
  }
  for(const x of [a+4,b-4]){
   ctx.fillStyle="#635c4d";ctx.fillRect(x-5,y-8,10,16);
   ctx.fillStyle="#a1967d";ctx.fillRect(x-4,y-6,3,12);
  }
 }
 for(const x of crossings){
  const grateHalf=ironDrains.grateHalf(x);
  if(c.x+w<x-grateHalf||c.x>x+grateHalf)continue;
  ctx.fillStyle="#68655b";ctx.fillRect(x-grateHalf,y-8,2*grateHalf,16);
  ctx.fillStyle="#303731";ctx.fillRect(x-grateHalf+3,y-5,2*grateHalf-6,10);
  for(let a=x-grateHalf+4;a<x+grateHalf-3;a+=6){
   ctx.fillStyle=a%4?"#888779":"#a09987";ctx.fillRect(a,y-5,2,10);
  }
  ctx.fillStyle="#8d8979";ctx.fillRect(x-grateHalf+1,y-7,2*grateHalf-2,2);
 }
 ctx.restore();
}
function drawIndustryGround(ctx,c,w,h,extraArt=false){
 if(!frameNear(c,w,h,industrialBounds,60))return;
 ctx.save();
 const stain=ctx.createRadialGradient(31480,12505,490,31480,12505,1300);
 stain.addColorStop(0,"#76735eb7");stain.addColorStop(.53,"#6e6c5894");stain.addColorStop(1,"#6e6c5800");
 ctx.fillStyle=stain;ctx.fillRect(30145,11760,2510,1580);
 for(const [x,y,W,H] of industrialLots){
  if(x+W<c.x||x>c.x+w||y+H<c.y||y>c.y+h)continue;
  ctx.save();ctx.beginPath();ctx.rect(x,y,W,H);ctx.clip();
  const concrete=ctx.createLinearGradient(x,y,x+W*.72,y+H);
  concrete.addColorStop(0,"#848378");concrete.addColorStop(.48,"#73746a");concrete.addColorStop(1,"#686b60");
  ctx.fillStyle=concrete;ctx.fillRect(x,y,W,H);
  if(extraArt){
   ctx.save();ctx.globalAlpha*=.26;
   window.LastShelterWorldArt?.tile?.(ctx,"surface-pavement",Math.max(x,c.x),Math.max(y,c.y),Math.min(x+W,c.x+w),Math.min(y+H,c.y+h),174);
   ctx.restore();
  }
  // The apron is laid in heavy concrete slabs. Only visual wear: collision and
  // access routes are still defined by the unchanged frontage / road data.
  for(let col=0;col<W;col+=77)for(let row=0;row<H;row+=63){
   const a=x+col,b=y+row;
   if(a+77<c.x||a>c.x+w||b+63<c.y||b>c.y+h)continue;
   const k=(col*11+row*3+x)%23;
   ctx.fillStyle=k%3===0?"#ded4b216":k%3===1?"#252d2217":"#b7a78412";
   ctx.fillRect(a+1,b+1,76,62);
   ctx.fillStyle="#353a31a0";ctx.fillRect(a,b,77,1);ctx.fillRect(a,b,1,63);
   ctx.fillStyle="#d1c8a457";ctx.fillRect(a+1,b+1,76,1);ctx.fillRect(a+1,b+1,1,62);
   if(k%3===0){
    ctx.beginPath();ctx.moveTo(a+13,b+1);ctx.lineTo(a+18,b+9);ctx.lineTo(a+16,b+16);ctx.lineTo(a+26,b+24);ctx.lineTo(a+25,b+31);
    ctx.strokeStyle="#383e348f";ctx.lineWidth=1.05;ctx.stroke();
   }
   if(k%4===0){
    const u=a+29+k,v=b+20+k%13,mark=ctx.createRadialGradient(u,v,2,u,v,19);
    mark.addColorStop(0,"#343b34a3");mark.addColorStop(1,"#343b3400");
    ctx.fillStyle=mark;ctx.fillRect(u-20,v-20,40,40);
   }
  }
  ctx.restore();
  ctx.strokeStyle="#b1a58a";ctx.lineWidth=2;ctx.strokeRect(x+.5,y+.5,W-1,H-1);
  const edge=y+H-13;
  for(let dx=17;dx<W-12;dx+=26){
   ctx.fillStyle="#cab0719d";ctx.fillRect(x+dx,edge,14,1.5);ctx.fillRect(x+dx+1,edge-4,3,4);
  }
  for(let k=0;k<33;k++){
   const xx=x+(k*51+47)%W,yy=y+(k*83+43)%H;
   ctx.fillStyle=["#484b416c","#a8a28644","#615e4b51"][k%3];ctx.fillRect(xx,yy,3+k%22,1+k%6);
  }
 }
 for(const [,x,y,road,span] of industrialFrontages){
  const bottom=road-39,hw=span/2;
  const surface=ctx.createLinearGradient(x-hw,y,x+hw,bottom);
  surface.addColorStop(0,"#8c8878");surface.addColorStop(.60,"#76796e");surface.addColorStop(1,"#686d63");
  ctx.fillStyle=surface;ctx.fillRect(x-hw,y,span,bottom-y+6);
  ctx.strokeStyle="#b4a482a3";ctx.strokeRect(x-hw+.5,y+.5,span-1,bottom-y+5);
  for(let q=y+32;q<bottom-9;q+=47){
   ctx.fillStyle="#373d3393";ctx.fillRect(x-hw+2,q,span-4,1);
   ctx.fillStyle="#c9bf9c55";ctx.fillRect(x-hw+2,q+1,span-4,1);
  }
  ctx.fillStyle="#2d372d20";
  for(const g of [-1,1])ctx.fillRect(x+g*span*.22-4,y+4,7,bottom-y-11);
  ctx.fillStyle="#c3ab71bf";
  for(let d=-hw+10;d<hw-6;d+=16)ctx.fillRect(x+d,bottom-1,8,2);
 }
 for(const [x,y,l,d] of industrialParking){
  ctx.fillStyle="#817e69d8";ctx.fillRect(x-l/2,y-d/2,l,d);
  ctx.strokeStyle="#c4ae77";ctx.lineWidth=1.65;
  ctx.strokeRect(x-l/2+.5,y-d/2+.5,l-1,d-1);
 }
 for(const [type,x,y] of industrialPlants)if(/bush/i.test(type)){
  ctx.fillStyle="#a59873ae";ctx.fillRect(x-20,y-10,40,16);ctx.fillStyle="#555b44";ctx.fillRect(x-17,y-8,34,12);
 }
 ctx.restore();
}
const townBounds=Object.freeze({left:10460,right:12850,top:5070,bottom:6220});
const townPlants=Object.freeze([
 ["goldOak",10730,5429,105],["oak",10813,5429,106],["goldOak",10947,5429,105],
 ["oak",11273,5429,106],["goldOak",11408,5429,105],
 ["goldOak",10681,5688,97],["oak",10957,5688,96],

 ["oak",11806,5429,106],["goldOak",11941,5429,105],["oak",12076,5429,106],
 ["goldOak",12211,5429,105],["oak",12346,5429,106],["goldOak",12481,5429,105],["oak",12616,5429,106],
 ["goldOak",11708,5688,97],["oak",11978,5688,96],["goldOak",12248,5688,97],
 ["oak",12427,5698,96],["goldOak",12518,5688,97],["oak",12653,5688,96],
 ["goldOak",10932,6072,96],["oak",11064,6072,95],["goldOak",11196,6072,96],
 ["oak",11328,6072,95],["goldOak",11460,6072,96],["oak",11592,6072,95],
 ["goldOak",12150,6072,96],["oak",12282,6072,95],["goldOak",12414,6072,96],
 ["whiteBush",11765,5470,40],["yellowBush",11900,5470,38],["whiteBush",12035,5470,40],
 ["yellowBush",12290,5470,38],["whiteBush",12560,5470,40],
 ["whiteBush",11780,5582,40],["yellowBush",11915,5582,38],["whiteBush",12050,5582,40],
 ["yellowBush",12284,5582,38],["whiteBush",12419,5582,40],["yellowBush",12554,5582,38],
 ["whiteBush",10612,5470,40],["whiteBush",10882,5470,40],["yellowBush",11019,5470,38],
 ["yellowBush",11340,5470,38],["yellowBush",11614,5470,38],
 ["whiteBush",10731,5582,40],["yellowBush",10912,5582,38],
 ["whiteBush",11431,5582,40],["yellowBush",11564,5582,38],
].map(Object.freeze));
const townTreeSolids=Object.freeze(townPlants.filter(r=>/oak/i.test(r[0])).map(([kind,x,y,w])=>
 Object.freeze({x,y:y-w*.15,hw:w*.12,hh:w*.095,tree:true})));
function drawTownGround(ctx,c,w,h){
 if(!frameNear(c,w,h,townBounds,75))return;
 const {left,right,top,bottom}=townBounds;
 ctx.save();
 const fill=ctx.createRadialGradient(11607,5630,420,11607,5630,1370);
 fill.addColorStop(0,"#9687675e");fill.addColorStop(.60,"#877c5e54");fill.addColorStop(1,"#81745200");
 ctx.fillStyle=fill;ctx.fillRect(left-43,top-16,right-left+86,bottom-top+32);
 // Schoolyard and forecourts are stone and weathered wood rather than another dirt track.
 for(const [x,y,bw,bh] of [[11452,5286,300,110],[10605,5326,420,79],[11217,5334,175,64],[10693,5754,258,91],
  [11783,5330,210,78],[12180,5332,226,88],[12418,5337,231,66],[11831,5785,229,77],
  [12281,5794,217,74],[12526,5803,224,67],[11165,5790,206,81],[11488,5795,229,68]]){
  ctx.fillStyle="#756e5b9c";ctx.fillRect(x,y,bw,bh);
  ctx.strokeStyle="#beb09277";ctx.strokeRect(x+.5,y+.5,bw-1,bh-1);
  for(let yy=y+9;yy<y+bh;yy+=14){
   ctx.strokeStyle="#534d406c";ctx.beginPath();ctx.moveTo(x+1,yy);ctx.lineTo(x+bw-2,yy);ctx.stroke();
   for(let xx=x+9+(yy%2)*9;xx<x+bw-5;xx+=29){ctx.beginPath();ctx.moveTo(xx,yy-13);ctx.lineTo(xx-1,yy);ctx.stroke();}
  }
 }
 for(const lane of townFrontages){
  const a=Math.min(lane.threshold,lane.end),len=Math.abs(lane.threshold-lane.end),half=lane.wide/2;
  if(lane.x+half+12<c.x||lane.x-half-12>c.x+w||a+len<c.y||a>c.y+h)continue;
  ctx.fillStyle="#a49b80a5";ctx.fillRect(lane.x-half,a,lane.wide,len);
  ctx.strokeStyle="#bcb19498";ctx.lineWidth=1.3;ctx.strokeRect(lane.x-half+.5,a+.5,lane.wide-1,len);
  for(let j=10;j<len-5;j+=14){ctx.strokeStyle="#5b5a444b";ctx.beginPath();ctx.moveTo(lane.x-half+1,a+j);ctx.lineTo(lane.x+half-1,a+j);ctx.stroke();}
 }
 for(const [x,y,bw,bh] of townBays){
  ctx.fillStyle="#787668";ctx.fillRect(x-bw/2,y-bh/2,bw,bh);
  ctx.strokeStyle="#c2b4919e";ctx.lineWidth=2;ctx.beginPath();
  ctx.moveTo(x-bw/2,y-bh/2);ctx.lineTo(x-bw/2,y+bh/2);ctx.lineTo(x+bw/2,y+bh/2);ctx.lineTo(x+bw/2,y-bh/2);ctx.stroke();
 }
 const {x,y,rx,ry}=willowSquare;
 ctx.fillStyle="#aea17a";
 for(const [dx,dy,ww,hh] of [[-rx-47,-9,57,18],[rx-2,-9,58,18],[-10,-ry-39,20,53]]){
  ctx.fillRect(x+dx,y+dy,ww,hh);
 }
 ctx.fillStyle="#8b745a";ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle="#c1af8a";ctx.lineWidth=5.5;ctx.stroke();
 for(let k=0;k<29;k++){
  const theta=k*.21666,n=(k*29%71)+34;const ax=x+Math.cos(theta)*n,ay=y+Math.sin(theta)*n*.61;
  ctx.fillStyle=k%2?"#ae947a70":"#61564462";ctx.fillRect(ax-6,ay-3,12,4);
 }
 ctx.fillStyle="#626344";ctx.beginPath();ctx.ellipse(x,y,44,25,0,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle="#b7a27b";ctx.lineWidth=4.4;ctx.stroke();
 for(const dx of [-73,73]){
  ctx.fillStyle="#3e3b2a";ctx.fillRect(x+dx-13,y+19,26,7);
  ctx.fillStyle="#9a805b";ctx.fillRect(x+dx-12,y+17,24,4);
 }
 for(const [id,x,y] of townPlants)if(x>c.x-40&&x<c.x+w+40&&y>c.y-35&&y<c.y+h+35){
  const shrub=/bush/i.test(id),a=shrub?19:16,b=shrub?10:13;
  ctx.fillStyle="#b0a079a0";ctx.fillRect(x-a-3,y-b-8,2*(a+3),2*(b+3));
  ctx.fillStyle=shrub?"#556147":"#5d5b45";ctx.fillRect(x-a,y-b-5,a*2,b*2);
 }
 ctx.restore();
}
// Relocate only the affected procedural trees and shrubs; their types and silhouettes remain.
const ashRelocations=Object.freeze({
 "4176,5292":[4281,5362], "4142,5558":[4090,5460], "4087,5708":[4000,5700],
 "4052,5732":[3980,6008], "4658,5764":[4894,5544], "4289,5984":[4134,6122],
 "4464,6113":[4310,6250], "4446,6124":[4251,6215], "4851,6008":[4950,6210],
 "4746,5931":[4912,6127], "4532,5993":[4576,6260], "4271,5934":[4038,5962],
 "4050,5857":[4020,5906], "4116,5818":[4068,5865], "4492,5673":[4540,5572]
});
const keepRelocations=Object.freeze({
 39260:[38730,25958],39505:[39458,25398],39605:[39745,26050],40105:[40263,25730],
 40138:[40024,25410],39427:[39471,26019],39947:[39784,26139],40082:[40441,26147],
 39661:[39736,26080],39645:[39080,26355],39156:[39138,25320],39375:[39412,25354],
 39737:[39764,25338],39762:[39716,25225],39985:[39928,25417],39981:[39855,25254],
 40135:[40255,25335],40120:[40276,25220],40169:[40403,25192],40302:[40456,25652],
 39345:[39238,26400],39774:[39880,26491],39841:[39834,26536],39883:[39987,26510],
 40029:[40125,26542],40108:[40280,26410],40189:[40577,26280],38965:[38830,26183],
 38517:[38355,26545],38639:[38566,26659],38686:[38718,26700],38745:[38775,26622],
 38942:[38932,26714],38945:[38798,26400],39182:[39146,26610],39486:[39386,26658],
 39668:[39691,26675],39665:[39756,26614],39396:[38817,26043],39957:[39911,25941],
 40100:[40071,25953],39631:[39494,26066]
});
const townPropMoves=Object.freeze({
 "11165,4903":[11270,4909], "11092,5209":[10971,5140],
 "11069,5369":[11028,5302], "10691,5288":[10508,5234], "10855,5480":[10729,5185],
 "10987,5520":[10914,5150], "10656,5464":[10604,5142], "11453,5377":[11462,5190],
 "11488,5352":[11583,5175], "11585,5308":[11717,5191], "11658,5294":[11853,5254],
 "10660,5772":[10554,5860], "10842,5703":[10824,5929], "11023,5703":[10988,5880],
 "10718,5751":[10702,5914], "11444,5707":[11483,5940], "11458,5680":[11618,5972],
 "11205,5612":[11153,5900], "11535,5813":[11751,5981], "11244,5821":[11281,5980],
 "11682,5628":[11829,5588], "11687,5693":[11842,5700], "11607,5893":[11871,5830]
});
const townExpansionMoves=new Map();
let growthPlanned=false;
function marketExpansion(row){
 if(!growthPlanned){growthPlanned=true;
  const scene=FRONT.visible("props",10250,4510,3340,2180);
  const segments=townRoads.flatMap(({points})=>points.slice(1).map(([x2,y2],i)=>{
   const [x,y]=points[i];return {x,y,dx:x2-x,dy:y2-y,d2:(x2-x)**2+(y2-y)**2};
  }));
  const dist=(x,y)=>Math.min(...segments.map(s=>{
   const t=Math.max(0,Math.min(1,((x-s.x)*s.dx+(y-s.y)*s.dy)/s.d2));
   return Math.hypot(x-s.x-s.dx*t,y-s.y-s.dy*t);
  }));
  const core=(x,y)=>x>11690&&x<12830&&y>5100&&y<6145;
  const route=(x,y,w)=>dist(x,y-w*.38)<43+w*.31;
  const fresh=(x,y)=>x>10433&&x<12980&&y>=5150&&y<=6330||x>11670&&x<12980&&y>=5075&&y<=6250;
  const sites=scene.filter(([,x,y,w])=>{
   const m=townPropMoves[Math.round(x)+","+Math.round(y)],a=m?.[0]??x,b=m?.[1]??y;
   return fresh(a,b)&&(core(a,b)||route(a,b,w)||Math.hypot(a-11334,b-5689)<148);
  });
  const placed=[...scene.filter(r=>!sites.includes(r)).map(([,x,y,w])=>({x,y,r:w*.38})),...townPlants.map(([,x,y,w])=>({x,y,r:w*.39}))];
  const options=[];
  for(let x=10320;x<=13303;x+=94)for(let y=5010;y<=6500;y+=101)if(!core(x,y)&&!route(x,y,160)&&!within(x,y,townBounds,25))
   options.push({x:x+(y%17)-8,y:y+(x%13)-6});
  for(const row of sites){
   const [,x,y,w]=row,m=townPropMoves[Math.round(x)+","+Math.round(y)],r=Math.min(57,w*.37);
   let best=null,score=1e7;
   for(const p of options){const n=Math.hypot(p.x-(m?.[0]??x),p.y-(m?.[1]??y));
    if(n>=score||placed.some(b=>Math.hypot(p.x-b.x,p.y-b.y)<b.r+r+9))continue;
    score=n;best=p;
   }
   if(best){placed.push({...best,r});townExpansionMoves.set(rowKey(row),Object.freeze([row[0],best.x,best.y,w,...row.slice(4)]));}
  }
 }
 return townExpansionMoves.get(rowKey(row));
}
const cityPropTable=new Map();
const rowKey=([type,x,y])=>type+":"+x.toFixed(4)+":"+y.toFixed(4);
let cityMapped=false;
function prepareCityProps(){
 if(cityMapped)return;cityMapped=true;
 if(typeof FRONT.visible!=="function")return;
 const all=FRONT.visible("props",23320,4700,5910,3800);
 const district=(x,y)=>x>=24265&&x<=25750&&y>=6630&&y<=7820;
 const about=(x,y)=>x>=23900&&x<=25800&&y>=5040&&y<=7890;
 const initial=[],moving=[];
 for(const row of all){
  const [,x,y,w]=row;
  const roadClear=cityRoadDistance(x,y-w*.36)>47+w*.35;
  if(about(x,y)&&(!roadClear||district(x,y)))moving.push(row);
  else initial.push({x,y,r:Math.min(64,w*.40)});
 }
 const bases=[...initial,...cityPlants.map(([,x,y,w])=>({x,y,r:w*.42}))];
 const allowed=[];
 for(let x=23520;x<=26500;x+=119)for(let y=4970;y<=8200;y+=105){
  const xx=x+((y*17+x)%31)-15,yy=y+((x*11+y)%27)-13;
  if(!district(xx,yy)&&cityRoadDistance(xx,yy-38)>101&&!FRONT.surfaceAt?.(xx,yy,110))
   allowed.push({x:xx,y:yy});
 }
 for(const row of moving){
  const [,x,y,w]=row,r=Math.min(65,w*.40);
  let best=null,dis=Infinity;
  for(const p of allowed){
   const d=Math.hypot(p.x-x,p.y-y);if(d>=dis||d>590)continue;
   if(bases.some(b=>Math.hypot(p.x-b.x,p.y-b.y)<b.r+r+12))continue;
   best=p;dis=d;
  }
  if(best){
   bases.push({...best,r});cityPropTable.set(rowKey(row),Object.freeze([row[0],best.x,best.y,w,...row.slice(4)]));
  }
 }
}
const industrialPropMoves=new Map();
let industrialPlanned=false;
function industrialPropMargin(row){
 if(!industrialPlanned){
  industrialPlanned=true;
  const scene=FRONT.visible("props",29400,11000,5625,2810);
  const segments=industrialRoads.flatMap(({points})=>points.slice(1).map(([x2,y2],i)=>{
   const [x,y]=points[i],dx=x2-x,dy=y2-y;return {x,y,dx,dy,l:dx*dx+dy*dy};
  }));
  const dist=(x,y)=>Math.min(...segments.map(s=>{
   const t=Math.max(0,Math.min(1,((x-s.x)*s.dx+(y-s.y)*s.dy)/s.l));return Math.hypot(x-s.x-s.dx*t,y-s.y-s.dy*t);
  }));
  const zoned=(x,y)=>x>30380&&x<32400&&y>12010&&y<13110;
  const route=(x,y,w)=>dist(x,y-w*.42)<47+w*.32;
  const moving=scene.filter(([,x,y,w])=>
   x>=30240&&x<=32530&&y>=11625&&y<=13160&&(zoned(x,y)||route(x,y,w)));
  const bases=[...scene.filter(x=>!moving.includes(x)).map(([,x,y,w])=>({x,y,r:Math.min(57,w*.38)})),
   ...industrialPlants.map(([,x,y,w])=>({x,y,r:w*.41}))];
  const options=[];
  for(let x=29670;x<=33140;x+=103)for(let y=11610;y<=13550;y+=105){
   const a=x+(y%22)-11,b=y+(x%23)-11;
   if(!zoned(a,b)&&!route(a,b,170)&&!FRONT.surfaceAt?.(a,b,79))options.push({x:a,y:b});
  }
  for(const row of moving){
   const [,x,y,w]=row,r=Math.min(58,w*.39);let best=null,score=1e7;
   for(const p of options){
    const d=Math.hypot(p.x-x,p.y-y);if(d>=score||bases.some(b=>Math.hypot(p.x-b.x,p.y-b.y)<b.r+r+11))continue;
    if(Math.abs(p.x-30200)<210&&Math.abs(p.y-11430)<180||Math.abs(p.x-30680)<210&&Math.abs(p.y-11670)<180)continue;
    best=p;score=d;
   }
   if(best){bases.push({...best,r});industrialPropMoves.set(rowKey(row),Object.freeze([row[0],best.x,best.y,w,...row.slice(4)]));}
  }
 }
 return industrialPropMoves.get(rowKey(row));
}
const settledProps=new WeakMap();
const emergencyVerge=Object.freeze({"25510,7287":[25811,7380],"26020,7259":[26006,7383],"26087,7343":[26215,7374],"26244,7210":[26318,7254],"26195,7231":[26228,7314]});
function propMargin(row){
 const [,x,y,w]=row;
 const edge=emergencyVerge[Math.round(x)+","+Math.round(y)];
 if(edge)return Object.freeze([row[0],...edge,w,...row.slice(4)]);
 if(x>30180&&x<32600&&y>11590&&y<13190)return industrialPropMargin(row)||row;
 if(x>23750&&x<25950&&y>4910&&y<7960){
  const plan=[[24779,7175,24723,7363],[25091,7191,25194,7356],[24805,7214,24839,7360],[25199,7114,25460,7376]];
  const fixed=plan.find(a=>a[0]===Math.round(x)&&Math.abs(a[1]-y)<1);
  if(fixed){
   if(!settledProps.has(row))settledProps.set(row,Object.freeze([row[0],fixed[2],fixed[3],w,...row.slice(4)]));
   return settledProps.get(row);
  }
  prepareCityProps();return cityPropTable.get(rowKey(row))||row;
 }
 if(x>10370&&x<12900&&y>4980&&y<6300){
  const move=marketExpansion(row);if(move)return move;
 }
 const ash=x>=3950&&x<=5050&&y>=5250&&y<=6300,keep=x>=38470&&x<=40350&&y>=25390&&y<=26700;
 if(!ash&&!keep&&!(x>10490&&x<12920&&y>4800&&y<6300))return row;
 const idx=Math.round(x)+","+Math.round(y);
 const at=ash?ashRelocations[idx]:keep?keepRelocations[Math.round(x)]:townPropMoves[idx];
 if(!at)return row;
 if(!settledProps.has(row))settledProps.set(row,Object.freeze([row[0],at[0],at[1],w,...row.slice(4)]));
 return settledProps.get(row);
}
const keepBounds=Object.freeze({left:39060,right:40330,top:25470,bottom:26220});
const keepRoads=Object.freeze([
 {lane:"main",points:[[38510,26460],[39610,26460],[39610,26308]]},
 {lane:"local",points:[[39155,25801],[40234,25801]]},
 {lane:"local",points:[[39610,25801],[39610,26150]]}
].map(road=>Object.freeze({...road,points:Object.freeze(road.points.map(Object.freeze))})));
const keepWalls=Object.freeze([
 [39060,25470,40330,25470],[39060,25470,39060,26220],[40330,25470,40330,26220],
 [39060,26220,39536,26220],[39684,26220,40330,26220],[39536,26220,39684,26220]
].map(([ax,ay,bx,by],i)=>Object.freeze({id:"keep-wall-"+i,ax,ay,bx,by,x:(ax+bx)/2,y:(ay+by)/2,
 hw:Math.abs(bx-ax)/2+7,hh:Math.abs(by-ay)/2+7,gate:i===5})));
const keepGuards=Object.freeze([
 [39535,26270,0,1],[39696,26270,0,1],[39007,25885,-1,0],[40382,25894,1,0],[39572,25420,0,-1],[40161,25420,0,-1]
].map(([x,y,dx,dy],i)=>Object.freeze({id:"keep-watch-"+i,x,y,dx,dy})));
function nearKeep(x,y,r=0){
 return within(x,y,keepBounds,r);
}
function drawKeepFoundation(ctx,cam,w,h){
 if(!frameNear(cam,w,h,keepBounds,120))return;
 const {left,right,top,bottom}=keepBounds;
 ctx.fillStyle="#77684b6c";ctx.fillRect(left,top,right-left,bottom-top);
 for(let i=0;i<73;i++){
  const x=left+41+((i*177)%1186),y=top+37+((i*75)%681);
  ctx.fillStyle=i%3?"#9e8e603c":"#3d413832";ctx.fillRect(x,y,7+i%29,2+i%5);
 }
}
function keepWallSprites(cam,vw,h){
 // Break vertical stretches into grounded segments for correct depth relative to characters.
 const pieces=[];
 for(const w of keepWalls)if(!w.gate){
  const along=w.ay===w.by, n=Math.ceil(Math.hypot(w.bx-w.ax,w.by-w.ay)/(along?168:89));
  for(let i=0;i<n;i++){
   const a=i/n,b=(i+1)/n,x1=w.ax+(w.bx-w.ax)*a,x2=w.ax+(w.bx-w.ax)*b,
    y1=w.ay+(w.by-w.ay)*a,y2=w.ay+(w.by-w.ay)*b;
   if(x2+24<cam.x||x1-24>cam.x+vw||y2+23<cam.y||y1-90>cam.y+h)continue;
   pieces.push({x1,x2,y1,y2,along,y:y2,phase:i});
  }
 }
 return pieces;
}
function drawKeepWall(ctx,s){
 const {x1,x2,y1,y2,along,phase}=s;
 const line=(x,y,xx,yy,color,w)=>{
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();
 };
 ctx.save();ctx.lineCap="butt";
 if(along){
  ctx.fillStyle="#292d2869";ctx.fillRect(x1,y1+5,x2-x1,11);
  ctx.fillStyle="#6c6653";ctx.fillRect(x1,y1-12,x2-x1,18);
  ctx.fillStyle="#8d846a";ctx.fillRect(x1,y1-17,x2-x1,6);
  for(let x=x1+5;x<x2-3;x+=13){
   line(x,y1-11,x,y1-3,"#4b4b41",.9);line(x+6,y1-2,x+6,y1+4,"#544f40",1);
  }
  for(const h of [19,33]){
   line(x1,y1-h,x2,y1-h,"#453d30",6);line(x1,y1-h-1,x2,y1-h-1,"#a0855f",2.1);
  }
  for(let x=x1+3;x<x2;x+=Math.min(34,(x2-x1)/4)){
   const t=38+(phase+Math.round(x))%7;line(x,y1-5,x,y1-t,"#4a3a2b",6);
   line(x-1,y1-7,x-1,y1-t+2,"#9a7d5a",1.5);
  }
 }else{
  line(x1+6,y1,x2+6,y2,"#262a236b",15);
  line(x1,y1,x2,y2,"#726957",14);line(x1-4,y1,x2-4,y2,"#9a8a68",3.5);
  line(x1+4,y1,x2+4,y2,"#4a493c",3);
  const t=[18,32];
  for(const dz of t){line(x1,y1-dz,x2,y2-dz,"#473b2c",6.2);line(x1-1,y1-dz,x2-1,y2-dz,"#ac8b62",2);}
  for(let y=y1+7;y<y2;y+=24){
   line(x1,y-4,x1,y-38,"#43372b",6);line(x1-1,y-5,x1-1,y-37,"#967756",1.5);
  }
 }
 ctx.restore();
}
const ashBounds={left:3925,right:5020,top:5380,bottom:6250};
const ashPatches=Object.freeze([[4245,5640,214,147],[4560,5610,278,164],[4740,5810,300,177],
 [4210,5944,197,132],[4498,6030,216,151],[4766,6023,251,157],[4953,5894,134,103]]);
function ashDecor(row){
 const [id,x,y,w]=row;
 if(x>26027&&x<26224&&y>7075&&y<7210&&(/grass|moss|sprig|flower|bush/i).test(id))return null;
 const insideAsh=x>=3940&&x<=5060&&y>=5420&&y<=6250;
 const insideKeep=x>=38450&&x<=40470&&y>=25400&&y<=26550;
 const insideTown=x>=10470&&x<=12837&&y>=5070&&y<=6210;
 const industrial=x>=30390&&x<=32445&&y>=12035&&y<=13122;
 if(industrial&&/grass|moss|sprigs|flower|bush/i.test(id))return null;
 const insideCity=x>=24280&&x<=25770&&y>=6600&&y<=7840;
 if(insideCity&&/grass|moss|sprigs|flower|bush/i.test(id))return null;
 if(!insideAsh&&!insideKeep&&!insideTown)return row;
 if(insideTown&&/grass|moss|sprigs|flowers|bush/i.test(id))return null;
 const green=/grass|sprigs|moss|flower|bush/i.test(id);
 if(!green)return row;
 for(const {points} of (insideAsh?ashRoads:keepRoads))for(let j=1;j<points.length;j++){
  const [ax,ay]=points[j-1],[bx,by]=points[j],dx=bx-ax,dy=by-ay;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
  if(Math.hypot(x-ax-t*dx,y-ay-t*dy)<27+Math.min(19,w*.23))return null;
 }
 if(insideAsh&&ashPatches.some(([cx,cy,rx,ry])=>Math.hypot((x-cx)/rx,(y-cy)/ry)<.66))
  return ["gravelA",x,y,Math.min(36,w*.5),...row.slice(4)];
 return row;
}
function drawAshGround(ctx,cam,w,h){
 if(!frameNear(cam,w,h,ashBounds,85))return;
 for(const [x,y,rx,ry] of ashPatches){
  if(x+rx<cam.x||x-rx>cam.x+w||y+ry<cam.y||y-ry>cam.y+h)continue;
  ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
  const ground=ctx.createRadialGradient(-.12,.13,0,0,0,1);
  ground.addColorStop(0,"#2e2e27eb");ground.addColorStop(.39,"#39382de0");
  ground.addColorStop(.71,"#504d3e8a");ground.addColorStop(1,"#594a3f00");
  ctx.fillStyle=ground;ctx.fillRect(-1,-1,2,2);ctx.restore();
  // Broken masonry, grey flakes and burned leaves. No active or spreading fire here.
  for(let k=0;k<56;k++){
   const a=(k+Math.round(x))*.618033989*Math.PI*2,t=Math.sqrt((k*71%127)/127)*.92;
   const xx=x+Math.cos(a)*rx*t,yy=y+Math.sin(a)*ry*t;
   if(xx<cam.x-15||xx>cam.x+w+15||yy<cam.y-15||yy>cam.y+h+15||Math.abs(yy-5810)<25)continue;
   ctx.fillStyle=["#2928209c","#ada28a63","#766c589d","#483a2eae"][k%4];
   ctx.beginPath();ctx.ellipse(xx,yy,1+k%6,.65+k%3*.45,a,0,Math.PI*2);ctx.fill();
  }
 }
}
const wheatFields=Object.freeze([[3355,4910,235,195],[3808,4890,106,187],[3410,5142,201,88]].map(Object.freeze));
function fieldMargin(row){
 const [id,x,y,w]=row;
 if(x<3290||x>4000||y<4800||y>5330)return row;
 const hit=(px,py,r)=>wheatFields.find(([a,b,c,d])=>px+r*.5>a&&px-r*.5<a+c&&py+r*.12>b&&py-r*.70<b+d);
 const field=hit(x,y,w);if(!field)return row;
 const [a,b,c,d]=field,k=Math.min(65,w);
 const candidates=[[a-k*.5-7,y],[a+c+k*.5+7,y],[x,b-k*.12-7],[x,b+d+k*.70+7]]
  .filter(([xx,yy])=>!hit(xx,yy,k)).sort((p,q)=>Math.hypot(p[0]-x,p[1]-y)-Math.hypot(q[0]-x,q[1]-y));
 return candidates.length?[id,...candidates[0],k,...row.slice(4)]:row;
}
const wheatPatch=new Image(); wheatPatch.src="assets/farm/wheat-3.webp";
function drawFields(ctx,cam,w,h){
 for(const [x,y,bw,bh] of wheatFields){
  if(x+bw<cam.x||x>cam.x+w||y+bh<cam.y||y>cam.y+h)continue;
  ctx.save();
  ctx.fillStyle="#655037";ctx.fillRect(x,y,bw,bh);
  ctx.fillStyle="#99794665";ctx.fillRect(x+4,y+4,bw-8,bh-8);
  for(let py=y+11;py<y+bh-7;py+=18){
   ctx.strokeStyle="#4b3f28ba";ctx.beginPath();ctx.moveTo(x+5,py);ctx.lineTo(x+bw-6,py);ctx.stroke();
   if(wheatPatch.complete&&wheatPatch.naturalWidth)for(let px=x+14;px<x+bw-8;px+=18){
    const k=19+((px+py)%5);
    ctx.drawImage(wheatPatch,px-k*.51,py-k*.68,k,k*wheatPatch.naturalHeight/wheatPatch.naturalWidth);
   }
  }
  ctx.strokeStyle="#b7a37960";ctx.lineWidth=2;ctx.strokeRect(x+.5,y+.5,bw-1,bh-1);
  ctx.restore();
 }
}
const ruralScenery=Object.freeze([
 ["whiteBush",3393,4740,49],["grassA",3503,4731,58],["goldOak",4121,4674,102],["roundRock",4058,5183,69],
 ["stonePair",3233,5022,56],["grassC",3618,4990,69],["grassB",4107,5119,62],["flowers",3860,4840,49],
 ["roundRock",2758,4171,62],["grassB",2732,4200,55],["grassA",2817,4469,50],
 ["sprigsA",2945,4287,70],["gravelA",2905,4221,67],["whiteBush",3225,4200,57],
 ["grassB",3290,4188,59],["goldOak",3548,4060,108],["goldOak",3554,4640,111],
 ["stonePair",2932,4480,75],["sprigsC",2963,4547,57],["grassC",3066,4589,57],
 ["roundRock",40429,8204,76],["stonePair",40533,8207,54],["gravelB",40607,8315,62],
 ["mossPieces",40730,8340,76],["roundRock",40821,8174,86],["grassB",40750,8247,48],
 ["gravelA",41084,8440,92],["grassB",41280,8416,49],["sprigsC",41300,8525,46],
 ["roundRock",41393,8493,72],["roundRock",41407,8268,106],["mossPieces",41109,8524,66],
 ["stonePair",40833,8659,91],["sprigsA",40555,8584,53],["grassB",40721,8651,47],
 ["gravelB",40975,8469,48],["whiteBush",41115,8295,43],["flowers",40794,8483,43],
 ["deepOak",1535,1052,110],["goldOak",2115,927,132],["oak",2295,1272,119],
 ["flowers",1742,1138,63],["flowers",1910,1181,54],["yellowBush",1650,1203,64],
 ["sprigsA",1698,1169,64],["grassB",1570,1210,93],["grassA",1768,1252,74],
 ["grassC",1908,1295,74],["gravelA",1819,1252,67],["pebbles",1840,1280,72],
 ["yellowBush",2077,1379,76],["sprigsB",2050,1320,64],["whiteBush",1970,1378,65],
 ["roundRock",1532,1141,57],["grassB",1730,1321,73],["grassC",1995,1404,74],
 ["deepOak",2342,1330,116],["deepOak",2929,1340,115],["roundRock",2554,1479,57],
 ["stonePair",2629,1445,46],["gravelA",2618,1468,99],["pebbles",2587,1485,71],
 ["cracks",2690,1556,141],["cracks",2810,1540,123],["pebbles",2888,1590,91],
 ["gravelB",2827,1498,99],["stump",2983,1565,53],["mossPieces",2521,1502,77],
 ["grassA",2704,1482,88],["grassB",2725,1602,90],["grassC",2906,1551,96],
 ["stump",2630,1610,48],["roundRock",3010,1566,78],
 ["sprigsA",1712,1030,83],["grassB",1849,1032,80],["oak",2025,968,98],
 ["yellowBush",2228,1135,97],["sprigsC",1578,1383,72],["whiteBush",2232,1420,82],
 ["moss",2368,1328,105],["roundRock",2513,1302,85],["cracks",2692,1327,106],
 ["sprigsB",3096,1431,87],["pebbles",2777,1701,87],["gravelA",3213,1634,110]
].map(([id,x,y,w])=>Object.freeze([id,x,y,/bush/i.test(id)?Math.min(w,43):/^(grass|sprigs|flowers)/i.test(id)?Math.min(w,53):w])));
const trackImage=new Image();trackImage.src="assets/terrain/frontier/dry.webp";
const tracks=new WeakMap();
const flowerFiles=["poppy","cornflower","daisy","buttercup"].map(name=>"wildflowers-"+name);
const flowerPatches=(()=>{
 const wild=[];
 const groves=[[15955,9755,0],[16345,9830,1],[16446,10186,2],[15971,10201,3],[15614,10220,2],[16281,10385,0],[16042,9941,3]];
 const scenery=FRONT.visible("props",15350,9470,1160,1240);
 for(let i=0;i<groves.length;i++){
  const [gx,gy,kind]=groves[i];
  for(let j=0;j<13;j++){
   const a=j*2.39996+i*.78,r=18+Math.sqrt(j)*27;
   const x=Math.round(gx+Math.cos(a)*r),y=Math.round(gy+Math.sin(a)*r*.76);
   const w=27+((i*17+j*31)%25);
   if(!FRONT.clearOfTravel(x,y,62)||scenery.some(([,px,py,pw])=>Math.hypot(x-px,y+.22*w-py)<Math.max(28,pw*.24)))continue;
   wild.push(Object.freeze({file:flowerFiles[kind],x,y,w}));
  }
 }
 return Object.freeze(wild);
})();
function drawWildflowers(ctx,cam,w,h){
 if(cam.x+w<15350||cam.x>16740||cam.y+h<9450||cam.y>10690)return;
 const imgs=flowerFiles.map(getImage);
 for(const row of flowerPatches){
  const {x,y,w:span,file}=row;
  if(x+span/2<cam.x||x-span/2>cam.x+w||y<cam.y||y-span>cam.y+h)continue;
  const im=imgs[flowerFiles.indexOf(file)];
  if(im?.complete&&im.naturalWidth){
   const rise=span*im.naturalHeight/im.naturalWidth;
   ctx.drawImage(im,x-span/2,y-rise*.77,span,rise);
  }
 }
}
const litterFiles=["tan","copper","brown","ochre"].map(t=>"leaflitter-"+t);
const leafLitter=(()=>{
 const result=[];
 const roots=FRONT.visible("props",6000,3010,1490,1450).filter(([tag,x,y])=>/oak/i.test(tag)&&Math.hypot(x-6750,y-3660)<657);
 for(let j=0;j<roots.length;j++){
  const [tag,cx,cy,crown]=roots[j];
  const num=crown>112?6:4;
  for(let i=0;i<num;i++){
   const a=i*2.39996+j*.789,k=.18+(i%5)*.1;
   const xx=cx+Math.cos(a)*crown*k,yy=cy-13+Math.sin(a)*crown*k*.57;
   if(FRONT.surfaceAt(xx,yy,78))continue;
   const kind=tag==="amberOak"?(i%3===0?0:1):tag==="goldOak"?(i%3===0?1:3):(i+j)%2===0?2:0;
   result.push(Object.freeze({x:xx,y:yy,w:21+(i*31+j*13)%19,angle:a,kind}));
  }
 }
 return Object.freeze(result);
})();
function drawLeafLitter(ctx,cam,w,h){
 if(cam.x+w<5860||cam.x>7620||cam.y+h<2840||cam.y>4510)return;
 const imgs=litterFiles.map(getImage);
 for(const p of leafLitter){
  const {x,y,w:span,angle,kind}=p;
  if(x+span<cam.x||x-span>cam.x+w||y+span<cam.y||y-span>cam.y+h)continue;
  const im=imgs[kind];if(!im?.complete||!im.naturalWidth)continue;
  const rise=span*im.naturalHeight/im.naturalWidth*.78;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.drawImage(im,-span/2,-rise/2,span,rise);
  ctx.restore();
 }
}
function drawGround(ctx,cam,w,h,extraArt=false){
 drawWildflowers(ctx,cam,w,h);
 drawLeafLitter(ctx,cam,w,h);
 drawCaveApproaches(ctx,cam,w,h);
 drawCampGround(ctx,cam,w,h);
 const nearCamp=cam.x+w>=1510&&cam.x<=3340&&cam.y+h>=885&&cam.y<=1830;
 const nearPass=cam.x+w>=39800&&cam.x<=41500&&cam.y+h>=8000&&cam.y<=9130;
 const nearFishing=cam.x+w>=2020&&cam.x<=5040&&cam.y+h>=3740&&cam.y<=4710;
 const keep=cam.x+w>=38460&&cam.x<=40425&&cam.y+h>=25330&&cam.y<=26540;
 const town=cam.x+w>=10420&&cam.x<=12910&&cam.y+h>=4600&&cam.y<=6240;
 const city=cam.x+w>=23970&&cam.x<=26400&&cam.y+h>=5110&&cam.y<=7930;
 const industry=cam.x+w>=30215&&cam.x<=32560&&cam.y+h>=11590&&cam.y<=13345;
 const nearAsh=cam.x+w>=3910&&cam.x<=5040&&cam.y+h>=4980&&cam.y<=6290;
 const nearFarmstead=cam.x+w>=2790&&cam.x<=4200&&cam.y+h>=4510&&cam.y<=5280;
 if(!nearCamp&&!nearPass&&!nearFishing&&!nearFarmstead&&!nearAsh&&!keep&&!town&&!city&&!industry){drawIronRail(ctx,cam,w,h);drawEastRails(ctx,cam,w,h);drawUtilityLine(ctx,cam,w,h);return;}
 if(industry)drawIndustryGround(ctx,cam,w,h,extraArt);
 if(city)drawCityGround(ctx,cam,w,h);
 if(town)drawTownGround(ctx,cam,w,h);
 if(keep)drawKeepFoundation(ctx,cam,w,h);
 if(nearAsh)drawAshGround(ctx,cam,w,h);
 let texture=tracks.get(ctx);
 if(!texture&&trackImage.complete&&trackImage.naturalWidth){texture=ctx.createPattern(trackImage,"repeat");if(texture)tracks.set(ctx,texture);}
 function route(points){
  ctx.beginPath();ctx.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
 }
 ctx.save();ctx.lineJoin="round";ctx.lineCap="round";
 if(nearCamp){
  const yard=ctx.createRadialGradient(1848,1227,10,1848,1227,203);
  yard.addColorStop(0,"#b4915547");yard.addColorStop(.63,"#a8895931");yard.addColorStop(1,"#b4915500");
  ctx.fillStyle=yard;ctx.fillRect(1645,1024,406,406);
 }
 const renderedRoads=[...(nearCamp?roads:[]),...(nearFishing?fishingRoads:[]),...(nearFarmstead?farmsteadRoads:[]),...(nearAsh?ashRoads:[]),...(keep?keepRoads:[]),...(city?cityRoads:[]),];
 for(const road of renderedRoads){
  const {lane,points}=road,ashy=ashRoads.includes(road),urban=townRoads.includes(road),ruined=cityRoads.includes(road),industrial=industrialRoads.includes(road);
  const broken=lane==="broken"||nearPass||ashy;
  const k=lane==="main"?1.16:broken?.85:.75;
  for(const [color,width] of (industrial?[["#a195758b",91],["#928a6ccf",77],["#747163e0",65]]:ruined?[["#a69d868b",89],["#847e69ca",76],["#555950df",65]]:urban?[["#a2967772",68],["#766e5bcb",55],["#625f53bd",43]]:ashy?[["#5e524339",62],["#86766575",47],["#74655392",34]]:broken?[["#4b514831",67],["#74726755",53],["#5b5c555c",39]]:[["#a585511c",68],["#b7976039",56],["#aa875361",42]])){
   route(points);ctx.strokeStyle=color;ctx.lineWidth=width*k;ctx.stroke();
  }
  if((urban||ruined||industrial)&&lane==="main"){route(points);ctx.strokeStyle="#b9ac7f70";ctx.setLineDash([16,19]);ctx.lineWidth=1.8;ctx.stroke();ctx.setLineDash([]);}
  if(texture){route(points);ctx.globalAlpha=industrial?.16:ruined?.17:urban?.19:ashy?.24:.39;ctx.strokeStyle=texture;ctx.lineWidth=34*k;ctx.stroke();ctx.globalAlpha=1;}
 }
 ctx.restore();
 if(nearPass){drawStoneRoads(ctx,cam,w,h,texture);drawStoneAprons(ctx,cam,w,h);}
 if(town)drawTownStreets(ctx,cam,w,h,texture);
 if(industry){drawIndustryStreets(ctx,cam,w,h,texture);drawIndustryDrains(ctx,cam,w,h);}
 drawStationApproach(ctx,cam,w,h);
 drawIronRail(ctx,cam,w,h);drawEastRails(ctx,cam,w,h);
 drawStationRailCrossing(ctx,cam,w,h);
 drawUtilityLine(ctx,cam,w,h);
 if(city){drawCityWear(ctx,cam,w,h);
  if(cam.x+w>25912&&cam.x<26352&&cam.y+h>7020&&cam.y<7240){
   ctx.save();
   ctx.fillStyle="#77746a";ctx.fillRect(26049,7095,151,57);
   ctx.strokeStyle="#a09a85";ctx.lineWidth=1.5;ctx.strokeRect(26049,7095,151,57);
   ctx.fillStyle="#b4aa8d99";ctx.fillRect(26119,7104,12,55);
   for(let x=26089;x<=26153;x+=16)ctx.fillRect(x,7153,7,13);
   ctx.restore();
  }
 }
 if(nearFishing)drawLake(ctx,cam,w,h);
 if(nearFarmstead)drawFields(ctx,cam,w,h);
}
function lakeOnMap(scale,seen){
 if(!seen.includes("fishing-village"))return "";
 const poly=waterOutline.map(([x,y])=>(x*scale).toFixed(2)+","+(y*scale).toFixed(2)).join(" ");
 const {x,y,rx,ry}=lakeFog;
 return '<defs><radialGradient id="reed-lake-fog"><stop offset=".55" stop-color="#adbfbb"/><stop offset=".74" stop-color="#adbfbb" stop-opacity=".89"/><stop offset="1" stop-color="#adbfbb" stop-opacity="0"/></radialGradient></defs>'
  +'<polygon points="'+poly+'" class="map-water"/>'
  +'<ellipse cx="'+x*scale+'" cy="'+y*scale+'" rx="'+rx*scale+'" ry="'+ry*scale+'" fill="url(#reed-lake-fog)"/>';
}
// First pass at Ironworks art: retain the exact sprite canvas, ground anchor,
 // access routes, building IDs and collision boxes when swapping the raster artwork.
const paintedIronworks=new Set(["steel","assembly","loading","dispatch","workshop","box-blue","box-rust","box-sand","box-olive","freight","forklift"].map(k=>"ironworks-"+k));
const renderImages=new Map(),railRetryAt=new Map();
// Query the nearby landmark cells, not every building in every settlement.
const LAND_CELL=620,indexedLandmarks=new Map(),indexedCollision=new Map(),stableOrder=new Map(items.map((s,i)=>[s,i]));
function eachLandCell(l,t,r,b,fn){
 for(let cy=Math.floor(t/LAND_CELL);cy<=Math.floor(b/LAND_CELL);cy++)
  for(let cx=Math.floor(l/LAND_CELL);cx<=Math.floor(r/LAND_CELL);cx++)fn(cx+":"+cy);
}
function registerLand(index,entry,l,t,r,b){
 eachLandCell(l,t,r,b,key=>{let list=index.get(key);if(!list)index.set(key,list=[]);list.push(entry);});
}
for(const s of items){
 registerLand(indexedLandmarks,s,s.x-s.w*.58,s.y-s.w*s.ratio,s.x+s.w*.58,s.y+s.w*.12);
 for(const obstacle of s.bounds)registerLand(indexedCollision,obstacle,obstacle.x-obstacle.hw,obstacle.y-obstacle.hh,obstacle.x+obstacle.hw,obstacle.y+obstacle.hh);
}
function landNear(index,l,t,r,b){
 const out=new Set;
 eachLandCell(l,t,r,b,k=>{for(const a of index.get(k)??[])out.add(a);});
 return [...out];
}
function visible(cam,w,h,pad=0){
 const l=cam.x-pad,t=cam.y-pad,r=cam.x+w+pad,b=cam.y+h+pad;
 return landNear(indexedLandmarks,l,t,r,b).filter(s=>s.x+s.w*.58>=l&&s.x-s.w*.58<=r&&s.y+s.w*.12>=t&&s.y-s.w*s.ratio<=b)
  .sort((a,b)=>stableOrder.get(a)-stableOrder.get(b));
}
function artPaths(file){
 const root="assets/frontier/"+file;
 return paintedIronworks.has(file)?[root+"-painted.webp",root+".webp"]:[root+".webp"];
}
function openingAssets(cam,w,h){
 return visible(cam,w,h,90).filter(s=>s.file!=="school-iron-rail").map(s=>artPaths(s.file));
}
function getImage(file){
 const cached=window.LastShelterAssetLoader?.peek;
 for(const path of artPaths(file)){const loaded=cached?.(path);if(loaded){renderImages.set(file,loaded);return loaded;}}
 const nearby=RAIL?.art[file],old=renderImages.get(file);
 if(nearby&&old?.complete&&!old.naturalWidth&&Date.now()>=(railRetryAt.get(file)??Infinity))renderImages.delete(file);
 if(!renderImages.has(file)){
  const img=new Image();img.decoding="async";
  const variant=paintedIronworks.has(file);
  if(nearby)img.onerror=()=>railRetryAt.set(file,Date.now()+8000);
  if(variant)img.onerror=()=>{img.onerror=null;img.src="assets/frontier/"+file+".webp";};
  img.src="assets/frontier/"+file+(variant?"-painted":"")+".webp";
  renderImages.set(file,img);
 }
 return renderImages.get(file);
}
function landmarkAssets(files,retry=false){
 return files.map(file=>{
  const old=renderImages.get(file);
  if(retry&&old?.complete&&!old.naturalWidth)renderImages.delete(file);
  return getImage(file);
 });
}
// Only the painted crown changes. Stable coordinates, sort anchors and collisions still use the original rows.
const willowRoots=Object.freeze({"7309,5411":"willow-weeping","8175,5802":"willow-leaning","8283,5937":"willow-weeping","7441,6473":"willow-leaning"});
const broadFiles=["oak-green","oak-gold","willow-leaning","willow-weeping"].map(name=>"oakwood-"+name);
function broadleafFile([id,x,y]){
 if(!["oak","deepOak","goldOak","amberOak"].includes(id))return null;
 const glade=Math.hypot((x-6750)/1.07,y-3660)<670;
 const ponds=x>7080&&x<8350&&y>5260&&y<6510;
 if(!glade&&!ponds)return null;
 return "oakwood-"+((ponds&&willowRoots[x+","+y])||(id==="goldOak"||id==="amberOak"?"oak-gold":"oak-green"));
}
function drawBroadleaf(ctx,row,cam,w,h){
 const file=broadleafFile(row);if(!file)return false;
 const im=getImage(file);if(!im.complete||!im.naturalWidth)return false;
 const [,x,y,width]=row,span=width*(file.includes("willow-weeping")?1.14:1.07),rise=span*im.naturalHeight/im.naturalWidth;
 if(x+span/2>=cam.x&&x-span/2<=cam.x+w&&y>=cam.y&&y-rise<=cam.y+h)ctx.drawImage(im,x-span/2,y-rise,span,rise);
 return true;
}
const berryNames=["blackberry","raspberry","bilberry","rosehip"];
const berryAnchor=new Map([
 [10937,0],[11110,2],[11010,3],[11299,1],[11772,3],
 [10492,0],[10825,1],[10773,0],[10722,2],[11318,3],[11886,1],
]);
function berryFile([id,x,y]){
 if(id==="berries"&&x===690&&y===1427)return "thornberry-blackberry";
 if(id==="berries"&&x===954&&y===1681)return "thornberry-raspberry";
 if(id!=="yellowBush"||x<10300||x>11950||y<3880||y>4780)return null;
 const variety=berryAnchor.get(Math.round(x));
 return variety==null?null:"thornberry-"+berryNames[variety];
}
function drawBerry(ctx,row,cam,w,h){
 const file=berryFile(row);if(!file)return false;
 const im=getImage(file);if(!im.complete||!im.naturalWidth)return false;
 const [,x,y,width]=row,span=width,rise=span*im.naturalHeight/im.naturalWidth;
 if(x+span/2>=cam.x&&x-span/2<=cam.x+w&&y>=cam.y&&y-rise<=cam.y+h)ctx.drawImage(im,x-span/2,y-rise,span,rise);
 return true;
}
// Existing rock dimensions and collision polygons are unchanged.
const mossArt=Object.freeze({roundRock:"slate",doubleRock:"stack",rockLine:"granite",bigRock:"granite",slantedRock:"granite",flatRock:"flat",stonePair:"flat"});
function mossFile([id,x,y]){
 const oakwood=x>7120&&x<8380&&y>5430&&y<6480,marsh=x>25600&&x<27130&&y>11340&&y<12280;
 return (oakwood||marsh)&&mossArt[id]?"mossbank-"+mossArt[id]:null;
}
function drawMossRock(ctx,row,cam,w,h){
 const file=mossFile(row);if(!file)return false;
 const im=getImage(file);if(!im.complete||!im.naturalWidth)return false;
 const [,x,y,span]=row,rise=span*im.naturalHeight/im.naturalWidth;
 if(x+span/2>=cam.x&&x-span/2<=cam.x+w&&y>=cam.y&&y-rise<=cam.y+h)ctx.drawImage(im,x-span/2,y-rise,span,rise);
 return true;
}
function prefetch(cam,w,h){
 for(const s of visible(cam,w,h,1150))if(s.file!=="school-iron-rail")getImage(s.file);
 if(cam.x+w>5630&&cam.x<8830&&cam.y+h>2400&&cam.y<7080)broadFiles.forEach(getImage);
 if((cam.x+w>9800&&cam.x<12440&&cam.y+h>3490&&cam.y<5090)||(cam.x<1330&&cam.y<2000&&cam.x+w>550&&cam.y+h>1260))
  berryNames.forEach(name=>getImage("thornberry-"+name));
 if((cam.x+w>6890&&cam.x<8610&&cam.y+h>5200&&cam.y<6690)||(cam.x+w>25380&&cam.x<27350&&cam.y+h>11130&&cam.y<12500))
  ["slate","stack","granite","flat"].forEach(name=>getImage("mossbank-"+name));
}
function rect(s,im){
 const h=(s.artCrop||RAIL?.art[s.file])?s.w*s.ratio:im?.naturalWidth?s.w*im.naturalHeight/im.naturalWidth:s.w*s.ratio;
 return {l:s.x-s.w/2,r:s.x+s.w/2,t:s.y-h,b:s.y,h};
}
const isOpaqueBuilding=s=>s?.artCrop||(RAIL?.address(s?.id)||RAIL?.rooms.some(room=>room.id===s?.id))||s?.file==="split-woods-trail-tent"||s?.file?.startsWith("mountain-cottage-")||s?.file?.startsWith("village-cottage-")||s?.file?.startsWith("fishing-cabin-")||s?.file?.startsWith("ironworks-")||s?.file?.startsWith("meridian-")||s?.file?.startsWith("stonepass-detail-")||s?.file?.startsWith("willow-detail-")||s?.file==="willow-market-tree"||s?.file?.startsWith("alder-market-")||s?.file?.startsWith("lastlight-")||s?.file==="village-barn"||s?.file?.startsWith("ashcross-")&&!s?.file?.startsWith("ashcross-tree-")&&!s?.file?.startsWith("ashcross-deadwood-");
// Reuse the actual raster/crop height so perch feet coincide with roof art.
function crowRoof(s){
 const im=renderImages.get(s.file);
 if(!im?.complete||!im.naturalWidth)return null;
 const a=rect(s,im);
 return {x:a.l,y:a.t,w:s.w,h:a.h};
}
function roofClip(s,p){
 if(!isOpaqueBuilding(s)||!p||p.y>=s.y||Math.abs(p.x-s.x)>s.w*.35+12)return null;
 const h=rect(s,renderImages.get(s.file)).h;
 return p.y>=s.y-h*.84&&p.y<=s.y-7?{x:s.x-s.w*.35,y:s.y-h*.84,w:s.w*.7,h:h*.84-7}:null;
}
function draw(ctx,s,p,living=null,place=null){
 if(s.file==="school-iron-rail")return drawIronSchoolRail(ctx,s);
 const img=getImage(s.file);
 if(!img.complete||!img.naturalWidth)return false;
 const a=rect(s,img),ghost=p&&p.y<s.y&&p.x+12>a.l&&p.x-12<a.r&&p.y+6>a.t;
 ctx.save();
 if(s.artCrop||RAIL?.art[s.file]){
  const [x,y,w,h]=s.artCrop||RAIL.art[s.file];
  ctx.drawImage(img,x,y,w,h,a.l,a.t,s.w,a.h);ctx.restore();return true;
 }
 if(ghost&&!isOpaqueBuilding(s)&&!s.file.startsWith("highland-")&&!s.vehicle&&!/^car-/.test(s.file))ctx.globalAlpha*=.67;
 if(s.file.startsWith("splitpine-")){
  ctx.save();ctx.translate(s.x,s.y-5);ctx.scale(s.w*.41,s.w*.13);
  const shade=ctx.createRadialGradient(0,0,0,0,0,1);shade.addColorStop(0,"#18281d6b");shade.addColorStop(1,"#18281d00");
  ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 if(s.file.startsWith("willow-detail-")||s.file.startsWith("stonepass-detail-")){
  const b=s.bounds[0];
  ctx.save();ctx.translate(b.x+7,b.y+9);ctx.scale(s.w*.47,s.w*.134);
  const depth=ctx.createRadialGradient(0,0,0,0,0,1);depth.addColorStop(0,"#22272166");depth.addColorStop(1,"#22272100");
  ctx.fillStyle=depth;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 if(s.vehicle){
  ctx.translate(s.x,s.y);ctx.rotate(s.angle);
  if(!s.id.startsWith("market-town-static-car")&&Number(s.id.split("-").at(-1))%5>=3)ctx.scale(-1,1);
  ctx.drawImage(img,-s.w/2,-a.h,s.w,a.h);
 }else{
  const fresh=paintedIronworks.has(s.file);
  const original=fresh?img:(living?.facade(img,s)??img);
  ctx.drawImage((fresh?null:place?.landmark(s,original))??original,a.l,a.t,s.w,a.h);
 }
 ctx.restore();return true;
}
function solids(p,r=170){
 if(!p)return [];
 return [...landNear(indexedCollision,p.x-r,p.y-r,p.x+r,p.y+r).filter(b=>Math.abs(p.x-b.x)<=b.hw+r&&Math.abs(p.y-b.y)<=b.hh+r),...lakeObstacles(p,r),...(within(p.x,p.y,industrialBounds,r+30)?industrialPlantSolids.filter(b=>Math.abs(p.x-b.x)<=b.hw+r&&Math.abs(p.y-b.y)<=b.hh+r):[]),...(within(p.x,p.y,cityBounds,r+30)?cityPlantSolids.filter(b=>Math.abs(p.x-b.x)<=b.hw+r&&Math.abs(p.y-b.y)<=b.hh+r):[]),...(within(p.x,p.y,townBounds,r)?townTreeSolids.filter(b=>Math.abs(p.x-b.x)<=b.hw+r&&Math.abs(p.y-b.y)<=b.hh+r):[]),...(nearKeep(p.x,p.y,r+20)?keepWalls.filter(b=>Math.abs(p.x-b.x)<=b.hw+r&&Math.abs(p.y-b.y)<=b.hh+r):[])];
}
function onIndustrialPaving(x,y,pad=10){
 if(!within(x,y,industrialBounds,45))return false;
 return industrialLots.some(([l,t,w,h])=>x>l+pad&&x<l+w-pad&&y>t+pad&&y<t+h-pad)||
  industrialFrontages.some(([,cx,t,end,width])=>Math.abs(x-cx)<width*.5-pad&&y>t&&y<end-27);
}
window.LastShelterLandmarks=Object.freeze({audioZones:Object.freeze({industry:industrialBounds,town:townBounds,city:cityBounds,pine:pineBounds,water:lakeBounds,farm:Object.freeze({left:3240,right:6180,top:4450,bottom:5320})}),items:Object.freeze(items),destinations,flowerPatches,leafLitter,grassBanks,fungiPatches,pineSet,pineObstacles,deadwoodObstacles,caves,caveObstacles,ironPoles,powerObstacles,ruinedSignals,streetLamps,streetFurnitureObstacles,drawLampPools,schoolIronRails,willowBusShelter,schoolFurnitureObstacles,yardBarriers,yardBarrierObstacles,emergencyWing,emergencyObstacles,passengerStation,stationObstacles,forestCamp,campObstacles,ruralScenery,roads,eastRoads,stoneEntries,fishingRoads,farmsteadRoads,ashRoads,keepRoads,townRoads,townPlants,townTreeSolids,townFrontages,cityRoads,cityPlants,cityPlantSolids,industrialRoads,ironRail,railDistance,railSceneryClear,railOnMap,industrialPlants,industrialPlantSolids,industrialFrontages,industrialParking,onIndustrialPaving,ironDrains,drawIndustryDrains,keepWalls,keepGuards,keepWallSprites,drawKeepWall,nearKeep,wheatFields,fieldMargin,propMargin,ashDecor,deck,lake:waterOutline,lakeFog,lakeInside,beachAt,sandy,lakeObstacles,lakeDetour,lakeSceneryClear,drawLakeFog,lakeOnMap,visible,prefetch,openingAssets,landmarkAssets,broadleafFile,drawBroadleaf,berryFile,drawBerry,mossFile,drawMossRock,draw,roofClip,crowRoof,drawGround,solids});
})();
