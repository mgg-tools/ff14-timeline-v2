// PWA Service Worker for FF14 Timeline Caller (edited version)
// 「ホーム画面に追加」を使えるようにするための最小構成。通信はそのまま通し、失敗したときだけ保存分を返す。
const CACHE_NAME = 'ff14-caller-edited-20261206';

self.addEventListener('install', () => { self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).catch(() => caches.match(e.request).then((r) => r || Response.error()))
  );
});
