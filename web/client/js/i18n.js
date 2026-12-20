/* Browser-local text catalogs. The original Arabic remains the immutable source. */
(()=>{
"use strict";
const doc=document, win=window, key="lastShelterLanguage", release="200";
const languages=Object.freeze([
 ["en","English"],["ar","العربية","rtl"],["fr","Français"],["es","Español"],["pt","Português"],
 ["de","Deutsch"],["it","Italiano"],["ru","Русский"],["tr","Türkçe"],["id","Bahasa Indonesia"],
 ["vi","Tiếng Việt"],["th","ไทย"],["hi","हिन्दी"],["bn","বাংলা"],["ja","日本語"],["ko","한국어"],
 ["zh","简体中文"],["sw","Kiswahili"],["nl","Nederlands"],["pl","Polski"]
].map(([id,name,dir="ltr"])=>Object.freeze({id,name,dir})));
const supported=new Map(languages.map(l=>[l.id,l]));
const read=()=>{try{return win.localStorage.getItem(key)}catch{return null}};
let lang=supported.has(read())?read():"en", dictionary={},matcher=null,serial=0, observer=null;
let memo=new Map();
const arabic=/\p{Script=Arabic}/u,letter="[\\p{L}\\p{M}]";
const attributes=["aria-label","title","alt","placeholder","aria-valuetext"];
const enFiles=["en-game-a","en-game-b","en-modules","en-basics","en-crew-panel","en-crew-store","en-map-v38","en-tower-v38","en-missions-v39","en-supply-v39","en-language-v39","en-fire-v39","en-hunt-v45","en-vehicle-v48","en-story-trails","en-field-guide","en-first-run-guide","en-reconstruction","en-survivor-skills","en-fort-market","en-cloud-recovery","en-workshop","en-protagonist","en-pi-login","en-shelter-leaderboard","en-photo-studio","en-soundscape"];
const sourceRecords=new WeakMap();
const attrRecords=new WeakMap();
const exclude="script,style,code,[data-no-i18n],:not(html)[translate=no]";
const original=el=>el&&!(el.nodeType===1?el:el.parentElement)?.closest(exclude);
const setDir=()=>{
 const conf=supported.get(lang);
 doc.documentElement.lang=lang;doc.documentElement.dir=conf.dir;
};
setDir();
const digits={"٠":"0","١":"1","٢":"2","٣":"3","٤":"4","٥":"5","٦":"6","٧":"7","٨":"8","٩":"9"};
function translate(raw){
 if(lang==="ar"||typeof raw!=="string"||!arabic.test(raw))return raw;
 if(memo.has(raw))return memo.get(raw);
 const trimmed=raw.trim().replace(/\s+/g," ");
 let value=win.LastShelterCrewNames?.translate(trimmed,lang)??dictionary[trimmed];
 if(value==null){
  value=trimmed;
  if(matcher) value=value.replace(matcher,p=>win.LastShelterCrewNames?.translate(p,lang)??dictionary[p]??p);
 }
 value=value.replace(/[٠-٩]/g,d=>digits[d]).replace(/،/g,",").replace(/؟/g,"?").replace(/؛/g,";").replace(/٪/g,"%").replace(/٫/g,".");
 const left=raw.match(/^\s*/)[0],right=raw.match(/\s*$/)[0],out=left+value+right;
 if(memo.size>2000)memo.clear();
 memo.set(raw,out);
 return out;
}
function translateText(node){
 if(!original(node))return;
 const current=node.data,last=sourceRecords.get(node);
 const raw=last&&last.output===current?last.raw:current;
 if(!arabic.test(raw))return;
 const output=translate(raw);
 sourceRecords.set(node,{raw,output});
 if(output!==current)node.data=output;
}
function translateAttributes(el){
 if(!original(el))return;
 let state=attrRecords.get(el);
 for(const name of attributes){
  const current=el.getAttribute(name);
  if(current===null){if(state)delete state[name];continue;}
  const last=state?.[name],raw=last&&last.output===current?last.raw:current;
  if(!arabic.test(raw)){if(state)delete state[name];continue;}
  const output=translate(raw);
  if(!state){state={};attrRecords.set(el,state);}
  state[name]={raw,output};
  if(output!==current)el.setAttribute(name,output);
 }
}
function render(root=doc.documentElement){
 if(!root)return;
 if(root.nodeType===3){translateText(root);return;}
 if(root.nodeType!==1||!original(root))return;
 translateAttributes(root);
 for(const el of root.querySelectorAll("[aria-label],[title],[alt],[placeholder],[aria-valuetext]"))translateAttributes(el);
 const scan=doc.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 for(let n=scan.nextNode();n;n=scan.nextNode())translateText(n);
}
function watch(){
 if(observer)return;
 observer=new MutationObserver(changes=>{
  const added=new Set(),asText=new Set(),asAttr=new Set();
  for(const m of changes){
   if(m.type==="childList")for(const n of m.addedNodes)added.add(n);
   else if(m.type==="attributes")asAttr.add(m.target);
   else if(m.type==="characterData")asText.add(m.target);
  }
  for(const n of added)if(n.isConnected)render(n);
  for(const n of asText)if(n.isConnected)translateText(n);
  for(const node of asAttr)if(node.isConnected)translateAttributes(node);
 });
 observer.observe(doc.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attributes});
}
const filePromises=new Map();
function file(id){
 if(!filePromises.has(id))filePromises.set(id,fetch("i18n/"+id+".json?v="+release,{credentials:"same-origin"}).then(r=>{
  if(!r.ok)throw Error("Missing game translation "+id);
  return r.json();
 }).catch(()=>{filePromises.delete(id);return {};}));
 return filePromises.get(id);
}
function install(data){
 dictionary=Object.assign(Object.create(null),...data);
 const keys=Object.keys(dictionary).filter(k=>(k.length>=2||k==="ث"||k==="و")&&arabic.test(k)&&!win.LastShelterCrewNames?.isNameSource(k)).sort((a,b)=>b.length-a.length);
 const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
 // Do not translate a short label as the prefix of a longer Arabic word.
 matcher=keys.length?new RegExp("(?<!"+letter+")(?:"+keys.map(esc).join("|")+")(?!"+letter+")","gu"):null;
 memo.clear();doc.title=translate("الملاذ الأخير");render();
}
async function setLanguage(code){
 if(!supported.has(code))return false;
 lang=code;
 try{win.localStorage.setItem(key,code)}catch{}
 setDir();
 const id=++serial;
 if(code==="ar"){install([]);}
 else{
  const data=await Promise.all([...enFiles.map(file),...(code==="en"?[]:[file(code)])]);
  if(id!==serial)return false;
  install(data);
 }
 win.dispatchEvent(new CustomEvent("shelterlanguagechange",{detail:{language:code}}));
 return true;
}
function picker(select){
 if(!select)return;
 select.replaceChildren(...languages.map(l=>{
  const option=doc.createElement("option");
  option.value=l.id;option.textContent=l.name;option.lang=l.id;option.dir=l.dir;
  return option;
 }));
 select.value=lang;
 select.addEventListener("change",()=>setLanguage(select.value));
 win.addEventListener("shelterlanguagechange",()=>{if(select.isConnected)select.value=lang;});
 return select;
}
function mount(){
 watch();
 const select=picker(doc.getElementById("gameLanguage"));
 const enhanced=win.LastShelterLanguageMenu?.show(select||null,"home",()=>translate("اللغة"));
 if(enhanced)doc.querySelector('label[for="gameLanguage"]')?.setAttribute("for",enhanced.trigger.id);
 const legalLinks=()=>{
  for(const a of doc.querySelectorAll("[data-game-legal]"))a.href="legal/"+a.dataset.gameLegal+".html?lang="+lang;
  const preview=doc.getElementById("homeFirePreview");if(preview)preview.href="crew-fire-preview.html?lang="+lang;
 };
 win.addEventListener("shelterlanguagechange",legalLinks);
 legalLinks();
 setLanguage(lang);
}
win.ShelterI18n=Object.freeze({languages,getLanguage:()=>lang,setLanguage,tr:translate,picker,mount,render});
})();
