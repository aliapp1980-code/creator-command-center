/* آداپتور داده: YouTube Data API v3 (دادهٔ عمومی با کلید API) + ورود CSV از YouTube Studio + Worker اختیاری.
   اصل: متریک نیامده = null، نه صفر. خطاها دقیق و فارسی گزارش می‌شوند. */
(function (global) {
  "use strict";
  const CCC = (global.CCC = global.CCC || {});
  const BASE = "https://www.googleapis.com/youtube/v3";
  const COST = { channels: 1, playlistItems: 1, videos: 1, search: 100 };

  function err(code, message, extra) {
    const e = new Error(message);
    e.code = code;
    Object.assign(e, extra || {});
    return e;
  }

  /* طبقه‌بندی پاسخ خطای گوگل → کد و پیام فارسی */
  function classify(status, body) {
    const e = body && body.error ? body.error : {};
    const reason = (e.errors && e.errors[0] && e.errors[0].reason) || "";
    const msg = String(e.message || "");
    if (/API key not valid|keyInvalid/i.test(msg + reason)) return err("invalid_key", "کلید API نامعتبر است. کلید را دوباره از Google Cloud کپی کن (بدون فاصله).", { status });
    if (/quotaExceeded|dailyLimitExceeded|rateLimitExceeded/i.test(reason)) return err("quota", "سهمیهٔ روزانهٔ API تمام شده. سهمیه نیمه‌شب وقت اقیانوس آرام ریست می‌شود؛ فردا دوباره امتحان کن.", { status });
    if (/accessNotConfigured|SERVICE_DISABLED|has not been used|is disabled/i.test(msg + reason)) return err("api_disabled", "YouTube Data API v3 در پروژهٔ Google Cloud فعال نیست. در Library آن را Enable کن.", { status });
    if (/ipRefererBlocked|referer|API_KEY_HTTP_REFERRER_BLOCKED/i.test(msg + reason)) return err("referrer", "کلید با محدودیت HTTP referrer بسته شده و آدرس این سایت در فهرست مجاز نیست.", { status });
    if (status === 403) return err("forbidden", "دسترسی رد شد: " + (msg || reason), { status });
    if (status === 404) return err("not_found", "پیدا نشد.", { status });
    if (status === 400) return err("bad_request", "درخواست نامعتبر: " + (msg || reason), { status });
    return err("unknown", "خطای نامشخص (" + status + "): " + msg, { status });
  }

  const workerReady = (st) => !!(st && st.api && /^https:\/\//.test(st.api.workerUrl || "") && st.api.appToken);
  const hasData = (st) => !!(st && st.api && (st.api.dataApiKey || workerReady(st)));

  async function call(key, path, params, opts) {
    opts = opts || {};
    const viaWorker = !key && opts.state && workerReady(opts.state);
    if (!key && !viaWorker) throw err("no_key", "ابتدا کلید API را وارد کن (یا Worker را وصل کن).");
    const f = opts.fetch || global.fetch;
    const q = new URLSearchParams(viaWorker ? params : Object.assign({}, params, { key }));
    let res;
    try {
      res = viaWorker
        ? await f(opts.state.api.workerUrl.replace(/\/+$/, "") + "/api/yt/" + path + "?" + q.toString(), { headers: { "x-app-token": opts.state.api.appToken } })
        : await f(BASE + "/" + path + "?" + q.toString());
    } catch (e) {
      throw err("network", "ارتباط برقرار نشد (اینترنت، فیلترشکن/DNS یا مسدودسازی مرورگر). جزئیات: " + (e && e.message), {});
    }
    let body = null;
    try { body = await res.json(); } catch (e) { /* پاسخ غیر JSON */ }
    if (!res.ok) throw classify(res.status, body);
    if (opts.state) {
      const today = new Date().toISOString().slice(0, 10);
      if (opts.state.api.quotaDay !== today) { opts.state.api.quotaDay = today; opts.state.api.quotaUsed = 0; }
      opts.state.api.quotaUsed = (opts.state.api.quotaUsed || 0) + (COST[path.split("/")[0]] || 1);
    }
    return body || {};
  }

  /* ISO 8601 duration → ثانیه */
  function isoSec(d) {
    const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(d || "");
    if (!m) return null;
    return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0);
  }

  async function testKey(key, opts) {
    // هزینه: ۱ واحد سهمیه. از کانال PIANOVA استفاده می‌کند.
    const r = await call(key, "channels", { part: "id", id: "UCOSuxVcSMIAqLlIFdSOU1Zw" }, opts);
    return { ok: true, found: (r.items || []).length };
  }

  async function channelPublic(key, ref, opts) {
    const params = { part: "snippet,statistics,contentDetails" };
    if (ref.id && /^UC[\w-]{20,}$/.test(ref.id)) params.id = ref.id;
    else if (ref.handle) params.forHandle = ref.handle.startsWith("@") ? ref.handle : "@" + ref.handle;
    else throw err("bad_ref", "شناسه یا handle لازم است.");
    const r = await call(key, "channels", params, opts);
    const it = (r.items || [])[0];
    if (!it) throw err("not_found", "کانال پیدا نشد (handle یا شناسه را بررسی کن).");
    const s = it.statistics || {};
    return {
      channelId: it.id,
      title: it.snippet && it.snippet.title,
      subs: s.hiddenSubscriberCount ? null : (s.subscriberCount != null ? Number(s.subscriberCount) : null),
      totalViews: s.viewCount != null ? Number(s.viewCount) : null,
      videos: s.videoCount != null ? Number(s.videoCount) : null,
      uploads: it.contentDetails && it.contentDetails.relatedPlaylists && it.contentDetails.relatedPlaylists.uploads,
    };
  }

  async function recentVideos(key, uploadsId, max, opts) {
    if (!uploadsId) return [];
    const pl = await call(key, "playlistItems", { part: "contentDetails", playlistId: uploadsId, maxResults: String(Math.min(50, max || 25)) }, opts);
    const ids = (pl.items || []).map((i) => i.contentDetails && i.contentDetails.videoId).filter(Boolean);
    if (!ids.length) return [];
    const v = await call(key, "videos", { part: "snippet,statistics,contentDetails", id: ids.join(",") }, opts);
    return (v.items || []).map((x) => {
      const st = x.statistics || {};
      const dur = isoSec(x.contentDetails && x.contentDetails.duration);
      return {
        id: x.id,
        title: (x.snippet && x.snippet.title) || "",
        type: dur != null && dur <= 180 ? "short" : "long",
        publishedAt: ((x.snippet && x.snippet.publishedAt) || "").slice(0, 10),
        publishedAtFull: (x.snippet && x.snippet.publishedAt) || "",
        thumb: x.snippet && x.snippet.thumbnails && x.snippet.thumbnails.medium && x.snippet.thumbnails.medium.url,
        durationSec: dur,
        views: st.viewCount != null ? Number(st.viewCount) : null,
        likes: st.likeCount != null ? Number(st.likeCount) : null,
        comments: st.commentCount != null ? Number(st.commentCount) : null,
        watchHours: null, subsGained: null, avgViewPct: null, ctr: null,
        source: "api",
      };
    });
  }

  /* همگام‌سازی یک کانال. فقط خواندن؛ هیچ عملیات نوشتنی روی یوتیوب نیست (کانال قفل هم فقط خوانده می‌شود). */
  async function syncChannel(state, ch, opts) {
    const key = state.api.dataApiKey;
    const pub = await channelPublic(key, { id: ch.channelId, handle: ch.handle }, Object.assign({}, opts, { state }));
    const vids = await recentVideos(key, pub.uploads, 30, Object.assign({}, opts, { state }));
    const m = ch.metrics;
    if (pub.subs != null) m.subs = pub.subs;
    if (pub.totalViews != null) m.totalViews = pub.totalViews;
    if (pub.videos != null) m.videos = pub.videos;
    ch.channelId = pub.channelId || ch.channelId;
    const cutoff = Date.now() - 90 * 864e5;
    m.uploads90 = vids.filter((v) => v.publishedAt && Date.parse(v.publishedAt) >= cutoff).length;
    if (vids.length) {
      // ctr/impressions ورودی دستی قبلی را حفظ کن
      const old = {};
      (ch.videos || []).forEach((v) => { if (v.source === "manual" || v.source === "csv") old[v.id || v.title] = v; });
      vids.forEach((v) => { const o = old[v.id] || old[v.title]; if (o) { v.ctr = o.ctr; v.impressions = o.impressions; v.avgViewPct = o.avgViewPct != null ? o.avgViewPct : v.avgViewPct; } });
      ch.videos = vids;
    }
    ch.reliability = Object.assign({}, ch.reliability, { all: "mixed", public: "api", syncedAt: new Date().toISOString() });
    state.api.lastSync = new Date().toISOString();
    return { channel: ch.id, subs: pub.subs, videos: vids.length };
  }

  /* ---------- CSV (خروجی YouTube Studio → Analytics → Advanced mode → Export) ---------- */
  function parseCsv(text) {
    text = String(text || "").replace(/^\uFEFF/, "");
    const rows = []; let row = [], cur = "", q = false;
    const delim = (text.split("\n")[0].match(/;/g) || []).length > (text.split("\n")[0].match(/,/g) || []).length ? ";" : ",";
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c;
      } else if (c === '"') q = true;
      else if (c === delim) { row.push(cur); cur = ""; }
      else if (c === "\n") { row.push(cur.replace(/\r$/, "")); rows.push(row); row = []; cur = ""; }
      else cur += c;
    }
    if (cur.length || row.length) { row.push(cur.replace(/\r$/, "")); rows.push(row); }
    return rows.filter((r) => r.some((x) => x.trim() !== ""));
  }
  const num = (s) => {
    if (s == null) return null;
    const t = String(s).replace(/[,%\s]/g, "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
    if (t === "" || t === "--" || t === "-") return null;
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  };
  function findCol(head, patterns) {
    const h = head.map((x) => x.toLowerCase().trim());
    for (const p of patterns) { const i = h.findIndex((x) => p.test(x)); if (i >= 0) return i; }
    return -1;
  }
  /* خروجی: { matched, added, skipped, totals:{impressions, ctr}, error? } */
  function importCsv(state, channelId, text) {
    const ch = state.channels.find((c) => c.id === channelId);
    if (!ch) return { error: "کانال پیدا نشد" };
    const rows = parseCsv(text);
    if (rows.length < 2) return { error: "فایل خالی است یا ردیف داده ندارد." };
    const head = rows[0];
    const iTitle = findCol(head, [/^video title$/, /^title$/, /^content$/, /^video$/, /عنوان/]);
    const iId = findCol(head, [/^video id$/, /^content id$/, /^video$/]);
    const iImp = findCol(head, [/^impressions$/, /^impressions$/, /نمایش/]);
    const iCtr = findCol(head, [/impressions click-through rate/, /click-through/, /^ctr/]);
    const iAvp = findCol(head, [/average percentage viewed/, /avg.*percent/]);
    const iViews = findCol(head, [/^views$/, /بازدید/]);
    if (iTitle < 0 && iId < 0) return { error: "ستون عنوان/شناسهٔ ویدیو پیدا نشد. از Studio → Analytics → Advanced mode → Content → Export (CSV) استفاده کن." };
    if (iImp < 0 && iCtr < 0) return { error: "ستون Impressions یا CTR در فایل نیست." };
    let matched = 0, added = 0, skipped = 0, impSum = 0, clickW = 0;
    ch.videos = ch.videos || [];
    rows.slice(1).forEach((r) => {
      const title = iTitle >= 0 ? (r[iTitle] || "").trim() : "";
      const id = iId >= 0 ? (r[iId] || "").trim() : "";
      if (/^total$/i.test(title) || /^total$/i.test(id) || (!title && !id)) { skipped++; return; }
      const imp = iImp >= 0 ? num(r[iImp]) : null;
      const ctr = iCtr >= 0 ? num(r[iCtr]) : null;
      if (imp == null && ctr == null) { skipped++; return; }
      let v = ch.videos.find((x) => (id && x.id === id) || (title && x.title.trim().toLowerCase() === title.toLowerCase()));
      if (v) matched++;
      else {
        v = { id: id || "csv-" + added, title: title || id, type: "long", publishedAt: "", durationSec: null, views: iViews >= 0 ? num(r[iViews]) : null, likes: null, comments: null, watchHours: null, subsGained: null, avgViewPct: null, ctr: null };
        ch.videos.push(v); added++;
      }
      v.impressions = imp; v.ctr = ctr;
      if (iAvp >= 0 && num(r[iAvp]) != null) v.avgViewPct = num(r[iAvp]);
      v.source = "csv";
      if (imp != null && ctr != null) { impSum += imp; clickW += imp * ctr; }
    });
    if (impSum > 0) { ch.metrics.impressions = impSum; ch.metrics.ctr = +(clickW / impSum).toFixed(2); }
    ch.reliability = Object.assign({}, ch.reliability, { ctr: "manual" });
    state.audit.push({ at: new Date().toISOString(), action: "import-csv", channel: channelId, matched, added });
    return { matched, added, skipped, totals: { impressions: impSum || null, ctr: impSum ? ch.metrics.ctr : null } };
  }


  /* ---------- کشف رقبای هم‌نیچ و انتخاب بهترین‌ها (فقط دادهٔ عمومی) ---------- */
  const median = (a) => { const x = a.filter((v) => v != null && !Number.isNaN(v)).sort((p, q) => p - q); if (!x.length) return null; const m = x.length >> 1; return x.length % 2 ? x[m] : (x[m - 1] + x[m]) / 2; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /* هزینهٔ سهمیه ≈ ۲×100 (search) + 1 + 2×تعداد کاندیدا (حداکثر ۸) */
  async function discoverCompetitors(state, ch, query, opts) {
    const key = state.api.dataApiKey;
    const o = Object.assign({}, opts, { state });
    const mine = new Set(state.channels.map((c) => c.channelId).filter(Boolean));
    const since = new Date(Date.now() - 36 * 30.4 * 864e5).toISOString();
    const base = { part: "snippet", type: "channel", q: query, maxResults: "25", relevanceLanguage: "en" };
    const sr = await call(key, "search", base, o);
    let sr2 = { items: [] };
    try { sr2 = await call(key, "search", Object.assign({}, base, { publishedAfter: since }), o); } catch (e) { if (e.code === "quota" || e.code === "invalid_key") throw e; }
    const ids = Array.from(new Set(((sr.items || []).concat(sr2.items || [])).map((i) => (i.snippet && i.snippet.channelId) || (i.id && i.id.channelId)).filter((id) => id && !mine.has(id))));
    if (!ids.length) return { found: 0, picked: [] };
    const cr = await call(key, "channels", { part: "snippet,statistics,contentDetails", id: ids.slice(0, 50).join(",") }, o);
    const mySubs = (ch.metrics.subs != null ? ch.metrics.subs : ch.metrics.subsEnd) || 0;
    let cands = (cr.items || []).map((it) => {
      const st = it.statistics || {};
      return { id: it.id, name: it.snippet.title, handle: it.snippet.customUrl || "", created: (it.snippet.publishedAt || "").slice(0, 10), subs: st.hiddenSubscriberCount ? null : Number(st.subscriberCount || 0), totalViews: Number(st.viewCount || 0), videos: Number(st.videoCount || 0), uploads: it.contentDetails && it.contentDetails.relatedPlaylists && it.contentDetails.relatedPlaylists.uploads };
    }).filter((c) => c.subs != null && c.videos >= 5 && c.uploads);
    const ageOf = (c) => (c.created ? (Date.now() - Date.parse(c.created)) / (30.4 * 864e5) : 99);
    const isEmerging = (c) => ageOf(c) <= 36 && c.subs >= mySubs * 0.5 && c.subs <= mySubs * 2;
    const dist = (c) => Math.abs(Math.log((c.subs + 50) / (mySubs + 50)));
    const lo = Math.max(50, mySubs * 0.2), hi = Math.max(5000, mySubs * 15);
    let near = cands.filter((c) => c.subs >= lo && c.subs <= hi);
    if (near.length < 3) near = cands;
    const emerg = cands.filter(isEmerging).sort((a, b) => dist(a) - dist(b)).slice(0, 3);
    const rest = near.filter((c) => !emerg.includes(c)).sort((a, b) => dist(a) - dist(b)).slice(0, 5);
    const pick = emerg.concat(rest);
    const out = [];
    for (const c of pick) {
      let vids = [];
      try { vids = await recentVideos(key, c.uploads, 15, o); } catch (e) { if (e.code === "quota" || e.code === "invalid_key") throw e; }
      const views = vids.map((v) => v.views).filter((x) => x != null);
      const med = median(views);
      if (med == null) continue;
      const now = Date.now();
      const in90 = vids.filter((v) => v.publishedAt && now - Date.parse(v.publishedAt) <= 90 * 864e5);
      const cadence = +(in90.length / 12.86).toFixed(2);
      const shorts = vids.filter((v) => v.type === "short");
      const longs = vids.filter((v) => v.type === "long");
      const top = vids.slice().sort((a, b) => (b.views || 0) - (a.views || 0))[0];
      const ratio = med / Math.max(c.subs, 100);
      const score = Math.round(70 * clamp(ratio / 1.5, 0, 1) + 30 * clamp(cadence / 2, 0, 1));
      const category = isEmerging(c) ? "emerging" : c.subs > mySubs * 5 && c.subs > 5000 ? "reference" : "direct";
      out.push({
        id: "r-" + c.id, isDemo: false, pending: false, forChannel: ch.id, channelId: c.id, source: "api", fetchedAt: new Date().toISOString(),
        name: c.name, url: "https://www.youtube.com/channel/" + c.id, category, subs: c.subs, totalViews: c.totalViews, videos: c.videos, created: c.created,
        uploads30: in90.length ? Math.round(in90.length / 3) : 0, cadencePerWeek: cadence, medianViews: Math.round(med), avgViews: Math.round(views.reduce((a, b) => a + b, 0) / views.length),
        shortsShare: vids.length ? Math.round((shorts.length / vids.length) * 100) : 0,
        medianLongSec: median(longs.map((v) => v.durationSec)), medianShortViews: median(shorts.map((v) => v.views)), medianLongViews: median(longs.map((v) => v.views)),
        score, ratio: +ratio.toFixed(2), topics: [],
        topVideo: top ? { id: top.id, title: top.title, views: top.views, type: top.type, durationSec: top.durationSec, titleLen: top.title.length } : null,
        outliers: vids.filter((v) => v.views >= med * 2.5).slice(0, 2).map((v) => ({ title: v.title, views: v.views, median: Math.round(med) })),
        note: "دادهٔ عمومی API؛ نمونه = ۱۵ ویدیوی اخیر",
      });
    }
    out.sort((a, b) => b.score - a.score);
    const em = out.filter((c) => c.category === "emerging").slice(0, 2);
    const best = em.concat(out.filter((c) => !em.includes(c))).slice(0, 5).sort((a, b) => b.score - a.score);
    state.competitors = state.competitors.filter((c) => c.forChannel !== ch.id).concat(best);
    state.audit.push({ at: new Date().toISOString(), action: "discover", channel: ch.id, q: query, found: ids.length, kept: best.length });
    return { found: ids.length, picked: best };
  }


  /* ---------- ترند و وایرال هم‌نیچ (دادهٔ عمومی، ≈ ۱۰۳ واحد سهمیه) ---------- */
  async function trendingForNiche(state, ch, query, opts) {
    const key = state.api.dataApiKey;
    const o = Object.assign({}, opts, { state });
    const after = new Date(Date.now() - 14 * 864e5).toISOString();
    const sr = await call(key, "search", { part: "snippet", type: "video", order: "viewCount", q: query, publishedAfter: after, maxResults: "25", relevanceLanguage: "en" }, o);
    const ids = (sr.items || []).map((i) => i.id && i.id.videoId).filter(Boolean);
    if (!ids.length) return { items: [], at: new Date().toISOString(), q: query };
    const vr = await call(key, "videos", { part: "snippet,statistics,contentDetails", id: ids.join(",") }, o);
    const chIds = Array.from(new Set((vr.items || []).map((v) => v.snippet.channelId)));
    const cr = await call(key, "channels", { part: "statistics", id: chIds.join(",") }, o);
    const subs = {}; (cr.items || []).forEach((c) => { subs[c.id] = c.statistics && !c.statistics.hiddenSubscriberCount ? Number(c.statistics.subscriberCount) : null; });
    const now = Date.now(), mine = new Set(state.channels.map((c) => c.channelId).filter(Boolean));
    const items = (vr.items || []).filter((v) => !mine.has(v.snippet.channelId)).map((v) => {
      const views = Number((v.statistics || {}).viewCount || 0), age = Math.max(0.5, (now - Date.parse(v.snippet.publishedAt)) / 864e5);
      const sc = subs[v.snippet.channelId], dur = isoSec(v.contentDetails && v.contentDetails.duration);
      const vpd = views / age, ratio = views / Math.max(sc || 0, 100);
      return { id: v.id, title: v.snippet.title, channel: v.snippet.channelTitle, channelId: v.snippet.channelId, views, ageDays: +age.toFixed(1), vpd: Math.round(vpd), subs: sc, ratio: +ratio.toFixed(1), type: dur != null && dur <= 180 ? "short" : "long", durationSec: dur, publishedAt: v.snippet.publishedAt, score: +(Math.log10(vpd + 1) + Math.log10(ratio + 1)).toFixed(2) };
    }).sort((a, b) => b.score - a.score).slice(0, 8);
    state.audit.push({ at: new Date().toISOString(), action: "trending", channel: ch.id, q: query, n: items.length });
    return { items, at: new Date().toISOString(), q: query };
  }

  /* رقبای دستی «در انتظار» را با هندل/لینک از API پر می‌کند (≈ ۴ واحد برای هر رقیب) */
  async function refreshPending(state, opts) {
    const key = state.api.dataApiKey, o = Object.assign({}, opts, { state });
    let n = 0;
    for (const c of state.competitors.filter((x) => x.pending && !x.isDemo)) {
      const m = /youtube\.com\/(@[\w.\-]+)/.exec(c.url || "") || /^(@[\w.\-]+)$/.exec((c.url || c.name || "").trim());
      const idm = /channel\/(UC[\w-]{22})/.exec(c.url || "");
      if (!m && !idm) continue;
      const pub = await channelPublic(key, { id: idm && idm[1], handle: m && m[1] }, o);
      const vids = await recentVideos(key, pub.uploads, 15, o);
      const views = vids.map((v) => v.views).filter((x) => x != null);
      Object.assign(c, { pending: false, subs: pub.subs, totalViews: pub.totalViews, videos: pub.videos, channelId: pub.channelId, medianViews: views.length ? Math.round(median(views)) : null, source: "api", fetchedAt: new Date().toISOString(), note: "دادهٔ عمومی API" });
      n++;
    }
    return n;
  }

  /* ---------- OAuth در مرورگر (Google Identity Services؛ بدون سرور و بدون client secret) ---------- */
  const SCOPES = "https://www.googleapis.com/auth/yt-analytics.readonly https://www.googleapis.com/auth/youtube.readonly";
  function loadGsi() {
    return new Promise((res, rej) => {
      if (global.google && global.google.accounts && global.google.accounts.oauth2) return res();
      const s = global.document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client"; s.async = true;
      s.onload = () => res(); s.onerror = () => rej(err("network", "اسکریپت ورود Google بارگذاری نشد (اینترنت/فیلتر)."));
      global.document.head.appendChild(s);
    });
  }
  async function requestToken(clientId, silent) {
    if (!clientId) throw err("no_client", "ابتدا OAuth Client ID را وارد کن.");
    await loadGsi();
    return new Promise((res, rej) => {
      const tc = global.google.accounts.oauth2.initTokenClient({
        client_id: clientId, scope: SCOPES,
        callback: (r) => (r.error ? rej(err("oauth", "ورود ناموفق: " + (r.error_description || r.error))) : res({ token: r.access_token, exp: Date.now() + (Number(r.expires_in) || 3600) * 1000 - 60000 })),
        error_callback: (e) => rej(err("oauth", "پنجرهٔ ورود بسته شد یا مسدود است (" + ((e && e.type) || "popup") + ").")),
      });
      tc.requestAccessToken({ prompt: silent ? "none" : "" });
    });
  }
  async function bearer(url, token, opts) {
    const f = (opts && opts.fetch) || global.fetch;
    let res;
    try { res = await f(url, { headers: { Authorization: "Bearer " + token } }); } catch (e) { throw err("network", "ارتباط برقرار نشد."); }
    let body = null; try { body = await res.json(); } catch (e) {}
    if (res.status === 401) throw err("token_expired", "توکن منقضی شده؛ دوباره «اتصال Google» را بزن.");
    if (!res.ok) throw classify(res.status, body);
    return body || {};
  }
  const ymd = (d) => new Date(d).toISOString().slice(0, 10);
  const rep = (token, q, opts) => bearer("https://youtubeanalytics.googleapis.com/v2/reports?" + new URLSearchParams(Object.assign({ ids: "channel==MINE" }, q)).toString(), token, opts);

  /* کانال انتخاب‌شده در پنجرهٔ ورود را با فهرست اپ تطبیق می‌دهد و آمار خصوصی را می‌خواند */
  async function ownerSync(state, token, opts) {
    const me = await bearer("https://www.googleapis.com/youtube/v3/channels?part=id,snippet,statistics&mine=true", token, opts);
    const it = (me.items || [])[0];
    if (!it) throw err("not_found", "کانالی برای این حساب پیدا نشد.");
    const cu = (it.snippet.customUrl || "").toLowerCase();
    const ch = state.channels.find((c) => c.channelId === it.id) || state.channels.find((c) => cu && c.handle && c.handle.toLowerCase() === (cu.startsWith("@") ? cu : "@" + cu));
    if (!ch) throw err("no_match", "کانال «" + it.snippet.title + "» در فهرست چهار کانال نیست.");
    ch.channelId = it.id;
    const end = new Date(Date.now() - 2 * 864e5); // دادهٔ Analytics معمولاً ۲–۳ روز تأخیر دارد
    const r28 = await rep(token, { startDate: ymd(end - 27 * 864e5), endDate: ymd(end), metrics: "views,estimatedMinutesWatched,subscribersGained,subscribersLost,averageViewDuration,averageViewPercentage" }, opts);
    const row = (r28.rows || [])[0] || [];
    const m = ch.metrics;
    if (row.length) { m.views28 = row[0]; m.netSubs28 = row[2] - row[3]; m.avgViewDuration = row[4]; m.avgViewPct = row[5]; }
    try {
      const r365 = await rep(token, { startDate: ymd(end - 364 * 864e5), endDate: ymd(end), metrics: "estimatedMinutesWatched" }, opts);
      if (r365.rows && r365.rows[0]) m.hours365 = +(r365.rows[0][0] / 60).toFixed(1);
    } catch (e) { /* ساعت ۳۶۵ روزه ناموفق: همان مقدار قبلی می‌ماند */ }
    try {
      const rd = await rep(token, { startDate: ymd(end - 364 * 864e5), endDate: ymd(end), dimensions: "day", sort: "day", metrics: "views,estimatedMinutesWatched,subscribersGained,subscribersLost" }, opts);
      const rows = rd.rows || [];
      if (rows.length) {
        const net = rows.map((r) => r[3] - r[4]);
        const cur = it.statistics && !it.statistics.hiddenSubscriberCount ? Number(it.statistics.subscriberCount) : m.subs;
        const subs = []; let acc = cur;
        for (let i = rows.length - 1; i >= 0; i--) { subs[i] = acc; acc -= net[i]; }
        ch.series = Object.assign({}, ch.series, { dates: rows.map((r) => r[0]), views: rows.map((r) => r[1]), hours: rows.map((r) => +(r[2] / 60).toFixed(2)), subs });
        ch.oauthSeries = { dates: rows.map((r) => r[0]), subs, views: rows.map((r) => r[1]), hours: rows.map((r) => +(r[2] / 60).toFixed(2)), at: new Date().toISOString() };
      }
    } catch (e) {}
    try {
      const rs = await rep(token, { startDate: ymd(end - 89 * 864e5), endDate: ymd(end), dimensions: "creatorContentType", metrics: "views" }, opts);
      const sh = (rs.rows || []).find((r) => /short/i.test(r[0]));
      if (sh) m.shorts90 = sh[1];
    } catch (e) {}
    const aud = {};
    const win = { startDate: ymd(end - 27 * 864e5), endDate: ymd(end) };
    try { const rc = await rep(token, Object.assign({ dimensions: "country", metrics: "views", sort: "-views", maxResults: "5" }, win), opts); aud.countries = (rc.rows || []).map((r) => ({ c: r[0], views: r[1] })); } catch (e) {}
    try { const rt = await rep(token, Object.assign({ dimensions: "insightTrafficSourceType", metrics: "views", sort: "-views" }, win), opts); aud.traffic = (rt.rows || []).map((r) => ({ k: r[0], views: r[1] })); } catch (e) {}
    try { const ra = await rep(token, Object.assign({ dimensions: "ageGroup,gender", metrics: "viewerPercentage" }, win), opts); aud.demo = (ra.rows || []).map((r) => ({ age: r[0], g: r[1], pct: r[2] })); } catch (e) {}
    if (Object.keys(aud).length) ch.audience = Object.assign({ at: new Date().toISOString() }, aud);
    ch.reliability = Object.assign({}, ch.reliability, { all: "mixed", analytics: "oauth", syncedAt: new Date().toISOString() });
    state.api.analyticsConnected = true; state.api.lastSync = new Date().toISOString();
    return { channel: ch.brand, views28: m.views28, hours365: m.hours365 };
  }

  /* ---------- Worker اختیاری (برای OAuth/Analytics) ---------- */
  async function workerGet(base, path, opts) {
    const f = (opts && opts.fetch) || global.fetch;
    if (!/^https:\/\//.test(base || "")) throw err("bad_url", "آدرس Worker باید با https:// شروع شود.");
    let res;
    try { res = await f(base.replace(/\/+$/, "") + path, { credentials: "omit" }); }
    catch (e) { throw err("network", "به Worker وصل نشد (آدرس یا CORS/ALLOWED_ORIGINS را بررسی کن)."); }
    let body = null; try { body = await res.json(); } catch (e) {}
    if (res.status === 401) throw err("not_connected", "Worker هست اما OAuth هنوز وصل نشده؛ /auth/start را باز کن.");
    if (!res.ok) throw err("worker_error", "خطای Worker (" + res.status + "): " + ((body && body.error) || ""));
    return body;
  }
  async function workerFetch(state, path, opts) {
    const f = (opts && opts.fetch) || global.fetch;
    if (!workerReady(state)) throw err("no_worker", "آدرس Worker و APP_TOKEN را در تنظیمات وارد کن.");
    let res;
    try { res = await f(state.api.workerUrl.replace(/\/+$/, "") + path, { headers: { "x-app-token": state.api.appToken } }); }
    catch (e) { throw err("network", "به Worker وصل نشد (آدرس، اینترنت یا CORS)."); }
    let body = null; try { body = await res.json(); } catch (e) {}
    if (res.status === 403) throw err("forbidden", "APP_TOKEN اشتباه است.");
    if (res.status === 401) throw err("not_connected", "Google هنوز از طریق Worker وصل نشده است؛ «اتصال Google با Worker» را بزن." + (body && /invalid_grant|refresh_failed/.test(body.error || "") ? " (refresh token باطل شده؛ دوباره وصل کن.)" : ""));
    if (!res.ok) throw err("worker_error", "خطای Worker (" + res.status + "): " + ((body && body.error) || ""));
    return body || {};
  }
  /* توکن تازهٔ یک‌ساعته از Worker؛ تمدید دائمی بدون کلیک */
  async function workerToken(state, opts) {
    const t = await workerFetch(state, "/api/token", opts);
    return { token: t.token, exp: t.exp };
  }
  const workerSession = (base, opts) => workerGet(base, "/api/session", opts);


  /* ---------- افزودن کانال با لینک / @handle / شناسهٔ UC ---------- */
  function parseChannelInput(raw) {
    let t = String(raw || "").trim();
    if (!t) return null;
    t = t.replace(/^<|>$/g, "");
    let m = /(UC[\w-]{22})(?![\w-])/.exec(t);
    if (m && (/youtube\.com\/channel\//i.test(t) || /^UC[\w-]{22}$/.test(t))) return { id: m[1] };
    m = /youtube\.com\/(@[^\/?#\s]+)/i.exec(t);
    if (m) { let h = m[1]; try { h = decodeURIComponent(h); } catch (e) {} return { handle: h }; }
    m = /youtube\.com\/(?:c|user)\/([^\/?#\s]+)/i.exec(t);
    if (m) return { handle: "@" + m[1] };
    if (/^@[^\s\/]+$/.test(t)) return { handle: t };
    if (/^[\w.\-]{3,40}$/.test(t)) return { handle: "@" + t };
    if (/youtu\.?be|youtube\.com\/(watch|shorts)/i.test(t)) return { video: true };
    return null;
  }
  const PALETTE = ["#4FA97A", "#9B7FD4", "#D9694F", "#4F8FD9", "#D4B24F", "#4FC0C0"];
  async function addChannel(state, raw, opts) {
    const ref = parseChannelInput(raw);
    if (!ref) throw err("bad_ref", "لینک کانال، @handle یا شناسهٔ UC… را وارد کن.");
    if (ref.video) throw err("bad_ref", "این لینک ویدیو است. لینک خود کانال (youtube.com/@نام) یا @handle را بگذار.");
    const o = Object.assign({}, opts, { state });
    const params = { part: "snippet,statistics,contentDetails" };
    if (ref.id) params.id = ref.id; else params.forHandle = ref.handle;
    const r = await call(state.api.dataApiKey, "channels", params, o);
    const it = (r.items || [])[0];
    if (!it) throw err("not_found", "کانالی با این لینک/شناسه پیدا نشد؛ املای handle را بررسی کن.");
    const dup = state.channels.find((c) => c.channelId === it.id);
    if (dup) throw err("duplicate", "این کانال از قبل در فهرست است: " + dup.brand);
    const st = it.statistics || {};
    const h = (it.snippet.customUrl || "");
    const id = "u" + it.id.slice(2, 10).toLowerCase().replace(/[^a-z0-9]/g, "x");
    const ch = {
      id, brand: it.snippet.title, handle: h ? (h.startsWith("@") ? h : "@" + h) : "", url: "https://www.youtube.com/channel/" + it.id,
      channelId: it.id, locked: false, userAdded: true, accent: PALETTE[state.channels.length % PALETTE.length],
      niche: "", lang: "", goal: "رشد کانال", schedule: "", seo: "",
      metrics: { subs: st.hiddenSubscriberCount ? null : (st.subscriberCount != null ? Number(st.subscriberCount) : null), totalViews: st.viewCount != null ? Number(st.viewCount) : null, videos: st.videoCount != null ? Number(st.videoCount) : null, views7: null, views28: null, hours365: null, shorts90: null, netSubs28: null, uploads90: null, ctr: null, impressions: null, avgViewPct: null, avgViewDuration: null, revenue: null },
      series: { dates: [], subs: [], hours: [], shorts: [], views: [] },
      videos: [], monetization: { twoStep: true, strikes: 0, copyright: 0, adsense: false, communityGuidelines: true },
      reliability: { all: "mixed", public: "api", syncedAt: new Date().toISOString() }, connected: false, goals: [],
    };
    state.channels.push(ch);
    state.audit.push({ at: new Date().toISOString(), action: "add-channel", channel: id });
    try { await syncChannel(state, ch, opts); } catch (e) { if (e.code === "quota" || e.code === "invalid_key") throw e; }
    return ch;
  }
  function removeChannel(state, id) {
    const ch = state.channels.find((c) => c.id === id);
    if (!ch || !ch.userAdded || ch.locked || id === "alibaghbani") return false;
    state.channels = state.channels.filter((c) => c.id !== id);
    if (state.history) delete state.history[id];
    state.audit.push({ at: new Date().toISOString(), action: "remove-channel", channel: id });
    return true;
  }

  CCC.api = { parseChannelInput, addChannel, removeChannel, workerReady, hasData, workerFetch, workerToken, trendingForNiche, refreshPending, discoverCompetitors, requestToken, ownerSync, median, classify, call, isoSec, testKey, channelPublic, recentVideos, syncChannel, parseCsv, importCsv, workerSession, workerGet, COST };
})(typeof window !== "undefined" ? window : globalThis);
