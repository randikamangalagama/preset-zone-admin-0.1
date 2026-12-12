import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  browserLocalPersistence,
  onIdTokenChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { FirebaseError } from "firebase/app";
import { auth, firebaseConfigError } from "@/config/firebase.js";

interface AuthState {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

function authErrorMessage(error: unknown): string {
  if (!(error instanceof FirebaseError)) return error instanceof Error ? error.message : "Sign-in failed. Please try again.";
  switch (error.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-email":
      return "The email or password is incorrect.";
    case "auth/too-many-requests":
      return "Too many sign-in attempts. Please wait a few minutes and try again.";
    case "auth/network-request-failed":
      return "Could not reach Firebase. Check your connection and try again.";
    case "auth/user-disabled":
      return "This account has been disabled. Contact your administrator.";
    case "auth/operation-not-allowed":
      return "Email/password sign-in is not enabled in your Firebase project.";
    case "auth/unauthorized-domain":
      return "Add this app's domain to Firebase Authentication's authorized domains.";
    case "auth/invalid-api-key":
    case "auth/api-key-not-valid.-please-pass-a-valid-api-key.":
      return "The Firebase API key is invalid. Check the web app configuration.";
    default:
      return "Firebase could not complete sign-in. Check your project configuration and try again.";
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(auth !== null);
  const [error, setError] = useState<string | null>(firebaseConfigError);

  useEffect(() => {
    if (!auth) return;
    let active = true;
    const unsubscribe = onIdTokenChanged(
      auth,
      (nextUser) => {
        if (!active) return;
        setUser(nextUser);
        setIsAdmin(Boolean(nextUser));
        setLoading(false);
      },
      (cause) => {
        if (!active) return;
        setUser(null);
        setIsAdmin(false);
        setLoading(false);
        setError(authErrorMessage(cause));
      },
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function login(email: string, password: string) {
    setError(null);
    try {
      if (!auth) throw new Error("Connect your Firebase project before signing in.");
      await setPersistence(auth, browserLocalPersistence);
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (cause) {
      const message = authErrorMessage(cause);
      setError(message);
      throw new Error(message);
    }
  }

  async function logout() {
    setError(null);
    try {
      if (auth) await signOut(auth);
      setUser(null);
      setIsAdmin(false);
    } catch (cause) {
      const message = authErrorMessage(cause);
      setError(message);
      throw new Error(message);
    }
  }

  return <AuthContext.Provider value={{ user, loading, isAdmin, error, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
