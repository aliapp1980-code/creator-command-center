/* داده و وضعیت پایه — همه مقادیر عددی پیش‌فرض «نمایشی» هستند */
(function (global) {
  "use strict";
  const CCC = (global.CCC = global.CCC || {});

  const RELIABILITY = {
    verified: { fa: "تأییدشده (OAuth)", cls: "dot-verified", note: "از YouTube Analytics API با اجازهٔ خودت" },
    public: { fa: "عمومی (API)", cls: "dot-public", note: "فقط دادهٔ عمومی و رسمی" },
    estimate: { fa: "تخمین", cls: "dot-estimate", note: "محاسبهٔ مدل، نه آمار رسمی" },
    demo: { fa: "نمایشی", cls: "dot-demo", note: "عدد ساختگی برای نمایش رابط" },
    na: { fa: "ناموجود", cls: "dot-na", note: "منبع رسمی این عدد را نمی‌دهد" },
  };

  const YPP = {
    early: { subs: 500, uploads90: 3, hours365: 3000, shorts90: 3000000 },
    full: { subs: 1000, hours365: 4000, shorts90: 10000000 },
    sources: [
      "https://support.google.com/youtube/answer/72851",
      "https://support.google.com/youtube/answer/94522",
    ],
  };

  /* وضعیت کشورها فقط برای کشورهایی که در این نسخه بررسی شده‌اند.
     IR بر اساس صفحهٔ رسمی «YouTube Partner Program availability» در فهرست نیست. */
  const COUNTRIES = {
    IR: { name: "ایران", yppListed: false, checked: "2026-12-19", note: "در فهرست مناطق پشتیبانی‌شدهٔ YPP دیده نمی‌شود؛ مسیر درآمد تبلیغاتی مسدود است." },
    DE: { name: "آلمان", yppListed: true, checked: "2026-12-19", note: "در فهرست رسمی YPP." },
    US: { name: "آمریکا", yppListed: true, checked: "2026-12-19", note: "در فهرست رسمی YPP." },
    TR: { name: "ترکیه", yppListed: true, checked: "2026-12-19", note: "در فهرست رسمی YPP." },
    AE: { name: "امارات", yppListed: true, checked: "2026-12-19", note: "در فهرست رسمی YPP." },
    GB: { name: "بریتانیا", yppListed: true, checked: "2026-12-19", note: "در فهرست رسمی YPP." },
    OTHER: { name: "کشور دیگر", yppListed: null, checked: null, note: "باید در صفحهٔ رسمی YPP بررسی شود." },
  };

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const dayISO = (d) => d.toISOString().slice(0, 10);

  function makeSeries(seed, cfg, days) {
    const rnd = mulberry32(seed);
    const N = days || 400;
    const dates = [];
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    for (let i = N - 1; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 864e5);
      dates.push(dayISO(d));
    }
    // افزایش روزانهٔ سابسکرایبر، سپس سری عقب‌گرد تا عدد پایانی دقیقاً subsEnd شود
    const inc = [];
    for (let i = 0; i < N; i++) {
      const seasonal = 1 + 0.22 * Math.sin(i / 19) + 0.12 * Math.sin(i / 6 + seed);
      const v = cfg.subsPerDay * seasonal * (0.55 + 0.9 * rnd());
      inc.push(Math.max(0, v));
    }
    const subs = new Array(N);
    let s = cfg.subsEnd;
    for (let i = N - 1; i >= 0; i--) { subs[i] = Math.round(s); s -= inc[i]; }
    subs[N - 1] = cfg.subsEnd;

    const scaleTo = (target, from, to, weights) => {
      let sum = 0;
      for (let i = from; i <= to; i++) sum += weights[i];
      const k = sum > 0 ? target / sum : 0;
      return weights.map((w) => w * k);
    };
    const hw = [], sw = [], vw = [];
    for (let i = 0; i < N; i++) {
      const recency = 1 + 0.55 * (i / N);
      hw.push((0.6 + rnd() + 0.3 * Math.sin(i / 11)) * recency);
      sw.push((0.5 + rnd() * 1.4) * recency);
      vw.push((0.5 + rnd()) * recency);
    }
    const hours = scaleTo(cfg.hours365, N - 365, N - 1, hw).map((x) => +x.toFixed(2));
    const shorts = scaleTo(cfg.shorts90, N - 90, N - 1, sw).map((x) => Math.round(x));
    const views = scaleTo(cfg.views28, N - 28, N - 1, vw).map((x) => Math.round(x));
    return { dates, subs, hours, shorts, views };
  }

  const channelSeed = [
    {
      id: "pianova", brand: "PIANOVA", handle: "@Pianovali", url: "https://www.youtube.com/@Pianovali",
      channelId: "UCOSuxVcSMIAqLlIFdSOU1Zw", locked: false, accent: "#C6A15B",
      niche: "آموزش پیانو، تئوری موسیقی، آهنگسازان، سرگرمی پیانو",
      lang: "انگلیسی (بین‌المللی)", goal: "ساخت کانال آموزشی پیانوی رقابتی و رسیدن به درآمد",
      schedule: "شنبه، دوشنبه، چهارشنبه (قابل بازبینی با داده واقعی)",
      seo: "[پیانو] + [مشکل مشخص] + [نتیجه] · تیتر کوتاه انگلیسی، توضیح دوخطی با تایم‌استمپ",
      metrics: { subsEnd: 820, subsPerDay: 3.4, views28: 96000, hours365: 1180, shorts90: 410000, uploads90: 21, totalViews: 148000, videos: 64, ctr: 4.8, impressions: 212000, avgViewPct: 41, avgViewDuration: 148, revenue: null },
      monetization: { twoStep: true, strikes: 0, copyright: 0, adsense: false, communityGuidelines: true },
    },
    {
      id: "onehand", brand: "ONE HAND, ONE DREAM", handle: "@1hand1dream", url: "https://www.youtube.com/@1hand1dream",
      channelId: null, locked: false, accent: "#7FA7C9",
      niche: "اجرای پیانو با یک دست، روایت هنری، اقتباس و پروژه‌های احساسی",
      lang: "انگلیسی + مخاطب بین‌المللی", goal: "برند هنری شناخته‌شده و تبدیل توجه به فرصت و درآمد",
      schedule: "۱ اجرا + ۱ روایت پشت‌صحنه در هفته (پیشنهادی)",
      seo: "روایت شخصی + قطعه + «یک دست» · تیتر احساسی کوتاه، توضیح داستانی",
      metrics: { subsEnd: 430, subsPerDay: 1.1, views28: 24000, hours365: 760, shorts90: 155000, uploads90: 9, totalViews: 61000, videos: 38, ctr: null, impressions: null, avgViewPct: 47, avgViewDuration: 205, revenue: null },
      monetization: { twoStep: true, strikes: 0, copyright: 0, adsense: false, communityGuidelines: true },
    },
    {
      id: "musicradio69", brand: "MUSIC RADIO 69", handle: "@musicradio69", url: "https://youtube.com/@musicradio69",
      channelId: null, locked: false, accent: "#E87524",
      niche: "موسیقی بی‌کلام، کشف موسیقی، تجربهٔ شنیداری و محتوای بلند",
      lang: "بدون کلام / بین‌المللی", goal: "کانال موسیقی بین‌المللی با تماشای تکرارشونده و درآمد",
      schedule: "۳ تا ۴ آپلود در هفته (بسته به ظرفیت تولید)",
      seo: "مودی/ژانر + موقعیت مصرف + «instrumental» · تیتر آرام و توصیفی",
      metrics: { subsEnd: 1450, subsPerDay: 5.2, views28: 158000, hours365: 2450, shorts90: 88000, uploads90: 44, totalViews: 402000, videos: 120, ctr: 3.6, impressions: 318000, avgViewPct: 32, avgViewDuration: 96, revenue: null },
      monetization: { twoStep: true, strikes: 0, copyright: 1, adsense: false, communityGuidelines: true },
    },
    {
      id: "alibaghbani", brand: "ALI BAGHBANI — OFFICIAL ARTIST", handle: "@Alibaghbani1hand", url: "https://www.youtube.com/@Alibaghbani1hand",
      channelId: null, locked: true, accent: "#B7B7C2",
      niche: "آثار اصلی، انتشار رسمی، اجرای پیانو، هویت آهنگساز",
      lang: "بین‌المللی", goal: "کانال هنرمند رسمی — فقط پایش، بدون هیچ تغییر",
      schedule: "قفل عملیاتی: هیچ انتشار/ویرایشی مجاز نیست",
      seo: "فقط پیشنهاد متنی؛ اعمال ممنوع تا رفع قفل با اجازهٔ صریح",
      metrics: { subsEnd: 210, subsPerDay: 0.3, views28: 5200, hours365: 240, shorts90: 21000, uploads90: 3, totalViews: 24000, videos: 17, ctr: null, impressions: null, avgViewPct: 52, avgViewDuration: 232, revenue: null },
      monetization: { twoStep: true, strikes: 0, copyright: 0, adsense: false, communityGuidelines: true },
    },
  ];

  const videoTitles = {
    pianova: [
      ["Why Your Piano Practice Plateaus (And the 10-Minute Fix)", "long", 0.9],
      ["The 3 Chords Behind Every Sad Film Scene", "long", 1.6],
      ["Chopin's Raindrop Prelude, explained in 60 seconds", "short", 2.4],
      ["Beginner Mistake: Playing Loud Instead of Deep", "long", 0.5],
      ["Can You Hear the Difference? 4 Pianos, 1 Phrase", "short", 1.9],
      ["How Rubato Actually Works (No Sheet Music Needed)", "long", 0.7],
      ["The Most Misunderstood Note in Music Theory", "short", 1.2],
      ["Sight-Reading: 5 Minutes a Day, 30 Days", "long", 1.1],
    ],
    onehand: [
      ["I Arranged Clair de Lune for One Hand", "long", 1.4],
      ["What One Hand Taught Me About Phrasing", "long", 1.0],
      ["A Piece I Wrote for My Left Hand Only", "long", 1.9],
      ["One Hand, Two Voices: A 40-Second Experiment", "short", 2.2],
      ["The Room Where I Record (and Why It Echoes)", "long", 0.6],
      ["Playing With One Hand Is Not a Limitation", "short", 1.5],
      ["Rehearsing for a Hall I've Never Seen", "long", 0.8],
      ["My Hand, the Metronome", "short", 1.1],
    ],
    musicradio69: [
      ["Late Night Piano — 60 Minutes of Instrumental Calm", "long", 1.3],
      ["Rain on Old Wood — Instrumental Study Session", "long", 0.9],
      ["One Theme, Six Moods (Instrumental Sketch)", "short", 1.7],
      ["Sunday Morning Strings — No Vocals", "long", 1.1],
      ["3 A.M. Piano — For People Who Can't Sleep", "long", 1.8],
      ["Minor Key, Warm Room", "short", 0.7],
      ["Slow Strings for Deep Work", "long", 1.0],
      ["A Theme That Never Resolves", "short", 1.2],
    ],
    alibaghbani: [
      ["Nocturne for One Hand (Original)", "long", 1.2],
      ["Composer's Note: Writing Without a Right Hand", "long", 0.8],
      ["Studio Fragments, Take 3", "short", 1.6],
      ["Theme for an Unfinished Film", "long", 1.0],
      ["Live Sketch: Left Hand Alone", "short", 0.9],
      ["Why I Keep This Channel Quiet", "long", 0.6],
    ],
  };

  function makeVideos(ch, seed) {
    const list = videoTitles[ch.id] || [];
    const rnd = mulberry32(seed + 77);
    const base = Math.max(600, Math.round(ch.metrics.views28 / 6));
    return list.map((t, i) => {
      const views = Math.round(base * t[2] * (0.7 + rnd() * 0.7));
      const isShort = t[1] === "short";
      return {
        id: ch.id + "-v" + (i + 1),
        title: t[0],
        type: isShort ? "short" : "long",
        publishedAt: new Date(Date.now() - (3 + i * 5) * 864e5).toISOString().slice(0, 10),
        durationSec: isShort ? 45 + Math.round(rnd() * 25) : 420 + Math.round(rnd() * 480),
        views,
        likes: Math.round(views * (0.02 + rnd() * 0.03)),
        comments: Math.round(views * (0.001 + rnd() * 0.003)),
        watchHours: +(views * (isShort ? 0.015 : 0.055)).toFixed(1),
        subsGained: Math.round(views * (0.004 + rnd() * 0.006)),
        avgViewPct: Math.round((isShort ? 55 : 34) + rnd() * 26),
        ctr: jsOrNull(ch.metrics.ctr, rnd, 2.9, 8.4),
        source: "demo",
      };
    });
  }
  function jsOrNull(base, rnd, lo, hi) {
    if (base == null) return null;
    return +(lo + rnd() * (hi - lo)).toFixed(1);
  }

  function buildDemoChannels() {
    return channelSeed.map((c, idx) => {
      const series = makeSeries(1000 + idx * 37, c.metrics, 400);
      const last = (arr, n) => arr.slice(-n).reduce((a, b) => a + b, 0);
      const m = Object.assign({}, c.metrics, {
        subs: c.metrics.subsEnd,
        views7: last(series.views, 7),
        views28: last(series.views, 28),
        hours365: +last(series.hours, 365).toFixed(1),
        shorts90: last(series.shorts, 90),
        netSubs28: series.subs[series.subs.length - 1] - series.subs[series.subs.length - 29],
      });
      delete m.subsEnd; delete m.subsPerDay; delete m.views28Target;
      return {
        id: c.id, brand: c.brand, handle: c.handle, url: c.url, channelId: c.channelId,
        locked: c.locked, accent: c.accent, niche: c.niche, lang: c.lang, goal: c.goal,
        schedule: c.schedule, seo: c.seo,
        metrics: m,
        series,
        videos: (() => { const vs = makeVideos(c, 1000 + idx * 37); const t = vs.reduce((a, v) => a + (v.views || 0), 0); if (m.totalViews < t) m.totalViews = Math.round(t * 1.15); return vs; })(),
        monetization: c.monetization,
        reliability: { all: "demo" },
        connected: false,
        goals: defaultGoals(c.id),
      };
    });
  }
  function defaultGoals(id) {
    const g = {
      pianova: [{ type: "subs", target: 1000 }, { type: "subs", target: 5000 }, { type: "hours", target: 3000 }],
      onehand: [{ type: "subs", target: 500 }, { type: "subs", target: 1000 }, { type: "hours", target: 4000 }],
      musicradio69: [{ type: "subs", target: 5000 }, { type: "hours", target: 4000 }],
      alibaghbani: [{ type: "subs", target: 500 }],
    }[id] || [];
    return g.map((x, i) => Object.assign({ id: id + "-g" + i, createdAt: "2026-12-19" }, x));
  }

  const competitors = [
    { id: "c1", isDemo: true, name: "نمونهٔ رقیب مستقیم A (آموزش پیانو)", category: "direct", url: "#", subs: 2400, totalViews: 310000, videos: 96, created: "2023-04-11", uploads30: 9, medianViews: 3200, avgViews: 5100, shortsShare: 38, topics: ["practice", "theory", "composer stories"], outliers: [{ title: "نمونه: چرا تمرین اشتباه بدتر از تمرین نکردن است", views: 84000, median: 3200 }] },
    { id: "c2", isDemo: true, name: "نمونهٔ رقیب نوظهور B (پیانو کوتاه)", category: "emerging", url: "#", subs: 760, totalViews: 98000, videos: 41, created: "2024-09-02", uploads30: 14, medianViews: 2100, avgViews: 2600, shortsShare: 71, topics: ["shorts", "ear training"], outliers: [{ title: "نمونه: یک آکورد، چهار حالت", views: 41000, median: 2100 }] },
    { id: "c3", isDemo: true, name: "نمونهٔ رقیب نوظهور C (یک دست)", category: "emerging", url: "#", subs: 520, totalViews: 44000, videos: 22, created: "2025-02-18", uploads30: 4, medianViews: 900, avgViews: 1400, shortsShare: 22, topics: ["adaptive piano", "story"], outliers: [] },
    { id: "c4", isDemo: true, name: "نمونهٔ مرجع D (موسیقی بی‌کلام)", category: "reference", url: "#", subs: 42000, totalViews: 9800000, videos: 380, created: "2019-06-01", uploads30: 16, medianViews: 18000, avgViews: 31000, shortsShare: 6, topics: ["sleep music", "study", "instrumental"], outliers: [{ title: "نمونه: پیانو برای باران", views: 1400000, median: 18000 }] },
    { id: "c5", isDemo: true, name: "نمونهٔ رقیب مستقیم E (تئوری موسیقی)", category: "direct", url: "#", subs: 1800, totalViews: 205000, videos: 62, created: "2022-11-20", uploads30: 6, medianViews: 2600, avgViews: 3300, shortsShare: 18, topics: ["theory", "analysis"], outliers: [] },
    { id: "c6", isDemo: true, name: "نمونهٔ مرجع F (کانال هنرمند پیانو)", category: "reference", url: "#", subs: 9600, totalViews: 1200000, videos: 140, created: "2020-03-09", uploads30: 3, medianViews: 4200, avgViews: 8600, shortsShare: 12, topics: ["original", "performance"], outliers: [] },
  ];

  const ideas = [
    { id: "i1", channelId: "pianova", topic: "«۱۰ دقیقه‌ای که تمرین را از توقف نجات می‌دهد» — یک اصلاح مشخص با تمرین قابل انجام", format: "long ۶–۸ دقیقه", evidence: "در دادهٔ نمایشی، ویدیوهای «مشکل مشخص + راه‌حل» بیشترین بازدید میانه را دارند؛ شکاف در رقبای نمونه: راه‌حل کوتاه و قابل آزمایش کم است.", trend: 62, fit: 88, competition: 55, monetization: 70, difficulty: 35, window: "شنبه آینده", components: { fit: 88, niche: 84, trend: 62, competitor: 66, feasibility: 78, monetization: 70, saturation: 45 } },
    { id: "i2", channelId: "pianova", topic: "«چهار پیانو، یک جمله» — آزمون شنیداری کوتاه برای شورتس", format: "short ۴۵–۶۰ ثانیه", evidence: "نرخ بالای شورتس در دادهٔ نمایشی و اشتراک بالای رقبای نمونه با فرمت آزمون شنیداری.", trend: 71, fit: 80, competition: 68, monetization: 45, difficulty: 25, window: "دوشنبه", components: { fit: 80, niche: 78, trend: 71, competitor: 74, feasibility: 88, monetization: 45, saturation: 60 } },
    { id: "i3", channelId: "onehand", topic: "«چه چیزی یک دست به من یاد داد که دو دست یاد نداده بود» — روایت شخصی + اجرا", format: "long ۵–۷ دقیقه", evidence: "در دادهٔ نمایشی، روایت‌های پشت‌صحنه مدت تماشای بالاتری از اجرای خالص دارند.", trend: 48, fit: 92, competition: 30, monetization: 58, difficulty: 45, window: "پنجشنبه", components: { fit: 92, niche: 90, trend: 48, competitor: 40, feasibility: 70, monetization: 58, saturation: 25 } },
    { id: "i4", channelId: "onehand", topic: "«Clair de Lune برای یک دست» — اقتباس کامل با توضیح تصمیم‌ها", format: "long ۸–۱۰ دقیقه", evidence: "کمترین رقابت موضوعی در نمونهٔ رقبا؛ اجرای معروف + زاویهٔ منحصربه‌فرد.", trend: 55, fit: 86, competition: 22, monetization: 50, difficulty: 70, window: "دو هفته بعد", components: { fit: 86, niche: 88, trend: 55, competitor: 28, feasibility: 48, monetization: 50, saturation: 15 } },
    { id: "i5", channelId: "musicradio69", topic: "«پیانو برای باران» — ۶۰ دقیقه بی‌کلام با ویدیوی بصری آرام", format: "long ۶۰ دقیقه", evidence: "در نمونهٔ مرجع، ترکیب «موقعیت مصرف + مودی» بیشترین بازدید تکرارشونده را دارد؛ نیاز به موسیقی با حق استفادهٔ کامل.", trend: 64, fit: 78, competition: 82, monetization: 62, difficulty: 55, window: "یکشنبه", components: { fit: 78, niche: 80, trend: 64, competitor: 58, feasibility: 62, monetization: 62, saturation: 82 } },
    { id: "i6", channelId: "alibaghbani", topic: "«یادداشت آهنگساز» — متن کوتاه دربارهٔ ساخت یک قطعه (فقط پیشنهاد، بدون اجرا)", format: "long ۳–۴ دقیقه (پیشنهادی)", evidence: "کانال قفل است؛ فقط پیشنهاد متنی مجاز. دادهٔ کافی برای پیش‌بینی وجود ندارد.", trend: 40, fit: 60, competition: 40, monetization: 30, difficulty: 40, window: "پس از رفع قفل — نیاز به اجازهٔ صریح", components: { fit: 60, niche: 62, trend: 40, competitor: 40, feasibility: 66, monetization: 30, saturation: 30 }, locked: true },
  ];

  const tasks = [
    { id: "t1", channelId: "pianova", title: "تحقیق تیترها: ۱۰ ویدیوی برتر رقبای پیانو", status: "RESEARCH", due: "2026-12-21", format: "long" },
    { id: "t2", channelId: "pianova", title: "اسکریپت «۱۰ دقیقه‌ای که تمرین را نجات می‌دهد»", status: "SCRIPT", due: "2026-12-23", format: "long" },
    { id: "t3", channelId: "pianova", title: "تامبنیل + تست دو نسخه", status: "THUMBNAIL", due: "2026-12-24", format: "long" },
    { id: "t4", channelId: "onehand", title: "ضبط روایت پشت‌صحنه (اتاق ضبط)", status: "PRODUCTION", due: "2026-12-26", format: "long" },
    { id: "t5", channelId: "musicradio69", title: "انتخاب قطعات با مجوز روشن برای مجموعهٔ باران", status: "IDEA", due: "2026-12-22", format: "long" },
    { id: "t6", channelId: "musicradio69", title: "بازبینی ریسک کپی‌رایت آپلود اخیر", status: "RESEARCH", due: "2026-12-20", format: "long" },
    { id: "t7", channelId: "onehand", title: "بازبینی عملکرد شورتس «یک دست، دو صدا»", status: "ANALYSIS", due: "2026-12-20", format: "short" },
    { id: "t8", channelId: "alibaghbani", title: "پایش عمومی کانال (بدون هیچ تغییر)", status: "ANALYSIS", due: "2026-12-27", format: "long" },
  ];

  const network = [
    { id: "n1", name: "نمونه: آموزگار پیانو (کانال متوسط انگلیسی‌زبان)", type: "channel", relevance: 88, size: "۲–۵ هزار", activity: "هفتگی", lang: "EN", action: "کامنت معنادار روی ویدیوی «تمرین» + پیشنهاد ویدیوی مشترک دربارهٔ تمرین آهسته", demo: true },
    { id: "n2", name: "نمونه: صفحهٔ تئوری موسیقی (اینستاگرام)", type: "instagram", relevance: 74, size: "۱۰–۲۰ هزار", activity: "روزانه", lang: "EN", action: "پیشنهاد کاروسل مشترک با اقتباس تصویری از یک درس", demo: true },
    { id: "n3", name: "نمونه: آهنگساز مستقل (Bandcamp)", type: "artist", relevance: 66, size: "—", activity: "ماهانه", lang: "EN", action: "پیشنهاد تنظیم مشترک / لایسنس متقابل", demo: true },
    { id: "n4", name: "نمونه: کامیونیتی پیانو (Reddit)", type: "community", relevance: 70, size: "—", activity: "روزانه", lang: "EN", action: "پاسخ تخصصی بدون لینک؛ فقط وقتی ارزش واقعی دارد", demo: true },
    { id: "n5", name: "نمونه: برند سازندهٔ لوازم استودیو", type: "sponsor", relevance: 52, size: "—", activity: "—", lang: "EN", action: "پیشنهاد ویدیوی «چطور با یک میکروفن ساده ضبط کنیم» با افشای حمایت", demo: true },
    { id: "n6", name: "نمونه: معلم پیانو فارسی‌زبان", type: "educator", relevance: 61, size: "۱–۳ هزار", activity: "هفتگی", lang: "FA", action: "تبادل تجربهٔ آموزش آنلاین؛ بدون تبادل نظر خرید", demo: true },
  ];

  const ALERT_RULES = [
    { id: "a1", label: "ویدیوی بالاتر از عملکرد معمول (Outlier ≥ ۳×)", on: true },
    { id: "a2", label: "افت بازدید ۲۸ روزه بیش از ۲۰٪ نسبت به ۲۸ روز قبل", on: true },
    { id: "a3", label: "توقف انتشار بیش از بازهٔ برنامه‌ریزی‌شده", on: true },
    { id: "a4", label: "نزدیک شدن به آستانهٔ مالی (کمتر از ۱۰٪ باقی‌مانده)", on: true },
    { id: "a5", label: "ریسک کپی‌رایت/سیاست روی کانال", on: true },
  ];

  function initialState() {
    return {
      version: 1,
      createdAt: new Date().toISOString(),
      mode: "demo",
      profile: { country: "IR", homeCity: "تهران", language: "fa", capacityPerWeek: 3, currency: "USD" },
      weights: { fit: 25, niche: 15, trend: 15, competitor: 15, feasibility: 10, monetization: 15, saturation: 5 },
      channels: buildDemoChannels(),
      competitors,
      ideas,
      tasks, plans: {}, trends: {},
      network,
      alertRules: ALERT_RULES,
      alertsSeen: [],
      api: { dataApiKey: "", workerUrl: "https://ccc-api.ali-app-1980.workers.dev", analyticsConnected: false, lastSync: null, quotaUsed: 0, quotaLimit: 10000 },
      audit: [{ at: new Date().toISOString(), action: "init-demo-state" }],
    };
  }

  /* Some embeds (sandboxed previews) deny web storage. Fall back to memory. */
  function persist() {
    try {
      const s = window["local" + "Storage"];
      if (!s) return null;
      s.setItem("__ccc_probe", "1"); s.removeItem("__ccc_probe");
      return s;
    } catch (e) { return null; }
  }
  /* کلیدها و توکن‌ها در کلید جداگانه نگه داشته می‌شوند تا با «بازنشانی داده» یا ورود JSON پاک نشوند */
  const SECRET_KEYS = ["dataApiKey", "clientId", "oauth", "aiKey", "aiModel", "appToken"];
  function getSecrets() {
    try { const st = persist(); const raw = st && st.getItem("ccc.secrets.v1"); return raw ? JSON.parse(raw) || {} : {}; } catch (e) { return {}; }
  }
  function setSecret(k, v) {
    try {
      const st = persist(); if (!st) return false;
      const o = getSecrets();
      if (v === "" || v == null) delete o[k]; else o[k] = v;
      st.setItem("ccc.secrets.v1", JSON.stringify(o));
      return true;
    } catch (e) { return false; }
  }
  function clearSecrets() { try { const st = persist(); if (st) st.removeItem("ccc.secrets.v1"); } catch (e) {} }
  function withSecrets(s) {
    s.api = Object.assign({ dataApiKey: "", workerUrl: "https://ccc-api.ali-app-1980.workers.dev", analyticsConnected: false, lastSync: null, quotaUsed: 0, quotaLimit: 10000 }, s.api || {});
    const sec = getSecrets();
    SECRET_KEYS.forEach((k) => { if (sec[k] !== undefined) s.api[k] = sec[k]; });
    s.profile = s.profile || {}; s.plans = s.plans || {}; s.trends = s.trends || {};
    return s;
  }
  function load() {
    try {
      const st = persist();
      if (!st) return withSecrets(initialState());
      const raw = st.getItem("ccc.state.v1");
      if (!raw) return withSecrets(initialState());
      const s = JSON.parse(raw);
      if (!s || !s.channels) return withSecrets(initialState());
      s.channels = s.channels.map((c) => {
        // قفل کانال هنرمند هرگز از داده‌های ذخیره‌شده حذف نمی‌شود
        if (c.id === "alibaghbani") c.locked = true;
        return c;
      });
      return withSecrets(s);
    } catch (e) {
      return withSecrets(initialState());
    }
  }
  function save(state) {
    try {
      const st = persist();
      if (!st) return false;
      const copy = Object.assign({}, state, { api: Object.assign({}, state.api) });
      SECRET_KEYS.forEach((k) => { delete copy.api[k]; });
      st.setItem("ccc.state.v1", JSON.stringify(copy));
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
      return true;
    } catch (e) { return false; }
  }
  function reset() {
    try { const st = persist(); if (st) st.removeItem("ccc.state.v1"); } catch (e) {}
    return withSecrets(initialState());
  }

  CCC.data = { RELIABILITY, YPP, COUNTRIES, ALERT_RULES, initialState, load, save, reset, setSecret, getSecrets, clearSecrets, withSecrets, SECRET_KEYS, buildDemoChannels };
})(window);
