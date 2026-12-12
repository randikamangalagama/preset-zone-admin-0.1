import type { FirebaseApp } from "firebase/app";
import type { Auth } from "firebase/auth";
import type { Firestore } from "firebase/firestore";

export const app: FirebaseApp | null;
export const auth: Auth | null;
export const db: Firestore | null;
export const firebaseConfigured: boolean;
export const missingFirebaseConfig: string[];
export const firebaseConfigError: string | null;
