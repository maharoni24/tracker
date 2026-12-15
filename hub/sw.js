/* Command Center alerts: shows the notifications the key keeper sends, and opens the right screen when tapped. */
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'Command Center', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Command Center', {
    body: d.body || '', tag: d.tag || undefined, renotify: !!d.tag, icon: '/app/icon-192.png', badge: '/app/icon-192.png',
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
