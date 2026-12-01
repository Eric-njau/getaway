import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import { auth, googleProvider, appleProvider } from '../firebase';
import {
  AuthorizedClientRecord,
  PortalDirectoryEntry,
  buildAppRecoveryRedirectUrl,
  fetchPortalDirectoryEntry,
  fetchUserTenants,
  getRecoverySendRemainingSeconds,
  markRecoverySendCooldown,
  provisionIsolatedTenantWorkspace,
  resolvePortalSlugFromUrl,
  switchActiveUserTenant,
} from '../services/firestoreTenantService';
import { Tenant, UserRole } from '../types';

function formatAuthError(err: unknown, fallback: string): string {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message : fallback;
  if (code === 'auth/admin-restricted-operation' || msg.includes('auth/admin-restricted-operation')) {
    return 'Sign-in blocked by Firebase Console ("Enable create (sign-up)" is unchecked and this account does not exist in Authentication → Users yet). Re-enable "Enable create (sign-up)" in Firebase Console → Authentication → Settings → User actions (the app allowlist & Firestore rules already block unauthorized users), or add this user first in Authentication → Users.';
  }
  if (code === 'auth/unauthorized-domain' || msg.includes('auth/unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Domain "${host}" is not authorized in Firebase Console (Authentication → Settings → Authorized domains). Add "${host}" there and try again.`;
  }
  if (code === 'auth/operation-not-allowed' || msg.includes('auth/operation-not-allowed')) {
    const projectId = auth.app.options.projectId || 'your Firebase project';
    return `This sign-in provider is not yet enabled in Firebase Console (${projectId} → Authentication → Sign-in method).`;
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'An account already exists with this email using a different sign-in method. Sign in with your original method first.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Password should be at least 6 characters long.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Sign-in popup was blocked by the browser. Please allow popups for this site and try again.';
  }
  return code ? `${msg} (${code})` : msg;
}

export type AccessStatus =
  | 'loading'
  | 'unauthenticated'
  | 'email_unverified'
  | 'unauthorized_or_unpaid'
  | 'portal_mismatch'
  | 'tenant_suspended'
  | 'needs_owner_workspace'
  | 'authorized';

interface FirebaseContextValue {
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  isPlatformOwner: boolean;
  cloudTenants: Tenant[];
  activeTenantId: string | null;
  userRole: UserRole;
  isCloudLoading: boolean;
  authError: string | null;
  requestedPortalSlug: string | null;
  portalMeta: PortalDirectoryEntry | null;
  authorizedClient: AuthorizedClientRecord | null;
  accessStatus: AccessStatus;
  accessReason: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<FirebaseUser | null>;
  signInWithApple: () => Promise<FirebaseUser | null>;
  signInWithEmail: (email: string, password: string) => Promise<FirebaseUser | null>;
  signUpWithEmail: (email: string, password: string, displayName?: string) => Promise<FirebaseUser | null>;
  resetPassword: (email: string) => Promise<boolean>;
  resendVerificationEmail: () => Promise<boolean>;
  reloadFirebaseUser: () => Promise<void>;
  signOutFirebase: () => Promise<void>;
  refreshCloudTenants: () => Promise<Tenant[]>;
  refreshPortalMeta: (slug?: string | null) => Promise<void>;
  selectCloudTenant: (tenantId: string) => Promise<void>;
  createIsolatedWorkspace: (params: {
    firmName: string;
    slug?: string;
    tier?: Tenant['tier'];
    barRegistrationNumber?: string;
    stateJurisdiction?: string;
    customDomain?: string;
    primaryColor?: string;
    accentColor?: string;
  }) => Promise<Tenant>;
}

const FirebaseContext = createContext<FirebaseContextValue | undefined>(undefined);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudTenants, setCloudTenants] = useState<Tenant[]>([]);
  const [activeTenantId, setActiveTenantId] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<UserRole>('Admin');
  const [isCloudLoading, setIsCloudLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [requestedPortalSlug, setRequestedPortalSlug] = useState<string | null>(() =>
    resolvePortalSlugFromUrl()
  );
  const [portalMeta, setPortalMeta] = useState<PortalDirectoryEntry | null>(null);
  const [authorizedClient, setAuthorizedClient] = useState<AuthorizedClientRecord | null>(null);
  const [accessStatus, setAccessStatus] = useState<AccessStatus>('loading');
  const [accessReason, setAccessReason] = useState<string | null>(null);
  const [isPlatformOwner, setIsPlatformOwner] = useState(false);

  const refreshPortalMeta = useCallback(async (slugOverride?: string | null) => {
    const slug = slugOverride !== undefined ? slugOverride : resolvePortalSlugFromUrl();
    setRequestedPortalSlug(slug);
    if (!slug) {
      setPortalMeta(null);
      return;
    }
    const meta = await fetchPortalDirectoryEntry(slug);
    setPortalMeta(meta);
  }, []);

  useEffect(() => {
    void refreshPortalMeta();
  }, [refreshPortalMeta]);

  const loadTenantsForUser = useCallback(
    async (user: FirebaseUser): Promise<Tenant[]> => {
      setIsCloudLoading(true);
      try {
        const currentSlug = resolvePortalSlugFromUrl();
        const res = await fetchUserTenants(user, currentSlug);
        setIsPlatformOwner(res.isOwner);
        setCloudTenants(res.tenants);
        setAuthorizedClient(res.authorizedClient);
        setAccessStatus(res.accessState);
        setAccessReason(res.accessReason || null);

        if (res.profile?.role) {
          setUserRole(res.profile.role);
        }
        if (res.tenants.length > 0) {
          const preferred =
            res.profile?.tenantId && res.tenants.some((t) => t.id === res.profile?.tenantId)
              ? res.profile.tenantId
              : res.tenants[0].id;
          setActiveTenantId(preferred);

          // Lock client URL cleanly to their unique portal slug if at root URL
          const activeT = res.tenants.find((t) => t.id === preferred) || res.tenants[0];
          if (!currentSlug && activeT?.slug && typeof window !== 'undefined' && !res.isOwner) {
            const nextUrl = new URL(window.location.href);
            nextUrl.searchParams.set('portal', activeT.slug);
            window.history.replaceState({}, '', nextUrl.toString());
            setRequestedPortalSlug(activeT.slug);
            void fetchPortalDirectoryEntry(activeT.slug).then(setPortalMeta);
          }
        } else {
          setActiveTenantId(null);
        }
        return res.tenants;
      } finally {
        setIsCloudLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          await loadTenantsForUser(user);
        } catch (err) {
          console.error('Failed loading tenants after auth state change:', err);
          setIsPlatformOwner(false);
          setAccessStatus('unauthorized_or_unpaid');
          setAccessReason('Could not verify portal authorization.');
        }
      } else {
        setIsPlatformOwner(false);
        setCloudTenants([]);
        setActiveTenantId(null);
        setAuthorizedClient(null);
        setAccessStatus('unauthenticated');
        setAccessReason(null);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, [loadTenantsForUser]);

  const signInWithGoogle = async (): Promise<FirebaseUser | null> => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return cred.user;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('auth/popup-closed-by-user') && !msg.includes('auth/cancelled-popup-request')) {
        setAuthError(formatAuthError(err, 'Google authentication could not be completed.'));
      }
      return null;
    }
  };

  const signInWithApple = async (): Promise<FirebaseUser | null> => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, appleProvider);
      return cred.user;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('auth/popup-closed-by-user') && !msg.includes('auth/cancelled-popup-request')) {
        setAuthError(formatAuthError(err, 'Apple authentication could not be completed.'));
      }
      return null;
    }
  };

  const signInWithEmail = async (
    email: string,
    password: string
  ): Promise<FirebaseUser | null> => {
    setAuthError(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      return cred.user;
    } catch (err: unknown) {
      setAuthError(formatAuthError(err, 'Email sign-in failed.'));
      return null;
    }
  };

  const signUpWithEmail = async (
    email: string,
    password: string,
    displayName?: string
  ): Promise<FirebaseUser | null> => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (displayName && displayName.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim() });
      }
      if (!cred.user.emailVerified) {
        try {
          await sendEmailVerification(cred.user);
        } catch (verifyErr) {
          console.warn('Could not send initial verification email:', verifyErr);
        }
      }
      return cred.user;
    } catch (err: unknown) {
      setAuthError(formatAuthError(err, 'Account activation failed.'));
      return null;
    }
  };

  const resetPassword = async (email: string): Promise<boolean> => {
    setAuthError(null);
    const waitSecs = getRecoverySendRemainingSeconds('portal');
    if (waitSecs > 0) {
      setAuthError(`Please wait ${waitSecs}s before requesting another recovery link.`);
      return false;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^@\s/]+@[^@\s/]+\.[^@\s/]+$/.test(cleanEmail)) {
      setAuthError('Enter a valid email address first.');
      return false;
    }

    markRecoverySendCooldown('portal');

    const continueUrl = buildAppRecoveryRedirectUrl({
      portalSlug: requestedPortalSlug,
      vault: 'portal',
    });

    if (continueUrl) {
      try {
        await sendPasswordResetEmail(auth, cleanEmail, {
          url: continueUrl,
          handleCodeInApp: true,
        });
        return true;
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code || '';
        if (code === 'auth/user-not-found') {
          return true;
        }
        if (
          code !== 'auth/unauthorized-continue-uri' &&
          code !== 'auth/invalid-continue-uri' &&
          code !== 'auth/missing-continue-uri'
        ) {
          setAuthError(formatAuthError(err, 'Could not send password reset email.'));
          return false;
        }
      }
    }

    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      return true;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/user-not-found') {
        return true;
      }
      setAuthError(formatAuthError(err, 'Could not send password reset email.'));
      return false;
    }
  };

  const resendVerificationEmail = async (): Promise<boolean> => {
    setAuthError(null);
    if (!auth.currentUser) return false;
    const continueUrl = buildAppRecoveryRedirectUrl({
      portalSlug: requestedPortalSlug,
      vault: 'portal',
    });
    if (continueUrl) {
      try {
        await sendEmailVerification(auth.currentUser, {
          url: continueUrl,
          handleCodeInApp: true,
        });
        return true;
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code || '';
        if (
          code !== 'auth/unauthorized-continue-uri' &&
          code !== 'auth/invalid-continue-uri' &&
          code !== 'auth/missing-continue-uri'
        ) {
          setAuthError(formatAuthError(err, 'Could not resend verification email.'));
          return false;
        }
      }
    }

    try {
      await sendEmailVerification(auth.currentUser);
      return true;
    } catch (err: unknown) {
      setAuthError(formatAuthError(err, 'Could not resend verification email.'));
      return false;
    }
  };

  const reloadFirebaseUser = async (): Promise<void> => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    setFirebaseUser(auth.currentUser);
    await loadTenantsForUser(auth.currentUser);
  };

  const signOutFirebase = async (): Promise<void> => {
    setAuthError(null);
    await signOut(auth);
    setIsPlatformOwner(false);
    setCloudTenants([]);
    setActiveTenantId(null);
    setAuthorizedClient(null);
    setAccessStatus('unauthenticated');
    setAccessReason(null);
  };

  const refreshCloudTenants = async (): Promise<Tenant[]> => {
    if (!firebaseUser) return [];
    return loadTenantsForUser(firebaseUser);
  };

  const selectCloudTenant = async (tenantId: string): Promise<void> => {
    setActiveTenantId(tenantId);
    const chosen = cloudTenants.find((t) => t.id === tenantId);
    if (chosen?.slug && typeof window !== 'undefined') {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('portal', chosen.slug);
      window.history.replaceState({}, '', nextUrl.toString());
      setRequestedPortalSlug(chosen.slug);
      void fetchPortalDirectoryEntry(chosen.slug).then(setPortalMeta);
    }

    if (firebaseUser && chosen) {
      try {
        await switchActiveUserTenant(
          firebaseUser.uid,
          firebaseUser.displayName || firebaseUser.email || 'Admin',
          tenantId,
          userRole
        );
      } catch (err) {
        console.warn('Could not persist active tenant selection:', err);
      }
    }
  };

  const createIsolatedWorkspace = async (params: {
    firmName: string;
    slug?: string;
    tier?: Tenant['tier'];
    barRegistrationNumber?: string;
    stateJurisdiction?: string;
    customDomain?: string;
    primaryColor?: string;
    accentColor?: string;
  }): Promise<Tenant> => {
    if (!firebaseUser) {
      throw new Error('You must sign in before creating a firm workspace.');
    }
    const { tenant } = await provisionIsolatedTenantWorkspace({
      firebaseUser,
      ...params,
    });
    setCloudTenants((prev) => [tenant, ...prev.filter((t) => t.id !== tenant.id)]);
    setActiveTenantId(tenant.id);
    setAccessStatus('authorized');
    return tenant;
  };

  return (
    <FirebaseContext.Provider
      value={{
        firebaseUser,
        authReady,
        isPlatformOwner,
        cloudTenants,
        activeTenantId,
        userRole,
        isCloudLoading,
        authError,
        requestedPortalSlug,
        portalMeta,
        authorizedClient,
        accessStatus,
        accessReason,
        clearAuthError: () => setAuthError(null),
        signInWithGoogle,
        signInWithApple,
        signInWithEmail,
        signUpWithEmail,
        resetPassword,
        resendVerificationEmail,
        reloadFirebaseUser,
        signOutFirebase,
        refreshCloudTenants,
        refreshPortalMeta,
        selectCloudTenant,
        createIsolatedWorkspace,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside a FirebaseProvider.');
  }
  return ctx;
}
