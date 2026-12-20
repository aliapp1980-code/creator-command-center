/* صفحهٔ «رشد واقعی» و کارت «افزودن کانال» (مشترک بین تم ساده و پیشرفته) */
(function (global) {
  "use strict";
  const CCC = global.CCC, E = CCC.engine, C = CCC.charts, H = CCC.hist, esc = C.esc;
  const fmt = (n) => (n == null ? "—" : E.fmt(n));
  const sgn = (n) => (n == null ? "—" : (n > 0 ? "+" : "") + E.fmt(Math.round(n * 10) / 10));

  function addCard(state) {
    const hasKey = CCC.api.hasData(state);
    const mine = state.channels.filter((c) => c.userAdded);
    return '<section class="card" id="addChannel"><h3>افزودن کانال</h3>' +
      '<p class="hint">لینک کانال (youtube.com/@نام یا /channel/UC…)، یا @handle، یا شناسهٔ UC… را بچسبان. فقط آمار عمومی خوانده می‌شود و هیچ تغییری روی کانال انجام نمی‌شود.</p>' +
      '<form data-form="add-channel" class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><input name="link" dir="ltr" style="flex:1;min-width:220px" placeholder="https://www.youtube.com/@channel" aria-label="لینک یا شناسهٔ کانال" required>' +
      '<button class="btn btn-gold"' + (hasKey ? "" : " disabled") + ">افزودن</button></form>" +
      (hasKey ? "" : '<p class="small" style="margin-top:6px">برای افزودن، ابتدا کلید YouTube یا Worker را در <a href="#settings">تنظیمات</a> وصل کن.</p>') +
      '<p class="small" id="addStatus" role="status" style="margin-top:6px"></p>' +
      (mine.length ? '<div class="divider"></div><div class="stack" style="gap:6px">' + mine.map((c) => '<div class="row" style="justify-content:space-between"><span>' + esc(c.brand) + ' <span class="muted small" dir="ltr">' + esc(c.handle || c.channelId) + '</span></span><button class="btn btn-ghost" data-action="remove-channel" data-val="' + c.id + '">حذف</button></div>').join("") + "</div>" : "") +
      "</section>";
  }

  function view(state, ui) {
    const chId = ui.trendCh || state.channels[0].id;
    const ch = state.channels.find((c) => c.id === chId) || state.channels[0];
    const metric = ui.trendMetric || "subs";
    const st = H.stats(state, ch), s = st.s;
    const real = ch.reliability && ch.reliability.public === "api";
    const key = metric === "subs" ? "s" : "v";
    const pts = s.rows.filter((r) => r[key] != null);
    const sel = '<select data-change="trendCh" aria-label="کانال" style="max-width:280px">' + state.channels.map((c) => '<option value="' + c.id + '"' + (c.id === ch.id ? " selected" : "") + ">" + esc(c.brand) + (c.locked ? " (قفل)" : "") + "</option>").join("") + "</select>";
    const tabs = '<div class="pill-list">' + [["subs", "مشترک"], ["views", "بازدید کل"]].map((x) => '<button class="chip' + (metric === x[0] ? " on" : "") + '" data-action="set-trend-metric" data-val="' + x[0] + '">' + x[1] + "</button>").join("") + "</div>";
    let h = '<h2 class="s-title">رشد واقعی</h2><div class="row" style="gap:10px;margin-bottom:12px;flex-wrap:wrap">' + sel + tabs + '<button class="btn" data-action="sync-all">به‌روزرسانی الان</button></div>';
    if (!real) {
      h += '<div class="s-note warn"><b>این کانال هنوز داده واقعی ندارد.</b> نمودار فقط از آمار واقعی ساخته می‌شود و دادهٔ نمایشی در آن نمی‌آید. کلید را وارد و «به‌روزرسانی الان» را بزن.</div>';
    } else {
      h += '<div class="grid g3">' +
        '<div class="card s-kpi"><div class="muted small">مشترک الان</div><div class="s-big">' + fmt(st.cur) + '</div></div>' +
        '<div class="card s-kpi"><div class="muted small">تغییر ۷ روز</div><div class="s-big">' + (st.d7 ? sgn(st.d7.value) : "—") + '</div><div class="small muted">' + (st.d7 ? "طی " + st.d7.span + " روز ثبت‌شده" : "هنوز ۷ روز داده نیست") + "</div></div>" +
        '<div class="card s-kpi"><div class="muted small">تغییر ۲۸ روز</div><div class="s-big">' + (st.d28 ? sgn(st.d28.value) : "—") + '</div><div class="small muted">' + (st.d28 ? "طی " + st.d28.span + " روز ثبت‌شده" : "هنوز ۲۸ روز داده نیست") + "</div></div></div>";
      h += '<div class="card" style="margin-top:14px"><h3>' + (metric === "subs" ? "مشترک در طول زمان" : "بازدید کل کانال در طول زمان") + "</h3><div dir=\"ltr\" style=\"margin-top:8px\">" +
        (pts.length >= 2 ? C.lineChart(pts.map((r) => r[key]), pts.map((r) => E.shortDate(r.d)), { zero: false, unit: metric === "subs" ? "مشترک" : "بازدید", stroke: metric === "subs" ? "#7FA7C9" : "#C6A15B" }) :
          '<div class="empty">فقط ' + pts.length + " نقطهٔ واقعی ثبت شده. هر بار که برنامه باز شود (و روزانه توسط Worker) یک نقطه اضافه می‌شود؛ نمودار از دو نقطه به بعد رسم می‌شود.</div>") + "</div>" +
        '<p class="hint" style="margin-top:6px">' + pts.length + " نقطهٔ واقعی" + (pts.length ? " از " + esc(E.dateFa(pts[0].d)) : "") + (s.oauth ? " · شامل سری روزانهٔ Analytics (مشترک گذشته از روی شمارش فعلی برآورد شده)" : " · عکس روزانهٔ آمار عمومی؛ یوتیوب مشترک را برای کانال‌های بالای ۱۰۰۰ گرد می‌کند") + ".</p></div>";
      if (st.ms) h += '<div class="s-note" style="margin-top:14px"><b>هدف بعدی ' + fmt(st.ms.target) + " مشترک:</b> " + (st.ms.days != null ? "با نرخ ثبت‌شدهٔ اخیر (" + st.ms.basis + " روز) حدود " + fmt(st.ms.days) + " روز دیگر. این برآورد خطی است، نه تضمین." : "برای برآورد، نرخ رشد مثبت و چند روز داده لازم است.") + "</div>";
      if (s.rows.length) h += '<details class="card" style="margin-top:14px"><summary>جدول نقاط ثبت‌شده</summary><div class="small" style="margin-top:8px">' + s.rows.slice(-14).reverse().map((r) => '<div class="kv"><span dir="ltr">' + esc(r.d) + "</span><b>" + fmt(r.s) + " مشترک · " + fmt(r.v) + " بازدید</b></div>").join("") + "</div></details>";
    }
    const al = H.outlierAlerts(state);
    if (al.length) h += '<div class="card" style="margin-top:14px"><h3>هشدار: ویدیوی پرت رقبا</h3><ul class="small" style="padding-inline-start:18px">' + al.map((a) => "<li>" + esc(a.comp) + ": «" + esc(a.title) + "» " + fmt(a.views) + " بازدید (" + a.x + " برابر میانهٔ خودش)</li>").join("") + "</ul></div>";
    h += '<div style="margin-top:14px">' + addCard(state) + "</div>";
    return h;
  }
  CCC.trend = { view, addCard };
})(window);
