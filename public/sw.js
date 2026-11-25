// Service worker بسيط عشان البرنامج يتسطب كتطبيق. البيانات دايمًا من السيرفر (مفيش تخزين للبيانات المالية على الجهاز).
const SHELL = 'hola-shell-v1';
self.addEventListener('install', (e) => { e.waitUntil(caches.open(SHELL).then((c) => c.addAll(['/icon-192.png', '/icon-512.png']))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== SHELL).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.pathname.startsWith('/api/')) return;
  if (url.pathname.startsWith('/icon-')) e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
