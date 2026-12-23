const CACHE = "hanzi-cards-v13";
const FILES = ["./", "./index.html", "./backup.js", "./words.js", "./study.js", "./home.js", "./phrases.js", "./dictionary.js", "./decks.js", "./manifest.webmanifest"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(FILES.map(f => new Request(f, { cache:"reload" }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys()
    .then(names => Promise.all(names
      .filter(n => n.startsWith("hanzi-cards-") && n !== CACHE)
      .map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

// Open the saved copy at once, and fetch any update for next time
self.addEventListener("fetch", event => {
  const url = event.request.url;
  if (event.request.method !== "GET" || !url.startsWith(self.registration.scope)) return;
  const update = fetch(url, { cache:"no-cache" }).then(async response => {
    if (response.ok) {
      const copy = response.clone();
      const cache = await caches.open(CACHE);
      await cache.put(url, copy);
    }
    return response;
  });
  event.respondWith(caches.match(url, { cacheName:CACHE, ignoreSearch:true })
    .then(saved => saved || update));
  event.waitUntil(update.catch(() => {}));
});
