/* Background notifications for Fancy A Burn. Keep this file at the site root. */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyCCigKMBkAiNU1XbQwfghc_ZX5MbO075HI',
  authDomain: 'fancyaburn.firebaseapp.com',
  databaseURL: 'https://fancyaburn-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'fancyaburn',
  storageBucket: 'fancyaburn.firebasestorage.app',
  messagingSenderId: '1060184140719',
  appId: '1:1060184140719:web:b5272b0a690cdc71cd1d5a'
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage(payload => {
  const data = payload?.data || {};
  const title = data.title || '有人加入吸煙室';
  const body = data.body || '有人加入了此刻的休息。';
  self.registration.showNotification(title, {
    body,
    icon: './favicon.svg',
    badge: './favicon.svg',
    tag: 'fancy-a-burn-room-join',
    data: { url: data.url || './' }
  });
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = event.notification.data?.url || './';
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const existing = list.find(client => 'focus' in client);
    if (existing) {
      if ('navigate' in existing) existing.navigate(target);
      return existing.focus();
    }
    return clients.openWindow(target);
  }));
});
