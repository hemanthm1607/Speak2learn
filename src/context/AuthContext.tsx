import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { AuthenticatedAccountProfile } from '../types';
import { auth, googleProvider, isFirebaseConfigured } from '../services/firebase';

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  account: AuthenticatedAccountProfile | null;
  isDemoMode: boolean;
  isFirebaseConfigured: boolean;
  authBusy: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  getIdToken: (forceRefresh?: boolean) => Promise<string | null>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function toAccountProfile(user: User | null): AuthenticatedAccountProfile | null {
  if (!user) return null;
  return {
    uid: user.uid,
    email: user.email || '',
    displayName: user.displayName || user.email?.split('@')[0] || 'Learner',
    photoURL: user.photoURL || null,
    emailVerified: Boolean(user.emailVerified),
  };
}

function formatAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in was cancelled before completing. Click "Continue with Google" whenever you are ready.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups for Speak2Learn and try again.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window is already open. Please finish signing in there.';
    case 'auth/network-request-failed':
      return 'Network connection error during sign-in. Please check your internet connection and retry.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Google Sign-In in Firebase yet. You can use Explore Prototype (Demo Mode) below to inspect the app immediately.';
    default:
      return err instanceof Error && err.message
        ? err.message
        : 'Unable to sign in with Google right now. Please try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthReady(true);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (user) {
        setIsDemoMode(false);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const enterDemoMode = useCallback(() => {
    setAuthError(null);
    setIsDemoMode(true);
  }, []);

  const exitDemoMode = useCallback(() => {
    setIsDemoMode(false);
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    if (!isFirebaseConfigured || !auth) {
      setAuthError(
        'Key not set: Firebase authentication is not configured in this environment. Use Explore Prototype (Demo Mode) below to evaluate the app.'
      );
      return false;
    }
    setAuthBusy(true);
    setAuthError(null);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      setFirebaseUser(credential.user);
      setIsDemoMode(false);
      return true;
    } catch (err) {
      setAuthError(formatAuthError(err));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutUser = useCallback(async (): Promise<void> => {
    if (isDemoMode && !firebaseUser) {
      setIsDemoMode(false);
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    try {
      if (auth && firebaseUser) {
        await signOut(auth);
      }
      setFirebaseUser(null);
      setIsDemoMode(false);
      // Clear any legacy local browser storage so shared browsers never leak prior account data
      try {
        localStorage.removeItem('speak2learn_app_state_v2');
        localStorage.removeItem('speak2learn_app_state_v1');
        localStorage.removeItem('speak2learn_ui_lang');
      } catch {
        // Ignore storage restrictions
      }
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }, [firebaseUser, isDemoMode]);

  const getIdToken = useCallback(
    async (forceRefresh = false): Promise<string | null> => {
      if (!auth) return null;
      const current = auth.currentUser ?? firebaseUser;
      if (!current) return null;
      try {
        return await current.getIdToken(forceRefresh);
      } catch {
        return null;
      }
    },
    [firebaseUser]
  );

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        account: toAccountProfile(firebaseUser),
        isDemoMode,
        isFirebaseConfigured,
        authBusy,
        authError,
        signInWithGoogle,
        signOutUser,
        enterDemoMode,
        exitDemoMode,
        getIdToken,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
