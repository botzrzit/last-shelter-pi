/* Language-aware rendering of the standalone documents; English remains usable without scripting. */
(()=>{
"use strict";
const c=window.LastShelterLegalCopy,doc=document,d=doc.getElementById("legalDocument");
if(!c||!d)return;
const query=new URLSearchParams(window.location.search);
let preferred=query.get("lang");
if(!preferred){try{preferred=window.localStorage.getItem("lastShelterLanguage");}catch{}}
const selection=doc.getElementById("legalPageLang");
function markup(tag,text){
 const n=doc.createElement(tag);n.textContent=text;return n;
}
for(const entry of c.languages){
 const item=markup("option",entry.name);item.value=entry.id;item.lang=entry.id;item.dir=entry.dir;selection.append(item);
}
function render(id){
 const data=c.get(id),entry=c.entry(id),kind=d.dataset.kind==="privacy"?"privacy":"terms";
 const other=kind==="privacy"?"terms":"privacy";
 doc.documentElement.lang=entry.id;doc.documentElement.dir=entry.dir;selection.value=entry.id;
 doc.title=(kind==="terms"?data.termsTitle:data.privacyTitle)+" · Last Shelter";
 doc.getElementById("legalPageTitle").textContent=kind==="terms"?data.termsTitle:data.privacyTitle;
 doc.getElementById("legalPageLangLabel").textContent=data.language;
 doc.getElementById("legalPageVersion").textContent=data.revision+" "+c.version+" · "+data.date+": "+c.updated;
 const back=doc.getElementById("legalPageBack");back.textContent=data.back;
 const cross=doc.getElementById("legalPageOther");
 cross.textContent=other==="terms"?data.termsTitle:data.privacyTitle;cross.href=other+".html?lang="+encodeURIComponent(entry.id);
 const external=doc.getElementById("legalPageHosting");external.textContent=data.platform;external.href=c.hostingPrivacy;
 const blocks=data[kind].map(([title,body])=>{
  const section=doc.createElement("section");section.append(markup("h2",title),markup("p",body));return section;
 });
 d.replaceChildren(...blocks);
}
render(preferred);
doc.getElementById("legalPageSettings").hidden=false;
selection.addEventListener("change",()=>{
 const id=c.code(selection.value);
 render(id);
 try{const url=new URL(window.location.href);url.searchParams.set("lang",id);window.history.replaceState(null,"",url);}catch{}
});
const enhanced=window.LastShelterLanguageMenu?.show(selection,"document",()=>doc.getElementById("legalPageLangLabel").textContent);
if(enhanced)doc.getElementById("legalPageLangLabel").setAttribute("for",enhanced.trigger.id);
})();
