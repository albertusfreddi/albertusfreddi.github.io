const CACHE_NAME = "cba-shellriot-cache-v1-coverage2";
const SHARED = ["/career/panel.mjs", "/career/progress.mjs", "/career/panel.css", "/vendor/three.module.min.js"];
const ASSETS = [
  "/shellriot/",
  "/shellriot/index.html",
  "/shellriot/style.css",
  "/shellriot/world-art.webp",
  "/shellriot/game.js",
  "/shellriot/journey.js",
  "/shellriot/maps1000.js",
  "/shellriot/data.js",
  "/shellriot/models.js",
  "/shellriot/portraits.js",
  "/shellriot/audio.js",
  "/shellriot/manifest.webmanifest",
  "/shellriot/i18n/id.json",
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll([...ASSETS, ...SHARED])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) =>
      Promise.all(ks.filter((k) => k.startsWith("cba-shellriot-cache-") && k !== CACHE_NAME).map((k) => caches.delete(k))),
    ).then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin || (!u.pathname.startsWith("/shellriot/") && !SHARED.includes(u.pathname))) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok && e.request.method === "GET") {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request)),
  );
});
