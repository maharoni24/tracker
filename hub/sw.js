/* Command Center alerts: shows the notifications the key keeper sends, and opens the right screen when tapped. */
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'Command Center', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Command Center', {
    body: d.body || '', tag: d.tag || undefined, renotify: !!d.tag, icon: '/hub/cc-192.png', badge: '/hub/cc-192.png',
    data: { url: d.url || '/hub/' }
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || '/hub/';
  var external = /^https?:\/\//.test(url) && url.indexOf(self.location.origin) !== 0;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    if (!external) {
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (c.url.indexOf('/hub') >= 0) { c.postMessage({ cc: 'go', hash: (url.split('#')[1] || '') }); return c.focus(); }
      }
    }
    return self.clients.openWindow(url);
  }));
});

/* Offline: keep the app itself, its fonts and icons on this device so the Command Center opens without a connection.
   The page is always fetched fresh first; the saved copy is only used when there's no connection. */
var SHELL = 'cc-shell-v2';
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== SHELL; }).map(function (k) { return caches.delete(k); })); })); });
self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'GET') return;
  var u = new URL(req.url);
  if (req.mode === 'navigate' && u.origin === self.location.origin && u.pathname.indexOf('/hub') === 0) {
    // always ask the network for a fresh page (no stale browser copy); Safari won't show a redirected answer from here, so rebuild it
    e.respondWith(fetch(u.href, { cache: 'no-store', credentials: 'include' }).then(function (r) {
      if (r && r.ok) { var c = r.clone(); caches.open(SHELL).then(function (ca) { ca.put('/hub/', c); }); }
      return r.redirected ? r.text().then(function (t) { return new Response(t, { status: r.status, headers: { 'Content-Type': 'text/html; charset=utf-8' } }); }) : r; })
      .catch(function () { return caches.match('/hub/').then(function (h) { return h || new Response('<h1>Offline</h1><p>Open the Command Center once while online so it can work offline.</p>', { headers: { 'Content-Type': 'text/html' } }); }); }));
    return;
  }
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) || (u.origin === self.location.origin && /^\/hub\/.+\.(png|webmanifest)$/.test(u.pathname))) {
    e.respondWith(caches.match(req).then(function (h) { return h || fetch(req).then(function (r) { if (r && (r.ok || r.type === 'opaque')) { var c = r.clone(); caches.open(SHELL).then(function (ca) { ca.put(req, c); }); } return r; }); }));
  }
});
