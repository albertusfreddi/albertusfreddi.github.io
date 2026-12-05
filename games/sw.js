// Service Worker terisolasi khusus CBA Hub (scope: /)
const CACHE_NAME = "cba-hub-cache-v1-worlds2";
const COVERS = ["/shellriot/world-art.webp", "/dive/world-art.webp", "/ferry/world-art.webp", "/vote/world-art.webp", "/langit/pilot-lobby-hero.webp"];
const CORE_ASSETS = ["/", "/index.html", "/manifest.webmanifest", "/i18n/id.json", ...COVERS];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith("cba-hub-cache-") && k !== CACHE_NAME)
          .map((k) => caches.delete(k)),
      ),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (!COVERS.includes(url.pathname) && (
    url.pathname.startsWith("/shellriot/") ||
    url.pathname.startsWith("/dive/") ||
    url.pathname.startsWith("/vote/") ||
    url.pathname.startsWith("/ferry/") ||
    url.pathname.startsWith("/langit/") ||
    url.pathname.startsWith("/akun/") ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/auth/") ||
    url.pathname.startsWith("/me/") ||
    url.pathname.startsWith("/pvp/")
  )) {
    return;
  }
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res.ok && event.request.method === "GET") {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request)),
  );
});
