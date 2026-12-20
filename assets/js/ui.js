/* رابط کاربری: توابع خالص تولید HTML + چند سازندهٔ متن */
(function (global) {
  "use strict";
  const CCC = (global.CCC = global.CCC || {});
  const E = CCC.engine, C = CCC.charts, D = CCC.data;

  const esc = C.esc;
  const STATUSES = ["IDEA", "RESEARCH", "SCRIPT", "PRODUCTION", "EDITING", "THUMBNAIL", "SEO", "SCHEDULED", "PUBLISHED", "ANALYSIS"];
  const STATUS_FA = {
    IDEA: "ایده", RESEARCH: "تحقیق", SCRIPT: "اسکریپت", PRODUCTION: "تولید", EDITING: "تدوین",
    THUMBNAIL: "تامبنیل", SEO: "سئو", SCHEDULED: "زمان‌بندی", PUBLISHED: "منتشرشده", ANALYSIS: "تحلیل",
  };
  const GOAL_FA = { subs: "سابسکرایبر", hours: "ساعت تماشا (۳۶۵ روز)", shorts: "بازدید شورتس (۹۰ روز)", views28: "بازدید ۲۸ روزه" };
  const GOAL_UNIT = { subs: "", hours: " ساعت", shorts: "", views28: "" };

  const chip = (label, val, current, action, extra) =>
    '<button class="chip ' + (val === current ? "on" : "") + '" data-action="' + action + '" data-val="' + esc(val) + '"' + (extra || "") + ">" + esc(label) + "</button>";

  const rel = (k) => {
    const r = D.RELIABILITY[k] || D.RELIABILITY.na;
    return '<span class="badge"><b class="dot ' + r.cls + '"></b>' + r.fa + "</span>";
  };
  const pageHead = (title, sub, actions) =>
    '<div class="page-head"><div><h2>' + esc(title) + "</h2>" + (sub ? '<p class="sub">' + sub + "</p>" : "") + "</div>" +
    (actions ? '<div class="row">' + actions + "</div>" : "") + "</div>";

  function chOptions(channels, sel, includeAll) {
    return (includeAll ? '<option value="all"' + (sel === "all" ? " selected" : "") + ">همهٔ کانال‌ها</option>" : "") +
      channels.map((c) => '<option value="' + c.id + '"' + (sel === c.id ? " selected" : "") + ">" + esc(c.brand) + (c.locked ? " (قفل)" : "") + "</option>").join("");
  }

  /* ---------- نمای کلی ---------- */
  function channelCard(ch, state) {
    const m = ch.metrics, g = E.growth(ch), mo = E.monetization(ch, state.profile);
    const ol = E.outliers(ch.videos || []);
    const progress = Math.min(
      Math.min(100, (m.subs / 500) * 100),
      Math.min(100, ((m.uploads90 || 0) / 3) * 100),
      Math.max(Math.min(100, (m.hours365 / 3000) * 100), Math.min(100, (m.shorts90 / 3000000) * 100))
    );
    const shortsViews = E.sum((ch.videos || []).filter((v) => v.type === "short").map((v) => v.views));
    const longViews = E.sum((ch.videos || []).filter((v) => v.type === "long").map((v) => v.views));
    return '<article class="card channel-card">' +
      '<div class="ch-head">' +
      '<div class="avatar" style="background:' + ch.accent + '">' + esc(ch.brand.slice(0, 2)) + "</div>" +
      "<div style=\"flex:1;min-width:0\"><h3>" + esc(ch.brand) + "</h3>" +
      '<div class="small muted mono" style="direction:ltr;text-align:right">' + esc(ch.handle) + "</div></div>" +
      (ch.locked ? '<span class="badge badge-lock">قفل عملیاتی</span>' : "") +
      '<span class="badge badge-demo">نمایشی</span></div>' +
      '<div class="grid g2" style="gap:10px">' +
      '<div><div class="label">سابسکرایبر</div><div class="kpi-sm">' + E.fmt(m.subs) + '</div><div class="small ' + (g.perDay > 0 ? "" : "muted") + '">' + (g.perDay >= 0 ? "+" : "") + E.fmt1(g.perDay * 7) + " در هفته (برآورد)</div></div>" +
      '<div><div class="label">بازدید ۲۸ روز</div><div class="kpi-sm">' + E.compact(m.views28) + "</div>" + C.sparkline(E.tail(ch.series.views, 28), { w: 96, h: 26 }) + "</div>" +
      "</div>" +
      '<div class="grid g3" style="gap:8px">' +
      ['<div><div class="label">بازدید ۷ روز</div><b>' + E.compact(m.views7) + "</b></div>",
        '<div><div class="label">ساعت ۳۶۵ روز</div><b>' + E.fmt(m.hours365) + "</b></div>",
        '<div><div class="label">ویدیو</div><b>' + E.fmt(m.videos) + "</b></div>"].join("") +
      "</div>" +
      '<div class="spread"><div class="label">مسیر آستانهٔ اولیه (۵۰۰)</div><span class="small">' + E.fmt1(progress) + "٪</span></div>" +
      '<div class="bar"><i style="width:' + progress.toFixed(1) + '%"></i></div>' +
      '<div class="spread small muted"><span>شورتس ۹۰ روز: ' + E.compact(m.shorts90) + "</span><span>" + (mo.early.eligible ? "آستانهٔ اولیه کامل" : "نرسیده") + "</span></div>" +
      (ol.length && ol[0].ratio > 1.8 ? '<div class="small"><span class="badge badge-gold">' + esc(ol[0].label) + "</span> " + esc(ol[0].title.slice(0, 42)) + "…</div>" : "") +
      '<div class="row" style="justify-content:space-between;margin-top:2px">' +
      '<a class="small" href="' + esc(ch.url) + '" target="_blank" rel="noopener">باز کردن کانال ↗</a>' +
      '<button class="btn btn-sm btn-ghost" data-action="go-channel" data-val="' + ch.id + '">جزئیات</button></div>' +
      "</article>";
  }

  function overview(state, ui) {
    const recs = E.recommendations(state).slice(0, 4);
    const kp = E.kpis(state);
    const al = E.alerts(state);
    return pageHead("نمای کلی", "چهار کانال مستقل؛ هیچ عدد تجمیعی بین کانال‌ها ساخته نمی‌شود. هر عدد منبع خودش را دارد.", "") +
      '<div class="grid g4" style="margin-bottom:16px">' +
      kpiCard("کانال‌ها", E.fmt(kp.channels), "همه جداگانه پایش می‌شوند") +
      kpiCard("نیازمند اقدام", E.fmt(kp.needsAttention), "توصیه‌های با اولویت بالا/بحرانی") +
      kpiCard("هشدارهای فعال", E.fmt(al.length), "از قواعد قابل تنظیم") +
      kpiCard("وضعیت داده", state.mode === "demo" ? "نمایشی" : "متصل", state.api.lastSync ? "آخرین همگام‌سازی: " + E.dateFa(state.api.lastSync) : "بدون همگام‌سازی واقعی") +
      "</div>" +
      '<div class="grid g2" style="margin-bottom:16px">' + state.channels.map((c) => channelCard(c, state)).join("") + "</div>" +
      '<div class="split">' +
      '<section class="card"><div class="spread" style="margin-bottom:10px"><h3>اقدام‌های پیشنهادی</h3><span class="badge badge-gold">بر پایهٔ شاهد</span></div>' +
      (recs.length ? '<div class="stack">' + recs.map(recCard).join("") + "</div>" : '<div class="empty">توصیه‌ای نیست</div>') +
      '<p class="hint" style="margin-top:10px">توصیه‌ها از قواعد شفاف روی دادهٔ موجود ساخته می‌شوند؛ در حالت نمایشی، شاهد «نمایشی» است و برای تصمیم واقعی کافی نیست.</p></section>' +
      '<section class="card"><h3 style="margin-bottom:10px">هشدارها</h3>' +
      (al.length ? '<div class="stack" style="gap:8px">' + al.map((a) => '<div class="rec"><div class="row" style="justify-content:space-between"><span class="badge ' + (a.level === "bad" ? "badge-bad" : a.level === "warn" ? "badge-warn" : "badge-gold") + '">' + (a.level === "bad" ? "مهم" : a.level === "warn" ? "هشدار" : "فرصت") + "</span><span class=\"small muted\">" + esc(brandOf(state, a.channelId)) + "</span></div><p class=\"small\" style=\"margin-top:6px\">" + esc(a.text) + "</p></div>").join("") + "</div>" : '<div class="empty">هشداری نیست</div>') +
      '<div class="divider"></div><h3 style="margin-bottom:8px">وضعیت درآمد</h3>' +
      state.channels.map((c) => {
        const mo = E.monetization(c, state.profile);
        return '<div class="kv"><span>' + esc(c.brand) + '</span><b>' + (mo.revenueBlocked ? "تبلیغاتی مسدود (کشور)" : mo.early.eligible ? "آستانهٔ اولیه" : "در حال رشد") + "</b></div>";
      }).join("") +
      '<p class="hint" style="margin-top:8px">جزئیات و مسیرهای جایگزین در بخش «درآمد».</p></section>' +
      "</div>";
  }
  function kpiCard(label, value, sub) {
    return '<div class="card"><div class="label">' + esc(label) + '</div><div class="kpi">' + esc(value) + '</div><div class="small muted">' + esc(sub) + "</div></div>";
  }
  function brandOf(state, id) { const c = state.channels.find((x) => x.id === id); return c ? c.brand : "—"; }

  function recCard(r) {
    const pr = { critical: "badge-bad", high: "badge-warn", medium: "badge-gold", low: "" }[r.priority] || "";
    return '<div class="rec"><div class="row" style="justify-content:space-between"><h4>' + esc(r.title) + '</h4><span class="badge ' + pr + '">' + esc({ critical: "بحرانی", high: "بالا", medium: "متوسط", low: "پایین" }[r.priority]) + "</span></div>" +
      '<div class="small muted" style="margin:4px 0 8px">' + esc(brandOf(window.__cccState, r.channelId)) + " · اطمینان: " + esc({ high: "بالا", medium: "متوسط", low: "کم" }[r.confidence] || r.confidence) + "</div>" +
      '<p class="small"><b>چرا:</b> ' + esc(r.why) + "</p>" +
      '<p class="small"><b>اقدام:</b> ' + esc(r.action) + "</p>" +
      '<p class="small muted"><b>شاهد:</b> ' + esc(r.evidence) + "</p>" +
      '<div class="meta-grid" style="margin-top:8px"><span>اثر: ' + esc({ high: "بالا", medium: "متوسط", low: "کم" }[r.impact] || r.impact) + "</span><span>سختی: " + esc({ high: "زیاد", medium: "متوسط", low: "کم" }[r.effort] || r.effort) + "</span><span>سنجش: " + esc(r.metric) + "</span><span>بازبینی: " + esc(r.recheck) + "</span></div></div>";
  }

  /* ---------- کانال‌ها ---------- */
  function channelsView(state) {
    return pageHead("کانال‌های من", "هر کانال هویت، نیچ و برنامهٔ جدا دارد. آمار کانال‌ها با هم جمع نمی‌شود.", "") +
      CCC.trend.addCard(state) + '<div class="stack" style="margin-top:14px">' + state.channels.map((ch) => {
        const m = ch.metrics, g = E.growth(ch), mo = E.monetization(ch, state.profile);
        const goals = (ch.goals || []).map((gl) => {
          const f = E.forecast(ch, gl);
          return '<div class="kv"><span>' + esc(GOAL_FA[gl.type] || gl.type) + " → " + E.fmt(gl.target) + "</span><b>" + (f.scenarios.base.eta ? E.dateFa(f.scenarios.base.eta) : f.scenarios.base.already ? "رسیده" : "داده ناکافی") + "</b></div>";
        }).join("");
        return '<section class="card"><div class="spread" style="align-items:flex-start">' +
          '<div class="ch-head"><div class="avatar" style="background:' + ch.accent + '">' + esc(ch.brand.slice(0, 2)) + "</div><div><h3>" + esc(ch.brand) + "</h3><div class=\"small muted\">" + esc(ch.niche) + "</div></div></div>" +
          '<div class="row">' + (ch.locked ? '<span class="badge badge-lock">قفل</span>' : "") + rel("demo") + "</div></div>" +
          (ch.locked ? '<div class="lockbar" style="margin:10px 0"><b>!</b><div>این کانال قفل عملیاتی دارد: هیچ انتشار، ویرایش، زمان‌بندی یا تغییر متادیتا مجاز نیست. فقط پایش و پیشنهاد متنی. برنامه هیچ دسترسی نوشتنی به یوتیوب ندارد.</div></div>' : "") +
          '<div class="grid g4" style="margin:12px 0">' +
          mini("سابسکرایبر", E.fmt(m.subs)) + mini("بازدید کل (عمومی)", E.compact(m.totalViews)) + mini("ویدیو", E.fmt(m.videos)) + mini("ساعت ۳۶۵ روز", E.fmt(m.hours365)) +
          mini("شورتس ۹۰ روز", E.compact(m.shorts90)) + mini("آپلود ۹۰ روز", E.fmt(m.uploads90)) +
          mini("CTR", m.ctr == null ? "ناموجود" : E.pct(m.ctr)) + mini("میانگین درصد تماشا", m.avgViewPct == null ? "ناموجود" : E.pct(m.avgViewPct)) +
          "</div>" +
          '<div class="grid g2"><div><h4 class="small muted" style="margin-bottom:6px">مسیر زمانی هدف‌ها (پیش‌بینی مدل)</h4>' + (goals || '<div class="small muted">هدفی ثبت نشده</div>') + "</div>" +
          '<div><h4 class="small muted" style="margin-bottom:6px">وضعیت مالی</h4>' +
          '<div class="kv"><span>آستانهٔ اولیه (۵۰۰)</span><b>' + (mo.early.eligible ? "رسیده" : "نرسیده") + "</b></div>" +
          '<div class="kv"><span>آستانهٔ تبلیغاتی (۱۰۰۰)</span><b>' + (mo.full.eligible ? "رسیده" : "نرسیده") + "</b></div>" +
          '<div class="kv"><span>کشور در فهرست YPP</span><b>' + (mo.country.yppListed === false ? "خیر" : mo.country.yppListed ? "بله" : "نامشخص") + "</b></div>" +
          "</div></div>" +
          '<div class="row" style="margin-top:12px"><span class="small muted">برنامهٔ انتشار: ' + esc(ch.schedule) + "</span>" +
          '<button class="btn btn-sm" data-action="go-analytics" data-val="' + ch.id + '">تحلیل این کانال</button>' +
          '<button class="btn btn-sm btn-ghost" data-action="go-content" data-val="' + ch.id + '">آزمایشگاه محتوا</button></div>' +
          "</section>";
      }).join("") + "</div>";
  }
  const mini = (l, v) => '<div><div class="label">' + esc(l) + '</div><div class="kpi-sm">' + esc(v) + "</div></div>";

  /* ---------- تحلیل‌ها ---------- */
  function analytics(state, ui) {
    const ch = state.channels.find((c) => c.id === ui.ch) || state.channels[0];
    const period = ui.period || 28;
    const sl = (arr) => E.tail(arr, period);
    const metrics = {
      views: { label: "بازدید روزانه", arr: sl(ch.series.views), color: "#C6A15B", unit: "بازدید" },
      subs: { label: "سابسکرایبر (تجمعی)", arr: sl(ch.series.subs), color: "#7FA7C9", unit: "سابسکرایبر" },
      hours: { label: "ساعت تماشا روزانه", arr: sl(ch.series.hours), color: "#E87524", unit: "ساعت" },
      shorts: { label: "بازدید شورتس روزانه", arr: sl(ch.series.shorts), color: "#4FA97A", unit: "بازدید" },
    };
    const mk = metrics[ui.metric] || metrics.views;
    const labels = sl(ch.series.dates).map(E.shortDate);
    const vids = E.outliers(ch.videos || []);
    const typeFilter = ui.vtype || "all";
    const shown = vids.filter((v) => typeFilter === "all" || v.type === typeFilter);
    const totalS = E.sum((ch.videos || []).filter((v) => v.type === "short").map((v) => v.views));
    const totalL = E.sum((ch.videos || []).filter((v) => v.type === "long").map((v) => v.views));

    return pageHead("تحلیل‌ها", "بازهٔ انتخابی فقط روی داده‌ای که سری زمانی دارد اعمال می‌شود. اعداد «ناموجود» ساخته نمی‌شوند.", "") +
      '<div class="card" style="margin-bottom:16px"><div class="row" style="justify-content:space-between">' +
      '<select data-change="ch" style="max-width:260px">' + chOptions(state.channels, ch.id) + "</select>" +
      '<div class="pill-list">' + [7, 28, 90, 365].map((p) => chip(p === 365 ? "۳۶۵ روز" : p + " روز", String(p), String(period), "set-period")).join("") + "</div></div>" +
      '<div class="pill-list" style="margin-top:10px">' + Object.keys(metrics).map((k) => chip(metrics[k].label, k, ui.metric || "views", "set-metric")).join("") + "</div>" +
      '<div class="divider"></div>' +
      C.lineChart(mk.arr, labels, { stroke: mk.color, unit: mk.unit }) +
      '<div class="row small muted" style="justify-content:space-between;margin-top:6px"><span>منبع: ' + (state.mode === "demo" ? "نمایشی" : "متصل") + "</span><span>بازه: " + period + " روز · " + esc(mk.unit) + "</span></div></div>" +

      '<div class="split" style="margin-bottom:16px">' +
      '<div class="card"><h3 style="margin-bottom:10px">ترکیب شورتس و بلند</h3>' +
      C.donut([{ label: "شورتس", value: totalS, color: "#E87524" }, { label: "بلند", value: totalL, color: "#C6A15B" }]) +
      '<p class="hint" style="margin-top:8px">نسبت بر پایهٔ مجموع بازدید ویدیوهای همین فهرست (۸ ویدیوی نمونه) است، نه کل کانال.</p></div>' +
      '<div class="card"><h3 style="margin-bottom:10px">مقایسهٔ کلیدی</h3>' +
      C.hbars([
        { label: "بازدید ۷ روز", value: ch.metrics.views7, display: E.compact(ch.metrics.views7) },
        { label: "بازدید ۲۸ روز", value: ch.metrics.views28, display: E.compact(ch.metrics.views28) },
        { label: "ساعت ۳۶۵ روز", value: ch.metrics.hours365, display: E.fmt(ch.metrics.hours365), cls: "green" },
        { label: "شورتس ۹۰ روز", value: ch.metrics.shorts90, display: E.compact(ch.metrics.shorts90), cls: "blue" },
      ]) + '<p class="hint" style="margin-top:8px">مقیاس هر ردیف نسبت به بزرگ‌ترین مقدار همان فهرست است؛ برای مقایسهٔ نسبی، نه جمع.</p></div></div>' +

      '<section class="card pad0"><div class="spread" style="padding:14px 18px"><h3>ویدیوها و آوتلایرها</h3>' +
      '<div class="pill-list">' + chip("همه", "all", typeFilter, "set-vtype") + chip("بلند", "long", typeFilter, "set-vtype") + chip("شورتس", "short", typeFilter, "set-vtype") + "</div></div>" +
      '<div class="scroll-x"><table><thead><tr><th>عنوان</th><th>نوع</th><th class="num">بازدید</th><th class="num">نسبت به میانه</th><th class="num">پسند</th><th class="num">درصد تماشا</th><th class="num">CTR</th><th>انتشار</th></tr></thead><tbody>' +
      shown.map((v) => '<tr><td style="min-width:250px">' + esc(v.title) + '</td><td><span class="badge">' + (v.type === "short" ? "شورت" : "بلند") + "</span></td>" +
        '<td class="num">' + E.fmt(v.views) + '</td><td class="num">' + E.fmt1(v.ratio) + "×</td>" +
        '<td class="num">' + E.fmt(v.likes) + '</td><td class="num">' + E.pct(v.avgViewPct) + '</td><td class="num">' + (v.ctr == null ? "ناموجود" : E.pct(v.ctr)) + "</td><td class=\"small muted\">" + E.dateFa(v.publishedAt) + "</td></tr>").join("") +
      "</tbody></table></div></section>" +
      '<p class="hint" style="margin-top:10px">«نسبت به میانه» = بازدید ویدیو ÷ میانهٔ بازدید همان فهرست. این عدد رابطهٔ علّی ثابت نمی‌کند. CTR و ایمپرشن در YouTube Analytics API در دسترس نیستند؛ هر جا «ناموجود» است باید از استودیو دستی وارد شود.</p>';
  }

  /* ---------- رقبا ---------- */
  function competitorsView(state, ui) {
    const cat = ui.compCat || "all";
    const list = state.competitors.filter((c) => cat === "all" || c.category === cat);
    const catFa = { direct: "مستقیم", emerging: "نوظهور هم‌اندازه", reference: "مرجع موفق" };
    return pageHead("هوشمندی رقبا", "فقط دادهٔ عمومی. هیچ ادعایی دربارهٔ CTR، ریتنشن، درآمد یا مخاطب خصوصی کانال‌های دیگر ساخته نمی‌شود.", '<button class="btn btn-sm btn-ghost" data-action="comp-help">چطور داده واقعی بیاورم؟</button>') +
      '<div class="card" style="margin-bottom:16px"><div class="policy small">آستانهٔ پیش‌فرض کشف رقیب نوظهور: کانال ≤ ۳۶ ماه، سابسکرایبر بین ۰٫۵× و ۲× کانال من، فرمت مشابه. این پارامترها قابل تغییرند (فایل داده). فهرست زیر نمونه است و برای نمایش رابط ساخته شده — نه کانال واقعی.</div>' +
      '<div class="pill-list" style="margin-top:10px">' + chip("همه", "all", cat, "set-compcat") + chip("مستقیم", "direct", cat, "set-compcat") + chip("نوظهور", "emerging", cat, "set-compcat") + chip("مرجع", "reference", cat, "set-compcat") + "</div></div>" +

      '<section class="card pad0" style="margin-bottom:16px"><div class="scroll-x"><table><thead><tr><th>کانال (نمونه)</th><th>دسته</th><th class="num">سابسکرایبر</th><th class="num">ویدیو</th><th>ساخت</th><th class="num">آپلود/۳۰ روز</th><th class="num">میانه بازدید</th><th class="num">شورتس٪</th><th>موضوع‌ها</th></tr></thead><tbody>' +
      list.map((c) => '<tr><td style="min-width:220px">' + esc(c.name) + (c.isDemo ? ' <span class="badge badge-demo">نمایشی</span>' : "") + "</td><td>" + esc(catFa[c.category] || c.category) + "</td>" +
        '<td class="num">' + E.fmt(c.subs) + '</td><td class="num">' + E.fmt(c.videos) + "</td><td class=\"small muted\">" + esc(c.created) + '</td><td class="num">' + E.fmt(c.uploads30) + '</td><td class="num">' + E.fmt(c.medianViews) + '</td><td class="num">' + E.fmt(c.shortsShare) + "</td><td class=\"small muted\">" + esc((c.topics || []).join("، ")) + "</td></tr>").join("") +
      "</tbody></table></div></section>" +

      '<div class="grid g2">' + state.competitors.flatMap((c) => (c.outliers || []).map((o) => {
        const ratio = o.median ? o.views / o.median : 0;
        const score = Math.round(E.clamp((Math.log2(ratio + 0.25) + 1) * 33, 0, 100));
        return '<div class="card"><div class="row" style="justify-content:space-between">' + (c.isDemo ? '<span class="badge badge-demo">نمایشی</span>' : '<span class="badge badge-live">عمومی</span>') + '<span class="badge badge-gold">آوتلایر ' + E.fmt1(ratio) + "×</span></div>" +
          '<h3 style="margin:8px 0 4px">' + esc(o.title) + "</h3>" +
          '<div class="small muted">' + esc(c.name) + " · " + E.fmt(o.views) + " بازدید / میانه " + E.fmt(o.median) + "</div>" +
          '<div class="row" style="margin-top:8px"><span class="label">Outlier Score</span><b>' + score + "</b></div>" +
          '<div class="bar" style="margin-top:4px"><i style="width:' + score + '%"></i></div>' +
          '<p class="hint" style="margin-top:8px">فرضیه‌های جایگزین: موضوع، تامبنیل، زمان انتشار، تبلیغ خارجی یا یک موج خارجی. دادهٔ عمومی علت را اثبات نمی‌کند.</p></div>';
      })).join("") + "</div>" +
      '<div class="card" style="margin-top:16px"><h3 style="margin-bottom:8px">افزودن رقیب به فهرست پایش</h3>' +
      '<form data-form="add-competitor" class="row" style="align-items:flex-end">' +
      '<div class="field"><label class="f" for="compName">نام کانال</label><input id="compName" name="name" placeholder="نام دقیق"></div>' +
      '<div class="field"><label class="f" for="compUrl">لینک کانال</label><input id="compUrl" name="url" placeholder="https://www.youtube.com/@..." dir="ltr"></div>' +
      '<div class="field" style="max-width:190px"><label class="f" for="compCat">دسته</label><select id="compCat" name="category"><option value="direct">مستقیم</option><option value="emerging">نوظهور</option><option value="reference">مرجع</option></select></div>' +
      '<button class="btn btn-gold" type="submit">افزودن (در انتظار داده)</button></form>' +
      '<p class="hint" style="margin-top:8px">این فرم فقط یک رکورد «در انتظار داده» می‌سازد؛ عدد حدسی برای کانال واقعی ثبت نمی‌شود. پر کردن آمار نیاز به منبع عمومی رسمی یا ورود دستی خودت دارد.</p></div>';
  }

  /* ---------- آزمایشگاه محتوا ---------- */
  function contentLab(state, ui) {
    const chId = ui.ideaCh || "pianova";
    const ideas = state.ideas.filter((i) => i.channelId === chId);
    const w = state.weights;
    const wLabel = { fit: "تناسب مخاطب", niche: "ارتباط با نیچ", trend: "قدرت روند", competitor: "فرصت رقابتی", feasibility: "امکان تولید", monetization: "پتانسیل درآمد", saturation: "اشباع (کمتر بهتر)" };
    return pageHead("آزمایشگاه محتوا", "هر پیشنهاد با شاهد، شکاف و امتیاز شفاف می‌آید. هیچ ایدهٔ عمومی و بی‌داده تولید نمی‌شود.", "") +
      '<div class="split" style="margin-bottom:16px"><div class="card"><h3 style="margin-bottom:10px">وزن‌های امتیاز فرصت</h3>' +
      E.WEIGHT_KEYS.map((k) => '<div style="margin-bottom:10px"><div class="spread small"><span>' + wLabel[k] + '</span><b>' + w[k] + "</b></div>" +
        '<div class="slider"><input type="range" min="0" max="40" value="' + w[k] + '" data-weight="' + k + '" aria-label="' + wLabel[k] + '"><span></span></div></div>').join("") +
      '<p class="hint">با تغییر وزن‌ها امتیازها بلافاصله بازمحاسبه می‌شوند. مجموع وزن‌ها لازم نیست ۱۰۰ باشد.</p></div>' +
      '<div class="card"><h3 style="margin-bottom:10px">کانال</h3><select data-change="ideaCh">' + chOptions(state.channels, chId) + "</select>" +
      '<div class="divider"></div><h4 class="small muted">چطور شاهد بسازم؟</h4><ul class="hint" style="padding-inline-start:18px;margin-top:6px">' +
      "<li>در استودیو: Research → «آنچه بینندگانت در کانال‌های دیگر دیدند» و آوتلایرها.</li><li>جست‌وجوی یوتیوب + دادهٔ عمومی ویدیوها (بازدید/تاریخ) با API.</li><li>Google Trends فقط برای مقایسهٔ نسبی عبارت‌ها؛ عدد مطلق بازدید نیست.</li><li>هر شاهد را با تاریخ ثبت کن تا بعداً قابل بازبینی باشد.</li></ul></div></div>" +

      (function () { const c = state.channels.find((x) => x.id === chId); return c && CCC.simple ? (ui.sch = chId, CCC.simple.viralPanel(state, c)) : ""; })() +
      (ui.pkgText ? '<section class="card" style="margin-bottom:16px"><div class="spread" style="margin-bottom:8px"><h3>پکیج تولید — فقط پیشنهاد متنی</h3><div class="row"><button class="btn btn-sm" data-action="copy-pkg">کپی پکیج</button><button class="btn btn-sm btn-ghost" data-action="download-pkg">دانلود MD</button></div></div>' +
        '<textarea readonly spellcheck="false" style="min-height:320px">' + esc(ui.pkgText) + "</textarea>" +
        '<p class="hint" style="margin-top:8px">این پکیج از موضوع و شاهد همین ایده ساخته شده؛ هیچ عدد بازدید وعده داده نشده است.</p></section>' : "") +
      '<div class="stack">' + (ideas.length ? ideas.map((i) => ideaCard(i, chId, w)).join("") : '<div class="empty">برای این کانال ایده‌ای ثبت نشده</div>') + "</div>";
  }

  function ideaCard(idea, chId, w) {
    const s = E.opportunity(idea, w);
    const parts = Object.keys(s.parts).map((k) =>
      '<div><div class="spread small"><span>' + esc({ fit: "تناسب", niche: "نیچ", trend: "روند", competitor: "رقبا", feasibility: "تولید", monetization: "درآمد", saturation: "عدم اشباع" }[k]) + "</span><b>" + E.fmt(s.parts[k]) + '</b></div><div class="bar" style="height:5px"><i style="width:' + E.fmt(s.parts[k]) + '%"></i></div></div>').join("");
    return '<section class="card"><div class="spread" style="align-items:flex-start"><div><div class="row"><h3>' + esc(idea.topic) + "</h3>" + (idea.locked ? '<span class="badge badge-lock">قفل</span>' : "") + "</div>" +
      '<div class="small muted" style="margin-top:4px">' + esc(idea.format) + " · پنجرهٔ انتشار: " + esc(idea.window) + "</div></div>" +
      '<div style="text-align:center;min-width:96px"><div class="kpi">' + s.score + '</div><div class="small muted">امتیاز فرصت (' + s.band + ")</div></div></div>" +
      '<p class="small" style="margin-top:8px"><b>شاهد:</b> ' + esc(idea.evidence) + "</p>" +
      '<div class="grid g4" style="gap:10px;margin:12px 0">' + parts + "</div>" +
      '<div class="row"><button class="btn btn-sm" data-action="make-package" data-val="' + idea.id + '">ساخت پکیج محتوا</button>' +
      '<button class="btn btn-sm btn-ghost" data-action="idea-to-task" data-val="' + idea.id + '">افزودن به تقویم</button></div>' +
      (idea.locked ? '<p class="hint" style="margin-top:8px">این کانال قفل است؛ بستهٔ محتوا فقط پیشنهاد متنی است و نباید به انتشار منجر شود.</p>' : "") +
      "</section>";
  }

  function packageFor(idea, ch) {
    const t = idea.topic;
    return [
      "# پکیج محتوا — " + ch.brand,
      "موضوع: " + t,
      "فرمت پیشنهادی: " + idea.format + " · پنجره: " + idea.window,
      "منبع شاهد: " + idea.evidence,
      "",
      "## ۳ تیتر جایگزین",
      "1. " + t,
      "2. " + t + " — با یک مثال شنیداری",
      "3. «قبل و بعد»: " + t.replace(/^«|»$/g, ""),
      "",
      "## ۳ مفهوم تامبنیل",
      "1. یک تصویر بزرگ + ۳ کلمه؛ کنتراست بالا، بدون متن ریز.",
      "2. قبل/بعد کنار هم با یک فلش؛ قابل فهم در اندازهٔ موبایل.",
      "3. چهره/دست در حالت عمل + یک عدد یا سؤال کوتاه.",
      "",
      "## قلاب ۱۵ ثانیهٔ اول",
      "«اگر [مشکل مشخص] را داری، مشکل تو [تشخیص غیرمنتظره] نیست؛ [علت واقعی] است. در [زمان] نشان می‌دهم چطور تستش کنی.»",
      "بدون معرفی طولانی، بدون موسیقی مقدمه، بدون «سلام به همه».",
      "",
      "## ساختار صحنه‌به‌صحنه",
      "1. نتیجه/مسئله (۰:۰۰–۰:۱۵)",
      "2. چرا روش فعلی جواب نمی‌دهد (۰:۱۵–۰:۵۰)",
      "3. نمایش عملی ۱ (۰:۵۰–۰۲:۳۰)",
      "4. خطای رایج + اصلاح (۰۲:۳۰–۰۴:۰۰)",
      "5. جمع‌بندی قابل اجرا + قدم بعدی مشخص (۰۴:۰۰–۰۵:۳۰)",
      "",
      "## توضیح (Description)",
      "دو خط خلاصهٔ ارزش ویدیو + سه تایم‌استمپ + لینک مرتبط. بدون کلیدواژهٔ نامرتبط.",
      "",
      "## کلیدواژه‌های مرتبط",
      "بر پایهٔ خود موضوع بساز؛ هر کلیدواژه باید در تیتر/توضیح طبیعی باشد. کلیدواژهٔ نامرتبط = ریسک سیاست و افت نگه‌داشت.",
      "",
      "## هشتگ",
      "۲ تا ۳ هشتگ مرتبط، نه بیشتر.",
      "",
      "## CTA",
      "یکی: «ویدیوی مرتبط بعدی» یا «تمرین ۵ دقیقه‌ای». CTA دوگانه نگذار.",
      "",
      "## چک‌لیست تولید",
      "- [ ] قلاب در ۱۵ ثانیه آزمون شد",
      "- [ ] صدا و زیرنویس",
      "- [ ] تامبنیل در اندازهٔ موبایل خوانا",
      "- [ ] تیتر بدون اغراق / کلیک‌فریب",
      "- [ ] توضیح و تایم‌استمپ",
      "- [ ] بازبینی حق استفادهٔ موسیقی",
      "- [ ] زمان‌بندی و بررسی مالکیت محتوا",
      "",
      "## هدف‌های KPI (نسبت به میانهٔ خودت، نه وعدهٔ وایرال)",
      "- بازدید ۴۸ ساعت: حدود میانهٔ ۱۰ ویدیوی آخر",
      "- درصد تماشا: نه کمتر از میانگین کانال",
      "- سابسکرایبر به‌ازای ۱۰۰۰ بازدید: ثبت عدد پایه و مقایسه",
      "",
      "## برنامهٔ ارزیابی پس از انتشار",
      "۲۴ ساعت: خطاهای فنی · ۷۲ ساعت: نگه‌داشت · ۱۴ روز: بازدید نسبت به میانه · ۲۸ روز: تصمیم تکرار/توقف.",
      "",
      (ch.locked ? "## قفل\nکانال قفل است. این پکیج فقط سند پیشنهادی است و اجرای آن نیاز به اجازهٔ صریح دارد." : ""),
    ].join("\n");
  }

  /* ---------- رشد ---------- */
  function growthView(state, ui) {
    const chId = ui.growthCh || state.channels[0].id;
    const ch = state.channels.find((c) => c.id === chId);
    const mo = E.monetization(ch, state.profile);
    const cards = (ch.goals || []).map((gl) => {
      const f = E.forecast(ch, gl);
      const sc = f.scenarios;
      const scen = (key, label, cls) => {
        const s = sc[key];
        const eta = s.already ? "رسیده" : s.eta ? E.dateFa(s.eta) : "—";
        return '<div class="kv"><span>' + label + "</span><b>" + eta + (s.days ? " · " + E.fmt(s.days) + " روز" : "") + "</b></div>";
      };
      return '<section class="card"><div class="spread"><div><div class="label">هدف</div><h3>' + esc(GOAL_FA[gl.type]) + " → " + E.fmt(gl.target) + "</h3>" +
        '<div class="small muted">امین فعلی: ' + E.fmt(f.current) + " · باقی‌مانده: " + E.fmt(f.remaining) + "</div></div>" +
        C.ring(f.pct || 0, "پیشرفت", null) + "</div>" +
        '<div class="divider"></div>' +
        (f.sufficient ? "" : '<div class="lockbar" style="margin-bottom:8px"><b>!</b><div>INSUFFICIENT DATA FOR A RELIABLE FORECAST — با تاریخچهٔ موجود نمی‌توان تاریخ قابل اتکا داد. عدد زیر فقط مدل است، نه وعده.</div></div>') +
        scen("conservative", "محافظه‌کارانه") + scen("base", "واقع‌بینانه") + scen("optimistic", "خوش‌بینانه") +
        '<div class="row" style="margin-top:10px"><button class="btn btn-sm btn-ghost" data-action="del-goal" data-val="' + ch.id + "|" + gl.id + '">حذف هدف</button>' +
        '<span class="small muted">مدل: نرخ ۲۸ روزه + سه سناریو. برای ساعت/شورتس، انقضای پنجرهٔ غلتان لحاظ می‌شود.</span></div></section>';
    }).join("");

    return pageHead("مسیر رشد", "پیش‌بینی فقط از مشاهدهٔ واقعی ساخته می‌شود؛ اگر داده کم باشد صریح می‌گوید.", "") +
      '<div class="card" style="margin-bottom:16px"><div class="row" style="justify-content:space-between"><select data-change="growthCh" style="max-width:280px">' + chOptions(state.channels, chId) + "</select>" +
      '<span class="small muted">نرخ فعلی: ' + E.fmt1(E.growth(ch).perDay) + " سابسکرایبر/روز · " + E.fmt1(E.growth(ch).perMonth) + " در ماه</span></div>" +
      '<div class="divider"></div><form data-form="add-goal" class="row" style="align-items:flex-end">' +
      '<input type="hidden" name="channelId" value="' + ch.id + '">' +
      '<div class="field"><label class="f" for="goalType">نوع هدف</label><select id="goalType" name="type"><option value="subs">سابسکرایبر</option><option value="hours">ساعت تماشا (۳۶۵ روز)</option><option value="shorts">بازدید شورتس (۹۰ روز)</option><option value="views28">بازدید ۲۸ روزه</option></select></div>' +
      '<div class="field"><label class="f" for="goalTarget">مقدار هدف</label><input id="goalTarget" name="target" inputmode="numeric" placeholder="1000"></div>' +
      '<button class="btn btn-gold" type="submit">افزودن هدف</button></form></div>' +
      '<div class="grid g2">' + (cards || '<div class="empty">هدفی ثبت نشده</div>') + "</div>" +
      '<div class="card" style="margin-top:16px"><h3 style="margin-bottom:8px">آستانه‌های مالی این کانال</h3>' +
      '<div class="kv"><span>سابسکرایبر تا ۵۰۰</span><b>' + E.fmt(mo.gaps.subsEarly) + "</b></div>" +
      '<div class="kv"><span>ساعت تا ۳۰۰۰ (بلند)</span><b>' + E.fmt(mo.gaps.hoursEarly) + "</b></div>" +
      '<div class="kv"><span>شورتس تا ۳ میلیون (۹۰ روز)</span><b>' + E.fmt(mo.gaps.shortsEarly) + "</b></div>" +
      '<div class="kv"><span>سابسکرایبر تا ۱۰۰۰</span><b>' + E.fmt(mo.gaps.subsFull) + "</b></div>" +
      '<div class="kv"><span>ساعت تا ۴۰۰۰ (بلند)</span><b>' + E.fmt(mo.gaps.hoursFull) + "</b></div>" +
      '<p class="hint" style="margin-top:8px">ساعت‌های فید شورتس در شرط ساعت بلند شمرده نمی‌شوند. این اعداد «فاصله تا آستانه» هستند، نه پیش‌بینی.</p></div>';
  }

  /* ---------- درآمد ---------- */
  function monetizationView(state) {
    const cards = state.channels.map((ch) => {
      const mo = E.monetization(ch, state.profile);
      const row = (ok, label) => '<div class="kv"><span>' + label + '</span><b class="' + (ok ? "" : "muted") + '">' + (ok ? "✓" : "—") + "</b></div>";
      return '<section class="card"><div class="spread"><h3>' + esc(ch.brand) + "</h3>" + (ch.locked ? '<span class="badge badge-lock">قفل</span>' : "") + "</div>" +
        (mo.revenueBlocked ? '<div class="lockbar" style="margin:10px 0"><b>!</b><div><b>مسیر تبلیغاتی YPP برای کشور انتخابی «' + esc(mo.country.name) + '» باز نیست.</b> کشور در فهرست رسمی مناطق پشتیبانی‌شدهٔ YPP دیده نمی‌شود. هیچ راه‌حل جعلی هویت/سکونت/پرداخت پیشنهاد نمی‌شود؛ برنامهٔ درآمد جایگزین پایین‌تر آمده است.</div></div>' : "") +
        '<div class="grid g2" style="gap:14px"><div><h4 class="small" style="color:var(--gold)">آستانهٔ اولیه (حمایت/عضویت)</h4>' +
        row(mo.early.subs, "۵۰۰ سابسکرایبر") + row(mo.early.uploads, "۳ آپلود عمومی در ۹۰ روز") + row(mo.early.hours, "۳٬۰۰۰ ساعت بلند (۳۶۵ روز)") + row(mo.early.shorts, "یا ۳ میلیون بازدید شورتس (۹۰ روز)") +
        '<div class="small" style="margin-top:6px">نتیجه: <b>' + (mo.early.eligible ? "رسیده" : "نرسیده") + "</b></div></div>" +
        '<div><h4 class="small" style="color:var(--gold)">آستانهٔ درآمد تبلیغاتی</h4>' +
        row(mo.full.subs, "۱٬۰۰۰ سابسکرایبر") + row(mo.full.hours, "۴٬۰۰۰ ساعت بلند (۳۶۵ روز)") + row(mo.full.shorts, "یا ۱۰ میلیون بازدید شورتس (۹۰ روز)") +
        '<div class="small" style="margin-top:6px">نتیجه: <b>' + (mo.full.eligible ? "رسیده" : "نرسیده") + "</b></div></div></div>" +
        '<div class="divider"></div><h4 class="small muted" style="margin-bottom:6px">سلامت حساب</h4>' +
        (mo.health.length ? mo.health.map((h) => '<div class="small"><span class="badge ' + (h.level === "bad" ? "badge-bad" : "badge-warn") + '">' + (h.level === "bad" ? "مهم" : "هشدار") + "</span> " + esc(h.text) + "</div>").join("") : '<div class="small muted">موردی ثبت نشده</div>') +
        '<p class="hint" style="margin-top:8px">فاصله‌ها: سابسکرایبر ' + E.fmt(mo.gaps.subsFull) + " · ساعت بلند " + E.fmt(mo.gaps.hoursFull) + " · شورتس " + E.fmt(mo.gaps.shortsFull) + "</p></section>";
    }).join("");

    return pageHead("مرکز درآمد", "آستانه‌ها از صفحات رسمی YPP خوانده شده‌اند. درآمد «تخمینی» هرگز به‌عنوان درآمد واقعی نمایش داده نمی‌شود.", "") +
      '<div class="card" style="margin-bottom:16px"><div class="small">کشور ثبت‌شده: <b>' + esc(state.profile.country) + "</b> · " +
      'منابع: <a href="https://support.google.com/youtube/answer/72851" target="_blank" rel="noopener">YPP overview</a> · ' +
      '<a href="https://support.google.com/youtube/answer/94522" target="_blank" rel="noopener">Monetization thresholds</a> · ' +
      '<a href="https://support.google.com/youtube/answer/7101720" target="_blank" rel="noopener">YPP availability</a></div>' +
      '<p class="hint" style="margin-top:6px">کشور از تنظیمات خوانده می‌شود، نه از IP. وضعیت هر کشور باید در صفحهٔ رسمی دوباره بررسی شود؛ این برنامه جایگزین بررسی حقوقی/مالی نیست.</p></div>' +
      '<div class="grid g2" style="margin-bottom:16px">' + cards + "</div>" +
      '<section class="card"><h3 style="margin-bottom:10px">مسیرهای درآمد جایگزین (قانونی)</h3>' +
      '<div class="scroll-x"><table><thead><tr><th>مسیر</th><th>پیش‌نیاز</th><th>هزینه</th><th>محرک درآمد</th><th>ریسک</th><th>گام بعدی</th></tr></thead><tbody>' +
      E.ALT_REVENUE.map((r) => "<tr><td style=\"min-width:190px\"><b>" + esc(r.title) + "</b><div class=\"small muted\">" + esc(r.legal) + "</div></td><td>" + esc(r.req) + "</td><td>" + esc(r.cost) + "</td><td>" + esc(r.drivers) + "</td><td>" + esc(r.risk) + "</td><td>" + esc(r.steps) + "</td></tr>").join("") +
      "</tbody></table></div>" +
      '<p class="hint" style="margin-top:8px">هیچ عدد درآمدی برای این مسیرها پیش‌بینی نمی‌شود، چون ورودی واقعی (قیمت، نرخ تبدیل، تقاضا) موجود نیست. محدودیت پرداخت بین‌المللی و مالیات را با مشاور محلی بررسی کن؛ جعل هویت/سکونت ممنوع است.</p></section>';
  }

  /* ---------- شبکه ---------- */
  function networkView(state) {
    const msg = (n) => "Hi — I came across " + n.name + " and the way you explain " + (n.type === "channel" ? "piano practice" : "music") + " is unusually clear.\n\n" +
      "I run a small channel on one-hand piano / piano education and I'm working on a piece about the gap between practice time and actual progress. " +
      "If you're open to it, I'd love to propose a short joint video or an interview — no rush, and no obligation.\n\n" +
      "Either way, thanks for the work you put out.\n";
    return pageHead("شبکه و همکاری", "کاندیدها رتبه‌بندی شده‌اند. هیچ پیامی خودکار ارسال نمی‌شود؛ هر پیام را خودت بازبینی و ارسال کن.", "") +
      '<div class="lockbar" style="margin-bottom:16px"><b>i</b><div>فهرست زیر نمونه است. برای کاندید واقعی: از جست‌وجوی یوتیوب/اینستاگرام یا فایل صادرشده استفاده کن. آمار کاندیدهای واقعی باید عمومی و با تاریخ ثبت شود.</div></div>' +
      '<div class="grid g2">' + state.network.map((n) => '<section class="card"><div class="spread"><div><h3>' + esc(n.name) + "</h3>" +
      '<div class="small muted">' + esc(n.type) + " · " + esc(n.size) + " · " + esc(n.lang) + " · فعالیت: " + esc(n.activity) + "</div></div>" +
      '<span class="badge badge-demo">نمایشی</span></div>' +
      '<div class="row" style="margin:10px 0"><span class="label">تناسب</span><div class="bar" style="flex:1"><i style="width:' + n.relevance + '%"></i></div><b>' + n.relevance + "</b></div>" +
      '<p class="small"><b>اقدام پیشنهادی:</b> ' + esc(n.action) + "</p>" +
      '<div class="row" style="margin-top:8px"><button class="btn btn-sm btn-ghost" data-action="copy-text" data-text="' + esc(msg(n)) + '">کپی پیام انگلیسی</button>' +
      '<span class="small muted">قبل از ارسال شخصی‌سازی کن</span></div></section>').join("") + "</div>";
  }

  /* ---------- تقویم ---------- */
  function calendarView(state) {
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth();
    const first = new Date(Date.UTC(y, m, 1));
    const daysIn = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const startIdx = (first.getUTCDay() + 1) % 7;
    const byDay = {};
    state.tasks.forEach((t) => { (byDay[t.due] = byDay[t.due] || []).push(t); });
    let cells = "";
    for (let i = 0; i < startIdx; i++) cells += '<div class="day" style="opacity:.35"></div>';
    for (let d = 1; d <= daysIn; d++) {
      const iso = new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
      const evs = byDay[iso] || [];
      cells += '<div class="day' + (iso === now.toISOString().slice(0, 10) ? " today" : "") + '"><span class="n">' + d + "</span>" +
        evs.map((t) => '<span class="ev' + (isLocked(state, t.channelId) ? " locked" : "") + '" title="' + esc(t.title) + '">' + esc(t.title.slice(0, 30)) + "</span>").join("") + "</div>";
    }
    const cols = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
    const overdue = state.tasks.filter((t) => t.due < now.toISOString().slice(0, 10) && t.status !== "PUBLISHED");
    return pageHead("تقویم محتوا", "ظرفیت هفتگی از تنظیمات خوانده می‌شود و برنامهٔ غیرواقعی پیشنهاد نمی‌شود.", "") +
      (overdue.length ? '<div class="lockbar" style="margin-bottom:12px"><b>!</b><div>' + E.fmt(overdue.length) + " کار عقب‌افتاده: " + overdue.map((t) => esc(t.title)).join("، ") + "</div></div>" : "") +
      '<section class="card" style="margin-bottom:16px"><div class="row" style="justify-content:space-between;margin-bottom:10px"><h3>' +
      new Intl.DateTimeFormat("fa-IR", { month: "long", year: "numeric" }).format(now) + "</h3>" +
      '<span class="small muted">ظرفیت: ' + E.fmt(state.profile.capacityPerWeek) + " ویدیو در هفته · وضعیت‌ها: " + E.fmt(STATUSES.length) + "</span></div>" +
      '<div class="cal">' + cols.map((c) => '<div class="dow">' + c + "</div>").join("") + cells + "</div></section>" +

      '<section class="card" style="margin-bottom:16px"><h3 style="margin-bottom:10px">کارهای جاری</h3><div class="stack" style="gap:8px">' +
      state.tasks.map((t) => '<div class="task"><div style="flex:1;min-width:0"><b style="font-size:13px">' + esc(t.title) + "</b>" +
        '<div class="small muted">' + esc(brandOf(state, t.channelId)) + " · مهلت: " + E.dateFa(t.due) + " · " + esc(t.format || "") + "</div>" +
        '<div class="status-flow" style="margin-top:4px">' + STATUSES.map((s) => "<span class=\"" + (s === t.status ? "on" : "") + "\">" + STATUS_FA[s] + "</span>").join(" › ") + "</div></div>" +
        '<select data-task-status="' + t.id + '" aria-label="وضعیت کار">' + STATUSES.map((s) => '<option value="' + s + '"' + (s === t.status ? " selected" : "") + ">" + STATUS_FA[s] + "</option>").join("") + "</select></div>").join("") +
      "</div></section>" +

      '<section class="card"><h3 style="margin-bottom:10px">افزودن کار</h3><form data-form="add-task" class="row" style="align-items:flex-end">' +
      '<div class="field"><label class="f" for="taskCh">کانال</label><select id="taskCh" name="channelId">' + chOptions(state.channels, state.channels[0].id) + "</select></div>" +
      '<div class="field" style="flex:2"><label class="f" for="taskTitle">عنوان</label><input id="taskTitle" name="title" placeholder="مثلاً: اسکریپت ویدیوی X"></div>' +
      '<div class="field" style="max-width:150px"><label class="f" for="taskDue">مهلت</label><input id="taskDue" name="due" type="date"></div>' +
      '<div class="field" style="max-width:150px"><label class="f" for="taskStatus">وضعیت</label><select id="taskStatus" name="status">' + STATUSES.map((s) => '<option value="' + s + '">' + STATUS_FA[s] + "</option>").join("") + "</select></div>" +
      '<button class="btn btn-gold" type="submit">افزودن</button></form>' +
      '<p class="hint" style="margin-top:8px">برای کانال قفل، افزودن کار انتشار/تغییر مسدود است؛ فقط کار تحلیلی مجاز است.</p></section>';
  }
  function isLocked(state, id) { const c = state.channels.find((x) => x.id === id); return !!(c && c.locked); }

  /* ---------- استودیوی AI ---------- */
  function aiStudio(state, ui) {
    const p = ui.prompt || { tool: "hark", taskKey: "competitor_research", modeKey: "research", channelId: state.channels[0].id };
    const ch = state.channels.find((c) => c.id === p.channelId) || state.channels[0];
    return pageHead("استودیوی هوش مصنوعی", "پرامپت آماده برای Hark و Manus، مخصوص همین کانال. بدون راز، بدون ادعای دسترسی تأییدنشده.", "") +
      '<div class="card" style="margin-bottom:16px"><div class="grid g2">' +
      '<div><label class="f" for="pTool">ابزار</label><select id="pTool" data-change="p-tool"><option value="hark"' + (p.tool === "hark" ? " selected" : "") + '>Hark</option><option value="manus"' + (p.tool === "manus" ? " selected" : "") + ">Manus</option></select></div>" +
      '<div><label class="f" for="pCh">کانال</label><select id="pCh" data-change="p-ch">' + chOptions(state.channels, ch.id) + "</select></div>" +
      '<div><label class="f" for="pTask">وظیفه</label><select id="pTask" data-change="p-task">' + Object.keys(CCC.prompts.TASKS).map((k) => '<option value="' + k + '"' + (p.taskKey === k ? " selected" : "") + ">" + CCC.prompts.TASKS[k].fa + "</option>").join("") + "</select></div>" +
      '<div><label class="f" for="pMode">حالت اجرا</label><select id="pMode" data-change="p-mode">' + Object.keys(CCC.prompts.MODES).map((k) => '<option value="' + k + '"' + (p.modeKey === k ? " selected" : "") + ">" + CCC.prompts.MODES[k].fa + "</option>").join("") + "</select></div>" +
      "</div><div class=\"row\" style=\"margin-top:12px\"><button class=\"btn btn-gold\" data-action=\"gen-prompt\">ساخت پرامپت</button>" +
      '<span class="small muted">کانال قفل: حالت «اجرا» به‌صورت خودکار به «تحقیق» تنزل می‌کند.</span></div>' +
      (ch.locked && p.modeKey === "execute" ? '<div class="lockbar" style="margin-top:10px"><b>!</b><div>این کانال قفل است؛ خروجی اجرایی برای آن ساخته نمی‌شود.</div></div>' : "") +
      "</div>" +
      '<section class="card"><div class="spread" style="margin-bottom:8px"><h3>خروجی</h3><button class="btn btn-sm" data-action="copy-el" data-val="#promptOut">کپی پرامپت</button></div>' +
      '<textarea id="promptOut" readonly spellcheck="false" style="min-height:360px">' + esc(ui.promptOut || "هنوز پرامپتی ساخته نشده. دکمهٔ ساخت را بزن.") + "</textarea>" +
      '<p class="hint" style="margin-top:8px">پرامپت هیچ رمز/توکن ندارد و هیچ اکشن بیرونی را مجاز نمی‌داند. Hark و Manus ممکن است بعضی ابزارها را نداشته باشند؛ پرامپت خودش می‌گوید در نبود دسترسی صریح اعلام کند.</p></section>';
  }

  /* ---------- گزارش‌ها ---------- */
  function reportsView(state) {
    const md = buildReport(state);
    return pageHead("گزارش‌ها", "گزارش متنی قابل کپی و دانلود. هر بخش منبع دادهٔ خودش را می‌نویسد.", '<button class="btn btn-sm" data-action="download-report">دانلود MD</button><button class="btn btn-sm btn-ghost" data-action="download-csv">CSV ویدیوها</button>') +
      '<section class="card"><textarea id="reportOut" readonly spellcheck="false" style="min-height:420px">' + esc(md) + "</textarea>" +
      '<p class="hint" style="margin-top:8px">در حالت نمایشی، این گزارش برای تصمیم واقعی نیست. پس از اتصال OAuth همین ساختار با دادهٔ تأییدشده پر می‌شود.</p></section>';
  }
  function buildReport(state) {
    const L = [];
    L.push("# گزارش Creator Command Center");
    L.push("تاریخ: " + new Date().toISOString().slice(0, 10) + " · حالت داده: " + (state.mode === "demo" ? "نمایشی" : "متصل") + " · کشور: " + state.profile.country);
    L.push("");
    state.channels.forEach((ch) => {
      const m = ch.metrics, mo = E.monetization(ch, state.profile), g = E.growth(ch);
      L.push("## " + ch.brand + " (" + ch.handle + ")");
      L.push("- سابسکرایبر: " + E.fmt(m.subs) + " · رشد روزانه: " + E.fmt1(g.perDay));
      L.push("- بازدید ۷/۲۸ روز: " + E.fmt(m.views7) + " / " + E.fmt(m.views28));
      L.push("- ساعت بلند ۳۶۵ روز: " + E.fmt(m.hours365) + " · شورتس ۹۰ روز: " + E.fmt(m.shorts90));
      L.push("- آستانهٔ اولیه: " + (mo.early.eligible ? "رسیده" : "نرسیده") + " · تبلیغاتی: " + (mo.full.eligible ? "رسیده" : "نرسیده"));
      L.push("- کشور در فهرست YPP: " + (mo.country.yppListed === false ? "خیر" : mo.country.yppListed ? "بله" : "نامشخص"));
      L.push("- قفل: " + (ch.locked ? "بله" : "خیر") + " · منبع اعداد: " + (state.mode === "demo" ? "نمایشی" : "متصل/واردشده"));
      L.push("");
    });
    L.push("## توصیه‌های اولویت‌دار");
    E.recommendations(state).slice(0, 8).forEach((r) => {
      L.push("- [" + r.priority + "] " + brandOf(state, r.channelId) + " — " + r.title);
      L.push("  شاهد: " + r.evidence);
      L.push("  اقدام: " + r.action + " · سنجش: " + r.metric + " · بازبینی: " + r.recheck);
    });
    L.push("");
    L.push("## محدودیت‌ها");
    L.push("- هیچ آمار خصوصی کانال دیگران در این گزارش نیست.");
    L.push("- CTR/ایمپرشن از API در دسترس نیست؛ فقط ورود دستی.");
    L.push("- پیش‌بینی‌ها مدل‌اند، نه وعده.");
    return L.join("\n");
  }

  /* ---------- تنظیمات ---------- */

  function connectCard(state) {
    const a = state.api || {};
    const used = a.quotaUsed || 0, lim = a.quotaLimit || 10000;
    return '<section class="card" style="margin-top:16px"><h3 style="margin-bottom:6px">اتصال دادهٔ واقعی</h3>' +
      '<p class="hint">گام ۱: کلید YouTube Data API (راهنما: docs/GUIDE_FA.md). با آن، مشترک/بازدید کل/ویدیوهای اخیر هر ۴ کانال خوانده می‌شود. فقط خواندن است و کلید فقط در همین مرورگر می‌ماند.</p>' +
      '<div class="grid g2" style="margin-top:8px"><div><label class="f" for="apiKey">کلید API</label><input id="apiKey" type="password" autocomplete="off" dir="ltr" placeholder="AIza..." value="' + esc(a.dataApiKey || "") + '" data-change="set-key"></div>' +
      '<div style="align-self:end" class="row"><button class="btn" data-action="test-key">آزمایش کلید</button><button class="btn" data-action="sync-all">همگام‌سازی همهٔ کانال‌ها</button></div></div>' +
      '<p class="hint" style="margin-top:6px">سهمیهٔ مصرف‌شده در این مرورگر: ' + used + ' از ' + lim + ' واحد (هر همگام‌سازی ≈ ۳ واحد برای هر کانال).</p>' +
      '<div class="divider"></div><h3 style="margin-bottom:6px">گام ۲: CTR و Impressions (ورود CSV)</h3>' +
      '<p class="hint">این اعداد از API عمومی نمی‌آیند. در YouTube Studio → Analytics → Advanced mode → Content → Export current view → CSV بگیر و اینجا وارد کن.</p>' +
      '<div class="grid g2" style="margin-top:8px"><div><label class="f" for="csvCh">کانال</label><select id="csvCh" data-change="csv-ch">' +
      state.channels.map((c) => '<option value="' + c.id + '">' + esc(c.brand) + "</option>").join("") + '</select></div>' +
      '<div><label class="f" for="csvFile">فایل CSV</label><input id="csvFile" type="file" accept=".csv,text/csv" data-change="import-csv"></div></div>' +

      '<div class="divider"></div><h3 style="margin-bottom:6px">گام ۳ (اختیاری): اتصال Google برای آمار خصوصی</h3>' +
      '<p class="hint">با OAuth Client ID خودت (بدون سرور و بدون secret) بازدید ۲۸ روز، ساعت پخش، مشترک خالص و نمودار ۹۰ روزه خوانده می‌شود. توکن یک ساعت اعتبار دارد و فقط در همین مرورگر می‌ماند. CTR/Impressions همچنان فقط CSV است.</p>' +
      '<div class="grid g2" style="margin-top:8px"><div><label class="f" for="clientId">OAuth Client ID</label><input id="clientId" dir="ltr" placeholder="123-abc.apps.googleusercontent.com" value="' + esc(a.clientId || "") + '" data-change="set-clientid"></div>' +
      '<div style="align-self:end" class="row"><button class="btn" data-action="connect-google">اتصال Google و خواندن آمار</button><button class="btn btn-ghost" data-action="clear-keys">پاک‌کردن کلید و توکن</button></div></div>' +
      '<p class="hint" style="margin-top:6px">' + (a.oauth && a.oauth.exp > Date.now() ? "توکن فعال است (تا " + E.dateFa(new Date(a.oauth.exp).toISOString()) + ")؛ کلیدها و Client ID بین بستن و باز کردن برنامه ذخیره می‌مانند. توکن Google در مرورگر حداکثر ۱ ساعت اعتبار دارد و با باز کردن برنامه خودکار تمدید می‌شود؛ اگر Google اجازه ندهد دکمهٔ «اتصال» را بزن." : "توکن فعال نیست.") + "</p>" +
      '<div class="divider"></div><h3 style="margin-bottom:6px">گام ۳ب (پیشنهادی): Cloudflare Worker برای OAuth و تمدید دائمی</h3>' +
      '<p class="hint">Worker کلید YouTube و refresh token را رمزنگاری‌شده نگه می‌دارد و هر ساعت توکن تازه می‌دهد؛ بدون کلیک و بدون وابستگی به باز بودن برنامه. یک بار: در Google Cloud یک OAuth Client از نوع Web application بساز (Redirect URI: آدرس Worker + /auth/callback)، صفحهٔ رضایت را روی In production بگذار، سپس «صفحهٔ راه‌اندازی Worker» را باز کن و Client ID/Secret/کلید را همان‌جا (نه اینجا) بچسبان. APP_TOKEN را از صاحب Worker بگیر و یک بار اینجا بزن.</p>' +
      '<div class="grid g2" style="margin-top:8px"><div><label class="f" for="workerUrl">آدرس Worker</label><input id="workerUrl" dir="ltr" placeholder="https://ccc-api.xxx.workers.dev" value="' + esc(a.workerUrl || "") + '" data-change="set-worker"></div>' +
      '<div><label class="f" for="appToken">APP_TOKEN</label><input id="appToken" type="password" autocomplete="off" dir="ltr" value="' + esc(a.appToken || "") + '" data-change="set-apptoken"></div></div>' +
      '<div class="row" style="margin-top:8px"><button class="btn" data-action="worker-setup">صفحهٔ راه‌اندازی Worker</button><button class="btn" data-action="worker-connect">اتصال Google با Worker</button><button class="btn" data-action="test-worker">آزمایش Worker</button><button class="btn" data-action="worker-token">گرفتن توکن و آمار خصوصی</button></div>' +
      '<div class="divider"></div><h3 style="margin-bottom:6px">گام ۴ (اختیاری): هوش مصنوعی Gemini برای شخصی‌سازی</h3><p class="hint">کلید از Google AI Studio؛ فقط در همین مرورگر می‌ماند. بدون کلید، دکمهٔ «کپی پرامپت» را در هر هوش مصنوعی دلخواه استفاده کن.</p>' +
      '<div class="grid g2" style="margin-top:8px"><div><label class="f" for="aiKey">کلید Gemini</label><input id="aiKey" type="password" autocomplete="off" dir="ltr" placeholder="AIza..." value="' + esc(a.aiKey || "") + '" data-change="set-aikey"></div><div><label class="f" for="aiModel">مدل</label><input id="aiModel" dir="ltr" placeholder="gemini-flash-latest" value="' + esc(a.aiModel || "") + '" data-change="set-aimodel"></div></div>' +
      '<p class="hint">به‌روزرسانی خودکار: اگر کلید API باشد و آخرین همگام‌سازی بیش از ۱۰ دقیقه پیش باشد، با باز کردن برنامه (و هر ۱۰ دقیقه) آمار هر ۴ کانال تازه می‌شود (≈ ۱۲ واحد در هر دور).</p>' +
      '<p class="small" id="apiStatus" role="status" style="margin-top:10px">' + esc(a.lastStatus || "") + "</p></section>";
  }

  function settingsView(state) {
    return pageHead("تنظیمات", "همه‌چیز محلی ذخیره می‌شود. هیچ دادهٔ شخصی به سرور این برنامه ارسال نمی‌شود.", "") +
      '<div class="split"><section class="card"><h3 style="margin-bottom:10px">پروفایل و کشور</h3>' +
      '<div class="grid g2"><div><label class="f" for="setCountry">کشور (برای YPP و پرداخت)</label><select id="setCountry" data-change="set-country">' +
      Object.keys(D.COUNTRIES).map((k) => '<option value="' + k + '"' + (state.profile.country === k ? " selected" : "") + ">" + esc(D.COUNTRIES[k].name) + "</option>").join("") +
      "</select></div>" +
      '<div><label class="f" for="setCapacity">ظرفیت تولید (ویدیو در هفته)</label><input id="setCapacity" type="number" min="0" max="21" value="' + state.profile.capacityPerWeek + '" data-change="set-capacity"></div></div>' +
      '<p class="hint" style="margin-top:8px">کشور از IP خوانده نمی‌شود. وضعیت حقوقی/پرداخت باید جداگانه بررسی شود.</p>' +
      '<div class="divider"></div><h3 style="margin-bottom:8px">هشدارها</h3>' +
      state.alertRules.map((r) => '<label class="row small" style="justify-content:space-between;padding:5px 0;border-bottom:1px dashed #2c2c34"><span>' + esc(r.label) + '</span><input type="checkbox" style="width:auto" data-rule="' + r.id + '"' + (r.on ? " checked" : "") + "></label>").join("") +
      '<div class="divider"></div><h3 style="margin-bottom:8px">قفل کانال هنرمند</h3>' +
      '<p class="small">کانال ALI BAGHBANI قفل است و از داده‌های ذخیره‌شده هم قابل بازکردن نیست. برنامه هیچ scope نوشتنی ندارد؛ بنابراین «تغییر کانال» از این برنامه ممکن نیست. رفع قفل فقط با تصمیم صریح تو و تغییر در کد/داده انجام می‌شود، نه با یک دکمه.</p>' +
      "</section>" +
      '<section class="card"><h3 style="margin-bottom:10px">داده</h3>' +
      '<div class="row"><button class="btn" data-action="export-json">خروجی JSON</button><button class="btn" data-action="download-report">گزارش MD</button><button class="btn btn-ghost" data-action="reset-data">بازگشت به دادهٔ نمایشی</button></div>' +
      '<div class="divider"></div><label class="f" for="importFile">ورود داده (JSON صادرشده از همین برنامه یا اسکریپت)</label>' +
      '<input id="importFile" type="file" accept="application/json" data-change="import-json">' +
      '<p class="hint" style="margin-top:8px">ورود داده جایگزین کامل وضعیت فعلی می‌شود. پیش از ورود، خروجی بگیر. دادهٔ کانال قفل حتی پس از ورود، قفل می‌ماند.</p>' +
      '<div class="divider"></div><h3 style="margin-bottom:8px">سیاست و شفافیت</h3>' +
      '<ul class="hint" style="padding-inline-start:18px"><li>داده عمومی رقبا نباید بیش از دورهٔ مجاز نگه داشته شود؛ اسکریپت همگام‌سازی باید رکوردهای قدیمی را حذف کند.</li>' +
      "<li>هیچ اسکرپ غیرمجاز یا دور زدن API در این پروژه نیست.</li><li>همهٔ محاسبات محلی است؛ دادهٔ ذخیره‌شده در مرورگر را می‌توانی کامل پاک کنی.</li>" +
      '<li>مستندات: <a href="docs/GUIDE_FA.md">docs/README.md</a> · <a href="docs/POLICY.md">POLICY.md</a></li></ul>' +
      '<div class="divider"></div><h3 style="margin-bottom:8px">دربارهٔ دادهٔ نمایشی</h3><p class="small muted">همهٔ اعداد این نسخه ساختگی و با برچسب «نمایشی» هستند. برای دادهٔ واقعی، Worker را مستقر و OAuth را وصل کن (docs/SETUP.md).</p>' +
      "</section></div>" + connectCard(state);
  }

  function render(state, route, ui) {
    window.__cccState = state;
    if ((state.profile.theme !== "pro" || route === "viral" || route === "monthly" || route === "trend") && CCC.simple) { if (route === "viral" || route === "monthly" || route === "trend") ui.sch = ui.sch || "pianova"; return CCC.simple.render(state, route, ui); }
    switch (route) {
      case "channels": return channelsView(state, ui);
      case "analytics": return analytics(state, ui);
      case "competitors": return competitorsView(state, ui);
      case "content-lab": return contentLab(state, ui);
      case "growth": return growthView(state, ui);
      case "monetization": return monetizationView(state);
      case "network": return networkView(state);
      case "calendar": return calendarView(state);
      case "ai-studio": return aiStudio(state, ui);
      case "reports": return reportsView(state);
      case "settings": return settingsView(state);
      default: return overview(state, ui);
    }
  }

  CCC.ui = { connectCard, render, packageFor, buildReport, STATUSES, STATUS_FA, GOAL_FA, GOAL_UNIT, esc };
})(window);
