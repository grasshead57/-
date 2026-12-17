/* 같이 도쿄: keeps the page and its fonts on the phone so it still opens without signal.
   같이 일본 lives in the japan/ folder of the same site and has its own worker, so this one leaves that folder alone. */
const V = 'tokyo-v1';
const SCOPE = new URL(self.registration.scope).pathname;
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tokyo-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const late = (p, ms) => new Promise((ok, no) => { const t = setTimeout(no, ms); p.then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin && u.pathname.slice(SCOPE.length).includes('/')) return;
  if (r.mode === 'navigate') {
    /* newest page when online; the saved one after 4 s without an answer or when offline */
    const net = fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(ca => ca.put('./index.html', c)); } return res; });
    e.respondWith(late(net, 4000).catch(() => caches.match('./index.html').then(hit => hit || net)));
    return;
  }
  const same = u.origin === location.origin;
  const ext = u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com' || (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/'));
  if (!same && !ext) return;
  e.respondWith(caches.match(r).then(hit => {
    const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(V).then(ca => ca.put(r, c)); } return res; }).catch(() => hit || Response.error());
    return hit || net;
  }));
});
