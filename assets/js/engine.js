/* موتور محاسبات: هیچ وابستگی بیرونی ندارد. همهٔ توابع خالص‌اند مگر خلافش ذکر شود */
(function (global) {
  "use strict";
  const CCC = (global.CCC = global.CCC || {});
  const D = CCC.data;

  const nf = new Intl.NumberFormat("en-US");
  const nf1 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
  const fmt = (n) => (n == null || Number.isNaN(n) ? "—" : nf.format(Math.round(n)));
  const fmt1 = (n) => (n == null || Number.isNaN(n) ? "—" : nf1.format(n));
  const compact = (n) => {
    if (n == null || Number.isNaN(n)) return "—";
    const a = Math.abs(n);
    if (a >= 1e9) return fmt1(n / 1e9) + "B";
    if (a >= 1e6) return fmt1(n / 1e6) + "M";
    if (a >= 1e4) return fmt1(n / 1e3) + "K";
    return fmt(n);
  };
  const pct = (x) => (x == null || Number.isNaN(x) ? "—" : fmt1(x) + "٪");
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const median = (a) => {
    if (!a.length) return 0;
    const s = [...a].sort((x, y) => x - y);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  const dateFa = (iso) => {
    if (!iso) return "—";
    try {
      return new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(iso));
    } catch (e) { return iso; }
  };
  const shortDate = (iso) => {
    if (!iso) return "—";
    try {
      return new Intl.DateTimeFormat("fa-IR", { month: "2-digit", day: "2-digit", timeZone: "UTC" }).format(new Date(iso));
    } catch (e) { return iso.slice(5); }
  };
  const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

  function tail(arr, n) {
    if (!arr) return [];
    return arr.slice(Math.max(0, arr.length - n));
  }
  function windowSum(arr, n) { return sum(tail(arr, n)); }

  /* ---------- روند و پیش‌بینی ---------- */
  function growth(ch) {
    const s = ch.series || {};
    const subs = s.subs || [];
    const n28 = Math.min(28, Math.max(0, subs.length - 1));
    const subDelta = subs.length > 1 ? subs[subs.length - 1] - subs[subs.length - 1 - n28] : 0;
    const perDay = n28 > 0 ? subDelta / n28 : 0;
    const d7 = subs.length > 8 ? subs[subs.length - 1] - subs[subs.length - 8] : 0;
    const daily = [];
    for (let i = Math.max(1, subs.length - 28); i < subs.length; i++) daily.push(subs[i] - subs[i - 1]);
    const mean = daily.length ? sum(daily) / daily.length : 0;
    const sd = daily.length > 1 ? Math.sqrt(sum(daily.map((x) => (x - mean) ** 2)) / (daily.length - 1)) : 0;
    return {
      perDay, perWeek: perDay * 7, perMonth: perDay * 30, last7: d7,
      sd, daysObserved: subs.length, sufficient: n28 >= 21,
      trend7: d7 / 7 - perDay,
    };
  }

  function etaFor(ch, goal, factor) {
    const m = ch.metrics;
    const type = goal.type;
    let current, target = goal.target, daily, expiry = 0;
    if (type === "subs") {
      current = m.subs; daily = growth(ch).perDay * factor;
    } else if (type === "hours") {
      current = m.hours365; daily = windowSum(ch.series.hours, 28) / 28 * factor; expiry = current / 365;
    } else if (type === "shorts") {
      current = m.shorts90; daily = windowSum(ch.series.shorts, 28) / 28 * factor; expiry = current / 90;
    } else if (type === "views28") {
      current = m.views28; daily = windowSum(ch.series.views, 7) / 7 * factor; expiry = 0;
    } else {
      return { eta: null, reason: "نوع هدف پشتیبانی نمی‌شود" };
    }
    if (target <= current) return { eta: null, already: true, current };
    const net = daily - expiry;
    if (!(net > 0.0001)) return { eta: null, reason: "با نرخ فعلی به هدف نمی‌رسد", current };
    const days = Math.ceil((target - current) / net);
    if (days > 3650) return { eta: null, reason: "بیش از ۱۰ سال با نرخ فعلی", current };
    const d = new Date();
    d.setDate(d.getDate() + days);
    return { eta: d.toISOString().slice(0, 10), days, current, netPerDay: net };
  }

  function forecast(ch, goal) {
    const g = growth(ch);
    const base = etaFor(ch, goal, 1);
    const out = {
      goal, current: base.current, remaining: Math.max(0, goal.target - (base.current || 0)),
      today: new Date().toISOString().slice(0, 10),
      scenarios: {
        conservative: etaFor(ch, goal, 0.6),
        base: base,
        optimistic: etaFor(ch, goal, 1.35),
      },
      sufficient: g.sufficient && !!(base.eta || base.already),
      reason: !g.sufficient ? "INSUFFICIENT DATA FOR A RELIABLE FORECAST — تاریخچهٔ کافی نیست" :
        (base.reason || null),
    };
    if (goal.type === "subs") out.pct = clamp(((ch.metrics.subs || 0) / goal.target) * 100, 0, 100);
    if (goal.type === "hours") out.pct = clamp(((ch.metrics.hours365 || 0) / goal.target) * 100, 0, 100);
    if (goal.type === "shorts") out.pct = clamp(((ch.metrics.shorts90 || 0) / goal.target) * 100, 0, 100);
    if (goal.type === "views28") out.pct = clamp(((ch.metrics.views28 || 0) / goal.target) * 100, 0, 100);
    return out;
  }

  /* ---------- مونتیزیشن ---------- */
  function monetization(ch, profile) {
    const m = ch.metrics, Y = D.YPP;
    const country = D.COUNTRIES[(profile && profile.country) || "IR"] || D.COUNTRIES.OTHER;
    const early = {
      subs: m.subs >= Y.early.subs, uploads: (m.uploads90 || 0) >= Y.early.uploads90,
      hours: m.hours365 >= Y.early.hours365, shorts: m.shorts90 >= Y.early.shorts90,
    };
    early.eligible = early.subs && early.uploads && (early.hours || early.shorts);
    early.path = early.hours ? "long" : early.shorts ? "shorts" : null;
    const full = {
      subs: m.subs >= Y.full.subs,
      hours: m.hours365 >= Y.full.hours365,
      shorts: m.shorts90 >= Y.full.shorts90,
    };
    full.eligible = full.subs && (full.hours || full.shorts);
    full.path = full.hours ? "long" : full.shorts ? "shorts" : null;

    const gaps = {
      subsEarly: Math.max(0, Y.early.subs - m.subs),
      subsFull: Math.max(0, Y.full.subs - m.subs),
      hoursEarly: Math.max(0, Y.early.hours365 - m.hours365),
      hoursFull: Math.max(0, Y.full.hours365 - m.hours365),
      shortsEarly: Math.max(0, Y.early.shorts90 - m.shorts90),
      shortsFull: Math.max(0, Y.full.shorts90 - m.shorts90),
      uploadsEarly: Math.max(0, Y.early.uploads90 - (m.uploads90 || 0)),
    };
    const health = [];
    if (!ch.monetization.twoStep) health.push({ level: "bad", text: "ورود دو مرحله‌ای فعال نیست" });
    if ((ch.monetization.strikes || 0) > 0) health.push({ level: "bad", text: "اخطار سیاست فعال: " + ch.monetization.strikes });
    if ((ch.monetization.copyright || 0) > 0) health.push({ level: "warn", text: "ریسک/ادعای کپی‌رایت: " + ch.monetization.copyright });
    if (!ch.monetization.communityGuidelines) health.push({ level: "warn", text: "وضعیت دستورالعمل جامعه نامشخص" });
    if (!ch.monetization.adsense) health.push({ level: "warn", text: "AdSense متصل نیست" });
    if (country.yppListed === false) health.push({ level: "bad", text: "کشور در فهرست YPP نیست — درآمد تبلیغاتی در دسترس نیست" });

    return {
      early, full, gaps, health, country,
      revenueBlocked: country.yppListed === false,
      note: "آستانه‌ها بر اساس صفحات رسمی YPP؛ ساعت تماشای فید شورتس در شرط ۴۰۰۰ ساعت شمرده نمی‌شود.",
    };
  }

  /* ---------- آوتلایر ---------- */
  function outliers(videos) {
    const med = median(videos.map((v) => v.views));
    return videos.map((v) => {
      const ratio = med > 0 ? v.views / med : 0;
      return Object.assign({}, v, {
        median: med, ratio,
        label: ratio >= 3 ? "آوتلایر قوی" : ratio >= 1.8 ? "بالاتر از معمول" : ratio >= 0.6 ? "معمول" : "زیر معمول",
        score: Math.round(clamp((Math.log2(ratio + 0.25) + 1) * 33, 0, 100)),
      });
    }).sort((a, b) => b.ratio - a.ratio);
  }

  /* ---------- امتیاز فرصت ---------- */
  const WEIGHT_KEYS = ["fit", "niche", "trend", "competitor", "feasibility", "monetization", "saturation"];
  function opportunity(idea, weights) {
    const c = idea.components || {};
    const val = {
      fit: c.fit, niche: c.niche, trend: c.trend, competitor: c.competitor,
      feasibility: c.feasibility, monetization: c.monetization,
      saturation: 100 - (c.saturation == null ? 50 : c.saturation),
    };
    let ws = 0, acc = 0;
    WEIGHT_KEYS.forEach((k) => {
      const w = Number(weights[k] == null ? 0 : weights[k]);
      if (!w) return;
      ws += w; acc += w * (val[k] == null ? 50 : val[k]);
    });
    const score = ws ? Math.round(acc / ws) : 0;
    return { score, parts: val, band: score >= 75 ? "بالا" : score >= 55 ? "متوسط" : "پایین" };
  }

  /* ---------- قفل کانال ---------- */
  function assertWritable(state, channelId) {
    const ch = state.channels.find((c) => c.id === channelId);
    if (!ch) return { ok: false, reason: "کانال پیدا نشد" };
    if (ch.locked) return { ok: false, reason: "کانال قفل است: هیچ تغییر/انتشار/زمان‌بندی مجاز نیست" };
    return { ok: true };
  }

  /* ---------- توصیه‌ها ---------- */
  function recommendations(state) {
    const out = [];
    const add = (r) => out.push(Object.assign({ confidence: "medium", impact: "medium", effort: "medium", source: "دادهٔ نمایشی" }, r));
    state.channels.forEach((ch) => {
      const m = ch.metrics, mo = monetization(ch, state.profile), g = growth(ch);
      const videos = ch.videos || [];
      const ol = outliers(videos).filter((v) => v.ratio >= 2.2).slice(0, 1);
      const ev = (t) => t + " · منبع: " + (state.mode === "demo" ? "دادهٔ نمایشی" : "دادهٔ متصل");

      if (mo.revenueBlocked) {
        add({
          channelId: ch.id, title: "مسیر درآمد تبلیغاتی برای این کشور باز نیست؛ برنامهٔ درآمد جایگزین را فعال کن",
          why: "کشور انتخاب‌شده در فهرست رسمی YPP نیست، بنابراین حتی با رسیدن به آستانه‌ها، درآمد تبلیغاتی مسیر پیش‌فرض نیست.",
          evidence: ev("country=" + mo.country.name + "، yppListed=false"),
          action: "در بخش درآمد، سه مسیر جایگزین (حمایت مستقیم، لایسنس موسیقی، آموزش) را با معیار واقعی پیش ببر و هیچ اطلاعات سکونت/پرداخت را جعل نکن.",
          priority: "critical", confidence: "high", impact: "high",
          metric: "درآمد ماهانه از مسیر جایگزین", recheck: "۳۰ روز",
        });
      }
      if (mo.gaps.subsEarly > 0 && mo.gaps.subsEarly <= Math.max(60, m.subs * 0.2)) {
        add({
          channelId: ch.id, title: "فقط " + fmt(mo.gaps.subsEarly) + " سابسکرایبر تا آستانهٔ ۵۰۰",
          why: "نزدیک‌ترین آستانه است و تلاش کوتاه‌مدت روی آن بازدهی روشن دارد.",
          evidence: ev("subs=" + fmt(m.subs) + " / 500"),
          action: "در سه ویدیوی بعدی یک CTA مشخص و یک دلیل تماشای بعدی اضافه کن؛ نتیجه را روی همان ویدیوها بسنج.",
          priority: "high", confidence: "high", impact: "medium",
          metric: "نرخ تبدیل بیننده به سابسکرایبر در ۷ روز", recheck: "۱۴ روز",
        });
      }
      if (m.ctr != null && m.ctr < 4 && (m.impressions || 0) > 0) {
        add({
          channelId: ch.id, title: "CTR پایین با نمایش بالا: تست تامبنیل، نه تغییر موضوع",
          why: "نمایش به‌اندازهٔ کافی هست ولی نرخ کلیک پایین است؛ گلوگاه احتمالاً بستهٔ بصری/تیتر است.",
          evidence: ev("CTR=" + pct(m.ctr) + "، impressions=" + fmt(m.impressions)),
          action: "برای دو ویدیوی هم‌موضوع دو تامبنیل با کنتراست و متن کوتاه‌تر بساز؛ فقط یک متغیر را عوض کن.",
          priority: "high", confidence: "medium", impact: "high",
          metric: "CTR و بازدید ۴۸ ساعت اول", recheck: "۷ روز",
        });
      }
      if (m.avgViewPct != null && m.avgViewPct < 35) {
        add({
          channelId: ch.id, title: "نگه‌داشت ضعیف: ۱۵ ثانیهٔ اول را بازنویسی کن",
          why: "میانگین درصد تماشا پایین است؛ یعنی بیننده زودتر می‌رود، نه اینکه موضوع جذاب نبوده.",
          evidence: ev("avgViewPercentage=" + pct(m.avgViewPct)),
          action: "قلاب را حذف کن و با نتیجه/مسئلهٔ مشخص شروع کن؛ ساختار را در ۳ ویدیو ثابت نگه دار.",
          priority: "high", confidence: "medium", impact: "medium",
          metric: "میانگین درصد تماشا", recheck: "۲۸ روز",
        });
      }
      if (ol.length) {
        const v = ol[0];
        add({
          channelId: ch.id, title: "یک فرمت بالاتر از معمول داری: «" + v.title + "»",
          why: "این ویدیو " + fmt1(v.ratio) + " برابر میانهٔ همان کانال بازدید گرفته؛ ارزش آزمون تکرار دارد، ولی علت آن اثبات‌شده نیست.",
          evidence: ev("views=" + fmt(v.views) + " / median=" + fmt(v.median)),
          action: "همان ساختار (موضوع × فرمت) را با زاویهٔ متفاوت یک بار تکرار کن؛ اگر تکرار شد، آن را به فرمت ثابت تبدیل کن.",
          priority: "medium", confidence: "low", impact: "high",
          metric: "بازدید نسبت به میانهٔ کانال", recheck: "۲۱ روز",
        });
      }
      const lastPub = videos.map((v) => v.publishedAt).sort().pop();
      const gap = lastPub ? daysBetween(lastPub, new Date().toISOString().slice(0, 10)) : null;
      if (gap != null && gap > 9 && !ch.locked) {
        add({
          channelId: ch.id, title: "فاصلهٔ انتشار " + gap + " روز شده؛ ریتم را قبل از افزایش حجم برگردان",
          why: "در داده‌های موجود، وقفهٔ طولانی با افت بازدید ۲۸ روزه همراه بوده؛ رابطه علّی اثبات نشده.",
          evidence: ev("lastPublish=" + dateFa(lastPub)),
          action: "یک ویدیوی کم‌هزینه اما کامل منتشر کن؛ هم‌زمان تعداد را بالا نبر.",
          priority: "medium", confidence: "low", impact: "medium",
          metric: "بازدید ۲۸ روزه", recheck: "۲۸ روز",
        });
      }
      if (ch.locked) {
        add({
          channelId: ch.id, title: "کانال هنرمند قفل است: فقط پایش و پیشنهاد متنی",
          why: "قفل عملیاتی دائمی تا اجازهٔ صریح؛ هیچ اقدام انتشار/ویرایشی نباید انجام شود.",
          evidence: ev("locked=true"),
          action: "هیچ تغییری اعمال نکن؛ فقط گزارش و پیشنهاد ثبت کن.",
          priority: "low", confidence: "high", impact: "low", effort: "low",
          metric: "—", recheck: "—",
        });
      }
    });
    const order = { critical: 0, high: 1, medium: 2, low: 3 };
    return out.sort((a, b) => order[a.priority] - order[b.priority]);
  }

  /* ---------- هشدارها ---------- */
  function alerts(state) {
    const out = [];
    const rules = state.alertRules || [];
    const on = (id) => (rules.find((r) => r.id === id) || {}).on;
    state.channels.forEach((ch) => {
      const m = ch.metrics;
      const ol = outliers(ch.videos || []).filter((v) => v.ratio >= 3);
      if (on("a1") && ol.length) out.push({ level: "gold", channelId: ch.id, text: "ویدیوی «" + ol[0].title + "» " + fmt1(ol[0].ratio) + "× میانهٔ کانال" });
      const v28 = windowSum(ch.series.views, 28), p28 = windowSum(ch.series.views.slice(0, -28), 28);
      if (on("a2") && p28 > 0) {
        const delta = ((v28 - p28) / p28) * 100;
        if (delta <= -20) out.push({ level: "bad", channelId: ch.id, text: "افت " + fmt1(Math.abs(delta)) + "٪ بازدید ۲۸ روزه نسبت به دورهٔ قبل" });
      }
      if (on("a4")) {
        const mo = monetization(ch, state.profile);
        if (mo.gaps.subsEarly > 0 && mo.gaps.subsEarly <= 10) out.push({ level: "gold", channelId: ch.id, text: fmt(mo.gaps.subsEarly) + " سابسکرایبر تا آستانهٔ ۵۰۰" });
      }
      if (on("a5") && (ch.monetization.copyright || 0) > 0) out.push({ level: "warn", channelId: ch.id, text: "ریسک کپی‌رایت ثبت‌شده: " + ch.monetization.copyright });
      if (on("a5") && (ch.monetization.strikes || 0) > 0) out.push({ level: "bad", channelId: ch.id, text: "اخطار سیاست فعال" });
    });
    return out;
  }

  /* ---------- درآمد جایگزین ---------- */
  const ALT_REVENUE = [
    { id: "r1", title: "حمایت مستقیم مخاطب (لینک پرداخت/حمایت خارج از یوتیوب)", req: "کانال فعال + جامعهٔ کوچک اما وفادار + کانال پرداخت مطابق قوانین محلی", cost: "نزدیک صفر", drivers: "نرخ حمایت ماهانه، تعداد حامی", risk: "وابستگی به یک کانال؛ محدودیت پرداخت بین‌المللی", steps: "یک صفحهٔ حمایت شفاف، دو سطح، به‌روزرسانی ماهانه", legal: "شرایط پلتفرم پرداخت و مالیات محلی را خودت بررسی کن" },
    { id: "r2", title: "لایسنس موسیقی اصلی (Sync/Stock)", req: "مالکیت کامل اثر + نسخهٔ بی‌کلام + فایل‌های تمیز", cost: "زمان تولید + هزینهٔ کوچک مسترینگ", drivers: "تعداد لایسنس، تکرار استفاده", risk: "بازار رقابتی؛ نیاز به قرارداد روشن", steps: "۳ قطعه را برای دو بازار لایسنس آماده کن و شرایط را مکتوب کن", legal: "قرارداد لایسنس کتبی؛ بدون واگذاری کامل حق" },
    { id: "r3", title: "محصول آموزشی (درس/پی‌دی‌اف/دورهٔ کوچک)", req: "یک نتیجهٔ مشخص + نمونهٔ رایگان", cost: "زمان + ابزار فروش", drivers: "نرخ تبدیل ایمیل/فالوور، قیمت", risk: "نیاز به پشتیبانی و به‌روزرسانی", steps: "یک درس ۲۰ دقیقه‌ای دربارهٔ «تمرین مؤثر» بساز و به ۲۰ نفر بفروش", legal: "شرایط فروش دیجیتال و مالیات محلی" },
    { id: "r4", title: "حمایت برند/اسپانسرشیپ", req: "دادهٔ واقعی مخاطب + نمونهٔ کیفیت", cost: "زمان مذاکره", drivers: "CPM توافقی، تناسب برند", risk: "درآمد نامنظم؛ نیاز به افشای حمایت", steps: "یک مدیاکیت یک‌صفحه‌ای با دادهٔ تأییدشده بساز (نه تخمین)", legal: "افشای تبلیغات مطابق قوانین" },
    { id: "r5", title: "خدمات موسیقی (تنظیم/ضبط از راه دور)", req: "نمونه‌کار + ظرفیت زمانی", cost: "نزدیک صفر", drivers: "نرخ ساعتی، ارجاع", risk: "وابسته به زمان شخصی", steps: "سه نمونهٔ قبل/بعد + بستهٔ قیمت شفاف", legal: "قرارداد خدمت و مالکیت اثر" },
  ];

  function kpis(state) {
    const chs = state.channels;
    return {
      channels: chs.length,
      subs: sum(chs.map((c) => c.metrics.subs || 0)),
      views28: sum(chs.map((c) => c.metrics.views28 || 0)),
      hours365: sum(chs.map((c) => c.metrics.hours365 || 0)),
      videos: sum(chs.map((c) => c.metrics.videos || 0)),
      needsAttention: recommendations(state).filter((r) => r.priority === "critical" || r.priority === "high").length,
    };
  }

  CCC.engine = {
    fmt, fmt1, compact, pct, sum, median, dateFa, shortDate, daysBetween, clamp, tail, windowSum,
    growth, forecast, etaFor, monetization, outliers, opportunity, assertWritable,
    recommendations, alerts, kpis, ALT_REVENUE, WEIGHT_KEYS,
  };
})(window);
