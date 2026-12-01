import React, { useEffect, useState } from 'react';
import {
  Mail,
  Lock,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck,
  UserCheck,
  CheckCircle2,
  Loader2,
  KeyRound,
  ArrowLeft,
  Link2,
  Send,
} from 'lucide-react';
import { Tenant, User as AppUser } from '../../types';
import {
  FinanceAuthConfig,
  confirmFinancePasswordReset,
  extractFirebaseRecoveryParams,
  fetchTenantFinanceAuthConfig,
  provisionSeparateFinanceAccount,
  sendFinancePasswordReset,
  verifyFinanceRecoveryCode,
  verifySeparateFinanceLogin,
} from '../../services/firestoreTenantService';
import {
  getLoginLockoutStatus,
  recordFailedLoginAttempt,
  resetLoginAttempts,
  type LoginLockoutStatus,
} from '../../services/loginRateLimiter';
import {
  hashPasswordPBKDF2,
  verifyPasswordPBKDF2,
  type HashedPasswordRecord,
} from '../../utils/passwordHash';

interface FinanceLockScreenProps {
  tenant: Tenant;
  currentUser: AppUser;
  onUnlock: (authorizedUser: { email: string; name: string; role: string }) => void;
  onBackToDashboard?: () => void;
  isCloudMode?: boolean;
  canManageFinanceAuth?: boolean;
}

export const FinanceLockScreen: React.FC<FinanceLockScreenProps> = ({
  tenant,
  currentUser,
  onUnlock,
  isCloudMode = false,
  canManageFinanceAuth = false,
}) => {
  const [config, setConfig] = useState<FinanceAuthConfig | null>(null);
  const [checkingConfig, setCheckingConfig] = useState<boolean>(isCloudMode);

  // View mode once Finance login is configured: 'login' | 'forgot' | 'recover'
  const [vaultView, setVaultView] = useState<'login' | 'forgot' | 'recover'>('login');

  // Login form state
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);

  // Forgot password & recovery link state
  const [recoveryEmail, setRecoveryEmail] = useState<string>('');
  const [recoverySentMeta, setRecoverySentMeta] = useState<{
    email: string;
    usedAppRedirect: boolean;
  } | null>(null);
  const [recoveryInput, setRecoveryInput] = useState<string>('');
  const [verifiedOobCode, setVerifiedOobCode] = useState<string | null>(null);
  const [verifiedRecoveryEmail, setVerifiedRecoveryEmail] = useState<string>('');
  const [newRecoveryPassword, setNewRecoveryPassword] = useState<string>('');
  const [confirmRecoveryPassword, setConfirmRecoveryPassword] = useState<string>('');

  // First-time separate credential setup state
  const [officerName, setOfficerName] = useState<string>('Finance Controller');
  const [setupEmail, setSetupEmail] = useState<string>('');
  const [setupPassword, setSetupPassword] = useState<string>('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState<string>('');
  const [sandboxSessionCredential, setSandboxSessionCredential] = useState<{
    email: string;
    passwordHash: HashedPasswordRecord;
    officerName: string;
  } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [financeLockout, setFinanceLockout] = useState<LoginLockoutStatus>(() =>
    getLoginLockoutStatus('finance')
  );
  const [recoveryLockout, setRecoveryLockout] = useState<LoginLockoutStatus>(() =>
    getLoginLockoutStatus('recovery')
  );

  useEffect(() => {
    if (!financeLockout.isLocked) return;
    const timer = window.setInterval(() => {
      setFinanceLockout(getLoginLockoutStatus('finance'));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [financeLockout.isLocked]);

  useEffect(() => {
    if (!recoveryLockout.isLocked) return;
    const timer = window.setInterval(() => {
      setRecoveryLockout(getLoginLockoutStatus('recovery'));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recoveryLockout.isLocked]);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    setInfoMsg(null);
    setEmail('');
    setPassword('');
    setVaultView('login');
    setRecoverySentMeta(null);
    setRecoveryInput('');
    setVerifiedOobCode(null);
    setVerifiedRecoveryEmail('');
    setNewRecoveryPassword('');
    setConfirmRecoveryPassword('');

    if (!isCloudMode) {
      setConfig(null);
      setCheckingConfig(false);
      return;
    }

    setCheckingConfig(true);
    void fetchTenantFinanceAuthConfig(tenant.id)
      .then((res) => {
        if (!cancelled) {
          setConfig(res);
        }
      })
      .finally(() => {
        if (!cancelled) setCheckingConfig(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tenant.id, isCloudMode]);

  const handleSetupSeparateLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    const cleanSetupEmail = setupEmail.trim().toLowerCase();
    const cleanPortalEmail = (currentUser.email || '').trim().toLowerCase();

    if (!cleanSetupEmail || !cleanSetupEmail.includes('@')) {
      setError('Enter a valid dedicated Finance email address.');
      return;
    }
    if (cleanPortalEmail && cleanSetupEmail === cleanPortalEmail) {
      setError(
        `Finance login must be different from your portal login (${currentUser.email}). Use a separate email such as accounts@firm.com.`
      );
      return;
    }
    if (setupPassword.length < 8) {
      setError('Finance password must be at least 8 characters long.');
      return;
    }
    if (setupPassword !== setupConfirmPassword) {
      setError('Finance passwords do not match.');
      return;
    }

    if (!isCloudMode) {
      setLoading(true);
      try {
        const passwordHash = await hashPasswordPBKDF2(setupPassword);
        setSandboxSessionCredential({
          email: cleanSetupEmail,
          passwordHash,
          officerName: officerName.trim() || 'Finance Controller',
        });
        onUnlock({
          email: cleanSetupEmail,
          name: officerName.trim() || 'Finance Controller',
          role: 'Billing Admin',
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to hash Finance password.');
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      const saved = await provisionSeparateFinanceAccount({
        tenantId: tenant.id,
        ownerUid: currentUser.id,
        portalEmail: currentUser.email || '',
        financeEmail: cleanSetupEmail,
        financePassword: setupPassword,
        officerName: officerName.trim() || 'Finance Controller',
      });
      setConfig(saved);
      onUnlock({
        email: saved.financeEmail,
        name: saved.officerName,
        role: 'Billing Admin',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to configure separate Finance login.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    const status = getLoginLockoutStatus('finance');
    setFinanceLockout(status);
    if (status.isLocked) {
      setError(status.message || 'Finance Vault temporarily locked.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password;

    if (!cleanEmail || !cleanPassword) {
      setError('Please enter both your Finance email and password.');
      return;
    }

    if (currentUser.email && cleanEmail === currentUser.email.trim().toLowerCase()) {
      setError('Use your separate Finance credentials, not your main portal login.');
      return;
    }

    setLoading(true);
    try {
      if (!isCloudMode) {
        const matches =
          sandboxSessionCredential &&
          cleanEmail === sandboxSessionCredential.email &&
          (await verifyPasswordPBKDF2(cleanPassword, sandboxSessionCredential.passwordHash));
        if (matches && sandboxSessionCredential) {
          resetLoginAttempts('finance');
          setFinanceLockout(getLoginLockoutStatus('finance'));
          onUnlock({
            email: sandboxSessionCredential.email,
            name: sandboxSessionCredential.officerName,
            role: 'Billing Admin',
          });
        } else {
          throw new Error('Incorrect Finance email or password.');
        }
        return;
      }

      const verifiedUser = await verifySeparateFinanceLogin({
        tenantId: tenant.id,
        email: cleanEmail,
        password: cleanPassword,
      });
      resetLoginAttempts('finance');
      setFinanceLockout(getLoginLockoutStatus('finance'));
      onUnlock(verifiedUser);
    } catch (err) {
      const nextStatus = recordFailedLoginAttempt('finance');
      setFinanceLockout(nextStatus);
      setError(
        nextStatus.message ||
          (err instanceof Error ? err.message : 'Finance authentication failed.')
      );
    } finally {
      setLoading(false);
    }
  };

  const openForgotView = () => {
    if (!canManageFinanceAuth) {
      setError('Only a firm administrator can recover or reset Finance Vault credentials.');
      return;
    }
    setError(null);
    setInfoMsg(null);
    setRecoverySentMeta(null);
    setRecoveryEmail(email.trim() || '');
    setVaultView('forgot');
  };

  const openRecoverCodeView = () => {
    if (!canManageFinanceAuth) {
      setError('Only a firm administrator can apply a Finance Vault recovery link.');
      return;
    }
    setError(null);
    setInfoMsg(null);
    setVerifiedOobCode(null);
    setVerifiedRecoveryEmail('');
    setNewRecoveryPassword('');
    setConfirmRecoveryPassword('');
    setVaultView('recover');
  };

  const handleSendRecoveryLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setRecoverySentMeta(null);

    if (!canManageFinanceAuth) {
      setError('Only a firm administrator can request Finance Vault password recovery.');
      return;
    }

    const targetEmail = recoveryEmail.trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes('@')) {
      setError('Enter the dedicated Finance email address for this firm.');
      return;
    }

    setLoading(true);
    try {
      const dispatch = await sendFinancePasswordReset({
        tenantId: tenant.id,
        financeEmail: targetEmail,
        portalEmail: currentUser.email || '',
        portalSlug: tenant.slug,
        canManageFinanceAuth,
      });
      setRecoverySentMeta({
        email: dispatch.email,
        usedAppRedirect: dispatch.usedAppRedirect,
      });
      setInfoMsg(
        `If that matches this firm’s configured Finance Vault email, a recovery link has been sent. Open the link in your email or paste it below.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send recovery link.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyRecoveryInput = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    if (!canManageFinanceAuth) {
      setError('Only a firm administrator can apply a Finance Vault recovery link.');
      return;
    }

    const currentRecoveryLock = getLoginLockoutStatus('recovery');
    if (currentRecoveryLock.isLocked) {
      setRecoveryLockout(currentRecoveryLock);
      setError(currentRecoveryLock.message);
      return;
    }

    const parsed = extractFirebaseRecoveryParams(recoveryInput);
    if (!parsed || !parsed.oobCode) {
      const nextLock = recordFailedLoginAttempt('recovery');
      setRecoveryLockout(nextLock);
      setError(
        nextLock.isLocked
          ? nextLock.message
          : 'Could not find a valid recovery code. Paste the full recovery link URL from your email or the oobCode parameter.'
      );
      return;
    }
    if (parsed.mode && parsed.mode !== 'resetPassword') {
      const nextLock = recordFailedLoginAttempt('recovery');
      setRecoveryLockout(nextLock);
      setError(
        nextLock.isLocked
          ? nextLock.message
          : `This link is for "${parsed.mode}", not a password reset.`
      );
      return;
    }

    setLoading(true);
    try {
      const resolvedEmail = await verifyFinanceRecoveryCode({
        oobCode: parsed.oobCode,
        tenantId: tenant.id,
        portalEmail: currentUser.email || '',
      });
      resetLoginAttempts('recovery');
      setRecoveryLockout(getLoginLockoutStatus('recovery'));
      setVerifiedOobCode(parsed.oobCode);
      setVerifiedRecoveryEmail(resolvedEmail);
    } catch (err) {
      const nextLock = recordFailedLoginAttempt('recovery');
      setRecoveryLockout(nextLock);
      setError(
        nextLock.isLocked
          ? nextLock.message
          : err instanceof Error
          ? err.message
          : 'Invalid or expired recovery link.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleApplyNewRecoveryPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!canManageFinanceAuth) {
      setError('Only a firm administrator can reset the Finance Vault password.');
      return;
    }

    const currentRecoveryLock = getLoginLockoutStatus('recovery');
    if (currentRecoveryLock.isLocked) {
      setRecoveryLockout(currentRecoveryLock);
      setError(currentRecoveryLock.message);
      return;
    }

    if (!verifiedOobCode) {
      setError('Verify a recovery link first.');
      return;
    }
    if (newRecoveryPassword.length < 8) {
      setError('New Finance password must be at least 8 characters long.');
      return;
    }
    if (newRecoveryPassword !== confirmRecoveryPassword) {
      setError('Finance passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const updatedEmail = await confirmFinancePasswordReset({
        oobCode: verifiedOobCode,
        newPassword: newRecoveryPassword,
        tenantId: tenant.id,
        portalEmail: currentUser.email || '',
      });
      resetLoginAttempts('recovery');
      setRecoveryLockout(getLoginLockoutStatus('recovery'));
      setEmail(updatedEmail);
      setPassword('');
      setVaultView('login');
      setVerifiedOobCode(null);
      setRecoveryInput('');
      setNewRecoveryPassword('');
      setConfirmRecoveryPassword('');
      setInfoMsg(
        `Finance Vault password updated for ${updatedEmail}. Sign in below with your new password.`
      );
    } catch (err) {
      const nextLock = recordFailedLoginAttempt('recovery');
      setRecoveryLockout(nextLock);
      setError(
        nextLock.isLocked
          ? nextLock.message
          : err instanceof Error
          ? err.message
          : 'Failed to update Finance password.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (checkingConfig) {
    return (
      <div className="min-h-[520px] flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-3 shadow-2xl">
          <Loader2 className="w-7 h-7 text-cyan-400 animate-spin mx-auto" />
          <div className="text-sm font-semibold text-white">Verifying Finance Vault Status</div>
          <p className="text-xs text-slate-400">Checking {tenant.firmName} access configuration...</p>
        </div>
      </div>
    );
  }

  const needsSetup = isCloudMode ? !config : !sandboxSessionCredential;

  if (needsSetup) {
    if (isCloudMode && !canManageFinanceAuth) {
      return (
        <div className="min-h-[520px] flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-7 text-center space-y-3 shadow-2xl">
            <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-white">Finance Login Not Set Up Yet</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Your firm administrator must configure a dedicated Finance login (separate from standard portal accounts) before Finance &amp; Client Trust can be unlocked.
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-[550px] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-7 shadow-2xl space-y-5">
          <div className="text-center space-y-1.5">
            <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto mb-2">
              <KeyRound className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-white">Set Up Separate Finance Login</h2>
            <p className="text-xs text-slate-400">
              Create dedicated Finance credentials for <span className="text-slate-200 font-semibold">{tenant.firmName}</span> that are different from your main portal login ({currentUser.email || 'SSO'}).
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={(e) => void handleSetupSeparateLogin(e)} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Finance Officer / Controller Name
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={officerName}
                  onChange={(e) => setOfficerName(e.target.value)}
                  placeholder="e.g., Trust & Billing Controller"
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Dedicated Finance Email (must differ from portal login)
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={setupEmail}
                  onChange={(e) => setSetupEmail(e.target.value)}
                  placeholder="e.g., accounts@firm.com"
                  required
                  autoFocus
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Finance Password (min 8 characters)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={setupPassword}
                  onChange={(e) => setSetupPassword(e.target.value)}
                  placeholder="Enter dedicated Finance password"
                  required
                  minLength={8}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Confirm Finance Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={setupConfirmPassword}
                  onChange={(e) => setSetupConfirmPassword(e.target.value)}
                  placeholder="Re-enter Finance password"
                  required
                  minLength={8}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center space-x-2 transition-colors disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Provisioning Finance Vault...</span>
                </>
              ) : (
                <span>Save Finance Login &amp; Unlock</span>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (vaultView === 'forgot') {
    return (
      <div className="min-h-[550px] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-7 shadow-2xl space-y-4">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setInfoMsg(null);
              setVaultView('login');
            }}
            className="text-xs text-slate-400 hover:text-white flex items-center space-x-1.5 font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Finance Login</span>
          </button>

          <div className="text-center space-y-1">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto mb-2">
              <Mail className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-white">Recover Finance Vault Password</h2>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Send a Firebase password recovery link to your firm&apos;s dedicated Finance email. Your main portal login will not be changed.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs space-y-1.5">
              <div className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
              {recoverySentMeta && !recoverySentMeta.usedAppRedirect && (
                <p className="text-[11px] text-emerald-200/80 pl-6">
                  Firebase sent its hosted recovery page link. You can reset there, or copy the link URL from the email and paste it into the recovery box.
                </p>
              )}
            </div>
          )}

          <form onSubmit={(e) => void handleSendRecoveryLink(e)} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Dedicated Finance Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  placeholder="accounts@firm.com"
                  autoFocus
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center space-x-2 transition-colors disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending Recovery Link...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Recovery Link</span>
                </>
              )}
            </button>
          </form>

          <div className="pt-2 border-t border-slate-800 text-center">
            <button
              type="button"
              onClick={openRecoverCodeView}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-medium inline-flex items-center space-x-1.5"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>Already have a recovery link or code? Paste it here</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (vaultView === 'recover') {
    return (
      <div className="min-h-[550px] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-7 shadow-2xl space-y-4">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setInfoMsg(null);
              setVaultView('forgot');
            }}
            className="text-xs text-slate-400 hover:text-white flex items-center space-x-1.5 font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Send Recovery Link</span>
          </button>

          <div className="text-center space-y-1">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto mb-2">
              <Link2 className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-white">Apply Finance Recovery Link</h2>
            <p className="text-[11px] text-slate-400">
              {verifiedOobCode
                ? `Set a new Finance Vault password for ${verifiedRecoveryEmail}`
                : 'Paste the password reset link URL from your email (or its oobCode) to set a new Finance password.'}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {!verifiedOobCode ? (
            <form onSubmit={(e) => void handleVerifyRecoveryInput(e)} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Recovery Link URL or Reset Code
                </label>
                <textarea
                  rows={3}
                  value={recoveryInput}
                  onChange={(e) => setRecoveryInput(e.target.value)}
                  placeholder="https://...?mode=resetPassword&oobCode=..."
                  required
                  autoFocus
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 font-mono focus:outline-none focus:border-cyan-400"
                />
              </div>
              <button
                type="submit"
                disabled={loading || recoveryLockout.isLocked}
                className="w-full py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Link...</span>
                  </>
                ) : recoveryLockout.isLocked ? (
                  <span>
                    {recoveryLockout.isDeviceLocked12h
                      ? 'Device Locked (12 Hours)'
                      : `Locked (${recoveryLockout.remainingSeconds}s)`}
                  </span>
                ) : (
                  <span>Verify Recovery Link</span>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={(e) => void handleApplyNewRecoveryPassword(e)} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  New Finance Password (min 8 characters)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newRecoveryPassword}
                    onChange={(e) => setNewRecoveryPassword(e.target.value)}
                    placeholder="Enter new Finance password"
                    required
                    minLength={8}
                    autoFocus
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Confirm New Finance Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmRecoveryPassword}
                    onChange={(e) => setConfirmRecoveryPassword(e.target.value)}
                    placeholder="Re-enter new Finance password"
                    required
                    minLength={8}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <span>Update Finance Password</span>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[550px] flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-7 shadow-2xl">
        <div className="text-center mb-5 space-y-1">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto mb-2">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-bold text-white">Finance Vault Login</h2>
          <p className="text-[11px] text-slate-400">
            Separate credentials required for {tenant.firmName} ledgers &amp; trust accounts.
          </p>
        </div>

        {financeLockout.isLocked && (
          <div className="mb-4 p-3 rounded-xl bg-amber-950/60 border border-amber-700 text-amber-200 text-xs flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-400" />
            <span>{financeLockout.message}</span>
          </div>
        )}

        {error && !financeLockout.isLocked && (
          <div className="mb-4 p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {infoMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs flex items-start space-x-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Finance Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter dedicated Finance email"
                autoFocus
                className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
                required
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Finance Password
              </label>
              {isCloudMode && canManageFinanceAuth && (
                <button
                  type="button"
                  onClick={openForgotView}
                  className="text-[11px] text-cyan-400 hover:text-cyan-300 font-medium"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter Finance password"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || financeLockout.isLocked}
            className="w-full mt-2 py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center space-x-2 transition-colors disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying...</span>
              </>
            ) : financeLockout.isLocked ? (
              <span>
                {financeLockout.isDeviceLocked12h
                  ? 'Device Locked (12 Hours)'
                  : `Locked (${financeLockout.remainingSeconds}s)`}
              </span>
            ) : (
              <span>Unlock Finance Docket</span>
            )}
          </button>

          {isCloudMode && !canManageFinanceAuth && (
            <p className="text-[11px] text-slate-500 text-center pt-1">
              Forgot credentials? Contact your firm administrator to reset Finance Vault access.
            </p>
          )}
        </form>
      </div>
    </div>
  );
};
