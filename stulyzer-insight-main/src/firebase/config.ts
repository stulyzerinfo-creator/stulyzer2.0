import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAdY4qXpFK5p-8MvvSRtxXAW-QR7sC_rbo",
  authDomain: "stulyzer-44653.firebaseapp.com",
  projectId: "stulyzer-44653",
  storageBucket: "stulyzer-44653.firebasestorage.app",
  messagingSenderId: "980874554834",
  appId: "1:980874554834:web:ef61930695d5bc72176c0b",
  measurementId: "G-43KG1T0J37"
};

export const isFirebaseConfigured = (): boolean => {
  return firebaseConfig.apiKey !== "YOUR_API_KEY_HERE" && firebaseConfig.projectId !== "YOUR_PROJECT_ID_HERE";
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApps()[0];

export const auth = getAuth(app);
export const db = getFirestore(app);
export let analytics: unknown | null = null;
if (typeof window !== 'undefined') {
  (async () => {
    try {
      const { getAnalytics } = await import('firebase/analytics');
      analytics = getAnalytics(app);
    } catch {
      analytics = null;
    }
  })();
}

export { firebaseConfig };
export default app;
