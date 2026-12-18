
const CACHE_NAME = "smart-lab-shell-v5";

const APP_SHELL = [
  "./employee-portal.html",
  "./SMART_LAB_admin.html",
  "./admin.html",
  "./update-password.html",
  "./manifest.webmanifest",
  "./manifest-admin.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/admin-icon-192.png",
  "./icons/admin-icon-512.png"
];

// تثبيت ملفات الواجهة
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(
        APP_SHELL.map(async (file) => {
          try {
            const response = await fetch(file);
            if (response.ok) {
              await cache.put(file, response);
            }
          } catch (error) {
            console.warn("تعذر تخزين الملف:", file);
          }
        })
      );
    })
  );

  self.skipWaiting();
});

// تفعيل النسخة الجديدة
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter(
            (key) =>
              key.startsWith("smart-lab-shell-") &&
              key !== CACHE_NAME
          )
          .map((key) => caches.delete(key))
      )
    )
  );

  self.clients.claim();
});

// التعامل مع الطلبات
self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // لا نتدخل في الطلبات الخارجية
  if (url.origin !== self.location.origin) return;

  // لا نخزن نموذج QR أو طلبات المرضى
  if (
    url.searchParams.has("qr") ||
    url.pathname.endsWith("/index.html") ||
    url.pathname.endsWith("/request.html") ||
    url.pathname === "/"
  ) {
    return;
  }

  // ملفات الواجهة المحلية: الشبكة أولاً ثم النسخة المخزنة
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, copy);
          });
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);

        if (cached) return cached;

        if (request.mode === "navigate") {
          return new Response(
            "لا يوجد اتصال بالإنترنت. يرجى إعادة المحاولة عند توفر الاتصال.",
            {
              status: 503,
              headers: {
                "Content-Type": "text/plain; charset=utf-8"
              }
            }
          );
        }

        return new Response("", { status: 503 });
      })
  );
});
