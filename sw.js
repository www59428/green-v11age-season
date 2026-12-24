/* 초록 마을 건설단 — 최소 서비스 워커
   네트워크 우선: 항상 최신 파일을 받고, 오프라인일 때만 캐시를 쓴다.
   index.html(화면 이동)은 캐시를 건너뛰고 바로 네트워크에서 받아 새 BUILD 를 빨리 받는다. */
const CACHE = 'green-village-v36';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) return;
  const isPage = req.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('/index.html');
  const bust = u.searchParams.has('ts') || u.searchParams.has('v');
  const net = isPage ? fetch(new Request(u.href, { cache: 'no-store' })) : fetch(req);
  e.respondWith(
    net
      .then((res) => {
        const copy = res.clone();
        if (!bust) caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
