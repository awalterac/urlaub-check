// Speichert die App für die Offline-Nutzung. Bei neuer Version CACHE hochzählen.
const CACHE = 'urlaub-check-v28';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const WAIT = 3000; // so lange auf das Netz warten, dann die gespeicherte Version zeigen

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Erst Netz (damit Updates ankommen), sonst Speicher: bei keinem, schlechtem oder gestörtem Netz.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const saved = () => caches.match(e.request, { ignoreSearch: true });
  const net = fetch(e.request).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(e.request, r.clone()); // Fehlerseiten nie speichern
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  const slow = new Promise(res => setTimeout(res, WAIT)).then(saved);
  e.respondWith(
    Promise.race([net, slow])
      .then(async r => (r && r.ok ? r : (await saved()) || r || net))
      .catch(async () => (await saved()) || Response.error())
  );
});
