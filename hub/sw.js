/* Command Center alerts: shows the notifications the key keeper sends, and opens the right screen when tapped. */
self.addEventListener('install', function (e) { self.skipWaiting(); });
function unent(t){return String(t).replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&#x27;/g,"'").replace(/&nbsp;/g,' ');}
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'Command Center', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Command Center', {
    body: unent(d.body || ''), tag: d.tag || undefined, renotify: !!d.tag, icon: '/hub/cc-192.png', badge: '/hub/cc-192.png',
    data: { url: d.url || '/hub/', tag: d.tag || '' }
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || '/hub/';
  // a single new email: open that exact email (with a quick Delete bar), not just the inbox
  var tg = (e.notification.data && e.notification.data.tag) || '', mid = /^mail-[0-9a-f]{8,}$/i.test(tg) ? tg.slice(5) : '';
  if (mid) url = '/hub/?mail=' + mid + '#inbox';
  var external = /^https?:\/\//.test(url) && url.indexOf(self.location.origin) !== 0;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    if (!external) {
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (c.url.indexOf('/hub') >= 0) { c.postMessage({ cc: 'go', hash: (url.split('#')[1] || ''), mail: mid }); return c.focus(); }
      }
    }
    return self.clients.openWindow(url);
  }));
});

/* Offline: keep the app itself, its fonts and icons on this device so the Command Center opens without a connection.
   The page is checked for updates first; the saved copy is used when the network is slow (2.5 s) or gone. */
var SHELL = 'cc-shell-v6';
// A new version of this helper clears old saved copies and reloads any open Command Center once, so it never stays on an old copy.
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { var old = ks.filter(function (k) { return k !== SHELL && /^cc-shell/.test(k); }); return Promise.all(old.map(function (k) { return caches.delete(k); })).then(function () { return old.length; }); })
    .then(function (hadOld) { return self.clients.claim().then(function () { if (!hadOld) return; return self.clients.matchAll({ type: 'window' }).then(function (cs) { cs.forEach(function (c) { if (c.url.indexOf('/hub') >= 0 && c.navigate) { try { c.navigate(c.url); } catch (x) {} } }); }); }); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'GET') return;
  var u = new URL(req.url);
  if (req.mode === 'navigate' && u.origin === self.location.origin && u.pathname.indexOf('/hub') === 0) {
    // Fast start: ask the network (a quick "has it changed?" check), but if it hasn't answered in 8 seconds,
    // open the copy saved on this phone right away. The fresh copy is still saved for next time.
    var net = fetch(u.href, { cache: 'no-cache', credentials: 'include' }).then(function (r) {
      if (r && r.ok) { var c = r.clone(); caches.open(SHELL).then(function (ca) { ca.put('/hub/', c); }); }
      return r.redirected ? r.text().then(function (t) { return new Response(t, { status: r.status, headers: { 'Content-Type': 'text/html; charset=utf-8' } }); }) : r;
    });
    var saved = caches.match('/hub/'), usedSaved = false;
    var timer = new Promise(function (res) { setTimeout(res, 8000); }).then(function () { return saved.then(function (h) { if (h) usedSaved = true; return h; }); });
    // if the saved copy was shown, compare it with the fresh one; when they differ, tell the page so it can reload into the new version
    e.waitUntil(Promise.all([net, saved]).then(function (rs) { var n = rs[0], o = rs[1]; if (!usedSaved || !n || !o) return;
      return Promise.all([n.clone().text(), o.text()]).then(function (t) { if (t[0] === t[1]) return;
        return self.clients.matchAll({ type: 'window' }).then(function (cs) { cs.forEach(function (c) { if (c.url.indexOf('/hub') >= 0) c.postMessage({ cc: 'update' }); }); }); }); }).catch(function () {}));
    e.respondWith(Promise.race([net.catch(function () { return saved; }), timer.then(function (h) { return h || net; })]).then(function (r) {
      return r || net.catch(function () { return new Response('<h1>Offline</h1><p>Open the Command Center once while online so it can work offline.</p>', { headers: { 'Content-Type': 'text/html' } }); });
    }));
    e.waitUntil(net.catch(function () {}));
    return;
  }
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) || (u.origin === self.location.origin && /^\/hub\/.+\.(png|webmanifest)$/.test(u.pathname))) {
    e.respondWith(caches.match(req).then(function (h) { return h || fetch(req).then(function (r) { if (r && (r.ok || r.type === 'opaque')) { var c = r.clone(); caches.open(SHELL).then(function (ca) { ca.put(req, c); }); } return r; }); }));
  }
});
