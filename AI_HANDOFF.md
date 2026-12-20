# CREATOR COMMAND CENTER — AI_HANDOFF (نسخهٔ ۰٫۴، ۱۹ دسامبر ۲۰۲۶)

> سند یکپارچه و بهینه برای هوش مصنوعی. اگر این فایل را به هر AI دیگری دادی، از همین‌جا ادامه بده؛ چیزی را از صفر نساز. فایل قدیمی‌تر `MASTER_HANDOFF.md` فقط تاریخچه است.

## 0. پرامپت شروع (کپی کن)
```
تو ادامه‌دهندهٔ پروژهٔ «Creator Command Center» هستی. سند مرجع: AI_HANDOFF.md (همین فایل) و کد در ریپو.
قواعد: ۱) از صفر نساز؛ کد را بخوان و کامل کن. ۲) برای کانال واقعی هیچ عدد ساختگی ننویس؛ ناموجود = null، نه ۰؛ دادهٔ نمایشی برچسب «نمایشی» دارد.
۳) کانال alibaghbani قفل و فقط‌خواندنی است؛ فقط «پیشنهاد/IDEA» برایش مجاز است. ۴) کلیدها هرگز داخل state/JSON/گیت نروند (فقط ccc.secrets.v1).
۵) ادعای «تست‌شده» فقط وقتی که واقعاً اجرا شده؛ بخش ۹ را ببین. ۶) پس از هر تغییر: node tests/smoke.mjs ، سپس تست مرورگر، سپس انتشار. ۷) زبان رابط فارسی RTL.
```

## 1. هدف و وضعیت
اپ شخصی برای مدیریت ۴ کانال یوتیوب (فارسی، RTL، بدون بیلد، بدون سرور). مخاطب: یک نفر. نسخهٔ ۰٫۴ شامل: آمار زندهٔ عمومی (Data API)، OAuth مرورگری با ذخیرهٔ ماندگار، کشف رقبا (مستقیم/مرجع/نوظهور)، ایدهٔ وایرال هم‌نیچ با شخصی‌سازی، برنامهٔ ۳۰ روزهٔ اختصاصی هر کانال، دو تم (ساده پیش‌فرض / پیشرفته)، نمودارها.

- انتشار: https://tikyoutube.pplx.app · آینه: https://aliapp1980-code.github.io/creator-command-center/ · ریپو: https://github.com/aliapp1980-code/creator-command-center (branch main)
- کانال‌ها: `pianova` (@Pianovali، UCOSuxVcSMIAqLlIFdSOU1Zw)، `onehand` (@1hand1dream)، `musicradio69` (@musicradio69)، `alibaghbani` (@Alibaghbani1hand، **قفل**).

## 2. معماری و نقشهٔ فایل (IIFE روی `window.CCC`، ترتیب بارگذاری مهم است)
| فایل | نقش |
|---|---|
| `index.html` | پوسته؛ اسکریپت‌ها با `?v=4` (cache-busting؛ هنگام تغییر عدد را بالا ببر) |
| `assets/js/data.js` | state اولیه/دمو، `load/save`، رمزها: `SECRET_KEYS=[dataApiKey, clientId, oauth, aiKey, aiModel]` در کلید جدا `ccc.secrets.v1`؛ `save` رمزها را از `ccc.state.v1` حذف و `navigator.storage.persist()` صدا می‌زند؛ `setSecret/clearSecrets/withSecrets` |
| `engine.js` | فرمت اعداد/تاریخ فارسی، امتیاز فرصت، آستانه‌ها |
| `api.js` | YouTube Data API (`call`, `channelPublic`, `recentVideos`, `syncChannel`, `testKey`)، سهمیه با ریست روزانه، `discoverCompetitors` (مستقیم/مرجع/نوظهور)، `refreshPending`، `trendingForNiche`، OAuth GIS (`requestToken(clientId, silent)`)، `ownerSync` (Analytics + مخاطب: کشور/ترافیک/سن‌جنس)، `importCsv` (CTR/Impressions)، Worker اختیاری |
| `ai.js` | `CCC.ai`: `ask` (Gemini REST با `x-goog-api-key`، مدل پیش‌فرض `gemini-flash-latest`)، `context`، `viralPrompt`، `monthlyPrompt` |
| `plan.js` | `CCC.plan`: `monthly(state,ch,goal)`، `personalize(state,ch,trendItem)`، `toTasks` |
| `charts.js` | `bars, donut, ring, hbars` (SVG) |
| `prompts.js` | پرامپت‌های آمادهٔ ابزارهای خارجی |
| `ui.js` | تم پیشرفته (۱۲ صفحه) + `connectCard` (تنظیمات اتصال) |
| `simple.js` | تم ساده + نماهای `viral` و `monthly` (در هر دو تم رندر می‌شوند) + `viralPanel` (در آزمایشگاه محتوا هم جاسازی شده) |
| `main.js` | مسیریابی، کنش‌ها، به‌روزرسانی خودکار، تمدید بی‌صدای توکن |
| `sw.js` | PWA شبکه‌اول؛ نام کش `ccc-shell-v4` (هنگام افزودن فایل، SHELL و نسخه را به‌روز کن) |
| `tests/smoke.mjs` | ۱۱۲ تست بدون وابستگی (`node tests/smoke.mjs`) |

## 3. شمای state (کلیدهای مهم)
`profile{theme:"simple"|"pro", capacityPerWeek, country, audienceTz}`، `api{dataApiKey*, clientId*, oauth*{token,exp}, aiKey*, aiModel*, niche{chId:query}, planGoal{chId:{subs,viewsPct}}, quotaUsed, quotaDay, lastSync, lastStatus}` (* = فقط در `ccc.secrets.v1`)، `channels[]{id, brand, locked, metrics{subs,totalViews,videos,uploads90,views28,hours365,netSubs28,ctr…}, videos[]{id,title,type:"short|long",publishedAt,publishedAtFull,views,durationSec,thumb}, audience{countries,traffic,demo}, reliability{public:"api"|…}}`، `competitors[]{category:direct|emerging|reference, score, ratio, medianViews, topVideo, forChannel, isDemo, pending}`، `trends{chId:{q,at,items[{id,title,channel,views,vpd,ratio,subs,type,durationSec,score}],ai}}`، `plans{chId:{text,at}}` (فقط بازنگری AI؛ خود برنامه هر بار محاسبه می‌شود)، `tasks[]`، `ideas[]`، `audit[]`.

## 4. قابلیت‌ها (چطور کار می‌کنند)
1. **آمار زنده**: با باز شدن اپ و هر ۱۰ دقیقه (تب قابل‌مشاهده) اگر کلید باشد و آخرین همگام‌سازی >۱۰ دقیقه، `sync-all` اجرا می‌شود (≈۱۲ واحد/دور). نشان بالای صفحه: «داده واقعی: n از ۴».
2. **ماندگاری رمزها**: کلید API، Client ID، توکن OAuth و کلید AI در `ccc.secrets.v1` می‌مانند؛ import/reset/export آن‌ها را پاک نمی‌کنند؛ فقط «پاک‌کردن کلید و توکن» پاک می‌کند. توکن Google مرورگری حداکثر ۱ ساعت اعتبار دارد؛ با اولین کلیک کاربر، تمدید بی‌صدا (`prompt:"none"`) تلاش می‌شود؛ ناموفق → دکمهٔ «اتصال Google». refresh-token دائمی بدون سرور ممکن نیست.
3. **کشف رقبا**: دو `search.list` (عادی + `publishedAfter`=۳۶ ماه) ≈۲۱۰ واحد؛ نوظهور = عمر ≤۳۶ ماه و مشترک ۰٫۵×–۲× خودت؛ حداکثر ۳ نوظهور + ۵ نزدیک‌ترین؛ ۵ نتیجهٔ نهایی با ≤۲ نوظهور. امتیاز = ۷۰٪ بازدید میانه/مشترک + ۳۰٪ تداوم.
4. **ایدهٔ وایرال**: `search.list order=viewCount publishedAfter=۱۴ روز` (۱۰۰) + `videos.list` + `channels.list` (۲ واحد)؛ امتیاز = log10(بازدید/روز) + log10(بازدید/مشترک سازنده). `personalize` الگو (عدد/سؤال/چطور/مقایسه/زمان)، قالب، قلاب، تامبنیل، ریسک را می‌سازد. با کلید Gemini شخصی‌سازی عمیق‌تر؛ بدون آن «کپی پرامپت».
5. **برنامهٔ ۳۰ روزه**: تعداد/هفته = min(ظرفیت، max(2, ۱٫۲۵×آهنگ فعلی)); ترکیب بلند/شورتس از میانهٔ بازدید خودت (≥۱٫۵× → ۴۰/۶۰ یا ۷۰/۳۰ وگرنه ۵۰/۵۰)؛ روزها از میانهٔ روزهفتهٔ خودت (n≥۲ در ≥۳ روز) آمیخته با پیش‌فرض ضعیف؛ ساعت از ۱/۳ بالای ویدیوها اگر ≥۸ ویدیو با `publishedAtFull` وگرنه پیش‌فرض آزمایشی (بلند ۱۰:۰۰ / شورتس ۱۸:۰۰ به وقت مخاطب) + نمایش معادل تهران؛ ریاضی هدف با ۳ سناریوی تبدیل بازدید→مشترک (۰٫۰۵٪/۰٫۱٪/۰٫۳٪ = **فرض**) یا نرخ واقعی OAuth؛ نقاط بازبینی روز ۷/۱۴/۲۱/۳۰؛ چشم‌انداز از شتاب ۵ ویدیوی اخیر. کمتر از ۵ ویدیو → «داده کافی نیست».

## 5. هزینهٔ سهمیه (Data API، سقف ۱۰٬۰۰۰/روز)
`search.list`=۱۰۰؛ بقیه=۱. همگام‌سازی ۴ کانال ≈۱۲؛ کشف رقبا ≈۲۱۰؛ ترند ≈۱۰۳؛ `refreshPending` ≈۴ به‌ازای هر رقیب. ⚠️ ادعای «سقف جدا ۱۰۰ search در روز» در MASTER_HANDOFF تأییدنشده است؛ منبع رسمی: https://developers.google.com/youtube/v3/determine_quota_cost

## 6. قواعد صداقت
دادهٔ نمایشی برچسب دارد؛ ناموجود null؛ شمارش مشترک عمومی گرد می‌شود؛ CTR/Impressions فقط CSV؛ ساعت پخش، ترافیک و مخاطب فقط OAuth؛ ساعت و نرخ تبدیل در برنامه فرضیه‌اند؛ هیچ رشدی تضمین نمی‌شود؛ پیشنهاد ویدیوی ترند = الگو، نه کپی.

## 7. یافته‌های تحقیق (۲۰۲۶)
- شورتس در برابر بلند (۸۴ هزار ویدیو): کانال‌های فقط‌شورتس میانهٔ رشد مشترک ماهانه +۴٫۷۵٪ در برابر +۰٫۳۹٪ فقط‌بلند؛ زیر ۱۰ هزار مشترک بازدید شورتس فقط اندکی بیشتر است و ویدیوی بلند بیشتر «بریک‌اوت» می‌کند (۱۳٫۱٪ در برابر ۷٫۹٪)؛ RPM شورتس ≈ ۰٫۰۳–۰٫۱۰ دلار در برابر ۱–۱۰+ برای بلند: https://returbe.com/blog/youtube-shorts-vs-long-videos
- ترکیب: شورتس برای کشف، بلند برای تبدیل (ادعای فروشنده، اطمینان پایین): https://www.youtowire.com/blog/youtube-shorts-vs-long-videos-subscribers
- بهترین زمان: زمان جهانی وجود ندارد؛ ۱–۲ ساعت قبل از آنلاین‌شدن بینندگان خودت بگذار (Studio ← Analytics ← Audience ← When your viewers are on YouTube)؛ ثبات از ساعت دقیق مهم‌تر است: https://milx.app/en/trends/best-times-to-post-on-youtube-when-to-upload-videos-and-shorts-for-maximum-reach ؛ دیگر: https://www.iconosquare.com/blog/best-time-to-post-on-youtube · https://virev.ai/blog/best-time-to-post-on-youtube · https://www.eclincher.com/articles/best-time-to-post-on-youtube-in-2026 · https://www.dashsocial.com/blog/best-time-to-post-on-youtube
- الگوریتم ۲۰۲۶ (کشف براساس رضایت بیننده): https://air.io/en/trending/youtube-algorithm-in-2026-month-by-month-changes-that-affect-your-views · https://mubert.com/blog/youtube-algorithm-how-recommendations-work
- رشد کانال موسیقی: https://tapedit.studio/blog/first-1000-youtube-music-subscribers · https://musicproductionwiki.com/articles/how-to-grow-a-music-youtube-channel
- ابزارها: vidIQ https://hokai.io/hub/tools/vidiq · TubeBuddy https://dbotmaker.io/review/tubebuddy · Morningfame https://outlierkit.com/blog/morningfame-review · Social Blade https://socialblade.com/ · نمونهٔ متن‌باز https://github.com/sasank-in/yt-analytics-hub
- قواعد YPP: ۱٬۰۰۰ مشترک + ۴٬۰۰۰ ساعت بلند (یا ۱۰M بازدید شورتس/۹۰ روز) https://support.google.com/youtube/answer/72851 ؛ فهرست مناطق https://support.google.com/youtube/answer/7101720 (ایران در فهرست نیست؛ بررسی ۲۰۲۶-۱۲-۱۹)

## 8. پیشنهادهای سریع‌تر رسیدن به هدف (به ترتیب اثر/هزینه)
1. هر ۲ هفته «When your viewers are on YouTube» را بخوان و ساعت را در تنظیمات (اختلاف ساعت مخاطب) به‌روز کن.
2. اتصال OAuth را یک بار بزن؛ آن‌وقت نرخ تبدیل واقعی، منبع ترافیک و کشور مخاطب جایگزین فرض‌ها می‌شود.
3. CSV استودیو (CTR/Impressions) را ماهانه وارد کن؛ بزرگ‌ترین اهرم تامبنیل/عنوان.
4. تست A/B تامبنیل (Studio Test & Compare) روی ۲ ویدیو در هفتهٔ ۲.
5. هر شورتس → ویدیوی بلند مرتبط در کامنت پین‌شده/ویدیوی مرتبط؛ پلی‌لیست‌های موضوعی.
6. ۳ همکاری/دوئت با رقبای نوظهور هم‌اندازه (بخش «رقبا»).
7. Gemini (کلید رایگان AI Studio) برای شخصی‌سازی عمیق‌تر؛ یا «کپی پرامپت» در هر AI.
8. ابزار بیرونی اختیاری: vidIQ/TubeBuddy (کلمه‌کلیدی و امتیاز)، Social Blade (روند عمومی)، Morningfame (روند روزانه).
9. Cloudflare Worker برای OAuth با refresh-token دائمی و cron همگام‌سازی (در این سشن دسترسی Cloudflare نبود؛ طرح در `docs/SETUP.md` و `backend/`).
10. ثبت هفتگی «مشترک جدید به‌ازای هر ۱۰۰۰ بازدید» برای کالیبره‌کردن ریاضی هدف.

## 9. وضعیت تست (صادقانه)
- **تست‌شده**: ۱۱۲ تست smoke (طبقه‌بندی خطا، sync با پاسخ ساختگی، CSV، کشف رقبای نوظهور با fetch ساختگی، ترند، برنامهٔ ماهانه برای هر ۴ کانال، رندر نماها در هر دو تم، ماندگاری/پاک‌شدن رمزها، پارس مخاطب OAuth با پاسخ ساختگی)؛ تست مرورگر دسکتاپ و موبایل (۳۷۵px).
- **تست‌نشده (نیاز به اعتبار واقعی کاربر)**: کلید واقعی YouTube و مصرف واقعی سهمیه، OAuth/Analytics واقعی (دامنهٔ `tikyoutube.pplx.app` باید در Authorized JavaScript origins کلاینت OAuth باشد)، پاسخ واقعی Gemini، تمدید بی‌صدای توکن در مرورگرهای مختلف، فیلتر/CORS در ایران.
- **نبود دسترسی**: Cloudflare.

## 10. انتشار
`rsync -a --delete --exclude .git <src>/ <site>/` → commit (trailer `Co-authored-by: Perplexity <noreply@perplexity.ai>`) → `git push origin main` (Pages خودکار) → deploy و publish روی `tikyoutube.pplx.app`. هنگام تست: کش مرورگر را غیرفعال کن یا `?v=N` را بالا ببر.

## 11. نقشهٔ ادامه
فوری: وارد کردن کلید واقعی و تست کامل؛ OAuth واقعی. بعد: Worker با refresh-token؛ ذخیرهٔ تاریخچهٔ روزانهٔ آمار (IndexedDB) برای نمودار رشد واقعی؛ مقایسهٔ برنامه با واقعیت در نقاط روز ۷/۱۴/۲۱/۳۰؛ هشدار وقتی ویدیوی رقیب outlier شد؛ خروجی PDF برنامهٔ ماه.

## 12. پرامپت‌های آمادهٔ ادامه با AI دیگر
- «`AI_HANDOFF.md` و `assets/js/plan.js` را بخوان؛ الگوریتم انتخاب ساعت را با تاریخچهٔ واقعی OAuth بهتر کن بدون شکستن تست‌ها.»
- «یک Cloudflare Worker بنویس که OAuth code-flow با refresh-token را نگه دارد و endpoint فقط‌خواندنی `/api/session` بدهد؛ سازگار با `api.workerSession`.»
- «تست smoke را برای سناریوی انقضای توکن و quota=۰ گسترش بده.»

## 13. نسخهٔ ۰٫۵: Cloudflare Worker (واسطهٔ OAuth و تمدید دائمی)
- Worker مستقر: `https://ccc-api.ali-app-1980.workers.dev` (اسکریپت `ccc-api`، D1 با نام `ccc`، cron روزانه). کد: `backend/worker.js`، شما: `backend/schema.sql`.
- راز‌ها (APP_TOKEN، TOKEN_KEY، STATE_SECRET) فقط در Cloudflare و پیش مالک‌اند؛ هرگز در git/state نیستند. Client ID/Secret گوگل و کلید YouTube با AES-GCM در D1 جدول `config` ذخیره می‌شوند و از صفحهٔ `/setup` وارد می‌شوند.
- مسیرها: `/health`، `/setup`، `/auth/start?t=APP_TOKEN`، `/auth/callback`، `/api/session`، `/api/token` (توکن تازهٔ یک‌ساعته)، `/api/yt/<channels|videos|playlistItems|search>`، `DELETE /api/data`. همهٔ `/api/*` هدر `x-app-token` می‌خواهند.
- فرانت: `api.workerReady/hasData/workerFetch/workerToken`؛ اگر کلید مرورگر نباشد ولی Worker+APP_TOKEN باشد، `api.call` از پروکسی استفاده می‌کند؛ `workerRenew` در main.js هنگام باز شدن و هر ۴۵ دقیقه توکن می‌گیرد و `ownerSync` اجرا می‌کند.
- تمدید دائمی فقط وقتی پایدار است که صفحهٔ رضایت OAuth روی In production باشد (در Testing توکن بعد از ۷ روز باطل می‌شود).
- تست‌ها: ۱۱۸ تست smoke با Worker ساختگی؛ تست با کلید واقعی YouTube و ورود واقعی Google هنوز انجام نشده (نیازمند کلید/Client مالک).

## 14. وضعیت راه‌اندازی (۲۰ دسامبر ۲۰۲۶)
- APP_TOKEN در Cloudflare چرخانده شد (مقدار فقط پیش مالک؛ در گیت نیست). Client ID/Secret/YouTube key در `/setup` ثبت شد.
- Google Cloud پروژهٔ `ali-media-radar`: origin `https://tikyoutube.pplx.app`، redirect `https://ccc-api.ali-app-1980.workers.dev/auth/callback`، scopeهای `youtube.readonly` و `yt-analytics.readonly`، وضعیت In production (تأییدنشده؛ هشدار unverified عادی است).
- صفحات حقوقی: Worker جدا `ccc-legal` → `https://ccc-legal.ali-app-1980.workers.dev/privacy` و `/terms`.
- تست واقعی انجام‌شده: `/api/session` connected=true؛ `/api/yt/channels` با کلید واقعی؛ Analytics برای PIANOVA از طریق Worker؛ دکمه‌های «آزمایش Worker» و «گرفتن توکن و آمار خصوصی» در برنامه.
- محدودیت: OAuth فقط کانال‌های متعلق به حساب وارد‌شده را می‌دهد (PIANOVA). سه کانال دیگر اگر حساب/Brand جدا دارند باید جدا وصل شوند.

## 15. نسخهٔ v6: رشد واقعی و افزودن کانال (۲۰ دسامبر ۲۰۲۶)
- `assets/js/history.js` (CCC.hist): عکس روزانهٔ آمار عمومی در `state.history[channelId]` (فقط کانال‌های با داده API واقعی)، ادغام با تاریخچهٔ Worker و سری روزانهٔ Analytics (`ch.oauthSeries`، تا ۳۶۵ روز). بدون نقطهٔ ساختگی؛ نبود داده = null.
- `assets/js/trend.js`: صفحهٔ «رشد واقعی» (مسیر `#trend` در هر دو تم) و کارت «افزودن کانال» (لینک، @handle یا UC…؛ `CCC.api.addChannel/removeChannel/parseChannelInput`). کانال‌های افزوده‌شده `userAdded:true` دارند و قابل حذفاند؛ کانال alibaghbani و چهار کانال اصلی حذف‌نشدنی‌اند.
- Worker v3: `POST /api/watch {ids}`، `GET /api/history?ids=`، کرون روزانه جدول `daily_stats` را پر می‌کند (جدول `snapshots` قدیمی schema.sql دست‌نخورده است).
- تست: `node tests/smoke.mjs` (۲۱۳ مورد).
