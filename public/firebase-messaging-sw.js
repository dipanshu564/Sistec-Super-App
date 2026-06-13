// Firebase Cloud Messaging background service worker script
importScripts('https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js');

// Standard credentials fallback
const firebaseConfig = {
  apiKey: "AIzaSyFakeKeyPlaceholderForResilienceOnly",
  authDomain: "sistec-portal-academic.firebaseapp.com",
  projectId: "sistec-portal-academic",
  storageBucket: "sistec-portal-academic.appspot.com",
  messagingSenderId: "338944521098",
  appId: "1:338944521098:web:7c95e1e1a5a8f0cb642bd1"
};

try {
  firebase.initializeApp(firebaseConfig);
  const messaging = firebase.messaging();

  // Background message handler
  messaging.onBackgroundMessage((payload) => {
    console.log('[firebase-messaging-sw.js] Received offline/background push notification payload: ', payload);
    
    const notificationTitle = payload.notification?.title || payload.data?.title || 'SISTEC Real-Time Alert';
    const notificationOptions = {
      body: payload.notification?.body || payload.data?.body || 'New Academic Event update registered.',
      icon: '/icon-192.png',
      badge: '/badge.png',
      tag: payload.data?.tag || 'sistec-notif',
      data: payload.data
    };

    return self.registration.showNotification(notificationTitle, notificationOptions);
  });
} catch (err) {
  console.warn('[firebase-messaging-sw.js] Background messaging init skipped:', err);
}
