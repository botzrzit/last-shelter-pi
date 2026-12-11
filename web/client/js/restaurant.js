(()=>{
"use strict";
const level=n=>Math.max(0,Math.min(20,Math.trunc(Number(n))||0));
const list=[
 ["bread","خبز الملجأ",1,10,{wheat:2}],["soup","شوربة الجزر والبصل",2,13,{carrot:1,onion:1,potato:1}],
 ["salad","سلطة الخيار والطماطم",3,14,{cucumber:1,tomato:1}],
 ["wrap","لفائف الخس والذرة",4,15,{lettuce:1,corn:1}],["peas","حساء البازلاء",5,16,{peas:2,carrot:1}],
 ["mash","بطاطس مهروسة بالثوم",6,17,{potato:2,garlic:1}],["bake","باذنجان مشوي",7,18,{eggplant:2,tomato:1}],
 ["pepper","فلفل محشو",8,19,{pepper:1,wheat:1,onion:1}],
 ["roast","صينية القرنبيط والملفوف",9,20,{cauliflower:1,cabbage:1,garlic:1}],
 ["berry","خبز الفراولة وبذور دوّار الشمس",10,21,{strawberry:1,sunflower:1,wheat:1}],
 ["olive","خبز بالزيتون",11,22,{olive:2,wheat:1}],["grape","فطيرة العنب",12,23,{grape:2,wheat:1}],
 ["chili","يخنة حارة",13,24,{chili:1,potato:1,tomato:1}],
 ["melon","شراب البطيخ",14,25,{watermelon:1,sugarcane:1}],
 ["pineapple","أناناس بالسكر",15,26,{pineapple:2,sugarcane:1}],
 ["banana","كعكة الموز",16,27,{banana:2,wheat:1}],
 ["coffee","قهوة الملجأ",17,28,{coffee:2,sugarcane:1}],
 ["dates","خبز التمر",18,29,{date:2,wheat:1}],
 ["saffron","حساء الذرة بالزعفران",19,30,{saffron:1,corn:2,onion:1}],
 ["feast","وليمة الملجأ",20,42,{date:1,pineapple:1,olive:1,saffron:1}]
];
const recipes=Object.freeze(list.map(([id,name,unlock,energy,ingredients])=>Object.freeze({id,name,unlock,energy,ingredients:Object.freeze(ingredients)})));
const get=id=>recipes.find(r=>r.id===id);
const count=n=>Number.isInteger(n)?Math.min(999,Math.max(0,n)):0;
function read(raw){return Object.fromEntries(recipes.map(r=>[r.id,count(raw?.[r.id])]));}
function available(recipe,produce,meals,current){
 return !!recipe&&level(current)>=recipe.unlock&&count(meals?.[recipe.id])<999
  &&Object.entries(recipe.ingredients).every(([crop,num])=>count(produce?.[crop])>=num);
}
function cook(id,produce,meals,current){
 const r=get(id);if(!available(r,produce,meals,current))return false;
 for(const [crop,num] of Object.entries(r.ingredients))produce[crop]-=num;
 meals[id]=count(meals[id])+1;
 return true;
}
function eat(id,meals,energy){
 const r=get(id);
 if(!r||!count(meals?.[id])||!(energy>=0&&energy<100))return 0;
 meals[id]--;
 return Math.min(100-energy,r.energy);
}
window.LastShelterRestaurant=Object.freeze({level,recipes,get,read,available,cook,eat});
})();
