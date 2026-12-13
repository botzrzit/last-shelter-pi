/* Time out passive HUD cards without letting live text (countdown) reopen them. */
(()=>{
"use strict";
const leases=new WeakMap();
function brief(owner,slot,key,now,ms){
 if(!owner||!key)return false;
 let entries=leases.get(owner);if(!entries){entries=new Map();leases.set(owner,entries);}
 let item=entries.get(slot);
 if(!item||item.key!==key){item={key,until:now+ms};entries.set(slot,item);}
 return now<item.until;
}
function mark(owner,element,slot,key,now,ms){
 if(!element)return false;
 const up=brief(owner,slot,key,now,ms),flag=up?"open":"closed";
 if(element.dataset&&flag!==element.dataset.quietCard)element.dataset.quietCard=flag;
 return up;
}
window.LastShelterQuietCards=Object.freeze({brief,mark});
})();
