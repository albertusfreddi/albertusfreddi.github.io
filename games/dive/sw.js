const CACHE_NAME = "cba-dive-cache-v1-return2";
const SHARED = ["/career/panel.mjs", "/career/progress.mjs", "/career/panel.css", "/vendor/three.module.min.js"];
const ASSETS = ["/dive/", "/dive/index.html", "/dive/style.css", "/dive/world-art.webp", "/dive/game.js", "/dive/data.js", "/dive/models.js", "/dive/audio.js", "/dive/manifest.webmanifest", "/dive/i18n/id.json"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll([...ASSETS, ...SHARED])).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("cba-dive-cache-") && k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin || (!u.pathname.startsWith("/dive/") && !SHARED.includes(u.pathname))) return;
  e.respondWith(fetch(e.request).then((res) => { if (res.ok && e.request.method === "GET") { const cp = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(e.request, cp)); } return res; }).catch(() => caches.match(e.request)));
});
