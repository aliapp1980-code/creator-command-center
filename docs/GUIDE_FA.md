# راهنمای قدم‌به‌قدم — از صفر تا داده واقعی

هدف: بدون برنامه‌نویسی، داده واقعی چهار کانال را وارد اپ کنی. سه گام دارد؛ گام ۱ و ۲ کافی‌اند و گام ۳ اختیاری است.

## گام ۱ — کلید API (۵ دقیقه، رایگان)
با این کلید، مشترک، بازدید کل، تعداد ویدیو و ویدیوهای اخیر هر ۴ کانال خوانده می‌شود.

1. وارد https://console.cloud.google.com شو (با همان حساب گوگل خودت).
2. بالای صفحه روی انتخاب پروژه بزن ← New Project ← نام: `ccc` ← Create.
3. این لینک را باز کن و Enable بزن: https://console.cloud.google.com/apis/library/youtube.googleapis.com
4. برو به https://console.cloud.google.com/apis/credentials ← Create credentials ← API key ← کلید را کپی کن.
5. (توصیه امنیتی) روی کلید بزن ← API restrictions ← Restrict key ← فقط `YouTube Data API v3` را انتخاب کن ← Save. اگر اپ را روی دامنهٔ ثابت منتشر کردی، در Website restrictions همان دامنه را هم اضافه کن.
6. در اپ: تنظیمات ← «اتصال دادهٔ واقعی» ← کلید را بچسبان ← «آزمایش کلید». پیام سبز یعنی درست است.
7. «همگام‌سازی همهٔ کانال‌ها» را بزن.

خطاهای رایج و معنی آن‌ها (اپ خودش فارسی نشان می‌دهد):
- کلید نامعتبر: کلید را دوباره کپی کن، فاصلهٔ اضافه نباشد.
- API غیرفعال: مرحلهٔ ۳ را انجام بده و ۲ دقیقه صبر کن.
- سهمیه تمام شده: سهمیهٔ پیش‌فرض ۱۰٬۰۰۰ واحد در روز است و هر همگام‌سازی حدود ۳ واحد برای هر کانال مصرف می‌کند (https://developers.google.com/youtube/v3/determine_quota_cost).
- referrer: دامنهٔ سایت را در محدودیت کلید مجاز کن.

## گام ۲ — CTR و Impressions (۲ دقیقه، هفته‌ای یک‌بار)
این دو عدد از API عمومی نمی‌آیند و باید از Studio خروجی بگیری.

1. https://studio.youtube.com ← کانال مورد نظر ← Analytics ← Advanced mode.
2. تب Content را بزن، بازهٔ زمانی را انتخاب کن (مثلاً ۲۸ روز اخیر).
3. در متریک‌ها Impressions و Impressions click-through rate را اضافه کن.
4. آیکن Export current view ← Comma-separated values (.csv).
5. در اپ: تنظیمات ← گام ۲ ← کانال را انتخاب کن ← فایل CSV را بده.
6. پیام «CSV وارد شد» با تعداد ویدیوهای تطبیق‌یافته و CTR وزنی نمایش داده می‌شود.

نگه‌داشت مخاطب (avg view %) هم اگر ستونش در CSV باشد وارد می‌شود. بازدید ۲۸ روز دقیق نیاز به Analytics API دارد (گام ۳)؛ تا آن موقع عدد نمایشی/محاسبه‌ای با برچسب «نمایشی» می‌ماند.

## گام ۳ (اختیاری) — OAuth و Analytics API
فقط اگر می‌خواهی بازدید ۲۸ روز، ساعت تماشا و درآمد خودکار بیاید. نیاز به Cloudflare و حساب مالک کانال دارد و در این نسخه آزمایش‌نشده است؛ اگر جایی شکست خورد همان‌جا را گزارش کن.

1. حساب Cloudflare: https://dash.cloudflare.com/sign-up
2. در Google Cloud، YouTube Analytics API را فعال کن: https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com
3. https://console.cloud.google.com/apis/credentials/consent ← External ← scopeها را اضافه کن (`yt-analytics.readonly`, `youtube.readonly`) ← حساب خودت را Test user کن. توجه: در حالت Testing، توکن حدود ۷ روزه منقضی می‌شود.
4. OAuth client ID از نوع Web application بساز؛ Redirect URI: `https://<نام-worker>.workers.dev/auth/callback`.
5. در پوشهٔ `backend`، دستورات `docs/SETUP.md` را اجرا کن (`wrangler d1 create`, `wrangler secret put ...`, `wrangler deploy`).
6. آدرس Worker را در اپ (گام ۳ تنظیمات) وارد کن و «آزمایش اتصال» بزن.

## نکات امنیتی
- کلید API فقط در مرورگر خودت ذخیره می‌شود و در «خروجی JSON» حذف می‌شود.
- کانال ALI BAGHBANI قفل است: فقط خواندن عمومی انجام می‌شود، هیچ عملیات نوشتنی ندارد.
- اگر کلید لو رفت، در صفحهٔ Credentials حذفش کن و کلید جدید بساز.
