/* 서울중앙지점 앱 · 알림 받기 (앱이 닫혀 있어도, 켜져 있어도 톡톡 알림) v2 */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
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
