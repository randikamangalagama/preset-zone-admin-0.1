import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const requiredConfig = {
  VITE_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY,
  VITE_FIREBASE_AUTH_DOMAIN: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  VITE_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  VITE_FIREBASE_APP_ID: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const missingFirebaseConfig = Object.entries(requiredConfig)
  .filter(([, value]) => !value?.trim())
  .map(([key]) => key);

let app = null;
let auth = null;
let db = null;
let firebaseConfigError = null;

if (missingFirebaseConfig.length === 0) {
  try {
    app = getApps().length ? getApp() : initializeApp({
      apiKey: requiredConfig.VITE_FIREBASE_API_KEY,
      authDomain: requiredConfig.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: requiredConfig.VITE_FIREBASE_PROJECT_ID,
      appId: requiredConfig.VITE_FIREBASE_APP_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || undefined,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || undefined,
    });
    auth = getAuth(app);
    db = getFirestore(app);
  } catch {
    firebaseConfigError = "Firebase could not initialize. Check your Firebase web app configuration and restart the app.";
  }
}

export const firebaseConfigured = auth !== null && db !== null;
export { app, auth, db, firebaseConfigError };
