// اجرا: node tests/smoke.mjs  (بدون وابستگی)
import vm from "node:vm"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const win = { addEventListener() {}, Intl, console, URLSearchParams, setTimeout, clearTimeout };
const store = {}; win.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
win.window = win; win.globalThis = win;
const ctx = vm.createContext(win);
for (const f of ["data", "engine", "api", "charts", "history", "trend", "prompts", "ai", "plan", "ui", "simple"]) vm.runInContext(fs.readFileSync(path.join(root, "assets/js", f + ".js"), "utf8"), ctx, { filename: f });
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

// 6) رمزها ماندگارند و در state ذخیره نمی‌شوند
{ const s1 = CCC.data.initialState(); s1.api.dataApiKey = "KEY1"; CCC.data.setSecret("dataApiKey", "KEY1"); CCC.data.setSecret("aiKey", "AI1"); CCC.data.save(s1);
  ok(!/KEY1|AI1/.test(store["ccc.state.v1"] || ""), "secrets stripped from state");
  const s2 = CCC.data.load(); ok(s2.api.dataApiKey === "KEY1" && s2.api.aiKey === "AI1", "secrets restored on load");
  CCC.data.reset && CCC.data.reset(); const s3 = CCC.data.load(); ok(s3.api.dataApiKey === "KEY1", "secrets survive reset");
  CCC.data.clearSecrets(); ok(!CCC.data.load().api.dataApiKey, "clearSecrets works"); }
// 7) رقبای نوظهور
{ const es = CCC.data.initialState(); es.api.dataApiKey = "K"; const me = es.channels[0]; me.metrics.subs = 1000;
  const ef = async (url) => { const u = new URL(url); const j = (b) => ({ ok: true, status: 200, json: async () => b });
    if (u.pathname.endsWith("/search")) return j({ items: u.searchParams.get("publishedAfter") ? [{ snippet: { channelId: "UCnew" } }] : [{ snippet: { channelId: "UCold" } }] });
    if (u.pathname.endsWith("/channels")) return j({ items: [["new", 1200, new Date(Date.now() - 400 * 864e5).toISOString()], ["old", 900, "2015-01-01T00:00:00Z"]].map(([x, sb, cr]) => ({ id: "UC" + x, snippet: { title: "C" + x, publishedAt: cr }, statistics: { subscriberCount: String(sb), viewCount: "9000", videoCount: "20" }, contentDetails: { relatedPlaylists: { uploads: "UU" + x } } })) });
    if (u.pathname.endsWith("/playlistItems")) return j({ items: [1, 2, 3, 4, 5, 6].map((i) => ({ contentDetails: { videoId: "v" + i } })) });
    return j({ items: [1, 2, 3, 4, 5, 6].map((i) => ({ id: "v" + i, snippet: { title: "V" + i, publishedAt: new Date(Date.now() - i * 5 * 864e5).toISOString() }, statistics: { viewCount: String(i * 300) }, contentDetails: { duration: "PT8M" } })) }); };
  const r = await CCC.api.discoverCompetitors(es, me, "piano", { fetch: ef });
  ok(r.picked.some((c) => c.category === "emerging" && c.name === "Cnew"), "emerging detected " + JSON.stringify(r.picked.map((c) => [c.name, c.category]))); }
// 8) ترند هم‌نیچ
const tstate = CCC.data.initialState(); tstate.api.dataApiKey = "K"; tstate.channels[0].channelId = "UCmine";
const tf = async (url) => { const u = new URL(url); const j = (b) => ({ ok: true, status: 200, json: async () => b });
  if (u.pathname.endsWith("/search")) return j({ items: [1, 2, 3].map((i) => ({ id: { videoId: "t" + i } })) });
  if (u.pathname.endsWith("/videos")) return j({ items: [1, 2, 3].map((i) => ({ id: "t" + i, snippet: { title: i === 1 ? "How to play 5 chords" : "Piano " + i, channelId: "UCz" + i, channelTitle: "Z" + i, publishedAt: new Date(Date.now() - i * 2 * 864e5).toISOString() }, statistics: { viewCount: String(i * 50000) }, contentDetails: { duration: i === 2 ? "PT30S" : "PT9M" } })) });
  return j({ items: [1, 2, 3].map((i) => ({ id: "UCz" + i, statistics: i === 3 ? { hiddenSubscriberCount: true } : { subscriberCount: "2000" } })) }); };
const tr = await CCC.api.trendingForNiche(tstate, tstate.channels[0], "piano", { fetch: tf });
ok(tr.items.length === 3 && tr.items.every((x) => Number.isFinite(x.score)) && tr.items.some((x) => x.subs === null), "trending items + null subs");
tstate.trends.pianova = tr;
// 9) برنامهٔ ماهانه و نماها
{ const ps = CCC.data.initialState(); ps.channels.forEach((c) => { c.videos = Array.from({ length: 16 }, (_, i) => ({ id: "p" + i, title: "Video " + i, type: i % 3 ? "long" : "short", publishedAt: new Date(Date.now() - (i + 1) * 4 * 864e5).toISOString().slice(0, 10), views: 100 + i * 37 })); });
  ps.trends.pianova = tr; ps.profile.capacityPerWeek = 3;
  for (const c of ps.channels) { const pl = CCC.plan.monthly(ps, c, { subs: 100, viewsPct: 30 });
    ok(pl.slots.length >= 8 && pl.slots.every((x) => x.idea && x.time && x.date), "plan slots " + c.id);
    ok(!/undefined|NaN/.test(JSON.stringify(pl)), "plan no NaN " + c.id);
    ok(pl.perWeek <= 3 && pl.perWeek >= 1, "plan respects capacity"); }
  const before = ps.tasks.length; const added = CCC.plan.toTasks(ps, ps.channels[3], CCC.plan.monthly(ps, ps.channels[3], {})); ok(added > 0 && ps.tasks.length === before + added && CCC.plan.toTasks(ps, ps.channels[3], CCC.plan.monthly(ps, ps.channels[3], {})) === 0, "plan->tasks idempotent");
  ok(ps.tasks.slice(before).every((t) => t.status === "IDEA"), "locked channel tasks stay IDEA");
  for (const th of ["simple", "pro"]) { ps.profile.theme = th; for (const v of ["viral", "monthly", "content-lab"]) for (const c of ps.channels) { let h = ""; try { h = CCC.ui.render(ps, v, Object.assign({}, ui, { sch: c.id, ideaCh: c.id })); } catch (e) { ok(false, "render " + v + " " + e.message); continue; } ok(!/undefined|NaN|\[object/.test(h) && h.length > 500, "view " + v + " " + th + " " + c.id); } }
  const empty = CCC.data.initialState(); empty.channels[0].videos = []; ok(/داده کافی نیست/.test(CCC.simple.render(empty, "monthly", { sch: "pianova" })), "monthly needs data");
  ok(!/undefined/.test(CCC.ai.viralPrompt(ps, ps.channels[0])), "ai prompt");
  const aiR = await CCC.ai.ask(Object.assign({}, ps, { api: { aiKey: "G" } }), "hi", { json: true, fetch: async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: '{"ideas":[]}' }] } }] }) }) }); ok(Array.isArray(aiR.ideas), "ai json parse");
  ok((await CCC.ai.ask({ api: {} }, "x").catch((e) => e.code)) === "no_ai_key", "ai without key"); }
// 10) پارس مخاطب OAuth
ok(os.channels[0].audience && os.channels[0].audience.countries.length === 1 && os.channels[0].audience.traffic[0].k === "SHORTS", "audience parsed");
// 11) Worker: پروکسی کلید سمت سرور و تمدید توکن
{ const ws = CCC.data.initialState(); ws.api.workerUrl = "https://w.example"; ws.api.appToken = "TOK"; ws.api.dataApiKey = "";
  ok(CCC.api.workerReady(ws) && CCC.api.hasData(ws), "worker ready => hasData");
  const seen = []; const mf = async (u, o) => { seen.push({ u, h: o && o.headers }); if (/\/api\/token/.test(u)) return { ok: true, status: 200, json: async () => ({ token: "ya29.x", exp: 123 }) }; return { ok: true, status: 200, json: async () => ({ items: [{ id: "UC1234567890123456789012", snippet: { title: "T" }, statistics: { subscriberCount: "5", viewCount: "9", videoCount: "2" }, contentDetails: { relatedPlaylists: { uploads: "UU1" } } }] }) }; };
  const r = await CCC.api.channelPublic("", { id: "UC1234567890123456789012" }, { state: ws, fetch: mf });
  ok(r.subs === 5 && /^https:\/\/w\.example\/api\/yt\/channels\?/.test(seen[0].u) && seen[0].h["x-app-token"] === "TOK" && !/key=/.test(seen[0].u), "proxy uses worker, no key in URL");
  const t = await CCC.api.workerToken(ws, { fetch: mf }); ok(t.token === "ya29.x" && t.exp === 123, "worker token renewal");
  const e403 = await CCC.api.workerToken(ws, { fetch: async () => ({ ok: false, status: 403, json: async () => ({}) }) }).catch((e) => e.code); ok(e403 === "forbidden", "worker 403 mapped");
  const e401 = await CCC.api.workerToken(ws, { fetch: async () => ({ ok: false, status: 401, json: async () => ({ error: "not_connected" }) }) }).catch((e) => e.code); ok(e401 === "not_connected", "worker 401 mapped");
  const ns = CCC.data.initialState(); ns.api.appToken = ""; ok(!CCC.api.hasData(ns), "no key no worker => no data"); }
// ---- افزودن کانال + تاریخچهٔ رشد واقعی ----
{
  const P = CCC.api.parseChannelInput;
  ok(P("https://www.youtube.com/@Some.Name?si=x").handle === "@Some.Name", "parse @handle url");
  ok(P("https://youtube.com/channel/UCOSuxVcSMIAqLlIFdSOU1Zw/videos").id === "UCOSuxVcSMIAqLlIFdSOU1Zw", "parse channel url");
  ok(P("UCOSuxVcSMIAqLlIFdSOU1Zw").id === "UCOSuxVcSMIAqLlIFdSOU1Zw", "parse raw id");
  ok(P("@abc").handle === "@abc" && P("abcdef").handle === "@abcdef", "parse handle forms");
  ok(P("https://youtu.be/dQw4w9WgXcQ").video === true && P("") === null, "parse video/empty");
  const as = CCC.data.initialState(); as.api.dataApiKey = "K";
  const NEWID = "UC" + "b".repeat(22);
  const mf = async (url) => { const u = new URL(url); const j = (b) => ({ ok: true, status: 200, json: async () => b });
    if (u.pathname.endsWith("/channels")) return j({ items: [{ id: NEWID, snippet: { title: "New Ch", customUrl: "@newch" }, statistics: { subscriberCount: "321", viewCount: "9999", videoCount: "7" }, contentDetails: { relatedPlaylists: { uploads: "UUx" } } }] });
    if (u.pathname.endsWith("/playlistItems")) return j({ items: [] });
    return j({ items: [] }); };
  const nc = await CCC.api.addChannel(as, "https://www.youtube.com/@newch", { fetch: mf });
  ok(as.channels.length === 5 && nc.userAdded && nc.metrics.subs === 321 && nc.locked === false, "addChannel adds real channel");
  ok(await CCC.api.addChannel(as, NEWID, { fetch: mf }).catch((e) => e.code) === "duplicate", "duplicate rejected");
  ok(await CCC.api.addChannel(as, "https://youtu.be/dQw4w9WgXcQ", { fetch: mf }).catch((e) => e.code) === "bad_ref", "video link rejected");
  ok(await CCC.api.addChannel(as, "@ghost", { fetch: async () => ({ ok: true, status: 200, json: async () => ({ items: [] }) }) }).catch((e) => e.code) === "not_found", "unknown handle");
  ok(!CCC.api.removeChannel(as, "alibaghbani") && !CCC.api.removeChannel(as, "pianova"), "seed/locked channels not removable");
  // history
  ok(CCC.hist.snap(as) >= 1 && as.history[nc.id].length === 1, "snap records real channel only");
  ok(!as.history.musicradio69 && !as.history.alibaghbani, "no snapshot for non-synced channels");
  const day = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
  CCC.hist.merge(as, { [NEWID]: [30, 20, 10, 0].map((n, i) => ({ d: day(n), s: 100 + i * 50, v: 1000 * (i + 1), n: 7 })) });
  const stt = CCC.hist.stats(as, nc);
  ok(stt.s.points === 4 && stt.d28 && stt.d28.value > 0 && stt.ms && stt.ms.target === 500, "stats from history " + JSON.stringify(stt.d28));
  ok(CCC.hist.stats(as, as.channels[3]).d28 === null, "no data => null, not 0");
  for (const th of ["simple", "pro"]) { as.profile.theme = th; for (const v of ["trend", "overview", "channels", "settings", "growth", "monthly", "viral", "competitors"]) for (const c of as.channels) { let h = ""; try { h = CCC.ui.render(as, v, Object.assign({}, ui, { sch: c.id, trendCh: c.id, ch: c.id, growthCh: c.id, ideaCh: c.id })); } catch (e) { ok(false, "render " + v + " " + th + " " + c.id + ": " + e.message); continue; } ok(!/undefined|NaN|\[object/.test(h) && h.length > 200, "view " + v + " " + th + " " + c.id); } }
  ok(CCC.api.removeChannel(as, nc.id) && as.channels.length === 4 && !as.history[nc.id], "user channel removable");
}
console.log(`pass=${pass} fail=${fail}`); process.exit(fail ? 1 : 0);
