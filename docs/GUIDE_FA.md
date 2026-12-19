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

## گام ۳ (اختیاری) — اتصال Google داخل مرورگر (بدون سرور)
برای بازدید ۲۸ روز، ساعت تماشا ۳۶۵ روزه، مشترک خالص و نمودار ۹۰ روزه. نیازی به Cloudflare/Worker و client secret نیست. این بخش بدون حساب مالک کانال قابل آزمایش نبود؛ اگر جایی شکست خورد پیام خطا را گزارش کن.

1. YouTube Analytics API را فعال کن: https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com (و YouTube Data API v3 قبلاً فعال شده).
2. صفحهٔ رضایت: https://console.cloud.google.com/apis/credentials/consent ← External ← نام برنامه و ایمیل ← در Test users ایمیل خودت (مالک کانال) را اضافه کن.
3. https://console.cloud.google.com/apis/credentials ← Create credentials ← OAuth client ID ← Web application.
4. در Authorized JavaScript origins آدرس سایت را بنویس (فقط مبدأ، بدون مسیر)، مثلاً `https://tikyoutube.pplx.app`. Redirect URI لازم نیست.
5. Client ID را در اپ (تنظیمات ← گام ۳) وارد کن و «اتصال Google» را بزن. هشدار «برنامه تأیید نشده» در حالت Testing طبیعی است: Advanced ← Continue.
6. هر بار توکن یک ساعت اعتبار دارد؛ بعد از آن دوباره دکمه را بزن. کلید و توکن فقط در localStorage مرورگر می‌مانند؛ «پاک‌کردن کلید و توکن» همه را حذف می‌کند.

CTR و Impressions در YouTube Analytics API برای این استفاده در دسترس نیست؛ همان CSV گام ۲ می‌ماند.

## انتشار روی GitHub Pages
1. مخزن را بساز و Pages را روی شاخهٔ main و پوشهٔ root فعال کن: https://docs.github.com/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
2. نسخهٔ Cloudflare Pages (اختیاری): https://dash.cloudflare.com ← Workers & Pages ← Create ← Pages ← Connect to Git ← مخزن را انتخاب کن ← Build command خالی، Output directory = `/`.

## نکات امنیتی
- کلید API فقط در مرورگر خودت ذخیره می‌شود و در «خروجی JSON» حذف می‌شود.
- کانال ALI BAGHBANI قفل است: فقط خواندن عمومی انجام می‌شود، هیچ عملیات نوشتنی ندارد.
- اگر کلید لو رفت، در صفحهٔ Credentials حذفش کن و کلید جدید بساز.


## نسخهٔ ۰٫۴: قابلیت‌های جدید
- **ماندگاری کلیدها**: کلید API، Client ID، توکن OAuth و کلید Gemini در حافظهٔ جدا (`ccc.secrets.v1`) می‌مانند و با بستن/باز کردن اپ پاک نمی‌شوند. فقط دکمهٔ «پاک‌کردن کلید و توکن» آن‌ها را پاک می‌کند. توکن Google مرورگری ۱ ساعت اعتبار دارد و با باز کردن اپ تمدید خودکار تلاش می‌شود.
- **آمار زنده**: با باز کردن اپ و هر ۱۰ دقیقه، آمار ۴ کانال به‌روز می‌شود (≈ ۱۲ واحد سهمیه).
- **ایدهٔ وایرال**: منوی «ایدهٔ وایرال» یا آزمایشگاه محتوا ← «پیشنهاد وایرال امروز».
- **برنامهٔ ۳۰ روزه**: منوی «برنامهٔ ۳۰ روزه»؛ هدف (مثلاً ۱۰۰ مشترک و ۳۰٪ رشد بازدید) را بنویس.
- **Gemini (اختیاری)**: کلید را از Google AI Studio بگیر و در تنظیمات (گام ۴) وارد کن. بدون کلید، «کپی پرامپت» را در هر هوش مصنوعی بچسبان.
