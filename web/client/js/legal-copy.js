(()=>{
"use strict";
const version=3,updated="2026-12-11",hostingPrivacy="https://minepi.com/privacy/";
const languages=Object.freeze([{id:"ar",name:"العربية",dir:"rtl"},{id:"en",name:"English",dir:"ltr"}].map(Object.freeze));
const code=id=>id==="ar"?"ar":"en";
const entry=id=>languages.find(l=>l.id===code(id));
const ui={ar:["قبل أن تلعب","اقرأ الوثيقتين، ثم وافق للمتابعة إلى الملاذ الأخير بحساب Pi.","اللغة","شروط الاستخدام","إشعار الخصوصية","عدم الدخول","أوافق وأتابع","أوافق على شروط الاستخدام، وأقرّ بأنني قرأت إشعار الخصوصية.","لم توافق بعد. لا يزال بإمكانك قراءة الوثيقتين أو مراجعة اختيارك هنا.","العودة إلى الملاذ الأخير","تعذّر حفظ اختيارك. فعّل تخزين الموقع وأعد المحاولة.","سياسة خصوصية Pi Network","الإصدار","آخر تحديث"],en:["Before you play","Read both documents, then accept to continue to Last Shelter with your Pi account.","Language","Terms of use","Privacy notice","Do not enter","Accept and continue","I agree to the Terms of use and acknowledge that I have read the Privacy notice.","You have not agreed. You can still read the documents or review your choice here.","Back to Last Shelter","Your choice could not be saved. Allow site storage and retry.","Pi Network Privacy Policy","Version","Last updated"]};
const terms={
 ar:[["اللعب","يُفتح اللعب بعد تسجيل الدخول بحساب Pi. القتال والأسلحة داخل اللعبة خيالية."],
 ["المشتريات","الشراء اختياري. يعرض المتجر سعر الحزمة بعملة Pi قبل موافقة اللاعب في Pi Wallet. عملات الملجأ والعناصر الرقمية داخل اللعبة ليست عملة Pi ولا يمكن سحبها أو استردادها نقدًا."],
 ["التقدّم والمساعدة","يتزامن الحفظ مع حساب Pi. لمشكلة في حفظك أو في تسليم شراء مؤكّد، راسل novaplayinc@gmail.com. لا ترسل كلمة المرور أو عبارة المحفظة. لا تنتقص هذه الشروط من حقوقك القانونية."]],
 en:[["Play","A verified Pi account is required to play. Combat and weapons in the game are fictional."],
 ["Purchases","Purchases are optional. The shop displays the price in Pi before you confirm in Pi Wallet. Shelter Coins and digital game items are not Pi and cannot be withdrawn or redeemed for cash."],
 ["Progress and help","Progress syncs with your Pi account. For a save issue or a confirmed purchase that was not delivered, contact novaplayinc@gmail.com. Never send your password or wallet passphrase. These terms do not limit rights that cannot legally be waived."]]
};
const privacy={
 ar:[["الدخول","نتحقق من حساب Pi عبر خوادم Pi Network ونستخدم اسم حساب Pi ومعرّفًا خاصًا بالتطبيق لإنشاء الجلسة. لا نطلب عبارة المحفظة."],
 ["الحفظ والتصنيف","تُحفظ الإعدادات والتقدّم محليًا، وتتزامن نسخة مشفّرة من التقدّم مع خوادمنا لدى Neon. التصنيف اختياري ويعرض اسمًا مستعارًا وإحصائيات اللعب."],
 ["الدفع والتواصل","عند الشراء نستخدم معرّف الطلب والمعاملة وتفاصيل الحزمة للتحقق والتسليم وحل المشكلات. تُعالج الموافقة في Pi Wallet. لطلبات الخصوصية أو حذف التقدّم، راسل novaplayinc@gmail.com؛ قد نحتاج للاحتفاظ بسجلات الشراء التي تلزمنا بها القوانين."]],
 en:[["Sign-in","We verify your Pi account with Pi Network, using your username and an app-specific identifier to create a session. We do not ask for your wallet passphrase."],
 ["Saves and rankings","Your settings and progress are stored locally. An encrypted progress backup syncs to our Neon-hosted servers. Rankings are optional and display an alias and gameplay statistics."],
 ["Payments and contact","For purchases, we use the order and transaction identifiers and package details to verify, deliver, and troubleshoot the purchase. Approval takes place in Pi Wallet. For privacy or save deletion requests, contact novaplayinc@gmail.com; some purchase records may have to be retained by law."]]
};
function get(id){
 const lang=code(id);
 const [title,intro,language,termsTitle,privacyTitle,decline,accept,check,declined,back,error,platform,revision,date]=ui[lang];
 return {title,intro,language,termsTitle,privacyTitle,decline,accept,check,declined,back,error,platform,revision,date,terms:terms[lang],privacy:privacy[lang]};
}
window.LastShelterLegalCopy=Object.freeze({version,updated,hostingPrivacy,languages,get,entry,code});
})();
