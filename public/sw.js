// Keeps the game on the phone, so it opens at once the next time and still opens with a bad signal.
// Art and built files carry a fingerprint in their address: once stored they are never asked for again, and a changed one replaces the old.
const STORE = 'naija5s', STAMPED = /\/assets\/[^/]+-[\w-]{8}\.(js|css)$/, ART = /\/sprites\/retro\//;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const keep = async (req, res) => { if (res.ok || res.type === 'opaque') { const c = await caches.open(STORE); await c.put(req, res.clone()).catch(() => {}); } return res; };
async function stamped(req, url) {
  const c = await caches.open(STORE), hit = await c.match(req); if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) { for (const k of await c.keys()) { const u = new URL(k.url); if (u.origin === url.origin && u.pathname === url.pathname && u.search !== url.search) c.delete(k); } await keep(req, res); }
  return res;
}
// The page itself: the newest one, unless the signal is too slow for it
async function page(req) {
  const c = await caches.open(STORE), old = await c.match('page');
  const fresh = fetch(req).then(async res => {
    if (!res.ok) return old ?? res;
    const html = await res.clone().text(); await c.put('page', res.clone());
    for (const k of await c.keys()) { const f = new URL(k.url).pathname; if (STAMPED.test(f) && !html.includes(f.split('/').pop())) c.delete(k); }
    return res;
  });
  if (!old) return fresh;
  fresh.catch(() => {}); return Promise.race([fresh.catch(() => old), new Promise(r => setTimeout(() => r(old), 2500))]);
}
const later = async req => { const hit = await caches.match(req), fresh = fetch(req).then(res => keep(req, res)); if (!hit) return fresh; fresh.catch(() => {}); return hit; };
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url); if (req.method !== 'GET' || req.headers.has('range')) return;   // music is streamed
  const own = url.origin === location.origin;
  if (req.mode === 'navigate') { if (own) e.respondWith(page(req)); }
  else if (own && (ART.test(url.pathname) && url.search || STAMPED.test(url.pathname))) e.respondWith(stamped(req, url));
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.host) || own && /\.(png|webmanifest)$/.test(url.pathname)) e.respondWith(later(req));
});
