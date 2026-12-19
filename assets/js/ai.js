/* هوش مصنوعی اختیاری (Gemini از داخل مرورگر). بدون کلید، فقط پرامپت آماده برای کپی ساخته می‌شود. */
(function (global) {
  "use strict";
  const CCC = global.CCC, E = CCC.engine;
  const err = (code, message) => Object.assign(new Error(message), { code });
  const DEFAULT_MODEL = "gemini-flash-latest";

  async function ask(state, prompt, opts) {
    opts = opts || {};
    const key = state.api.aiKey;
    if (!key) throw err("no_ai_key", "کلید Gemini وارد نشده است.");
    const model = state.api.aiModel || DEFAULT_MODEL;
    const f = opts.fetch || global.fetch;
    let res;
    try {
      res = await f("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.7, responseMimeType: opts.json ? "application/json" : "text/plain" } }),
      });
    } catch (e) { throw err("network", "ارتباط با Gemini برقرار نشد (اینترنت/فیلتر)."); }
    let body = null; try { body = await res.json(); } catch (e) {}
    if (!res.ok) throw err("ai_http", "Gemini خطا داد (" + res.status + "): " + ((body && body.error && body.error.message) || "نامشخص"));
    const t = body && body.candidates && body.candidates[0] && body.candidates[0].content && body.candidates[0].content.parts;
    const out = t ? t.map((p) => p.text || "").join("") : "";
    if (!out) throw err("ai_empty", "Gemini پاسخ خالی داد.");
    if (opts.json) { try { return JSON.parse(out.replace(/^```json\s*|```$/g, "")); } catch (e) { throw err("ai_json", "پاسخ Gemini JSON معتبر نبود."); } }
    return out;
  }

  /* بستهٔ داده برای هر هوش مصنوعی (فقط عددهای موجود؛ مقدار ناموجود = null) */
  function context(state, ch) {
    const m = ch.metrics, v = (ch.videos || []).filter((x) => x.views != null);
    const comps = state.competitors.filter((c) => !c.isDemo && c.forChannel === ch.id).slice(0, 5).map((c) => ({ name: c.name, subs: c.subs, medianViews: c.medianViews, cadencePerWeek: c.cadencePerWeek, shortsShare: c.shortsShare, category: c.category, top: c.topVideo && c.topVideo.title }));
    const tr = ((state.trends || {})[ch.id] || {}).items || [];
    return {
      channel: { brand: ch.brand, handle: ch.handle, niche: ch.niche, lang: ch.lang, locked: !!ch.locked, dataIsReal: !!(ch.reliability && ch.reliability.public === "api") },
      metrics: { subs: m.subs != null ? m.subs : m.subsEnd, totalViews: m.totalViews, videos: m.videos, uploads90: m.uploads90, views28: m.views28 == null ? null : m.views28, hours365: m.hours365 == null ? null : m.hours365, ctr: m.ctr == null ? null : m.ctr },
      audience: ch.audience || null,
      capacityPerWeek: state.profile.capacityPerWeek,
      recentVideos: v.slice().sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || "")).slice(0, 15).map((x) => ({ title: x.title, type: x.type, date: x.publishedAt, views: x.views, durSec: x.durationSec })),
      competitors: comps,
      trending: tr.slice(0, 6).map((t) => ({ title: t.title, channel: t.channel, views: t.views, ageDays: t.ageDays, viewsPerDay: t.vpd, type: t.type })),
    };
  }

  function viralPrompt(state, ch) {
    return "تو مشاور رشد یوتیوب هستی. فقط با داده‌ی زیر کار کن و عدد جعل نکن. زبان خروجی فارسی؛ عنوان‌های پیشنهادی به زبان کانال.\n" +
      "داده:\n" + JSON.stringify(context(state, ch)) + "\n\n" +
      "کار: از بین «trending» ۳ الگوی وایرال را انتخاب کن که با نیچ این کانال می‌خواند و برای هرکدام یک ایدهٔ شخصی‌سازی‌شده بده (نه کپی). خروجی JSON با شکل: " +
      '{"ideas":[{"basedOn":"عنوان ویدیوی ترند","pattern":"الگوی موفق","format":"short|long","title":"عنوان پیشنهادی","hook":"۳ ثانیهٔ اول","outline":["..."],"thumbnail":"توضیح","why":"چرا برای این کانال","risk":"ریسک/حق کپی"}]}';
  }

  function monthlyPrompt(state, ch, plan) {
    return "تو استراتژیست رشد یوتیوب هستی. براساس داده و پیش‌نویس برنامهٔ قاعده‌محور زیر، برنامهٔ ۳۰ روزهٔ این کانال را نقد و بهتر کن. عدد جعل نکن؛ فرض‌ها را صریح بگو. فارسی، مختصر، قابل اجرا.\n" +
      "داده:\n" + JSON.stringify(context(state, ch)) + "\nپیش‌نویس برنامه:\n" + JSON.stringify({ goal: plan.goal, math: plan.math, perWeek: plan.perWeek, slots: plan.slots.map((s) => ({ date: s.date, day: s.dayFa, time: s.time, format: s.format, idea: s.idea })) }) +
      "\n\nخروجی: ۱) ۳ ریسک اصلی ۲) تغییر پیشنهادی در روز/ساعت/فرمت با دلیل ۳) ۵ ایدهٔ عنوان ۴) شاخص‌های بررسی هفتگی ۵) نگاه به ۳ ماه آینده.";
  }

  CCC.ai = { ask, context, viralPrompt, monthlyPrompt, DEFAULT_MODEL };
})(window);
