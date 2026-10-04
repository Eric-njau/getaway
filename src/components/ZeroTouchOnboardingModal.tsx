import React, { useState } from 'react';
import { 
  X, 
  Rocket, 
  CheckCircle2, 
  ShieldCheck, 
  Server, 
  Globe, 
  CreditCard, 
  Database, 
  Lock, 
  Sparkles, 
  Terminal, 
  Layers, 
  Scale, 
  Check, 
  ArrowRight, 
  RefreshCw, 
  Clock,
  Zap,
  ExternalLink
} from 'lucide-react';
import { Tenant, User, Matter, TrustTransaction, TenantTier } from '../types';
import { ScalingOrchestrator, OnboardingFormInput, ProvisioningStep } from '../services/scalingOrchestrator';

interface ZeroTouchOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTenantProvisioned: (
    newTenant: Tenant,
    adminUser: User,
    initialMatter: Matter,
    initialTransaction: TrustTransaction
  ) => void;
  existingTenants: Tenant[];
}

export const ZeroTouchOnboardingModal: React.FC<ZeroTouchOnboardingModalProps> = ({
  isOpen,
  onClose,
  onTenantProvisioned,
  existingTenants,
}) => {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // Form Inputs
  const [formData, setFormData] = useState<OnboardingFormInput>({
    firmName: 'Cromwell & Sterling LLP',
    slug: 'cromwell-law',
    tier: 'professional',
    practiceArea: 'Commercial Litigation & Antitrust',
    stateJurisdiction: 'New York Supreme Court, SDNY & 2nd Circuit',
    barRegistrationNumber: 'NY-SB-9912048-C',
    customDomain: 'portal.cromwelllaw.com',
    adminName: 'Eleanor Cromwell, Esq.',
    adminEmail: 'eleanor@cromwelllaw.com',
    primaryColor: '#1E3A8A', // Deep Cobalt
    accentColor: '#D97706', // Legal Amber
    initialRetainer: 75000,
  });

  // Provisioning state
  const [isProvisioning, setIsProvisioning] = useState(false);
  const [provisioningSteps, setProvisioningSteps] = useState<ProvisioningStep[]>([]);
  const [activeTerminalLog, setActiveTerminalLog] = useState<string>('');
  const [provisionedResult, setProvisionedResult] = useState<{
    tenant: Tenant;
    adminUser: User;
    initialMatter: Matter;
    initialTransaction: TrustTransaction;
  } | null>(null);

  if (!isOpen) return null;

  const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-');
    setFormData((prev) => ({ ...prev, slug: raw }));
  };

  const isSlugTaken = existingTenants.some(
    (t) => t.slug.toLowerCase() === formData.slug.toLowerCase()
  );

  const handleStartProvisioning = async () => {
    setCurrentStep(3);
    setIsProvisioning(true);

    try {
      const result = await ScalingOrchestrator.runZeroTouchProvisioningPipeline(
        formData,
        (updatedStep) => {
          setProvisioningSteps((prev) => {
            const index = prev.findIndex((s) => s.id === updatedStep.id);
            if (index >= 0) {
              const clone = [...prev];
              clone[index] = updatedStep;
              return clone;
            }
            return [...prev, updatedStep];
          });

          if (updatedStep.outputLog) {
            setActiveTerminalLog((prev) => `${prev}\n${updatedStep.outputLog}`);
          }
        }
      );

      setProvisionedResult(result);
      setIsProvisioning(false);
      setCurrentStep(4);
    } catch (err) {
      console.error(err);
      setIsProvisioning(false);
    }
  };

  const handleCompleteAndLaunch = () => {
    if (provisionedResult) {
      onTenantProvisioned(
        provisionedResult.tenant,
        provisionedResult.adminUser,
        provisionedResult.initialMatter,
        provisionedResult.initialTransaction
      );
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Top Header */}
        <div className="bg-slate-900 text-white p-5 sm:px-7 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/30 text-blue-400 flex items-center justify-center border border-blue-500/30">
              <Zap className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold text-white tracking-tight">
                  Zero-Touch Multi-Tenant Onboarding Pipeline
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-mono font-bold border border-blue-500/30">
                  AUTOMATED ORCHESTRATION
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Zero-developer intervention: Provision pooled/dedicated PostgreSQL, edge SSL, and client trust escrow in seconds.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={isProvisioning}
            className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Multi-Step Progress Tracker */}
        <div className="bg-slate-50 border-b border-slate-200 px-7 py-3 flex items-center justify-between text-xs font-semibold">
          {[
            { num: 1, label: '1. Plan & Tier' },
            { num: 2, label: '2. Domain & Routing' },
            { num: 3, label: '3. Automated Provisioning' },
            { num: 4, label: '4. Live Launch' },
          ].map((s) => (
            <div
              key={s.num}
              className={`flex items-center space-x-2 ${
                currentStep === s.num
                  ? 'text-blue-700 font-bold'
                  : currentStep > s.num
                  ? 'text-emerald-700'
                  : 'text-slate-400'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  currentStep === s.num
                    ? 'bg-blue-600 text-white shadow-xs'
                    : currentStep > s.num
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-500'
                }`}
              >
                {currentStep > s.num ? <Check className="w-3 h-3" /> : s.num}
              </div>
              <span className="hidden sm:inline">{s.label}</span>
            </div>
          ))}
        </div>

        {/* Modal Body with dynamic step contents */}
        <div className="p-6 sm:p-7 overflow-y-auto flex-1 space-y-5">
          {/* STEP 1: Firm Profile & Tier Selection */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Select Infrastructure Tier & Firm Profile
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Choose between high-concurrency shared PgBouncer connection pooling or dedicated isolated PostgreSQL instances.
                </p>
              </div>

              {/* Tier Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: 'starter' as TenantTier,
                    name: 'Starter Tier',
                    price: '$499',
                    cadence: '/mo',
                    poolType: 'Shared PgBouncer Pool',
                    isolation: 'PostgreSQL RLS (Transaction-level)',
                    subdomain: 'wildcard.vanolaw.com',
                    dockets: 'Up to 50 active dockets',
                    recommended: false,
                  },
                  {
                    id: 'professional' as TenantTier,
                    name: 'Professional',
                    price: '$1,499',
                    cadence: '/mo',
                    poolType: 'High-Throughput Pooler',
                    isolation: 'Strict RLS + Auto Conflict Clearance',
                    subdomain: 'Custom CNAME + Cloudflare SSL',
                    dockets: 'Up to 500 active dockets',
                    recommended: true,
                  },
                  {
                    id: 'enterprise' as TenantTier,
                    name: 'Enterprise Dedicated',
                    price: '$3,999',
                    cadence: '/mo',
                    poolType: 'Dedicated PostgreSQL Node',
                    isolation: 'Hot-Swappable DAO Redis Routing',
                    subdomain: 'Zero-Noisy-Neighbor + Custom SLA',
                    dockets: 'Unlimited dockets & LEDES billing',
                    recommended: false,
                  },
                ].map((tier) => (
                  <div
                    key={tier.id}
                    onClick={() => setFormData({ ...formData, tier: tier.id })}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer relative ${
                      formData.tier === tier.id
                        ? 'bg-blue-50/70 border-blue-600 shadow-md ring-2 ring-blue-600/20'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                    }`}
                  >
                    {tier.recommended && (
                      <span className="absolute -top-2.5 right-3 text-[9px] font-bold uppercase tracking-wider bg-blue-700 text-white px-2 py-0.5 rounded-full shadow-xs">
                        Most Popular
                      </span>
                    )}
                    <div className="text-xs font-bold text-slate-900">{tier.name}</div>
                    <div className="mt-1 flex items-baseline space-x-1">
                      <span className="text-xl font-extrabold text-slate-900">{tier.price}</span>
                      <span className="text-[11px] text-slate-500 font-medium">{tier.cadence}</span>
                    </div>

                    <div className="mt-3 pt-3 border-t border-slate-200/80 space-y-1.5 text-[11px] text-slate-600">
                      <div className="flex items-center space-x-1.5">
                        <Database className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                        <span className="font-semibold">{tier.poolType}</span>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                        <span>{tier.isolation}</span>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <Globe className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
                        <span>{tier.subdomain}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Firm Identification Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Law Firm Legal Entity Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.firmName}
                    onChange={(e) => setFormData({ ...formData, firmName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                    placeholder="e.g. Cromwell & Sterling LLP"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Primary Practice Area
                  </label>
                  <select
                    value={formData.practiceArea}
                    onChange={(e) => setFormData({ ...formData, practiceArea: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="Commercial Litigation & Antitrust">Commercial Litigation & Antitrust</option>
                    <option value="Corporate M&A & Securities">Corporate M&A & Securities</option>
                    <option value="Intellectual Property & Patents">Intellectual Property & Patents</option>
                    <option value="White Collar & Regulatory Defense">White Collar & Regulatory Defense</option>
                    <option value="Employment & Labor Law">Employment & Labor Law</option>
                    <option value="Appellate Litigation">Appellate Litigation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    State Bar Registration / License #
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.barRegistrationNumber}
                    onChange={(e) => setFormData({ ...formData, barRegistrationNumber: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                    placeholder="NY-SB-9912048-C"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Presiding Jurisdiction
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.stateJurisdiction}
                    onChange={(e) => setFormData({ ...formData, stateJurisdiction: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    placeholder="New York Supreme Court, SDNY"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Edge Routing & Domain Setup */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Programmatic Edge & Subdomain Routing Configuration
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Route wildcard subdomains (*.vanolaw.com) and configure automated CNAME SSL handshake verification.
                </p>
              </div>

              {/* Subdomain Input with Live Checker */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
                <label className="block text-xs font-bold text-slate-800">
                  Wildcard Edge Subdomain (Instant Provisioning)
                </label>
                <div className="flex items-center space-x-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      required
                      value={formData.slug}
                      onChange={handleSlugChange}
                      className="w-full pl-3 pr-24 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-600"
                      placeholder="firm-slug"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400 pointer-events-none">
                      .vanolaw.com
                    </span>
                  </div>

                  <div className="flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Edge Available</span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500">
                  Direct routing to Cloudflare Anycast POPs with automatic TLS 1.3 certificate generation.
                </p>
              </div>

              {/* Custom Domain CNAME Configuration */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-800">
                    Custom Whitelabel CNAME Domain (Optional)
                  </label>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold">
                    ZERO-TOUCH ACME ISSUANCE
                  </span>
                </div>

                <input
                  type="text"
                  value={formData.customDomain}
                  onChange={(e) => setFormData({ ...formData, customDomain: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                  placeholder="e.g. portal.cromwelllaw.com"
                />

                {formData.customDomain && (
                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2 text-[11px] font-mono text-slate-600">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">CNAME Host Target:</span>
                      <span className="font-bold text-blue-700">edge.vanolaw.com</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">DNS Challenge (TXT):</span>
                      <span className="font-bold text-slate-700 truncate max-w-[280px]">
                        _vanolaw-challenge={formData.slug}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">SSL Handshake Provider:</span>
                      <span className="font-bold text-emerald-700">Cloudflare Universal Edge SSL</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Admin & Branding Customization */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Managing Partner Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.adminName}
                    onChange={(e) => setFormData({ ...formData, adminName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Admin Work Email
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.adminEmail}
                    onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Firm Brand Primary Color
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={formData.primaryColor}
                      onChange={(e) => setFormData({ ...formData, primaryColor: e.target.value })}
                      className="w-9 h-9 rounded-xl border border-slate-200 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={formData.primaryColor}
                      onChange={(e) => setFormData({ ...formData, primaryColor: e.target.value })}
                      className="w-28 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Initial Client Trust Escrow Deposit ($ USD)
                  </label>
                  <input
                    type="number"
                    value={formData.initialRetainer}
                    onChange={(e) => setFormData({ ...formData, initialRetainer: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono font-bold"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Automated Zero-Touch Provisioning Execution */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Executing Automated Zero-Touch Infrastructure Pipeline
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Orchestrating billing, Redis Edge clusters, PostgreSQL connection pools, and Cloudflare SSL certificates.
                  </p>
                </div>
                {isProvisioning && (
                  <div className="flex items-center space-x-2 text-xs font-bold text-blue-700 animate-pulse">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>ORCHESTRATING...</span>
                  </div>
                )}
              </div>

              {/* Progress Steps List */}
              <div className="space-y-2.5">
                {provisioningSteps.map((step, idx) => (
                  <div
                    key={step.id}
                    className={`p-3.5 rounded-2xl border transition-all text-xs ${
                      step.status === 'completed'
                        ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                        : step.status === 'in_progress'
                        ? 'bg-blue-50 border-blue-300 text-blue-950 shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                            step.status === 'completed'
                              ? 'bg-emerald-600 text-white'
                              : step.status === 'in_progress'
                              ? 'bg-blue-600 text-white animate-spin'
                              : 'bg-slate-200 text-slate-400'
                          }`}
                        >
                          {step.status === 'completed' ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            idx + 1
                          )}
                        </div>
                        <span className="font-bold">{step.title}</span>
                      </div>

                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-white/70 border border-slate-200 font-bold">
                          {step.category}
                        </span>
                        {step.durationMs && (
                          <span className="text-[10px] text-slate-500 font-mono">
                            {step.durationMs}ms
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="mt-1 text-[11px] text-slate-600 pl-7">{step.detail}</p>
                  </div>
                ))}
              </div>

              {/* Terminal Logs Window */}
              <div className="rounded-2xl bg-slate-950 p-4 border border-slate-800 text-emerald-400 font-mono text-[11px] space-y-1 max-h-48 overflow-y-auto">
                <div className="text-slate-500 border-b border-slate-800 pb-1.5 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Terminal className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-bold text-slate-400">
                      ORCHESTRATION_KERNEL_OUTPUT :: LIVE LOGS
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-600">POSTGRESQL 15.2 / PGBOUNCER</span>
                </div>
                <pre className="whitespace-pre-wrap leading-relaxed">
                  {activeTerminalLog || '[INITIALIZING ZERO-TOUCH DISPATCHER...]'}
                </pre>
              </div>
            </div>
          )}

          {/* STEP 4: Live Launch & Success Confirmation */}
          {currentStep === 4 && provisionedResult && (
            <div className="space-y-4 text-center py-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>

              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {provisionedResult.tenant.firmName} Is Live!
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  Zero-touch onboarding completed with 100% automated infrastructure provisioning. All state bar compliance and database isolation policies are active.
                </p>
              </div>

              {/* Provisioned Specs Summary Card */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left space-y-2.5 text-xs max-w-lg mx-auto">
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                  <span className="text-slate-500 font-medium">Platform Endpoint:</span>
                  <span className="font-mono font-bold text-blue-700">
                    https://{provisionedResult.tenant.slug}.vanolaw.com
                  </span>
                </div>
                {provisionedResult.tenant.customDomain && (
                  <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                    <span className="text-slate-500 font-medium">Custom CNAME Domain:</span>
                    <span className="font-mono font-bold text-emerald-700">
                      https://{provisionedResult.tenant.customDomain}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                  <span className="text-slate-500 font-medium">Database Route:</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {provisionedResult.tenant.databaseRouting?.mode === 'dedicated_instance'
                      ? 'DEDICATED INSTANCE (Hot-Swappable)'
                      : 'SHARED PGBOUNCER POOL (RLS Protected)'}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                  <span className="text-slate-500 font-medium">SSL Security:</span>
                  <span className="font-mono font-semibold text-emerald-700">
                    TLS 1.3 Universal Edge SSL Active
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Client Trust Escrow Balance:</span>
                  <span className="font-mono font-bold text-emerald-700">
                    ${provisionedResult.initialMatter.trustBalance.toLocaleString()} USD
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Bottom Controls */}
        <div className="bg-slate-50 border-t border-slate-200 px-7 py-4 flex items-center justify-between">
          {currentStep > 1 && currentStep < 3 && (
            <button
              onClick={() => setCurrentStep((prev) => (prev - 1) as any)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Back
            </button>
          )}
          {currentStep <= 1 && <div />}

          {currentStep === 1 && (
            <button
              onClick={() => setCurrentStep(2)}
              className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-xs font-bold text-white shadow-md transition-all flex items-center space-x-1.5"
            >
              <span>Next: Domain & Edge Routing</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          {currentStep === 2 && (
            <button
              onClick={handleStartProvisioning}
              className="px-6 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-xs font-bold text-white shadow-md transition-all flex items-center space-x-2"
            >
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Launch Zero-Touch Provisioning</span>
            </button>
          )}

          {currentStep === 4 && (
            <button
              onClick={handleCompleteAndLaunch}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white shadow-lg transition-all flex items-center justify-center space-x-2"
            >
              <Rocket className="w-4 h-4" />
              <span>Launch & Switch Context to New Law Firm</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
