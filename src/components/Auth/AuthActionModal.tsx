import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
  MailCheck,
} from 'lucide-react';
import {
  applyPortalEmailVerification,
  confirmFinancePasswordReset,
  confirmPortalPasswordReset,
  verifyFinanceRecoveryCode,
  verifyPortalRecoveryCode,
} from '../../services/firestoreTenantService';
import {
  getLoginLockoutStatus,
  recordFailedLoginAttempt,
  resetLoginAttempts,
  type LoginLockoutStatus,
} from '../../services/loginRateLimiter';

export interface AuthActionModalProps {
  mode: string;
  oobCode: string;
  vault?: 'finance' | 'portal';
  tenantId?: string;
  canManageFinanceAuth?: boolean;
  portalEmail?: string;
  onComplete: (result: { mode: string; vault: 'finance' | 'portal'; email?: string }) => void;
  onDismiss: () => void;
}

export const AuthActionModal: React.FC<AuthActionModalProps> = ({
  mode,
  oobCode,
  vault = 'portal',
  tenantId,
  canManageFinanceAuth = false,
  portalEmail = '',
  onComplete,
  onDismiss,
}) => {
  const isFinanceVault = vault === 'finance';
  const minLength = 8;

  const [verifying, setVerifying] = useState(true);
  const [verifiedEmail, setVerifiedEmail] = useState<string>('');
  const [verifyDone, setVerifyDone] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [recoveryLockout, setRecoveryLockout] = useState<LoginLockoutStatus>(() =>
    getLoginLockoutStatus('recovery')
  );

  useEffect(() => {
    if (!recoveryLockout.isLocked) return;
    const timer = window.setInterval(() => {
      setRecoveryLockout(getLoginLockoutStatus('recovery'));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recoveryLockout.isLocked]);

  useEffect(() => {
    let cancelled = false;
    setVerifying(true);
    setError(null);
    setVerifyDone(false);

    const run = async () => {
      try {
        if (mode === 'verifyEmail') {
          await applyPortalEmailVerification(oobCode);
          if (!cancelled) {
            setVerifyDone(true);
            setSuccessMsg('Your email address has been verified.');
          }
        } else if (mode === 'resetPassword') {
          if (isFinanceVault) {
            if (!tenantId || !canManageFinanceAuth) {
              throw new Error(
                'Finance Vault password recovery requires an authenticated firm administrator session. Sign in as a firm Admin first.'
              );
            }
            const resolvedEmail = await verifyFinanceRecoveryCode({
              oobCode,
              tenantId,
              portalEmail,
            });
            if (!cancelled) {
              setVerifiedEmail(resolvedEmail);
            }
          } else {
            const resolvedEmail = await verifyPortalRecoveryCode(oobCode, { tenantId });
            if (!cancelled) {
              setVerifiedEmail(resolvedEmail);
            }
          }
        } else {
          throw new Error('Unsupported recovery link action.');
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'This recovery link is invalid or has expired.'
          );
        }
      } finally {
        if (!cancelled) setVerifying(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [mode, oobCode, isFinanceVault, tenantId, canManageFinanceAuth, portalEmail]);

  const handleSubmitNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const status = getLoginLockoutStatus('recovery');
    setRecoveryLockout(status);
    if (status.isLocked) {
      setError(status.message || 'Too many failed recovery attempts.');
      return;
    }

    if (newPassword.length < minLength) {
      setError(`Password must be at least ${minLength} characters long.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      let updatedEmail = '';
      if (isFinanceVault) {
        if (!tenantId || !canManageFinanceAuth) {
          throw new Error('Firm administrator session required for Finance Vault recovery.');
        }
        updatedEmail = await confirmFinancePasswordReset({
          oobCode,
          newPassword,
          tenantId,
          portalEmail,
        });
      } else {
        updatedEmail = await confirmPortalPasswordReset(oobCode, newPassword, { tenantId });
      }

      resetLoginAttempts('recovery');
      setRecoveryLockout(getLoginLockoutStatus('recovery'));
      setSuccessMsg(
        isFinanceVault
          ? `Finance Vault password updated for ${updatedEmail}. You can now unlock Finance with your new password.`
          : `Account password updated for ${updatedEmail}. Please sign in with your new password.`
      );
      setVerifyDone(true);
    } catch (err) {
      const nextStatus = recordFailedLoginAttempt('recovery');
      setRecoveryLockout(nextStatus);
      setError(
        nextStatus.message ||
          (err instanceof Error ? err.message : 'Failed to reset password.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-7 shadow-2xl space-y-5 relative">
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close recovery dialog"
          className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center space-y-1.5">
          <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto mb-2">
            {mode === 'verifyEmail' ? (
              <MailCheck className="w-5 h-5" />
            ) : isFinanceVault ? (
              <ShieldCheck className="w-5 h-5" />
            ) : (
              <KeyRound className="w-5 h-5" />
            )}
          </div>
          <h2 className="text-lg font-bold text-white">
            {mode === 'verifyEmail'
              ? 'Email Verification'
              : isFinanceVault
              ? 'Reset Finance Vault Password'
              : 'Reset Portal Password'}
          </h2>
          {verifiedEmail && !verifyDone && (
            <p className="text-xs text-slate-400">
              Verified account:{' '}
              <span className="font-mono text-cyan-300 font-semibold">{verifiedEmail}</span>
            </p>
          )}
        </div>

        {verifying ? (
          <div className="py-8 text-center space-y-3">
            <Loader2 className="w-6 h-6 text-cyan-400 animate-spin mx-auto" />
            <p className="text-xs text-slate-400">Validating recovery link with Firebase...</p>
          </div>
        ) : error && !verifiedEmail && !verifyDone ? (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs"
            >
              Return to Login
            </button>
          </div>
        ) : verifyDone ? (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs flex items-start space-x-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
            <button
              type="button"
              onClick={() =>
                onComplete({
                  mode,
                  vault,
                  email: verifiedEmail || undefined,
                })
              }
              className="w-full py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
            >
              {isFinanceVault ? 'Continue to Finance Vault Login' : 'Continue to Portal'}
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmitNewPassword(e)} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                New Password (min {minLength} characters)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={minLength}
                  autoFocus
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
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
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={minLength}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || recoveryLockout.isLocked}
              className="w-full py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Updating Password...</span>
                </>
              ) : recoveryLockout.isLocked ? (
                <span>
                  {recoveryLockout.isDeviceLocked12h
                    ? 'Device Locked (12 Hours)'
                    : `Locked (${recoveryLockout.remainingSeconds}s)`}
                </span>
              ) : (
                <span>Save New Password</span>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
