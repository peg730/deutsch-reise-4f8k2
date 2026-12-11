/* 德文四十站 service worker.
   Core is precached on install; A1 / A2 / library / grammar live in their
   own named caches so the in-app offline page can download, repair or
   remove each pack.  Everything is resolved against the worker scope, so
   the same build works at a domain root or under /repo-name/ on GitHub
   Pages.  Hashed assets and pack JSON are cache-first; navigation and
   packs.json are network-first with an offline fallback. */
const VERSION = "2026.12.11-eb70cf88";
const CORE_FILES = ["index.html", "manifest.webmanifest", "icon.svg", "icon-maskable.svg", "assets/app-1eee8908fe.js", "assets/app-43b4f168fd.css", "data/core-d8f2b304bf.json", "packs.json", "art/l1.svg", "art/l2.svg", "art/l3.svg", "art/l4.svg", "art/l5.svg", "art/l6.svg", "art/l7.svg", "art/l8.svg", "art/l9.svg", "art/l10.svg", "art/l11.svg", "art/l12.svg", "art/l13.svg", "art/l14.svg", "art/l15.svg", "art/l16.svg", "art/l17.svg", "art/l18.svg", "art/l19.svg", "art/l20.svg", "art/a1exam.svg", "art/a2concert.svg", "art/a2dogs.svg", "art/a2fest.svg", "art/a2fussball.svg", "art/a2invent.svg", "art/a2mail.svg", "art/a2move.svg", "art/a2park.svg", "art/a2yoga.svg", "art/finish.svg", "art/libdog.svg", "art/libxmas.svg", "art/liborch.svg", "art/libdiary.svg", "art/libduden.svg", "art/libgym.svg", "art/libtravel.svg", "art/libdino.svg", "art/wave.svg", "art/coffee.svg", "art/read.svg", "art/sleep.svg", "art/think.svg", "art/thumbs.svg", "art/celebrate.svg", "art/listen.svg", "art/passport.svg"];
const FILE_PACK = {"index.html": "core", "manifest.webmanifest": "core", "icon.svg": "core", "icon-maskable.svg": "core", "assets/app-1eee8908fe.js": "core", "assets/app-43b4f168fd.css": "core", "data/core-d8f2b304bf.json": "core", "packs.json": "core", "art/l1.svg": "core", "art/l2.svg": "core", "art/l3.svg": "core", "art/l4.svg": "core", "art/l5.svg": "core", "art/l6.svg": "core", "art/l7.svg": "core", "art/l8.svg": "core", "art/l9.svg": "core", "art/l10.svg": "core", "art/l11.svg": "core", "art/l12.svg": "core", "art/l13.svg": "core", "art/l14.svg": "core", "art/l15.svg": "core", "art/l16.svg": "core", "art/l17.svg": "core", "art/l18.svg": "core", "art/l19.svg": "core", "art/l20.svg": "core", "art/a1exam.svg": "core", "art/a2concert.svg": "core", "art/a2dogs.svg": "core", "art/a2fest.svg": "core", "art/a2fussball.svg": "core", "art/a2invent.svg": "core", "art/a2mail.svg": "core", "art/a2move.svg": "core", "art/a2park.svg": "core", "art/a2yoga.svg": "core", "art/finish.svg": "core", "art/libdog.svg": "core", "art/libxmas.svg": "core", "art/liborch.svg": "core", "art/libdiary.svg": "core", "art/libduden.svg": "core", "art/libgym.svg": "core", "art/libtravel.svg": "core", "art/libdino.svg": "core", "art/wave.svg": "core", "art/coffee.svg": "core", "art/read.svg": "core", "art/sleep.svg": "core", "art/think.svg": "core", "art/thumbs.svg": "core", "art/celebrate.svg": "core", "art/listen.svg": "core", "art/passport.svg": "core", "data/a1-b4287beb63.json": "a1", "data/a2-a36e58bd22.json": "a2", "data/library-d2b5cd6c35.json": "library", "data/grammar-3548173845.json": "grammar"};
const scope = self.registration.scope;
const url = (path) => new URL(path, scope).href;
const cacheName = (pack) => `berlin-wien-${VERSION}-${pack}`;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName("core"));
    await Promise.all(CORE_FILES.map(async (path) => {
      const response = await fetch(url(path), { cache: "reload" });
      if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
      await cache.put(url(path), response);
    }));
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keep = new Set(["core", "a1", "a2", "library", "grammar"].map(cacheName));
    for (const name of await caches.keys()) {
      if (name.startsWith("berlin-wien-") && !keep.has(name)) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

function relativePath(requestUrl) {
  const u = new URL(requestUrl);
  const base = new URL(scope).pathname;
  return u.pathname.startsWith(base) ? decodeURIComponent(u.pathname.slice(base.length)) : null;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  const path = relativePath(request.url);
  if (path === null) return;

  if (request.mode === "navigate" || path === "" || path === "index.html") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(cacheName("core"));
          await cache.put(url("index.html"), response.clone());
        }
        return response;
      } catch {
        const cached = await caches.match(url("index.html"));
        return cached || new Response("Offline und noch nicht heruntergeladen.", { status: 503 });
      }
    })());
    return;
  }

  if (path === "packs.json") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, { cache: "no-cache" });
        if (response.ok) {
          const cache = await caches.open(cacheName("core"));
          await cache.put(url("packs.json"), response.clone());
        }
        return response;
      } catch {
        const cached = await caches.match(url("packs.json"));
        return cached || new Response("{}", { status: 503, headers: { "content-type": "application/json" } });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const response = await fetch(request);
      const pack = FILE_PACK[path];
      if (response.ok && pack) {
        const cache = await caches.open(cacheName(pack));
        await cache.put(url(path), response.clone());
      }
      return response;
    } catch {
      return new Response("Offline: diese Datei ist noch nicht heruntergeladen.", { status: 504 });
    }
  })());
});
