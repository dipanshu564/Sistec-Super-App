import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getMessaging, isSupported } from 'firebase/messaging';

// Dynamic default configuration or environment configuration fallback
const firebaseConfig = {
  apiKey: "AIzaSyFakeKeyPlaceholderForResilienceOnly",
  authDomain: "sistec-portal-academic.firebaseapp.com",
  projectId: "sistec-portal-academic",
  storageBucket: "sistec-portal-academic.appspot.com",
  messagingSenderId: "338944521098",
  appId: "1:338944521098:web:7c95e1e1a5a8f0cb642bd1"
};

let app;
try {
  // Gracefully initialize or reuse the existing app
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
} catch (error) {
  console.warn("Firebase initialization skipped or failed, using modular fallback mechanism:", error);
}

export const db = app ? getFirestore(app) : null;
export const auth = app ? getAuth(app) : null;

// Messaging helper initialized asynchronously to bypass iframe compatibility constraints
export const getSafeMessaging = async () => {
  if (typeof window !== 'undefined') {
    try {
      const supported = await isSupported();
      if (supported && app) {
        return getMessaging(app);
      }
    } catch (e) {
      console.warn("FCM messaging is not supported in this iframe / sandbox context:", e);
    }
  }
  return null;
};
