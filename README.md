# Last Shelter · Pi Network — إصدار 130
نسخة مستقلة مبنية من احتياطية النسخة الأصلية رقم 129. النسخة المنشورة والأرشيف الأصلي ونسخة Testnet ونسخة Android لم تتغير.

## ما في هذه الحزمة
- `web/client`: لعبة الويب النهائية دون ساحات الاختبار أو ساحة التصوير أو معاينة الحركات أو السحب التجريبي.
- `web/server`: مدخل استضافة عبر Worker يمرّر الطلبات إلى Neon؛ ينشر مع `web/client` حسب إعداد `wrangler.json`.
- `neon`: مصدر خادم Pi على Neon ومخطط PostgreSQL، دون مفاتيح. تم التحقق من أن الدالة المنشورة تصل إلى جداول الطلبات والجلسات والحفظ.
- بوابة Pi تستعيد جلسة محقّقة أو تطلب تسجيل الدخول تلقائيًا، ولا تشغّل اللعبة قبل التحقق. يطلب إذن المدفوعات فقط عند الضغط على شراء. هذه نسخة قبول Pi من اللاعب للتطبيق، وليست خادم سحب أو إرسال Pi.

## تفعيل Mainnet
1. طابق **Your App URL** والمعرّف من Pi Developer Portal في Pi Browser. ثبّت ملف التحقق الذي تعطيه البوابة على النطاق المملوك عند طلب التحقق. لا تستعمل نطاق تجربة Testnet.
2. عيّن `PI_GAME_ORIGIN` في Worker وNeon على أصل HTTPS المسجّل (النطاق دون المسار). عيّن `PI_NEON_FUNCTION_URL` في Worker إلى عنوان الدالة في Neon، و`PI_PROXY_SECRET` (قيمة عشوائية جديدة وقوية) في الاثنين. خزّن الأسرار في إعدادات الخادم فقط.
3. عيّن على Neon: `PI_SAVE_MODE=mainnet`، و`PI_SAVE_APP_ID`، و`PI_SAVE_SEED` عشوائيًا وثابتًا. يمكن استخدام `PI_RUNTIME_DATABASE` لدور مخصص محدود على جداول هذه اللعبة؛ لا تستخدم بيانات دخول قاعدة إنتاج أخرى. التصنيف يحتاج `LS_RANKS_SEED` مستقلًا. 
4. قبل فتح الدفع: اضبط مفتاح Mainnet الجديد `PI_SERVER_API_KEY` سرًا، و`PI_ORDER_HMAC_HEX` كمفتاح مستقل من 32 بايت بصيغة hex، و`PI_MAINNET_RECIPIENT` عنوان محفظة التطبيق العام، و`PI_PAYMENTS_MODE=mainnet`. **لا** تضبط `PI_ENABLE_PAID_CHECKOUT=true` قبل مراجعة إعداد التطبيق والتحقق من الدخول والحفظ في Pi Browser. لا تحتاج المشتريات من اللاعب إلى مفتاح محفظة خاص في الخادم.
5. اختبر الدخول وحفظ الحساب واستعادته، ورفض الإذن، وحسابًا ثانيًا لعزل الحفظ؛ ثم تحقق من الدفع بموافقة مالك المحفظة داخل Pi Wallet. لا تبدأ دفعات حقيقية من أجل اختبار الخادم وحده.

هذه الحزمة لا تحتوي على بيانات لاعبين أو مفاتيح أو سجل git. ظهور قفل تسجيل الدخول حاليًا متوقّع إلى أن يربط عنوان Mainnet المسجّل.

## v170 · Gem Shop (Pi Mainnet only)
- Optional verified rewarded ad → 20 gems. Gems are non-transferable in-game currency, separate from Mainnet Pi payments and existing shelter coins.
- One-time gem offers: rifle + 20 rounds for 100, pistol + 20 rounds for 80, 60 rounds for 35, five medkits for 25, and a builder’s cache for 45.
- Rollout order: validate a preview; apply `neon/gem-shop.sql` to the matching Mainnet database (grant runtime privileges only if it uses a separate role); deploy the Neon function with existing secrets intact; deploy the Worker and its static assets together. Enable `PI_ENABLE_REWARDED_ADS=true` only for this app when authorized/ready inside Pi Developer Portal, then test a real completed ad and an early close in Pi Browser. No other ad network is integrated.
- Rewards require a fresh, authenticated attempt, server verification from Pi, and one durable claim per ad ID. Purchases use the server-side catalogue and are recoverable after sync. The provider does not guarantee a player UID in the ad-status response; where present it must match the Pi session.
- Tests: `node --test tests/*.test.mjs`.
