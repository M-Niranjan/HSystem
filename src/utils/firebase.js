import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
  apiKey: import.meta.env?.VITE_FIREBASE_API_KEY || "AIzaSyBaLdI4S9iT40GbKtD72pHrPsLiu8JW9bc",
  authDomain: import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN || "hospital-management-syst-659b8.firebaseapp.com",
  projectId: import.meta.env?.VITE_FIREBASE_PROJECT_ID || "hospital-management-syst-659b8",
  storageBucket: import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET || "hospital-management-syst-659b8.firebasestorage.app",
  messagingSenderId: import.meta.env?.VITE_FIREBASE_MESSAGING_SENDER_ID || "968134266632",
  appId: import.meta.env?.VITE_FIREBASE_APP_ID || "1:968134266632:web:276f11f052036093e4a6bd",
  measurementId: import.meta.env?.VITE_FIREBASE_MEASUREMENT_ID || "G-EM3ZFNE6GD"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Initialize Analytics safely
export let analytics = null;
if (typeof window !== 'undefined') {
  isSupported().then(supported => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  }).catch(() => {});
}

export default app;

