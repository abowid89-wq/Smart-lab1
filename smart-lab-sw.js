
const CACHE_NAME = "smart-lab-shell-v4";
const CACHE_PREFIX = "smart-lab-shell-";

// الملفات الأساسية الموجودة في مستودع SMART LAB
const APP_SHELL = [
  "./",
  "./index.html",
  "./request.html",
  "./employee-portal.html",
  "./admin.html",
  "./update-password.html",

  // Manifests
  "./manifest.webmanifest",
  "./manifest-admin.webmanifest",

  // Employee icons
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",

  // Admin icons
  "./icons/admin-icon-192.png",
  "./icons/admin-icon-512.png"
];

function offlinePage() {
  return new Response(
    `<!doctype html>
    <html lang="ar" dir="rtl">
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>SMART LAB</title>
    <body style="font-family:Tahoma;padding:24px;text-align:center">
      <h2>لا يوجد اتصال بالإنترنت</h2>
      <p>تحقق من اتصالك ثم أعد فتح SMART LAB.</p>
    </body>
    </html>`,
    {
      status: 503,
      headers: {
        "Content-Type": "text/html; charset=utf-8"
      }
    }
  );
}

// تثبيت الإصدار الجديد
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

// حذف إصدارات SMART LAB القديمة فقط
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key =>
              key.startsWith(CACHE_PREFIX) &&
              key !== CACHE_NAME
            )
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// إدارة طلبات الملفات
self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // عدم التدخل في المواقع الخارجية
  if (url.origin !== self.location.origin) return;

  // صفحات النظام: الإنترنت أولاً
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request, { cache: "no-store" })
        .then(response => {
          if (response.ok) {
            const copy = response.clone();

            event.waitUntil(
              caches.open(CACHE_NAME)
                .then(cache => cache.put(request, copy))
            );
          }

          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || offlinePage();
        })
    );

    return;
  }

  // ملفات التطبيق الثابتة
  const path = url.pathname;

  const isStaticAsset =
    path.includes("/icons/") ||
    path.endsWith(".webmanifest") ||
    path.endsWith(".css") ||
    path.endsWith(".js");

  if (!isStaticAsset) return;

  event.respondWith(
    caches.match(request).then(async cached => {
      const networkUpdate = fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();

            event.waitUntil(
              caches.open(CACHE_NAME)
                .then(cache => cache.put(request, copy))
            );
          }

          return response;
        });

      if (cached) {
        event.waitUntil(
          networkUpdate.catch(() => undefined)
        );

        return cached;
      }

      try {
        return await networkUpdate;
      } catch {
        return new Response(
          "الملف غير متاح دون اتصال",
          { status: 503 }
        );
      }
    })
  );
});
