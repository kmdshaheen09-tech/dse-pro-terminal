/* DSE Pro shell cache — API/SSE are deliberately left to the network. */
const CACHE = 'dsepro-shell-v5';
const NAV_TIMEOUT_MS = 8000;
const SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/favicon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname === '/sw.js') return;

  if (req.mode === 'navigate') {
    // Never let a slow/hung server keep the installed app on a blank screen:
    // wait a few seconds, then fall back to the cached shell (or a retry page).
    const retryPage = () =>
      new Response(
        '<!doctype html><html lang="bn"><head><meta charset="utf-8">' +
          '<meta name="viewport" content="width=device-width,initial-scale=1">' +
          '<meta http-equiv="refresh" content="3">' +
          '<title>DSE Pro</title><style>body{margin:0;min-height:100vh;display:flex;' +
          'align-items:center;justify-content:center;background:#070d18;color:#e6edf7;' +
          'font:16px system-ui,sans-serif;text-align:center}small{color:#8fa3bf}</style></head>' +
          '<body><div><h3>সংযোগ হচ্ছে…</h3><p>DSE Pro আবার লোড হচ্ছে</p>' +
          '<small>সার্ভার সাড়া দিলে অ্যাপ নিজেই খুলে যাবে</small></div></body></html>',
        { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } },
      );

    event.respondWith(
      new Promise((resolve) => {
        let settled = false;
        const finish = (res) => {
          if (settled) return;
          settled = true;
          resolve(res);
        };
        const timer = setTimeout(() => {
          caches
            .match('/index.html')
            .then((cached) => finish(cached || retryPage()))
            .catch(() => finish(retryPage()));
        }, NAV_TIMEOUT_MS);

        // On public localtunnel URLs, suppress its one-time "enter endpoint IP"
        // reminder page for every future navigation from this installed app.
        const navHeaders = new Headers(req.headers);
        if (url.hostname.endsWith('.loca.lt')) navHeaders.set('Bypass-Tunnel-Reminder', '1');
        fetch(url.hostname.endsWith('.loca.lt') ? req.url : req, {
          cache: 'no-store',
          headers: navHeaders,
          credentials: 'include',
        })
          .then((res) => {
            clearTimeout(timer);
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((cache) => cache.put('/index.html', copy));
            }
            finish(res);
          })
          .catch(() => {
            clearTimeout(timer);
            caches
              .match('/index.html')
              .then((cached) => finish(cached || retryPage()))
              .catch(() => finish(retryPage()));
          });
      }),
    );
    return;
  }

  const isAsset =
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/icon-') ||
    url.pathname === '/manifest.webmanifest' ||
    url.pathname === '/favicon.svg';
  if (!isAsset) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
