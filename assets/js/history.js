/* تاریخچهٔ رشد واقعی: عکس روزانهٔ آمار عمومی (مرورگر + Worker) و سری روزانهٔ Analytics (OAuth).
   اصل: هیچ نقطهٔ ساختگی؛ اگر داده نیست، نمودار نیست. */
(function (global) {
  "use strict";
  const CCC = (global.CCC = global.CCC || {});
  const today = () => new Date().toISOString().slice(0, 10);
  const dayMs = 864e5;
  const t = (d) => Date.parse(d + "T00:00:00Z");

  function ensure(state) { state.history = state.history || {}; return state.history; }

  /* یک نقطه در روز برای هر کانالی که آمار عمومی واقعی دارد */
  function snap(state) {
    const h = ensure(state); let n = 0; const d = today();
    state.channels.forEach((ch) => {
      if (!(ch.reliability && ch.reliability.public === "api")) return;
      const m = ch.metrics || {};
      if (m.subs == null && m.totalViews == null) return;
      const arr = (h[ch.id] = h[ch.id] || []);
      const row = { d, s: m.subs == null ? null : m.subs, v: m.totalViews == null ? null : m.totalViews, n: m.videos == null ? null : m.videos };
      const last = arr[arr.length - 1];
      if (last && last.d === d) arr[arr.length - 1] = row; else arr.push(row);
      if (arr.length > 800) arr.splice(0, arr.length - 800);
      n++;
    });
    return n;
  }

  /* ادغام تاریخچهٔ Worker (کلید = channelId)؛ نقطهٔ محلی همان روز برنده است */
  function merge(state, remote) {
    const h = ensure(state); let added = 0;
    state.channels.forEach((ch) => {
      const rows = remote && ch.channelId && remote[ch.channelId];
      if (!rows || !rows.length) return;
      const map = {};
      rows.forEach((r) => { map[r.d] = { d: r.d, s: r.s, v: r.v, n: r.n }; });
      (h[ch.id] || []).forEach((r) => { if (!map[r.d]) added--; map[r.d] = r; });
      const out = Object.keys(map).sort().map((k) => map[k]);
      added += out.length;
      h[ch.id] = out.slice(-800);
    });
    return Math.max(0, added);
  }

  /* سری ترکیبی: Analytics (برآورد از روی شمارش فعلی) زیر، عکس‌های روزانه رویش */
  function series(state, ch) {
    const map = {};
    const o = ch.oauthSeries;
    if (o && o.dates) o.dates.forEach((d, i) => { map[d] = { d, s: o.subs[i], v: null, src: "oauth", dv: o.views[i] }; });
    ((state.history || {})[ch.id] || []).forEach((r) => { map[r.d] = Object.assign({}, map[r.d] || {}, { d: r.d, s: r.s != null ? r.s : (map[r.d] || {}).s, v: r.v, n: r.n, src: "snap" }); });
    const rows = Object.keys(map).sort().map((k) => map[k]);
    const snaps = rows.filter((r) => r.src === "snap").length;
    return { rows, dates: rows.map((r) => r.d), subs: rows.map((r) => (r.s == null ? null : r.s)), views: rows.map((r) => (r.v == null ? null : r.v)), snaps, oauth: !!(o && o.dates && o.dates.length), points: rows.length };
  }

  function delta(rows, key, days) {
    const pts = rows.filter((r) => r[key] != null);
    if (pts.length < 2) return null;
    const last = pts[pts.length - 1];
    const target = t(last.d) - days * dayMs;
    let base = null;
    for (let i = pts.length - 1; i >= 0; i--) { if (t(pts[i].d) <= target) { base = pts[i]; break; } }
    if (!base) { base = pts[0]; if (t(last.d) - t(base.d) < days * dayMs * 0.6) return null; }
    const span = (t(last.d) - t(base.d)) / dayMs;
    if (span <= 0) return null;
    return { value: last[key] - base[key], span: Math.round(span), perDay: (last[key] - base[key]) / span };
  }

  const MILESTONES = [100, 500, 1000, 5000, 10000, 50000, 100000, 500000, 1000000];
  function stats(state, ch) {
    const s = series(state, ch), rows = s.rows;
    const d7 = delta(rows, "s", 7), d28 = delta(rows, "s", 28), d90 = delta(rows, "s", 90);
    const v7 = delta(rows, "v", 7), v28 = delta(rows, "v", 28);
    const cur = ch.metrics && ch.metrics.subs != null ? ch.metrics.subs : null;
    const ref = d28 || d7 || d90;
    let ms = null;
    if (cur != null) {
      const next = MILESTONES.find((x) => x > cur);
      if (next) ms = { target: next, days: ref && ref.perDay > 0 ? Math.ceil((next - cur) / ref.perDay) : null, basis: ref ? ref.span : null };
    }
    return { s, d7, d28, d90, v7, v28, cur, ms };
  }

  /* هشدار پرت: رقیب واقعی که بازدید تک‌ویدیویش ≥ ۳ برابر میانهٔ خودش است */
  function outlierAlerts(state) {
    const out = [];
    (state.competitors || []).forEach((c) => {
      if (c.isDemo || c.pending) return;
      (c.outliers || []).forEach((o) => { if (o.median && o.views >= 3 * o.median) out.push({ comp: c.name, title: o.title, views: o.views, x: +(o.views / o.median).toFixed(1) }); });
    });
    return out.slice(0, 5);
  }

  /* ثبت کانال‌ها و دریافت تاریخچه از Worker (اختیاری) */
  async function workerSync(state, opts) {
    const api = CCC.api;
    if (!api.workerReady(state)) return { skipped: true };
    const ids = state.channels.map((c) => c.channelId).filter(Boolean);
    if (!ids.length) return { skipped: true };
    const f = (opts && opts.fetch) || global.fetch;
    const base = state.api.workerUrl.replace(/\/+$/, "");
    let res = await f(base + "/api/watch", { method: "POST", headers: { "x-app-token": state.api.appToken, "content-type": "application/json" }, body: JSON.stringify({ ids }) });
    if (!res.ok) return { error: res.status };
    const body = await api.workerFetch(state, "/api/history?ids=" + encodeURIComponent(ids.join(",")), opts);
    return { merged: merge(state, body.history || {}) };
  }

  CCC.hist = { snap, merge, series, stats, delta, outlierAlerts, workerSync, MILESTONES };
})(typeof window !== "undefined" ? window : globalThis);
