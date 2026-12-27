const CACHE = "bento-v18-9159d317ddcb";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./desk.css",
  "./desk-model.js",
  "./desk.js",
  "./app.js",
  "./catalog.js",
  "./transfer.js",
  "./directory.js",
  "./directory.css",
  "./manifest.json",
  "./fonts/Inter-latin.woff2",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
];

const staticPaths = new Set(ASSETS.map(asset => new URL(asset, self.location.href).href));

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => /^bento-v\d+(?:-[a-f0-9]+)?$/.test(k) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  // Only the versioned app shell belongs in Cache Storage. In particular,
  // the Chrome bookmark scan must never return or persist a prior response.
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode === "navigate") url.search = "";
  if (!staticPaths.has(url.href)) return;
  event.respondWith(
    caches.open(CACHE)
      .then(cache => cache.match(url.href))
      .then(cached => cached || fetch(req))
  );
});
