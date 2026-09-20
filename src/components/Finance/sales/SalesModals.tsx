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
  Sparkles
} from 'lucide-react';
import {
  Matter,
  Tenant,
  User as AppUser,
  FinanceSale,
  FinanceQuotation,
  FinanceEstimate,
  FinanceRecurringInvoice,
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
  const [matterId, setMatterId] = useState(matters[0]?.id || '');
  const [clientName, setClientName] = useState(matters[0]?.clientName || '');
  const [feeAmount, setFeeAmount] = useState('50000');
  const [disbursements, setDisbursements] = useState('3500');
  const [expiryDate, setExpiryDate] = useState('2026-10-31');
  const [scopeOfWork, setScopeOfWork] = useState(
    'Formal legal advisory, due diligence investigation, and negotiation of transaction documents.'
  );
  const [notes, setNotes] = useState('Valid for 30 calendar days upon receipt.');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetMatter = matters.find((m) => m.id === matterId);
    const fee = parseFloat(feeAmount) || 0;
    const disb = parseFloat(disbursements) || 0;

    const newQuote: FinanceQuotation = {
      id: `quo_${Date.now()}`,
      tenantId: tenant.id,
      quotationNumber: `QUO-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      clientName: clientName || targetMatter?.clientName || 'Corporate Client',
      matterTitle: targetMatter?.title || 'Legal Advisory Proposal',
      matterNumber: targetMatter?.matterNumber || '2026-PROP-001',
      practiceArea: targetMatter?.practiceArea || 'Commercial Practice',
      issueDate: new Date().toISOString().split('T')[0],
      expiryDate,
      feeAmount: fee,
      disbursements: disb,
      totalAmount: fee + disb,
      status: 'Draft',
      responsibleAttorney: currentUser.name,
      scopeOfWork,
      notes,
    };

    onSubmit(newQuote);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#161722] border border-[#262838] rounded-3xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[#262838] pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <span>Create Legal Fee Quotation</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Formal proposal and fee quote for client sign-off</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-[#202230]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-400 mb-1 font-medium">Select Matter / Prospect</label>
            <select
              value={matterId}
              onChange={(e) => {
                setMatterId(e.target.value);
                const selected = matters.find((m) => m.id === e.target.value);
                if (selected) setClientName(selected.clientName);
              }}
              className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
            >
              {matters.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.matterNumber} - {m.title} ({m.clientName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-medium">Client Legal Entity</label>
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Professional Fees ($)</label>
              <input
                type="number"
                value={feeAmount}
                onChange={(e) => setFeeAmount(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#202230] text-white font-mono border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                required
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Estimated Disbursements ($)</label>
              <input
                type="number"
                value={disbursements}
                onChange={(e) => setDisbursements(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#202230] text-white font-mono border border-[#2d3044] focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-medium">Quotation Expiry Date</label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
              required
            />
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-medium">Scope of Legal Services</label>
            <textarea
              rows={3}
              value={scopeOfWork}
              onChange={(e) => setScopeOfWork(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
              required
            />
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-medium">Terms & Proposal Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-[#262838]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#202230]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-semibold shadow-lg shadow-cyan-500/20"
            >
              Save Quotation
            </button>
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
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#161722] border border-[#262838] rounded-3xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[#262838] pb-3">
          <div>
            <h3 className="text-sm font-bold text-white">Generate Legal Budget Estimate</h3>
            <p className="text-xs text-slate-400 mt-0.5">Define phased estimates, hourly rates, and fee caps</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-[#202230]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-400 mb-1 font-medium">Select Matter</label>
            <select
              value={matterId}
              onChange={(e) => {
                setMatterId(e.target.value);
                const selected = matters.find((m) => m.id === e.target.value);
                if (selected) setClientName(selected.clientName);
              }}
              className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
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
              <label className="block text-slate-400 mb-1 font-medium">Hourly Rate ($)</label>
              <input
                type="number"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#202230] text-white font-mono border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                required
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Estimated Hours</label>
              <input
                type="number"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#202230] text-white font-mono border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                required
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Disbursements ($)</label>
              <input
                type="number"
                value={estimatedDisbursements}
                onChange={(e) => setEstimatedDisbursements(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#202230] text-white font-mono border border-[#2d3044] focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-slate-400 font-medium">Phases & Milestone Budget Allocation</label>
              <button
                type="button"
                onClick={handleAddPhase}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold flex items-center space-x-1"
              >
                <Plus className="w-3 h-3" />
                <span>Add Phase</span>
              </button>
            </div>
            <div className="space-y-2">
              {phases.map((phase, idx) => (
                <div key={idx} className="flex items-center gap-2 p-2.5 rounded-xl bg-[#202230] border border-[#2d3044]">
                  <input
                    type="text"
                    value={phase.phaseName}
                    onChange={(e) => {
                      const updated = [...phases];
                      updated[idx].phaseName = e.target.value;
                      setPhases(updated);
                    }}
                    className="flex-1 px-2 py-1 rounded-lg bg-[#161722] text-white border border-[#262838]"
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
                      className="w-full px-2 py-1 rounded-lg bg-[#161722] text-white font-mono text-right border border-[#262838]"
                      placeholder="Hours"
                    />
                  </div>
                  <span className="text-[10px] text-slate-500">hrs</span>
                  <div className="w-24 text-right font-mono text-cyan-400 font-semibold">
                    ${phase.amount.toLocaleString()}
                  </div>
                  {phases.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemovePhase(idx)}
                      className="p-1 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-medium">Valid Until Date</label>
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
              required
            />
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-medium">Estimate Assumptions & Collars</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-[#262838]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#202230]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-semibold shadow-lg shadow-cyan-500/20"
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
// 3. NEW RECURRING INVOICE MODAL
// ==========================================
export const NewRecurringModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (rec: FinanceRecurringInvoice) => void;
  matters: Matter[];
  tenant: Tenant;
  currentUser: AppUser;
}> = ({ isOpen, onClose, onSubmit, matters, tenant, currentUser }) => {
  const [profileName, setProfileName] = useState('Monthly Corporate General Counsel Retainer');
  const [matterId, setMatterId] = useState(matters[0]?.id || '');
  const [clientName, setClientName] = useState(matters[0]?.clientName || '');
  const [frequency, setFrequency] = useState<'Weekly' | 'Monthly' | 'Quarterly' | 'Annual'>('Monthly');
  const [feeAmount, setFeeAmount] = useState('25000');
  const [disbursements, setDisbursements] = useState('1000');
  const [startDate, setStartDate] = useState('2026-10-01');
  const [totalCycles, setTotalCycles] = useState('12');
  const [paymentMethod, setPaymentMethod] = useState('ACH Direct Debit');
  const [autoSendEmail, setAutoSendEmail] = useState(true);
  const [notes, setNotes] = useState('Covers up to 35 billable hours of general advisory monthly.');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetMatter = matters.find((m) => m.id === matterId);
    const fee = parseFloat(feeAmount) || 0;
    const disb = parseFloat(disbursements) || 0;
    const cycles = totalCycles ? parseInt(totalCycles, 10) : undefined;

    const newRec: FinanceRecurringInvoice = {
      id: `rec_${Date.now()}`,
      tenantId: tenant.id,
      profileNumber: `REC-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      profileName,
      clientName: clientName || targetMatter?.clientName || 'Corporate Client',
      matterTitle: targetMatter?.title || 'General Legal Retainer',
      practiceArea: targetMatter?.practiceArea || 'Corporate & M&A',
      frequency,
      feeAmount: fee,
      disbursements: disb,
      totalAmount: fee + disb,
      startDate,
      nextRunDate: startDate,
      completedCycles: 0,
      totalCycles: cycles,
      status: 'Active',
      autoSendEmail,
      paymentMethod,
      responsibleAttorney: currentUser.name,
      notes,
    };

    onSubmit(newRec);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#161722] border border-[#262838] rounded-3xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[#262838] pb-3">
          <div>
            <h3 className="text-sm font-bold text-white">Create Recurring Retainer Profile</h3>
            <p className="text-xs text-slate-400 mt-0.5">Automate scheduled billing for ongoing legal retainers</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-[#202230]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-400 mb-1 font-medium">Profile Name</label>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
              required
            />
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-medium">Select Matter</label>
            <select
              value={matterId}
              onChange={(e) => {
                setMatterId(e.target.value);
                const selected = matters.find((m) => m.id === e.target.value);
                if (selected) setClientName(selected.clientName);
              }}
              className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
            >
              {matters.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.matterNumber} - {m.title} ({m.clientName})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Frequency</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as any)}
                className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
              >
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Annual">Annual</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Total Cycles (blank = ongoing)</label>
              <input
                type="number"
                value={totalCycles}
                onChange={(e) => setTotalCycles(e.target.value)}
                placeholder="12"
                className="w-full p-2.5 rounded-xl bg-[#202230] text-white font-mono border border-[#2d3044] focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Recurring Fee Amount ($)</label>
              <input
                type="number"
                value={feeAmount}
                onChange={(e) => setFeeAmount(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#202230] text-white font-mono border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                required
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Estimated Disb. ($)</label>
              <input
                type="number"
                value={disbursements}
                onChange={(e) => setDisbursements(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#202230] text-white font-mono border border-[#2d3044] focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Start Date / 1st Run</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                required
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
              >
                <option value="ACH Direct Debit">ACH Direct Debit</option>
                <option value="IOLTA Trust Drawdown">IOLTA Trust Drawdown</option>
                <option value="Wire Transfer">Wire Transfer</option>
                <option value="Credit Card">Credit Card</option>
              </select>
            </div>
          </div>

          <div className="flex items-center space-x-2 pt-1">
            <input
              type="checkbox"
              id="autoEmail"
              checked={autoSendEmail}
              onChange={(e) => setAutoSendEmail(e.target.checked)}
              className="w-4 h-4 rounded text-cyan-500 bg-[#202230] border-[#2d3044] focus:ring-0"
            />
            <label htmlFor="autoEmail" className="text-slate-300">
              Automatically dispatch PDF invoice to client billing contact on each cycle run
            </label>
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-[#262838]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#202230]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-semibold shadow-lg shadow-cyan-500/20"
            >
              Create Retainer Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==========================================
// 4. NEW CREDIT NOTE MODAL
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
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#161722] border border-[#262838] rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-[#262838] pb-3">
          <div>
            <h3 className="text-sm font-bold text-white">Issue Credit Note / Fee Adjustment</h3>
            <p className="text-xs text-slate-400 mt-0.5">Apply courtesy discounts, write-downs, or fee corrections</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-[#202230]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-400 mb-1 font-medium">Select Target Invoice</label>
            <select
              value={invoiceId}
              onChange={(e) => setInvoiceId(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
            >
              {sales.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.invoiceNumber} - {s.clientName} (Bal: ${s.balanceDue.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          {targetSale && (
            <div className="p-3 rounded-2xl bg-[#202230] border border-[#2d3044] space-y-1">
              <div className="text-slate-400">Matter: <span className="text-white font-medium">{targetSale.matterTitle}</span></div>
              <div className="text-slate-400">Current Outstanding Balance: <span className="text-amber-400 font-mono font-bold">${targetSale.balanceDue.toLocaleString()}</span></div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Adjustment Reason</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as any)}
                className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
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
              <label className="block text-slate-400 mb-1 font-medium">Credit Amount ($)</label>
              <input
                type="number"
                value={creditAmount}
                onChange={(e) => setCreditAmount(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#202230] text-rose-400 font-mono font-bold border border-[#2d3044] focus:outline-none focus:border-rose-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-medium">Approval Memo & Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-[#262838]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#202230]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-semibold shadow-lg shadow-rose-500/20"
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
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#161722] border border-[#262838] rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-[#262838] pb-3">
          <div>
            <h3 className="text-sm font-bold text-white">Record Client Payment Received</h3>
            <p className="text-xs text-slate-400 mt-0.5">Post funds remittance and generate formal receipt</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-[#202230]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-400 mb-1 font-medium">Select Invoice</label>
            <select
              value={invoiceId}
              onChange={(e) => {
                setInvoiceId(e.target.value);
                const s = sales.find((sale) => sale.id === e.target.value);
                if (s) setAmount(s.balanceDue.toString());
              }}
              className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
            >
              {sales.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.invoiceNumber} - {s.clientName} (Bal: ${s.balanceDue.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          {currentSale && (
            <div className="p-3 rounded-2xl bg-[#202230] border border-[#2d3044] space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Invoice Total:</span>
                <span className="font-mono text-white">${currentSale.totalAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Current Balance Due:</span>
                <span className="font-mono font-bold text-amber-400">${currentSale.balanceDue.toLocaleString()}</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Amount Received ($)</label>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#202230] text-emerald-400 font-mono font-bold border border-[#2d3044] focus:outline-none focus:border-emerald-500"
                required
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Payment Date</label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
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
              <label className="block text-slate-400 mb-1 font-medium">Reference # / Trx ID</label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#202230] text-white font-mono border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-medium">Deposit Destination Account</label>
            <select
              value={depositedToAccount}
              onChange={(e) => setDepositedToAccount(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
            >
              <option value="Operating Cash Bank (JPMorgan)">Operating Cash Bank (JPMorgan)</option>
              <option value="Merchant Settlement Bank">Merchant Settlement Bank (Stripe/Card)</option>
              <option value="Escrow Holding Account">Escrow Holding Account</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-medium">Remittance Memo / Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-[#262838]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#202230]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-semibold shadow-lg shadow-emerald-500/20"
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
// 6. GENERIC DOCUMENT PREVIEW MODAL
// ==========================================
export const DocumentPreviewModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  documentType: 'quotation' | 'estimate' | 'invoice' | 'recurring' | 'credit_note' | 'payment_received';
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
      case 'recurring':
        return `RETAINER SCHEDULE: ${data.profileNumber}`;
      case 'credit_note':
        return `CREDIT NOTE MEMORANDUM: ${data.creditNoteNumber}`;
      case 'payment_received':
        return `OFFICIAL REMITTANCE RECEIPT: ${data.receiptNumber}`;
      default:
        return 'LEGAL DOCUMENT';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#161722] border border-[#262838] rounded-3xl p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between border-b border-[#262838] pb-3">
          <div className="flex items-center space-x-2">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">{getDocTitle()}</h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              {data.status || 'Active'}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => window.print()}
              className="p-1.5 rounded-xl bg-[#202230] text-slate-300 hover:text-white transition-all flex items-center space-x-1.5 text-xs font-semibold px-2.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-[#202230]">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Formal Printable Document Layout */}
        <div className="p-6 rounded-2xl bg-[#1c1e2d] border border-[#262838] space-y-6 text-xs text-slate-300 shadow-inner">
          {/* Law Firm Header */}
          <div className="flex justify-between items-start border-b border-[#2d3044] pb-4">
            <div>
              <div className="text-base font-bold text-white tracking-wide">{tenant.firmName}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Barristers, Solicitors & Commercial Advocates</div>
              <div className="text-[10px] text-slate-500 mt-1">
                Attorney Reg: BAR-{tenant.id.toUpperCase()} • Client Trust Account Monitored
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono text-cyan-400 font-bold text-sm">
                {data.quotationNumber || data.estimateNumber || data.invoiceNumber || data.profileNumber || data.creditNoteNumber || data.receiptNumber}
              </div>
              <div className="text-slate-400 mt-0.5">Date: {data.issueDate || data.createdDate || data.paymentDate || data.startDate}</div>
              {data.dueDate && <div className="text-amber-400 font-medium">Due: {data.dueDate}</div>}
              {data.expiryDate && <div className="text-amber-400 font-medium">Valid Until: {data.expiryDate}</div>}
              {data.validUntil && <div className="text-amber-400 font-medium">Valid Until: {data.validUntil}</div>}
            </div>
          </div>

          {/* Client & Matter Details */}
          <div className="grid grid-cols-2 gap-4 p-3.5 rounded-xl bg-[#161722] border border-[#262838]">
            <div>
              <span className="text-slate-500 uppercase tracking-wider text-[10px] font-semibold">Client / Recipient:</span>
              <div className="text-white font-bold text-sm mt-0.5">{data.clientName}</div>
              <div className="text-slate-400 text-[11px] mt-0.5">Matter: {data.matterTitle}</div>
            </div>
            <div>
              <span className="text-slate-500 uppercase tracking-wider text-[10px] font-semibold">Counsel / Representative:</span>
              <div className="text-white font-semibold mt-0.5">{data.responsibleAttorney || data.recordedBy || data.approvedBy}</div>
              <div className="text-slate-400 text-[11px] mt-0.5">Practice: {data.practiceArea || 'Commercial'}</div>
            </div>
          </div>

          {/* Document Content Specifics */}
          {documentType === 'quotation' && (
            <div className="space-y-3">
              <div>
                <span className="text-slate-400 font-semibold uppercase text-[10px] tracking-wider">Scope of Representation:</span>
                <p className="text-slate-200 mt-1 leading-relaxed p-3 rounded-xl bg-[#161722] border border-[#262838]">
                  {data.scopeOfWork}
                </p>
              </div>
              <div className="space-y-1.5 p-3 rounded-xl bg-[#161722] border border-[#262838] font-mono">
                <div className="flex justify-between">
                  <span>Professional Services Fee:</span>
                  <span>${data.feeAmount?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Out-of-Pocket Disbursements:</span>
                  <span>${data.disbursements?.toLocaleString()}</span>
                </div>
                <div className="border-t border-[#2d3044] pt-1.5 flex justify-between font-bold text-white text-sm">
                  <span>Total Quoted Amount:</span>
                  <span>${data.totalAmount?.toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}

          {documentType === 'estimate' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center text-slate-300 font-mono p-3 rounded-xl bg-[#161722] border border-[#262838]">
                <span>Rate Basis:</span>
                <span>{data.estimatedHours} Billable Hours @ ${data.hourlyRate}/hour</span>
              </div>
              {data.phases && (
                <div className="space-y-2">
                  <span className="text-slate-400 font-semibold uppercase text-[10px] tracking-wider">Milestone Breakdown:</span>
                  {data.phases.map((phase: any, i: number) => (
                    <div key={i} className="flex justify-between items-center p-2.5 rounded-xl bg-[#161722] border border-[#262838] font-mono text-[11px]">
                      <span className="text-white">{phase.phaseName} ({phase.hours} hrs)</span>
                      <span className="font-bold text-cyan-400">${phase.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="border-t border-[#2d3044] pt-2 flex justify-between font-bold text-white text-sm font-mono">
                <span>Total Estimated Project Cap:</span>
                <span>${data.totalAmount?.toLocaleString()}</span>
              </div>
            </div>
          )}

          {documentType === 'invoice' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#161722] border border-[#262838] space-y-1.5 font-mono">
                <div className="flex justify-between text-slate-300">
                  <span>Counsel Professional Services:</span>
                  <span>${data.feeAmount?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Direct Disbursements & Filing Fees:</span>
                  <span>${data.disbursements?.toLocaleString()}</span>
                </div>
                <div className="border-t border-[#2d3044] pt-1.5 flex justify-between font-bold text-white text-sm">
                  <span>Total Invoiced:</span>
                  <span>${data.totalAmount?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-emerald-400">
                  <span>Remittances Paid / Settled:</span>
                  <span>-${data.paidAmount?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-bold text-amber-400 border-t border-[#2d3044] pt-1.5 text-sm">
                  <span>Remaining Balance Due:</span>
                  <span>${data.balanceDue?.toLocaleString()}</span>
                </div>
              </div>
              {data.notes && (
                <div className="p-3 rounded-xl bg-[#161722] border border-[#262838]">
                  <span className="text-slate-400 font-semibold uppercase text-[10px]">Billing Narrative:</span>
                  <p className="text-slate-300 mt-1 italic">{data.notes}</p>
                </div>
              )}
            </div>
          )}

          {documentType === 'recurring' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#161722] border border-[#262838] space-y-2 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-400">Frequency:</span>
                  <span className="text-cyan-400 font-bold">{data.frequency} Retainer</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Recurring Amount:</span>
                  <span className="text-white font-bold">${data.totalAmount?.toLocaleString()} / cycle</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Completed Billing Cycles:</span>
                  <span className="text-white">{data.completedCycles} {data.totalCycles ? `/ ${data.totalCycles}` : ''}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Preferred Settlement Method:</span>
                  <span className="text-white">{data.paymentMethod}</span>
                </div>
              </div>
              {data.notes && (
                <div className="p-3 rounded-xl bg-[#161722] border border-[#262838]">
                  <span className="text-slate-400 font-semibold uppercase text-[10px]">Retainer Scope Terms:</span>
                  <p className="text-slate-300 mt-1 italic">{data.notes}</p>
                </div>
              )}
            </div>
          )}

          {documentType === 'credit_note' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#161722] border border-[#262838] space-y-2 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-400">Original Invoice Applied:</span>
                  <span className="text-cyan-400 font-bold">{data.originalInvoiceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Credit Reason:</span>
                  <span className="text-amber-400 font-semibold">{data.reason}</span>
                </div>
                <div className="flex justify-between border-t border-[#2d3044] pt-2 text-sm">
                  <span className="text-rose-400 font-bold">Credit Memo Total:</span>
                  <span className="text-rose-400 font-bold font-mono">-${data.creditAmount?.toLocaleString()}</span>
                </div>
              </div>
              {data.notes && (
                <div className="p-3 rounded-xl bg-[#161722] border border-[#262838]">
                  <span className="text-slate-400 font-semibold uppercase text-[10px]">Approval Notes:</span>
                  <p className="text-slate-300 mt-1 italic">{data.notes}</p>
                </div>
              )}
            </div>
          )}

          {documentType === 'payment_received' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#161722] border border-[#262838] space-y-2 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-400">Settled Against Invoice:</span>
                  <span className="text-cyan-400 font-bold">{data.invoiceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Method of Remittance:</span>
                  <span className="text-white font-semibold">{data.paymentMethod}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Reference / Clearance ID:</span>
                  <span className="text-slate-300">{data.referenceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Account Deposited:</span>
                  <span className="text-slate-300">{data.depositedToAccount}</span>
                </div>
                <div className="border-t border-[#2d3044] pt-2 flex justify-between text-sm font-bold text-emerald-400">
                  <span>Net Amount Cleared:</span>
                  <span>+${data.amount?.toLocaleString()}</span>
                </div>
              </div>
              <div className="flex items-center space-x-2 text-[11px] text-emerald-400 bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/20">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Funds received and validated under State Bar IOLTA / Operating accounting guidelines.</span>
              </div>
            </div>
          )}

          {/* Document Sign-off Footer */}
          <div className="border-t border-[#2d3044] pt-4 flex justify-between items-end text-[10px] text-slate-500">
            <div>
              <div>Issued by: {tenant.firmName}</div>
              <div>Generated electronically with verified signature token.</div>
            </div>
            <div className="text-right">
              <div className="font-mono">VERIFIED BY PARTNER</div>
              <div className="text-slate-400">{currentUser?.name || data.responsibleAttorney || data.recordedBy || 'Managing Partner'}</div>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-semibold transition-all shadow-lg shadow-cyan-500/20"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
};
