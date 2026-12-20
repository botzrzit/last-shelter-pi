/* Original 2: authored Morrow Junction settlement. */
(()=> {
"use strict";
const freeze=Object.freeze;
const world=freeze({oldWidth:41600,oldHeight:27500,targetWidth:104000,targetHeight:55000});
const town=freeze({id:"morrow-junction",name:"مفرق مورو",english:"Morrow Junction",x:33780,y:12205,r:520});
const path=freeze([[32439,12482],[32586,12482],[32900,12315],[33170,12285],[33440,12285],[33840,12285],[34240,12285]].map(freeze));
const tracks=freeze([[33050,11856],[33310,11860],[34180,11860],[34325,11860]].map(freeze));
const district=freeze({id:town.id,type:"planned-rail",x:34220,y:12306,w:2380,h:1850});
const rooms=freeze([
 freeze({id:"morrow-cottage",file:"morrow-home",x:33520,y:12216,w:187,kind:"cottage"}),
 freeze({id:"morrow-produce-store",file:"morrow-grocery",x:33802,y:12216,w:203,kind:"store"}),
 freeze({id:"morrow-signal-workshop",file:"morrow-signal",x:34090,y:12216,w:169,kind:"workshop"}),
]);
const addresses=freeze([{"id":"morrow-station","file":"morrow-facade-ironworks-passenger-station","x":33290,"y":11655,"w":228,"street":11715,"kind":"store","en":"Ticket hall","ar":"صالة التذاكر","zones":[["Ticket counter","شباك التذاكر"],["Luggage room","غرفة الأمتعة"],["Concourse","صالة الانتظار"],["Staff office","مكتب المحطة"]],"inventory":[["desk","shelf"],["shelf","crate","bench"],["bench","bench"],["office","chair"]],"variant":0},{"id":"morrow-parcels","file":"morrow-facade-warehouse-field-4","x":33565,"y":11655,"w":208,"street":11715,"kind":"store","en":"Parcel depot","ar":"مستودع الطرود","zones":[["Sorting room","غرفة الفرز"],["Mail cages","خزائن البريد"],["Dispatch","قسم الشحن"],["Loading office","مكتب التحميل"]],"inventory":[["bench","crate"],["shelf","shelf"],["crate","bench"],["desk","cabinet"]],"variant":1},{"id":"morrow-bunkhouse","file":"morrow-facade-village-cottage-timber","x":33840,"y":11655,"w":204,"street":11715,"kind":"lodge","en":"Track crew bunkhouse","ar":"سكن عمال السكة","zones":[["North bunks","مهجع الشمال"],["South bunks","مهجع الجنوب"],["Crew kitchen","مطبخ العمال"],["Washroom","الحمّام"]],"inventory":[["bed","bed","nightstand"],["bed","cabinet","bed"],["stove","sink","table"],["shower","toilet","bathsink"]],"variant":2},{"id":"morrow-telegraph","file":"morrow-facade-lastlight-slate","x":34115,"y":11655,"w":190,"street":11715,"kind":"workshop","en":"Telegraph annex","ar":"مكتب التلغراف","zones":[["Dispatch wires","خطوط الإرسال"],["Battery closet","خزانة البطاريات"],["Telegraph room","غرفة التلغراف"],["Logs","أرشيف السجلات"]],"inventory":[["desk","chair","desk2"],["cabinet","shelf"],["office","desk2"],["shelf","wardrobe"]],"variant":3},{"id":"morrow-track-shed","file":"morrow-facade-ashcross-smith","x":34390,"y":11655,"w":197,"street":11715,"kind":"workshop","en":"Track tool shed","ar":"مخزن أدوات السكة","zones":[["Oil lockers","خزائن الزيت"],["Hand tools","الأدوات اليدوية"],["Repair bench","منضدة الإصلاح"],["Foreman desk","مكتب المشرف"]],"inventory":[["cabinet","crate","shelf"],["bench","crate"],["bench","bench"],["office","desk2"]],"variant":4},{"id":"morrow-diner","file":"morrow-facade-alder-market-diner","x":33315,"y":12520,"w":220,"street":12605,"kind":"canteen","en":"Brass Bell Diner","ar":"مطعم الجرس النحاسي","zones":[["Booths","مقاعد المطعم"],["Galley","المطبخ"],["Dining room","صالة الطعام"],["Pantry","مخزن الطعام"]],"inventory":[["table","chair","table"],["sink","stove","sideboard"],["table","chair"],["wardrobe","shelf"]],"variant":5},{"id":"morrow-clinic","file":"morrow-facade-meridian-clinic","x":33600,"y":12520,"w":205,"street":12605,"kind":"clinic","en":"Morrow clinic","ar":"عيادة مورو","zones":[["Exam room A","غرفة الفحص أ"],["Exam room B","غرفة الفحص ب"],["Waiting area","قاعة الانتظار"],["Sterile store","مخزن التعقيم"]],"inventory":[["clinic","bed"],["bed","wash","cabinet"],["bench","chair","chair"],["cabinet","shelf"]],"variant":6},{"id":"morrow-post","file":"morrow-facade-alder-market-post","x":33900,"y":12520,"w":200,"street":12605,"kind":"store","en":"Post office","ar":"مكتب البريد","zones":[["Letter boxes","صناديق الرسائل"],["Mail sort","قسم الفرز"],["Public counter","شباك الخدمة"],["Dead-letter room","الرسائل المرتجعة"]],"inventory":[["shelf","shelf","shelf"],["bench","desk","crate"],["desk","table"],["crate","cabinet"]],"variant":7},{"id":"morrow-firehouse","file":"morrow-facade-ironworks-dispatch","x":34200,"y":12520,"w":211,"street":12605,"kind":"workshop","en":"Firehouse","ar":"مركز الإطفاء","zones":[["Equipment racks","رفوف المعدات"],["Day room","قاعة المناوبة"],["Vehicle bay","مرآب"],["Captain office","مكتب القائد"]],"inventory":[["shelf","cabinet","bench"],["sofa","table"],["bench","crate"],["desk","chair","cabinet"]],"variant":8},{"id":"morrow-garage","file":"morrow-facade-alder-market-garage","x":34505,"y":12520,"w":235,"street":12605,"kind":"workshop","en":"Morrow motor repair","ar":"ورشة إصلاح السيارات","zones":[["Parts storage","مستودع القطع"],["Bench work","مناضد العمل"],["Inspection lane","ممر الفحص"],["Tool cage","خزانة الأدوات"]],"inventory":[["shelf","crate","cabinet"],["bench","bench","crate"],["bench"],["crate","shelf"]],"variant":9},{"id":"morrow-fuel-kiosk","file":"morrow-facade-station","x":34825,"y":12520,"w":246,"street":12605,"kind":"store","en":"Filling station","ar":"محطة الوقود","zones":[["Rear stock","المخزون الخلفي"],["Cash room","غرفة الصندوق"],["Pump counter","شباك المضخات"],["Attendant room","غرفة العامل"]],"inventory":[["shelf","crate","crate"],["desk","cabinet"],["sideboard","bench"],["sofa","desk2"]],"variant":10},{"id":"morrow-barber","file":"morrow-facade-willow-detail-books","x":35140,"y":12520,"w":187,"street":12605,"kind":"house","en":"Barbershop","ar":"صالون الحلاقة","zones":[["Cutting chairs","كراسي الحلاقة"],["Wash room","غرفة الغسيل"],["Waiting area","صالة الانتظار"],["Towel cabinet","خزانة المناشف"]],"inventory":[["armchair","armchair"],["wash","sink","towels"],["bench","coffee"],["wardrobe","towels"]],"variant":11},{"id":"morrow-orchard","file":"morrow-facade-village-cottage-veranda","x":33385,"y":12965,"w":210,"street":13050,"kind":"cottage","en":"Orchard house","ar":"بيت البستان","zones":[["Bedroom","غرفة النوم"],["Kitchen","المطبخ"],["Mudroom","المدخل الريفي"],["Bathroom","الحمّام"]],"inventory":[["bed","nightstand","wardrobe"],["stove","sink","table"],["mudroom","bench"],["bathtub","toilet","bathsink"]],"variant":12},{"id":"morrow-school","file":"morrow-facade-alder-market-school","x":33720,"y":12965,"w":255,"street":13050,"kind":"lodge","en":"Schoolhouse","ar":"مدرسة مورو","zones":[["Classroom A","الفصل أ"],["Classroom B","الفصل ب"],["Front cloakroom","مكان المعاطف"],["Teacher office","مكتب المعلّم"]],"inventory":[["desk2","desk2","desk2"],["desk","chair","desk2"],["bench","cabinet"],["office","chair","shelf"]],"variant":13},{"id":"morrow-chapel","file":"morrow-facade-stonepass-detail-lime-south","x":34045,"y":12965,"w":179,"street":13050,"kind":"lodge","en":"Wayside chapel","ar":"كنيسة الطريق","zones":[["Vestry","غرفة الملابس"],["Sacristy","غرفة اللوازم"],["Nave","قاعة الصلاة"],["Quiet room","غرفة هادئة"]],"inventory":[["wardrobe","bench"],["cabinet","table"],["bench","bench","bench"],["chair","office"]],"variant":14},{"id":"morrow-duplex","file":"morrow-facade-willow-detail-cedar-south","x":34350,"y":12965,"w":225,"street":13050,"kind":"house","en":"Railworker duplex","ar":"بيت السكة المزدوج","zones":[["1A bedroom","غرفة نوم ١أ"],["1B bedroom","غرفة نوم ١ب"],["Shared entry","المدخل المشترك"],["1B kitchen","مطبخ ١ب"]],"inventory":[["bed","wardrobe"],["bed","desk2","nightstand"],["mudroom","sofa"],["stove","sink","sideboard"]],"variant":15},{"id":"morrow-pump","file":"morrow-facade-ashcross-kiln","x":34670,"y":12965,"w":172,"street":13050,"kind":"workshop","en":"Water-pump house","ar":"محطة ضخ المياه","zones":[["Valve room","غرفة الصمامات"],["Repair alcove","زاوية الإصلاح"],["Pump hall","قاعة المضخات"],["Water meters","غرفة العدادات"]],"inventory":[["wash","cabinet"],["bench","shelf"],["wash","crate","bench"],["desk2","cabinet"]],"variant":16}].map(a=>freeze({...a,zones:freeze(a.zones.map(freeze)),inventory:freeze(a.inventory.map(freeze))})));
const extraArt={"morrow-facade-ironworks-passenger-station":[0,0,750,464,0.6187],"morrow-facade-warehouse-field-4":[1,1,626,415,0.6629],"morrow-facade-village-cottage-timber":[62,62,297,276,0.9293],"morrow-facade-lastlight-slate":[124,70,479,459,0.9582],"morrow-facade-ashcross-smith":[72,130,504,404,0.8016],"morrow-facade-alder-market-diner":[25,121,586,427,0.7287],"morrow-facade-meridian-clinic":[106,163,581,630,1.0843],"morrow-facade-alder-market-post":[107,168,445,337,0.7573],"morrow-facade-ironworks-dispatch":[152,284,484,296,0.6116],"morrow-facade-alder-market-garage":[69,118,521,401,0.7697],"morrow-facade-station":[0,0,726,485,0.668],"morrow-facade-willow-detail-books":[78,6,435,516,1.1862],"morrow-facade-village-cottage-veranda":[50,79,322,263,0.8168],"morrow-facade-alder-market-school":[41,107,577,417,0.7227],"morrow-facade-stonepass-detail-lime-south":[70,6,433,370,0.8545],"morrow-facade-willow-detail-cedar-south":[86,5,452,382,0.8451],"morrow-facade-ashcross-kiln":[74,85,487,451,0.9261]};
const lookup=new Map(addresses.map(a=>[a.id,a]));
const address=id=>lookup.get(id);
const roads=freeze([
 [[34240,12285],[34625,12285]],
 [[33170,12285],[33170,12605],[33170,13050]],
 [[33170,12605],[35275,12605],[35275,13050],[33170,13050]],
 [[34665,12605],[34665,12370],[34625,12285],[34570,12170],[34570,11715],[33170,11715]],
].map(r=>freeze(r.map(freeze))));
const train=freeze({id:"morrow-locomotive",file:"morrow-train",x:33830,y:11888,w:286});
// Bounds describe the opaque part within each original alpha canvas.
const art=freeze({
 ...Object.fromEntries(Object.entries(extraArt).map(([k,v])=>[k,freeze(v)])),
 "morrow-home": freeze([210,78,935,1048,.94]),
 "morrow-grocery": freeze([163,18,1209,988,.79]),
 "morrow-signal": freeze([230,51,1075,930,.85]),
 "morrow-train": freeze([7,16,2192,678,.31]),
});
const greenery=freeze([
 ["deepOak",33138,11918,84,11,9],["oak",34615,11635,121,14,11],["amberOak",35040,12060,109,13,10],["goldOak",35418,12900,132,13,11],["oak",35078,13212,130,13,11],["deepOak",33830,13180,92,12,10],["goldOak",33400,13193,103,11,10],["deepOak",33680,12765,102,11,9],["whiteBush",35050,12765,61,10,9],["yellowBush",34630,12810,58,10,9],
 ["oak",33364,12073,126,14,11],["goldOak",33695,12063,112,13,11],["deepOak",34273,12084,103,13,10],
 ["whiteBush",33410,12386,51,12,9],["amberOak",33470,12790,133,15,12],["yellowBush",33872,12402,53,12,9],
 ["goldOak",34165,12545,116,14,11],["whiteBush",33424,11954,48,10,9],
].map(freeze));
const wildflowers=freeze([
 ["flowers",33345,12672,70],["flowers",33601,12663,52],["flowers",34410,12676,77],["flowers",34810,12718,80],["flowers",35066,13125,63],["flowers",34786,13136,70],["flowers",33285,13137,63],["grassA",34853,11810,97],["grassA",34651,11767,104],
 ["flowers",33463,12242,56],["flowers",33607,12237,50],["flowers",33939,12239,68],
 ["grassA",34260,12325,94],["flowers",33296,12190,75],["moss",33760,11907,78],
].map(freeze));
const stages=freeze(rooms.map(r=>r.id));
const reward=45;
function survey(raw){
 const stage=Number.isInteger(raw?.stage)?Math.max(0,Math.min(8,raw.stage)):0;
 return {stage};
}
function visit(raw,id){
 const {stage}=survey(raw),depot=stages[2];
 const changes=[
  [depot,1,"start"],
  [stages[0],2,"house"],
  [stages[1],3,"shop"],
  [depot,4,"reward"],
  ["morrow-station",5,"missing"],
  ["morrow-parcels",6,"parcel"],
  ["morrow-telegraph",7,"wire"],
  ["morrow-station",8,"resolved"],
 ];
 const next=changes[stage];
 return !next||next[0]!==id?null:{stage:next[1],event:next[2],coins:next[2]==="reward"?reward:next[2]==="resolved"?65:0};
}
window.LastShelterRailExpansion=freeze({world,town,district,path,roads,tracks,rooms,addresses,address,train,art,greenery,wildflowers,stages,reward,survey,visit});
})();
