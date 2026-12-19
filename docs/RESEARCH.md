# RESEARCH — یافته‌های تأییدشده و مقایسهٔ ابزارها

تاریخ بررسی: ۲۰۲۶-۱۲-۱۹. قیمت‌ها و پلن‌ها سریع عوض می‌شوند؛ ستون «منبع» را چک کن.

## ۱) قواعد رسمی یوتیوب

| موضوع | یافته | منبع |
|---|---|---|
| آستانهٔ درآمد تبلیغاتی | ۱٬۰۰۰ سابسکرایبر + (۴٬۰۰۰ ساعت تماشا در ۱۲ ماه یا ۱۰ میلیون بازدید شورتس در ۹۰ روز). ساعت فید شورتس در ۴٬۰۰۰ ساعت شمرده نمی‌شود. | https://support.google.com/youtube/answer/72851 |
| آستانهٔ اولیه/حمایت | ۵۰۰ سابسکرایبر + ۳ آپلود عمومی در ۹۰ روز + (۳٬۰۰۰ ساعت بلند در ۳۶۵ روز یا ۳ میلیون بازدید شورتس در ۹۰ روز) | https://support.google.com/youtube/answer/94522 |
| دسترسی کشوری YPP | فهرست رسمی مناطق؛ **ایران در فهرست نیست** | https://support.google.com/youtube/answer/7101720 |
| سهمیهٔ Data API | ۱۰٬۰۰۰ واحد/روز برای بیشتر endpointها + سقف جداگانهٔ ۱۰۰ `search.list` و ۱۰۰ `videos.insert`؛ ریست نیمه‌شب PT | https://developers.google.com/youtube/v3/determine_quota_cost |
| متریک‌های Analytics API | `views`, `estimatedMinutesWatched`, `averageViewDuration`, `averageViewPercentage`, `subscribersGained/Lost`, `likes`, `comments`, `shares`, `estimatedRevenue`, `engagedViews` … | https://developers.google.com/youtube/analytics/metrics |
| Impressions / CTR | در فهرست متریک‌های API دیده نشد → فقط استودیو/ورود دستی | همان صفحه |
| گزارش‌های کانال | dimensions/metrics قابل استفاده در `reports.query` | https://developers.google.com/youtube/analytics/channel_reports |

## ۲) زیرساخت رایگان

| مورد | سقف پلن رایگان | منبع |
|---|---|---|
| Cloudflare Workers | ۱۰۰٬۰۰۰ درخواست/روز، ۱۰ms CPU، ۵۰ subrequest/درخواست | https://developers.cloudflare.com/workers/platform/limits/ |
| Cloudflare D1 | ۵۰۰MB/DB، ۵GB/حساب، ۵۰ query در هر invocation، ۱۰ DB | https://developers.cloudflare.com/d1/platform/limits/ |
| Vazirmatn | SIL OFL 1.1 (فایل `assets/fonts/OFL.txt` در پروژه) | https://github.com/rastikerdar/vazirmatn |

نتیجه: برای یک کاربر، Workers + D1 + Pages از نظر هزینه کافی است؛ اما اگر OAuth approval یا دسترسی Cloudflare مانع شد، همان فرانت به‌صورت لوکال (فایل/سرور محلی) کار می‌کند.

## ۳) ابزارهای بازار (خلاصهٔ تصمیم)

| ابزار | رایگان | پولی | API | قضاوت برای این پروژه |
|---|---|---|---|---|
| YouTube Studio | کامل برای صاحب کانال | — | API جدا (Analytics/Data) | منبع حقیقت برای CTR/Impressions و Research؛ در برنامه «ورود دستی» |
| vidIQ | پلن Free با ۱۵۰ کردیت AI، ترند/ایده/AI Coach | Boost ~$19، Max ~$49 (تغییرپذیر) | API عمومی برای دادهٔ کانال ندارد؛ MCP برای AI | برای ایده/ترند مفید، ولی جای «موتور داده» را نمی‌گیرد |
| TubeBuddy | Free محدود | Pro/Legend (قیمت‌ها متناقض در منابع ثالث) | ندارد | A/B تست و ابزار انبوه؛ وابستگی پرچم‌دار لازم نیست |
| ViewStats | آمار عمومی کانال/ویدیو | Pro ~$49.99 | ندارد | برای تحقیق رقیب مفید؛ Outlier بدون شاهد علّی |
| Social Blade | آمار عمومی + تبلیغ | پلن‌ها | API محدود/تجاری | فقط برای نمای کلی؛ نه مبنای تصمیم |
| Google Trends | رایگان | — | API رسمی عمومی ندارد | فقط مقایسهٔ نسبی عبارت |
| Exploding Topics | محدود | پولی | ندارد | در این دور بررسی عمیق نشد |
| ChannelCrawler | محدود | پولی | ندارد | فیلتر کشف کانال؛ در این دور بررسی عمیق نشد |

نکته: منابع ثالث دربارهٔ قیمت TubeBuddy/vidIQ اختلاف زیادی داشتند؛ فقط صفحهٔ رسمی هر ابزار قابل استناد است. در برنامه هیچ قیمتی هاردکد نشده تا کهنه نشود.

منابع رسمی: https://vidiq.com/plans/ · https://www.tubebuddy.com/pricing · https://www.viewstats.com/pricing

## ۴) GitHub

جست‌وجوی `youtube analytics dashboard` نتایج کوچک و بدون لایسنس روشن برگرداند (نمونه: `zainmz/Youtube-Channel-Analytics-Dashboard`، ۱۳ ستاره، آخرین به‌روزرسانی ۲۰۲۶-۱۲-۱۳؛ و چند مخزن ۰–۱ ستاره). نتیجه:

- هیچ مخزنی به‌عنوان پایهٔ کد انتخاب نشد (لایسنس/کیفیت/نگهداری نامشخص).
- الگوهای مفید: استفاده از `playlistItems` به‌جای `search`، ذخیرهٔ snapshot روزانه، نرمال‌سازی Outlier با میانه.
- اگر روزی مخزنی اضافه شد: لایسنس، آخرین کامیت، وابستگی‌ها و نیازهای API را قبل از کپی بررسی کن.

## ۵) تصمیم معماری

- فرانت: HTML/CSS/JS کلاسیک، بدون build، بدون CDN → سبک، آفلاین، قابل میزبانی هر جا.
- نمودار: SVG دست‌ساز → کنترل کامل مقیاس، بدون وزن کتابخانه.
- بک‌اند: Cloudflare Worker + D1، رازها فقط سمت سرور.
- جایگزین: اجرای کامل لوکال؛ OAuth روی `localhost` هم ممکن است ولی refresh token و امنیت ضعیف‌تر است.
