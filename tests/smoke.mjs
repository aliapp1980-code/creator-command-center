// اجرا: node tests/smoke.mjs  (بدون وابستگی)
import vm from "node:vm"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const win = { addEventListener() {}, Intl, console, URLSearchParams, setTimeout, clearTimeout };
win.window = win; win.globalThis = win;
const ctx = vm.createContext(win);
for (const f of ["data", "engine", "api", "charts", "prompts", "ui", "simple"]) vm.runInContext(fs.readFileSync(path.join(root, "assets/js", f + ".js"), "utf8"), ctx, { filename: f });
const CCC = win.CCC; let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const mk = (status, body) => async () => ({ ok: status < 400, status, json: async () => body });
const bad = (reason, msg, st = 400) => mk(st, { error: { code: st, message: msg, errors: [{ reason }] } });
const rejectNet = async () => { throw new TypeError("Failed to fetch"); };

// 1) طبقه‌بندی خطاها
const run = async (f, key = "K") => { try { await CCC.api.testKey(key, { fetch: f }); return "ok"; } catch (e) { return e.code; } };
ok(await run(bad("badRequest", "API key not valid. Please pass a valid API key.")) === "invalid_key", "invalid key");
ok(await run(bad("quotaExceeded", "quota", 403)) === "quota", "quota");
ok(await run(bad("accessNotConfigured", "YouTube Data API v3 has not been used in project", 403)) === "api_disabled", "api disabled");
ok(await run(bad("ipRefererBlocked", "Requests from referer are blocked", 403)) === "referrer", "referrer");
ok(await run(rejectNet) === "network", "network/CORS");
ok(await run(mk(200, { items: [{ id: "x" }] })) === "ok", "valid");
ok(await run(mk(200, {}), "") === "no_key", "no key");

// 2) sync با پاسخ ساختگی (null-safety)
const st = CCC.data.initialState(); st.api.dataApiKey = "K";
const fake = async (url) => {
  const u = new URL(url);
  if (u.pathname.endsWith("/channels")) return { ok: true, status: 200, json: async () => ({ items: [{ id: "UC" + "a".repeat(22), snippet: { title: "T" }, statistics: { hiddenSubscriberCount: true, viewCount: "1000", videoCount: "5" }, contentDetails: { relatedPlaylists: { uploads: "UU1" } } }] }) };
  if (u.pathname.endsWith("/playlistItems")) return { ok: true, status: 200, json: async () => ({ items: [{ contentDetails: { videoId: "v1" } }, { contentDetails: { videoId: "v2" } }] }) };
  return { ok: true, status: 200, json: async () => ({ items: [
    { id: "v1", snippet: { title: "Alpha", publishedAt: new Date().toISOString() }, statistics: { viewCount: "50" }, contentDetails: { duration: "PT45S" } },
    { id: "v2", snippet: { title: "Beta", publishedAt: "2020-01-01T00:00:00Z" }, statistics: { viewCount: "10", likeCount: "2" }, contentDetails: { duration: "PT1H2M3S" } } ] }) };
};
for (const ch of st.channels) { const r = await CCC.api.syncChannel(st, ch, { fetch: fake }); ok(r.videos === 2, "sync " + ch.id); }
const p = st.channels[0];
ok(p.metrics.subs !== null && typeof p.metrics.subs === "number", "hidden subs keeps old value");
ok(p.videos[0].type === "short" && p.videos[1].type === "long" && p.videos[1].durationSec === 3723, "duration parse");
ok(p.videos[0].likes === null, "missing likes stays null");
ok(st.api.quotaUsed === 12, "quota accounting " + st.api.quotaUsed);
ok(st.channels.find((c) => c.id === "alibaghbani").locked === true, "lock kept");

// 3) CSV
const csv = '\uFEFFContent,Video title,Views,Impressions,Impressions click-through rate (%),Average percentage viewed (%)\nTotal,,60,1000,5.0,40\nv1,Alpha,50,600,6.0,50\nzz,Gamma,5,400,3.5,30\n';
const r = CCC.api.importCsv(st, "pianova", csv);
ok(!r.error && r.matched === 1 && r.added === 1 && r.skipped === 1, "csv counts " + JSON.stringify(r));
ok(p.metrics.impressions === 1000 && Math.abs(p.metrics.ctr - 5) < 0.01, "csv weighted ctr " + p.metrics.ctr);
ok(CCC.api.importCsv(st, "pianova", "a,b\n1,2").error, "bad csv rejected");
ok(CCC.api.importCsv(st, "pianova", "").error, "empty csv rejected");
ok(CCC.api.importCsv(st, "nope", csv).error, "unknown channel");

st.profile.theme = "pro";
// 4) رندر همهٔ نماها بعد از داده‌های واقعی/ناقص
const ui = { period: 28, metric: "views", vtype: "all", compCat: "all", ideaCh: "pianova", growthCh: "pianova", ch: "pianova", prompt: { tool: "hark", taskKey: "competitor_research", modeKey: "research", channelId: "pianova" } };
for (const v of ["overview", "channels", "analytics", "competitors", "content-lab", "growth", "monetization", "network", "calendar", "ai-studio", "reports", "settings"]) {
  let h = ""; try { h = CCC.ui.render(st, v, ui); } catch (e) { ok(false, "render " + v + ": " + e.message); continue; }
  ok(!/undefined|NaN|\[object/.test(h), "bad text in " + v);
}
// 5) JSON خراب / ورودی مرزی
ok(JSON.stringify(CCC.api.parseCsv('a;b\n1;2')) === '[["a","b"],["1","2"]]', "semicolon csv");

// 6) تم ساده + موتور پیشنهاد + کشف رقبا + OAuth
st.profile.theme = "simple";
for (const v of ["overview", "growth", "competitors", "settings", "channels"]) for (const c of st.channels) {
  ui.sch = c.id; const h = CCC.ui.render(st, v, ui);
  ok(h.length > 200 && !/undefined|NaN|\[object/.test(h), "simple " + v + " " + c.id);
}
const few = CCC.data.initialState(); few.channels[0].videos = few.channels[0].videos.slice(0, 3);
ok(CCC.simple.plan(few, few.channels[0]).items[0].t === "داده کافی نیست", "plan needs >=5 videos");
const pl = CCC.simple.plan(CCC.data.initialState(), CCC.data.initialState().channels[0]);
ok(pl.items.length >= 1 && pl.items.every((i) => i.conf && i.why), "plan items labelled");
const ds = CCC.data.initialState(); ds.api.dataApiKey = "K";
const day = (n) => new Date(Date.now() - n * 864e5).toISOString();
const dfetch = async (url) => {
  const u = new URL(url); const j = (b) => ({ ok: true, status: 200, json: async () => b });
  if (u.pathname.endsWith("/search")) return j({ items: ["A", "B", "C"].map((x) => ({ id: { channelId: "UC" + x }, snippet: { channelId: "UC" + x } })) });
  if (u.pathname.endsWith("/channels")) return j({ items: [["A", 900, 40], ["B", 30000, 90], ["C", 600, 10]].map(([x, s, n]) => ({ id: "UC" + x, snippet: { title: "Chan" + x, publishedAt: "2023-01-01T00:00:00Z" }, statistics: { subscriberCount: String(s), viewCount: "100000", videoCount: String(n) }, contentDetails: { relatedPlaylists: { uploads: "UU" + x } } })) });
  if (u.pathname.endsWith("/playlistItems")) return j({ items: [1, 2, 3, 4, 5, 6].map((i) => ({ contentDetails: { videoId: "v" + i } })) });
  return j({ items: [1, 2, 3, 4, 5, 6].map((i) => ({ id: "v" + i, snippet: { title: "V" + i, publishedAt: day(i * 5) }, statistics: { viewCount: String(i * 400) }, contentDetails: { duration: "PT8M" } })) });
};
const dr = await CCC.api.discoverCompetitors(ds, ds.channels[0], "piano", { fetch: dfetch });
ok(dr.picked.length >= 1 && dr.picked.every((c) => c.score >= 0 && c.score <= 100 && !c.isDemo), "discovery picks scored real channels");
ok(dr.picked[0].score >= dr.picked[dr.picked.length - 1].score, "sorted by score");
ok(ds.api.quotaUsed >= 100, "discovery quota counted " + ds.api.quotaUsed);
ds.profile.theme = "simple"; ds.channels[0].reliability = { public: "api", syncedAt: new Date().toISOString() };
const dh = CCC.ui.render(ds, "competitors", Object.assign({}, ui, { sch: "pianova" }));
ok(/Chan/.test(dh) && !/undefined|NaN/.test(dh), "competitor view shows discovered");
const afetch = async (url) => { const u = new URL(url); const j = (b) => ({ ok: true, status: 200, json: async () => b });
  if (u.pathname.includes("/youtube/v3/channels")) return j({ items: [{ id: "UCx", snippet: { title: "Me", customUrl: "@pianovali" }, statistics: { subscriberCount: "500" } }] });
  const q = u.searchParams;
  if (q.get("dimensions") === "day") return j({ rows: [["2026-01-01", 10, 60, 2, 1], ["2026-01-02", 20, 120, 3, 0]] });
  if (q.get("dimensions")) return j({ rows: [["SHORTS", 99]] });
  if (q.get("metrics") === "estimatedMinutesWatched") return j({ rows: [[12000]] });
  return j({ rows: [[1000, 5000, 30, 5, 120, 40]] }); };
const os = CCC.data.initialState();
const orr = await CCC.api.ownerSync(os, "tok", { fetch: afetch });
const m0 = os.channels[0].metrics;
ok(m0.views28 === 1000 && m0.netSubs28 === 25 && m0.hours365 === 200 && m0.shorts90 === 99, "oauth parse " + JSON.stringify(m0).slice(0, 80));
ok(os.channels[0].series.subs[1] === 500 && os.channels[0].series.subs[0] === 497, "subs series reconstructed");
ok((await CCC.api.ownerSync(os, "tok", { fetch: async () => ({ ok: false, status: 401, json: async () => ({}) }) }).catch((e) => e.code)) === "token_expired", "expired token");
console.log(`pass=${pass} fail=${fail}`); process.exit(fail ? 1 : 0);
