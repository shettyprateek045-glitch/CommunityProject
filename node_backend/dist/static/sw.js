/**
 * AgroProfit AI — Offline & Instant Cache Service Worker (v63)
 * - Cache-First (immutable): hashed Vite chunks, three.min.js, versioned bundles
 * - Stale-While-Revalidate: Earth textures, compiled CSS, local static images
 * - Network-First / Pass-through: HTML pages and live /api/* endpoints
 */
const STATIC_CACHE = "agroprofit-static-v67";

const PRECACHE_ASSETS = [
  "/static/css/tailwind.built.css?v=63.0",
  "/static/css/styles.css?v=57.0",
  "/static/js/agroCore.js?v=2.0",
  "/static/data/model_card.json",
  "/static/data/test_cases.json",
  "/static/data/agronomy_catalog.json",
  "/static/js/three.min.js",
  "/static/img/earth_day.jpg",
  "/static/img/earth_clouds.jpg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return Promise.allSettled(PRECACHE_ASSETS.map((url) => cache.add(url)));
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

function isImmutableStatic(url) {
  const p = url.pathname;
  return (
    p.includes("/static/overview/assets/") ||
    p.includes("/static/results3d/chunks/") ||
    p.includes("/static/results3d/assets/") ||
    p.endsWith("/static/js/three.min.js") ||
    (url.searchParams.has("v") && (p.endsWith(".js") || p.endsWith(".css")))
  );
}

function isCacheableMediaOrStyle(url) {
  const p = url.pathname;
  return (
    p.startsWith("/static/img/") ||
    p.startsWith("/static/images/") ||
    p.startsWith("/static/css/")
  );
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || event.request.mode === "navigate") return;

  if (isImmutableStatic(url)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(event.request);
        if (hit) return hit;
        const net = await fetch(event.request);
        if (net && net.ok) cache.put(event.request, net.clone());
        return net;
      })
    );
    return;
  }

  if (isCacheableMediaOrStyle(url)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(event.request);
        const netPromise = fetch(event.request)
          .then((net) => {
            if (net && net.ok) cache.put(event.request, net.clone());
            return net;
          })
          .catch(() => hit);
        return hit || netPromise;
      })
    );
  }
});
