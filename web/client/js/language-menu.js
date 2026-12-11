/* A shelter-themed, keyboard-accessible visual front end for the existing local preference. */
(()=>{
"use strict";
const d=document,states=new WeakMap();
function show(select,mode="home",getLabel=()=>"اللغة"){
 if(!select?.options?.length||states.has(select))return states.get(select)||null;
 const wrap=d.createElement("div");wrap.className="shelter-languages shelter-languages-"+mode;
 const trigger=d.createElement("button");trigger.type="button";trigger.className="shelter-language-trigger";
 trigger.id=select.id+"Trigger";trigger.setAttribute("aria-haspopup","listbox");trigger.setAttribute("aria-expanded","false");
 const icon=d.createElement("img");icon.src=(mode==="document"?"../":"")+"assets/ui/icons/languages-v39.svg";icon.alt="";icon.width=19;icon.height=19;
 const current=d.createElement("span");current.setAttribute("data-no-i18n","");
 const caret=d.createElement("span");caret.textContent="▾";caret.setAttribute("aria-hidden","true");
 trigger.append(icon,current,caret);
 const list=d.createElement("div");list.className="shelter-language-options";list.hidden=true;
 list.id=select.id+"Options";list.setAttribute("role","listbox");list.setAttribute("aria-labelledby",trigger.id);
 list.setAttribute("data-no-i18n","");trigger.setAttribute("aria-controls",list.id);
 const options=Array.from(select.options,o=>{
  const b=d.createElement("button");b.type="button";b.className="shelter-language-option";b.lang=o.lang||o.value;b.dir=o.dir||"auto";
  b.setAttribute("role","option");b.tabIndex=-1;b.textContent=o.textContent;list.append(b);
  b.onclick=()=>{select.value=o.value;select.dispatchEvent(new Event("change",{bubbles:true}));sync();close(true);};
  return {b,o};
 });
 function sync(){
  const selected=options.find(row=>row.o.value===select.value)||options[0];if(!selected)return;
  current.textContent=selected.o.textContent;current.lang=selected.o.lang;current.dir=selected.o.dir||"auto";
  trigger.setAttribute("aria-label",getLabel()+" · "+selected.o.textContent);
  for(const {b,o} of options)b.setAttribute("aria-selected",String(o===selected.o));
 }
 function open(){
  sync();list.hidden=false;trigger.setAttribute("aria-expanded","true");
  (options.find(row=>row.o.value===select.value)||options[0])?.b.focus({preventScroll:true});
 }
 function close(restore=false){
  if(list.hidden)return;
  list.hidden=true;trigger.setAttribute("aria-expanded","false");if(restore)trigger.focus({preventScroll:true});
 }
 function key(e){
  if(e.key==="Escape"&&!list.hidden){e.preventDefault();e.stopPropagation();close(true);return;}
  if(e.key==="Tab"&&!list.hidden){close(true);return;}
  if(!["ArrowDown","ArrowUp","ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  if(list.hidden){open();return;}
  const at=options.findIndex(q=>q.b===d.activeElement),isRTL=wrap.closest("[dir]")?.dir==="rtl";
  const step=e.key==="ArrowDown"?1:e.key==="ArrowUp"?-1:e.key==="ArrowRight"?(isRTL?-1:1):(isRTL?1:-1);
  const next=e.key==="Home"?0:e.key==="End"?options.length-1:(at+options.length+step)%options.length;
  options[next]?.b.focus();
 }
 trigger.onclick=()=>list.hidden?open():close(false);
 wrap.addEventListener("keydown",key);
 d.addEventListener("pointerdown",e=>{if(!wrap.contains(e.target))close(false);});
 select.addEventListener("change",sync);
 window.addEventListener("shelterlanguagechange",sync);
 wrap.append(trigger,list);select.after(wrap);select.hidden=true;
 const state={trigger,sync,close};states.set(select,state);sync();return state;
}
window.LastShelterLanguageMenu=Object.freeze({show});
})();
