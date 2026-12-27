/* 化工工艺学期末复习站：静态页面与题库可离线使用 */
const CACHE = 'materials-review-chem-v2';
const CORE = [
  './', './index.html', './quiz.html', './guide.html',
  './assets/styles.css?v=6', './assets/common.js?v=6', './assets/home.js?v=6',
  './assets/quiz.js?v=6', './assets/guide.js?v=6',
  './data/questions.js?v=6', './data/guide.js?v=6'
];
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(CORE.map(url => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith('materials-review-') && key !== CACHE)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(response => {
        if (response.ok) caches.open(CACHE).then(cache => cache.put(request, response.clone()));
        return response;
      }).catch(() => caches.match(request, { ignoreSearch: true }).then(cached => cached || caches.match('./index.html')))
    );
    return;
  }
  event.respondWith(
    caches.match(request).then(cached => {
      const tryFetch = (req, left) => fetch(req).then(response => {
        if (!response.ok && left > 0) return tryFetch(new Request(req.url + (req.url.includes('?') ? '&' : '?') + '_swr=' + left, { cache: 'reload' }), left - 1);
        if (response.ok && response.type === 'basic') caches.open(CACHE).then(cache => cache.put(request, response.clone()));
        return response;
      });
      const network = tryFetch(request, 3).catch(() => cached || Response.error());
      return cached || network;
    })
  );
});
