import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  ShieldCheck, 
  CheckCircle2, 
  Lock, 
  KeyRound,
  ArrowRight,
  Layers
} from 'lucide-react';
import { Tenant, User } from '../types';
import { MOCK_USERS } from '../data/mockTenants';

interface TenantAuthViewProps {
  tenant: Tenant;
  onLoginSuccess: (user: User) => void;
  onSelectOtherTenant?: (tenantSlug: string) => void;
  availableTenants?: Tenant[];
}

export const TenantAuthView: React.FC<TenantAuthViewProps> = ({
  tenant,
  onLoginSuccess,
  onSelectOtherTenant,
  availableTenants = [],
}) => {
  const tenantUsers = MOCK_USERS[tenant.id] || [];
  const defaultUser = tenantUsers[0] || {
    id: 'usr_default',
    tenantId: tenant.id,
    name: 'Alexander Vano, Esq.',
    email: 'alex.vano@vanolaw.com',
    role: 'Admin',
    isActive: true,
  };

  const [selectedEmail, setSelectedEmail] = useState<string>(defaultUser.email);
  const [password, setPassword] = useState<string>('••••••••••••');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showDemoProfiles, setShowDemoProfiles] = useState<boolean>(false);

  // Synchronize when tenant changes
  useEffect(() => {
    if (tenantUsers.length > 0) {
      setSelectedEmail(tenantUsers[0].email);
    }
  }, [tenant.id]);

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setAuthError(null);

    setTimeout(() => {
      const foundUser = tenantUsers.find((u) => u.email.toLowerCase() === selectedEmail.toLowerCase());
      if (foundUser) {
        onLoginSuccess(foundUser);
      } else {
        // Fallback dummy user for demo
        onLoginSuccess({
          id: `usr_custom_${Date.now()}`,
          tenantId: tenant.id,
          name: selectedEmail.split('@')[0] || 'Authorized User',
          email: selectedEmail,
          role: 'Admin',
          isActive: true,
        });
      }
      setIsLoading(false);
    }, 450);
  };

  return (
    <div className="min-h-screen bg-[#F4EADB] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans selection:bg-blue-100 selection:text-blue-900">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        {/* Top Square Icon Badge (Direct from Screenshot 387) */}
        <div 
          className="w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-md mx-auto mb-4 transition-transform hover:scale-105"
          style={{ backgroundColor: tenant.branding.primaryColor || '#0038B8' }}
        >
          <Building2 className="w-6 h-6" />
        </div>

        {/* Firm Title & Subtitle (Direct from Screenshot 387) */}
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight text-center">
          {tenant.firmName}
        </h1>
        <p className="text-xs text-slate-500 text-center mt-1 mb-6">
          Authorized personnel only
        </p>

        {/* Main Authentication Card (Direct from Screenshot 387) */}
        <div className="bg-white rounded-2xl p-7 sm:p-8 shadow-sm border border-slate-200/50">
          <form onSubmit={handleAuth} className="space-y-4">
            {/* Email Address */}
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Email address
              </label>
              <input
                type="email"
                required
                value={selectedEmail}
                onChange={(e) => setSelectedEmail(e.target.value)}
                placeholder="name@firm.com"
                className="w-full bg-[#EBF2FC] text-slate-900 text-sm px-4 py-3 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all placeholder-slate-400"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-[#EBF2FC] text-slate-900 text-sm px-4 py-3 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all placeholder-slate-400"
              />
            </div>

            {/* Sign in Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full text-white font-semibold py-3 rounded-lg text-sm shadow transition-all hover:opacity-95 active:scale-[0.99] flex items-center justify-center space-x-2"
                style={{ backgroundColor: tenant.branding.secondaryColor || '#002D9C' }}
              >
                {isLoading ? (
                  <span>Authenticating...</span>
                ) : (
                  <span>Sign in</span>
                )}
              </button>
            </div>
          </form>

          {/* Quick Demo Identities Accordion (Subtle) */}
          <div className="mt-5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowDemoProfiles(!showDemoProfiles)}
              className="text-[11px] text-slate-400 hover:text-slate-600 font-medium w-full text-center flex items-center justify-center space-x-1"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
              <span>Demo Identities & Firm Tenant Switcher ({tenantUsers.length} profiles)</span>
            </button>

            {showDemoProfiles && (
              <div className="mt-3 space-y-2 text-xs animate-in fade-in">
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/70 space-y-1.5">
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Quick Select Role
                  </div>
                  {tenantUsers.map((user) => (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => {
                        setSelectedEmail(user.email);
                        setPassword('••••••••••••');
                      }}
                      className={`w-full text-left p-1.5 rounded-lg flex items-center justify-between text-xs transition-colors ${
                        selectedEmail === user.email
                          ? 'bg-blue-100 text-blue-900 font-semibold'
                          : 'hover:bg-slate-200/60 text-slate-700'
                      }`}
                    >
                      <span className="truncate">{user.name}</span>
                      <span className="text-[10px] text-slate-500 font-mono">{user.role}</span>
                    </button>
                  ))}
                </div>

                {availableTenants.length > 1 && onSelectOtherTenant && (
                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/70 space-y-1">
                    <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Switch Firm Practice
                    </div>
                    {availableTenants.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onSelectOtherTenant(t.slug)}
                        className={`w-full text-left p-1.5 rounded-lg flex items-center justify-between text-xs ${
                          t.id === tenant.id ? 'bg-amber-100 text-amber-900 font-semibold' : 'text-slate-600 hover:bg-slate-200/50'
                        }`}
                      >
                        <span>{t.firmName}</span>
                        <span className="font-mono text-[10px] text-slate-400">{t.slug}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Security Badge */}
        <div className="text-center mt-6 text-[11px] text-slate-500 flex items-center justify-center space-x-2">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>RLS Enforced Isolation • 256-bit AES Tenant Key Protection</span>
        </div>
      </div>
    </div>
  );
};
