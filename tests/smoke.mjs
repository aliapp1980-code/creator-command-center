// اجرا: node tests/smoke.mjs  (بدون وابستگی)
import vm from "node:vm"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const win = { addEventListener() {}, Intl, console, URLSearchParams, setTimeout, clearTimeout };
win.window = win; win.globalThis = win;
const ctx = vm.createContext(win);
for (const f of ["data", "engine", "api", "charts", "prompts", "ui"]) vm.runInContext(fs.readFileSync(path.join(root, "assets/js", f + ".js"), "utf8"), ctx, { filename: f });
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

// 4) رندر همهٔ نماها بعد از داده‌های واقعی/ناقص
const ui = { period: 28, metric: "views", vtype: "all", compCat: "all", ideaCh: "pianova", growthCh: "pianova", ch: "pianova", prompt: { tool: "hark", taskKey: "competitor_research", modeKey: "research", channelId: "pianova" } };
for (const v of ["overview", "channels", "analytics", "competitors", "content-lab", "growth", "monetization", "network", "calendar", "ai-studio", "reports", "settings"]) {
  let h = ""; try { h = CCC.ui.render(st, v, ui); } catch (e) { ok(false, "render " + v + ": " + e.message); continue; }
  ok(!/undefined|NaN|\[object/.test(h), "bad text in " + v);
}
// 5) JSON خراب / ورودی مرزی
ok(JSON.stringify(CCC.api.parseCsv('a;b\n1;2')) === '[["a","b"],["1","2"]]', "semicolon csv");
console.log(`pass=${pass} fail=${fail}`); process.exit(fail ? 1 : 0);
