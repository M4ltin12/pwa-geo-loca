const nombreCache = 'geoview-v1';

const archivos = [
  './',
  './index.html',
  './styles.css',
  './geo-helper.js',
  './app.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (evento) {
  evento.waitUntil(
    caches.open(nombreCache).then(function (cache) {
      return cache.addAll(archivos);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (evento) {
  evento.waitUntil(
    caches.keys().then(function (nombres) {
      return Promise.all(nombres.map(function (nombre) {
        if (nombre.indexOf('geoview-') === 0 && nombre !== nombreCache) {
          return caches.delete(nombre);
        }
        return Promise.resolve();
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (evento) {
  var url;
  if (evento.request.method !== 'GET') {
    return;
  }
  url = new URL(evento.request.url);
  if (url.origin !== self.location.origin) {
    return;
  }
  evento.respondWith(
    caches.match(evento.request).then(function (enCache) {
      if (enCache) {
        return enCache;
      }
      return fetch(evento.request).catch(function () {
        if (evento.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response('', { status: 504, statusText: 'Sin conexión' });
      });
    })
  );
});
