# SETUP — ویندوز ۱۱، Cloudflare، Google Cloud، OAuth

> این مراحل نوشته شده‌اند اما در حساب تو اجرا و تأیید نشده‌اند. هر جا شکست خورد، همان‌جا را در گزارش بنویس؛ ادعای موفقیت نکن.

## ۰) پیش‌نیاز

- Windows 11 + PowerShell
- Node.js 20+ (فقط برای `wrangler`)
- حساب Google، حساب Cloudflare
- یک کانال که مالک آن هستی (برای OAuth)

## ۱) اجرای محلی رابط

```powershell
cd creator-command-center
python -m http.server 8080
Start-Process http://localhost:8080
```

بدون پایتون: فایل `index.html` را مستقیم باز کن. PWA/Service Worker در این حالت فعال نیست.

## ۲) Google Cloud

1. https://console.cloud.google.com → پروژهٔ جدید.
2. **APIs & Services → Library**:
   - «YouTube Data API v3» → Enable
   - «YouTube Analytics API» → Enable
3. **OAuth consent screen**:
   - User type: External (یا Internal اگر Workspace داری)
   - Scopes را دستی اضافه کن:
     - `https://www.googleapis.com/auth/yt-analytics.readonly`
     - `https://www.googleapis.com/auth/youtube.readonly`
   - در حالت Testing، حساب خودت را به‌عنوان Test user اضافه کن. Refresh token در حالت Testing معمولاً ۷ روزه منقضی می‌شود؛ برای استفادهٔ بلندمدت باید app تأیید/Published شود.
4. **Credentials → Create credentials → OAuth client ID → Web application**
   - Authorized redirect URI: `https://<worker>.workers.dev/auth/callback`
5. **Credentials → Create credentials → API key** (برای دادهٔ عمومی رقبا). در Production آن را محدود کن.

## ۳) Cloudflare

```powershell
npm i -g wrangler
wrangler login
cd creator-command-center/backend
wrangler d1 create ccc
# database_id را در wrangler.toml جای‌گذاری کن
wrangler d1 execute ccc --file=schema.sql --remote
```

Secretها (هرگز در فایل نگذار):

```powershell
wrangler secret put GOOGLE_CLIENT_ID
wrangler secret put GOOGLE_CLIENT_SECRET
wrangler secret put TOKEN_KEY      # رشتهٔ تصادفی بلند (رمزگذاری refresh token)
wrangler secret put STATE_SECRET    # رشتهٔ تصادفی دیگر (امضای state)
wrangler secret put YT_API_KEY
```

در `wrangler.toml` مقادیر `APP_URL`, `REDIRECT_URI`, `ALLOWED_ORIGINS`, `database_id` را با مقادیر واقعی عوض کن، سپس:

```powershell
wrangler deploy
```

فرانت‌اند:

```powershell
cd ..
npx wrangler pages deploy . --project-name creator-command-center
```

## ۴) اتصال

1. `https://<worker>.workers.dev/auth/start` را باز کن و اجازه بده.
2. `GET /api/session` باید `connected: true` بدهد.
3. `GET /api/me/channels` کانال‌های مالک را برمی‌گرداند.
4. نمونهٔ تحلیل:

```
/api/analytics?channel=UCOSuxVcSMIAqLlIFdSOU1Zw&start=2026-11-01&end=2026-12-19&metrics=views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,subscribersLost&dimensions=day
```

## ۵) کار باقی‌ماندهٔ اتصال به رابط

فرانت فعلی داده را از `state` محلی می‌خواند. برای «دادهٔ واقعی» باید یک آداپتور اضافه شود:

- فایل جدید: `assets/js/api.js`
- تابع موردنیاز: `normalizeSnapshot(workerJson, channelId) → {series:{dates,subs,views,hours,shorts}, metrics:{...}, reliability:{...}}`
- سپس در `main.js` کنش `sync-now` را به `fetch(WORKER_URL + "/api/analytics?...")` وصل کن و نتیجه را با `source:"verified"` در state بنویس.
- هر متریک را با منبعش ذخیره کن؛ اگر نیامد، `null` بگذار نه صفر.

## ۶) عیب‌یابی

| نشانه | علت محتمل |
|---|---|
| `bad_state` | `STATE_SECRET` عوض شده یا بیش از ۱۰ دقیقه گذشته |
| `token_exchange_failed` | redirect URI ناهماهنگ یا client secret غلط |
| `refresh_failed` | refresh token منقضی (حالت Testing) یا دسترسی پس گرفته شده |
| 403 از Google | API فعال نیست یا scope داده نشده |
| `missing_api_key` | `YT_API_KEY` تنظیم نشده |
| CORS | `ALLOWED_ORIGINS` با دامنهٔ Pages نمی‌خواند |
| اعداد صفر | بازه/کانال غلط؛ پاسخ خالی با شکست فرق دارد |

## ۷) پشتیبان‌گیری

- مرورگر: تنظیمات → خروجی JSON (فایل را جایی نگه دار).
- D1: `wrangler d1 export ccc --output=backup.sql --remote`
- پاک‌کردن کامل: `DELETE /api/data` + پاک‌کردن `localStorage` از تنظیمات.

## راه‌اندازی OAuth با Worker (یک بار)
1. Google Cloud Console: YouTube Data API v3 و YouTube Analytics API را فعال کن.
2. OAuth consent screen را روی In production بگذار (وگرنه توکن بعد از ۷ روز باطل می‌شود).
3. Credentials → OAuth client ID → Web application؛ Authorized redirect URI: `https://ccc-api.ali-app-1980.workers.dev/auth/callback`.
4. `https://ccc-api.ali-app-1980.workers.dev/setup` را باز کن (با APP_TOKEN) و Client ID، Client Secret و کلید YouTube را بچسبان.
5. در برنامه، تنظیمات، گام ۳ب: APP_TOKEN را یک بار وارد کن، «اتصال Google با Worker» را بزن و رضایت بده.
