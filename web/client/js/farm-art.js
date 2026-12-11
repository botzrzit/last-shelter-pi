/* One entry per distinct crop; duplicate sheets and baked labels are not runtime sprites. */
(()=>{
"use strict";
const specs=[
 ["wheat","قمح",0,3,true],["carrot","جزر",0,3,true],["potato","بطاطس",0,3,true],
 ["tomato","طماطم",1,3,true],["corn","ذرة",0,3,true],["cabbage","ملفوف",0,3],
 ["onion","بصل",2,5],["cucumber","خيار",3,5],["lettuce","خس",4,4],
 ["peas","بازلاء",5,5],["garlic","ثوم",6,5],["eggplant","باذنجان",7,5],
 ["pepper","فلفل حلو",8,5],["cauliflower","قرنبيط",9,5],["strawberry","فراولة",9,4],
 ["sunflower","دوّار الشمس",10,4],["olive","زيتون",11,4],["aloe","ألوفيرا",11,4],
 ["grape","عنب",12,4],["cotton","قطن",12,4],["chili","فلفل حار",13,4],
 ["watermelon","بطيخ",14,4],["sugarcane","قصب السكر",14,4],["pineapple","أناناس",15,4],
 ["banana","موز",16,4],["coffee","بنّ",17,4],["date","تمر",18,4],["saffron","زعفران",19,4]
];
window.LastShelterFarmArt=Object.freeze({crops:Object.freeze(specs.map(([id,name,unlock,n,harvest])=>
 Object.freeze({id,name,unlock,stages:Object.freeze(Array.from({length:n},(_,i)=>i+1)),harvest:!!harvest})))});
})();
