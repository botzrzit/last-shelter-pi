(()=>{
"use strict";
// Owner's 6 x 5 artwork sheet, left to right, top to bottom. Images are not recipes.
const names=[
 "شوربة الخضار","شوربة الفطر","حساء اليقطين","يخنة الطماطم","خضار في المقلاة","ذرة مشوية",
 "سلطة طازجة","خبز ريفي","صينية مخبوزة","أقراص الخضار","لفائف خضراء","فلفل محشو",
 "باذنجان مشوي","يخنة البقول","حساء العدس","حبوب بالفطر","حبوب بالفواكه المجففة","بطاطس محمّرة",
 "أضلاع غزال مشوية","شرائح لحم غزال","يخنة الغزال","أسياخ لحم وخضار","مشوي بالعظم","شرائح مجففة",
 "يخنة الخضار","فطيرة ريفية","فطائر مطهية بالبخار","مشاوي مع الخضار","حبوب مع اللحم","يخنة كريمية"
];
const matches=Object.freeze({
 bread:8,soup:1,salad:7,wrap:11,peas:14,bake:13,pepper:12,roast:5,
 olive:8,chili:4,saffron:3,feast:9
});
const path=index=>`assets/dishes/dish-${String(index).padStart(2,"0")}.webp`;
const tiles=Object.freeze(names.map((name,i)=>Object.freeze({name,src:path(i+1)})));
window.LastShelterRestaurantArt=Object.freeze({tiles,byRecipe:id=>Object.hasOwn(matches,id)?path(matches[id]):null});
})();
