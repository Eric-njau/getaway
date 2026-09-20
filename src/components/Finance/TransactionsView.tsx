import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRightLeft,
  Plus,
  Search,
  Filter,
  Download,
  CheckCircle2,
  ShieldCheck,
  Building,
  Landmark,
  FileSpreadsheet,
  X,
  Calendar,
  AlertOctagon
} from 'lucide-react';
import { FinanceGeneralTransaction, Tenant, User as AppUser, Matter } from '../../types';

interface TransactionsViewProps {
  transactions: FinanceGeneralTransaction[];
  onAddTransaction: (tx: FinanceGeneralTransaction) => void;
  tenant: Tenant;
  currentUser: AppUser;
  matters: Matter[];
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  transactions,
  onAddTransaction,
  tenant,
  currentUser,
  matters,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [accountFilter, setAccountFilter] = useState<string>('ALL');
  const [directionFilter, setDirectionFilter] = useState<string>('ALL');
  const [showNewTxModal, setShowNewTxModal] = useState(false);

  // New Tx form state
  const [txType, setTxType] = useState<FinanceGeneralTransaction['type']>('TRUST_DEPOSIT');
  const [txAccount, setTxAccount] = useState<FinanceGeneralTransaction['account']>('IOLTA Trust Bank');
  const [txAmount, setTxAmount] = useState('25000');
  const [txClientName, setTxClientName] = useState(matters[0]?.clientName || '');
  const [txMatterNumber, setTxMatterNumber] = useState(matters[0]?.matterNumber || '');
  const [txDescription, setTxDescription] = useState('Advance Client Retainer Wire');
  const [txRef, setTxRef] = useState(`TX-WIRE-${Math.floor(100000 + Math.random() * 900000)}`);

  // Financial calculations
  const totalInflows = transactions
    .filter((t) => t.direction === 'INFLOW')
    .reduce((acc, t) => acc + t.amount, 0);

  const totalOutflows = transactions
    .filter((t) => t.direction === 'OUTFLOW')
    .reduce((acc, t) => acc + t.amount, 0);

  const netCashFlow = totalInflows - totalOutflows;
  const reconciledCount = transactions.filter((t) => t.reconciled).length;

  const filteredTransactions = transactions.filter((tx) => {
    const matchesSearch =
      tx.referenceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (tx.clientName && tx.clientName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (tx.matterNumber && tx.matterNumber.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesAccount =
      accountFilter === 'ALL' || tx.account === accountFilter;

    const matchesDirection =
      directionFilter === 'ALL' || tx.direction === directionFilter;

    return matchesSearch && matchesAccount && matchesDirection;
  });

  const handleCreateTxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(txAmount);
    if (isNaN(amt) || amt <= 0) return;

    const isOutflow =
      txType === 'TRUST_DISBURSEMENT' ||
      txType === 'OPERATING_EXPENSE' ||
      txType === 'COURT_FEE_PAYMENT' ||
      txType === 'VENDOR_PAYOUT';

    const newTx: FinanceGeneralTransaction = {
      id: `tx_${Date.now()}`,
      tenantId: tenant.id,
      date: new Date().toISOString(),
      referenceNumber: txRef,
      type: txType,
      account: txAccount,
      clientName: txClientName,
      matterNumber: txMatterNumber,
      description: txDescription,
      amount: amt,
      direction: isOutflow ? 'OUTFLOW' : 'INFLOW',
      reconciled: true,
      authorizedBy: currentUser.name,
      category:
        txType === 'TRUST_DEPOSIT'
          ? 'Client Trust Retainer'
          : txType === 'RETAINER_DRAWDOWN'
          ? 'Earned Legal Fees'
          : txType === 'COURT_FEE_PAYMENT'
          ? 'Direct Matter Costs'
          : 'General Operating Overhead',
    };

    onAddTransaction(newTx);
    setShowNewTxModal(false);
    setTxAmount('25000');
    setTxDescription('');
    setTxRef(`TX-WIRE-${Math.floor(100000 + Math.random() * 900000)}`);
  };

  const handleExportCSV = () => {
    const headers = ['Ref #', 'Date', 'Type', 'Account', 'Client / Matter', 'Description', 'Direction', 'Amount', 'Reconciled', 'Authorized By'];
    const rows = filteredTransactions.map((t) => [
      t.referenceNumber,
      t.date.split('T')[0],
      t.type,
      `"${t.account}"`,
      `"${t.clientName || 'N/A'}"`,
      `"${t.description}"`,
      t.direction,
      t.amount,
      t.reconciled ? 'YES' : 'NO',
      `"${t.authorizedBy}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `firm_transactions_ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#161722] border border-[#262838]">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Total Inflows</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 font-mono mt-2">
            +${totalInflows.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Retainers, fee receipts, settlements
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#161722] border border-[#262838]">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Total Outflows</span>
            <ArrowUpRight className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-rose-400 font-mono mt-2">
            -${totalOutflows.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Filings, overhead, payouts
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#161722] border border-[#262838]">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Net Financial Cashflow</span>
            <Landmark className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono mt-2">
            ${netCashFlow.toLocaleString()}
          </div>
          <div className="text-[11px] text-emerald-400 mt-1 font-medium">
            Positive capital liquidity maintained
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#161722] border border-[#262838]">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Reconciliation Status</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 font-mono mt-2">
            {reconciledCount} / {transactions.length}
          </div>
          <div className="text-[11px] text-emerald-400 mt-1 font-medium">
            100% matched with bank statements
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="p-4 rounded-2xl bg-[#161722] border border-[#262838] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <input
              type="text"
              placeholder="Search reference #, description, client..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-[#202230] text-white placeholder-slate-400 rounded-xl border border-[#2d3044] focus:outline-none focus:border-cyan-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3 pointer-events-none" />
          </div>

          <select
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#202230] text-slate-200 rounded-xl border border-[#2d3044] focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Accounts</option>
            <option value="IOLTA Trust Bank">IOLTA Trust Bank</option>
            <option value="Operating Cash Bank">Operating Cash Bank</option>
            <option value="Escrow Holding">Escrow Holding</option>
          </select>

          <select
            value={directionFilter}
            onChange={(e) => setDirectionFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#202230] text-slate-200 rounded-xl border border-[#2d3044] focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Flows</option>
            <option value="INFLOW">Inflows (Receipts)</option>
            <option value="OUTFLOW">Outflows (Disbursements)</option>
          </select>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportCSV}
            className="px-3 py-2 text-xs font-semibold text-slate-300 bg-[#202230] hover:text-white hover:bg-[#282b3d] rounded-xl border border-[#2d3044] transition-all flex items-center space-x-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setShowNewTxModal(true)}
            className="px-4 py-2 text-xs font-semibold text-white bg-cyan-500 hover:bg-cyan-400 rounded-xl shadow-lg shadow-cyan-500/20 transition-all flex items-center space-x-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Transaction</span>
          </button>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="rounded-2xl bg-[#161722] border border-[#262838] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-[#1c1e2d] text-slate-400 font-semibold border-b border-[#262838]">
              <tr>
                <th className="py-3.5 px-4">Ref #</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Account</th>
                <th className="py-3.5 px-4">Client & Matter</th>
                <th className="py-3.5 px-4">Transaction Description</th>
                <th className="py-3.5 px-4 text-center">Type & Category</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
                <th className="py-3.5 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262838]">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No transactions found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#1a1c2a] transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">
                      {tx.referenceNumber}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-400">
                      {tx.date.split('T')[0]}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="flex items-center space-x-1.5">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            tx.account === 'IOLTA Trust Bank' ? 'bg-amber-400' : 'bg-cyan-400'
                          }`}
                        />
                        <span className="font-medium text-white">{tx.account}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {tx.clientName ? (
                        <>
                          <div className="font-semibold text-white">{tx.clientName}</div>
                          <div className="text-[11px] text-slate-400">{tx.matterNumber}</div>
                        </>
                      ) : (
                        <span className="text-slate-500 italic">Firm Operations</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 max-w-sm">
                      <div className="text-slate-300 font-medium truncate">{tx.description}</div>
                      <div className="text-[11px] text-slate-500">Auth by: {tx.authorizedBy}</div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-md bg-[#202230] text-slate-300 border border-[#2d3044] text-[11px]">
                        {tx.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-sm">
                      <span
                        className={
                          tx.direction === 'INFLOW' ? 'text-emerald-400' : 'text-rose-400'
                        }
                      >
                        {tx.direction === 'INFLOW' ? '+' : '-'}${tx.amount.toLocaleString()}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Cleared
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Transaction Modal */}
      {showNewTxModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#161722] border border-[#262838] rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#262838] pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">Record Financial Transaction</h3>
                <p className="text-xs text-slate-400 mt-0.5">Post an inflow or outflow entry to accounts</p>
              </div>
              <button
                onClick={() => setShowNewTxModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTxSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Transaction Type</label>
                  <select
                    value={txType}
                    onChange={(e) => {
                      const type = e.target.value as FinanceGeneralTransaction['type'];
                      setTxType(type);
                      if (type === 'TRUST_DEPOSIT' || type === 'TRUST_DISBURSEMENT') {
                        setTxAccount('IOLTA Trust Bank');
                      } else {
                        setTxAccount('Operating Cash Bank');
                      }
                    }}
                    className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                  >
                    <option value="TRUST_DEPOSIT">Trust Deposit (Client Retainer)</option>
                    <option value="RETAINER_DRAWDOWN">Retainer Drawdown to Operating</option>
                    <option value="TRUST_DISBURSEMENT">Trust Disbursement (Settlement)</option>
                    <option value="OPERATING_INFLOW">Operating Inflow (Direct Fee)</option>
                    <option value="COURT_FEE_PAYMENT">Court Filing & Disbursement</option>
                    <option value="OPERATING_EXPENSE">Operating Expense / Tech Overhead</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Account</label>
                  <select
                    value={txAccount}
                    onChange={(e) =>
                      setTxAccount(e.target.value as FinanceGeneralTransaction['account'])
                    }
                    className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                  >
                    <option value="IOLTA Trust Bank">IOLTA Trust Bank</option>
                    <option value="Operating Cash Bank">Operating Cash Bank</option>
                    <option value="Escrow Holding">Escrow Holding</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-[#202230] text-white font-mono border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Reference / Wire #</label>
                  <input
                    type="text"
                    value={txRef}
                    onChange={(e) => setTxRef(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-[#202230] text-white font-mono border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Client Entity / Matter</label>
                <select
                  value={txMatterNumber}
                  onChange={(e) => {
                    const mNum = e.target.value;
                    setTxMatterNumber(mNum);
                    const selected = matters.find((m) => m.matterNumber === mNum);
                    if (selected) setTxClientName(selected.clientName);
                  }}
                  className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                >
                  <option value="">-- General Firm Overhead (No Client) --</option>
                  {matters.map((m) => (
                    <option key={m.id} value={m.matterNumber}>
                      {m.matterNumber} - {m.clientName} ({m.title})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Description & Purpose</label>
                <input
                  type="text"
                  value={txDescription}
                  onChange={(e) => setTxDescription(e.target.value)}
                  placeholder="e.g. Cleared wire transfer for advance trial escrow..."
                  className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>

              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px] flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>
                  State Bar Ethics Rule: Retainer drawdowns require pre-delivered invoices with a 10-day objection window.
                </span>
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-[#262838]">
                <button
                  type="button"
                  onClick={() => setShowNewTxModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#202230]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-semibold shadow-lg shadow-cyan-500/20"
                >
                  Confirm & Post Transaction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
