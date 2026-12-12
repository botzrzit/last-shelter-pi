(()=>{
"use strict";
const version=3,updated="2026-12-12",hostingPrivacy="https://minepi.com/privacy/";
const languages=Object.freeze([{id:"ar",name:"العربية",dir:"rtl"},{id:"en",name:"English",dir:"ltr"}].map(Object.freeze));
const code=id=>id==="ar"?"ar":"en";
const entry=id=>languages.find(l=>l.id===code(id));
const ui={ar:["قبل أن تلعب","اقرأ الوثيقتين، ثم وافق للمتابعة إلى الملاذ الأخير بحساب Pi.","اللغة","شروط الاستخدام","إشعار الخصوصية","عدم الدخول","أوافق وأتابع","أوافق على شروط الاستخدام، وأقرّ بأنني قرأت إشعار الخصوصية.","لم توافق بعد. لا يزال بإمكانك قراءة الوثيقتين أو مراجعة اختيارك هنا.","العودة إلى الملاذ الأخير","تعذّر حفظ اختيارك. فعّل تخزين الموقع وأعد المحاولة.","سياسة خصوصية Pi Network","الإصدار","آخر تحديث"],en:["Before you play","Read both documents, then accept to continue to Last Shelter with your Pi account.","Language","Terms of use","Privacy notice","Do not enter","Accept and continue","I agree to the Terms of use and acknowledge that I have read the Privacy notice.","You have not agreed. You can still read the documents or review your choice here.","Back to Last Shelter","Your choice could not be saved. Allow site storage and retry.","Pi Network Privacy Policy","Version","Last updated"]};
const terms={
 "ar": [
  [
   "نطاق الشروط",
   "تسري هذه الشروط على نسخة Last Shelter لمتصفح Pi Browser التي تديرها NovaPlay. يتطلب اللعب حساب Pi متحققًا منه. القتال في اللعبة خيالي."
  ],
  [
   "اللعب النزيه",
   "يمكنك اللعب للاستخدام الشخصي. لا تدخل إلى حساب لاعب آخر أو حفظه دون إذنه، ولا تتلاعب بالتصنيف أو تسيء استخدام الدفع والتسليم أو تعطل اللعبة. لا تتأثر التراخيص المنفصلة التي تسري على أي كود أو أصول."
  ],
  [
   "المتجر والدفع على Pi Mainnet",
   "الشراء اختياري. يعرض المتجر الحزمة وسعرها بعملة Pi، واختيارها يفتح شاشة الدفع. أنت تقرر الموافقة على الدفعة الحقيقية في Pi Wallet. تُسلَّم الحزمة لحساب اللعبة الذي اشترى بعد تحقق الخادم. لا تُمنح عناصر عند رفض الدفعة أو عدم تأكيدها."
  ],
  [
   "العناصر داخل اللعبة",
   "عملات الملجأ والعناصر الأخرى للاستخدام في اللعبة فقط. ليست عملة Pi ولا يمكن سحبها إلى المحفظة أو استبدالها بالنقد."
  ],
  [
   "مشكلات الشراء والاسترداد",
   "إذا لم تستلم شراءً مؤكدًا أو تكرر الدفع أو أردت طلب استرداد، راسل novaplayinc@gmail.com باسم الحزمة ومعرّف المعاملة إن توفر. لا ترسل عبارة المحفظة أو مفتاحها الخاص. لا يمكن عكس التحويل المؤكد على الشبكة مباشرةً، وهذا لا يحد من حقك في استرداد أو تعويض يكفله القانون."
  ],
  [
   "التقدّم وتوفّر اللعبة",
   "يمكن حفظ التقدّم في المتصفح ومزامنته مع حساب Pi. تحقّق من حالة المزامنة قبل مسح بيانات المتصفح أو تغيير الجهاز. قد تتوقف اللعبة أو خدماتها مؤقتًا. قد نحدّث الميزات أو نقيّد الوصول عند الإساءة أو لاعتبارات أمنية وفق القانون."
  ],
  [
   "حقوقك والتواصل",
   "لا تُسقط هذه الشروط حقوق المستهلك الإلزامية. راسل NovaPlay عبر novaplayinc@gmail.com لأي سؤال. اقرأ سياسة الخصوصية لمعرفة كيفية معالجة بيانات اللعبة."
  ]
 ],
 "en": [
  [
   "About these terms",
   "These terms apply to the Pi Browser edition of Last Shelter, operated by NovaPlay. A verified Pi account is needed to play. The game depicts fictional combat."
  ],
  [
   "Playing fairly",
   "You may play for personal use. Do not access another player's account or save without permission, manipulate rankings, abuse payment or delivery flows, or interfere with the game. Any separate license that applies to code or assets is unaffected."
  ],
  [
   "Store and Pi Mainnet payments",
   "Purchases are optional. The shop shows the package and its price in Pi; choosing a package opens the Pi payment flow. You decide whether to approve the real Pi Mainnet payment in Pi Wallet. We deliver the package to the purchasing game account after server verification. Declined or unconfirmed payments do not grant items."
  ],
  [
   "In-game items",
   "Shelter Coins and other in-game items are for use within the game. They are not Pi, cannot be withdrawn to a wallet, and cannot be exchanged for cash."
  ],
  [
   "Purchase problems and refunds",
   "If a confirmed payment was not delivered, was duplicated, or you are requesting a refund, contact novaplayinc@gmail.com with the package and transaction ID if available. Do not send a wallet passphrase or private key. A confirmed blockchain transfer cannot be reversed in place; that does not limit any refund or other remedy you are entitled to under applicable law."
  ],
  [
   "Progress and availability",
   "Progress can be stored in your browser and synced to your Pi account. Check your sync status before clearing browser data or switching devices. The game and its services may occasionally be unavailable. We may update game features or restrict access for abuse or security reasons, subject to applicable law."
  ],
  [
   "Your rights and questions",
   "These terms do not waive mandatory consumer rights. Contact NovaPlay at novaplayinc@gmail.com with questions. See the Privacy Policy for how we handle game data."
  ]
 ]
};
const privacy={
 "ar": [
  [
   "من نحن",
   "تدير NovaPlay نسخة Last Shelter لمتصفح Pi Browser وتعالج المعلومات المستخدمة فيها. للتواصل: novaplayinc@gmail.com. لا يشمل هذا الإشعار نسخة أندرويد المنفصلة أو المعاينات الخاصة."
  ],
  [
   "تسجيل الدخول بحساب Pi",
   "نستخدم اسم مستخدم Pi ومعرّف الحساب الخاص بالتطبيق للتحقق من حسابك عبر Pi Network وبدء الجلسة وربط تقدّمك ومشترياتك بحسابك. تسجيل الدخول مطلوب للعب. لا نطلب كلمة مرور Pi أو عبارة استرداد المحفظة."
  ],
  [
   "التقدّم والتخزين في المتصفح",
   "يحفظ المتصفح تقدّمك وإعداداتك واختيارك بشأن الشروط، وقد يخزّن ملفات اللعبة مؤقتًا. تتزامن نسخة مشفّرة من التقدّم مع خوادمنا لدى Neon لاستعادتها بالحساب نفسه. قد يؤدي مسح بيانات المتصفح إلى فقدان الإعدادات المحلية والتقدّم الذي لم يتزامن."
  ],
  [
   "لوحة التصنيف الاختيارية",
   "عند الاشتراك، يستطيع اللاعبون الآخرون رؤية اسم مستعار تولّده اللعبة وترتيبك ومستواك وعدد الزومبي المهزومين ورصيد عملات الملجأ. لا يظهر اسم مستخدم Pi أو عنوان المحفظة في اللوحة. يمكنك الانسحاب من داخل اللعبة."
  ],
  [
   "المشتريات الاختيارية",
   "عند شراء حزمة رقمية على Pi Mainnet، توافق على الدفع في Pi Wallet. نستخدم مرجع حسابك في اللعبة والحزمة والسعر ومعرّفات الطلب والدفع والمعاملة وحالتها للتحقق والتسليم ومنع التسليم المكرر وحل المشكلات. تُسجَّل المعاملات المؤكدة على شبكة Pi ولا تُمحى بحذف بيانات اللعبة."
  ],
  [
   "الخدمات والدعم",
   "توفّر Pi Network تسجيل الدخول والدفع، وتستضيف Cloudflare اللعبة، وتستضيف Neon خدمات الخادم. يعالج هؤلاء المعلومات اللازمة لأداء أدوارهم. إذا راسلتنا نستخدم بريدك وما ترسله للرد. قد تتم معالجة بيانات الاستضافة والدعم خارج بلدك."
  ],
  [
   "الاحتفاظ بالبيانات وطلبات الخصوصية",
   "نحتفظ بالسجلات حسب الحاجة لتوفير الحفظ والتصنيف والمشتريات والدعم وللوفاء بالتزاماتنا القانونية أو حل النزاعات. للنفاذ إلى بياناتك أو تصحيحها أو حذفها أو ممارسة الحقوق المتاحة لك، راسل novaplayinc@gmail.com. قد نتحقق من هويتك. قد يؤدي حذف الحفظ السحابي إلى فقدان التقدّم نهائيًا، وقد نضطر للاحتفاظ ببعض سجلات الشراء. لا ترسل كلمات المرور أو عبارات الاسترداد أو المفاتيح الخاصة."
  ],
  [
   "التحديثات",
   "نحدّث التاريخ على هذه الصفحة عند تعديل السياسة."
  ]
 ],
 "en": [
  [
   "Who we are",
   "NovaPlay operates the Pi Browser edition of Last Shelter and handles information used by this edition. Contact us at novaplayinc@gmail.com. This policy does not cover the separate Android edition or private previews."
  ],
  [
   "Pi sign-in",
   "We use your Pi username and an app-specific account identifier to verify your Pi account with Pi Network, start your session, and link your progress and purchases to your account. Pi sign-in is required to play. We do not ask for your Pi password or wallet passphrase."
  ],
  [
   "Progress and browser storage",
   "Your browser stores game progress, preferences, and your choice about the terms. It can also cache game files. An encrypted copy of your progress syncs to our Neon-hosted servers so you can restore it using the same Pi account. Clearing browser storage can remove local settings and any progress that has not synced."
  ],
  [
   "Optional leaderboard",
   "If you opt in, other players can see a generated alias, your rank, level, zombie defeats, and Shelter Coins count. The leaderboard does not show your Pi username or wallet address. You can leave the leaderboard in the game."
  ],
  [
   "Optional purchases",
   "When you buy a digital package on Pi Mainnet, payment approval happens in Pi Wallet. We use your app account reference, package and price, order and payment identifiers, transaction ID, and payment status to verify payment, deliver the package, avoid duplicate delivery, and resolve problems. Confirmed blockchain transaction information is recorded on the Pi blockchain and cannot be erased by deleting your game data."
  ],
  [
   "Services and support",
   "Pi Network provides sign-in and payment services. Cloudflare hosts the game, and Neon hosts game backend services. These providers process information needed to perform their roles. If you contact us, we use your email and information you send to respond. Hosting and support may involve processing outside your country."
  ],
  [
   "Retention and privacy requests",
   "We keep records as needed to provide saves, rankings, purchases and support, and to meet legal obligations or resolve disputes. Email novaplayinc@gmail.com to request access, correction, deletion, or to exercise other rights available under applicable law. We may verify the request belongs to you. Deleting a cloud save can permanently remove progress, and we may need to retain certain purchase records. Do not send us passwords, wallet passphrases, or private keys."
  ],
  [
   "Changes",
   "We update the date on this page when the policy changes."
  ]
 ]
};
function get(id){
 const lang=code(id);
 const [title,intro,language,termsTitle,privacyTitle,decline,accept,check,declined,back,error,platform,revision,date]=ui[lang];
 return {title,intro,language,termsTitle,privacyTitle,decline,accept,check,declined,back,error,platform,revision,date,terms:terms[lang],privacy:privacy[lang]};
}
window.LastShelterLegalCopy=Object.freeze({version,updated,hostingPrivacy,languages,get,entry,code});
})();