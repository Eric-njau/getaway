import React, { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Printer,
  CheckCircle2,
  Download,
  Building2,
  Calendar,
  FileText,
  DollarSign,
  ShieldCheck,
  CreditCard,
  Layers,
  Sparkles,
  Send,
  Mail,
  UserPlus,
  Briefcase,
  Globe,
  AlertCircle,
  Phone,
} from 'lucide-react';
import {
  Matter,
  Tenant,
  User as AppUser,
  FinanceSale,
  FinanceQuotation,
  FinanceEstimate,
  FinanceCreditNote,
  FinancePaymentReceived,
} from '../../../types';

// ==========================================
// 1. NEW QUOTATION MODAL
// ==========================================
export const NewQuotationModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (quote: FinanceQuotation) => void;
  matters: Matter[];
  tenant: Tenant;
  currentUser: AppUser;
}> = ({ isOpen, onClose, onSubmit, matters, tenant, currentUser }) => {
  // Client selection mode: 'matter' (ERP matter) or 'external' (New / External client not in ERP)
  const [clientType, setClientType] = useState<'matter' | 'external'>('matter');

  // ERP Matter selection state
  const [matterId, setMatterId] = useState(matters[0]?.id || '');
  const [matterClientName, setMatterClientName] = useState(matters[0]?.clientName || '');
  const [matterClientEmail, setMatterClientEmail] = useState('');

  // External / Non-ERP Client state
  const [externalClientName, setExternalClientName] = useState('');
  const [externalClientEmail, setExternalClientEmail] = useState('');
  const [externalClientPhone, setExternalClientPhone] = useState('');
  const [externalCompany, setExternalCompany] = useState('');
  const [externalEngagementTitle, setExternalEngagementTitle] = useState('');
  const [externalPracticeArea, setExternalPracticeArea] = useState('Commercial Practice');

  // Financial and Scope fields
  const [currency, setCurrency] = useState<'KES' | 'USD'>('KES');
  const [feeAmount, setFeeAmount] = useState('75000');
  const [disbursements, setDisbursements] = useState('5000');
  const [expiryDate, setExpiryDate] = useState('2026-10-31');
  const [scopeOfWork, setScopeOfWork] = useState(
    'Formal legal advisory, due diligence investigation, drafting of transaction instruments, and representation with regulatory compliance sign-off.'
  );
  const [notes, setNotes] = useState(
    'Valid for 30 calendar days upon receipt. 50% mobilization retainer due upon quotation acceptance.'
  );
  const [emailError, setEmailError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSave = (shouldSend: boolean) => {
    setEmailError(null);
    const isExternal = clientType === 'external';
    const targetMatter = matters.find((m) => m.id === matterId);

    const clientName = isExternal
      ? externalClientName.trim()
      : (matterClientName.trim() || targetMatter?.clientName || 'Corporate Client');

    if (!clientName) {
      setEmailError('Please specify the Client or Company Legal Entity name.');
      return;
    }

    const clientEmail = isExternal ? externalClientEmail.trim() : matterClientEmail.trim();

    if (shouldSend && !clientEmail) {
      setEmailError('Please enter a recipient email address to send the quotation directly to the client.');
      return;
    }

    const fee = parseFloat(feeAmount) || 0;
    const disb = parseFloat(disbursements) || 0;

    const matterTitle = isExternal
      ? (externalEngagementTitle.trim() || 'General Legal Advisory & Representation')
      : (targetMatter?.title || 'Legal Advisory Proposal');

    const matterNumber = isExternal
      ? `EXT-PROP-${Math.floor(100 + Math.random() * 900)}`
      : (targetMatter?.matterNumber || '2026-PROP-001');

    const practiceArea = isExternal
      ? externalPracticeArea
      : (targetMatter?.practiceArea || 'Commercial Practice');

    const newQuote: FinanceQuotation = {
      id: `quo_${Date.now()}`,
      tenantId: tenant.id,
      quotationNumber: `QUO-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      clientName,
      clientEmail: clientEmail || undefined,
      clientPhone: isExternal && externalClientPhone ? externalClientPhone.trim() : undefined,
      clientCompany: isExternal && externalCompany ? externalCompany.trim() : undefined,
      isExternalClient: isExternal,
      matterTitle,
      matterNumber,
      practiceArea,
      issueDate: new Date().toISOString().split('T')[0],
      expiryDate,
      feeAmount: fee,
      disbursements: disb,
      totalAmount: fee + disb,
      status: shouldSend ? 'Sent' : 'Draft',
      responsibleAttorney: currentUser.name,
      scopeOfWork,
      notes,
      currency,
      sentAt: shouldSend ? new Date().toISOString() : undefined,
      sentToEmail: shouldSend ? clientEmail : undefined,
      tags: isExternal ? ['External Client', practiceArea] : [practiceArea],
    };

    onSubmit(newQuote);
    onClose();
  };

  const calculatedTotal = (parseFloat(feeAmount) || 0) + (parseFloat(disbursements) || 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <span>Create Legal Fee Quotation</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Generate & dispatch formal fee proposals for ERP matters or prospective external clients
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Client Category Tabs */}
        <div className="flex bg-slate-100 p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setClientType('matter')}
            className={`flex-1 flex items-center justify-center space-x-2 py-2 px-3 rounded-xl text-xs font-semibold transition-all ${
              clientType === 'matter'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Briefcase className={`w-3.5 h-3.5 ${clientType === 'matter' ? 'text-cyan-600' : 'text-slate-400'}`} />
            <span>Existing ERP Case / Matter</span>
          </button>
          <button
            type="button"
            onClick={() => setClientType('external')}
            className={`flex-1 flex items-center justify-center space-x-2 py-2 px-3 rounded-xl text-xs font-semibold transition-all ${
              clientType === 'external'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className={`w-3.5 h-3.5 ${clientType === 'external' ? 'text-cyan-600' : 'text-slate-400'}`} />
            <span>New / External Client (Not in ERP)</span>
          </button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); handleSave(false); }} className="space-y-4 text-xs">
          {/* CLIENT TYPE 1: Existing ERP Case */}
          {clientType === 'matter' && (
            <div className="space-y-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <div>
                <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Select Matter / Prospect in ERP</label>
                <select
                  value={matterId}
                  onChange={(e) => {
                    setMatterId(e.target.value);
                    const selected = matters.find((m) => m.id === e.target.value);
                    if (selected) {
                      setMatterClientName(selected.clientName);
                    }
                  }}
                  className="w-full p-2.5 rounded-xl bg-white text-slate-900 border border-slate-200 focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
                >
                  {matters.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.matterNumber} - {m.title} ({m.clientName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Client Legal Entity</label>
                  <input
                    type="text"
                    value={matterClientName}
                    onChange={(e) => setMatterClientName(e.target.value)}
                    placeholder="e.g. Lucy Waithera"
                    className="w-full p-2.5 rounded-xl bg-white text-slate-900 border border-slate-200 focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Client Email (for quotation dispatch)</label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                    <input
                      type="email"
                      value={matterClientEmail}
                      onChange={(e) => setMatterClientEmail(e.target.value)}
                      placeholder="client@company.com"
                      className="w-full pl-9 pr-2.5 py-2.5 rounded-xl bg-white text-slate-900 border border-slate-200 focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CLIENT TYPE 2: New / External Client NOT in ERP */}
          {clientType === 'external' && (
            <div className="space-y-3 p-3.5 rounded-2xl bg-cyan-50/50 border border-cyan-200/80">
              <div className="flex items-start space-x-2 text-cyan-900 text-xs">
                <Globe className="w-4 h-4 text-cyan-600 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">External Client Direct Proposal</span>
                  <p className="text-[11px] text-cyan-800 mt-0.5">
                    Send a quote directly to any external business or individual without registering an ERP case first.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-semibold text-xs">
                    Client / Individual Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={externalClientName}
                    onChange={(e) => setExternalClientName(e.target.value)}
                    placeholder="e.g. Acme Africa Ltd / Dr. Peter Kiptoo"
                    className="w-full p-2.5 rounded-xl bg-white text-slate-900 border border-slate-200 focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1.5 font-semibold text-xs">
                    Recipient Email Address <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                    <input
                      type="email"
                      value={externalClientEmail}
                      onChange={(e) => setExternalClientEmail(e.target.value)}
                      placeholder="e.g. legal@acmeafrica.co.ke"
                      className="w-full pl-9 pr-2.5 py-2.5 rounded-xl bg-white text-slate-900 border border-slate-200 focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Contact Phone / WhatsApp</label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                    <input
                      type="text"
                      value={externalClientPhone}
                      onChange={(e) => setExternalClientPhone(e.target.value)}
                      placeholder="e.g. +254 700 123 456"
                      className="w-full pl-9 pr-2.5 py-2.5 rounded-xl bg-white text-slate-900 border border-slate-200 focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Company / Entity Title (Optional)</label>
                  <input
                    type="text"
                    value={externalCompany}
                    onChange={(e) => setExternalCompany(e.target.value)}
                    placeholder="e.g. Acme Global Logistics Group"
                    className="w-full p-2.5 rounded-xl bg-white text-slate-900 border border-slate-200 focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-semibold text-xs">
                    Proposed Matter / Engagement Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={externalEngagementTitle}
                    onChange={(e) => setExternalEngagementTitle(e.target.value)}
                    placeholder="e.g. Cross-Border Joint Venture & IP Licensing"
                    className="w-full p-2.5 rounded-xl bg-white text-slate-900 border border-slate-200 focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Practice Area</label>
                  <select
                    value={externalPracticeArea}
                    onChange={(e) => setExternalPracticeArea(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-white text-slate-900 border border-slate-200 focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
                  >
                    <option value="Commercial Practice">Commercial Practice</option>
                    <option value="Corporate & M&A">Corporate & M&A</option>
                    <option value="Banking & Finance">Banking & Finance</option>
                    <option value="Real Estate & Conveyancing">Real Estate & Conveyancing</option>
                    <option value="Intellectual Property">Intellectual Property</option>
                    <option value="Employment & Labour">Employment & Labour</option>
                    <option value="Litigation & Dispute Resolution">Litigation & Dispute Resolution</option>
                    <option value="Tax & Regulatory Advisory">Tax & Regulatory Advisory</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* PRICING & CURRENCY ROW */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as 'KES' | 'USD')}
                className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 font-semibold border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20"
              >
                <option value="KES">KES - Kenya Shillings</option>
                <option value="USD">USD - US Dollars ($)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Professional Fees</label>
              <input
                type="number"
                value={feeAmount}
                onChange={(e) => setFeeAmount(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 font-mono font-medium border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20"
                required
              />
            </div>

            <div>
              <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Est. Disbursements</label>
              <input
                type="number"
                value={disbursements}
                onChange={(e) => setDisbursements(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 font-mono font-medium border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20"
              />
            </div>
          </div>

          {/* TOTAL QUOTE BANNER */}
          <div className="p-3 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-between">
            <span className="font-semibold text-slate-600 text-xs">Total Quoted Proposal Cap:</span>
            <span className="font-mono font-bold text-slate-900 text-sm">
              {currency} {calculatedTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          {/* EXPIRY DATE */}
          <div>
            <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Quotation Expiry Date</label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
              required
            />
          </div>

          {/* SCOPE OF SERVICES */}
          <div>
            <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Scope of Legal Services</label>
            <textarea
              rows={3}
              value={scopeOfWork}
              onChange={(e) => setScopeOfWork(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
              required
            />
          </div>

          {/* TERMS & NOTES */}
          <div>
            <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Terms & Engagement Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
            />
          </div>

          {/* Error Message */}
          {emailError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-center space-x-2 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{emailError}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 font-semibold transition-colors"
            >
              Cancel
            </button>

            <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={() => handleSave(false)}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 font-semibold transition-colors"
              >
                Save as Draft
              </button>

              <button
                type="button"
                onClick={() => handleSave(true)}
                className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-semibold shadow-md shadow-cyan-600/20 transition-colors flex items-center justify-center space-x-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Quotation</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==========================================
// 2. NEW ESTIMATE MODAL
// ==========================================
export const NewEstimateModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (est: FinanceEstimate) => void;
  matters: Matter[];
  tenant: Tenant;
  currentUser: AppUser;
}> = ({ isOpen, onClose, onSubmit, matters, tenant, currentUser }) => {
  const [matterId, setMatterId] = useState(matters[0]?.id || '');
  const [clientName, setClientName] = useState(matters[0]?.clientName || '');
  const [hourlyRate, setHourlyRate] = useState('600');
  const [estimatedHours, setEstimatedHours] = useState('120');
  const [estimatedDisbursements, setEstimatedDisbursements] = useState('8000');
  const [validUntil, setValidUntil] = useState('2026-11-15');
  const [phases, setPhases] = useState([
    { phaseName: 'Phase 1: Initial Investigation & Research', hours: 40, amount: 24000 },
    { phaseName: 'Phase 2: Drafting Pleadings & Interlocutory Filings', hours: 80, amount: 48000 },
  ]);
  const [notes, setNotes] = useState('Phased budget estimate with quarterly milestone reviews.');

  if (!isOpen) return null;

  const handleAddPhase = () => {
    setPhases([...phases, { phaseName: `Phase ${phases.length + 1}: Additional Scope`, hours: 20, amount: 12000 }]);
  };

  const handleRemovePhase = (index: number) => {
    setPhases(phases.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetMatter = matters.find((m) => m.id === matterId);
    const rate = parseFloat(hourlyRate) || 0;
    const hours = parseFloat(estimatedHours) || 0;
    const disb = parseFloat(estimatedDisbursements) || 0;
    const fee = rate * hours;

    const newEst: FinanceEstimate = {
      id: `est_${Date.now()}`,
      tenantId: tenant.id,
      estimateNumber: `EST-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      clientName: clientName || targetMatter?.clientName || 'Corporate Client',
      matterTitle: targetMatter?.title || 'Litigation Phase Budget Estimate',
      matterNumber: targetMatter?.matterNumber || '2026-EST-001',
      practiceArea: targetMatter?.practiceArea || 'Commercial Litigation',
      createdDate: new Date().toISOString().split('T')[0],
      validUntil,
      estimatedHours: hours,
      hourlyRate: rate,
      feeAmount: fee,
      estimatedDisbursements: disb,
      totalAmount: fee + disb,
      status: 'Draft',
      responsibleAttorney: currentUser.name,
      phases,
      notes,
    };

    onSubmit(newEst);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Generate Legal Budget Estimate</h3>
            <p className="text-xs text-slate-500 mt-0.5">Define phased estimates, hourly rates, and fee caps</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Select Matter</label>
            <select
              value={matterId}
              onChange={(e) => {
                setMatterId(e.target.value);
                const selected = matters.find((m) => m.id === e.target.value);
                if (selected) setClientName(selected.clientName);
              }}
              className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
            >
              {matters.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.matterNumber} - {m.title} ({m.clientName})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Hourly Rate ($)</label>
              <input
                type="number"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 font-mono font-medium border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20"
                required
              />
            </div>
            <div>
              <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Estimated Hours</label>
              <input
                type="number"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 font-mono font-medium border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20"
                required
              />
            </div>
            <div>
              <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Disbursements ($)</label>
              <input
                type="number"
                value={estimatedDisbursements}
                onChange={(e) => setEstimatedDisbursements(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 font-mono font-medium border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-slate-700 font-semibold text-xs">Phases & Milestone Budget Allocation</label>
              <button
                type="button"
                onClick={handleAddPhase}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-semibold flex items-center space-x-1"
              >
                <Plus className="w-3 h-3" />
                <span>Add Phase</span>
              </button>
            </div>
            <div className="space-y-2">
              {phases.map((phase, idx) => (
                <div key={idx} className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <input
                    type="text"
                    value={phase.phaseName}
                    onChange={(e) => {
                      const updated = [...phases];
                      updated[idx].phaseName = e.target.value;
                      setPhases(updated);
                    }}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-white text-slate-900 border border-slate-200 focus:border-cyan-600 focus:outline-none text-xs font-medium"
                    placeholder="Phase name"
                  />
                  <div className="w-20">
                    <input
                      type="number"
                      value={phase.hours}
                      onChange={(e) => {
                        const updated = [...phases];
                        const hrs = parseFloat(e.target.value) || 0;
                        updated[idx].hours = hrs;
                        updated[idx].amount = hrs * (parseFloat(hourlyRate) || 0);
                        setPhases(updated);
                      }}
                      className="w-full px-2 py-1.5 rounded-lg bg-white text-slate-900 font-mono text-right border border-slate-200 focus:border-cyan-600 focus:outline-none text-xs font-medium"
                      placeholder="Hours"
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium">hrs</span>
                  <div className="w-24 text-right font-mono text-cyan-600 font-bold text-xs">
                    ${phase.amount.toLocaleString()}
                  </div>
                  {phases.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemovePhase(idx)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Valid Until Date</label>
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
              required
            />
          </div>

          <div>
            <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Estimate Assumptions & Collars</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-semibold shadow-md shadow-cyan-600/20 transition-colors"
            >
              Save Estimate
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==========================================
// 3. NEW CREDIT NOTE MODAL
// ==========================================
export const NewCreditNoteModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (cn: FinanceCreditNote) => void;
  sales: FinanceSale[];
  tenant: Tenant;
  currentUser: AppUser;
}> = ({ isOpen, onClose, onSubmit, sales, tenant, currentUser }) => {
  const [invoiceId, setInvoiceId] = useState(sales[0]?.id || '');
  const [creditAmount, setCreditAmount] = useState('5000');
  const [reason, setReason] = useState<FinanceCreditNote['reason']>('Courtesy Discount');
  const [notes, setNotes] = useState('Managing Partner courtesy fee adjustment.');

  if (!isOpen) return null;

  const targetSale = sales.find((s) => s.id === invoiceId) || sales[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetSale) return;
    const amt = parseFloat(creditAmount) || 0;

    const newCN: FinanceCreditNote = {
      id: `cn_${Date.now()}`,
      tenantId: tenant.id,
      creditNoteNumber: `CN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      originalInvoiceNumber: targetSale.invoiceNumber,
      clientName: targetSale.clientName,
      matterTitle: targetSale.matterTitle,
      practiceArea: targetSale.practiceArea,
      issueDate: new Date().toISOString().split('T')[0],
      creditAmount: amt,
      reason,
      status: 'Applied',
      allocatedToInvoice: true,
      approvedBy: currentUser.name,
      notes,
    };

    onSubmit(newCN);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Issue Credit Note / Fee Adjustment</h3>
            <p className="text-xs text-slate-500 mt-0.5">Apply courtesy discounts, write-downs, or fee corrections</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Select Target Invoice</label>
            <select
              value={invoiceId}
              onChange={(e) => setInvoiceId(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
            >
              {sales.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.invoiceNumber} - {s.clientName} (Bal: ${s.balanceDue.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          {targetSale && (
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="text-slate-500 font-medium">Matter: <span className="text-slate-900 font-semibold">{targetSale.matterTitle}</span></div>
              <div className="text-slate-500 font-medium">Current Outstanding Balance: <span className="text-amber-600 font-mono font-bold">${targetSale.balanceDue.toLocaleString()}</span></div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Adjustment Reason</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as any)}
                className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
              >
                <option value="Courtesy Discount">Courtesy Discount</option>
                <option value="Disputed Billing Adjustment">Disputed Billing Adjustment</option>
                <option value="Court Fee Reduction">Court Fee Reduction</option>
                <option value="Goodwill Write-Down">Goodwill Write-Down</option>
                <option value="Billing Error Correction">Billing Error Correction</option>
                <option value="Retainer Refund">Retainer Refund</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Credit Amount ($)</label>
              <input
                type="number"
                value={creditAmount}
                onChange={(e) => setCreditAmount(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-50 text-rose-600 font-mono font-bold border border-slate-200 focus:bg-white focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Approval Memo & Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold shadow-md shadow-rose-600/20 transition-colors"
            >
              Issue Credit Note
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==========================================
// 5. RECORD PAYMENT RECEIVED MODAL
// ==========================================
export const RecordPaymentModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payment: FinancePaymentReceived) => void;
  sales: FinanceSale[];
  preselectedSale?: FinanceSale | null;
  tenant: Tenant;
  currentUser: AppUser;
}> = ({ isOpen, onClose, onSubmit, sales, preselectedSale, tenant, currentUser }) => {
  const [invoiceId, setInvoiceId] = useState(preselectedSale?.id || sales[0]?.id || '');
  const [amount, setAmount] = useState(
    preselectedSale ? preselectedSale.balanceDue.toString() : '25000'
  );
  const [paymentMethod, setPaymentMethod] = useState<FinancePaymentReceived['paymentMethod']>('Wire Transfer');
  const [referenceNumber, setReferenceNumber] = useState(`FEDWIRE-${Math.floor(100000 + Math.random() * 900000)}`);
  const [depositedToAccount, setDepositedToAccount] = useState('Operating Cash Bank (JPMorgan)');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('Payment settled and cleared into operating cash.');

  if (!isOpen) return null;

  const currentSale = sales.find((s) => s.id === invoiceId) || preselectedSale || sales[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSale) return;
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) return;

    const newPayment: FinancePaymentReceived = {
      id: `pay_${Date.now()}`,
      tenantId: tenant.id,
      receiptNumber: `REC-2026-${Math.floor(100 + Math.random() * 900)}`,
      invoiceNumber: currentSale.invoiceNumber,
      clientName: currentSale.clientName,
      matterTitle: currentSale.matterTitle,
      paymentDate,
      amount: amt,
      paymentMethod,
      referenceNumber,
      status: 'Cleared',
      depositedToAccount,
      recordedBy: currentUser.name,
      notes,
    };

    onSubmit(newPayment);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Record Client Payment Received</h3>
            <p className="text-xs text-slate-500 mt-0.5">Post funds remittance and generate formal receipt</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Select Invoice</label>
            <select
              value={invoiceId}
              onChange={(e) => {
                setInvoiceId(e.target.value);
                const s = sales.find((sale) => sale.id === e.target.value);
                if (s) setAmount(s.balanceDue.toString());
              }}
              className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
            >
              {sales.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.invoiceNumber} - {s.clientName} (Bal: ${s.balanceDue.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          {currentSale && (
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="flex justify-between text-slate-500 font-medium">
                <span>Invoice Total:</span>
                <span className="font-mono text-slate-900 font-bold">${currentSale.totalAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-500 font-medium">
                <span>Current Balance Due:</span>
                <span className="font-mono font-bold text-amber-600">${currentSale.balanceDue.toLocaleString()}</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Amount Received ($)</label>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-50 text-emerald-600 font-mono font-bold border border-slate-200 focus:bg-white focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20"
                required
              />
            </div>
            <div>
              <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Payment Date</label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
              >
                <option value="Wire Transfer">Wire Transfer</option>
                <option value="IOLTA Trust Drawdown">IOLTA Trust Drawdown</option>
                <option value="ACH Direct Debit">ACH Direct Debit</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Cheque">Cheque</option>
                <option value="Escrow Release">Escrow Release</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Reference # / Trx ID</label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 font-mono font-medium border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Deposit Destination Account</label>
            <select
              value={depositedToAccount}
              onChange={(e) => setDepositedToAccount(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
            >
              <option value="Operating Cash Bank (JPMorgan)">Operating Cash Bank (JPMorgan)</option>
              <option value="Merchant Settlement Bank">Merchant Settlement Bank (Stripe/Card)</option>
              <option value="Escrow Holding Account">Escrow Holding Account</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Remittance Memo / Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-md shadow-emerald-600/20 transition-colors"
            >
              Confirm & Post Receipt
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==========================================
// 5. GENERIC DOCUMENT PREVIEW MODAL
// ==========================================
export const DocumentPreviewModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  documentType: 'quotation' | 'estimate' | 'invoice' | 'credit_note' | 'payment_received';
  data: any;
  tenant: Tenant;
  currentUser?: AppUser;
}> = ({ isOpen, onClose, documentType, data, tenant, currentUser }) => {
  if (!isOpen || !data) return null;

  const getDocTitle = () => {
    switch (documentType) {
      case 'quotation':
        return `LEGAL FEE QUOTATION: ${data.quotationNumber}`;
      case 'estimate':
        return `PRELIMINARY BUDGET ESTIMATE: ${data.estimateNumber}`;
      case 'invoice':
        return `PROFESSIONAL FEE INVOICE: ${data.invoiceNumber}`;
      case 'credit_note':
        return `CREDIT NOTE MEMORANDUM: ${data.creditNoteNumber}`;
      case 'payment_received':
        return `OFFICIAL REMITTANCE RECEIPT: ${data.receiptNumber}`;
      default:
        return 'LEGAL DOCUMENT';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">{getDocTitle()}</h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200">
              {data.status || 'Active'}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => window.print()}
              className="p-1.5 rounded-xl bg-slate-100 text-slate-700 hover:text-slate-900 hover:bg-slate-200 transition-all flex items-center space-x-1.5 text-xs font-semibold px-2.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Formal Printable Document Layout */}
        <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-6 text-xs text-slate-700 shadow-xs">
          {/* Law Firm Header */}
          <div className="flex justify-between items-start border-b border-slate-200 pb-4">
            <div>
              <div className="text-base font-bold text-slate-900 tracking-wide">{tenant.firmName}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Barristers, Solicitors & Commercial Advocates</div>
              <div className="text-[10px] text-slate-400 mt-1">
                Attorney Reg: BAR-{tenant.id.toUpperCase()} • Client Trust Account Monitored
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono text-cyan-600 font-bold text-sm">
                {data.quotationNumber || data.estimateNumber || data.invoiceNumber || data.profileNumber || data.creditNoteNumber || data.receiptNumber}
              </div>
              <div className="text-slate-500 mt-0.5">Date: {data.issueDate || data.createdDate || data.paymentDate || data.startDate}</div>
              {data.dueDate && <div className="text-amber-600 font-medium">Due: {data.dueDate}</div>}
              {data.expiryDate && <div className="text-amber-600 font-medium">Valid Until: {data.expiryDate}</div>}
              {data.validUntil && <div className="text-amber-600 font-medium">Valid Until: {data.validUntil}</div>}
            </div>
          </div>

          {/* Client & Matter Details */}
          <div className="grid grid-cols-2 gap-4 p-3.5 rounded-xl bg-white border border-slate-200">
            <div>
              <span className="text-slate-400 uppercase tracking-wider text-[10px] font-semibold">Client / Recipient:</span>
              <div className="text-slate-900 font-bold text-sm mt-0.5 flex items-center space-x-1.5">
                <span>{data.clientName}</span>
                {data.isExternalClient && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                    External
                  </span>
                )}
              </div>
              {data.clientEmail && (
                <div className="text-slate-500 font-mono text-[11px] mt-0.5">Email: {data.clientEmail}</div>
              )}
              {data.clientPhone && (
                <div className="text-slate-500 font-mono text-[11px] mt-0.5">Tel: {data.clientPhone}</div>
              )}
              <div className="text-slate-500 text-[11px] mt-0.5">Engagement: {data.matterTitle}</div>
            </div>
            <div>
              <span className="text-slate-400 uppercase tracking-wider text-[10px] font-semibold">Counsel / Representative:</span>
              <div className="text-slate-900 font-semibold mt-0.5">{data.responsibleAttorney || data.recordedBy || data.approvedBy}</div>
              <div className="text-slate-500 text-[11px] mt-0.5">Practice: {data.practiceArea || 'Commercial'}</div>
            </div>
          </div>

          {/* Document Content Specifics */}
          {documentType === 'quotation' && (
            <div className="space-y-3">
              <div>
                <span className="text-slate-500 font-semibold uppercase text-[10px] tracking-wider">Scope of Representation:</span>
                <p className="text-slate-800 mt-1 leading-relaxed p-3 rounded-xl bg-white border border-slate-200">
                  {data.scopeOfWork}
                </p>
              </div>
              <div className="space-y-1.5 p-3 rounded-xl bg-white border border-slate-200 font-mono">
                <div className="flex justify-between text-slate-600">
                  <span>Professional Services Fee:</span>
                  <span className="text-slate-900 font-medium">${data.feeAmount?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Estimated Out-of-Pocket Disbursements:</span>
                  <span className="text-slate-900 font-medium">${data.disbursements?.toLocaleString()}</span>
                </div>
                <div className="border-t border-slate-200 pt-1.5 flex justify-between font-bold text-slate-900 text-sm">
                  <span>Total Quoted Amount:</span>
                  <span>${data.totalAmount?.toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}

          {documentType === 'estimate' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center text-slate-700 font-mono p-3 rounded-xl bg-white border border-slate-200">
                <span>Rate Basis:</span>
                <span className="font-semibold text-slate-900">{data.estimatedHours} Billable Hours @ ${data.hourlyRate}/hour</span>
              </div>
              {data.phases && (
                <div className="space-y-2">
                  <span className="text-slate-500 font-semibold uppercase text-[10px] tracking-wider">Milestone Breakdown:</span>
                  {data.phases.map((phase: any, i: number) => (
                    <div key={i} className="flex justify-between items-center p-2.5 rounded-xl bg-white border border-slate-200 font-mono text-[11px]">
                      <span className="text-slate-800">{phase.phaseName} ({phase.hours} hrs)</span>
                      <span className="font-bold text-cyan-600">${phase.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="border-t border-slate-200 pt-2 flex justify-between font-bold text-slate-900 text-sm font-mono">
                <span>Total Estimated Project Cap:</span>
                <span>${data.totalAmount?.toLocaleString()}</span>
              </div>
            </div>
          )}

          {documentType === 'invoice' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5 font-mono">
                <div className="flex justify-between text-slate-600">
                  <span>Counsel Professional Services:</span>
                  <span className="text-slate-900 font-medium">${data.feeAmount?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Direct Disbursements & Filing Fees:</span>
                  <span className="text-slate-900 font-medium">${data.disbursements?.toLocaleString()}</span>
                </div>
                <div className="border-t border-slate-200 pt-1.5 flex justify-between font-bold text-slate-900 text-sm">
                  <span>Total Invoiced:</span>
                  <span>${data.totalAmount?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-emerald-600">
                  <span>Remittances Paid / Settled:</span>
                  <span>-${data.paidAmount?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-bold text-amber-600 border-t border-slate-200 pt-1.5 text-sm">
                  <span>Remaining Balance Due:</span>
                  <span>${data.balanceDue?.toLocaleString()}</span>
                </div>
              </div>
              {data.notes && (
                <div className="p-3 rounded-xl bg-white border border-slate-200">
                  <span className="text-slate-500 font-semibold uppercase text-[10px]">Billing Narrative:</span>
                  <p className="text-slate-700 mt-1 italic">{data.notes}</p>
                </div>
              )}
            </div>
          )}

          {documentType === 'credit_note' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500">Original Invoice Applied:</span>
                  <span className="text-cyan-600 font-bold">{data.originalInvoiceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Credit Reason:</span>
                  <span className="text-amber-600 font-semibold">{data.reason}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm">
                  <span className="text-rose-600 font-bold">Credit Memo Total:</span>
                  <span className="text-rose-600 font-bold font-mono">-${data.creditAmount?.toLocaleString()}</span>
                </div>
              </div>
              {data.notes && (
                <div className="p-3 rounded-xl bg-white border border-slate-200">
                  <span className="text-slate-500 font-semibold uppercase text-[10px]">Approval Notes:</span>
                  <p className="text-slate-700 mt-1 italic">{data.notes}</p>
                </div>
              )}
            </div>
          )}

          {documentType === 'payment_received' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500">Settled Against Invoice:</span>
                  <span className="text-cyan-600 font-bold">{data.invoiceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Method of Remittance:</span>
                  <span className="text-slate-800 font-semibold">{data.paymentMethod}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Reference / Clearance ID:</span>
                  <span className="text-slate-700">{data.referenceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Account Deposited:</span>
                  <span className="text-slate-700">{data.depositedToAccount}</span>
                </div>
                <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-bold text-emerald-600">
                  <span>Net Amount Cleared:</span>
                  <span>+${data.amount?.toLocaleString()}</span>
                </div>
              </div>
              <div className="flex items-center space-x-2 text-[11px] text-emerald-700 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Funds received and validated under State Bar IOLTA / Operating accounting guidelines.</span>
              </div>
            </div>
          )}

          {/* Document Sign-off Footer */}
          <div className="border-t border-slate-200 pt-4 flex justify-between items-end text-[10px] text-slate-500">
            <div>
              <div className="font-semibold text-slate-700">Issued by: {tenant.firmName}</div>
              <div>Generated electronically with verified signature token.</div>
            </div>
            <div className="text-right">
              <div className="font-mono font-bold text-slate-700">VERIFIED BY PARTNER</div>
              <div className="text-slate-500">{currentUser?.name || data.responsibleAttorney || data.recordedBy || 'Managing Partner'}</div>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-semibold transition-all shadow-md shadow-cyan-600/20"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
};
