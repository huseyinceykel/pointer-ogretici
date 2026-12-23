/* İşaretçi Atölyesi service worker: çevrimdışı çalışma.
 * - Kurulumda ana sayfalar ve modüller önbelleğe alınır (en iyi çaba).
 * - /_next/static ve görseller: önce önbellek (dosya adları içerik karmasıdır).
 * - Sayfalar: önce ağ; ağ yoksa önbellek (?s=... gibi sorgu parçaları yok sayılır).
 * - /api: asla önbelleğe alınmaz (ilerleme kaydı güncel kalmalı).
 * Sürüm, kayıt URL'sindeki ?v= değerinden gelir: her yeni yayında eski önbellek temizlenir. */
const VERSION = new URL(self.location.href).searchParams.get("v") || "dev";
const STATIC = `static-${VERSION}`;
const PAGES = `pages-${VERSION}`;

const PRECACHE = [
  "/",
  "/atolye",
  "/tekrar",
  "/yanilgilar",
  "/olcek",
  "/modul/bellek-modeli",
  "/modul/pointer-temelleri",
  "/modul/pointer-ve-diziler",
  "/modul/pointer-ve-fonksiyonlar",
  "/modul/dinamik-bellek",
  "/modul/kopru-konular",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(PAGES);
      await Promise.all(
        PRECACHE.map(async (u) => {
          try {
            const res = await fetch(u, { cache: "reload" });
            if (res.ok) await cache.put(u, res);
          } catch {
            /* çevrimdışı kurulum: sonra denenir */
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => ![STATIC, PAGES].includes(k)).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/_next/static/") || /\.(?:png|svg|ico|woff2?|webmanifest)$/.test(url.pathname)) {
    event.respondWith(
      caches.open(STATIC).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  if (req.mode === "navigate" || req.headers.get("accept")?.includes("text/html") || req.headers.get("RSC")) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(PAGES);
        try {
          const res = await fetch(req);
          if (res.ok) cache.put(req, res.clone());
          return res;
        } catch {
          const hit = (await cache.match(req, { ignoreSearch: true })) || (await cache.match(url.pathname)) || (await cache.match("/"));
          if (hit) return hit;
          return new Response("Çevrimdışısın ve bu sayfa henüz önbellekte yok.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
        }
      })(),
    );
  }
});
