/* Weyne: The Road to Greatness, funciona sem internet.
   Tudo (página, scripts, fontes e ícones) sai da mesma versão da cache, para nunca misturar
   uma página nova com scripts antigos. Quando mudares qualquer ficheiro do jogo, sobe a VERSION:
   o telemóvel descarrega a versão nova em segundo plano e usa-a na abertura seguinte.
   A carreira gravada (localStorage) não é tocada. */
const VERSION = 'carreira-v1';
const SHELL = [
  './',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
  'fonts/sofia-sans-latin.woff2',
  'fonts/sofia-sans-latin-ext.woff2',
  'fonts/sofia-sans-extra-condensed-latin.woff2',
  'fonts/sofia-sans-extra-condensed-latin-ext.woff2',
  'js/01_util.js',
  'js/02_attr.js',
  'js/03_world_data.js',
  'js/04_core.js',
  'js/05_world.js',
  'js/06_club.js',
  'js/07_match.js',
  'js/08_loop.js',
  'js/09_events_a.js',
  'js/10_events_b.js',
  'js/20_art.js',
  'js/30_ui_core.js',
  'js/31_ui_views.js',
  'js/32_ui_match.js',
  'js/33_ui_shell.js',
  'js/34_ui_say.js',
];
const SCOPE = new URL('./', self.location).pathname;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('carreira-') && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(SCOPE)) return;
  const key = req.mode === 'navigate' ? './' : req;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(key, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && req.mode !== 'navigate') c.put(req, res.clone());
    return res;
  }));
});
