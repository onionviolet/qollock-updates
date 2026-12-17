// Service worker for offline caching of QOLLOCK storage bridge
// Bump with every bridge.html change: the cache-first fetch below otherwise
// keeps serving the old page to installed players.
const CACHE_NAME = 'qol-bridge-complete-transfers';
const ASSETS = ['./bridge.html'];

self.addEventListener('install', function(event) {
    event.waitUntil(
        caches.open(CACHE_NAME).then(function(cache) {
            return cache.addAll(ASSETS);
        })
    );
    self.skipWaiting();
});

self.addEventListener('activate', function(event) {
    event.waitUntil(
        caches.keys().then(function(keys) {
            return Promise.all(
                keys.filter(function(key) { return key !== CACHE_NAME; })
                    .map(function(key) { return caches.delete(key); })
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', function(event) {
    // party.html must stay current, and its lookups must never fill the cache
    // that sits beside saved settings. The browser handles both on its own.
    var url = new URL(event.request.url);
    if (url.origin !== self.location.origin || /\/party\.html$/.test(url.pathname)) return;
    event.respondWith(
        caches.match(event.request).then(function(cached) {
            return cached || fetch(event.request).then(function(networkResponse) {
                if (networkResponse && networkResponse.status === 200) {
                    var responseClone = networkResponse.clone();
                    caches.open(CACHE_NAME).then(function(cache) {
                        cache.put(event.request, responseClone);
                    });
                }
                return networkResponse;
            }).catch(function() {
                return caches.match('./bridge.html');
            });
        })
    );
});
