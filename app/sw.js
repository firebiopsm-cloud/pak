/* 서울중앙지점 앱 · 알림 받기 (앱이 닫혀 있어도 톡톡 알림) */
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
firebase.initializeApp({ apiKey: 'AIzaSyDyQ82rG9OBapAN0TROpKlVV4_SI4fQFJE', authDomain: 'seoul-jungang-branch-app.firebaseapp.com', projectId: 'seoul-jungang-branch-app', messagingSenderId: '972452082716', appId: '1:972452082716:web:7e196c88838af7ee0a1bd9' });
firebase.messaging();
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
