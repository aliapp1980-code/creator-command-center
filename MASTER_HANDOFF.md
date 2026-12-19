# CREATOR COMMAND CENTER — سند یکپارچهٔ تحویل و ادامه

> به‌روزرسانی ۰٫۴: سند اصلی و کامل اکنون `AI_HANDOFF.md` است؛ این فایل تاریخچه است.

> این فایل تنها سند مرجع است. اگر آن را به هر هوش مصنوعی دیگری دادی، از همین‌جا ادامه بده؛ از صفر شروع نکن.
> تاریخ تدوین: ۲۰۲۶-۱۲-۱۹ · وضعیت: نسخهٔ کاری ۰٫۱ (فرانت کامل روی دادهٔ نمایشی/واردشده؛ بک‌اند نوشته‌شده اما متصل و تست‌نشده)

---

## ۰) دستور شروع برای هوش مصنوعی بعدی (این را کپی کن)

```
تو ادامه‌دهندهٔ پروژهٔ «CREATOR COMMAND CENTER» هستی. سند مرجع: همین فایل.
قواعد:
1. چیزی را از صفر نساز؛ فایل‌های موجود را بخوان و همان‌ها را کامل کن.
2. هیچ آمار خصوصی کانال دیگران، هیچ عدد ساختگی برای کانال واقعی، و هیچ ادعای موفقیت تست‌نشده ننویس.
3. Impressions/CTR از YouTube Analytics API نمی‌آید؛ «ناموجود» بماند تا ورود دستی.
4. کانال alibaghbani قفل است؛ هیچ عملکرد نوشتنی/انتشار برای آن نساز.
5. اول «بخش ۱۳ (چک‌لیست پذیرش)» و «بخش ۱۴ (گام‌های بعدی)» را بخوان، بعد کد بزن.
6. بعد از هر تغییر، smoke test بخش ۱۲ را دوباره اجرا کن و نتیجه را در همین فایل به‌روز کن.
```

---

## ۱) هدف و محدوده

یک اپلیکیشن شخصی برای مدیریت چهار برند یوتیوب با این خروجی‌ها: رشد واقعی، مسیر شفاف به درآمد، کاهش زمان مدیریت. مخاطب یک نفر است؛ نیاز به multi-tenant ندارد.

پنج سؤالی که محصول باید جواب بدهد:
1. کانال‌ها الان کجا هستند؟
2. چه چیزی کار می‌کند و چه چیزی نه؟
3. قدم بعدی چیست؟
4. چطور سریع‌تر از کانال‌های هم‌اندازه رشد کنیم؟
5. واقع‌بینانه‌ترین مسیر درآمد چیست؟

**چهار کانال (هویت واقعی از کاربر، اعداد نمایشی):**

| id | برند | لینک | شناسه | قفل |
|---|---|---|---|---|
| `pianova` | PIANOVA | https://www.youtube.com/@Pianovali | `UCOSuxVcSMIAqLlIFdSOU1Zw` | خیر |
| `onehand` | ONE HAND, ONE DREAM | https://www.youtube.com/@1hand1dream | نامشخص | خیر |
| `musicradio69` | MUSIC RADIO 69 | https://youtube.com/@musicradio69 | نامشخص | خیر |
| `alibaghbani` | ALI BAGHBANI — OFFICIAL ARTIST | https://www.youtube.com/@Alibaghbani1hand | نامشخص | **بله، دائمی** |

---

## ۲) یافته‌های تحقیق (تأییدشده، با منبع و تاریخ)

### ۲٫۱ قواعد یوتیوب

| موضوع | یافته | منبع |
|---|---|---|
| آستانهٔ درآمد تبلیغاتی | ۱٬۰۰۰ سابسکرایبر + (۴٬۰۰۰ ساعت تماشا در ۱۲ ماه **یا** ۱۰ میلیون بازدید شورتس در ۹۰ روز) | https://support.google.com/youtube/answer/72851 |
| ساعت شورتس | ساعت تماشای **فید شورتس** در شرط ۴٬۰۰۰ ساعت بلند شمرده نمی‌شود | همان |
| آستانهٔ اولیه (حمایت/عضویت) | ۵۰۰ سابسکرایبر + ۳ آپلود عمومی در ۹۰ روز + (۳٬۰۰۰ ساعت بلند در ۳۶۵ روز **یا** ۳ میلیون بازدید شورتس در ۹۰ روز) | https://support.google.com/youtube/answer/94522 |
| دسترسی کشوری | فهرست رسمی مناطق YPP بررسی شد؛ **ایران در فهرست نیست** | https://support.google.com/youtube/answer/7101720 · بررسی ۲۰۲۶-۱۲-۱۹ |
| سهمیهٔ Data API | ۱۰٬۰۰۰ واحد/روز برای بقیهٔ endpointها + سقف جداگانهٔ **۱۰۰** `search.list` و ۱۰۰ `videos.insert`؛ ریست نیمه‌شب PT | https://developers.google.com/youtube/v3/determine_quota_cost |
| متریک‌های Analytics API | `views`, `estimatedMinutesWatched`, `averageViewDuration`, `averageViewPercentage`, `subscribersGained/Lost`, `likes`, `comments`, `shares`, `estimatedRevenue`, `engagedViews`, … | https://developers.google.com/youtube/analytics/metrics |
| Impressions/CTR | در فهرست متریک‌های API **دیده نشد** → فقط استودیو یا ورود دستی | همان |
| گزارش کانال | `reports.query` با dimensions/metrics | https://developers.google.com/youtube/analytics/channel_reports |

### ۲٫۲ زیرساخت رایگان

| مورد | سقف (طبق مستندات جاری) | منبع |
|---|---|---|
| Workers Free | ۱۰۰٬۰۰۰ درخواست/روز · ۱۰ms CPU · ۵۰ subrequest | https://developers.cloudflare.com/workers/platform/limits/ |
| D1 Free | ۵۰۰MB/DB · ۵GB/حساب · ۵۰ query در هر invocation · ۱۰ DB | https://developers.cloudflare.com/d1/platform/limits/ |
| Vazirmatn | SIL OFL 1.1 (`assets/fonts/OFL.txt`) | https://github.com/rastikerdar/vazirmatn |

### ۲٫۳ ابزارهای بازار (جمع‌بندی تصمیم)

| ابزار | رایگان | پولی (قابل تغییر) | API | حکم |
|---|---|---|---|---|
| YouTube Studio | برای صاحب کانال کامل | — | Analytics/Data جدا | مرجع CTR/Impressions و Research؛ برنامه فقط «ورود دستی» دارد |
| vidIQ | Free با ۱۵۰ کردیت AI | Boost ~$19 / Max ~$49 | API عمومی ندارد؛ MCP برای AI | ایده و ترند خوب؛ موتور داده نیست |
| TubeBuddy | Free محدود | Pro/Legend؛ قیمت‌ها در منابع ثالث متناقض | ندارد | A/B و ابزار انبوه؛ وابستگی لازم نیست |
| ViewStats | آمار عمومی | Pro ~$49.99 | ندارد | تحقیق رقیب؛ Outlier بدون شاهد علّی |
| Social Blade | آمار عمومی | پلن‌ها | API محدود/تجاری | نمای کلی، نه مبنای تصمیم |
| Google Trends | رایگان | — | API رسمی عمومی ندارد | فقط مقایسهٔ نسبی |
| Exploding Topics / ChannelCrawler | محدود | پولی | ندارد | در این دور عمیق بررسی نشدند |

منابع رسمی قیمت: https://vidiq.com/plans/ · https://www.tubebuddy.com/pricing · https://www.viewstats.com/pricing

### ۲٫۴ GitHub

جست‌وجوی `youtube analytics dashboard` فقط مخزن‌های کوچک و بدون لایسنس روشن داد (مثلاً `zainmz/Youtube-Channel-Analytics-Dashboard` با ۱۳ ستاره، آخرین به‌روزرسانی ۲۰۲۶-۱۲-۱۳، و چند مخزن ۰–۱ ستاره). **هیچ کدی کپی نشد.** الگوهای مفید: `playlistItems` به‌جای `search`، snapshot روزانه، نرمال‌سازی با میانه.

---

## ۳) تصمیم‌های کلیدی (و چرا)

1. **فرانت بدون build و بدون CDN** (HTML/CSS/JS کلاسیک، SVG دست‌ساز): سبک، آفلاین، قابل اجرا با دوبار کلیک، بدون هزینهٔ میزبانی اجباری.
2. **بک‌اند اختیاری Worker + D1**: رازها فقط سمت سرور؛ اگر Cloudflare/OAuth مانع شد، فرانت تنها هم کار می‌کند.
3. **هیچ scope نوشتنی**: upload/edit/delete درخواست نمی‌شود → «قفل کانال هنرمند» نه فقط UI بلکه در توانایی فنی هم صادق است.
4. **برچسب منبع روی همهٔ داده‌ها**: verified / public / estimate / demo / na.
5. **بدون جمع‌زدن آمار بین کانال‌ها** در نمای کلی (فقط شمارش کانال/اقدام/هشدار).
6. **پیش‌بینی بی‌ادعا**: مدل + سه سناریو + «INSUFFICIENT DATA» وقتی تاریخچه کم است؛ هیچ تاریخ وعده‌داده‌شده‌ای ساخته نمی‌شود.
7. **درآمد جایگزین به‌جای وعدهٔ YPP برای ایران**: با یافتهٔ «ایران در فهرست نیست»، مسیر تبلیغاتی به‌عنوان پیش‌فرض حذف شد.
8. **پایداری در محیط‌های محدود**: آداپتور حافظه به‌جای وب‌استوریج وقتی iframe اجازه نمی‌دهد (روی هاست واقعی ذخیره می‌شود).

---

## ۴) فهرست فایل‌ها و نقش هرکدام

مسیر ریشه: `creator-command-center/`

| فایل | نقش | نکات مهم |
|---|---|---|
| `index.html` | پوسته، ناوبری ۱۲ بخش، لود اسکریپت‌ها | اسکریپت‌ها **کلاسیک** و به‌ترتیب؛ بدون module |
| `assets/app.css` | تم دارک/طلایی، RTL، ریسپانسیو، فونت لوکال | توکن‌ها در `:root` |
| `assets/fonts/Vazirmatn-*.woff2` + `OFL.txt` | فونت محلی | لایسنس OFL همراه فایل |
| `assets/js/data.js` | وضعیت پایه، تولید دادهٔ نمایشی، کشورها، آستانه‌های YPP، ذخیره/بازیابی | `CCC.data` · `initialState/load/save/reset` |
| `assets/js/engine.js` | تمام محاسبات خالص | `growth`, `forecast`, `monetization`, `outliers`, `opportunity`, `recommendations`, `alerts`, `assertWritable` |
| `assets/js/charts.js` | SVG: خط/ستون/دونات/رینگ/اسپارک/میله افقی | مقیاس خطی، بدون تحریف سه‌بعدی |
| `assets/js/prompts.js` | سازندهٔ پرامپت Hark/Manus + ۳ حالت + تنزل قفل | `CCC.prompts.build` |
| `assets/js/ui.js` | ۱۲ نما + سازندهٔ پکیج محتوا + گزارش MD | `CCC.ui.render(state, route, ui)` |
| `assets/js/main.js` | مسیر hash، رویدادها، کپی/دانلود، ورود-خروجی | کنش‌ها با `data-action` |
| `manifest.webmanifest`, `sw.js`, `assets/icon.svg` | PWA و کش پوسته | SW فقط روی http |
| `backend/worker.js` | OAuth + Analytics + دادهٔ عمومی + حذف داده | تست‌نشده |
| `backend/schema.sql` | جدول‌های `tokens`, `snapshots`, `public_cache`, `audit` | |
| `backend/wrangler.toml` | پیکربندی D1/cron/متغیرها | `database_id` باید پر شود |
| `README.md` | اجرا و وضعیت | |
| `docs/SETUP.md` | ویندوز/Cloudflare/Google/OAuth/عیب‌یابی | |
| `docs/POLICY.md` | مرزهای مجاز، نگهداری داده، کشور | |
| `docs/RESEARCH.md` | نسخهٔ فشردهٔ تحقیق | |
| `docs/ROADMAP.md` | انجام‌شده/نیمه‌کاره/بعدی | |

آمار خطوط تقریبی: JS ~۲٬۲۰۰ خط، CSS ~۲۲۰ خط.

---

## ۵) قرارداد داده (state)

کلید حافظه: `ccc.state.v1` (اگر استوریج در دسترس نباشد: فقط حافظه).

```jsonc
{
  "version": 1,
  "createdAt": "ISO",
  "mode": "demo",                     // demo | live
  "profile": { "country": "IR", "homeCity": "تهران", "language": "fa", "capacityPerWeek": 3, "currency": "USD" },
  "weights": { "fit": 25, "niche": 15, "trend": 15, "competitor": 15, "feasibility": 10, "monetization": 15, "saturation": 5 },
  "channels": [{
    "id": "pianova",
    "brand": "PIANOVA",
    "handle": "@Pianovali",
    "url": "https://www.youtube.com/@Pianovali",
    "channelId": "UCOSuxVcSMIAqLlIFdSOU1Zw",
    "locked": false,
    "accent": "#C6A15B",
    "niche": "...", "lang": "...", "goal": "...", "schedule": "...", "seo": "...",
    "metrics": {
      "subs": 0, "totalViews": 0, "videos": 0,
      "views7": 0, "views28": 0, "hours365": 0, "shorts90": 0,
      "uploads90": 0, "ctr": null, "impressions": null,
      "avgViewPct": 0, "avgViewDuration": 0, "revenue": null,
      "netSubs28": 0
    },
    "series": { "dates": ["YYYY-MM-DD"], "subs": [0], "views": [0], "hours": [0], "shorts": [0] },
    "videos": [{ "id": "", "title": "", "type": "long|short", "publishedAt": "", "durationSec": 0, "views": 0, "likes": 0, "comments": 0, "watchHours": 0, "subsGained": 0, "avgViewPct": 0, "ctr": null, "source": "demo" }],
    "monetization": { "twoStep": true, "strikes": 0, "copyright": 0, "adsense": false, "communityGuidelines": true },
    "goals": [{ "id": "", "type": "subs|hours|shorts|views28", "target": 1000, "createdAt": "" }],
    "reliability": { "all": "demo" }
  }],
  "competitors": [], "ideas": [], "tasks": [], "network": [],
  "alertRules": [{ "id": "a1", "label": "", "on": true }],
  "api": { "dataApiKey": "", "analyticsConnected": false, "lastSync": null, "quotaUsed": 0, "quotaLimit": 10000 },
  "audit": [{ "at": "ISO", "action": "" }]
}
```

**قاعدهٔ سخت**: در `load()` و در ورود JSON، `alibaghbani` همیشه `locked=true` می‌شود.

---

## ۶) فرمول‌ها (پیاده‌سازی‌شده در `engine.js`)

1. **رشد** (`growth`): `perDay = (subs[last] − subs[last−n]) / n` با `n = min(28, len−1)`؛ `sd` انحراف معیار افزایش‌های روزانه؛ `sufficient = n ≥ 21`.
2. **پیش‌بینی** (`forecast`/`etaFor`): سه سناریو با ضریب ۰٫۶ / ۱٫۰ / ۱٫۳۵.
   - سابسکرایبر: `days = (target − current) / (perDay × factor)`.
   - ساعت ۳۶۵ روز: `daily = میانگین ۲۸ روز سری hours × factor`؛ انقضا `current/365` (تقریب مستند) → `net = daily − expiry`.
   - شورتس ۹۰ روز: همان روش با انقضای `current/90`.
   - بازدید ۲۸ روز: `daily = میانگین ۷ روز`، بدون انقضا.
   - اگر `net ≤ 0` → «با نرخ فعلی نمی‌رسد»؛ اگر `> 3650` روز → «بیش از ۱۰ سال»؛ خروجی `null` بدون تاریخ ساختگی.
3. **مونتیزیشن** (`monetization`): چک‌لیست early/full طبق بخش ۲٫۱ + فاصله‌ها + سلامت حساب + `revenueBlocked` بر اساس `COUNTRIES[country].yppListed === false`.
4. **Outlier** (`outliers`): `ratio = views / median(views همان کانال)`؛ `score = clamp((log2(ratio+0.25)+1)×33, 0, 100)`؛ برچسب‌ها: ≥۳ قوی، ≥۱٫۸ بالاتر، ≥۰٫۶ معمول، بقیه زیر معمول.
5. **امتیاز فرصت** (`opportunity`): میانگین وزنی هفت مؤلفه؛ مؤلفهٔ اشباع **معکوس** می‌شود (`100 − saturation`). وزن‌ها از `state.weights`.
6. **توصیه** (`recommendations`): قواعد صریح — مسدودی کشور، فاصلهٔ <۲۰٪ تا ۵۰۰ سابسکرایبر، CTR<۴ با impressions>۰، avgViewPct<۳۵، Outlier≥۲٫۲، وقفهٔ انتشار >۹ روز، کانال قفل. هر آیتم: علت، شاهد، اقدام، اولویت، اطمینان، اثر، سختی، معیار سنجش، تاریخ بازبینی.
7. **هشدار** (`alerts`): Outlier≥۳، افت ≥۲۰٪ بازدید ۲۸ روزه نسبت به دورهٔ قبل، نزدیکی به ۵۰۰، ریسک کپی‌رایت/سیاست.

> محدودیت شناخته‌شده: برای ساعت ۳۶۵ روز انقضای واقعیِ روزبه‌روز مدل نشده (تقریب `current/365`)؛ با snapshot روزانه در آینده دقیق می‌شود.

---

## ۷) رابط کاربری — چه چیزی هست

۱۲ نما: `overview`, `channels`, `analytics`, `competitors`, `content-lab`, `growth`, `monetization`, `network`, `calendar`, `ai-studio`, `reports`, `settings`.

کنش‌های واقعی (همه کار می‌کنند):
- تغییر بازه/متریک/فیلتر و رندر مجدد نمودار
- افزودن/حذف هدف رشد + محاسبهٔ سه‌سناریویی
- افزودن کار، تغییر وضعیت کار (با مسدودسازی وضعیت‌های انتشار برای کانال قفل)
- افزودن رقیب به‌صورت «در انتظار داده» (بدون عدد حدسی)
- ساخت پکیج محتوا از یک ایده + کپی/دانلود
- ساخت پرامپت Hark/Manus + کپی
- گزارش MD + CSV ویدیوها + خروجی/ورود JSON + بازگشت به دادهٔ نمایشی
- ساخته‌شده اما بدون کنش: «چطور داده واقعی بیاورم؟» فقط راهنما نشان می‌دهد

نبودها به‌عمد: هیچ دکمهٔ تزئینی/بی‌عمل نیست؛ هر دکمه یا کار می‌کند یا وضعیت «در انتظار داده» را صادقانه می‌گوید.

---

## ۸) قفل و سیاست (خلاصهٔ اجرایی)

- `alibaghbani`: بدون وظیفهٔ انتشار/تولید، بدون پرامپت «اجرا» (خودکار به «تحقیق» تنزل)، بدون دسترسی نوشتنی در Worker.
- هیچ scraping، هیچ آمار خصوصی رقبا، هیچ اقدام خودکار.
- دادهٔ عمومی رقبا با `expires_at` (۷ روز) و cron پاک می‌شود.
- کشور از تنظیمات، نه IP. یافتهٔ ایران در سند `docs/POLICY.md`.

---

## ۹) استراتژی هر کانال (بدون عددسازی)

### PIANOVA (آموزش، انگلیسی)
- تمرکز: «مشکل مشخص + راه‌حل کوتاه و قابل آزمایش» به‌جای تیترهای کلی.
- ساختار: شورتس برای کشف (آزمون شنیداری/تصحیح یک خطا) + بلند برای عمق و ساعت تماشا.
- ریتم پیشنهادی فعلی ۳ بار در هفته فقط فرضیه است؛ با دادهٔ واقعی ۲۸ روزه بازبینی شود.
- KPI تصمیم: نگه‌داشت ۱۵ ثانیهٔ اول، بازدید نسبت به میانهٔ خود کانال، تبدیل بیننده به سابسکرایبر — نه «وایرال شدن».
- ریسک: شورتس ساعت تماشا برای آستانهٔ ۴٬۰۰۰ تولید نمی‌کند؛ اگر هدف تبلیغاتی است، بلند باید سهم داشته باشد.

### ONE HAND, ONE DREAM (برند هنری)
- تمرکز: روایت شخصی + اجرا؛ «یک دست» به‌عنوان یک جهان، نه یک محدودیت.
- فرمت‌های قابل تکرار: اقتباس یک قطعهٔ شناخته‌شده، پشت‌صحنهٔ تصمیم‌های هنری، همکاری با آهنگساز/نوازنده.
- KPI: مدت تماشا و بازگشت بیننده (وفاداری)، سپس پیشنهاد همکاری/لایسنس.
- بدون تقلید فرمت آموزشی پیانو؛ هویت مستقل.

### MUSIC RADIO 69 (موسیقی بی‌کلام)
- تمرکز: «موقعیت مصرف + مودی» (باران، کار عمیق، خواب) با موسیقی دارای حق استفادهٔ روشن.
- ریسک اصلی: کپی‌رایت و «محتوای تکراری/انبوه» → فقط آثار اصلی یا لایسنس‌دار، با مستندسازی.
- KPI: تماشای تکرارشونده و ساعت تماشا؛ رشد سابسکرایبر تابع وفاداری است نه کلیک.

### ALI BAGHBANI (هنرمند، قفل)
- فقط پایش عمومی و پیشنهاد متنی. هیچ اقدامی تا اجازهٔ صریح.
- آماده‌سازی بدون تغییر: بستهٔ «یادداشت آهنگساز» و آرشیو اجراها به‌عنوان پیشنهاد، نه انتشار.

---

## ۱۰) درآمد — واقعیت و مسیر

**واقعیت تأییدشده**: ایران در فهرست رسمی YPP نیست (بررسی ۲۰۲۶-۱۲-۱۹). بنابراین:
- «درآمد تبلیغاتی» در برنامه برای کشور IR به‌عنوان مسیر مسدود علامت می‌خورد.
- هیچ راه‌حل جعلی (سکونت/هویت/پرداخت ساختگی، دور زدن تحریم) پیشنهاد نمی‌شود.
- آستانه‌ها همچنان پایش می‌شوند چون برای مسیرهای دیگر (حمایت، لایسنس) اعتبار برند می‌سازند.

**مسیرهای جایگزین (در `engine.ALT_REVENUE`)**:
حمایت مستقیم · لایسنس موسیقی · محصول آموزشی · اسپانسرشیپ · خدمات موسیقی.
برای هر مسیر: پیش‌نیاز، هزینه، محرک، ریسک، گام بعدی، و یادآوری «شرایط پرداخت و مالیات محلی را خودت بررسی کن».
**هیچ عدد درآمدی پیش‌بینی نمی‌شود** چون ورودی واقعی (قیمت/تبدیل/تقاضا) موجود نیست.

---

## ۱۱) Hark و Manus — نحوهٔ استفاده

- مسیر: `AI Studio` → انتخاب ابزار/کانال/وظیفه/حالت → «ساخت پرامپت» → کپی.
- ۱۲ وظیفه در `prompts.TASKS` و ۳ حالت در `prompts.MODES`.
- تفاوت خروجی: Hark = پلن اجرایی گام‌به‌گام + checklist + محدودیت؛ Manus = بریف پروژه + فایل‌های `sources.md`/`findings.md`/`recommendations.md`/`next-actions.md` + اعتبارسنجی.
- هیچ رمز/توکن در پرامپت نیست؛ هیچ ادعای دسترسی تأییدنشده نمی‌شود؛ کانال قفل → حالت اجرا تنزل می‌کند.

---

## ۱۲) آزمون‌ها — چه چیزی واقعاً اجرا شد

اجرا شده (۲۰۲۶-۱۲-۱۹):
- `node --check` روی هر ۶ فایل JS: **پاس**.
- smoke test سفارشی (vm + stub): ساخت state، `growth`/`monetization`/`forecast`/`outliers`/`recommendations`/`alerts`/`kpis` برای ۴ کانال، رندر **همهٔ ۱۲ نما**، `packageFor`، `buildReport`، `prompts.build` برای کانال قفل.
  - نتیجه: **۰ خطا**؛ هیچ خروجی حاوی `undefined`/`NaN` در HTML نبود.
  - نمونه: PIANOVA `subs=820`, `views28=95,999`, `hours365≈1,180`, `shorts90≈409,995`؛ پیش‌بینی ۱٬۰۰۰ سابسکرایبر → ~۴۵ روز؛ پیش‌بینی ۳٬۰۰۰ ساعت → «بیش از ۱۰ سال» (سیگنال درست: شورتس‌محور بودن ساعت بلند نمی‌سازد).
- استقرار استاتیک: **موفق** (پیش‌نمایش در گفتگو).
- استقرار در اولین تلاش به‌دلیل ممنوعیت وب‌استوریج در iframe بلاک شد → آداپتور حافظه اضافه شد → موفق.

اجرا نشده (ادعا نکن):
- OAuth واقعی، دریافت داده از حساب، Worker روی Cloudflare، D1، cron، حذف داده.
- تست روی دستگاه واقعی/مرورگرهای مختلف، بررسی کنتراست با ابزار، Lighthouse.
- کشف خودکار رقیب و Google Trends.

---

## ۱۳) چک‌لیست پذیرش — وضعیت صادقانه

| مورد | وضعیت |
|---|---|
| چهار کانال مستقل | ✅ |
| کانال هنرمند غیرقابل‌تغییر | ✅ (UI + پرامپت + نبود scope نوشتنی) |
| نمای کلی یک‌نگاهی | ✅ |
| دریافت تحلیل خصوصی واقعی | ⛔ کد هست، اتصال/تست نشده |
| تفکیک دادهٔ عمومی از خصوصی | ✅ (برچسب منبع) |
| کشف کانال‌های نوظهور هم‌اندازه | ⚠️ مدل و فیلتر و «افزودن دستی» هست؛ کشف خودکار نه |
| تحلیل ویدیوهای رقیب | ⚠️ ساختار و Outlier با دادهٔ نمایشی |
| توصیهٔ محتوا با شاهد | ✅ (شاهد نمایشی؛ با داده واقعی همان قاعده) |
| ترندهای جاری | ⚠️ ورود دستی/تحقیق بیرونی |
| هدف رشد سفارشی | ✅ |
| شمارش معکوس بر پایهٔ رشد مشاهده‌شده | ✅ (+ هشدار داده ناکافی) |
| پایش صحیح آستانه‌های درآمد | ✅ |
| بررسی کشور/پرداخت | ✅ (ایران: مسدود، با منبع) |
| پرامپت Hark/Manus + کپی | ✅ |
| فارسی و RTL | ✅ |
| فونت وزیر | ✅ (لوکال، OFL) |
| دقت نمودار | ✅ مقیاس خطی (بدون اعوجاج) |
| ریسپانسیو | ⚠️ CSS دارد؛ تست دستگاه واقعی نشده |
| تفکیک داده نمایشی | ✅ |
| انطباق API/نگهداری | ⚠️ طراحی‌شده؛ در عمل تست نشده |
| بدون نیاز به AI پولی | ✅ |
| کد + مستندات نصب | ✅ |

---

## ۱۴) گام‌های بعدی — دقیق و به‌ترتیب

1. **آداپتور داده (بالاترین ارزش)**
   - فایل جدید `assets/js/api.js` (بعد از `engine.js` و قبل از `main.js` در `index.html` لود شود).
   - تابع `CCC.api.normalize(workerJson, channelId) → {series, metrics, reliability}`.
   - در `main.js` کنش `sync-now`: `fetch(WORKER_URL + "/api/analytics?...")`؛ در خطا `mode` را تغییر نده و پیام دقیق نشان بده.
   - قاعده: متریک نیامده = `null`، نه صفر.
2. **اتصال UI به Worker** در `settingsView`: فیلد `WORKER_URL` + دکمهٔ «آزمایش اتصال» (`/api/session`).
3. **کشف رقیب**: در `backend/worker.js` مسیر `/api/discover` اضافه کن: `channels.list(forHandle)` + `playlistItems` + `videos.list`؛ سپس میانه و Outlier در فرانت. رکورد `pending` فعلی را با داده جایگزین کن، نه اینکه عدد حدسی بنویسی.
4. **انقضای دقیق ساعت**: با `snapshots` روزانه، مجموع پنجرهٔ ۳۶۵ روز را روزبه‌روز محاسبه کن و `etaFor("hours")` را جایگزین کن.
5. **ورود دستی CTR/Impressions**: فرم CSV در تحلیل‌ها؛ با `source:"manual"` ذخیره شود.
6. **گزارش + نوتیفیکیشن**: cron هفتگی → MD در D1؛ تلگرام اختیاری (توکن در Secret).
7. **تست‌های خودکار**: `tests/smoke.mjs` با همان stub بخش ۱۲ + تست مرزی (هدف صفر، سری یک‌روزه، کانال بدون ویدیو، JSON خراب).

دستورهای لازم:

```powershell
cd creator-command-center
python -m http.server 8080
node --check assets/js/data.js
node tests/smoke.mjs           # پس از ساخت
cd backend && wrangler d1 execute ccc --file=schema.sql --remote && wrangler deploy
```

---

## ۱۵) چطور دادهٔ نمایشی را واقعی کنم

1. Worker و OAuth را طبق `docs/SETUP.md` بالا بیاور.
2. `GET /api/me/channels` → کانال‌ها و شناسه‌ها را با `state.channels[].channelId` تطبیق بده.
3. برای هر کانال: `views`, `estimatedMinutesWatched`, `averageViewDuration`, `averageViewPercentage`, `subscribersGained`, `subscribersLost` با `dimensions=day` → پر کردن `series`.
4. `metrics.hours365` = مجموع `estimatedMinutesWatched/60` روی ۳۶۵ روز **برای ویدیوهای بلند** (شورتس جدا).
5. `metrics.shorts90` = بازدید شورتس ۹۰ روز (از گزارش‌های شورتس یا تفکیک format).
6. `state.mode = "live"`، `api.lastSync`، و `reliability` هر بخش `verified`.
7. اگر متریکی نیامد: `null` + نمایش «ناموجود». هیچ صفر جایگزین نکن.

---

## ۱۶) ریسک‌ها، فرض‌ها، محدودیت‌ها

- فرض: کشور/سکونت ایران (اعلام خودت). اگر تغییر کرد، `profile.country` و بررسی YPP دوباره.
- آستانه‌های YPP و سهمیهٔ API ممکن است تغییر کنند؛ قبل از تصمیم، منبع رسمی.
- refresh token در حالت Testing گوگل کوتاه‌عمر است؛ برای تولید باید consent screen تأیید/Published شود.
- «نمونه»های رقیب و شبکه، داده واقعی ندارند و نباید به‌عنوان شاهد بیرونی نقل شوند.
- پیش‌بینی‌ها مدل‌اند؛ همبستگی ≠ علیت.
- ذخیره‌سازی در iframe پیش‌نمایش موقتی است؛ روی هاست واقعی پایدار.
- Outlier Score علت را اثبات نمی‌کند (تامبنیل، زمان، تبلیغ خارجی، موج بیرونی).

---

## ۱۷) واژه‌نامه

- **early YPP**: آستانهٔ ۵۰۰ برای حمایت/عضویت — نه درآمد تبلیغاتی.
- **امتیاز فرصت**: ۰–۱۰۰، میانگین وزنی هفت مؤلفه، وزن‌ها قابل تغییر.
- **Outlier**: بازدید ویدیو نسبت به میانهٔ همان کانال.
- **INSUFFICIENT DATA**: تاریخچهٔ کمتر از ۲۱ روز یا نرخ نامثبت.
- **قفل**: ممنوعیت هر عملیات نوشتنی روی کانال هنرمند.

---

## ۱۸) منابع (فهرست کامل)

- https://support.google.com/youtube/answer/72851
- https://support.google.com/youtube/answer/94522
- https://support.google.com/youtube/answer/7101720
- https://developers.google.com/youtube/v3/getting-started
- https://developers.google.com/youtube/v3/determine_quota_cost
- https://developers.google.com/youtube/analytics
- https://developers.google.com/youtube/analytics/channel_reports
- https://developers.google.com/youtube/analytics/metrics
- https://developers.google.com/youtube/terms/developer-policies
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/d1/platform/limits/
- https://github.com/rastikerdar/vazirmatn
- https://vidiq.com/plans/
- https://www.tubebuddy.com/pricing
- https://www.viewstats.com/pricing
- https://github.com/zainmz/Youtube-Channel-Analytics-Dashboard

---

## ۱۹) وضعیت نسخه و تغییرات بعدی را همین‌جا ثبت کن

| تاریخ | تغییر | توسط |
|---|---|---|
| ۲۰۲۶-۱۲-۱۹ | نسخهٔ ۰٫۱: فرانت ۱۲ نما، موتور، Worker، مستندات، استقرار | Computer |
|  |  |  |
| ۲۰۲۶-۱۲-۱۹ | نسخهٔ ۰٫۲: `api.js` (Data API با کلید، خطاهای فارسی، سهمیه)، ورود CSV برای CTR/Impressions، تست Worker، `tests/smoke.mjs` (۳۴ بررسی پاس)، `docs/GUIDE_FA.md`، SW شبکه‌اول، حذف کلید از خروجی JSON. تست‌شده: کلید نامعتبر + CORS روی Google واقعی. تست‌نشده: کلید معتبر، سهمیه واقعی، OAuth/Worker | Computer |

## تغییرات v0.3
- تم ساده (پیش‌فرض) و پیشرفته؛ `state.profile.theme`؛ فایل `assets/js/simple.js`.
- کشف رقبای هم‌نیچ با search.list (≈۱۱۰ واحد سهمیه) و امتیازدهی؛ ذخیره در `state.competitors` با `forChannel`.
- OAuth مرورگری (Google Identity Services) و YouTube Analytics v2 در `api.js` (آزمایش‌نشده با حساب واقعی؛ فقط mock).
- موتور پیشنهاد واقع‌گرایانه با برچسب اطمینان و حداقل ۵ ویدیو.
- تست: `node tests/smoke.mjs` ← ۶۳ مورد.
