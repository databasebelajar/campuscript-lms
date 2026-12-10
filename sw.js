/* Service worker LMS Mahaputra v1.6
   - Aplikasi (HTML/CSS/JS/ikon) diambil dari jaringan dulu, cache dipakai bila offline.
   - Permintaan ke Google Apps Script TIDAK pernah di-cache (data selalu segar).
   Ganti CACHE_VERSI setiap rilis agar pengguna mendapat versi baru. */
const CACHE_VERSI = 'lms-mahaputra-v1.6-r1';
const ASET = ['./', './index.html', './css/style.css', './js/config.js', './js/app.js', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_VERSI).then(c => c.addAll(ASET)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_VERSI).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;                           // POST ke backend tidak disentuh
  if (url.origin !== self.location.origin) return;            // CDN (Chart.js, ikon, font) & Apps Script: langsung ke jaringan
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const salin = res.clone(); caches.open(CACHE_VERSI).then(c => c.put(req, salin)); }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});
