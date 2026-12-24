/* Hält die App offline bereit. Gespeichert wird nur die App selbst, keine Finanzdaten.
   Beim Öffnen zählt immer die neueste Version aus dem Netz. Ohne Netz oder nach 3 Sekunden kommt die gespeicherte. */
const CACHE = 'monatsblick-e8ff80f503', FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
/* cache: 'reload' umgeht den Browser-Cache, sonst landet nach einem Update die alte Datei im neuen Speicher. */
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
/* Die Bibliotheken zum Einlesen sind groß. Sie kommen erst beim ersten Gebrauch in einen eigenen Speicher und überstehen Updates. */
const LIB = 'monatsblick-lib', isLib = u => new URL(u).pathname.includes('/lib/') && new URL(u).origin === location.origin;
const lib = async q => { const c = await caches.open(LIB), h = await c.match(q.url); if (h) return h; const r = await fetch(q.url); if (r.ok) await c.put(q.url, r.clone()); return r; };
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('monatsblick-') && n !== CACHE && n !== LIB).map(n => caches.delete(n)))).then(() => self.clients.claim())));
const saved = r => caches.match(r, { ignoreSearch: true });
async function page(e) {
  const net = fetch(e.request.url, { cache: 'no-cache' }).then(async r => { if (r.ok) await (await caches.open(CACHE)).put('./', r.clone()); return r; });
  e.waitUntil(net.catch(() => {}));
  const r = await Promise.race([net.catch(() => null), new Promise(ok => setTimeout(ok, 3000, null))]);
  return r?.ok ? r : (await saved('./')) || net;
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(e.request.mode === 'navigate' ? page(e) : isLib(e.request.url) ? lib(e.request) : saved(e.request).then(r => r || fetch(e.request)));
});
