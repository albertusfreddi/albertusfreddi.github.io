const CACHE_NAME = "cba-vote-cache-v1-council2";
const SHARED = ["/career/panel.mjs", "/career/progress.mjs", "/career/panel.css", "/vendor/three.module.min.js"];
const ASSETS = ["/vote/", "/vote/index.html", "/vote/style.css", "/vote/world-art.webp", "/vote/game.js", "/vote/data.js", "/vote/city3d.js", "/vote/manifest.webmanifest", "/vote/i18n/id.json"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll([...ASSETS, ...SHARED])).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("cba-vote-cache-") && k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin || (!u.pathname.startsWith("/vote/") && !SHARED.includes(u.pathname))) return;
  e.respondWith(fetch(e.request).then((res) => { if (res.ok && e.request.method === "GET") { const cp = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(e.request, cp)); } return res; }).catch(() => caches.match(e.request)));
});
