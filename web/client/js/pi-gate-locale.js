(()=>{
"use strict";
const $=id=>document.getElementById(id);
const gate=$("piLoginGate"),select=$("piGateLanguage"),i18n=window.ShelterI18n;
if(!gate||!select||!i18n)return;
const keys=["language","intro","continue","loading","retry","ready","hold","retryButton","connecting","loadingAssets","loadingWorld","signIn"];
// Kept inline so changing the loading screen never depends on a download.
const labels={
en:["Language","Sign in with Pi in Pi Browser to play and save your progress automatically.","Continue with Pi","Preparing game files…","Couldn’t load some files. Retrying automatically…","All game files are ready.","Files will load after Pi sign-in.","Retry now","Connecting to Pi…","Signed in. Waiting for the game files…","Signed in. Checking your saved progress…","Tap Continue with Pi to sign in."],
ar:["اللغة","سجّل الدخول بحساب Pi في متصفح Pi للعب وحفظ تقدّمك تلقائيًا.","تابع بحساب Pi","جارٍ تجهيز ملفات اللعبة…","تعذّر تحميل بعض الملفات. نعيد المحاولة تلقائيًا…","كل ملفات اللعبة جاهزة.","سيبدأ تحميل الملفات بعد تسجيل الدخول.","أعد المحاولة الآن","جارٍ الاتصال بـ Pi…","تم تسجيل الدخول. بانتظار ملفات اللعبة…","تم تسجيل الدخول. جارٍ التحقق من تقدّمك المحفوظ…","اضغط «تابع بحساب Pi» لتسجيل الدخول."],
fr:["Langue","Connectez-vous avec Pi dans Pi Browser pour jouer et sauvegarder automatiquement votre progression.","Continuer avec Pi","Préparation des fichiers du jeu…","Certains fichiers n’ont pas été chargés. Nouvelle tentative automatique…","Tous les fichiers du jeu sont prêts.","Les fichiers seront chargés après la connexion à Pi.","Réessayer","Connexion à Pi…","Connecté. En attente des fichiers du jeu…","Connecté. Vérification de votre progression…","Appuyez sur Continuer avec Pi pour vous connecter."],
es:["Idioma","Inicia sesión con Pi en Pi Browser para jugar y guardar tu progreso automáticamente.","Continuar con Pi","Preparando los archivos del juego…","No se pudieron cargar algunos archivos. Reintentando automáticamente…","Todos los archivos del juego están listos.","Los archivos se cargarán después de iniciar sesión.","Reintentar","Conectando con Pi…","Sesión iniciada. Esperando los archivos del juego…","Sesión iniciada. Comprobando el progreso guardado…","Pulsa Continuar con Pi para iniciar sesión."],
pt:["Idioma","Entre com Pi no Pi Browser para jogar e salvar seu progresso automaticamente.","Continuar com Pi","Preparando arquivos do jogo…","Alguns arquivos falharam. Tentando novamente…","Todos os arquivos estão prontos.","Os arquivos serão carregados após o login.","Tentar novamente","Conectando ao Pi…","Sessão iniciada. Aguardando os arquivos…","Conferindo o progresso salvo…","Toque em Continuar com Pi para entrar."],
de:["Sprache","Melde dich mit Pi im Pi Browser an, um zu spielen und deinen Fortschritt automatisch zu speichern.","Mit Pi fortfahren","Spieldateien werden vorbereitet…","Einige Dateien konnten nicht geladen werden. Neuer Versuch läuft…","Alle Spieldateien sind bereit.","Dateien werden nach der Anmeldung geladen.","Erneut versuchen","Verbindung zu Pi wird hergestellt…","Angemeldet. Warte auf die Spieldateien…","Spielstand wird geprüft…","Tippe zum Anmelden auf Mit Pi fortfahren."],
it:["Lingua","Accedi con Pi nel Pi Browser per giocare e salvare automaticamente i progressi.","Continua con Pi","Preparazione dei file di gioco…","Alcuni file non sono stati caricati. Nuovo tentativo automatico…","Tutti i file sono pronti.","I file verranno caricati dopo l’accesso.","Riprova","Connessione a Pi…","Accesso effettuato. In attesa dei file…","Verifica dei progressi salvati…","Tocca Continua con Pi per accedere."],
ru:["Язык","Войдите через Pi в Pi Browser, чтобы играть и автоматически сохранять прогресс.","Продолжить через Pi","Подготовка файлов игры…","Не удалось загрузить некоторые файлы. Повторяем попытку…","Все файлы игры готовы.","Файлы будут загружены после входа.","Повторить","Подключение к Pi…","Вход выполнен. Ожидание файлов…","Проверка сохранённого прогресса…","Нажмите «Продолжить через Pi», чтобы войти."],
tr:["Dil","Oynamak ve ilerlemenizi otomatik kaydetmek için Pi Browser’da Pi ile giriş yapın.","Pi ile devam et","Oyun dosyaları hazırlanıyor…","Bazı dosyalar yüklenemedi. Yeniden deneniyor…","Tüm oyun dosyaları hazır.","Dosyalar girişten sonra yüklenecek.","Tekrar dene","Pi’ye bağlanılıyor…","Giriş yapıldı. Oyun dosyaları bekleniyor…","Kayıtlı ilerleme kontrol ediliyor…","Giriş yapmak için Pi ile devam et’e dokunun."],
id:["Bahasa","Masuk dengan Pi di Pi Browser untuk bermain dan menyimpan progres secara otomatis.","Lanjutkan dengan Pi","Menyiapkan file game…","Beberapa file gagal dimuat. Mencoba lagi…","Semua file game siap.","File akan dimuat setelah masuk.","Coba lagi","Menghubungkan ke Pi…","Sudah masuk. Menunggu file game…","Memeriksa progres tersimpan…","Ketuk Lanjutkan dengan Pi untuk masuk."],
vi:["Ngôn ngữ","Đăng nhập bằng Pi trong Pi Browser để chơi và tự động lưu tiến độ.","Tiếp tục với Pi","Đang chuẩn bị tệp trò chơi…","Không tải được một số tệp. Đang tự động thử lại…","Tất cả tệp đã sẵn sàng.","Tệp sẽ tải sau khi đăng nhập.","Thử lại","Đang kết nối với Pi…","Đã đăng nhập. Đang chờ tệp trò chơi…","Đang kiểm tra tiến độ đã lưu…","Chạm Tiếp tục với Pi để đăng nhập."],
th:["ภาษา","ลงชื่อเข้าใช้ด้วย Pi ใน Pi Browser เพื่อเล่นและบันทึกความคืบหน้าอัตโนมัติ","ดำเนินการต่อด้วย Pi","กำลังเตรียมไฟล์เกม…","โหลดบางไฟล์ไม่ได้ กำลังลองใหม่…","ไฟล์เกมทั้งหมดพร้อมแล้ว","จะโหลดไฟล์หลังลงชื่อเข้าใช้","ลองอีกครั้ง","กำลังเชื่อมต่อกับ Pi…","ลงชื่อเข้าใช้แล้ว กำลังรอไฟล์เกม…","กำลังตรวจสอบความคืบหน้าที่บันทึกไว้…","แตะดำเนินการต่อด้วย Pi เพื่อลงชื่อเข้าใช้"],
hi:["भाषा","खेलने और अपनी प्रगति अपने आप सहेजने के लिए Pi Browser में Pi से साइन इन करें।","Pi से जारी रखें","गेम फ़ाइलें तैयार हो रही हैं…","कुछ फ़ाइलें लोड नहीं हुईं। फिर कोशिश हो रही है…","सभी गेम फ़ाइलें तैयार हैं।","साइन इन करने के बाद फ़ाइलें लोड होंगी।","फिर कोशिश करें","Pi से कनेक्ट हो रहा है…","साइन इन हो गया। गेम फ़ाइलों की प्रतीक्षा है…","सहेजी गई प्रगति की जाँच हो रही है…","साइन इन करने के लिए Pi से जारी रखें पर टैप करें।"],
bn:["ভাষা","খেলতে এবং অগ্রগতি স্বয়ংক্রিয়ভাবে সংরক্ষণ করতে Pi Browser-এ Pi দিয়ে সাইন ইন করুন।","Pi দিয়ে চালিয়ে যান","গেমের ফাইল প্রস্তুত হচ্ছে…","কিছু ফাইল লোড হয়নি। আবার চেষ্টা চলছে…","সব গেম ফাইল প্রস্তুত।","সাইন ইন করার পর ফাইল লোড হবে।","আবার চেষ্টা করুন","Pi-এর সঙ্গে সংযোগ হচ্ছে…","সাইন ইন হয়েছে। গেম ফাইলের জন্য অপেক্ষা চলছে…","সংরক্ষিত অগ্রগতি পরীক্ষা হচ্ছে…","সাইন ইন করতে Pi দিয়ে চালিয়ে যান চাপুন।"],
ja:["言語","Pi Browser で Pi にログインすると、ゲームをプレイして進行状況を自動保存できます。","Pi で続行","ゲームファイルを準備中…","一部のファイルを読み込めませんでした。自動で再試行します…","すべてのゲームファイルが準備できました。","ログイン後にファイルを読み込みます。","再試行","Pi に接続中…","ログイン済み。ゲームファイルを待っています…","保存済みの進行状況を確認中…","「Pi で続行」をタップしてログインしてください。"],
ko:["언어","Pi Browser에서 Pi로 로그인하면 게임을 플레이하고 진행 상황을 자동 저장할 수 있습니다.","Pi로 계속","게임 파일 준비 중…","일부 파일을 불러오지 못했습니다. 자동으로 다시 시도하는 중…","모든 게임 파일이 준비되었습니다.","로그인 후 파일을 불러옵니다.","다시 시도","Pi에 연결 중…","로그인 완료. 게임 파일을 기다리는 중…","저장된 진행 상황을 확인하는 중…","로그인하려면 Pi로 계속을 누르세요."],
zh:["语言","在 Pi Browser 中使用 Pi 登录，即可游玩并自动保存进度。","使用 Pi 继续","正在准备游戏文件…","部分文件未能加载，正在自动重试…","所有游戏文件均已准备就绪。","登录 Pi 后将加载文件。","立即重试","正在连接 Pi…","已登录，正在等待游戏文件…","正在检查已保存的进度…","点击“使用 Pi 继续”登录。"],
sw:["Lugha","Ingia kwa kutumia Pi kwenye Pi Browser ili kucheza na kuhifadhi maendeleo yako kiotomatiki.","Endelea kwa Pi","Faili za mchezo zinaandaliwa…","Baadhi ya faili hazijapakiwa. Tunajaribu tena…","Faili zote za mchezo ziko tayari.","Faili zitapakiwa baada ya kuingia.","Jaribu tena","Inaunganisha na Pi…","Umeingia. Inasubiri faili za mchezo…","Inakagua maendeleo yaliyohifadhiwa…","Gusa Endelea kwa Pi ili kuingia."],
nl:["Taal","Meld je aan met Pi in Pi Browser om te spelen en je voortgang automatisch op te slaan.","Doorgaan met Pi","Spelbestanden voorbereiden…","Sommige bestanden konden niet worden geladen. We proberen het opnieuw…","Alle spelbestanden zijn klaar.","Bestanden laden na het aanmelden.","Opnieuw proberen","Verbinding maken met Pi…","Aangemeld. Wachten op spelbestanden…","Opgeslagen voortgang controleren…","Tik op Doorgaan met Pi om je aan te melden."],
pl:["Język","Zaloguj się przez Pi w Pi Browser, aby grać i automatycznie zapisywać postępy.","Kontynuuj z Pi","Przygotowywanie plików gry…","Nie udało się wczytać niektórych plików. Ponawianie próby…","Wszystkie pliki gry są gotowe.","Pliki zostaną wczytane po zalogowaniu.","Spróbuj ponownie","Łączenie z Pi…","Zalogowano. Oczekiwanie na pliki gry…","Sprawdzanie zapisanych postępów…","Dotknij Kontynuuj z Pi, aby się zalogować."]
};
const savedFilesNote={
en:"Game files are saved on this device after download.",
ar:"تُحفَظ ملفات اللعبة على هذا الجهاز بعد التنزيل.",
fr:"Les fichiers du jeu sont enregistrés sur cet appareil après le téléchargement.",
es:"Los archivos del juego se guardan en este dispositivo después de descargarlos.",
pt:"Os arquivos do jogo são salvos neste dispositivo após o download.",
de:"Spieldateien werden nach dem Download auf diesem Gerät gespeichert.",
it:"I file di gioco vengono salvati su questo dispositivo dopo il download.",
ru:"После загрузки файлы игры сохраняются на этом устройстве.",
tr:"Oyun dosyaları indirildikten sonra bu cihaza kaydedilir.",
id:"File game disimpan di perangkat ini setelah diunduh.",
vi:"Tệp trò chơi được lưu trên thiết bị này sau khi tải xuống.",
th:"ไฟล์เกมจะถูกบันทึกบนอุปกรณ์นี้หลังดาวน์โหลด",
hi:"डाउनलोड के बाद गेम फ़ाइलें इस डिवाइस पर सहेजी जाती हैं।",
bn:"ডাউনলোডের পর গেমের ফাইল এই ডিভাইসে সংরক্ষিত হয়।",
ja:"ダウンロード後、ゲームファイルはこの端末に保存されます。",
ko:"다운로드 후 게임 파일은 이 기기에 저장됩니다.",
zh:"下载完成后，游戏文件将保存在此设备上。",
sw:"Faili za mchezo huhifadhiwa kwenye kifaa hiki baada ya kupakuliwa.",
nl:"Spelbestanden worden na het downloaden op dit apparaat opgeslagen.",
pl:"Po pobraniu pliki gry są zapisywane na tym urządzeniu."
};
const states={ready:"signIn",loading:"connecting",loadingAssets:"loadingAssets",loadingWorld:"loadingWorld"};
let lang=i18n.getLanguage();
function text(key,fallback){
 const i=keys.indexOf(key);
 return labels[lang]?.[i]??labels.en[i]??fallback;
}
function render(){
 const info=i18n.languages.find(x=>x.id===lang);
 gate.lang=lang;gate.dir=info?.dir||"ltr";
 select.value=lang;
 $("piGateLanguageLabel").textContent=text("language");
 $("piGateIntro").textContent=text("intro");
 const note=$("piAssetStorageNote");if(note)note.textContent=savedFilesNote[lang]||savedFilesNote.en;
 $("piLoginContinue").textContent=text("continue");
 const status=$("piLoginStatus");
 const state=status.dataset.state||"loading";
 const fallback=status.dataset.defaultText||"Connecting to Pi…";
 status.textContent=text(states[state],fallback);
 status.lang=states[state]?lang:"en";
 status.dir=states[state]?gate.dir:"ltr";
 window.dispatchEvent(new Event("pi-gate-language"));
}
select.replaceChildren(...i18n.languages.map(item=>{
 const o=document.createElement("option");
 o.value=item.id;o.textContent=item.name;o.lang=item.id;return o;
}));
select.addEventListener("change",()=>{lang=select.value;render();void i18n.setLanguage(lang);});
window.addEventListener("shelterlanguagechange",()=>{lang=i18n.getLanguage();render();});
window.LastShelterPiLocale=Object.freeze({text,status(name,fallback){
 const status=$("piLoginStatus");
 status.dataset.state=name;status.dataset.defaultText=fallback;
 status.textContent=text(states[name],fallback);
 status.lang=states[name]?lang:"en";
 status.dir=states[name]?gate.dir:"ltr";
}});
render();
})();
