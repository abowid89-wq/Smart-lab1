
const CACHE_NAME = "smart-lab-shell-v3";

const APP_SHELL = [
  "./employee-portal.html",
  "./admin.html",

  // Manifests
  "./manifest.webmanifest",
  "./manifest-admin.webmanifest",

  // Employee icons
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",

  // Admin icon
  "./icons/admin-icon.png"
];

// تثبيت الإصدار الجديد
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

// تفعيل الإصدار الجديد وحذف الذاكرة القديمة
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key => key !== CACHE_NAME)
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// إدارة طلبات الملفات
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  // عدم تخزين طلبات POST أو المواقع الخارجية
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin
  ) return;

  const isAppPage =
    url.pathname.endsWith("/employee-portal.html") ||
    url.pathname.endsWith("/admin.html");

  const isPwaAsset =
    url.pathname.includes("/icons/") ||
    url.pathname.endsWith("/manifest.webmanifest") ||
    url.pathname.endsWith("/manifest-admin.webmanifest");

  // تحميل صفحات التطبيق من الإنترنت أولاً
  if (isAppPage && request.mode === "navigate") {
    event.respondWith(
      fetch(request, { cache: "no-store" })
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();

            caches.open(CACHE_NAME)
              .then(cache => cache.put(request, copy));
          }

          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);

          if (cached) return cached;

          return new Response(
            "<!doctype html><html lang='ar' dir='rtl'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>SMART LAB</title><body style='font-family:Tahoma;padding:24px;text-align:center'><h2>لا يوجد اتصال بالإنترنت</h2><p>اتصل بالإنترنت ثم أعد فتح SMART LAB.</p></body></html>",
            {
              headers: {
                "Content-Type": "text/html; charset=utf-8"
              },
              status: 503
            }
          );
        })
    );

    return;
  }

  // تخزين ملفات التطبيق الثابتة فقط
  if (isPwaAsset) {
    event.respondWith(
      caches.match(request)
        .then(cached => cached || fetch(request))
    );
  }
});
// SMART LAB deployment refresh
