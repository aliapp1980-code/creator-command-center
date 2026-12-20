/* کش سادهٔ پوسته — فقط فایل‌های خود برنامه؛ هیچ درخواست API کش نمی‌شود */
const CACHE = "ccc-shell-v6";
const SHELL = [
  "./", "./index.html", "./manifest.webmanifest", "./assets/app.css",
  "./assets/js/data.js", "./assets/js/engine.js", "./assets/js/api.js", "./assets/js/charts.js", "./assets/js/history.js", "./assets/js/trend.js",
  "./assets/js/prompts.js", "./assets/js/ai.js", "./assets/js/plan.js", "./assets/js/ui.js", "./assets/js/simple.js", "./assets/js/main.js",
  "./assets/fonts/Vazirmatn-Regular.woff2", "./assets/fonts/Vazirmatn-Medium.woff2",
  "./assets/fonts/Vazirmatn-Bold.woff2", "./assets/icon.svg",
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
/* شبکه‌اول: همیشه نسخهٔ تازه؛ اگر آفلاین بود از کش */
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.includes("/api/")) return;
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {}); }
    return res;
  }).catch(() => caches.match(e.request).then((hit) => hit || caches.match("./index.html"))));
});
