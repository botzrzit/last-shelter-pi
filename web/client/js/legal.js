/* Versioned first-entry choice, deliberately independent of campaign saves. */
(()=>{
"use strict";
const win=window,doc=document,copy=win.LastShelterLegalCopy;
if(!copy)return;
const key="lastShelterLegalAcceptance",fallbackLangKey="lastShelterLanguage";
let view=null,acceptedHere=false,config=null;
function load(){
 try{
  const raw=JSON.parse(win.localStorage.getItem(key));
  return raw&&raw.version===copy.version&&raw.accepted===true&&Number.isFinite(raw.at)&&raw.at>0&&copy.languages.some(l=>l.id===raw.language)?raw:null;
 }catch{return null;}
}
function ready(){return acceptedHere||!!load();}
function lang(){
 try{
  return copy.code(config?.getLanguage?.()??win.ShelterI18n?.getLanguage?.()??win.localStorage.getItem(fallbackLangKey));
 }catch{return "en";}
}
function link(kind,id=lang()){
 return "legal/"+(kind==="privacy"?"privacy":"terms")+".html?lang="+encodeURIComponent(copy.code(id));
}
function el(tag,opts={}){
 const node=doc.createElement(tag);
 for(const [k,v] of Object.entries(opts)){if(k==="text")node.textContent=v;else node.setAttribute(k,v);}
 return node;
}
function active(){return !!view&&view.visible;}
function draw(id,reset=false){
 const v=view,spec=copy.entry(id),c=copy.get(id);
 v.dialog.lang=spec.id;v.dialog.dir=spec.dir;v.select.value=spec.id;
 v.title.textContent=c.title;v.intro.textContent=c.intro;v.langLabel.textContent=c.language;
 v.terms.textContent=c.termsTitle;v.terms.href=link("terms",spec.id);
 v.privacy.textContent=c.privacyTitle;v.privacy.href=link("privacy",spec.id);
 v.reject.textContent=c.decline;v.accept.textContent=c.accept;v.checkLabel.textContent=c.check;
 v.version.textContent=c.revision+" "+copy.version;
 if(reset){v.check.checked=false;v.accept.disabled=true;}
 v.notice.textContent=v.message?c[v.message]:"";v.notice.hidden=!v.message;
 v.picker?.sync();
}
function setLang(code){
 try{
  const change=config?.setLanguage??win.ShelterI18n?.setLanguage;
  if(change)change(code);else win.localStorage.setItem(fallbackLangKey,code);
 }catch{}
}
function make(){
 const dialog=el("dialog",{id:"legalGate",class:"ls-legal-gate","aria-modal":"true","aria-labelledby":"legalGateTitle","aria-describedby":"legalGateIntro","data-no-i18n":"",translate:"no"});
 const header=el("header",{class:"ls-legal-gate-head"}),brand=el("span",{class:"ls-legal-brand",text:"Last Shelter"});
 const title=el("h1",{id:"legalGateTitle"}),intro=el("p",{id:"legalGateIntro"});header.append(brand,title,intro);
 const choice=el("div",{class:"ls-legal-choice"}),langLabel=el("label",{for:"legalGateLanguage"});
 const select=el("select",{id:"legalGateLanguage",autofocus:""});
 for(const row of copy.languages){
  select.append(el("option",{value:row.id,lang:row.id,dir:row.dir,text:row.name}));
 }
 choice.append(langLabel,select);
 const documents=el("div",{class:"ls-legal-docs"}),terms=el("a",{id:"legalGateTerms",target:"_blank",rel:"noopener noreferrer"}),privacy=el("a",{id:"legalGatePrivacy",target:"_blank",rel:"noopener noreferrer"});
 documents.append(terms,privacy);
 const acknowledge=el("label",{class:"ls-legal-check"}),check=el("input",{type:"checkbox",id:"legalGateCheck"}),checkLabel=el("span");
 acknowledge.append(check,checkLabel);
 const notice=el("p",{class:"ls-legal-notice",role:"status","aria-live":"polite",hidden:""});
 const footer=el("footer",{class:"ls-legal-gate-actions"}),reject=el("button",{id:"legalGateReject",type:"button",class:"ls-legal-decline"}),
  accept=el("button",{id:"legalGateAccept",type:"button",class:"ls-legal-accept",disabled:""});
 footer.append(reject,accept);
 const version=el("small",{class:"ls-legal-version"});
 dialog.append(header,choice,documents,acknowledge,notice,footer,version);
 doc.body.append(dialog);
 const v={dialog,title,intro,langLabel,select,terms,privacy,check,checkLabel,notice,reject,accept,version,message:"",visible:false,native:false};
 check.addEventListener("change",()=>{accept.disabled=!check.checked;});
 select.addEventListener("change",()=>{
  const chosen=copy.code(select.value);v.message="";
  // The current language must be reflected before a fast acceptance; game dictionaries may arrive asynchronously.
  draw(chosen,true);setLang(chosen);
 });
 v.picker=win.LastShelterLanguageMenu?.show(select,"legal",()=>langLabel.textContent);
 if(v.picker)langLabel.setAttribute("for",v.picker.trigger.id);
 reject.addEventListener("click",()=>{v.message="declined";draw(select.value,true);});
 accept.addEventListener("click",acceptChoice);
 dialog.addEventListener("cancel",e=>e.preventDefault());
 dialog.addEventListener("close",()=>{if(!ready()&&v.visible){v.visible=false;open();}});
 dialog.addEventListener("keydown",e=>{
  e.stopPropagation();
  if(e.key==="Escape"){e.preventDefault();return;}
  if(e.key!=="Tab")return;
  const ordered=[v.picker?.trigger||v.select,v.terms,v.privacy,v.check,v.reject,...(!v.accept.disabled?[v.accept]:[])];
  const i=ordered.indexOf(doc.activeElement);
  if(i<0||(i===0&&e.shiftKey)||(i===ordered.length-1&&!e.shiftKey)){e.preventDefault();ordered[e.shiftKey?ordered.length-1:0].focus();}
 });
 dialog.addEventListener("keyup",e=>e.stopPropagation());
 return v;
}
function mask(v){
 // Native showModal takes care of layers, video/fullscreen orientation and the rest of the tree on supported browsers;
 // explicit inert state also keeps the fallback non-interactive.
 const app=doc.getElementById("app");
 if(app){v.background=app;v.oldInert=!!app.inert;v.oldHidden=app.getAttribute("aria-hidden");app.inert=true;app.setAttribute("aria-hidden","true");}
 doc.body.classList.add("ls-legal-blocked");
}
function unmask(v){
 const app=v.background;
 if(app){app.inert=v.oldInert;if(v.oldHidden===null)app.removeAttribute("aria-hidden");else app.setAttribute("aria-hidden",v.oldHidden);}
 doc.body.classList.remove("ls-legal-blocked");
}
function acceptChoice(){
 const v=view;
 if(!v?.visible||!v.check.checked||v.accept.disabled)return false;
 const language=copy.code(v.select.value),record={version:copy.version,accepted:true,language,at:Date.now()};
 try{
  win.localStorage.setItem(key,JSON.stringify(record));
  if(!load())throw new Error("Storage unavailable");
 }catch{v.message="error";draw(language);return false;}
 acceptedHere=true;
 v.visible=false;unmask(v);
 if(v.native&&typeof v.dialog.close==="function")v.dialog.close();else v.dialog.removeAttribute("open");
 v.dialog.classList.remove("ls-legal-fallback");
 doc.getElementById("continueBtn")?.focus();
 win.dispatchEvent(new CustomEvent("shelterlegalaccepted",{detail:{language,version:copy.version}}));
 return true;
}
function open(){
 if(ready()||active()||!doc.body)return false;
 view??=make();
 const v=view;v.message="";draw(lang(),true);v.visible=true;mask(v);
 if(typeof v.dialog.showModal==="function"){
  try{v.dialog.showModal();v.native=true;}catch{}
 }
 if(!v.native){v.dialog.setAttribute("open","");v.dialog.classList.add("ls-legal-fallback");}
 (v.picker?.trigger||v.select).focus();
 return true;
}
function blockOutside(e){
 if(!active()||view.dialog.contains(e.target))return;
 e.preventDefault();e.stopImmediatePropagation();
 if(e.type==="keydown"||e.type==="focusin")(view.picker?.trigger||view.select).focus();
}
function mount(opts={}){
 if(!config){
  config=opts;
  for(const event of ["pointerdown","click","keydown","keyup","focusin"])doc.addEventListener(event,blockOutside,true);
  win.addEventListener("shelterlanguagechange",()=>{
   if(active()&&lang()!==view.select.value){view.message="";draw(lang(),true);}
  });
 }
 if(!ready())open();
 return ready();
}
win.LastShelterLegal=Object.freeze({mount,ready,open,link,version:copy.version});
})();
