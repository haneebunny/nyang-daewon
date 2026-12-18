// 공개 웹/스토어(PWA) 판 전용 서비스 워커. 토스 앱 번들에는 들어가지 않는다.
// 항상 네트워크를 먼저 쓰고(새 버전이 바로 보이게), 끊겼을 때만 마지막으로 받은 파일을 꺼내 쓴다.
const CACHE = 'nyang-daewon-v2';

// 설치할 때 첫 화면과 거기 걸린 게임 파일(이름에 해시가 붙어 있어 index.html에서 읽는다)을 미리 받아 둔다
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then(async (c) => {
        const res = await fetch('./', { cache: 'no-cache' });
        const html = await res.clone().text();
        await c.put('./', res);
        const assets = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((m) => m[1]);
        await c.addAll(['manifest.webmanifest', 'icons/icon-192.png', ...assets]);
      })
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit ?? (req.mode === 'navigate' ? caches.match('./') : undefined)))
      .then((res) => res ?? new Response('오프라인이에요. 인터넷에 연결한 뒤 다시 열어 주세요.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })),
  );
});
