import React, { useState } from 'react';
import {
  Building2,
  ShieldCheck,
  AlertCircle,
  LogOut,
  Plus,
  Loader2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User as UserIcon,
  CheckCircle2,
  ShieldAlert,
  RefreshCw,
  ArrowLeft,
  Link2,
  Send,
  KeyRound,
} from 'lucide-react';
import { Tenant, User } from '../types';
import { useFirebase } from '../context/FirebaseContext';
import {
  confirmPortalPasswordReset,
  extractFirebaseRecoveryParams,
  verifyPortalRecoveryCode,
} from '../services/firestoreTenantService';
import {
  getLoginLockoutStatus,
  recordFailedLoginAttempt,
  resetLoginAttempts,
  type LoginLockoutStatus,
} from '../services/loginRateLimiter';

interface TenantAuthViewProps {
  tenant: Tenant;
  onLoginSuccess: (user: User) => void;
  onSelectOtherTenant?: (tenantSlug: string) => void;
  availableTenants?: Tenant[];
}

const GoogleLogo: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.04 21.15 7.2 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.03 14.02c-.25-.73-.39-1.51-.39-2.32 0-.81.14-1.59.39-2.32V6.24H1.03C.37 7.55 0 9.03 0 11.7c0 2.67.37 4.15 1.03 5.46l4-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.2 0 3.04 2.85 1.03 7.24l4 3.14C6.01 7.44 8.76 4.75 12 4.75Z"
    />
  </svg>
);

const AppleLogo: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
  </svg>
);

export const TenantAuthView: React.FC<TenantAuthViewProps> = ({
  tenant,
  onLoginSuccess,
}) => {
  const {
    firebaseUser,
    isPlatformOwner,
    cloudTenants,
    isCloudLoading,
    authError,
    requestedPortalSlug,
    portalMeta,
    accessStatus,
    accessReason,
    clearAuthError,
    signInWithGoogle,
    signInWithApple,
    signInWithEmail,
    signUpWithEmail,
    resetPassword,
    resendVerificationEmail,
    reloadFirebaseUser,
    signOutFirebase,
    createIsolatedWorkspace,
  } = useFirebase();

  const [authMethodLoading, setAuthMethodLoading] = useState<'google' | 'apple' | 'email' | null>(null);
  const [emailMode, setEmailMode] = useState<'signin' | 'signup' | 'forgot' | 'recover'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [checkingVerify, setCheckingVerify] = useState(false);

  const [recoveryInput, setRecoveryInput] = useState('');
  const [verifiedOobCode, setVerifiedOobCode] = useState<string | null>(null);
  const [verifiedRecoveryEmail, setVerifiedRecoveryEmail] = useState('');
  const [newRecoveryPassword, setNewRecoveryPassword] = useState('');
  const [confirmRecoveryPassword, setConfirmRecoveryPassword] = useState('');
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  const [portalLockout, setPortalLockout] = useState<LoginLockoutStatus>(() =>
    getLoginLockoutStatus('portal')
  );
  const [recoveryLockout, setRecoveryLockout] = useState<LoginLockoutStatus>(() =>
    getLoginLockoutStatus('recovery')
  );

  const [firmName, setFirmName] = useState(isPlatformOwner ? 'VANO-LAW LLP' : '');
  const [jurisdiction, setJurisdiction] = useState('General Practice');
  const [barNumber, setBarNumber] = useState('');
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [isCreatingWorkspace, setIsCreatingWorkspace] = useState(false);

  React.useEffect(() => {
    if (!portalLockout.isLocked) return;
    const timer = window.setInterval(() => {
      setPortalLockout(getLoginLockoutStatus('portal'));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [portalLockout.isLocked]);

  React.useEffect(() => {
    if (!recoveryLockout.isLocked) return;
    const timer = window.setInterval(() => {
      setRecoveryLockout(getLoginLockoutStatus('recovery'));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recoveryLockout.isLocked]);

  React.useEffect(() => {
    if (isPlatformOwner && !firmName) {
      setFirmName('VANO-LAW LLP');
    }
  }, [isPlatformOwner, firmName]);

  const displayFirmName = portalMeta?.firmName || tenant.firmName;
  const primaryColor = portalMeta?.primaryColor || tenant.branding.primaryColor || '#0038B8';
  const secondaryColor = portalMeta?.secondaryColor || tenant.branding.secondaryColor || '#0A256B';
  const allowedProviders = portalMeta?.allowedProviders?.length
    ? portalMeta.allowedProviders
    : (['google', 'apple', 'email'] as const);

  const allowGoogle = allowedProviders.includes('google');
  const allowApple = allowedProviders.includes('apple');
  const allowEmail = allowedProviders.includes('email');

  const notifySuccessIfExistingTenant = (user: { uid: string; displayName: string | null; email: string | null }) => {
    if (cloudTenants.length > 0 && accessStatus === 'authorized') {
      onLoginSuccess({
        id: user.uid,
        tenantId: cloudTenants[0].id,
        name: user.displayName || user.email?.split('@')[0] || 'Counsel',
        email: user.email || '',
        role: 'Admin',
        isActive: true,
      });
    }
  };

  const handleGoogleSignIn = async () => {
    const status = getLoginLockoutStatus('portal');
    setPortalLockout(status);
    if (status.isLocked) return;

    clearAuthError();
    setInfoMessage(null);
    setAuthMethodLoading('google');
    try {
      const user = await signInWithGoogle();
      if (user) {
        resetLoginAttempts('portal');
        setPortalLockout(getLoginLockoutStatus('portal'));
        notifySuccessIfExistingTenant(user);
      }
    } finally {
      setAuthMethodLoading(null);
    }
  };

  const handleAppleSignIn = async () => {
    const status = getLoginLockoutStatus('portal');
    setPortalLockout(status);
    if (status.isLocked) return;

    clearAuthError();
    setInfoMessage(null);
    setAuthMethodLoading('apple');
    try {
      const user = await signInWithApple();
      if (user) {
        resetLoginAttempts('portal');
        setPortalLockout(getLoginLockoutStatus('portal'));
        notifySuccessIfExistingTenant(user);
      }
    } finally {
      setAuthMethodLoading(null);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentStatus = getLoginLockoutStatus('portal');
    setPortalLockout(currentStatus);
    if (currentStatus.isLocked) {
      return;
    }

    clearAuthError();
    setInfoMessage(null);
    if (!email.trim() || !password) return;

    setAuthMethodLoading('email');
    try {
      const user =
        emailMode === 'signin'
          ? await signInWithEmail(email, password)
          : await signUpWithEmail(email, password, fullName);
      if (user) {
        resetLoginAttempts('portal');
        setPortalLockout(getLoginLockoutStatus('portal'));
        notifySuccessIfExistingTenant(user);
      } else {
        const nextStatus = recordFailedLoginAttempt('portal');
        setPortalLockout(nextStatus);
      }
    } finally {
      setAuthMethodLoading(null);
    }
  };

  const handleOpenForgot = () => {
    clearAuthError();
    setInfoMessage(null);
    setRecoveryError(null);
    setEmailMode('forgot');
  };

  const handleSendPortalRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setInfoMessage(null);
    setRecoveryError(null);
    if (!email.trim()) {
      setRecoveryError('Enter your authorized email address first.');
      return;
    }
    setRecoveryLoading(true);
    try {
      const sent = await resetPassword(email);
      if (sent) {
        setInfoMessage(
          `If an authorized account exists for ${email.trim()}, a password recovery link has been sent. Open the link in your email or paste it below.`
        );
      }
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleVerifyPortalRecoveryLink = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setInfoMessage(null);
    setRecoveryError(null);

    const status = getLoginLockoutStatus('recovery');
    setRecoveryLockout(status);
    if (status.isLocked) {
      setRecoveryError(status.message || 'Too many failed recovery attempts.');
      return;
    }

    const parsed = extractFirebaseRecoveryParams(recoveryInput);
    if (!parsed || !parsed.oobCode) {
      const nextStatus = recordFailedLoginAttempt('recovery');
      setRecoveryLockout(nextStatus);
      setRecoveryError(
        nextStatus.message || 'Paste the full recovery link URL from your email or the oobCode.'
      );
      return;
    }

    setRecoveryLoading(true);
    try {
      const resolvedEmail = await verifyPortalRecoveryCode(parsed.oobCode);
      resetLoginAttempts('recovery');
      setRecoveryLockout(getLoginLockoutStatus('recovery'));
      setVerifiedOobCode(parsed.oobCode);
      setVerifiedRecoveryEmail(resolvedEmail);
    } catch (err) {
      const nextStatus = recordFailedLoginAttempt('recovery');
      setRecoveryLockout(nextStatus);
      setRecoveryError(
        nextStatus.message ||
          (err instanceof Error ? err.message : 'Recovery link is invalid or expired.')
      );
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleApplyPortalRecoveryPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);
    if (!verifiedOobCode) return;
    if (newRecoveryPassword.length < 8) {
      setRecoveryError('Password must be at least 8 characters long.');
      return;
    }
    if (newRecoveryPassword !== confirmRecoveryPassword) {
      setRecoveryError('Passwords do not match.');
      return;
    }

    setRecoveryLoading(true);
    try {
      const updatedEmail = await confirmPortalPasswordReset(verifiedOobCode, newRecoveryPassword);
      setEmail(updatedEmail);
      setPassword('');
      setVerifiedOobCode(null);
      setRecoveryInput('');
      setNewRecoveryPassword('');
      setConfirmRecoveryPassword('');
      setEmailMode('signin');
      setInfoMessage(`Password updated for ${updatedEmail}. You can now sign in below.`);
    } catch (err) {
      setRecoveryError(err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setInfoMessage(null);
    const sent = await resendVerificationEmail();
    if (sent) {
      setInfoMessage(`Verification email sent to ${firebaseUser?.email}. Check your inbox and click the link.`);
    }
  };

  const handleCheckVerification = async () => {
    setCheckingVerify(true);
    setInfoMessage(null);
    try {
      await reloadFirebaseUser();
    } finally {
      setCheckingVerify(false);
    }
  };

  const handleCreateOwnerWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    setWorkspaceError(null);
    if (!firmName.trim() || firmName.trim().length < 2) {
      setWorkspaceError('Please enter your law firm name (at least 2 characters).');
      return;
    }

    setIsCreatingWorkspace(true);
    try {
      const created = await createIsolatedWorkspace({
        firmName: firmName.trim(),
        stateJurisdiction: jurisdiction.trim() || 'General Practice',
        barRegistrationNumber: barNumber.trim() || 'BAR-PENDING',
      });
      if (firebaseUser) {
        onLoginSuccess({
          id: firebaseUser.uid,
          tenantId: created.id,
          name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Admin',
          email: firebaseUser.email || '',
          role: 'Admin',
          isActive: true,
        });
      }
    } catch (err) {
      setWorkspaceError(
        err instanceof Error ? err.message : 'Failed to create owner workspace.'
      );
    } finally {
      setIsCreatingWorkspace(false);
    }
  };

  const showOwnerProvisioning =
    Boolean(firebaseUser) &&
    isPlatformOwner &&
    !isCloudLoading &&
    accessStatus === 'needs_owner_workspace';

  const showEmailVerifyGate =
    Boolean(firebaseUser) &&
    !isCloudLoading &&
    accessStatus === 'email_unverified';

  const showAccessDeniedGate =
    Boolean(firebaseUser) &&
    !isCloudLoading &&
    (accessStatus === 'unauthorized_or_unpaid' ||
      accessStatus === 'portal_mismatch' ||
      accessStatus === 'tenant_suspended');

  return (
    <div className="min-h-screen bg-[#F4EADB] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 font-sans selection:bg-blue-100 selection:text-blue-900">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-md mx-auto mb-4 transition-transform hover:scale-105"
          style={{ backgroundColor: primaryColor }}
        >
          <Building2 className="w-6 h-6" />
        </div>

        <h1 className="text-2xl font-bold text-slate-900 tracking-tight text-center">
          {showOwnerProvisioning ? 'Provision Owner Workspace' : displayFirmName}
        </h1>
        <p className="text-xs text-slate-500 text-center mt-1 mb-6">
          {requestedPortalSlug
            ? `Private Client Portal • ${requestedPortalSlug}`
            : 'Authorized Client Practice & Billing Portal'}
        </p>

        <div className="bg-white rounded-2xl p-7 sm:p-8 shadow-sm border border-slate-200/60 space-y-5">
          {portalLockout.isLocked && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-start space-x-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-700" />
              <div className="space-y-0.5">
                <div className="font-semibold">
                  {portalLockout.isDeviceLocked12h
                    ? 'Device Temporarily Locked (12 Hours)'
                    : 'Login Temporarily Locked'}
                </div>
                <div>{portalLockout.message}</div>
              </div>
            </div>
          )}

          {(authError || workspaceError || recoveryError) && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{recoveryError || workspaceError || authError}</span>
            </div>
          )}

          {infoMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-start space-x-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {showEmailVerifyGate ? (
            <div className="space-y-4 text-center">
              <div className="w-11 h-11 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
                <Mail className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-bold text-slate-900">Verify Your Email Address</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  We sent a verification link to{' '}
                  <strong className="font-mono text-slate-900">{firebaseUser?.email}</strong>.
                  Click the link in your inbox, then continue below.
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => void handleCheckVerification()}
                  disabled={checkingVerify}
                  className="w-full text-white font-semibold py-2.5 px-4 rounded-xl text-sm shadow-sm flex items-center justify-center space-x-2 disabled:opacity-60"
                  style={{ backgroundColor: secondaryColor }}
                >
                  {checkingVerify ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                  <span>I&apos;ve Verified — Continue</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleResendVerification()}
                  className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold py-2.5 px-4 rounded-xl text-xs"
                >
                  Resend Verification Email
                </button>

                <button
                  type="button"
                  onClick={() => void signOutFirebase()}
                  className="w-full text-rose-600 hover:text-rose-700 font-semibold py-2 text-xs flex items-center justify-center space-x-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out / Switch Account</span>
                </button>
              </div>
            </div>
          ) : showAccessDeniedGate ? (
            <div className="space-y-4 text-center">
              <div className="w-11 h-11 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base font-bold text-slate-900">
                  {accessStatus === 'portal_mismatch'
                    ? 'Portal Access Mismatch'
                    : accessStatus === 'tenant_suspended'
                    ? 'Portal Temporarily Unavailable'
                    : 'Subscription / Invitation Required'}
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {accessReason ||
                    `The account ${firebaseUser?.email} does not have an active paid subscription for this portal.`}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-600">
                Signed in as: <strong className="text-slate-900">{firebaseUser?.email}</strong>
              </div>

              <button
                type="button"
                onClick={() => void signOutFirebase()}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 px-4 rounded-xl text-sm flex items-center justify-center space-x-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out &amp; Use Another Account</span>
              </button>
            </div>
          ) : showOwnerProvisioning ? (
            <form onSubmit={handleCreateOwnerWorkspace} className="space-y-4">
              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-slate-700 flex items-center justify-between">
                <div className="truncate">
                  <div className="font-semibold text-slate-900 truncate">
                    Platform Owner Verified
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono truncate">
                    {firebaseUser?.email}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void signOutFirebase()}
                  className="ml-2 text-rose-600 hover:text-rose-700 text-[11px] font-semibold flex items-center space-x-1 flex-shrink-0"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Switch</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                  Primary Law Firm Name
                </label>
                <input
                  type="text"
                  required
                  value={firmName}
                  onChange={(e) => setFirmName(e.target.value)}
                  placeholder="e.g. VANO-LAW LLP"
                  className="w-full bg-[#EBF2FC] text-slate-900 text-sm px-4 py-2.5 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-blue-600 placeholder-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                  Primary Jurisdiction
                </label>
                <input
                  type="text"
                  value={jurisdiction}
                  onChange={(e) => setJurisdiction(e.target.value)}
                  placeholder="e.g. General Practice"
                  className="w-full bg-[#EBF2FC] text-slate-900 text-sm px-4 py-2.5 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-blue-600 placeholder-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                  Bar Registration Number (Optional)
                </label>
                <input
                  type="text"
                  value={barNumber}
                  onChange={(e) => setBarNumber(e.target.value)}
                  placeholder="e.g. BAR-2026-001"
                  className="w-full bg-[#EBF2FC] text-slate-900 text-sm px-4 py-2.5 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-blue-600 placeholder-slate-400 font-mono"
                />
              </div>

              <button
                type="submit"
                disabled={isCreatingWorkspace}
                className="w-full text-white font-semibold py-3 rounded-lg text-sm shadow transition-all hover:opacity-95 active:scale-[0.99] flex items-center justify-center space-x-2 disabled:opacity-60"
                style={{ backgroundColor: secondaryColor }}
              >
                {isCreatingWorkspace ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating Workspace...</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>Initialize Owner Workspace</span>
                  </>
                )}
              </button>
            </form>
          ) : emailMode === 'forgot' ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  clearAuthError();
                  setInfoMessage(null);
                  setRecoveryError(null);
                  setEmailMode('signin');
                }}
                className="text-xs text-slate-500 hover:text-slate-800 flex items-center space-x-1.5 font-medium"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </button>

              <div className="text-center space-y-1">
                <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto border border-blue-100">
                  <KeyRound className="w-4 h-4" />
                </div>
                <h2 className="text-base font-bold text-slate-900">Reset Portal Password</h2>
                <p className="text-xs text-slate-500">
                  Enter your authorized email to receive a Firebase recovery link.
                </p>
              </div>

              <form onSubmit={(e) => void handleSendPortalRecovery(e)} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Authorized Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      autoFocus
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@firm.com"
                      className="w-full bg-[#EBF2FC] text-slate-900 text-sm pl-10 pr-4 py-2.5 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-blue-600 placeholder-slate-400"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={recoveryLoading}
                  className="w-full text-white font-semibold py-2.5 px-4 rounded-xl text-sm shadow-sm flex items-center justify-center space-x-2 disabled:opacity-60"
                  style={{ backgroundColor: secondaryColor }}
                >
                  {recoveryLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>Send Recovery Link</span>
                </button>
              </form>

              <div className="pt-2 border-t border-slate-100 text-center">
                <button
                  type="button"
                  onClick={() => {
                    clearAuthError();
                    setInfoMessage(null);
                    setRecoveryError(null);
                    setVerifiedOobCode(null);
                    setEmailMode('recover');
                  }}
                  className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center space-x-1.5"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Already have a recovery link or code? Paste it here</span>
                </button>
              </div>
            </div>
          ) : emailMode === 'recover' ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  clearAuthError();
                  setInfoMessage(null);
                  setRecoveryError(null);
                  setEmailMode('forgot');
                }}
                className="text-xs text-slate-500 hover:text-slate-800 flex items-center space-x-1.5 font-medium"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Send Recovery Link</span>
              </button>

              <div className="text-center space-y-1">
                <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto border border-blue-100">
                  <Link2 className="w-4 h-4" />
                </div>
                <h2 className="text-base font-bold text-slate-900">Apply Recovery Link</h2>
                <p className="text-xs text-slate-500">
                  {verifiedOobCode
                    ? `Setting new password for ${verifiedRecoveryEmail}`
                    : 'Paste the password recovery link URL from your email.'}
                </p>
              </div>

              {!verifiedOobCode ? (
                <form onSubmit={(e) => void handleVerifyPortalRecoveryLink(e)} className="space-y-3">
                  <textarea
                    rows={3}
                    required
                    autoFocus
                    value={recoveryInput}
                    onChange={(e) => setRecoveryInput(e.target.value)}
                    placeholder="https://...?mode=resetPassword&oobCode=..."
                    className="w-full bg-[#EBF2FC] text-slate-900 text-xs font-mono p-3 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-blue-600 placeholder-slate-400"
                  />
                  <button
                    type="submit"
                    disabled={recoveryLoading || recoveryLockout.isLocked}
                    className="w-full text-white font-semibold py-2.5 px-4 rounded-xl text-sm shadow-sm flex items-center justify-center space-x-2 disabled:opacity-60"
                    style={{ backgroundColor: secondaryColor }}
                  >
                    {recoveryLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>
                      {recoveryLockout.isLocked
                        ? `Locked (${recoveryLockout.remainingSeconds}s)`
                        : 'Verify Recovery Link'}
                    </span>
                  </button>
                </form>
              ) : (
                <form onSubmit={(e) => void handleApplyPortalRecoveryPassword(e)} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      New Password (min 8 characters)
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoFocus
                      value={newRecoveryPassword}
                      onChange={(e) => setNewRecoveryPassword(e.target.value)}
                      placeholder="Enter new password"
                      className="w-full bg-[#EBF2FC] text-slate-900 text-sm px-4 py-2.5 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Confirm Password
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={confirmRecoveryPassword}
                      onChange={(e) => setConfirmRecoveryPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="w-full bg-[#EBF2FC] text-slate-900 text-sm px-4 py-2.5 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={recoveryLoading}
                    className="w-full text-white font-semibold py-2.5 px-4 rounded-xl text-sm shadow-sm flex items-center justify-center space-x-2 disabled:opacity-60"
                    style={{ backgroundColor: secondaryColor }}
                  >
                    {recoveryLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Save New Password</span>
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Social Providers: Google & Apple */}
              {(allowGoogle || allowApple) && (
                <div className="space-y-2.5">
                  {allowGoogle && (
                    <button
                      type="button"
                      onClick={() => void handleGoogleSignIn()}
                      disabled={authMethodLoading !== null || isCloudLoading || portalLockout.isLocked}
                      className="w-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold py-2.5 px-4 rounded-xl text-sm shadow-2xs transition-all active:scale-[0.99] flex items-center justify-center space-x-3 disabled:opacity-60"
                    >
                      {authMethodLoading === 'google' ? (
                        <Loader2 className="w-4 h-4 animate-spin text-slate-600" />
                      ) : (
                        <GoogleLogo className="w-4 h-4 flex-shrink-0" />
                      )}
                      <span>Sign in with Google</span>
                    </button>
                  )}

                  {allowApple && (
                    <button
                      type="button"
                      onClick={() => void handleAppleSignIn()}
                      disabled={authMethodLoading !== null || isCloudLoading || portalLockout.isLocked}
                      className="w-full bg-black hover:bg-neutral-900 text-white font-semibold py-2.5 px-4 rounded-xl text-sm shadow-2xs transition-all active:scale-[0.99] flex items-center justify-center space-x-3 disabled:opacity-60"
                    >
                      {authMethodLoading === 'apple' ? (
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                      ) : (
                        <AppleLogo className="w-4 h-4 flex-shrink-0" />
                      )}
                      <span>Sign in with Apple</span>
                    </button>
                  )}
                </div>
              )}

              {/* Divider */}
              {(allowGoogle || allowApple) && allowEmail && (
                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="flex-shrink mx-3 text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                    or with email
                  </span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>
              )}

              {/* Email & Password Form */}
              {allowEmail && (
                <>
                  <form onSubmit={handleEmailAuth} className="space-y-3">
                    {emailMode === 'signup' && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-800 mb-1">
                          Full Name
                        </label>
                        <div className="relative">
                          <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Counsel Full Name"
                            className="w-full bg-[#EBF2FC] text-slate-900 text-sm pl-10 pr-4 py-2.5 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-blue-600 placeholder-slate-400"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1">
                        Authorized Email
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@firm.com"
                          className="w-full bg-[#EBF2FC] text-slate-900 text-sm pl-10 pr-4 py-2.5 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-blue-600 placeholder-slate-400"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-slate-800">
                          Password
                        </label>
                        {emailMode === 'signin' && (
                          <button
                            type="button"
                            onClick={handleOpenForgot}
                            className="text-[11px] font-medium text-blue-700 hover:text-blue-900"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••••••"
                          className="w-full bg-[#EBF2FC] text-slate-900 text-sm pl-10 pr-10 py-2.5 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-blue-600 placeholder-slate-400"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {portalLockout.failedAttempts > 0 && !portalLockout.isLocked && (
                      <div className="text-[11px] text-amber-700 font-medium">
                        {portalLockout.failedAttempts < 3
                          ? `Failed sign-in attempts: ${portalLockout.failedAttempts}/3 before 60s lockout.`
                          : `Failed sign-in attempts: ${portalLockout.failedAttempts}/10 before 12-hour device lockout.`}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={authMethodLoading !== null || isCloudLoading || portalLockout.isLocked}
                      className="w-full text-white font-semibold py-2.5 px-4 rounded-xl text-sm shadow-sm transition-all hover:opacity-95 active:scale-[0.99] flex items-center justify-center space-x-2 disabled:opacity-60"
                      style={{ backgroundColor: secondaryColor }}
                    >
                      {authMethodLoading === 'email' ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>
                            {emailMode === 'signin' ? 'Signing in...' : 'Activating access...'}
                          </span>
                        </>
                      ) : portalLockout.isLocked ? (
                        <span>
                          {portalLockout.isDeviceLocked12h
                            ? 'Device Locked (12 Hours)'
                            : `Locked (${portalLockout.remainingSeconds}s)`}
                        </span>
                      ) : (
                        <>
                          <Mail className="w-4 h-4" />
                          <span>
                            {emailMode === 'signin'
                              ? 'Sign in with Email'
                              : 'Activate Invited Email'}
                          </span>
                        </>
                      )}
                    </button>
                  </form>

                  <div className="text-center text-xs text-slate-500">
                    {emailMode === 'signin' ? (
                      <>
                        Invited email first time?{' '}
                        <button
                          type="button"
                          onClick={() => {
                            clearAuthError();
                            setInfoMessage(null);
                            setEmailMode('signup');
                          }}
                          className="font-semibold text-blue-700 hover:underline"
                        >
                          Set your password
                        </button>
                      </>
                    ) : (
                      <>
                        Already set a password?{' '}
                        <button
                          type="button"
                          onClick={() => {
                            clearAuthError();
                            setInfoMessage(null);
                            setEmailMode('signin');
                          }}
                          className="font-semibold text-blue-700 hover:underline"
                        >
                          Sign in with Email
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="text-center mt-6 text-[11px] text-slate-500 flex items-center justify-center space-x-2">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Invite-Only Paid Portals • Tenant-Isolated Cloud Firestore</span>
        </div>
      </div>
    </div>
  );
};
