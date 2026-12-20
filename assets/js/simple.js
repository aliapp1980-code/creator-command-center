/* تم ساده: چهار صفحه، اعداد درشت، نمودار و ۳ کار هفته. بدون ادعای اثبات‌نشده. */
(function (global) {
  "use strict";
  const CCC = global.CCC, E = CCC.engine, C = CCC.charts, esc = CCC.ui.esc;
  const WD = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];
  const QUERY = { pianova: "piano tutorial for beginners", onehand: "one handed piano", musicradio69: "relaxing instrumental piano music", alibaghbani: "original piano composer" };
  const subsOf = (ch) => (ch.metrics.subs != null ? ch.metrics.subs : ch.metrics.subsEnd);
  const isReal = (ch) => !!(ch.reliability && ch.reliability.public === "api");
  const med = (a) => CCC.api.median(a);
  const vids = (ch) => (ch.videos || []).filter((v) => v.views != null && v.publishedAt);
  const cadence = (ch) => (ch.metrics.uploads90 || 0) / 12.86;
  const realComps = (state, ch) => state.competitors.filter((c) => !c.isDemo && c.forChannel === ch.id && c.medianViews != null).sort((a, b) => (b.score || 0) - (a.score || 0));
  const niceQuery = (state, ch) => ((state.api.niche || {})[ch.id]) || QUERY[ch.id] || "";

  /* ---------- موتور پیشنهاد: فقط از دادهٔ موجود؛ هر مورد برچسب اطمینان دارد ---------- */
  function plan(state, ch) {
    const out = [], v = vids(ch), n = v.length, m = ch.metrics;
    const demo = !isReal(ch);
    if (n < 5) return { items: [{ t: "داده کافی نیست", why: "برای پیشنهاد قابل‌اتکا حداقل ۵ ویدیوی دارای آمار لازم است (الان " + n + "). کلید API را وصل و همگام‌سازی کن.", conf: "—" }], demo, n };
    const all = med(v.map((x) => x.views));
    const small = n < 15 ? "پایین" : "متوسط";
    const top = v.slice().sort((a, b) => b.views - a.views)[0];
    if (all > 0 && top.views >= 2 * all) out.push({ k: "outlier", t: "الگوی موفق‌ترین ویدیویت را تکرار کن", why: "«" + top.title + "» " + E.fmt(top.views) + " بازدید دارد؛ " + E.fmt1(top.views / all) + " برابر میانهٔ کانال (" + E.fmt(all) + "). همین موضوع/قالب را با زاویهٔ تازه بساز. دلیل موفقیت اثبات‌شده نیست؛ آزمایش است.", conf: small });
    const S = v.filter((x) => x.type === "short"), L = v.filter((x) => x.type === "long");
    if (S.length >= 3 && L.length >= 3) {
      const ms = med(S.map((x) => x.views)), ml = med(L.map((x) => x.views));
      if (ms >= 2 * ml) out.push({ k: "fmt", t: "شورتس را ادامه بده و به ویدیوی بلند وصل کن", why: "میانهٔ بازدید شورتس " + E.fmt(ms) + " در برابر " + E.fmt(ml) + " برای بلند. اما بازدید شورتس معمولاً مشترک و درآمد کمی می‌آورد؛ زیر هر شورتس به یک ویدیوی بلند ارجاع بده.", conf: small });
      else if (ml >= 2 * ms) out.push({ k: "fmt", t: "روی ویدیوی بلند تمرکز کن", why: "میانهٔ بازدید بلند " + E.fmt(ml) + " در برابر " + E.fmt(ms) + " برای شورتس.", conf: small });
    }
    const cap = state.profile.capacityPerWeek || 0, cad = cadence(ch);
    if (cap > 0 && cad < cap * 0.5) out.push({ k: "cad", t: "انتشار منظم‌تر", why: "۹۰ روز اخیر حدود " + E.fmt1(cad) + " ویدیو در هفته منتشر شده؛ ظرفیت اعلامی تو " + cap + " است. تداوم کمک می‌کند، ولی تضمین رشد نیست.", conf: "متوسط" });
    const sorted = v.slice().sort((a, b) => b.views - a.views), t3 = Math.max(1, Math.floor(n / 3));
    const avgLen = (a) => a.reduce((s, x) => s + x.title.length, 0) / a.length;
    const dl = avgLen(sorted.slice(0, t3)) - avgLen(sorted.slice(-t3));
    if (Math.abs(dl) >= 12) out.push({ k: "title", t: dl < 0 ? "عنوان کوتاه‌تر امتحان کن" : "عنوان توصیفی‌تر امتحان کن", why: "عنوان پربازدیدترین‌ها به‌طور میانگین " + Math.round(Math.abs(dl)) + " حرف " + (dl < 0 ? "کوتاه‌تر" : "بلندتر") + " از کم‌بازدیدترین‌هاست. این فقط همبستگی روی " + n + " ویدیو است.", conf: "پایین" });
    const byD = {}; v.forEach((x) => { const d = new Date(x.publishedAt + "T00:00:00Z").getUTCDay(); (byD[d] = byD[d] || []).push(x.views); });
    const ds = Object.keys(byD).filter((d) => byD[d].length >= 2).map((d) => ({ d: +d, m: med(byD[d]), c: byD[d].length })).sort((a, b) => b.m - a.m);
    if (ds.length >= 2 && ds[0].m >= 1.5 * all) out.push({ k: "day", t: "انتشار در " + WD[ds[0].d], why: "ویدیوهای " + WD[ds[0].d] + " میانهٔ " + E.fmt(ds[0].m) + " دارند (" + ds[0].c + " ویدیو). نمونه کوچک است؛ دو سه هفته آزمایش کن.", conf: "پایین" });
    const subs = subsOf(ch);
    if (subs != null && subs < 1000) {
      const rem = 1000 - subs, rate = m.netSubs28 != null ? m.netSubs28 / 28 : m.subsPerDay;
      const real = !demo && m.netSubs28 != null;
      out.push({ k: "ypp", t: "تا ۱٬۰۰۰ مشترک: " + E.fmt(rem) + " مانده", why: rate > 0 && !demo ? "با آهنگ فعلی حدود " + E.fmt(rem / rate) + " روز." : (demo ? "آهنگ رشد واقعی معلوم نیست (داده نمایشی)." : "آهنگ رشد را نمی‌دانم؛ برای دقت، اتصال Google را بزن."), conf: real ? "متوسط" : "پایین" });
    }
    const rc = realComps(state, ch)[0];
    if (rc) out.push({ k: "comp", t: "از رقیب موفق الگو بگیر: " + rc.name, why: "میانهٔ بازدید او " + E.fmt(rc.medianViews) + " با " + E.fmt(rc.subs) + " مشترک است" + (rc.topVideo ? "؛ پربازدیدترین اخیرش «" + rc.topVideo.title + "» (" + E.fmt(rc.topVideo.views) + "). " : ". ") + "قالب و زاویه را مطالعه کن، محتوا را کپی نکن؛ نسخهٔ خودت را با صدای خودت بساز." + (rc.cadencePerWeek > cad * 1.5 ? " او حدود " + E.fmt1(rc.cadencePerWeek) + " ویدیو در هفته منتشر می‌کند." : ""), conf: "متوسط" });
    if (!out.length) out.push({ k: "none", t: "الگوی قوی‌ای پیدا نشد", why: "با " + n + " ویدیو هیچ قاعده‌ای از آستانه رد نشد. چند ویدیوی دیگر منتشر کن و دوباره بررسی کن.", conf: "—" });
    return { items: out, demo, n };
  }

  const planCards = (items, max) => items.slice(0, max || 99).map((p, i) =>
    '<div class="card s-item"><div class="row" style="justify-content:space-between"><b class="s-num">' + (i + 1) + '</b><span class="badge ' + (p.conf === "متوسط" ? "badge-gold" : "badge-demo") + '">اطمینان: ' + esc(p.conf) + "</span></div>" +
    '<h3 style="margin:8px 0 4px">' + esc(p.t) + '</h3><p class="small muted">' + esc(p.why) + "</p></div>").join("");

  function pickCh(state, ui) { return state.channels.find((c) => c.id === ui.sch) || state.channels[0]; }
  const pills = (state, ch) => '<div class="pill-list" style="margin-bottom:14px">' + state.channels.map((c) => '<button class="chip' + (c.id === ch.id ? " on" : "") + '" data-action="simple-ch" data-val="' + c.id + '">' + esc(c.brand.split(" — ")[0]) + "</button>").join("") + "</div>";
  const banner = (ch) => isReal(ch)
    ? '<div class="s-note ok">دادهٔ این کانال واقعی است (YouTube Data API، آخرین همگام‌سازی: ' + esc(E.dateFa(ch.reliability.syncedAt)) + "). بازدید ۲۸ روز، ساعت و CTR فقط با اتصال Google یا CSV می‌آیند.</div>"
    : '<div class="s-note warn"><b>این اعداد نمایشی‌اند و واقعی نیستند.</b> برای آمار واقعی کلید را در تنظیمات وارد کن. <a href="#settings">رفتن به تنظیمات</a></div>';
  const kpi = (l, v, s) => '<div class="card s-kpi"><div class="muted small">' + l + '</div><div class="s-big">' + v + "</div>" + (s ? '<div class="small muted">' + s + "</div>" : "") + "</div>";

  function home(state, ui) {
    const ch = pickCh(state, ui), m = ch.metrics, v = vids(ch), subs = subsOf(ch);
    const rec = v.slice().sort((a, b) => a.publishedAt.localeCompare(b.publishedAt)).slice(-12);
    const S = v.filter((x) => x.type === "short"), L = v.filter((x) => x.type === "long");
    const sum = (a) => a.reduce((s, x) => s + x.views, 0);
    const byD = {}; v.forEach((x) => { const d = new Date(x.publishedAt + "T00:00:00Z").getUTCDay(); (byD[d] = byD[d] || []).push(x.views); });
    const order = [6, 0, 1, 2, 3, 4, 5];
    const p = plan(state, ch);
    let h = '<h2 class="s-title">خانه</h2>' + pills(state, ch) + banner(ch) +
      (ch.locked ? '<div class="s-note">این کانال قفل است: فقط مشاهده و پیشنهاد، بدون هیچ اقدام اجرایی.</div>' : "") +
      '<div class="grid g3">' + kpi("مشترک", E.fmt(subs), "") + kpi("بازدید کل", E.fmt(m.totalViews), isReal(ch) ? "" : "نمایشی") + kpi("ویدیو", E.fmt(m.videos), "آپلود ۹۰ روز اخیر: " + E.fmt(m.uploads90)) + "</div>" +
      '<div class="grid g2" style="margin-top:14px"><div class="card"><h3>مسیر تا ۱٬۰۰۰ مشترک</h3><div style="display:flex;justify-content:center;margin-top:8px">' + C.ring(Math.min(100, (subs / 1000) * 100), "مشترک", E.fmt(subs) + " از ۱٬۰۰۰") + "</div>" +
      '<p class="hint" style="margin-top:6px">' + (m.hours365 != null && isReal(ch) && ch.reliability.analytics ? "ساعت ۳۶۵ روز: " + E.fmt(m.hours365) + " از ۴٬۰۰۰" : "ساعت پخش (۴٬۰۰۰) فقط با اتصال Google مشخص می‌شود.") + "</p></div>" +
      '<div class="card"><h3>سهم بازدید ویدیوهای اخیر: شورتس یا بلند؟</h3><div style="margin-top:10px">' + (S.length && L.length ? C.donut([{ label: "شورتس", value: sum(S), color: "#C6A15B" }, { label: "ویدیوی بلند", value: sum(L), color: "#4F8FD9" }], { size: 150, thick: 24 }) : '<div class="empty">برای این نمودار هر دو نوع ویدیو لازم است</div>') + "</div></div></div>" +
      '<div class="card" style="margin-top:14px"><h3>بازدید ۱۲ ویدیوی اخیر (قدیمی به جدید)</h3><div style="margin-top:8px">' + (rec.length ? C.bars(rec.map((x) => x.views), rec.map((x) => x.publishedAt.slice(5)), { h: 180, unit: "بازدید" }) : '<div class="empty">ویدیویی با آمار نیست</div>') + "</div></div>" +
      '<div class="card" style="margin-top:14px"><h3>میانهٔ بازدید بر اساس روز انتشار</h3><div style="margin-top:8px">' + (v.length >= 5 ? C.bars(order.map((d) => (byD[d] ? med(byD[d]) : 0)), order.map((d) => WD[d].slice(0, 3)), { h: 150, unit: "بازدید", color: "#4F8FD9" }) + '<p class="hint">ستون خالی = ویدیویی در آن روز نیست. نمونه کوچک است.</p>' : '<div class="empty">حداقل ۵ ویدیو لازم است</div>') + "</div></div>" +
      '<h3 style="margin:22px 0 10px">۳ کار این هفته</h3><div class="grid g3">' + planCards(p.items, 3) + "</div>" +
      '<p style="margin-top:12px"><a class="btn" href="#growth">همهٔ پیشنهادها</a> <a class="btn" href="#trend">نمودار رشد واقعی</a></p><div style="margin-top:14px">' + CCC.trend.addCard(state) + "</div>";
    return h;
  }

  function planView(state, ui) {
    const ch = pickCh(state, ui), p = plan(state, ch);
    return '<h2 class="s-title">برنامه رشد</h2>' + pills(state, ch) + banner(ch) +
      '<div class="s-note">پیشنهادها فقط از ' + p.n + " ویدیوی دارای آمار" + (p.demo ? " (نمایشی)" : "") + ' و رقبای واقعی پیدا‌شده ساخته می‌شوند. «اطمینان پایین» یعنی نمونه کوچک است. هیچ پیشنهادی رشد را تضمین نمی‌کند.</div>' +
      '<div class="stack" style="gap:12px">' + planCards(p.items) + "</div>" +
      '<div class="card" style="margin-top:14px"><h3>چه چیزی را نمی‌دانم</h3><ul class="small muted" style="padding-inline-start:18px"><li>CTR و Impressions: از API عمومی نمی‌آید؛ CSV استودیو لازم است.</li><li>نگهداشت مخاطب و منبع ترافیک: فقط با اتصال Google (آزمایش‌نشده بدون حساب تو).</li><li>علت دقیق موفقیت یک ویدیو: داده نشان نمی‌دهد، فقط فرضیه می‌سازد.</li></ul></div>';
  }

  function compView(state, ui) {
    const ch = pickCh(state, ui), list = realComps(state, ch).slice(0, 5), q = niceQuery(state, ch);
    const noKey = !CCC.api.hasData(state);
    let h = '<h2 class="s-title">رقبا</h2>' + pills(state, ch) +
      '<div class="card"><h3>پیدا کردن کانال‌های هم‌نیچ</h3><p class="hint">با عبارت زیر در یوتیوب جست‌وجو می‌کنم، کانال‌های هم‌اندازه را می‌سنجم و ۵ تای برتر را (بازدید میانه نسبت به مشترک و فعال‌بودن) نگه می‌دارم. هزینه ≈ ۱۱۰ واحد از ۱۰٬۰۰۰ واحد سهمیهٔ روزانه.</p>' +
      '<div class="row" style="margin-top:8px;gap:8px"><input id="nicheQ" dir="ltr" style="flex:1;min-width:200px" value="' + esc(q) + '" data-change="set-niche" data-ch="' + ch.id + '" aria-label="عبارت جست‌وجوی نیچ"><button class="btn btn-gold" data-action="discover"' + (noKey ? " disabled" : "") + ">پیدا کن</button></div>" +
      (noKey ? '<p class="hint">ابتدا کلید API را در <a href="#settings">تنظیمات</a> وارد کن.</p>' : "") +
      '<p class="small" id="apiStatus" role="status" style="margin-top:8px">' + esc(state.api.lastStatus || "") + "</p></div>";
    if (!list.length) {
      const demo = state.competitors.filter((c) => c.isDemo);
      return h + '<div class="s-note warn" style="margin-top:14px">هنوز رقیب واقعی پیدا نشده. ' + (demo.length ? "فهرست نمایشی قدیمی (" + demo.length + " مورد) فقط در تم پیشرفته دیده می‌شود و واقعی نیست." : "") + "</div>";
    }
    const catFa = { direct: "مستقیم", emerging: "نوظهور", reference: "مرجع" };
    h += '<div class="grid g2" style="margin-top:14px"><div class="card"><h3>بازدید میانه به‌ازای هر مشترک</h3><div style="margin-top:8px">' + C.hbars(list.map((c) => ({ label: c.name, value: c.ratio || 0, display: E.fmt1(c.ratio) + "×" }))) + "</div></div>" +
      '<div class="card"><h3>نوع کانال‌های انتخاب‌شده</h3><div style="margin-top:8px">' + C.donut(["direct", "emerging", "reference"].map((k, i) => ({ label: catFa[k], value: list.filter((c) => c.category === k).length, color: ["#C6A15B", "#4F8FD9", "#4FA97A"][i] })), { size: 140, thick: 22 }) + "</div></div></div>" +
      '<div class="stack" style="gap:12px;margin-top:14px">' + list.map((c, i) =>
        '<div class="card"><div class="row" style="justify-content:space-between"><b>' + (i + 1) + ". " + esc(c.name) + '</b><span class="badge badge-gold">امتیاز ' + c.score + '</span></div>' +
        '<div class="small muted" style="margin-top:4px">' + E.fmt(c.subs) + " مشترک · میانهٔ بازدید " + E.fmt(c.medianViews) + " · " + E.fmt1(c.cadencePerWeek) + " ویدیو/هفته · شورتس " + E.fmt(c.shortsShare) + "٪ · " + esc(catFa[c.category]) + "</div>" +
        (c.topVideo ? '<p class="small" style="margin-top:6px">پربازدیدترین اخیر: <a href="https://www.youtube.com/watch?v=' + esc(c.topVideo.id) + '" target="_blank" rel="noopener">' + esc(c.topVideo.title) + "</a> (" + E.fmt(c.topVideo.views) + ")</p>" : "") +
        '<p class="small muted">درس عملی: قالب و زاویهٔ ویدیوهای پربازدیدش را بررسی کن و نسخهٔ خودت را بساز؛ کپی‌برداری نکن. <a href="' + esc(c.url) + '" target="_blank" rel="noopener">کانال</a></p></div>').join("") + "</div>" +
      '<p class="hint" style="margin-top:8px">نمونه: ۱۵ ویدیوی اخیر هر کانال. امتیاز = ۷۰٪ بازدید میانه نسبت به مشترک + ۳۰٪ تداوم انتشار. این امتیاز تقریب است، نه حقیقت.</p>';
    return h;
  }

  function settingsView(state) {
    return '<h2 class="s-title">تنظیمات</h2><div class="card"><h3>ظاهر برنامه</h3><p class="hint">تم ساده برای کار روزمره؛ تم پیشرفته همهٔ ۱۲ صفحه.</p><button class="btn" data-action="toggle-theme">رفتن به تم پیشرفته</button></div>' +
      CCC.ui.connectCard(state) +
      '<div class="card" style="margin-top:14px"><h3>ظرفیت تولید</h3><label class="f" for="setCapacity">چند ویدیو در هفته می‌توانی بسازی؟</label><input id="setCapacity" type="number" min="0" max="21" value="' + state.profile.capacityPerWeek + '" data-change="set-capacity"></div>' +
      '<div class="card" style="margin-top:14px"><div class="row"><button class="btn" data-action="export-json">خروجی JSON (بدون کلید)</button><button class="btn btn-ghost" data-action="reset-data">پاک‌کردن داده‌های محلی</button></div></div>';
  }


  /* ---------- ایدهٔ وایرال هم‌نیچ ---------- */
  function viralPanel(state, ch) {
    const P = CCC.plan, tr = (state.trends || {})[ch.id], noKey = !CCC.api.hasData(state), hasAi = !!state.api.aiKey;
    let h = '<section class="card s-viral" style="margin-bottom:16px"><h3>پیشنهاد ترندترین و وایرال‌ترین (' + esc(ch.brand.split(" — ")[0]) + ')</h3>' +
      '<p class="hint">با زدن دکمه، ویدیوهای ۱۴ روز اخیر هم‌نیچ از یوتیوب خوانده می‌شود، براساس بازدید روزانه و نسبت به مشترکان کانال سازنده رتبه می‌گیرد و برای کانال تو شخصی‌سازی می‌شود. هزینه ≈ ۱۰۳ واحد سهمیه.</p>' +
      '<div class="row" style="gap:8px;margin-top:8px"><input id="viralQ" dir="ltr" style="flex:1;min-width:200px" value="' + esc(niceQuery(state, ch)) + '" aria-label="عبارت نیچ" data-change="set-niche" data-ch="' + ch.id + '">' +
      '<button class="btn btn-gold" data-action="viral-run" data-val="' + ch.id + '"' + (noKey ? " disabled" : "") + ">پیشنهاد وایرال امروز</button>" +
      '<button class="btn" data-action="viral-prompt" data-val="' + ch.id + '">کپی پرامپت برای هوش مصنوعی</button>' +
      '<button class="btn" data-action="viral-ai" data-val="' + ch.id + '"' + (hasAi && tr && tr.items.length ? "" : " disabled") + ">شخصی‌سازی با Gemini</button></div>" +
      (noKey ? '<p class="hint">ابتدا کلید API را در <a href="#settings">تنظیمات</a> وارد کن.</p>' : "") +
      '<p class="small" id="viralStatus" role="status" style="margin-top:8px">' + esc(state.api.lastStatus || "") + "</p>";
    if (!tr || !tr.items.length) return h + '<div class="empty">هنوز ترندی خوانده نشده است.</div></section>';
    h += '<p class="hint">آخرین خواندن: ' + esc(E.dateFa(tr.at)) + " · عبارت: " + esc(tr.q) + ' · داده واقعی از یوتیوب؛ پیشنهادها قاعده‌محورند و نتیجه را تضمین نمی‌کنند.</p><div class="stack" style="gap:12px">';
    h += tr.items.slice(0, 6).map((it, i) => {
      const x = P.personalize(state, ch, it);
      return '<div class="card s-item"><div class="row" style="justify-content:space-between"><b>' + (i + 1) + ". " + esc(x.draftTitle) + '</b><span class="badge badge-gold">' + (x.format === "short" ? "شورتس" : "بلند") + (x.length ? " · " + esc(x.length) : "") + "</span></div>" +
        '<p class="small muted" style="margin-top:4px">الگوی ترند: ' + esc(x.pattern) + " — از «<a href=\"" + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.basedOn) + "</a>» (" + esc(x.channel) + ")</p>" +
        '<p class="small"><b>چرا ترند است:</b> ' + esc(x.why) + "</p><p class=\"small\"><b>قلاب:</b> " + esc(x.hook) + "</p><p class=\"small\"><b>تامبنیل:</b> " + esc(x.thumb) + '</p><p class="small muted"><b>ریسک:</b> ' + esc(x.risk) + '</p>' +
        '<button class="btn btn-sm" data-action="viral-task" data-val="' + ch.id + ":" + i + '">افزودن به تقویم (ایده)</button></div>';
    }).join("") + "</div>";
    if (tr.ai && tr.ai.ideas) h += '<h4 style="margin:14px 0 6px">شخصی‌سازی Gemini (' + esc(E.dateFa(tr.ai.at)) + ')</h4><div class="stack" style="gap:10px">' + tr.ai.ideas.map((x) => '<div class="card s-item"><b>' + esc(x.title) + '</b> <span class="badge badge-demo">' + esc(x.format) + '</span><p class="small muted">' + esc(x.basedOn || "") + " — " + esc(x.pattern || "") + '</p><p class="small"><b>قلاب:</b> ' + esc(x.hook || "") + '</p><p class="small">' + esc(x.why || "") + '</p><p class="small muted">' + esc(x.risk || "") + "</p></div>").join("") + "</div>";
    return h + "</section>";
  }
  function viralView(state, ui) {
    const ch = pickCh(state, ui);
    return '<h2 class="s-title">ایدهٔ وایرال</h2>' + pills(state, ch) + banner(ch) + viralPanel(state, ch);
  }

  /* ---------- برنامهٔ ۳۰ روزه ---------- */
  function goalOf(state, ch) { return Object.assign({ subs: 100, viewsPct: 30 }, (state.api.planGoal || {})[ch.id] || {}); }
  function planMd(pl, ch) {
    let t = "# برنامهٔ ۳۰ روزهٔ " + ch.brand + "\n\nهدف: " + pl.goal.subs + " مشترک جدید + " + pl.goal.viewsPct + "٪ رشد بازدید. اطمینان: " + pl.conf + (pl.demo ? " (داده نمایشی)" : "") + "\n\n";
    t += "- تعداد در هفته: " + pl.perWeek + " (بلند " + pl.nLong + ")\n- روزها: " + pl.days.join("، ") + "\n- ساعت: " + pl.hourInfo.text + "\n\n";
    pl.weeks.forEach((w) => { t += "## هفتهٔ " + w.n + ": " + w.title + "\n" + w.todo.map((x) => "- [ ] " + x).join("\n") + "\n\n"; pl.slots.filter((s) => s.week === w.n).forEach((s) => { t += "- " + s.date + " " + s.dayFa + " " + s.time + " | " + (s.format === "long" ? "بلند" : "شورتس") + " | " + s.idea + " (" + s.src + ")\n"; }); t += "\n"; });
    t += "## نقاط بازبینی\n" + pl.checkpoints.map((x) => "- " + x).join("\n") + "\n\n## چشم‌انداز\n" + pl.outlook.map((x) => "- " + x).join("\n") + "\n";
    return t;
  }
  function monthlyView(state, ui) {
    const ch = pickCh(state, ui), g = goalOf(state, ch), pl = CCC.plan.monthly(state, ch, g), ai = (state.plans || {})[ch.id];
    if (pl.n < 5) return '<h2 class="s-title">برنامهٔ ۳۰ روزه</h2>' + pills(state, ch) + banner(ch) + '<div class="s-note warn"><b>داده کافی نیست:</b> برای برنامهٔ قابل‌اتکا حداقل ۵ ویدیوی دارای آمار لازم است (الان ' + pl.n + "). کلید API را وصل و همگام‌سازی کن.</div>";
    const byDay = {}; pl.slots.forEach((s) => { byDay[s.dayFa] = (byDay[s.dayFa] || 0) + 1; });
    const order = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
    const nl = pl.slots.filter((s) => s.format === "long").length, ns = pl.slots.length - nl;
    let h = '<h2 class="s-title">برنامهٔ ۳۰ روزه</h2>' + pills(state, ch) + banner(ch) +
      (ch.locked ? '<div class="s-note">کانال قفل است: برنامه فقط پیشنهاد است و هیچ اقدام اجرایی انجام نمی‌شود.</div>' : "") +
      '<div class="card"><h3>هدف این ماه</h3><div class="row" style="gap:12px;margin-top:8px"><div><label class="f" for="gSubs">مشترک جدید</label><input id="gSubs" type="number" min="1" value="' + g.subs + '" data-change="plan-subs" data-ch="' + ch.id + '"></div>' +
      '<div><label class="f" for="gViews">رشد بازدید (٪)</label><input id="gViews" type="number" min="0" value="' + g.viewsPct + '" data-change="plan-views" data-ch="' + ch.id + '"></div>' +
      '<div><label class="f" for="gTz">اختلاف ساعت مخاطب با UTC</label><input id="gTz" type="number" step="0.5" placeholder="' + (pl.tz.tz == null ? "نامعلوم" : pl.tz.tz) + '" value="' + (state.profile.audienceTz == null ? "" : state.profile.audienceTz) + '" data-change="plan-tz"></div></div>' +
      '<p class="hint">منطقه زمانی: ' + esc(pl.tz.src) + ". اطمینان برنامه: " + esc(pl.conf) + ". ساعت‌ها فرضیهٔ آزمایشی‌اند، نه حقیقت.</p></div>" +
      '<div class="grid g3" style="margin-top:14px">' + kpi("انتشار در هفته", E.fmt(pl.perWeek), "ظرفیت: " + (state.profile.capacityPerWeek || "؟")) + kpi("روزهای انتشار", esc(pl.days.join("، ")), pl.useOwnDays ? "از دادهٔ خودت + پیش‌فرض" : "پیش‌فرض آزمایشی") + kpi("ترکیب", nl + " بلند + " + ns + " شورتس", esc(pl.mixWhy)) + "</div>" +
      '<div class="s-note" style="margin-top:14px"><b>ساعت:</b> ' + esc(pl.hourInfo.text) + " (اطمینان " + esc(pl.hourInfo.conf) + ")</div>" +
      '<div class="grid g2"><div class="card"><h3>تعداد انتشار در هر روز هفته</h3><div style="margin-top:8px">' + C.bars(order.map((d) => byDay[d] || 0), order.map((d) => d.slice(0, 3)), { h: 150, unit: "ویدیو" }) + '</div></div><div class="card"><h3>ترکیب فرمت</h3><div style="margin-top:8px">' + C.donut([{ label: "بلند", value: nl, color: "#4F8FD9" }, { label: "شورتس", value: ns, color: "#C6A15B" }], { size: 140, thick: 22 }) + "</div></div></div>" +
      '<div class="card" style="margin-top:14px"><h3>ریاضی هدف</h3><p class="hint">برای ' + pl.goal.subs + " مشترک جدید چند بازدید لازم است؟ " + (pl.math.assumed ? "نرخ تبدیل بازدید به مشترک فرض است (آزمایش‌نشده)؛ با اتصال Google نرخ واقعی خودت جایگزین می‌شود." : "از نرخ واقعی ۲۸ روز اخیر خودت.") + '</p><div style="margin-top:8px">' +
      C.hbars(pl.math.convs.map((x) => ({ label: x.k + " (" + (x.conv * 100).toFixed(2) + "٪)", value: x.needViews, display: E.fmt(x.needViews) })).concat(pl.math.expectedViews != null ? [{ label: "بازدید مورد انتظار با این برنامه", value: pl.math.expectedViews, display: E.fmt(pl.math.expectedViews) }] : [])) + "</div>" +
      '<p class="small muted" style="margin-top:6px">' + (pl.math.expectedViews != null ? "بازدید مورد انتظار = میانهٔ بازدید × تعداد انتشار؛ تقریب است." : "") + (pl.math.targetViews ? " هدف بازدید ۳۰ روز: " + E.fmt(pl.math.targetViews) + " (پایه " + E.fmt(pl.math.base30) + ")." : " پایهٔ بازدید ۳۰ روز در دسترس نیست.") + "</p></div>";
    pl.weeks.forEach((w) => {
      h += '<div class="card" style="margin-top:14px"><h3>هفتهٔ ' + w.n + ": " + esc(w.title) + '</h3><ul class="small" style="padding-inline-start:18px">' + w.todo.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" +
        '<div class="stack" style="gap:8px;margin-top:8px">' + (pl.slots.filter((s) => s.week === w.n).map((s) => '<div class="s-slot"><b>' + esc(s.dayFa) + " <bdi dir=\"ltr\">" + esc(s.date) + "</bdi></b> · " + esc(s.time) + ' · <span class="badge ' + (s.format === "long" ? "badge-gold" : "badge-demo") + '">' + (s.format === "long" ? "بلند" : "شورتس") + '</span><div class="small">' + esc(s.idea) + '</div><div class="small muted">منبع ایده: ' + esc(s.src) + " · " + esc(s.goalNote) + "</div></div>").join("") || '<div class="empty">انتشاری نیست</div>') + "</div></div>";
    });
    h += '<div class="grid g2" style="margin-top:14px"><div class="card"><h3>نقاط بازبینی</h3><ul class="small" style="padding-inline-start:18px">' + pl.checkpoints.map((x) => "<li>" + esc(x) + "</li>").join("") + '</ul></div><div class="card"><h3>نگاه به آینده</h3><ul class="small" style="padding-inline-start:18px">' + pl.outlook.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul></div></div>" +
      '<div class="card" style="margin-top:14px"><h3>پشتوانهٔ فرض‌ها</h3><ul class="small" style="padding-inline-start:18px">' + pl.evidence.map((e) => '<li><a href="' + esc(e.u) + '" target="_blank" rel="noopener">' + esc(e.t) + "</a></li>").join("") + '</ul><p class="hint">این منابع آماری عمومی‌اند و روی کانال تو تضمین نیستند.</p></div>' +
      '<div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn btn-gold" data-action="plan-tasks" data-val="' + ch.id + '">افزودن همهٔ انتشارها به تقویم (ایده)</button><button class="btn" data-action="plan-research" data-val="' + ch.id + '">به‌روزرسانی ترند و رقبا از یوتیوب</button><button class="btn" data-action="plan-copy" data-val="' + ch.id + '">کپی برنامه (MD)</button><button class="btn" data-action="plan-prompt" data-val="' + ch.id + '">کپی پرامپت برای هوش مصنوعی</button><button class="btn" data-action="plan-ai" data-val="' + ch.id + '"' + (state.api.aiKey ? "" : " disabled") + ">بازنگری با Gemini</button></div>" +
      '<p class="small" id="viralStatus" role="status" style="margin-top:8px">' + esc(state.api.lastStatus || "") + "</p>" +
      (ai && ai.text ? '<div class="card" style="margin-top:14px"><h3>بازنگری Gemini (' + esc(E.dateFa(ai.at)) + ')</h3><pre class="s-pre">' + esc(ai.text) + "</pre></div>" : "");
    return h;
  }

  function render(state, route, ui) {
    window.__cccState = state;
    if (route === "trend") return CCC.trend.view(state, ui);
    if (route === "viral") return viralView(state, ui);
    if (route === "monthly") return monthlyView(state, ui);
    if (route === "growth") return planView(state, ui);
    if (route === "competitors") return compView(state, ui);
    if (route === "settings") return settingsView(state);
    return home(state, ui);
  }
  CCC.simple = { render, plan, QUERY, niceQuery, viralPanel, planMd, goalOf };
})(window);
