const CACHE_NAME = "sudoku-journal-v6";
const LEGACY_CACHES = ["sudoku-journal-v4", "sudoku-journal-v5"];
const APP_SHELL = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/sudoku.js",
  "./js/storage.js",
  "./js/app.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(async () => {
      const keys = await caches.keys();
      if (keys.some((key) => LEGACY_CACHES.includes(key))) await self.skipWaiting();
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const migrating = keys.some((key) => LEGACY_CACHES.includes(key));
    await Promise.all(keys.filter((key) => key.startsWith("sudoku-journal-") && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
    if (migrating) {
      const clients = await self.clients.matchAll({ type: "window" });
      // Navigation waits for activation, so it must not be awaited here.
      clients.forEach((client) => {
        client.navigate(client.url).catch((error) => {
          console.error("Could not reload an older Sudoku window.", error);
        });
      });
    }
  })());
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") event.waitUntil(self.skipWaiting());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope)) return;
  event.respondWith(
    caches.match(req).then((cached) => {
      return cached || fetch(req);
    })
  );
});
