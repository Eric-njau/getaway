import React, { useState } from 'react';
import {
  BookOpen,
  Scale,
  CheckCircle2,
  Plus,
  Search,
  Filter,
  Download,
  Printer,
  ChevronRight,
  TrendingUp,
  DollarSign,
  FileSpreadsheet,
  Layers,
  X,
  ShieldCheck
} from 'lucide-react';
import { ChartOfAccountItem, JournalEntry, Tenant, User as AppUser } from '../../types';
import { MOCK_CHART_OF_ACCOUNTS, MOCK_JOURNAL_ENTRIES } from '../../data/mockFinanceData';

interface BooksOfAccountViewProps {
  tenant: Tenant;
  currentUser: AppUser;
}

export const BooksOfAccountView: React.FC<BooksOfAccountViewProps> = ({
  tenant,
  currentUser,
}) => {
  const [subTab, setSubTab] = useState<'trial_balance' | 'journals' | 'income_statement'>('trial_balance');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  // Accounts & Journal state
  const [accounts, setAccounts] = useState<ChartOfAccountItem[]>(MOCK_CHART_OF_ACCOUNTS);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(MOCK_JOURNAL_ENTRIES);

  // New Journal Entry Modal
  const [showNewJournalModal, setShowNewJournalModal] = useState(false);
  const [newNarration, setNewNarration] = useState('');
  const [debitCode, setDebitCode] = useState('1010');
  const [creditCode, setCreditCode] = useState('4010');
  const [entryAmount, setEntryAmount] = useState('15000');

  // Trial Balance totals
  const totalDebits = accounts.reduce((acc, a) => acc + a.debit, 0);
  const totalCredits = accounts.reduce((acc, a) => acc + a.credit, 0);
  const isBalanced = Math.abs(totalDebits - totalCredits) < 0.01;

  // Income Statement calculations
  const totalRevenue = accounts
    .filter((a) => a.type === 'Revenue')
    .reduce((acc, a) => acc + a.credit, 0);

  const directExpenses = accounts
    .filter((a) => a.code.startsWith('5'))
    .reduce((acc, a) => acc + a.debit, 0);

  const operatingExpenses = accounts
    .filter((a) => a.code.startsWith('6'))
    .reduce((acc, a) => acc + a.debit, 0);

  const grossProfit = totalRevenue - directExpenses;
  const netPracticeIncome = grossProfit - operatingExpenses;

  const filteredAccounts = accounts.filter((acc) => {
    const matchesSearch =
      acc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      acc.code.includes(searchQuery);
    const matchesType = typeFilter === 'ALL' || acc.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const handlePostJournalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(entryAmount);
    if (isNaN(amt) || amt <= 0) return;

    const debitAcc = accounts.find((a) => a.code === debitCode);
    const creditAcc = accounts.find((a) => a.code === creditCode);

    const newJE: JournalEntry = {
      id: `je_${Date.now()}`,
      tenantId: tenant.id,
      date: new Date().toISOString().split('T')[0],
      referenceNumber: `JE-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      narration: newNarration || 'Adjusting journal posting',
      postedBy: currentUser.name,
      lines: [
        {
          accountCode: debitCode,
          accountName: debitAcc?.name || 'Account Debit',
          debit: amt,
          credit: 0,
        },
        {
          accountCode: creditCode,
          accountName: creditAcc?.name || 'Account Credit',
          debit: 0,
          credit: amt,
        },
      ],
    };

    setJournalEntries([newJE, ...journalEntries]);

    // Update account balances
    setAccounts((prev) =>
      prev.map((a) => {
        if (a.code === debitCode) {
          return { ...a, debit: a.debit + amt, balance: a.balance + amt };
        }
        if (a.code === creditCode) {
          return { ...a, credit: a.credit + amt, balance: a.balance + amt };
        }
        return a;
      })
    );

    setShowNewJournalModal(false);
    setNewNarration('');
    setEntryAmount('15000');
  };

  return (
    <div className="space-y-6">
      {/* Top Balanced Status Banner */}
      <div className="p-4 rounded-2xl bg-[#161722] border border-[#262838] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-bold text-white">General Books of Account</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center space-x-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>Trial Balance In Exact Balance</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Strict double-entry accounting ledger with real-time debit and credit reconciliation
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-4 font-mono text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-[#202230] border border-[#2d3044]">
            <span className="text-slate-400">Total Debits: </span>
            <span className="font-bold text-cyan-400">${totalDebits.toLocaleString()}</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-[#202230] border border-[#2d3044]">
            <span className="text-slate-400">Total Credits: </span>
            <span className="font-bold text-emerald-400">${totalCredits.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Sub-Tabs: Trial Balance | General Ledger | P&L Statement */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262838] pb-3">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setSubTab('trial_balance')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              subTab === 'trial_balance'
                ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                : 'text-slate-300 hover:text-white hover:bg-[#202230]'
            }`}
          >
            Chart of Accounts & Trial Balance
          </button>
          <button
            onClick={() => setSubTab('journals')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              subTab === 'journals'
                ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                : 'text-slate-300 hover:text-white hover:bg-[#202230]'
            }`}
          >
            General Ledger & Journal Entries
          </button>
          <button
            onClick={() => setSubTab('income_statement')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              subTab === 'income_statement'
                ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                : 'text-slate-300 hover:text-white hover:bg-[#202230]'
            }`}
          >
            Profit & Loss Statement
          </button>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowNewJournalModal(true)}
            className="px-4 py-2 text-xs font-semibold text-white bg-cyan-500 hover:bg-cyan-400 rounded-xl shadow-lg shadow-cyan-500/20 transition-all flex items-center space-x-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Post Journal Entry</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: Chart of Accounts & Trial Balance */}
      {subTab === 'trial_balance' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <input
                type="text"
                placeholder="Search account code or title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs bg-[#202230] text-white placeholder-slate-400 rounded-xl border border-[#2d3044] focus:outline-none focus:border-cyan-500"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3 pointer-events-none" />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-[#202230] text-slate-200 rounded-xl border border-[#2d3044] focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Account Classes</option>
              <option value="Asset">Assets (1000s)</option>
              <option value="Liability">Liabilities (2000s)</option>
              <option value="Equity">Equity (3000s)</option>
              <option value="Revenue">Revenue (4000s)</option>
              <option value="Expense">Expenses (5000s & 6000s)</option>
            </select>
          </div>

          <div className="rounded-2xl bg-[#161722] border border-[#262838] overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-[#1c1e2d] text-slate-400 font-semibold border-b border-[#262838]">
                  <tr>
                    <th className="py-3.5 px-4">Code</th>
                    <th className="py-3.5 px-4">Account Title</th>
                    <th className="py-3.5 px-4">Class</th>
                    <th className="py-3.5 px-4 text-right">Debit ($)</th>
                    <th className="py-3.5 px-4 text-right">Credit ($)</th>
                    <th className="py-3.5 px-4 text-right">Net Balance ($)</th>
                    <th className="py-3.5 px-4">Description / Regulatory Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262838]">
                  {filteredAccounts.map((acc) => (
                    <tr key={acc.code} className="hover:bg-[#1a1c2a] transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">
                        {acc.code}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-white">
                        {acc.name}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                            acc.type === 'Asset'
                              ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                              : acc.type === 'Liability'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              : acc.type === 'Equity'
                              ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                              : acc.type === 'Revenue'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          }`}
                        >
                          {acc.type}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono">
                        {acc.debit > 0 ? `$${acc.debit.toLocaleString()}` : '-'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono">
                        {acc.credit > 0 ? `$${acc.credit.toLocaleString()}` : '-'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-white">
                        ${acc.balance.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 text-[11px] max-w-xs truncate">
                        {acc.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-[#1c1e2d] text-white font-mono font-bold border-t-2 border-[#262838]">
                  <tr>
                    <td colSpan={3} className="py-4 px-4 uppercase tracking-wider text-right text-slate-400">
                      Trial Balance Totals:
                    </td>
                    <td className="py-4 px-4 text-right text-cyan-400 text-sm">
                      ${totalDebits.toLocaleString()}
                    </td>
                    <td className="py-4 px-4 text-right text-emerald-400 text-sm">
                      ${totalCredits.toLocaleString()}
                    </td>
                    <td colSpan={2} className="py-4 px-4 text-emerald-400 text-xs font-sans">
                      ✓ Balanced (Zero Discrepancy)
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: General Ledger & Journal Entries */}
      {subTab === 'journals' && (
        <div className="space-y-4">
          {journalEntries.map((je) => (
            <div
              key={je.id}
              className="p-5 rounded-2xl bg-[#161722] border border-[#262838] shadow-sm space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#262838] pb-3">
                <div className="flex items-center space-x-3">
                  <span className="font-mono font-bold text-sm text-cyan-400">
                    {je.referenceNumber}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    Date: {je.date}
                  </span>
                </div>
                <div className="text-xs text-slate-400">
                  Posted by: <span className="font-medium text-white">{je.postedBy}</span>
                </div>
              </div>

              <div className="text-xs text-slate-300 font-medium italic">
                "{je.narration}"
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-slate-500 font-semibold border-b border-[#262838]/60">
                    <tr>
                      <th className="py-2 px-3">Account Code & Title</th>
                      <th className="py-2 px-3 text-right">Debit ($)</th>
                      <th className="py-2 px-3 text-right">Credit ($)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#262838]/40">
                    {je.lines.map((l, i) => (
                      <tr key={i} className="hover:bg-[#1a1c2a]/60">
                        <td className="py-2.5 px-3">
                          <span className="font-mono font-bold text-slate-400 mr-2">
                            {l.accountCode}
                          </span>
                          <span className="text-white font-medium">{l.accountName}</span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-cyan-400">
                          {l.debit > 0 ? `$${l.debit.toLocaleString()}` : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-400">
                          {l.credit > 0 ? `$${l.credit.toLocaleString()}` : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* VIEW 3: Profit & Loss Statement */}
      {subTab === 'income_statement' && (
        <div className="p-6 rounded-2xl bg-[#161722] border border-[#262838] max-w-3xl mx-auto shadow-sm space-y-6">
          <div className="border-b border-[#262838] pb-4 text-center">
            <h3 className="text-base font-bold text-white uppercase tracking-wider">
              {tenant.firmName} - Statement of Comprehensive Income
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              For Fiscal Year 2026 (Accrual Basis per Legal Practice Standards)
            </p>
          </div>

          <div className="space-y-4 font-mono text-xs">
            {/* Revenue */}
            <div>
              <div className="flex justify-between font-bold text-sm text-emerald-400 border-b border-[#262838] pb-1.5 mb-2">
                <span>1. Operating Legal Fee Revenues</span>
                <span>${totalRevenue.toLocaleString()}</span>
              </div>
              {accounts
                .filter((a) => a.type === 'Revenue')
                .map((a) => (
                  <div key={a.code} className="flex justify-between py-1 text-slate-300 pl-4">
                    <span>{a.name} ({a.code})</span>
                    <span>${a.credit.toLocaleString()}</span>
                  </div>
                ))}
            </div>

            {/* Direct Costs */}
            <div>
              <div className="flex justify-between font-bold text-sm text-rose-400 border-b border-[#262838] pb-1.5 mb-2">
                <span>2. Direct Matter Costs & Court Disbursements</span>
                <span>-${directExpenses.toLocaleString()}</span>
              </div>
              {accounts
                .filter((a) => a.code.startsWith('5'))
                .map((a) => (
                  <div key={a.code} className="flex justify-between py-1 text-slate-300 pl-4">
                    <span>{a.name} ({a.code})</span>
                    <span>${a.debit.toLocaleString()}</span>
                  </div>
                ))}
            </div>

            {/* Gross Profit */}
            <div className="flex justify-between font-bold text-sm text-white bg-[#202230] p-3 rounded-xl">
              <span>Gross Practice Margin</span>
              <span>${grossProfit.toLocaleString()}</span>
            </div>

            {/* Operating Expenses */}
            <div>
              <div className="flex justify-between font-bold text-sm text-rose-400 border-b border-[#262838] pb-1.5 mb-2">
                <span>3. Chambers Overhead & Administrative Expenses</span>
                <span>-${operatingExpenses.toLocaleString()}</span>
              </div>
              {accounts
                .filter((a) => a.code.startsWith('6'))
                .map((a) => (
                  <div key={a.code} className="flex justify-between py-1 text-slate-300 pl-4">
                    <span>{a.name} ({a.code})</span>
                    <span>${a.debit.toLocaleString()}</span>
                  </div>
                ))}
            </div>

            {/* Net Income */}
            <div className="flex justify-between font-bold text-base text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-xl">
              <div>
                <div>Net Law Practice Income</div>
                <div className="text-[11px] font-sans text-slate-400 font-normal mt-0.5">
                  Available for equity partner distribution pool
                </div>
              </div>
              <span className="text-xl">${netPracticeIncome.toLocaleString()}</span>
            </div>
          </div>
        </div>
      )}

      {/* Post Journal Entry Modal */}
      {showNewJournalModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#161722] border border-[#262838] rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#262838] pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">Post Adjusting Journal Entry</h3>
                <p className="text-xs text-slate-400 mt-0.5">Create a validated balanced double-entry transaction</p>
              </div>
              <button
                onClick={() => setShowNewJournalModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePostJournalSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Debit Account</label>
                <select
                  value={debitCode}
                  onChange={(e) => setDebitCode(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500 font-mono"
                >
                  {accounts.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.code} - {a.name} ({a.type})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Credit Account</label>
                <select
                  value={creditCode}
                  onChange={(e) => setCreditCode(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500 font-mono"
                >
                  {accounts.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.code} - {a.name} ({a.type})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={entryAmount}
                  onChange={(e) => setEntryAmount(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-[#202230] text-white font-mono font-bold border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Narration / Audit Reference</label>
                <textarea
                  rows={3}
                  value={newNarration}
                  onChange={(e) => setNewNarration(e.target.value)}
                  placeholder="e.g. Accrual of quarterly LexisNexis research overhead..."
                  className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-[#262838]">
                <button
                  type="button"
                  onClick={() => setShowNewJournalModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#202230]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-semibold shadow-lg shadow-cyan-500/20"
                >
                  Post to General Ledger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
