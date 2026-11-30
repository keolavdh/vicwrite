// VicWrite service worker: caches the whole app so it works offline. Bump VERSION on every release.
const VERSION = 'vicwrite-v1.3.0';
const ASSETS = [
  './',
  './css/app.css',
  './fonts/lexend-400.woff2',
  './fonts/lexend-500.woff2',
  './fonts/lexend-600.woff2',
  './fonts/lexend-700.woff2',
  './fonts/lexend-800.woff2',
  './fonts/vic-modern-cursive.woff2',
  './fonts/viccursive-joined.woff2',
  './img/icons/apple-touch-icon.png',
  './img/icons/favicon.png',
  './img/icons/icon-192.png',
  './img/icons/icon-512.png',
  './img/icons/maskable-512.png',
  './img/logo-mark.png',
  './img/models/model-a.jpg',
  './img/models/model-b.jpg',
  './img/models/model-c.jpg',
  './img/models/model-d.jpg',
  './img/models/model-e.jpg',
  './img/models/model-f.jpg',
  './index.html',
  './js/app.js',
  './js/data.js',
  './js/pad.js',
  './js/store.js',
  './manifest.webmanifest'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('./index.html').then((r) => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  })));
});
