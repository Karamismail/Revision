// Nasser Grade 3 offline service worker — v16 (avatar position/size + football kit fit)
const CACHE = "nasser-grade3-v7";
const ASSETS = ["./", "./index.html", "./assigned-avatar.js", "./avatar-voice.js"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const isPage = req.mode === "navigate";
  const isScript = /\.js($|\?)/.test(req.url);
  if (isPage || isScript) {
    // Network-first so updates arrive when online; cache fallback offline.
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(isPage ? "./index.html" : req, copy));
          return res;
        })
        .catch(() => caches.match(isPage ? "./index.html" : req,{ignoreSearch:true}).then((r) => r || caches.match("./")))
    );
    return;
  }
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req))
  );
});
