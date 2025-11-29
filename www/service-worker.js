const CACHE_NAME = "routine-cache-v3";
const URLS_TO_CACHE = [
  "/",
  "/index.html",
  "/assets/css/style.css",
  "/assets/css/page-style.css",
  "/assets/js/script.js",
  "/pages/login.html",
  "/pages/signup.html",
  "/pages/study.html",
  "/pages/exercise.html",
  "/pages/clock.html",
  "/pages/routine-create.html",
  "/pages/routine-view.html",
  "/pages/dashboard.html"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(URLS_TO_CACHE))
  );
});

self.addEventListener("fetch", event => {
  event.respondWith(
    caches.match(event.request).then(response => response || fetch(event.request))
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
});
