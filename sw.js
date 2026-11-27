// Service worker: guarda los archivos de la app en el teléfono
// para que funcione sin internet (modo avión, adentro del súper sin señal).
//
// Estrategia: responde al toque con lo que tiene guardado y, en paralelo,
// busca la versión nueva en internet para la próxima vez que abras la app.
// Si cambiás la lista de archivos, subí el número de VERSION.

const VERSION = 'despensa-v3'; // v3: Etapa 3 (voz)

const ARCHIVOS = [
  './',
  './index.html',
  './css/estilos.css',
  './js/app.js',
  './js/datos.js',
  './js/categorias.js',
  './js/voz.js',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(ARCHIVOS)));
  self.skipWaiting();
});

self.addEventListener('activate', (evento) => {
  // Borra cachés de versiones viejas.
  evento.waitUntil(
    caches
      .keys()
      .then((claves) => Promise.all(claves.filter((c) => c !== VERSION).map((c) => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  evento.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const guardado = await cache.match(request, { ignoreSearch: true });
      const deInternet = fetch(request)
        .then((respuesta) => {
          if (respuesta.ok) cache.put(request, respuesta.clone());
          return respuesta;
        })
        .catch(() => null);

      if (guardado) {
        evento.waitUntil(deInternet);
        return guardado;
      }
      const respuesta = await deInternet;
      // Sin internet y sin copia: si es una página, mostramos la app igual.
      return respuesta || (request.mode === 'navigate' ? cache.match('./index.html') : Response.error());
    })
  );
});
