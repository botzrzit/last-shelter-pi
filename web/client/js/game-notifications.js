(() => {
"use strict";
const smallScreen="(orientation: landscape) and (max-height: 340px), (orientation: portrait) and (max-width: 340px)";
function create(host,{doc=host.ownerDocument,media=window.matchMedia?.(smallScreen),later=setTimeout,cancel=clearTimeout,quiet=false}={}){
 const pending=[],active=[];
 const limit=()=>quiet||media?.matches?1:2;
 function trim(){
  // Stale pickup confirmations may be dropped in a burst; preserve urgent alerts.
  while(pending.length>(quiet?4:8)){
   const oldestRoutine=pending.findIndex(n=>!n.urgent);
   pending.splice(Math.max(0,oldestRoutine),1);
  }
 }
 function remove(n){
  active.splice(active.indexOf(n),1);
  cancel(n.timer);
  n.card.remove();
 }
 function display(){
  while(pending.length&&active.length<limit()){
   const n=pending.shift(),card=doc.createElement("div");
   card.className=n.urgent?"game-notice game-notice-urgent":"game-notice";
   card.dir="auto";card.textContent=n.text;
   n.card=card;active.push(n);host.appendChild(card);
   // More time to read long, localized warnings. Repeated input won't renew it.
   const wait=quiet&&!n.urgent?Math.min(3500,Math.max(1600,980+n.text.length*22)):Math.min(5400,Math.max(2600,1690+n.text.length*34));
   n.timer=later(()=>{remove(n);display();},wait);
  }
 }
 function park(n){
  remove(n);
  const firstRoutine=pending.findIndex(m=>!m.urgent);
  pending.splice(firstRoutine<0?pending.length:firstRoutine,0,n);
 }
 function reflow(){
  while(active.length>limit())park(active.findLast(n=>!n.urgent)||active.at(-1));
  display();trim();
 }
 function push(msg,{urgent=false}={}){
  const text=String(msg??"").trim();
  if(!text)return false;
  const shown=active.find(n=>n.text===text),waiting=pending.findIndex(n=>n.text===text);
  if(shown){
   if(urgent&&!shown.urgent){shown.urgent=true;shown.card.classList.add("game-notice-urgent");}
   return false;
  }
  if(waiting!==-1){
   if(!urgent||pending[waiting].urgent)return false;
   pending.splice(waiting,1);
  }
  const n={text,urgent};
  if(urgent){
   const routine=pending.findIndex(m=>!m.urgent);
   pending.splice(routine<0?pending.length:routine,0,n);
   const routineShown=active.findLast(m=>!m.urgent);
   if(active.length>=limit()&&routineShown)park(routineShown);
  }else pending.push(n);
  display();trim();return true;
 }
 function clear(){
  pending.length=0;
  for(const n of [...active])remove(n);
 }
 media?.addEventListener?.("change",reflow);
 return {push,clear};
}
window.LastShelterNotices=Object.freeze({create});
})();
