/* Tryb offline dla GT3 RS Deutsch A1.
   Jest internet: pobiera najnowszą wersję strony i odkłada jej kopię.
   Brak internetu (lub brak odpowiedzi przez 4 s): otwiera zapisaną kopię.
   Postępu nauki ten plik nie dotyka. */
var PREFIX = 'gt3-a1-';
var CACHE = PREFIX + 'v2';
var PAGE = './';
var ICON = 'apple-touch-icon.png';

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll([PAGE, ICON].map(function (u) { return new Request(u, { cache: 'reload' }); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k.indexOf(PREFIX) === 0 && k !== CACHE;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var root = new URL(PAGE, self.registration.scope).pathname;

  if (url.origin === self.location.origin && url.pathname === root + ICON) {
    e.respondWith(caches.match(ICON).then(function (r) { return r || fetch(req); }));
    return;
  }
  if (req.mode !== 'navigate') return;
  if (url.pathname !== root && url.pathname !== root + 'index.html') return;

  var fresh = fetch(PAGE, { cache: 'no-cache' }).then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    var copy = r.clone();
    return caches.open(CACHE).then(function (c) { return c.put(PAGE, copy); })
      .catch(function () {}).then(function () { return r; });
  });
  e.waitUntil(fresh.catch(function () {}));

  e.respondWith(caches.match(PAGE).then(function (saved) {
    if (!saved) return fresh;
    var timeout = new Promise(function (ok) { setTimeout(function () { ok(saved.clone()); }, 4000); });
    return Promise.race([fresh.catch(function () { return saved.clone(); }), timeout]);
  }));
});
