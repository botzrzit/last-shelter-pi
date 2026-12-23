import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
const root=new URL("../web/client/",import.meta.url);
const read=p=>fs.readFileSync(new URL(p,root),"utf8");
const locale=read("js/i18n.js");
const files=JSON.parse(locale.match(/const enFiles=(\[.*?\]);/)[1]);
const languages=[...locale.matchAll(/\["([a-z]{2})","[^"]+"(?:,"rtl")?\]/g)].map(m=>m[1]);
const dictionary=Object.assign({},...files.map(f=>JSON.parse(read("i18n/"+f+".json"))));
test("English icon guide maps the Attack label",()=>{
 for(const [key,value] of Object.entries({"الهجوم":"Attack","البناء":"Build","العلاج":"Heal","الحفظ المحلي":"Local Save","بطاقات اللعب":"Game Cards","الأسلحة المتوفرة":"Available Weapons"}))assert.equal(dictionary[key],value);
 assert.match(read("js/first-run-guide.js"),/"attack\.svg","الهجوم"/);
});
test("Every shipped non-Arabic language has every English catalog key",()=>{
 for(const code of languages.filter(s=>s!=="en"&&s!=="ar")){
  const translated=JSON.parse(read("i18n/"+code+".json"));
  assert.equal(Object.keys(dictionary).filter(k=>typeof translated[k]!=="string"||!translated[k].trim()).length,0,code);
 }
});
test("Every catalog uses the versioned cached asset path",()=>{
 const rev=locale.match(/release="(\d+)"/)[1];
 const manifest=new Set(JSON.parse(read("assets/pi-entry-files-v"+rev+".json")));
 assert.ok(manifest.has("js/i18n.js?v="+rev));
 for (const f of [...files,...languages.filter(s=>s!=="en"&&s!=="ar")]) assert.ok(manifest.has("i18n/"+f+".json?v="+rev),f);
});
