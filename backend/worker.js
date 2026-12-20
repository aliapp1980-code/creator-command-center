/**
 * Creator Command Center — Cloudflare Worker v2 (واسطهٔ توکن OAuth با تمدید دائمی)
 *
 * نقش: refresh token گوگل و کلیدها فقط اینجا (رمزگذاری‌شده در D1) نگه داشته می‌شوند. مرورگر با APP_TOKEN
 * هر بار یک access token یک‌ساعته می‌گیرد؛ بنابراین اتصال هیچ‌وقت منقضی نمی‌شود (تا وقتی گوگل refresh token را باطل نکند).
 *
 * مسیرها:
 *   GET  /health                    → وضعیت (بدون راز)
 *   GET  /setup                     → صفحهٔ یک‌بارهٔ ورود Client ID/Secret و کلید YouTube (نیاز به APP_TOKEN)
 *   POST /api/config                → ذخیرهٔ رمزگذاری‌شدهٔ همان مقادیر (هدر x-app-token)
 *   GET  /auth/start?t=APP_TOKEN    → ریدایرکت به Google (access_type=offline)
 *   GET  /auth/callback             → تبادل code و ذخیرهٔ refresh token رمزگذاری‌شده
 *   GET  /api/session               → {configured, connected}
 *   GET  /api/token                 → {token, exp} تازهٔ یک‌ساعته
 *   GET  /api/yt/<channels|videos|playlistItems|search>?...  → پراکسی Data API با کلید سمت سرور
 *   DELETE /api/data                → حذف همهٔ توکن‌ها و تنظیمات
 * همهٔ مسیرهای /api/* نیاز به هدر x-app-token دارند.
 * هشدار: اگر صفحهٔ رضایت OAuth در حالت Testing بماند، گوگل refresh token را بعد از ۷ روز باطل می‌کند؛ برنامه را In production کن.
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

function cors(env, req) {
  const origin = req.headers.get("origin") || "";
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((x) => x.trim()).filter(Boolean);
  return {
    "access-control-allow-origin": allowed.includes(origin) ? origin : allowed[0] || "null",
    "access-control-allow-methods": "GET,POST,DELETE,OPTIONS",
    "access-control-allow-headers": "content-type,x-app-token",
    vary: "origin",
  };
}

const safeEq = (a, b) => { a = String(a || ""); b = String(b || ""); if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
async function cfg(env, name) {
  const row = await env.DB.prepare("SELECT v FROM config WHERE k = ?").bind(name).first();
  return row ? decrypt(env.TOKEN_KEY, row.v) : null;
}
async function setCfg(env, name, value) {
  await env.DB.prepare("INSERT INTO config (k, v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(name, await encrypt(env.TOKEN_KEY, value)).run();
}
const SETUP_HTML = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>CCC Worker setup</title>
<body style="font-family:sans-serif;max-width:560px;margin:30px auto;padding:0 14px" dir=rtl><h2>راه‌اندازی یک‌بارهٔ Worker</h2>
<p>مقادیر فقط به Worker خودت ارسال و رمزگذاری‌شده ذخیره می‌شوند. خالی‌گذاشتن یک فیلد = بدون تغییر.</p>
<form id=f><label>APP_TOKEN<br><input id=t type=password style="width:100%" required></label><br><br>
<label>Google OAuth Client ID<br><input id=ci style="width:100%" dir=ltr></label><br><br>
<label>Google OAuth Client Secret<br><input id=cs type=password style="width:100%" dir=ltr></label><br><br>
<label>YouTube Data API key<br><input id=yk type=password style="width:100%" dir=ltr></label><br><br><button>ذخیره</button></form><p id=o></p>
<script>f.onsubmit=async e=>{e.preventDefault();const b={};if(ci.value)b.GOOGLE_CLIENT_ID=ci.value.trim();if(cs.value)b.GOOGLE_CLIENT_SECRET=cs.value.trim();if(yk.value)b.YT_API_KEY=yk.value.trim();
const r=await fetch('/api/config',{method:'POST',headers:{'content-type':'application/json','x-app-token':t.value.trim()},body:JSON.stringify(b)});o.textContent=r.ok?'ذخیره شد: '+Object.keys(b).join(', '):'خطا '+r.status;}</script>`;

async function clientCreds(env) {
  return { id: (await cfg(env, "GOOGLE_CLIENT_ID")) || env.GOOGLE_CLIENT_ID, secret: (await cfg(env, "GOOGLE_CLIENT_SECRET")) || env.GOOGLE_CLIENT_SECRET };
}

async function getAccessToken(env, userId) {
  const row = await env.DB.prepare("SELECT refresh_enc, scopes FROM tokens WHERE user_id = ?").bind(userId).first();
  if (!row) throw new Error("not_connected");
  const refresh = await decrypt(env.TOKEN_KEY, row.refresh_enc);
  const c = await clientCreds(env);
  const res = await fetch(TOKEN, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: c.id, client_secret: c.secret, refresh_token: refresh, grant_type: "refresh_token" }),
  });
  const data = await res.json();
  if (!res.ok) { const e = new Error("refresh_failed:" + (data.error || res.status)); e.status = data.error === "invalid_grant" ? 401 : 502; throw e; }
  return { access: data.access_token, expiresIn: data.expires_in, scopes: row.scopes };
}


async function ensureHistory(env) {
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS watch (channel_id TEXT PRIMARY KEY, added_at TEXT)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS daily_stats (channel_id TEXT, day TEXT, subs INTEGER, views INTEGER, videos INTEGER, PRIMARY KEY (channel_id, day))"),
  ]);
}
/* عکس روزانهٔ آمار عمومی (۱ واحد سهمیه برای هر ۵۰ کانال) */
async function snapshotAll(env, only) {
  await ensureHistory(env);
  const key = (await cfg(env, "YT_API_KEY")) || env.YT_API_KEY;
  if (!key) return 0;
  let ids = only || (await env.DB.prepare("SELECT channel_id FROM watch").all()).results.map((r) => r.channel_id);
  const day = new Date().toISOString().slice(0, 10); let n = 0;
  for (let i = 0; i < ids.length; i += 50) {
    const r = await fetch(DATA + "/channels?part=statistics&id=" + ids.slice(i, i + 50).join(",") + "&key=" + key);
    if (!r.ok) continue;
    const j = await r.json();
    for (const it of j.items || []) {
      const st = it.statistics || {};
      await env.DB.prepare("INSERT INTO daily_stats (channel_id, day, subs, views, videos) VALUES (?,?,?,?,?) ON CONFLICT(channel_id, day) DO UPDATE SET subs=excluded.subs, views=excluded.views, videos=excluded.videos")
        .bind(it.id, day, st.hiddenSubscriberCount ? null : Number(st.subscriberCount || 0), Number(st.viewCount || 0), Number(st.videoCount || 0)).run();
      n++;
    }
  }
  return n;
}
const UC = /^UC[\w-]{22}$/;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const h = cors(env, req);
    if (req.method === "OPTIONS") return new Response(null, { headers: h });
    const owner = env.OWNER_ID || "owner";
    const authed = () => safeEq(req.headers.get("x-app-token"), env.APP_TOKEN) && !!env.APP_TOKEN;

    try {
      if (path === "/health") return json({ ok: true, service: "ccc-worker", version: 3 }, 200, h);
      if (path === "/setup") return new Response(SETUP_HTML, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });

      if (path === "/auth/start") {
        if (!safeEq(url.searchParams.get("t"), env.APP_TOKEN)) return json({ error: "forbidden" }, 403, h);
        const c = await clientCreds(env);
        if (!c.id) return json({ error: "client_not_configured", hint: "ابتدا /setup" }, 400, h);
        const state = await makeState(env.STATE_SECRET);
        const p = new URLSearchParams({ client_id: c.id, redirect_uri: env.REDIRECT_URI, response_type: "code", access_type: "offline", include_granted_scopes: "true", prompt: "consent", scope: SCOPES_BASE.join(" "), state });
        return Response.redirect(OAUTH + "?" + p.toString(), 302);
      }

      if (path === "/auth/callback") {
        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");
        if (!code || !(await checkState(state, env.STATE_SECRET))) return json({ error: "bad_state" }, 400, h);
        const c = await clientCreds(env);
        const res = await fetch(TOKEN, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code, client_id: c.id, client_secret: c.secret, redirect_uri: env.REDIRECT_URI, grant_type: "authorization_code" }) });
        const tok = await res.json();
        if (!res.ok || !tok.refresh_token) return json({ error: "token_exchange_failed", detail: tok.error || null }, 400, h);
        const encRefresh = await encrypt(env.TOKEN_KEY, tok.refresh_token);
        await env.DB.prepare("INSERT INTO tokens (user_id, refresh_enc, scopes, updated_at) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET refresh_enc=excluded.refresh_enc, scopes=excluded.scopes, updated_at=excluded.updated_at")
          .bind(owner, encRefresh, tok.scope || SCOPES_BASE.join(" "), new Date().toISOString()).run();
        return Response.redirect((env.APP_URL || "/") + "#settings", 302);
      }

      if (path.startsWith("/api/")) {
        if (!authed()) return json({ error: "forbidden" }, 403, h);

        if (path === "/api/config" && req.method === "POST") {
          const b = await req.json().catch(() => ({}));
          const keys = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "YT_API_KEY"].filter((k) => typeof b[k] === "string" && b[k].length > 5);
          for (const k of keys) await setCfg(env, k, b[k]);
          return json({ ok: true, saved: keys }, 200, h);
        }
        if (path === "/api/watch" && req.method === "POST") {
          const b = await req.json().catch(() => ({}));
          const ids = (Array.isArray(b.ids) ? b.ids : []).filter((x) => UC.test(x)).slice(0, 30);
          await ensureHistory(env);
          for (const id of ids) await env.DB.prepare("INSERT OR IGNORE INTO watch (channel_id, added_at) VALUES (?,?)").bind(id, new Date().toISOString()).run();
          const n = ids.length ? await snapshotAll(env, ids) : 0;
          return json({ ok: true, watching: ids.length, daily_stats: n }, 200, h);
        }
        if (path === "/api/history") {
          const ids = (url.searchParams.get("ids") || "").split(",").filter((x) => UC.test(x)).slice(0, 30);
          await ensureHistory(env);
          const out = {};
          for (const id of ids) {
            const rows = await env.DB.prepare("SELECT day, subs, views, videos FROM daily_stats WHERE channel_id = ? ORDER BY day DESC LIMIT 800").bind(id).all();
            out[id] = rows.results.reverse().map((r) => ({ d: r.day, s: r.subs, v: r.views, n: r.videos }));
          }
          return json({ history: out }, 200, h);
        }
        if (path === "/api/session") {
          const row = await env.DB.prepare("SELECT updated_at, scopes FROM tokens WHERE user_id = ?").bind(owner).first();
          return json({ configured: { client: !!(await clientCreds(env)).id, ytKey: !!((await cfg(env, "YT_API_KEY")) || env.YT_API_KEY) }, connected: !!row, updatedAt: row ? row.updated_at : null, scopes: row ? row.scopes : null }, 200, h);
        }
        if (path === "/api/token") {
          const t = await getAccessToken(env, owner);
          return json({ token: t.access, exp: Date.now() + Math.max(60, (t.expiresIn || 3600) - 120) * 1000, scopes: t.scopes }, 200, h);
        }
        if (path.startsWith("/api/yt/")) {
          const ep = path.slice(8);
          if (!["channels", "videos", "playlistItems", "search"].includes(ep)) return json({ error: "endpoint_not_allowed" }, 400, h);
          const key = (await cfg(env, "YT_API_KEY")) || env.YT_API_KEY;
          if (!key) return json({ error: "missing_api_key" }, 400, h);
          const q = new URLSearchParams(url.searchParams); q.set("key", key);
          const r = await fetch(DATA + "/" + ep + "?" + q.toString());
          return new Response(await r.text(), { status: r.status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...h } });
        }
        if (path === "/api/data" && req.method === "DELETE") {
          await ensureHistory(env);
          await env.DB.batch([env.DB.prepare("DELETE FROM daily_stats"), env.DB.prepare("DELETE FROM watch"), env.DB.prepare("DELETE FROM tokens WHERE user_id = ?").bind(owner), env.DB.prepare("DELETE FROM config"), env.DB.prepare("DELETE FROM public_cache"), env.DB.prepare("INSERT INTO audit (at, action) VALUES (?,?)").bind(new Date().toISOString(), "delete-all")]);
          return json({ ok: true }, 200, h);
        }
      }
      return json({ error: "not_found" }, 404, h);
    } catch (e) {
      const status = e.message === "not_connected" ? 401 : e.status === 401 ? 401 : e.status === 403 ? 403 : 502;
      return json({ error: e.message, detail: e.body ? e.body.error : null }, status, h);
    }
  },

  async scheduled(_event, env) {
    await env.DB.prepare("DELETE FROM public_cache WHERE expires_at < ?").bind(new Date().toISOString()).run();
    try { await snapshotAll(env); } catch (e) {}
  },
};
