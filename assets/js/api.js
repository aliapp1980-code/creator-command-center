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

  async function call(key, path, params, opts) {
    opts = opts || {};
    if (!key) throw err("no_key", "ابتدا کلید API را وارد کن.");
    const f = opts.fetch || global.fetch;
    const q = new URLSearchParams(Object.assign({}, params, { key }));
    let res;
    try {
      res = await f(BASE + "/" + path + "?" + q.toString());
    } catch (e) {
      throw err("network", "ارتباط برقرار نشد (اینترنت، فیلترشکن/DNS یا مسدودسازی مرورگر). جزئیات: " + (e && e.message), {});
    }
    let body = null;
    try { body = await res.json(); } catch (e) { /* پاسخ غیر JSON */ }
    if (!res.ok) throw classify(res.status, body);
    if (opts.state) {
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
  const workerSession = (base, opts) => workerGet(base, "/api/session", opts);

  CCC.api = { classify, call, isoSec, testKey, channelPublic, recentVideos, syncChannel, parseCsv, importCsv, workerSession, workerGet, COST };
})(typeof window !== "undefined" ? window : globalThis);
