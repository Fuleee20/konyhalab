const CACHE_NAME = "konyhalab-v2";
const APP_SHELL = [
  "/konyhalab/",
  "/konyhalab/index.html",
  "/konyhalab/manifest.json",
  "/konyhalab/icon-192.png",
  "/konyhalab/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Külső API-kat (Firebase, Google Fonts, Gemini stb.) ne cache-eljük a SW-vel
  if (url.origin !== self.location.origin) {
    return;
  }

  // Navigációnál hálózat-első, tartaléknak index.html
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put("/konyhalab/index.html", copy));
          return response;
        })
        .catch(() => caches.match("/konyhalab/index.html"))
    );
    return;
  }

  // Statikus fájloknál cache-első + háttérfrissítés
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
