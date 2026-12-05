const CACHE = "cba-langit-v8-worlds";
const ASSETS = ["/langit/", ...["style.css", "game.js", "scene.js", "audio.js", "rules.mjs", "pilots.js", "pilot-portraits.webp", "pilot-roster.webp", "coastal-scenery.webp", "pilot-lobby-hero.webp", "arena-sandstone.webp", "arena-volcanic.webp", "arena-karst.webp", "avatar-items.webp", "tactical-items.webp"].map(path => "/langit/" + path),
  "/career/panel.mjs", "/career/progress.mjs", "/career/panel.css", "/vendor/three.module.min.js"];
self.addEventListener("install", event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener("activate", event => event.waitUntil(Promise.all([
  self.clients.claim(),
  caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("cba-langit-") && key !== CACHE).map(key => caches.delete(key)))),
])));
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin || !ASSETS.includes(url.pathname)) return;
  event.respondWith(fetch(event.request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then(cache => cache.put(event.request, copy)));
    }
    return response;
  }).catch(() => caches.match(event.request)));
});
