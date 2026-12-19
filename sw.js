// Guarda la app en el aparato para que abra sin internet.
// Al publicar cambios, subir el número de versión para que los aparatos los reciban.
const CACHE = 'albores-v16';
const FB = 'albores-firebase'; // el programa de la nube de Google (no cambia entre versiones de la app)
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './fondo.jpg',
  './albores-logo.png',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== FB).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Primero responde con lo guardado (abre al instante y sin señal);
// si hay internet, actualiza la copia en segundo plano para la próxima vez.
self.addEventListener('fetch', e => {
  const req = e.request;
  const u = new URL(req.url);
  // programa de Firebase: se guarda en el aparato la primera vez y después se usa de ahí
  if (req.method === 'GET' && u.origin === 'https://www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) {
    e.respondWith(caches.open(FB).then(async c => {
      const hit = await c.match(req); if (hit) return hit;
      const res = await fetch(req); if (res && res.ok) c.put(req, res.clone()); return res;
    }));
    return;
  }
  if (req.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async cache => {
      const hit = await cache.match(req, { ignoreSearch: true }) ||
        (req.mode === 'navigate' ? await cache.match('./index.html') : null);
      // no-cache: preguntar siempre al sitio si cambió (GitHub deja guardar copias 10 minutos)
      const net = fetch(req.url, { cache: 'no-cache' }).then(res => {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      return (await net) || new Response('Sin conexión', { status: 503 });
    })
  );
});
