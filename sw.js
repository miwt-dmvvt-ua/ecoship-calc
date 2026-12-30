// Спочатку мережа (завжди свіжа версія), кеш лише коли зв’язку немає
const CACHE = 'ecoship-v1';
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.hostname === 'bank.gov.ua') return;
  e.respondWith(fetch(e.request).then(res => {
    const copy = res.clone();
    if (res.ok || res.type === 'opaque') caches.open(CACHE).then(c => c.put(e.request, copy));
    return res;
  }).catch(() => caches.match(e.request)));
});
