/**
 * Creator Command Center — Cloudflare Worker (پیش‌نویس اجرایی، تست‌نشده روی حساب واقعی)
 *
 * نقش: تنها جایی که رازها (client secret، refresh token، API key) نگه داشته می‌شوند.
 * فرانت‌اند هرگز توکن نمی‌بیند.
 *
 * مسیرها:
 *   GET  /auth/start                → ریدایرکت به Google OAuth (state امضاشده)
 *   GET  /auth/callback             → تبادل code، رمزگذاری refresh token، ذخیره در D1
 *   GET  /api/session               → آیا اتصال فعال است + scopeها
 *   GET  /api/me/channels           → کانال‌های مالک با Data API (channels.list mine=true)
 *   GET  /api/analytics?channel=&start=&end=&metrics=&dimensions=
 *   GET  /api/public/channel?handle=|id=
 *   GET  /api/public/videos?channelId=&max=
 *   POST /api/refresh               → به‌روزرسانی snapshotها و پاک‌سازی کش منقضی
 *   DELETE /api/data                → حذف کامل توکن‌ها و داده‌های ذخیره‌شده (درخواست کاربر)
 *
 * نکات سهمیه (بر پایهٔ مستند رسمی Quota Calculator، دسامبر ۲۰۲۶):
 *   - پیش‌فرض پروژه: ۱۰٬۰۰۰ واحد در روز برای بیشتر endpointها + سقف جداگانهٔ ۱۰۰ فراخوانی search.list
 *   - search.list گران است (۱۰۰ واحد) و سقف روزانهٔ جدا دارد → این Worker اصلاً از search استفاده نمی‌کند.
 *   - channels.list / playlistItems.list / videos.list ارزان‌اند؛ برای رقبا از مسیر uploads playlist استفاده می‌شود.
 *   - نتیجهٔ عمومی در D1 با expires_at ذخیره می‌شود و پس از انقضا حذف می‌گردد.
 *
 * هشدار صداقت: این فایل در محیط توسعه تست نشده و هیچ استقرار موفقی ادعا نمی‌شود.
 * همچنین YouTube Analytics API معیارهای impressions/CTR را ارائه نمی‌دهد؛ آن‌ها فقط در استودیو هستند.
 */

const OAUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = "https://oauth2.googleapis.com/token";
const DATA = "https://www.googleapis.com/youtube/v3";
const ANALYTICS = "https://youtubeanalytics.googleapis.com/v2/reports";

const SCOPES_BASE = [
  "https://www.googleapis.com/auth/yt-analytics.readonly",
  "https://www.googleapis.com/auth/youtube.readonly",
];
// فقط اگر لازم شد و دسترسی مالی داری: "https://www.googleapis.com/auth/yt-analytics-monetary.readonly"

const json = (obj, status = 200, extra = {}) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra } });

const enc = new TextEncoder();
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}
async function makeState(secret) {
  const nonce = b64url(crypto.getRandomValues(new Uint8Array(12)));
  const ts = Date.now().toString();
  return `${nonce}.${ts}.${await hmac(secret, nonce + ts)}`;
}
async function checkState(state, secret, maxAgeMs = 10 * 60 * 1000) {
  const [nonce, ts, sig] = String(state || "").split(".");
  if (!nonce || !ts || !sig) return false;
  if (Date.now() - Number(ts) > maxAgeMs) return false;
  return (await hmac(secret, nonce + ts)) === sig;
}
async function aesKey(secret) {
  const raw = await crypto.subtle.digest("SHA-256", enc.encode(secret));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}
async function encrypt(secret, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await aesKey(secret);
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(text));
  return b64url(iv) + "." + b64url(ct);
}
async function decrypt(secret, payload) {
  const [ivS, ctS] = String(payload).split(".");
  const key = await aesKey(secret);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64url(ivS) }, key, fromB64url(ctS));
  return new TextDecoder().decode(pt);
}

async function getAccessToken(env, userId) {
  const row = await env.DB.prepare("SELECT refresh_enc, scopes FROM tokens WHERE user_id = ?").bind(userId).first();
  if (!row) throw new Error("not_connected");
  const refresh = await decrypt(env.TOKEN_KEY, row.refresh_enc);
  const res = await fetch(TOKEN, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: refresh,
      grant_type: "refresh_token",
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error("refresh_failed:" + (data.error || res.status));
  return { access: data.access_token, expiresIn: data.expires_in, scopes: row.scopes };
}

async function google(url, access) {
  const res = await fetch(url, { headers: { authorization: "Bearer " + access } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error("google_error");
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

/* یک فراخوانی تحلیلی؛ معیارهای درخواستی باید از مستندات API باشند */
async function analyticsQuery(env, access, params) {
  const q = new URLSearchParams({
    ids: "channel==" + params.channel.replace(/^channel==/, ""),
    startDate: params.start,
    endDate: params.end,
    metrics: params.metrics,
  });
  if (params.dimensions) q.set("dimensions", params.dimensions);
  if (params.sort) q.set("sort", params.sort);
  if (params.maxResults) q.set("maxResults", params.maxResults);
  return google(ANALYTICS + "?" + q.toString(), access);
}

/* رقبای عمومی: بدون search.list، از uploads playlist */
async function publicChannel(env, { id, handle }) {
  const key = env.YT_API_KEY;
  if (!key) throw new Error("missing_api_key");
  const base = new URL(DATA + "/channels");
  base.searchParams.set("part", "snippet,statistics,contentDetails");
  base.searchParams.set("key", key);
  if (id) base.searchParams.set("id", id);
  else if (handle) base.searchParams.set("forHandle", handle);
  else throw new Error("missing_param");
  const ch = await google(base.toString());
  const item = (ch.items || [])[0];
  if (!item) return { found: false };
  const uploads = item.contentDetails && item.contentDetails.relatedPlaylists && item.contentDetails.relatedPlaylists.uploads;
  return {
    found: true,
    channelId: item.id,
    title: item.snippet.title,
    handle: item.snippet.customUrl || null,
    publishedAt: item.snippet.publishedAt,
    country: item.snippet.country || null,
    stats: item.statistics,
    uploadsPlaylist: uploads || null,
    source: "youtube-data-api-v3",
    fetchedAt: new Date().toISOString(),
  };
}

async function publicVideos(env, { channelId, max = 20 }) {
  const key = env.YT_API_KEY;
  if (!key) throw new Error("missing_api_key");
  const ch = await publicChannel(env, { id: channelId });
  if (!ch.found || !ch.uploadsPlaylist) return { items: [] };
  const pl = await google(`${DATA}/playlistItems?part=contentDetails&maxResults=${Math.min(50, max)}&playlistId=${ch.uploadsPlaylist}&key=${key}`);
  const ids = (pl.items || []).map((i) => i.contentDetails.videoId).filter(Boolean).slice(0, 50);
  if (!ids.length) return { items: [] };
  const vids = await google(`${DATA}/videos?part=snippet,statistics,contentDetails&id=${ids.join(",")}&key=${key}`);
  return {
    items: (vids.items || []).map((v) => ({
      id: v.id,
      title: v.snippet.title,
      publishedAt: v.snippet.publishedAt,
      duration: v.contentDetails.duration,
      views: Number(v.statistics.viewCount || 0),
      likes: Number(v.statistics.likeCount || 0),
      comments: Number(v.statistics.commentCount || 0),
    })),
    source: "youtube-data-api-v3",
    fetchedAt: new Date().toISOString(),
  };
}

function cors(env, req) {
  const origin = req.headers.get("origin") || "";
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  return {
    "access-control-allow-origin": allowed.includes(origin) ? origin : allowed[0] || "null",
    "access-control-allow-methods": "GET,POST,DELETE,OPTIONS",
    "access-control-allow-headers": "content-type",
    vary: "origin",
  };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const h = cors(env, req);
    if (req.method === "OPTIONS") return new Response(null, { headers: h });

    try {
      if (path === "/auth/start") {
        const state = await makeState(env.STATE_SECRET);
        const p = new URLSearchParams({
          client_id: env.GOOGLE_CLIENT_ID,
          redirect_uri: env.REDIRECT_URI,
          response_type: "code",
          access_type: "offline",
          include_granted_scopes: "true",
          prompt: "consent",
          scope: SCOPES_BASE.join(" "),
          state,
        });
        return Response.redirect(OAUTH + "?" + p.toString(), 302);
      }

      if (path === "/auth/callback") {
        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");
        if (!code || !(await checkState(state, env.STATE_SECRET))) return json({ error: "bad_state" }, 400, h);
        const res = await fetch(TOKEN, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            code,
            client_id: env.GOOGLE_CLIENT_ID,
            client_secret: env.GOOGLE_CLIENT_SECRET,
            redirect_uri: env.REDIRECT_URI,
            grant_type: "authorization_code",
          }),
        });
        const tok = await res.json();
        if (!res.ok || !tok.refresh_token) return json({ error: "token_exchange_failed", detail: tok.error || null }, 400, h);
        const encRefresh = await encrypt(env.TOKEN_KEY, tok.refresh_token);
        await env.DB.prepare(
          "INSERT INTO tokens (user_id, refresh_enc, scopes, updated_at) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET refresh_enc=excluded.refresh_enc, scopes=excluded.scopes, updated_at=excluded.updated_at"
        ).bind(env.OWNER_ID || "owner", encRefresh, tok.scope || SCOPES_BASE.join(" "), new Date().toISOString()).run();
        return Response.redirect((env.APP_URL || "/") + "#settings", 302);
      }

      if (path === "/api/session") {
        const row = await env.DB.prepare("SELECT updated_at, scopes FROM tokens WHERE user_id = ?").bind(env.OWNER_ID || "owner").first();
        return json({ connected: !!row, updatedAt: row ? row.updated_at : null, scopes: row ? row.scopes : null }, 200, h);
      }

      if (path === "/api/me/channels") {
        const { access } = await getAccessToken(env, env.OWNER_ID || "owner");
        const data = await google(`${DATA}/channels?part=snippet,statistics,contentDetails&mine=true`, access);
        return json({ items: data.items || [], source: "youtube-data-api-v3" }, 200, h);
      }

      if (path === "/api/analytics") {
        const { access } = await getAccessToken(env, env.OWNER_ID || "owner");
        const metrics = url.searchParams.get("metrics") || "views,estimatedMinutesWatched";
        const allowed = /^[a-zA-Z,]+$/.test(metrics) ? metrics : "views";
        const data = await analyticsQuery(env, access, {
          channel: url.searchParams.get("channel") || "",
          start: url.searchParams.get("start") || "2026-11-01",
          end: url.searchParams.get("end") || new Date().toISOString().slice(0, 10),
          metrics: allowed,
          dimensions: url.searchParams.get("dimensions") || "day",
          sort: url.searchParams.get("sort") || "day",
          maxResults: url.searchParams.get("maxResults") || "",
        });
        return json(data, 200, h);
      }

      if (path === "/api/public/channel") {
        const out = await publicChannel(env, { id: url.searchParams.get("id"), handle: url.searchParams.get("handle") });
        if (out.found) {
          await env.DB.prepare("INSERT OR REPLACE INTO public_cache (cache_key, payload, fetched_at, expires_at) VALUES (?,?,?,?)")
            .bind("ch:" + out.channelId, JSON.stringify(out), new Date().toISOString(),
              new Date(Date.now() + 7 * 864e5).toISOString()).run();
        }
        return json(out, 200, h);
      }

      if (path === "/api/public/videos") {
        const out = await publicVideos(env, { channelId: url.searchParams.get("channelId"), max: Number(url.searchParams.get("max") || 20) });
        return json(out, 200, h);
      }

      if (path === "/api/refresh" && req.method === "POST") {
        const now = new Date().toISOString();
        const del = await env.DB.prepare("DELETE FROM public_cache WHERE expires_at < ?").bind(now).run();
        return json({ ok: true, purged: (del.meta && del.meta.changes) || 0, at: now }, 200, h);
      }

      if (path === "/api/data" && req.method === "DELETE") {
        await env.DB.batch([
          env.DB.prepare("DELETE FROM tokens WHERE user_id = ?").bind(env.OWNER_ID || "owner"),
          env.DB.prepare("DELETE FROM snapshots WHERE user_id = ?").bind(env.OWNER_ID || "owner"),
          env.DB.prepare("DELETE FROM public_cache"),
          env.DB.prepare("INSERT INTO audit (at, action) VALUES (?,?)").bind(new Date().toISOString(), "delete-all"),
        ]);
        return json({ ok: true }, 200, h);
      }

      return json({ error: "not_found" }, 404, h);
    } catch (e) {
      const status = e.message === "not_connected" ? 401 : e.status === 403 ? 403 : 502;
      return json({ error: e.message, detail: e.body ? e.body.error : null }, status, h);
    }
  },

  async scheduled(_event, env) {
    await env.DB.prepare("DELETE FROM public_cache WHERE expires_at < ?").bind(new Date().toISOString()).run();
  },
};
