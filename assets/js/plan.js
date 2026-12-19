/* برنامهٔ ۳۰ روزهٔ اختصاصی هر کانال + شخصی‌سازی ایدهٔ وایرال. قاعده‌محور، شفاف، بدون عدد جعلی. */
(function (global) {
  "use strict";
  const CCC = global.CCC, E = CCC.engine;
  const med = (a) => CCC.api.median(a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const FA = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"]; // با getUTCDay
  const TZ = { US: -5, CA: -5, MX: -6, BR: -3, GB: 0, DE: 1, FR: 1, ES: 1, IT: 1, TR: 3, RU: 3, SA: 3, IR: 3.5, AE: 4, PK: 5, IN: 5.5, JP: 9, KR: 9, AU: 10, EG: 2 };
  const TOPIC = { pianova: "piano", onehand: "one-handed piano", musicradio69: "relaxing piano music", alibaghbani: "original piano piece" };
  const PRIOR = [0.9, 0.5, 0.6, 0.6, 0.6, 0.9, 1.0]; // یکشنبه..شنبه: مطالعات ۲۰۲۶ دربارهٔ روز بهتر اختلاف دارند؛ فقط اولویت ضعیف
  const SRC = {
    returbe: "https://returbe.com/blog/youtube-shorts-vs-long-videos",
    milx: "https://milx.app/en/trends/best-times-to-post-on-youtube-when-to-upload-videos-and-shorts-for-maximum-reach",
    youtowire: "https://www.youtowire.com/blog/youtube-shorts-vs-long-videos-subscribers",
  };
  const hh = (h) => { const x = ((h % 24) + 24) % 24, H = Math.floor(x), M = Math.round((x - H) * 60); return String(H).padStart(2, "0") + ":" + String(M).padStart(2, "0"); };
  const subsOf = (ch) => (ch.metrics.subs != null ? ch.metrics.subs : ch.metrics.subsEnd);

  function audienceTz(state, ch) {
    if (state.profile.audienceTz != null && state.profile.audienceTz !== "") return { tz: Number(state.profile.audienceTz), src: "تنظیم دستی" };
    const c = ch.audience && ch.audience.countries && ch.audience.countries[0];
    if (c && TZ[c.c] != null) return { tz: TZ[c.c], src: "کشور اول بینندگان (" + c.c + ")" };
    return { tz: null, src: "نامعلوم" };
  }

  function personalize(state, ch, it) {
    const topic = TOPIC[ch.id] || "your niche", t = it.title || "";
    const num = (/\d+/.exec(t) || [])[0], isQ = /\?/.test(t), how = /^(how|why|what|can|should)\b/i.test(t.trim()), vs = /\bvs\.?\b/i.test(t), within = /(\d+)\s*(seconds?|secs?|minutes?|mins?)/i.exec(t);
    let pattern = "عنوان توصیفی", draft = "The truth about " + topic;
    if (how) { pattern = "سؤال/چطور"; draft = "How to " + (ch.id === "pianova" ? "play" : "feel") + " " + topic + " better in " + (it.type === "short" ? "30 seconds" : "10 minutes"); }
    else if (vs) { pattern = "مقایسه"; draft = topic + ": easy version vs pro version"; }
    else if (within) { pattern = "محدودیت زمانی"; draft = topic + " explained in " + within[0]; }
    else if (num) { pattern = "عدد/لیست"; draft = num + " " + topic + " ideas you can try today"; }
    else if (isQ) { pattern = "سؤال"; draft = "Why does " + topic + " feel so hard at first?"; }
    const dur = it.durationSec, len = dur == null ? "" : dur <= 60 ? "حدود ≤۶۰ ثانیه" : dur <= 180 ? "۶۰ تا ۱۸۰ ثانیه" : "حدود " + Math.round(dur / 60) + " دقیقه";
    return {
      basedOn: t, channel: it.channel, url: "https://www.youtube.com/watch?v=" + it.id,
      pattern, format: it.type, length: len, draftTitle: draft,
      hook: it.type === "short" ? "۳ ثانیهٔ اول: نتیجهٔ نهایی یا بخش شنیدنی‌ترین لحظه، بعد توضیح." : "۳۰ ثانیهٔ اول: وعدهٔ مشخص + نمونهٔ کوتاه از نتیجه، بعد ساختار.",
      thumb: "یک چهره/دست/کلید پیانو نزدیک، حداکثر ۳ کلمه متن، کنتراست بالا.",
      why: E.fmt(it.views) + " بازدید در " + E.fmt1(it.ageDays) + " روز (≈ " + E.fmt(it.vpd) + " در روز)" + (it.subs ? "؛ " + E.fmt1(it.ratio) + " برابر مشترکان کانال او" : ""),
      risk: "فقط الگو را بگیر؛ تصویر/صدا/ویدیوی او را استفاده نکن (کپی‌رایت و افت اصالت).",
    };
  }

  function monthly(state, ch, goalIn) {
    const g = Object.assign({ subs: 100, viewsPct: 30 }, goalIn || {});
    const demo = !(ch.reliability && ch.reliability.public === "api"), m = ch.metrics;
    const vids = (ch.videos || []).filter((v) => v.views != null && v.publishedAt);
    const n = vids.length, allMed = med(vids.map((v) => v.views));
    const S = vids.filter((v) => v.type === "short"), L = vids.filter((v) => v.type === "long");
    const sMed = S.length >= 3 ? med(S.map((v) => v.views)) : null, lMed = L.length >= 3 ? med(L.map((v) => v.views)) : null;
    const cap = state.profile.capacityPerWeek || 0, cad = (m.uploads90 || 0) / 12.86;
    const target = Math.max(2, Math.round(cad * 1.25));
    const perWeek = clamp(cap > 0 ? Math.min(target, cap) : target, 1, 7);
    let longShare = 0.5, mixWhy = "تفاوت واضحی در دادهٔ خودت نیست؛ ترکیب ۵۰/۵۰.";
    if (sMed && lMed) { if (sMed >= 1.5 * lMed) { longShare = 0.4; mixWhy = "میانهٔ بازدید شورتس (" + E.fmt(sMed) + ") بیشتر از بلند (" + E.fmt(lMed) + ") است."; } else if (lMed >= 1.5 * sMed) { longShare = 0.7; mixWhy = "میانهٔ بازدید بلند (" + E.fmt(lMed) + ") بیشتر از شورتس (" + E.fmt(sMed) + ") است."; } }
    const nLong = perWeek >= 2 ? clamp(Math.round(perWeek * longShare), 1, perWeek - 1) : (longShare >= 0.5 ? 1 : 0);
    // امتیاز روزها
    const byD = {}; vids.forEach((v) => { const d = new Date(v.publishedAt + "T00:00:00Z").getUTCDay(); (byD[d] = byD[d] || []).push(v.views); });
    const ownDays = Object.keys(byD).filter((d) => byD[d].length >= 2);
    const useOwn = ownDays.length >= 3 && allMed > 0;
    const score = PRIOR.map((p, d) => (useOwn && byD[d] && byD[d].length >= 2 ? 0.7 * clamp(med(byD[d]) / allMed, 0, 2) / 2 + 0.3 * p : p));
    const order = score.map((s, d) => ({ d, s })).sort((a, b) => b.s - a.s);
    const chosen = [];
    order.forEach((o) => { if (chosen.length < perWeek && chosen.every((c) => Math.min((c - o.d + 7) % 7, (o.d - c + 7) % 7) >= 2)) chosen.push(o.d); });
    order.forEach((o) => { if (chosen.length < perWeek && !chosen.includes(o.d)) chosen.push(o.d); });
    const weekendFirst = chosen.slice().sort((a, b) => ([6, 0].includes(b) ? 1 : 0) - ([6, 0].includes(a) ? 1 : 0) || score[b] - score[a]);
    const longDays = new Set(weekendFirst.slice(0, nLong));
    // ساعت
    const au = audienceTz(state, ch);
    const stamped = vids.filter((v) => v.publishedAtFull && v.publishedAtFull.length > 10);
    let hourInfo, hourLong, hourShort;
    if (stamped.length >= 8) {
      const top = stamped.slice().sort((a, b) => b.views - a.views).slice(0, Math.max(3, Math.floor(stamped.length / 3)));
      const cnt = {}; top.forEach((v) => { const h = new Date(v.publishedAtFull).getUTCHours(); cnt[h] = (cnt[h] || 0) + 1; });
      const h = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
      hourLong = hourShort = h; hourInfo = { text: "ساعت انتشار پربازدیدترین ویدیوهای خودت (UTC " + hh(h) + ")", utc: true, conf: "پایین" };
    } else {
      hourLong = 10; hourShort = 18; hourInfo = { text: "پیش‌فرض آزمایشی: بلند ۱۰:۰۰ و شورتس ۱۸:۰۰ به وقت مخاطب؛ ساعت واقعی را از Studio ← Analytics ← Audience ← «When your viewers are on YouTube» بگیر و ۱ تا ۲ ساعت قبل از اوج بگذار.", utc: false, conf: "پایین" };
    }
    // استخر ایده
    const pool = [];
    const topOwn = vids.slice().sort((a, b) => b.views - a.views)[0];
    if (topOwn && allMed && topOwn.views >= 2 * allMed) pool.push({ src: "کانال خودت", text: "نسخهٔ دوم «" + topOwn.title + "» با زاویهٔ تازه (" + E.fmt1(topOwn.views / allMed) + "× میانه)" });
    state.competitors.filter((c) => !c.isDemo && c.forChannel === ch.id).slice(0, 4).forEach((c) => { if (c.topVideo) pool.push({ src: "رقیب: " + c.name, text: "الگوی «" + c.topVideo.title + "» (" + E.fmt(c.topVideo.views) + " بازدید) را با صدای خودت بساز" }); });
    ((state.trends || {})[ch.id] || { items: [] }).items.slice(0, 4).forEach((t) => { const p = personalize(state, ch, t); pool.push({ src: "ترند هفته", text: p.draftTitle + " (الگو: " + p.pattern + ")" }); });
    const topic = TOPIC[ch.id] || "your niche";
    [["الگوی عمومی", "شورتس از بهترین ۳۰ ثانیهٔ ویدیوی بلند قبلی با ارجاع به آن (" + topic + ")"], ["الگوی عمومی", "پاسخ تصویری به یک سؤال/کامنت پرتکرار بینندگان"], ["الگوی عمومی", "مقایسهٔ دو روش یا دو سطح (ساده در برابر حرفه‌ای) در موضوع " + topic], ["الگوی عمومی", "آموزش/اجرای کامل یک قطعه یا موضوع تکراری با قلاب تازه در ۳ ثانیهٔ اول"]].forEach((x) => { if (pool.length < 6) pool.push({ src: x[0], text: x[1] }); });
    if (!pool.length) pool.push({ src: "نیاز به داده", text: "ابتدا همگام‌سازی، کشف رقبا و «ایدهٔ وایرال» را اجرا کن تا ایده‌ها از داده بیایند." });
    // ۴ هفته
    const start = new Date(); start.setUTCHours(0, 0, 0, 0); start.setUTCDate(start.getUTCDate() + 1);
    const slots = []; let pi = 0;
    for (let i = 0; i < 28; i++) {
      const d = new Date(start.getTime() + i * 864e5), dow = d.getUTCDay();
      if (!chosen.includes(dow)) continue;
      const fmt = longDays.has(dow) ? "long" : "short", h = fmt === "long" ? hourLong : hourShort, w = Math.floor(i / 7) + 1;
      let time = hh(h) + (hourInfo.utc ? " UTC" : " (وقت مخاطب)");
      if (hourInfo.utc) time += " = " + hh(h + 3.5) + " تهران"; else if (au.tz != null) time += " = " + hh(h - au.tz + 3.5) + " تهران";
      const idea = pool[pi++ % pool.length];
      slots.push({ date: d.toISOString().slice(0, 10), dow, dayFa: FA[dow], week: w, format: fmt, time, idea: idea.text, src: idea.src, goalNote: fmt === "long" ? "پایان‌بندی با دعوت به اشتراک و پلی‌لیست" : "لینک ویدیوی بلند در کامنت پین‌شده/پایان" });
    }
    const weeks = [
      { n: 1, title: "پایه و آزمایش قلاب", todo: ["۵ ویدیوی برتر را عنوان/تامبنیل ببین و ۲ مورد را اصلاح کن", "پلی‌لیست‌های موضوعی بساز و ویدیوی برتر را سنجاق کن", "عدد پایه (میانهٔ بازدید و مشترک) را یادداشت کن"] },
      { n: 2, title: "تکرار الگوی برنده", todo: ["الگوی برترین ویدیو را در ۲ ویدیو تکرار کن", "به هر کامنت در ۶۰ دقیقهٔ اول جواب بده", "یک تست تامبنیل دو نسخه‌ای"] },
      { n: 3, title: "الهام از رقیب و همکاری", todo: ["۳ کانال هم‌اندازه (رقبای نوظهور) را برای همکاری/دوئت پیام بده", "یک شورتس از بهترین لحظهٔ ویدیوی بلند ماه بساز", "ساعت/روز را براساس ۲ هفتهٔ اخیر اصلاح کن"] },
      { n: 4, title: "تثبیت و تصمیم", todo: ["نتیجهٔ ماه را با عدد پایه مقایسه کن", "الگوی برنده را برای ماه بعد قفل کن", "ویدیوهای ضعیف را عنوان/تامبنیل نو کن"] },
    ];
    // ریاضی هدف
    const last30 = vids.filter((v) => Date.now() - Date.parse(v.publishedAt) <= 30 * 864e5).reduce((a, v) => a + v.views, 0);
    const base30 = m.views28 != null && ch.reliability && ch.reliability.analytics ? m.views28 : (vids.length ? last30 : null);
    const ownConv = !demo && m.netSubs28 != null && m.views28 ? m.netSubs28 / m.views28 : null;
    const convs = ownConv && ownConv > 0 ? [{ k: "نرخ واقعی تو", c: ownConv }] : [{ k: "محتاط", c: 0.0005 }, { k: "میانه", c: 0.001 }, { k: "خوش‌بینانه", c: 0.003 }];
    const expected = allMed != null ? Math.round(allMed * perWeek * 4.3) : null;
    const math = { goalSubs: g.subs, convs: convs.map((x) => ({ k: x.k, conv: x.c, needViews: Math.round(g.subs / x.c) })), expectedViews: expected, base30, targetViews: base30 ? Math.round(base30 * (1 + g.viewsPct / 100)) : null, ownConv: !!ownConv, assumed: !ownConv };
    // چشم‌انداز
    const sorted = vids.slice().sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
    let mom = null; if (sorted.length >= 10) { const a = med(sorted.slice(-5).map((v) => v.views)), b = med(sorted.slice(-10, -5).map((v) => v.views)); if (b > 0) mom = a / b; }
    const outlook = [];
    if (mom != null) outlook.push("روند: میانهٔ ۵ ویدیوی اخیر " + E.fmt1(mom) + " برابر ۵ ویدیوی قبل است (" + (mom >= 1.15 ? "رو به رشد" : mom <= 0.85 ? "رو به افت" : "تقریباً ثابت") + ").");
    outlook.push("در دادهٔ مقایسهٔ کانال‌های ۱ تا ۲۰۰ هزار مشترک، شورتس‌محور مشترک سریع‌تر می‌گیرد ولی مشترک کم‌کیفیت‌تر است؛ ترکیب شورتس برای کشف و بلند برای تبدیل منطقی است.");
    outlook.push("زمان انتشار روی ساعات اول اثر دارد، نه عملکرد بلندمدت؛ پس ثبات و کیفیت مهم‌تر از ساعت دقیق است.");
    const checkpoints = ["روز ۷: اگر میانهٔ بازدید ۳ ویدیو < ۷۰٪ عدد پایه، عنوان/قلاب را تغییر بده.", "روز ۱۴: روز/ساعت را براساس بهترین ۲ ویدیو نگه دار و بقیه را عوض کن.", "روز ۲۱: اگر مشترک < ۴۰٪ هدف، CTA و پلی‌لیست‌ها را تقویت کن.", "روز ۳۰: تصمیم ماه بعد با مقایسهٔ عدد پایه."];
    return {
      channelId: ch.id, generatedAt: new Date().toISOString(), goal: g, demo, n, perWeek, nLong, mixWhy, days: chosen.map((d) => FA[d]), useOwnDays: useOwn,
      hourInfo, tz: au, slots, weeks, math, outlook, checkpoints, conf: n >= 15 && !demo ? "متوسط" : "پایین",
      evidence: [
        { t: "مقایسهٔ شورتس و بلند در کانال‌های کوچک (۸۴ هزار ویدیو)", u: SRC.returbe },
        { t: "زمان انتشار: ۱ تا ۲ ساعت قبل از آنلاین‌شدن بینندگان خودت", u: SRC.milx },
        { t: "شورتس برای کشف، بلند برای تبدیل", u: SRC.youtowire },
      ],
    };
  }

  function toTasks(state, ch, plan) {
    let added = 0;
    plan.slots.forEach((s) => {
      const title = "[" + s.dayFa + " " + s.time.split(" ")[0] + "] " + s.idea.slice(0, 70);
      if (state.tasks.some((t) => t.channelId === ch.id && t.due === s.date && t.title === title)) return;
      state.tasks.push({ id: "t" + Date.now() + "-" + added, channelId: ch.id, title, status: "IDEA", due: s.date, format: s.format });
      added++;
    });
    return added;
  }

  CCC.plan = { monthly, personalize, toTasks, audienceTz, TOPIC };
})(window);
