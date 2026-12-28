/* 서울중앙지점 앱 · 알림 받기 + 앱 화면 저장(빠른 열기) v5 · 카톡 「공유」로 받은 사진·PDF → 톡톡이 */
self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'POST') return;
  var u = new URL(req.url);
  if (u.origin !== self.location.origin || !/\/pak\/app\/(index\.html)?$/.test(u.pathname) || !u.searchParams.get('share')) return;
  e.respondWith(req.formData().then(function (fd) {
    var fs = fd.getAll('f').filter(function (x) { return x && x.size; }).slice(0, 10);
    return caches.delete('share-v1').then(function () { return caches.open('share-v1'); }).then(function (c) {
      var meta = { files: [], text: String(fd.get('text') || ''), title: String(fd.get('title') || ''), url: String(fd.get('url') || ''), at: Date.now() };
      return Promise.all(fs.map(function (f, i) { meta.files.push({ n: f.name || ('file' + i), t: f.type || '' }); return c.put('__share/' + i, new Response(f, { headers: { 'content-type': f.type || 'application/octet-stream' } })); }))
        .then(function () { return c.put('__share/meta', new Response(JSON.stringify(meta), { headers: { 'content-type': 'application/json' } })); });
    }).then(function () { return Response.redirect('index.html?share=1', 303); });
  }).catch(function () { return Response.redirect('index.html?share=1', 303); }));
});
var SHELL = 'shell-v1', LIB = 'lib-v1';
var PRE = ['main.html', 'index.html', 'icon-192.png', 'favicon.png', 'manifest.webmanifest'];
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL).then(function (c) { return Promise.all(PRE.map(function (u) { return c.add(new Request(u, { cache: 'no-cache' })).catch(function () { }); })); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== SHELL && k !== LIB && k !== 'share-v1'; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
/* 앱 화면(main.html 등): 저장된 것 바로 보여주고, 뒤에서 새 것 받아 저장 → 다음에 열 때 반영 (새 버전 띠도 그대로 떠요) */
self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'GET') return;
  var u = new URL(req.url);
  if (u.hostname === 'www.gstatic.com' && u.pathname.indexOf('/firebasejs/') === 0) {   // 버전 고정 라이브러리: 저장본 우선
    e.respondWith(caches.open(LIB).then(function (c) { return c.match(req).then(function (hit) { return hit || fetch(req).then(function (r) { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }); }); }));
    return;
  }
  if (u.origin !== self.location.origin || u.pathname.indexOf('/pak/app/') !== 0) return;
  var name = u.pathname.split('/').pop() || 'index.html';
  if (name === 'ver.txt' || name === 'sw.js') return;                                  // 버전 확인은 항상 서버
  if (!/^(main\.html|index\.html|manifest[\w-]*\.webmanifest|[\w-]+\.(png|jpg))$/.test(name)) return;
  var key = new Request(u.origin + u.pathname);                                          // 주소 뒤 ?k=… 는 빼고 저장
  e.respondWith(caches.open(SHELL).then(function (c) {
    return c.match(key).then(function (hit) {
      var net = fetch(req.url.split('?')[0], { cache: 'no-cache' }).then(function (r) { if (r.ok) c.put(key, r.clone()); return r; });
      /* v4: 앱 화면(main·index)은 새 것 먼저 (4초 안에 안 오면 저장본) → 새로고침 한 번이면 최신 */
      /* v6: 사진 공유로 열 때는 저장본을 바로 (새 것은 뒤에서 받아 다음에) */
      if (hit && u.searchParams.get('share')) { e.waitUntil(net.catch(function () { })); return hit; }
      if (hit && /^(main|index)\.html$/.test(name)) {
        return Promise.race([net.then(function (r) { return r.ok ? r : hit; }), new Promise(function (ok) { setTimeout(function () { ok(hit); }, 4000); })]).catch(function () { return hit; });
      }
      if (hit) { e.waitUntil(net.catch(function () { })); return hit; }
      return net.catch(function () { return fetch(req); });
    });
  }));
});
self.addEventListener('push', function (e) {
  var p = {}; try { p = e.data ? e.data.json() : {}; } catch (x) { try { p = { notification: { title: '서울중앙지점', body: e.data.text() } }; } catch (y) { } }
  var n = p.notification || {}, d = p.data || {}, link = (p.fcmOptions && p.fcmOptions.link) || d.link || './index.html';
  var title = n.title || d.title || '💬 톡톡', body = n.body || d.body || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cl) {
    var focused = cl.some(function (c) { return c.focused && c.visibilityState === 'visible'; });
    if (focused && d.test !== '1') return;   // 지금 앱을 보고 있으면 알림 대신 화면에 바로 떠요
    return self.registration.showNotification(title, { body: body, icon: n.icon || 'icon-192.png', badge: 'favicon.png', tag: n.tag || 'talk', renotify: true, data: { link: link } });
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var link = (e.notification.data && e.notification.data.link) || './index.html';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cl) {
    for (var i = 0; i < cl.length; i++) { if (cl[i].url.indexOf('/pak/app/') >= 0 && 'focus' in cl[i]) return cl[i].focus(); }
    return self.clients.openWindow(link);
  }));
});
