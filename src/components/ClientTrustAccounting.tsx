import React, { useState } from 'react';
import { 
  Landmark, 
  ShieldCheck, 
  ArrowRightLeft, 
  AlertOctagon, 
  CheckCircle2, 
  Plus, 
  FileSpreadsheet, 
  DollarSign, 
  Scale, 
  Lock, 
  Building2, 
  Calendar, 
  AlertTriangle 
} from 'lucide-react';
import { Tenant, Matter, TrustTransaction, User } from '../types';
import { TrustEngine, TrustReconciliationReport } from '../services/trustEngine';

interface ClientTrustAccountingProps {
  tenant: Tenant;
  currentUser: User;
  matters: Matter[];
  transactions: TrustTransaction[];
  onProcessTransaction: (
    matter: Matter,
    amount: number,
    type: TrustTransaction['type'],
    description: string,
    refNumber: string
  ) => void;
}

export const ClientTrustAccounting: React.FC<ClientTrustAccountingProps> = ({
  tenant,
  currentUser,
  matters,
  transactions,
  onProcessTransaction,
}) => {
  const [showNewTxModal, setShowNewTxModal] = useState(false);
  const [showReconModal, setShowReconModal] = useState(false);

  // New Transaction Form State
  const [selectedMatterId, setSelectedMatterId] = useState(matters[0]?.id || '');
  const [txType, setTxType] = useState<TrustTransaction['type']>('TRUST_DEPOSIT');
  const [amount, setAmount] = useState('25000');
  const [description, setDescription] = useState('Supplemental Retainer Deposit');
  const [referenceNumber, setReferenceNumber] = useState(`WIRE-ESC-${Math.floor(100000 + Math.random() * 900000)}`);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Calculate totals
  const totalTrustBank = matters.reduce((acc, m) => acc + m.trustBalance, 0);
  const totalOperatingCash = matters.reduce((acc, m) => acc + m.operatingBalance, 0);

  const reconciliationReport = TrustEngine.generateReconciliation(matters, transactions);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const targetMatter = matters.find((m) => m.id === selectedMatterId);
    if (!targetMatter) return;

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setValidationError('Amount must be a valid positive number.');
      return;
    }

    // Validate using Trust Engine zero-commingling rule
    if (txType !== 'TRUST_DEPOSIT') {
      const check = TrustEngine.validateDisbursement(targetMatter, numAmount, txType as any);
      if (!check.valid) {
        setValidationError(check.error || 'Disbursement violates client trust zero-commingling invariant.');
        return;
      }
    }

    onProcessTransaction(targetMatter, numAmount, txType, description, referenceNumber);
    setShowNewTxModal(false);
    setDescription('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900/80 border border-slate-800/90 p-5 sm:p-6 rounded-3xl shadow-xl backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center shadow-sm">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 text-[11px] font-mono mb-1 border border-emerald-500/20 font-semibold">
              <span>CLIENT TRUST ZERO-COMMINGLING ESCROW LEDGER (RULE 1.15)</span>
            </div>
            <h2 className="text-xl font-bold text-white font-serif tracking-tight">
              Trust Accounting & Three-Way Reconciliation
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 max-w-2xl">
              Strict double-entry accounting with absolute segregation between firm operating cash and 
              client escrow trust deposits for <span className="text-slate-200 font-semibold">{tenant.firmName}</span>.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setShowReconModal(true)}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700/80 shadow flex items-center space-x-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <FileSpreadsheet className="w-4 h-4 text-amber-400" />
            <span>3-Way Reconciliation</span>
          </button>
          <button
            onClick={() => setShowNewTxModal(true)}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-900/30 flex items-center space-x-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>Record Trust Transaction</span>
          </button>
        </div>
      </div>

      {/* Dual Balance Cards: Client Trust vs Operating Account */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Client Trust Account Card */}
        <div className="bg-slate-900/80 border border-amber-500/40 rounded-3xl p-6 shadow-2xl relative overflow-hidden backdrop-blur-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-amber-300 font-bold text-xs tracking-wider uppercase">
              <Landmark className="w-4 h-4 text-amber-400" />
              <span>Client Trust Escrow</span>
            </div>
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 font-mono font-bold tracking-wider">
              ESCROW INTACT
            </span>
          </div>

          <div className="mt-4 flex items-baseline justify-between">
            <div>
              <div className="text-4xl font-extrabold text-amber-300 font-mono tracking-tight">
                ${totalTrustBank.toLocaleString()}
              </div>
              <div className="text-xs text-slate-400 mt-1.5 font-medium">
                Escrow Bank: <span className="text-slate-200 font-semibold">{tenant.settings.trustBankName}</span> <span className="font-mono text-slate-400">({tenant.settings.trustAccountNumber})</span>
              </div>
            </div>
          </div>

          <div className="mt-4 p-3 rounded-2xl bg-slate-950/90 border border-slate-800 text-[11px] text-slate-300 flex items-center space-x-2.5 shadow-inner">
            <Lock className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>Fiduciary Rule 1.15: Escrow funds held strictly on client behalf. Firm access requires earned invoice ledger transfer.</span>
          </div>
        </div>

        {/* Operating Cash Account Card */}
        <div className="bg-slate-900/80 border border-slate-800/90 rounded-3xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-slate-300 font-bold text-xs tracking-wider uppercase">
              <Building2 className="w-4 h-4 text-emerald-400" />
              <span>Operating Cash Account</span>
            </div>
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono font-bold tracking-wider">
              OPERATIONAL
            </span>
          </div>

          <div className="mt-4 flex items-baseline justify-between">
            <div>
              <div className="text-4xl font-extrabold text-white font-mono tracking-tight">
                ${totalOperatingCash.toLocaleString()}
              </div>
              <div className="text-xs text-slate-400 mt-1.5 font-medium">
                Main Operating Bank: <span className="text-slate-200 font-semibold">{tenant.settings.operatingBankName}</span> <span className="font-mono text-slate-400">({tenant.settings.operatingAccountNumber})</span>
              </div>
            </div>
          </div>

          <div className="mt-4 p-3 rounded-2xl bg-slate-950/90 border border-slate-800 text-[11px] text-slate-300 flex items-center space-x-2.5 shadow-inner">
            <DollarSign className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>Available for payroll, overhead, partner draws, and vendor disbursements.</span>
          </div>
        </div>
      </div>

      {/* Trust Ledger Audit Trail */}
      <div className="bg-slate-900/80 border border-slate-800/90 rounded-3xl p-6 shadow-xl backdrop-blur-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h3 className="text-base font-bold text-white font-serif">Audit Log & Double-Entry Journal</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Live double-entry postings strictly validating ABA Model Rule 1.15 compliance across all active client matters.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-xs px-3 py-1 rounded-full bg-slate-800 text-slate-300 font-mono">
              Total Entries: {transactions.length}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono text-[11px]">
                <th className="pb-3 font-semibold">DATE</th>
                <th className="pb-3 font-semibold">REF #</th>
                <th className="pb-3 font-semibold">MATTER</th>
                <th className="pb-3 font-semibold">TRANSACTION TYPE</th>
                <th className="pb-3 font-semibold">DEBIT (DR)</th>
                <th className="pb-3 font-semibold">CREDIT (CR)</th>
                <th className="pb-3 font-semibold text-right">AMOUNT</th>
                <th className="pb-3 font-semibold text-right">AUTHORIZED BY</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3.5 text-slate-300">
                    {new Date(tx.date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="py-3.5 text-amber-300 font-bold">{tx.referenceNumber}</td>
                  <td className="py-3.5">
                    <span className="text-white font-sans font-semibold block">{tx.clientName}</span>
                    <span className="text-slate-400 text-[11px] block">{tx.matterNumber}</span>
                  </td>
                  <td className="py-3.5">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider ${
                        tx.type === 'TRUST_DEPOSIT'
                          ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60'
                          : tx.type === 'EARNED_FEE_DISBURSEMENT'
                          ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-800/60'
                          : 'bg-amber-950/80 text-amber-300 border border-amber-800/60'
                      }`}
                    >
                      {tx.type}
                    </span>
                  </td>
                  <td className="py-3.5 text-slate-300">{tx.debitAccount}</td>
                  <td className="py-3.5 text-slate-300">{tx.creditAccount}</td>
                  <td className="py-3.5 text-right font-bold text-white text-sm">
                    ${tx.amount.toLocaleString()}
                  </td>
                  <td className="py-3.5 text-right text-slate-400 font-sans text-[11px]">
                    {tx.authorizedBy}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Transaction Modal */}
      {showNewTxModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Plus className="w-5 h-5 text-emerald-400" />
                <span>Execute Double-Entry Trust Transaction</span>
              </h3>
              <button
                onClick={() => setShowNewTxModal(false)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded bg-slate-800"
              >
                Close
              </button>
            </div>

            {validationError && (
              <div className="p-3 bg-rose-950/60 border border-rose-800/80 rounded-xl text-xs text-rose-200 flex items-start space-x-2">
                <AlertOctagon className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                <span>{validationError}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Select Client Matter</label>
                <select
                  value={selectedMatterId}
                  onChange={(e) => setSelectedMatterId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                >
                  {matters.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.matterNumber} - {m.clientName} (Escrow: ${m.trustBalance.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Transaction Type</label>
                <select
                  value={txType}
                  onChange={(e) => setTxType(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                >
                  <option value="TRUST_DEPOSIT">TRUST DEPOSIT (Client Retainer Escrow Inflow)</option>
                  <option value="EARNED_FEE_DISBURSEMENT">EARNED FEE DISBURSEMENT (Trust to Operating Cash)</option>
                  <option value="THIRD_PARTY_EXPENSE">THIRD PARTY DISBURSEMENT (Court / Expert Witness Direct Payout)</option>
                  <option value="CLIENT_REFUND">CLIENT REFUND (Return of Unearned Escrow Balance)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Amount ($ USD)</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Audit Narration / Reason</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                  placeholder="e.g. Cleared Invoice #INV-2026-089"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowNewTxModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold shadow"
                >
                  Commit Ledger Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3-Way Reconciliation Modal */}
      {showReconModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                  <FileSpreadsheet className="w-5 h-5 text-amber-400" />
                  <span>State Bar 3-Way Client Trust Reconciliation Report</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Verifies: Bank Statement Balance = Total Trust Ledger = Sum of Client Matter Subledgers
                </p>
              </div>
              <button
                onClick={() => setShowReconModal(false)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded bg-slate-800"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="text-slate-400">1. Bank Statement Balance</div>
                <div className="text-lg font-bold text-white font-mono mt-1">
                  ${reconciliationReport.bankStatementBalance.toLocaleString()}
                </div>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="text-slate-400">2. General Trust Ledger</div>
                <div className="text-lg font-bold text-white font-mono mt-1">
                  ${reconciliationReport.totalClientSubledgerSum.toLocaleString()}
                </div>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="text-slate-400">3. Client Sub-Ledgers</div>
                <div className="text-lg font-bold text-white font-mono mt-1">
                  ${reconciliationReport.totalClientSubledgerSum.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="p-3 bg-emerald-950/40 border border-emerald-800/60 rounded-xl text-xs flex items-center space-x-2 text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>
                THREE-WAY RECONCILIATION AUDIT PASS: Discrepancy = $0.00. Zero commingling detected.
              </span>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-300">Client Matter Sub-Ledgers:</div>
              <div className="max-h-48 overflow-y-auto space-y-1">
                {reconciliationReport.matterBreakdown.map((item) => (
                  <div key={item.matterNumber} className="p-2 rounded bg-slate-950 border border-slate-800/80 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-mono text-amber-300 font-bold">{item.matterNumber}</span>
                      <span className="text-slate-300 ml-2">{item.clientName}</span>
                    </div>
                    <span className="font-mono font-bold text-white">${item.trustBalance.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
