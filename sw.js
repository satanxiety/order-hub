/* Order Hub service worker · v58 (08.12.2026)
   Ağ öncelikli: her istek önce ağdan; ağ yoksa son başarılı kopya döner.
   Yalnız bu sitenin GET istekleri (sayfa, görseller, json) önbelleğe girer.
   Sunucu (script.google.com), Etsy görselleri ve başka siteler hiç önbelleğe alınmaz.
   Kaldırmak için adrese ?nosw ekle (sayfa kaydı siler) ya da KABUK sürümünü artır. */
var KABUK = 'oh-kabuk-v1';
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('oh-kabuk-') === 0 && k !== KABUK; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  if (/[?&]nosw\b/.test(u.search)) return;
  if (/\/sw\.js$/.test(u.pathname)) return;
  var sayfa = r.mode === 'navigate';
  if (!sayfa && !/\.(png|jpe?g|webp|gif|svg|ico|json|webmanifest|txt)$/i.test(u.pathname)) return;
  e.respondWith(fetch(r).then(function (y) {
    if (y && y.ok && y.type === 'basic') {
      var kopya = y.clone();
      caches.open(KABUK).then(function (c) { return c.put(sayfa ? u.origin + u.pathname : r, kopya); }).catch(function () {});
    }
    return y;
  }).catch(function () {
    return caches.open(KABUK).then(function (c) { return c.match(sayfa ? u.origin + u.pathname : r); }).then(function (m) {
      if (m) return m;
      if (sayfa) return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Order Hub</title><body style="font:16px system-ui;padding:32px;max-width:520px;margin:auto"><h2>Bağlantı yok</h2><p>Order Hub açılamadı. İnternet gelince sayfayı yenile.</p></body>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      return Response.error();
    });
  }));
});
