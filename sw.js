// Nama versi cache untuk penyimpanan offline Hafidz Play
const CACHE_NAME = 'hafidz-play-v4';

// Daftar aset utama aplikasi yang wajib disimpan agar bisa dibuka tanpa internet
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  'https://cdn.tailwindcss.com',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css',
  'https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900&family=Scheherazade+New:wght@500;700&display=swap'
];

// Tahap Install: Menyimpan seluruh aset inti ke dalam cache browser/HP
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .catch((err) => {
        console.warn('Sebagian aset gagal disimpan saat instalasi awal:', err);
      })
  );
});

// Tahap Activate: Menghapus cache versi lama agar aplikasi selalu memakai versi terbaru
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      ))
      .then(() => self.clients.claim())
  );
});

// Tahap Fetch: Mengutamakan jaringan terbaru (Network-First) lalu otomatis beralih ke Cache saat Offline
self.addEventListener('fetch', (event) => {
  // Hanya tangani request metode GET
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        // Simpan salinan respons yang valid ke dalam cache untuk penggunaan offline berikutnya
        if (networkResponse && (networkResponse.status === 200 || networkResponse.type === 'opaque')) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME)
            .then((cache) => cache.put(event.request, responseClone))
            .catch(() => {});
        }
        return networkResponse;
      })
      .catch(() => {
        // Jika sedang tidak ada sinyal/offline, ambil dari cache yang tersimpan
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          // Jika navigasi halaman utama gagal saat offline, kembalikan index.html
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('', { status: 503, statusText: 'Offline' });
        });
      })
  );
});
