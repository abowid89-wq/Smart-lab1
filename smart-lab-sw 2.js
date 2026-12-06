const CACHE_NAME = "smart-lab-shell-v1";
const APP_SHELL = [
  "./employee-portal.html",
  "./admin.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  // Only cache the two authenticated application shells and their local icon/manifest files.
  // Never cache Supabase/API responses or the public QR request page.
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  const isAppPage = url.pathname.endsWith("/employee-portal.html") ||
                    url.pathname.endsWith("/admin.html");
  const isPwaAsset = url.pathname.includes("/icons/") ||
                     url.pathname.endsWith("/manifest.webmanifest");

  if (isAppPage && request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return new Response(
            "<!doctype html><html lang='ar' dir='rtl'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>SMART LAB</title><body style='font-family:Tahoma;padding:24px;text-align:center'><h2>لا يوجد اتصال بالإنترنت</h2><p>اتصل بالإنترنت ثم أعد فتح SMART LAB.</p></body></html>",
            { headers: { "Content-Type": "text/html; charset=utf-8" }, status: 503 }
          );
        })
    );
    return;
  }

  if (isPwaAsset) {
    event.respondWith(
      caches.match(request).then(cached => cached || fetch(request))
    );
  }
});
