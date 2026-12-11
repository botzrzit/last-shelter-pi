/* Display names only. Stable role IDs still own saves, actions and artwork. */
(()=>{
"use strict";
const ids=Object.freeze(["builder","gardener","medic","scout","guard"]);
const rows=Object.freeze({
 ar:["سامر","ليان","ندى","يونس","كريمة"],
 en:["Ethan","Lily","Maya","Noah","Grace"],
 fr:["Hugo","Chloé","Camille","Lucas","Léa"],
 es:["Mateo","Lucía","Elena","Diego","Valeria"],
 pt:["Tiago","Inês","Beatriz","Rafael","Sofia"],
 de:["Lukas","Hanna","Clara","Felix","Lena"],
 it:["Marco","Giulia","Chiara","Davide","Sofia"],
 ru:["Иван","Анна","Вера","Максим","Нина"],
 tr:["Emre","Elif","Zeynep","Kerem","Aslı"],
 id:["Raka","Sari","Ayu","Dimas","Dewi"],
 vi:["Minh","Mai","Linh","Nam","Thảo"],
 th:["นนท์","มะลิ","พลอย","ภูมิ","ฟ้า"],
 hi:["अर्जुन","मीरा","काव्या","रोहन","अनन्या"],
 bn:["আরিফ","মিতা","নীরা","সায়ন","রূপা"],
 ja:["蓮","葵","美咲","湊","凛"],
 ko:["민준","서연","지우","도윤","하린"],
 zh:["陈明","林晓","苏宁","周远","叶岚"],
 sw:["Amani","Neema","Zawadi","Baraka","Rehema"],
 nl:["Daan","Eva","Sanne","Bram","Noor"],
 pl:["Adam","Zosia","Julia","Marek","Alicja"]
});
const scoutSource=Object.freeze(["جنّد يونس أولًا لفتح رحلات المؤن.","جنّد يونس الكشّاف لفتح رحلات المؤن."]);
const scoutHints=Object.freeze({
 en:"Recruit {name} to unlock supply runs.",
 fr:"Recrutez {name} pour débloquer les expéditions de ravitaillement.",
 es:"Recluta a {name} para desbloquear las expediciones de suministros.",
 pt:"Recrute {name} para desbloquear as expedições de suprimentos.",
 de:"Rekrutiere {name}, um Versorgungsexpeditionen freizuschalten.",
 it:"Recluta {name} per sbloccare le spedizioni di rifornimento.",
 ru:"Чтобы открыть вылазки за припасами, наймите разведчика Максима.",
 tr:"İkmal seferlerinin kilidini açmak için Kerem’i ekibe al.",
 id:"Rekrut {name} untuk membuka ekspedisi perbekalan.",
 vi:"Tuyển mộ {name} để mở khóa các chuyến tìm tiếp tế.",
 th:"รับ {name} เข้าทีมเพื่อปลดล็อกภารกิจหาเสบียง",
 hi:"रसद अभियान खोलने के लिए {name} को भर्ती करें।",
 bn:"রসদ অভিযান চালু করতে {name}কে দলে নিন।",
 ja:"{name}を仲間にして、物資調達の遠征を解放しよう。",
 ko:"{name}을 영입해 보급 원정을 잠금 해제하세요.",
 zh:"招募{name}以解锁补给远征。",
 sw:"Mwajiri {name} ili kufungua safari za kutafuta vifaa.",
 nl:"Rekruteer {name} om bevoorradingsmissies vrij te spelen.",
 pl:"Zwerbuj Marka, aby odblokować wyprawy po zapasy."
});
function name(id,lang="en"){
 const i=ids.indexOf(id);
 return i<0?null:(Object.hasOwn(rows,lang)?rows[lang]:rows.en)[i];
}
function translate(source,lang="en"){
 if(lang==="ar")return null;
 const i=rows.ar.indexOf(source);
 if(i>=0)return name(ids[i],lang);
 if(!scoutSource.includes(source))return null;
 const template=Object.hasOwn(scoutHints,lang)?scoutHints[lang]:scoutHints.en;
 return template.replace("{name}",name("scout",lang));
}
window.LastShelterCrewNames=Object.freeze({ids,name,translate,isNameSource:source=>rows.ar.includes(source)});
})();
