// Localizador de estaca — funciona sem internet (app) e guarda o mapa de fundo já visto.
const VERSAO = 'localizador-v1';
const APP = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const TILES = 'mapa-fundo';
const MAX_TILES = 4000;
let novos = 0;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(APP)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO && k !== TILES).map(k => caches.delete(k)))));
  self.clients.claim();
});
async function aparar(c) {
  const ks = await c.keys();
  for (let i = 0; i < ks.length - MAX_TILES; i++) await c.delete(ks[i]);
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (/arcgisonline\.com$|tile\.openstreetmap\.org$/.test(u.hostname)) {
    e.respondWith(caches.open(TILES).then(async c => {
      const guardado = await c.match(req);
      if (guardado) return guardado;
      try {
        const r = await fetch(req);
        if (r.ok) { c.put(req, r.clone()); if (++novos % 100 === 0) aparar(c); }
        return r;
      } catch (err) { return Response.error(); }
    }));
    return;
  }
  if (u.origin === self.location.origin && !u.pathname.endsWith('.json')) {
    // app: tenta a versão nova; sem internet, usa a guardada
    e.respondWith(fetch(req).then(r => {
      if (r.ok) { const cp = r.clone(); caches.open(VERSAO).then(c => c.put(req, cp)); }
      return r;
    }).catch(() => caches.match(req).then(m => m || caches.match('./index.html'))));
  }
});
