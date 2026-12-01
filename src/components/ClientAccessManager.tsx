import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  UserPlus,
  Copy,
  Check,
  ExternalLink,
  Lock,
  Unlock,
  Trash2,
  Building2,
  Globe,
  Mail,
  Loader2,
  AlertCircle,
  CheckCircle2,
  KeyRound,
} from 'lucide-react';
import { Tenant, UserRole } from '../types';
import { useFirebase } from '../context/FirebaseContext';
import {
  AuthProviderOption,
  AuthorizedClientRecord,
  SubscriptionStatus,
  authorizeClientAndProvisionPortal,
  buildPortalUrl,
  removeAuthorizedClient,
  sanitizeSlug,
  subscribeAllAuthorizedClients,
  updateAuthorizedClientAccess,
  updateTenantPortalStatus,
} from '../services/firestoreTenantService';

interface ClientAccessManagerProps {
  tenants: Tenant[];
  onRefreshTenants: () => Promise<Tenant[]>;
  onSelectTenant: (tenant: Tenant) => void;
}

export const ClientAccessManager: React.FC<ClientAccessManagerProps> = ({
  tenants,
  onRefreshTenants,
  onSelectTenant,
}) => {
  const { firebaseUser, isPlatformOwner } = useFirebase();
  const [authorizedClients, setAuthorizedClients] = useState<AuthorizedClientRecord[]>([]);
  const [loadingClients, setLoadingClients] = useState(true);

  // Form State
  const [assignmentMode, setAssignmentMode] = useState<'new_portal' | 'existing_portal'>(
    tenants.length > 0 ? 'new_portal' : 'new_portal'
  );
  const [clientEmail, setClientEmail] = useState('');
  const [clientDisplayName, setClientDisplayName] = useState('');
  const [role, setRole] = useState<UserRole>('Admin');
  const [subscriptionStatus, setSubscriptionStatus] = useState<SubscriptionStatus>('paid');
  const [allowedProviders, setAllowedProviders] = useState<AuthProviderOption[]>([
    'google',
    'apple',
    'email',
  ]);
  const [notes, setNotes] = useState('');

  // New Portal Fields
  const [firmName, setFirmName] = useState('');
  const [portalSlug, setPortalSlug] = useState('');
  const [slugEditedManually, setSlugEditedManually] = useState(false);
  const [tier, setTier] = useState<Tenant['tier']>('professional');
  const [primaryColor, setPrimaryColor] = useState('#0038B8');
  const [customDomain, setCustomDomain] = useState('');

  // Existing Portal Selection
  const [selectedExistingTenantId, setSelectedExistingTenantId] = useState<string>(
    tenants[0]?.id || ''
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdPortalLink, setCreatedPortalLink] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!isPlatformOwner) {
      setLoadingClients(false);
      return;
    }
    const unsub = subscribeAllAuthorizedClients((items) => {
      setAuthorizedClients(items);
      setLoadingClients(false);
    });
    return () => unsub();
  }, [isPlatformOwner]);

  useEffect(() => {
    if (!selectedExistingTenantId && tenants.length > 0) {
      setSelectedExistingTenantId(tenants[0].id);
    }
  }, [tenants, selectedExistingTenantId]);

  if (!isPlatformOwner) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center space-y-2">
        <Lock className="w-8 h-8 text-rose-600 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">Platform Owner Only</h2>
        <p className="text-xs text-slate-500">
          Only the platform administrator can grant or revoke client portal access.
        </p>
      </div>
    );
  }

  const toggleProvider = (provider: AuthProviderOption) => {
    setAllowedProviders((prev) => {
      if (prev.includes(provider)) {
        if (prev.length === 1) return prev; // keep at least 1
        return prev.filter((p) => p !== provider);
      }
      return [...prev, provider];
    });
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setErrorMsg(null);
    setCreatedPortalLink(null);

    const existingTenant =
      assignmentMode === 'existing_portal'
        ? tenants.find((t) => t.id === selectedExistingTenantId)
        : undefined;

    if (assignmentMode === 'existing_portal' && !existingTenant) {
      setErrorMsg('Please select an existing firm portal.');
      return;
    }

    if (assignmentMode === 'new_portal' && firmName.trim().length < 2) {
      setErrorMsg('Please enter the client firm name.');
      return;
    }

    setSubmitting(true);
    try {
      const slugToUse = sanitizeSlug(portalSlug || firmName);
      const { tenant } = await authorizeClientAndProvisionPortal({
        ownerUser: firebaseUser,
        clientEmail,
        clientDisplayName,
        role: assignmentMode === 'new_portal' ? 'Admin' : role,
        subscriptionStatus,
        allowedProviders,
        notes,
        existingTenant,
        newPortal:
          assignmentMode === 'new_portal'
            ? {
                firmName: firmName.trim(),
                slug: slugToUse,
                tier,
                primaryColor,
                accentColor: '#D97706',
                customDomain: customDomain.trim() || undefined,
              }
            : undefined,
      });

      await onRefreshTenants();
      setCreatedPortalLink(buildPortalUrl(tenant.slug));
      setClientEmail('');
      setClientDisplayName('');
      setNotes('');
      if (assignmentMode === 'new_portal') {
        setFirmName('');
        setPortalSlug('');
        setSlugEditedManually(false);
        setCustomDomain('');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to authorize client.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Header Banner */}
      <div className="bg-slate-900 rounded-2xl p-6 text-white border border-slate-800 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>PAID CLIENT GATEKEEPER & PORTAL ACCESS</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            Client Access Control & Unique Firm Portals
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl">
            Only emails listed below with an active subscription can enter the system. Random visitors from the internet are blocked by Firestore Security Rules and assigned no workspace.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2.5">
            <div className="text-slate-400 text-[10px]">ACTIVE CLIENTS</div>
            <div className="text-lg font-bold text-emerald-400">
              {authorizedClients.filter((c) => c.status === 'active').length}
            </div>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2.5">
            <div className="text-slate-400 text-[10px]">FIRM PORTALS</div>
            <div className="text-lg font-bold text-blue-400">{tenants.length}</div>
          </div>
        </div>
      </div>

      {/* Authorize New Paying Client Form */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Grant Paid Client Access & Generate Unique Portal Link
              </h2>
              <p className="text-xs text-slate-500">
                Works whether the client signs in with Google, Apple, or Email & Password.
              </p>
            </div>
          </div>

          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setAssignmentMode('new_portal')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                assignmentMode === 'new_portal'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              New Firm Portal
            </button>
            <button
              type="button"
              onClick={() => setAssignmentMode('existing_portal')}
              disabled={tenants.length === 0}
              className={`px-3 py-1.5 rounded-lg transition-all disabled:opacity-40 ${
                assignmentMode === 'existing_portal'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Add User to Existing Portal
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {createdPortalLink && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-2">
            <div className="flex items-center space-x-2 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Client Authorized! Share their unique portal login link:</span>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <code className="flex-1 bg-white px-3 py-2 rounded-lg border border-emerald-200 font-mono text-[11px] break-all">
                {createdPortalLink}
              </code>
              <button
                type="button"
                onClick={() => void handleCopy(createdPortalLink, 'created')}
                className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold flex items-center justify-center space-x-1.5"
              >
                {copiedKey === 'created' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Portal Link</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Paying Client Email *
              </label>
              <input
                type="email"
                required
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="partner@clientlaw.com"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Client Full Name *
              </label>
              <input
                type="text"
                required
                value={clientDisplayName}
                onChange={(e) => setClientDisplayName(e.target.value)}
                placeholder="Jane Sterling, Esq."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Payment / Subscription Status
              </label>
              <select
                value={subscriptionStatus}
                onChange={(e) => setSubscriptionStatus(e.target.value as SubscriptionStatus)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="paid">Paid (Active)</option>
                <option value="trial">Trial (Active)</option>
                <option value="past_due">Past Due (Blocked)</option>
                <option value="suspended">Suspended (Blocked)</option>
              </select>
            </div>
          </div>

          {assignmentMode === 'new_portal' ? (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Client Law Firm Name *
                </label>
                <input
                  type="text"
                  required
                  value={firmName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFirmName(val);
                    if (!slugEditedManually) {
                      setPortalSlug(sanitizeSlug(val));
                    }
                  }}
                  placeholder="Sterling & Associates LLP"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Unique Portal Slug *
                </label>
                <input
                  type="text"
                  required
                  value={portalSlug}
                  onChange={(e) => {
                    setSlugEditedManually(true);
                    setPortalSlug(sanitizeSlug(e.target.value));
                  }}
                  placeholder="sterling-law"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Plan Tier & Brand Color
                </label>
                <div className="flex items-center space-x-2">
                  <select
                    value={tier}
                    onChange={(e) => setTier(e.target.value as Tenant['tier'])}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                  >
                    <option value="starter">Starter</option>
                    <option value="professional">Professional</option>
                    <option value="enterprise">Enterprise</option>
                  </select>
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    title="Portal Primary Color"
                    className="w-10 h-9 rounded-lg border border-slate-200 cursor-pointer bg-white p-0.5"
                  />
                </div>
              </div>

              <div className="md:col-span-4 text-[11px] font-mono text-slate-500 flex items-center space-x-2">
                <Globe className="w-3.5 h-3.5 text-blue-600" />
                <span>
                  Portal URL Preview:{' '}
                  <strong className="text-blue-700">
                    {buildPortalUrl(portalSlug || 'firm-slug')}
                  </strong>
                </span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assign to Firm Portal *
                </label>
                <select
                  value={selectedExistingTenantId}
                  onChange={(e) => setSelectedExistingTenantId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.firmName} (?portal={t.slug})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  User Role Inside Firm
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                >
                  <option value="Admin">Admin</option>
                  <option value="Partner">Partner</option>
                  <option value="Associate">Associate</option>
                  <option value="Paralegal">Paralegal</option>
                  <option value="Billing Admin">Billing Admin</option>
                </select>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold text-slate-700">
                Allowed Sign-In Methods:
              </span>
              {(['google', 'apple', 'email'] as AuthProviderOption[]).map((provider) => {
                const checked = allowedProviders.includes(provider);
                return (
                  <button
                    key={provider}
                    type="button"
                    onClick={() => toggleProvider(provider)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all capitalize ${
                      checked
                        ? 'bg-blue-50 border-blue-300 text-blue-800'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    {checked ? '✓ ' : ''}
                    {provider}
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shadow-xs flex items-center justify-center space-x-2 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Authorizing...</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>Authorize Client & Generate Portal Link</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Authorized Clients Table */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Authorized Paying Clients Allowlist
            </h3>
            <p className="text-xs text-slate-500">
              Only these verified emails can sign in. Revoking or marking past due blocks Firestore access immediately.
            </p>
          </div>
        </div>

        {loadingClients ? (
          <div className="py-10 flex items-center justify-center text-xs text-slate-500 space-x-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading authorized clients...</span>
          </div>
        ) : authorizedClients.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl space-y-1">
            <Mail className="w-6 h-6 text-slate-400 mx-auto" />
            <p className="text-xs font-semibold text-slate-700">
              No external clients authorized yet
            </p>
            <p className="text-[11px] text-slate-500">
              Use the form above to authorize a paying client and generate their unique portal URL.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                  <th className="py-2.5 px-3 rounded-l-lg">Client Email</th>
                  <th className="py-2.5 px-3">Assigned Portal</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Billing</th>
                  <th className="py-2.5 px-3">Access</th>
                  <th className="py-2.5 px-3 rounded-r-lg text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {authorizedClients.map((c) => {
                  const portalUrl = buildPortalUrl(c.assignedPortalSlug);
                  const isActive = c.status === 'active';
                  return (
                    <tr key={c.email} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{c.displayName}</div>
                        <div className="font-mono text-[11px] text-slate-500">{c.email}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-800">{c.firmName}</div>
                        <div className="flex items-center space-x-2 mt-0.5">
                          <code className="text-[10px] font-mono text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                            ?portal={c.assignedPortalSlug}
                          </code>
                          <button
                            type="button"
                            onClick={() => void handleCopy(portalUrl, c.email)}
                            className="text-slate-400 hover:text-blue-700"
                            title="Copy unique portal link"
                          >
                            {copiedKey === c.email ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-700">{c.role}</td>
                      <td className="py-3 px-3">
                        <select
                          value={c.subscriptionStatus}
                          onChange={(e) =>
                            void updateAuthorizedClientAccess(c.email, {
                              subscriptionStatus: e.target.value as SubscriptionStatus,
                            })
                          }
                          className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${
                            c.subscriptionStatus === 'paid'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : c.subscriptionStatus === 'trial'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          <option value="paid">Paid</option>
                          <option value="trial">Trial</option>
                          <option value="past_due">Past Due</option>
                          <option value="suspended">Suspended</option>
                        </select>
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() =>
                            void updateAuthorizedClientAccess(c.email, {
                              status: isActive ? 'revoked' : 'active',
                            })
                          }
                          className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            isActive
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                          }`}
                        >
                          {isActive ? (
                            <>
                              <Unlock className="w-3 h-3" />
                              <span>Active</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3 h-3" />
                              <span>Revoked</span>
                            </>
                          )}
                        </button>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => void removeAuthorizedClient(c.email)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                          title="Remove client authorization"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Firm Portals Directory */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900">
          Active Isolated Firm Portals
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tenants.map((t) => {
            const url = buildPortalUrl(t.slug);
            const isSuspended = t.status === 'suspended';
            return (
              <div
                key={t.id}
                className="p-4 rounded-xl border border-slate-200 space-y-3 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-white flex-shrink-0"
                      style={{ backgroundColor: t.branding.primaryColor || '#0038B8' }}
                    >
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-slate-900 truncate">
                        {t.firmName}
                      </div>
                      <div className="text-[11px] font-mono text-blue-600 truncate">
                        ?portal={t.slug}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      isSuspended
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {t.status}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
                  <div className="flex items-center space-x-1.5">
                    <button
                      type="button"
                      onClick={() => void handleCopy(url, `portal_${t.id}`)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold flex items-center space-x-1"
                    >
                      {copiedKey === `portal_${t.id}` ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectTenant(t)}
                      className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold flex items-center space-x-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Open</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      void updateTenantPortalStatus(
                        t,
                        isSuspended ? 'active' : 'suspended'
                      )
                    }
                    className={`px-2.5 py-1 rounded-lg font-semibold ${
                      isSuspended
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                    }`}
                  >
                    {isSuspended ? 'Activate' : 'Suspend'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
