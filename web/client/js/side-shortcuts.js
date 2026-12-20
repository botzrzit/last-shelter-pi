/* View preference only: folding never mutates player progress or game controls. */
(()=>{
"use strict";
const legacyKey="lastShelterSideShortcutsFolded";
const rails=Object.freeze({
 left:Object.freeze(["sideFarm","sideBag","sideMissions","sideMap","sideSound"]),
 right:Object.freeze(["sideWall","sideCards","sideShop","sideCrew","sideLeaderboard","sideStory"])
});
function mount({nav,button,side,items,storage,language=()=>"en"}){
 if(!nav||!button||!Object.hasOwn(rails,side))return null;
 const key=legacyKey+":"+side;
 let folded=false;try{folded=(storage?.getItem(key)??storage?.getItem(legacyKey))==="1";}catch{}
 const syncText=()=>{
  const ar=language()==="ar";
  const text=ar?(folded?"إظهار ":"إخفاء ")+(side==="left"?"أيقونات اليسار":"أيقونات اليمين")
   :(folded?"Show ":"Hide ")+side+" shortcuts";
  button.setAttribute("aria-label",text);button.title=text;
 };
 const set=(hidden,{save=true}={})=>{
  folded=hidden===true;nav.classList.toggle("is-folded-"+side,folded);
  button.setAttribute("aria-expanded",String(!folded));
  for(const item of items){
   if(folded&&item.contains?.(document.activeElement))button.focus?.();
   item.inert=folded;
   if(folded)item.setAttribute("aria-hidden","true");else item.removeAttribute("aria-hidden");
  }
  syncText();
  if(save)try{storage?.setItem(key,folded?"1":"0");}catch{}
 };
 for(const item of items)item.classList.add("side-fold-item","side-fold-"+side);
 nav.classList.add("side-fold-ready");
 button.hidden=false;button.onclick=()=>set(!folded);
 window.addEventListener("shelterlanguagechange",syncText);
 set(folded,{save:false});
 return Object.freeze({set,isFolded:()=>folded});
}
window.LastShelterSideShortcuts=Object.freeze({rails,mount});
})();
