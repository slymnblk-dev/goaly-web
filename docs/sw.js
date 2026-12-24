// Newest version when online, the saved copy when offline or slow.
const CACHE = 'goaly-9533b21212', FILES = ["./", "app.css", "app.js", "feel.js", "geist-latin-ext.woff2", "geist-latin.woff2", "icon-192.png", "icon-512.png", "index.html", "manifest.webmanifest", "pwa.js", "rules.js", "store.js", "view.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('goaly-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const saved = () => caches.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
  const fresh = fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; });
  const slow = new Promise(r => setTimeout(r, 3000)).then(saved).then(r => r || fresh);
  e.respondWith(Promise.race([fresh, slow]).catch(async () => (await saved()) || Response.error()));
});
