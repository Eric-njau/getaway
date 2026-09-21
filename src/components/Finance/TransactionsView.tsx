import React, { useState, useEffect } from 'react';
import {
  Building2,
  Circle,
  BookOpen,
  Banknote,
  Search,
  Plus,
  Download,
  Printer,
  FileSpreadsheet,
  FileText,
  Clock,
  CheckCircle2,
  ShieldCheck,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRightLeft,
  Calendar,
  X,
  Edit2,
  Trash2,
  DollarSign,
  Landmark,
  TrendingUp,
  Percent,
  Wallet,
  RefreshCw,
  ExternalLink,
  ChevronDown
} from 'lucide-react';
import {
  FinanceGeneralTransaction,
  Tenant,
  User as AppUser,
  Matter,
  TransactionsSubTab,
} from '../../types';
import {
  INITIAL_EXPENSES,
  INITIAL_DEPOSITS,
  INITIAL_TRANSFERS,
  INITIAL_BANK_ACCOUNTS,
  FirmExpense,
  FirmDeposit,
  FirmTransfer,
  FirmBankAccount,
} from '../../data/mockTransactionsData';
import { ExpensesTable } from './transactions/ExpensesTable';
import { DepositsTable } from './transactions/DepositsTable';
import { TransfersTable } from './transactions/TransfersTable';
import { TransactionsReportTable } from './transactions/TransactionsReportTable';
import { ProfitLossGeneralTable } from './transactions/ProfitLossGeneralTable';
import { ProfitLossSummaryTable } from './transactions/ProfitLossSummaryTable';
import { BalanceSheetTable } from './transactions/BalanceSheetTable';
import { BankCashTable } from './transactions/BankCashTable';

interface TransactionsViewProps {
  transactions: FinanceGeneralTransaction[];
  onAddTransaction: (tx: FinanceGeneralTransaction) => void;
  tenant: Tenant;
  currentUser: AppUser;
  matters: Matter[];
  initialCategory?: TransactionsSubTab;
  onCategoryChange?: (category: TransactionsSubTab) => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  transactions,
  onAddTransaction,
  tenant,
  currentUser,
  matters,
  initialCategory = 'expense',
  onCategoryChange,
}) => {
  // Category state (expense, deposit, transfer, report, pnl_general, pnl_summary, balance_sheet, bank_cash)
  const [activeCategory, setActiveCategory] = useState<TransactionsSubTab>(initialCategory);

  useEffect(() => {
    if (initialCategory) {
      setActiveCategory(initialCategory);
    }
  }, [initialCategory]);

  const handleCategorySwitch = (cat: TransactionsSubTab) => {
    setActiveCategory(cat);
    if (onCategoryChange) {
      onCategoryChange(cat);
    }
  };

  // Local collections for the 8 views
  const [expenses, setExpenses] = useState<FirmExpense[]>(INITIAL_EXPENSES);
  const [deposits, setDeposits] = useState<FirmDeposit[]>(INITIAL_DEPOSITS);
  const [transfers, setTransfers] = useState<FirmTransfer[]>(INITIAL_TRANSFERS);
  const [bankAccounts, setBankAccounts] = useState<FirmBankAccount[]>(INITIAL_BANK_ACCOUNTS);

  // Common UI State
  const [searchQuery, setSearchQuery] = useState('');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modals state
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);

  // Expense form state
  const [newExpPayee, setNewExpPayee] = useState('');
  const [newExpCategory, setNewExpCategory] = useState<FirmExpense['category']>('Chambers Lease & Rent');
  const [newExpAccount, setNewExpAccount] = useState('JPMorgan Chase Operating Checking (#4892)');
  const [newExpAmount, setNewExpAmount] = useState('');
  const [newExpTaxDeductible, setNewExpTaxDeductible] = useState(true);
  const [newExpNotes, setNewExpNotes] = useState('');

  // Deposit form state
  const [newDepDepositor, setNewDepDepositor] = useState(matters[0]?.clientName || '');
  const [newDepMatter, setNewDepMatter] = useState(matters[0]?.matterNumber || '');
  const [newDepAccount, setNewDepAccount] = useState('Citibank IOLTA Client Trust Account (#1190)');
  const [newDepMethod, setNewDepMethod] = useState<FirmDeposit['paymentMethod']>('Wire Transfer');
  const [newDepAmount, setNewDepAmount] = useState('');
  const [newDepType, setNewDepType] = useState<FirmDeposit['type']>('Trust Retainer');
  const [newDepNotes, setNewDepNotes] = useState('');

  // Transfer form state
  const [newTrfFrom, setNewTrfFrom] = useState('Citibank IOLTA Client Trust Account (#1190)');
  const [newTrfTo, setNewTrfTo] = useState('JPMorgan Chase Operating Checking (#4892)');
  const [newTrfAmount, setNewTrfAmount] = useState('');
  const [newTrfType, setNewTrfType] = useState<FirmTransfer['type']>('IOLTA Earned Fee Drawdown');
  const [newTrfMatter, setNewTrfMatter] = useState(matters[0]?.matterNumber || '');
  const [newTrfNotes, setNewTrfNotes] = useState('');

  // Notification helper
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Form Submissions
  const handleRecordExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(newExpAmount);
    if (isNaN(amt) || amt <= 0 || !newExpPayee.trim()) {
      showToast('Please enter a valid payee and amount.');
      return;
    }

    const newExp: FirmExpense = {
      id: `exp-${Date.now()}`,
      referenceNumber: `EXP-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString().split('T')[0],
      payee: newExpPayee.trim(),
      category: newExpCategory,
      account: newExpAccount,
      amount: amt,
      taxDeductible: newExpTaxDeductible,
      status: 'Paid',
      notes: newExpNotes || 'General legal practice expense disbursement.',
      authorizedBy: currentUser.name,
    };

    setExpenses((prev) => [newExp, ...prev]);

    // Also add to master transactions
    onAddTransaction({
      id: `tx_${Date.now()}`,
      tenantId: tenant.id,
      date: new Date().toISOString(),
      referenceNumber: newExp.referenceNumber,
      type: 'OPERATING_EXPENSE',
      account: newExpAccount.includes('IOLTA') ? 'IOLTA Trust Bank' : 'Operating Cash Bank',
      description: `${newExp.category} - ${newExp.payee}`,
      amount: amt,
      direction: 'OUTFLOW',
      reconciled: true,
      authorizedBy: currentUser.name,
      category: newExp.category,
    });

    setShowExpenseModal(false);
    setNewExpPayee('');
    setNewExpAmount('');
    setNewExpNotes('');
    showToast(`Expense ${newExp.referenceNumber} recorded successfully.`);
  };

  const handleNewDepositSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(newDepAmount);
    if (isNaN(amt) || amt <= 0 || !newDepDepositor.trim()) {
      showToast('Please provide valid depositor and amount.');
      return;
    }

    const newDep: FirmDeposit = {
      id: `dep-${Date.now()}`,
      referenceNumber: `DEP-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString().split('T')[0],
      depositor: newDepDepositor.trim(),
      matterNumber: newDepMatter,
      matterTitle: matters.find((m) => m.matterNumber === newDepMatter)?.title || 'Legal Matter Advisory',
      account: newDepAccount,
      paymentMethod: newDepMethod,
      amount: amt,
      type: newDepType,
      status: 'Cleared',
      authorizedBy: currentUser.name,
      notes: newDepNotes || 'Client deposit credited to firm ledger.',
    };

    setDeposits((prev) => [newDep, ...prev]);

    onAddTransaction({
      id: `tx_${Date.now()}`,
      tenantId: tenant.id,
      date: new Date().toISOString(),
      referenceNumber: newDep.referenceNumber,
      type: newDepType === 'Trust Retainer' ? 'TRUST_DEPOSIT' : 'OPERATING_INFLOW',
      account: newDepAccount.includes('IOLTA') ? 'IOLTA Trust Bank' : 'Operating Cash Bank',
      clientName: newDepDepositor,
      matterNumber: newDepMatter,
      description: `${newDep.type} from ${newDep.depositor}`,
      amount: amt,
      direction: 'INFLOW',
      reconciled: true,
      authorizedBy: currentUser.name,
      category: newDep.type,
    });

    setShowDepositModal(false);
    setNewDepAmount('');
    setNewDepNotes('');
    showToast(`Deposit ${newDep.referenceNumber} cleared and credited.`);
  };

  const handleNewTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(newTrfAmount);
    if (isNaN(amt) || amt <= 0) {
      showToast('Please enter a valid transfer amount.');
      return;
    }

    if (newTrfFrom === newTrfTo) {
      showToast('Source and destination accounts must be different.');
      return;
    }

    const newTrf: FirmTransfer = {
      id: `trf-${Date.now()}`,
      referenceNumber: `TRF-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString().split('T')[0],
      fromAccount: newTrfFrom,
      toAccount: newTrfTo,
      amount: amt,
      type: newTrfType,
      matterNumber: newTrfMatter,
      authorizedBy: currentUser.name,
      status: 'Completed',
      complianceCheck: true,
      notes: newTrfNotes || 'Audited inter-account financial transfer.',
    };

    setTransfers((prev) => [newTrf, ...prev]);

    setShowTransferModal(false);
    setNewTrfAmount('');
    setNewTrfNotes('');
    showToast(`Transfer ${newTrf.referenceNumber} of $${amt.toLocaleString()} executed with compliance check.`);
  };

  const handleReconcileAccount = (accId: string) => {
    setBankAccounts((prev) =>
      prev.map((acc) =>
        acc.id === accId
          ? {
              ...acc,
              lastReconciled: `${new Date().toISOString().split('T')[0]} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
              status: 'Synced',
            }
          : acc
      )
    );
    showToast('Bank account reconciled successfully against live statement feeds.');
  };

  // CSV Exporter for each view
  const handleExportDataCSV = () => {
    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    let filename = `firm_${activeCategory}_${new Date().toISOString().split('T')[0]}.csv`;

    if (activeCategory === 'expense') {
      headers = ['Ref #', 'Date', 'Payee', 'Category', 'Account', 'Amount', 'Tax Deductible', 'Status'];
      rows = expenses.map((e) => [e.referenceNumber, e.date, `"${e.payee}"`, `"${e.category}"`, `"${e.account}"`, e.amount, e.taxDeductible ? 'YES' : 'NO', e.status]);
    } else if (activeCategory === 'deposit') {
      headers = ['Ref #', 'Date', 'Depositor', 'Matter #', 'Account', 'Method', 'Type', 'Amount', 'Status'];
      rows = deposits.map((d) => [d.referenceNumber, d.date, `"${d.depositor}"`, d.matterNumber || '', `"${d.account}"`, d.paymentMethod, d.type, d.amount, d.status]);
    } else if (activeCategory === 'transfer') {
      headers = ['Ref #', 'Date', 'From Account', 'To Account', 'Type', 'Amount', 'Compliance', 'Status'];
      rows = transfers.map((t) => [t.referenceNumber, t.date, `"${t.fromAccount}"`, `"${t.toAccount}"`, `"${t.type}"`, t.amount, t.complianceCheck ? 'VERIFIED' : 'PENDING', t.status]);
    } else {
      headers = ['Ref #', 'Date', 'Type', 'Account', 'Client / Matter', 'Description', 'Direction', 'Amount', 'Status'];
      rows = transactions.map((t) => [t.referenceNumber, t.date.split('T')[0], t.type, `"${t.account}"`, `"${t.clientName || 'N/A'}"`, `"${t.description}"`, t.direction, t.amount, t.reconciled ? 'Reconciled' : 'Pending']);
    }

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exported ${filename} successfully.`);
  };

  // Filtered lists based on search
  const filteredExpenses = expenses.filter(
    (e) =>
      e.referenceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.payee.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredDeposits = deposits.filter(
    (d) =>
      d.referenceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.depositor.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.matterNumber && d.matterNumber.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredTransfers = transfers.filter(
    (t) =>
      t.referenceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.fromAccount.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.toAccount.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredMasterTransactions = transactions.filter(
    (t) =>
      t.referenceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.clientName && t.clientName.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Financial aggregates
  const totalExpenseAmt = expenses.reduce((acc, curr) => acc + curr.amount, 0);
  const totalDepositAmt = deposits.reduce((acc, curr) => acc + curr.amount, 0);
  const totalTransferAmt = transfers.reduce((acc, curr) => acc + curr.amount, 0);
  const totalBankBalances = bankAccounts.reduce((acc, curr) => acc + curr.balance, 0);

  // Master options list matching Screenshot 418
  const categoryOptions: { id: TransactionsSubTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'expense', label: 'Expense', icon: Circle },
    { id: 'deposit', label: 'Deposit', icon: Circle },
    { id: 'transfer', label: 'Transfer', icon: Circle },
    { id: 'report', label: 'Transactions report', icon: Circle },
    { id: 'pnl_general', label: 'Profit & Loss General', icon: BookOpen },
    { id: 'pnl_summary', label: 'Profit & Loss Summary', icon: BookOpen },
    { id: 'balance_sheet', label: 'Balance Sheet', icon: Circle },
    { id: 'bank_cash', label: 'Bank & Cash', icon: Banknote },
  ];

  return (
    <div className="space-y-4">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-[#00c0ef] text-[#0f1015] px-4 py-2.5 rounded-lg shadow-xl font-medium text-xs flex items-center space-x-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header & Dropdown Section (Hidden on Expense, Deposit, Transfer, Report, P&L General, P&L Summary, Balance Sheet, and Bank & Cash pages per user request) */}
      {activeCategory !== 'expense' && activeCategory !== 'deposit' && activeCategory !== 'transfer' && activeCategory !== 'report' && activeCategory !== 'pnl_general' && activeCategory !== 'pnl_summary' && activeCategory !== 'balance_sheet' && activeCategory !== 'bank_cash' && (
        <div className="bg-[#1a1c26] border border-[#262838] rounded-xl p-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-cyan-400">
                <Building2 className="w-5 h-5 text-[#00c0ef]" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-base font-bold text-white tracking-wide">Transactions</h1>
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-cyan-950/60 text-cyan-400 border border-cyan-500/30">
                    Statutory Ledger
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5 flex items-center space-x-2">
                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Monday 21st September - 2026, Time 12:45:57</span>
                </p>
              </div>
            </div>

            {/* User Requested Dropdown Control */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center space-x-2 bg-[#12131a] px-3 py-1.5 rounded-xl border border-[#2d3044]">
                <label htmlFor="transactions-dropdown" className="text-xs font-semibold text-slate-300">
                  View Category:
                </label>
                <div className="relative">
                  <select
                    id="transactions-dropdown"
                    value={activeCategory}
                    onChange={(e) => handleCategorySwitch(e.target.value as TransactionsSubTab)}
                    className="appearance-none bg-[#202230] text-cyan-400 font-semibold text-xs py-1.5 pl-3 pr-8 rounded-lg border border-cyan-500/40 focus:outline-none focus:ring-1 focus:ring-cyan-400 cursor-pointer shadow-sm"
                  >
                    <option value="expense">Expense</option>
                    <option value="deposit">Deposit</option>
                    <option value="transfer">Transfer</option>
                    <option value="report">Transactions report</option>
                    <option value="pnl_general">Profit & Loss General</option>
                    <option value="pnl_summary">Profit & Loss Summary</option>
                    <option value="balance_sheet">Balance Sheet</option>
                    <option value="bank_cash">Bank & Cash</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-cyan-400 absolute right-2.5 top-2.5 pointer-events-none" />
                </div>
              </div>

              {/* Quick Action Button depending on view */}
              {activeCategory === 'bank_cash' && (
                <button
                  onClick={() => setShowAccountModal(true)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-[#0f1015] bg-[#00c0ef] hover:bg-[#22d3ee] rounded-xl transition-all shadow-md flex items-center space-x-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Link Account</span>
                </button>
              )}
            </div>
          </div>

          {/* Tab Pills Bar for 1-Click Navigation */}
          <div className="flex items-center space-x-1 overflow-x-auto pt-3 mt-3 border-t border-[#262838] scrollbar-none">
            {categoryOptions.map((opt) => {
              const Icon = opt.icon;
              const isActive = activeCategory === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => handleCategorySwitch(opt.id)}
                  className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-cyan-500/20 text-[#00c0ef] font-semibold border border-cyan-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-[#202230]'
                  }`}
                >
                  <Icon
                    className={`${
                      opt.id === 'bank_cash' || opt.id === 'pnl_general' || opt.id === 'pnl_summary'
                        ? 'w-3.5 h-3.5'
                        : 'w-2.5 h-2.5 stroke-[2]'
                    } ${isActive ? 'text-[#00c0ef]' : 'text-slate-500'}`}
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 1. EXPENSE VIEW */}
      {activeCategory === 'expense' && (
        <ExpensesTable
          tenant={tenant}
          currentUser={currentUser}
          matters={matters}
          onExpenseAdded={(newExp) => {
            onAddTransaction({
              id: `tx_${Date.now()}`,
              tenantId: tenant.id,
              date: new Date().toISOString(),
              referenceNumber: newExp.prefix,
              type: 'OPERATING_EXPENSE',
              account: newExp.accountName.includes('IOLTA') ? 'IOLTA Trust Bank' : 'Operating Cash Bank',
              description: `${newExp.category || 'Expense'} - ${newExp.title}`,
              amount: newExp.amount,
              direction: 'OUTFLOW',
              reconciled: newExp.status === 'Paid',
              authorizedBy: currentUser.name,
              category: newExp.category || 'Operating Expense',
            });
            showToast(`Expense ${newExp.prefix} recorded successfully`);
          }}
        />
      )}

      {/* 2. DEPOSIT VIEW - LawFirmHub Pro Standard matching Screenshot (420) */}
      {activeCategory === 'deposit' && (
        <DepositsTable
          tenant={tenant}
          currentUser={currentUser}
          matters={matters}
          onDepositAdded={(newDep) => {
            onAddTransaction({
              id: `tx_${Date.now()}`,
              tenantId: tenant.id,
              date: new Date().toISOString(),
              referenceNumber: newDep.referenceNumber || `DEP-${Date.now().toString().slice(-6)}`,
              type: newDep.account.includes('IOLTA') ? 'TRUST_DEPOSIT' : 'OPERATING_INFLOW',
              account: newDep.account.includes('IOLTA') ? 'IOLTA Trust Bank' : 'Operating Cash Bank',
              description: newDep.name,
              amount: newDep.amount,
              direction: 'INFLOW',
              reconciled: true,
              authorizedBy: currentUser.name,
              category: newDep.tags || 'Deposit Settlement',
            });
            showToast(`Deposit ${newDep.name} recorded successfully`);
          }}
        />
      )}

      {/* 3. TRANSFER VIEW - LawFirmHub Pro Standard matching Screenshot (421) */}
      {activeCategory === 'transfer' && (
        <TransfersTable
          tenant={tenant}
          currentUser={currentUser}
          matters={matters}
          onTransferAdded={(newTrf) => {
            onAddTransaction({
              id: `tx_${Date.now()}`,
              tenantId: tenant.id,
              date: new Date().toISOString(),
              referenceNumber: newTrf.referenceNumber || `TRF-${Date.now().toString().slice(-6)}`,
              type: 'OPERATING_EXPENSE',
              account: 'Operating Cash Bank',
              description: `Transfer from ${newTrf.fromAccount} to ${newTrf.toAccount}`,
              amount: newTrf.amount,
              direction: 'OUTFLOW',
              reconciled: true,
              authorizedBy: currentUser.name,
              category: 'Inter-Account Transfer',
            });
            showToast(`Transfer of KES ${newTrf.amount.toLocaleString()} recorded successfully`);
          }}
        />
      )}

      {/* 4. TRANSACTIONS REPORT VIEW - LawFirmHub Pro Standard matching Screenshots (422)-(425) */}
      {activeCategory === 'report' && (
        <TransactionsReportTable
          tenant={tenant}
          currentUser={currentUser}
          matters={matters}
        />
      )}

      {/* 5. PROFIT & LOSS GENERAL VIEW - LawFirmHub Pro Standard matching Screenshots (426)-(427) */}
      {activeCategory === 'pnl_general' && (
        <ProfitLossGeneralTable
          tenant={tenant}
          currentUser={currentUser}
          matters={matters}
        />
      )}

      {/* 6. PROFIT & LOSS SUMMARY VIEW - LawFirmHub Pro Standard matching Screenshots (429)-(430) */}
      {activeCategory === 'pnl_summary' && (
        <ProfitLossSummaryTable
          tenant={tenant}
          currentUser={currentUser}
          matters={matters}
        />
      )}

      {/* 7. BALANCE SHEET VIEW - LawFirmHub Pro Standard matching Screenshot (431) */}
      {activeCategory === 'balance_sheet' && (
        <BalanceSheetTable
          tenant={tenant}
          currentUser={currentUser}
          matters={matters}
        />
      )}

      {/* 8. BANK & CASH VIEW - LawFirmHub Pro Standard matching Screenshot (432) */}
      {activeCategory === 'bank_cash' && (
        <BankCashTable
          tenant={tenant}
          currentUser={currentUser}
          matters={matters}
        />
      )}

      {/* RECORD EXPENSE MODAL */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#1a1c26] border border-[#262838] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#262838] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Circle className="w-4 h-4 text-cyan-400" />
                <span>Record Law Firm Expense Disbursement</span>
              </h3>
              <button
                onClick={() => setShowExpenseModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRecordExpenseSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Payee / Vendor Name *</label>
                <input
                  type="text"
                  required
                  value={newExpPayee}
                  onChange={(e) => setNewExpPayee(e.target.value)}
                  placeholder="e.g. Supreme Court Milimani Registry"
                  className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Expense Category</label>
                  <select
                    value={newExpCategory}
                    onChange={(e) => setNewExpCategory(e.target.value as any)}
                    className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Chambers Lease & Rent">Chambers Lease & Rent</option>
                    <option value="Court & Registry Fees">Court & Registry Fees</option>
                    <option value="Legal Tech & Subscriptions">Legal Tech & Subscriptions</option>
                    <option value="Expert Retainers">Expert Retainers</option>
                    <option value="Bar Dues & Insurance">Bar Dues & Insurance</option>
                    <option value="Office & Utilities">Office & Utilities</option>
                    <option value="Travel & Deposition">Travel & Deposition</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Amount ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newExpAmount}
                    onChange={(e) => setNewExpAmount(e.target.value)}
                    placeholder="e.g. 4500.00"
                    className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Payment Account</label>
                <select
                  value={newExpAccount}
                  onChange={(e) => setNewExpAccount(e.target.value)}
                  className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="JPMorgan Chase Operating Checking (#4892)">JPMorgan Chase Operating Checking (#4892)</option>
                  <option value="Cashier Vault & Petty Cash (#0012)">Cashier Vault & Petty Cash (#0012)</option>
                  <option value="Citibank IOLTA Client Trust Account (#1190)">Citibank IOLTA Client Trust Account (#1190)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Audit Notes / Reason</label>
                <textarea
                  rows={2}
                  value={newExpNotes}
                  onChange={(e) => setNewExpNotes(e.target.value)}
                  placeholder="e.g. Expedited filing fee for urgent chamber summons application"
                  className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="tax-deductible"
                  checked={newExpTaxDeductible}
                  onChange={(e) => setNewExpTaxDeductible(e.target.checked)}
                  className="rounded bg-[#202230] border-[#2d3044] text-cyan-500 focus:ring-cyan-500"
                />
                <label htmlFor="tax-deductible" className="text-slate-300">
                  Qualifies as 100% Tax Deductible Operating Expense
                </label>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-[#262838]">
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(false)}
                  className="px-4 py-2 bg-[#202230] hover:bg-[#282b3d] text-slate-300 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#00c0ef] hover:bg-[#00acd6] text-[#0f1015] font-bold rounded-xl"
                >
                  Post Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NEW DEPOSIT MODAL */}
      {showDepositModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#1a1c26] border border-[#262838] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#262838] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Circle className="w-4 h-4 text-emerald-400" />
                <span>Record New Client / Ledger Deposit</span>
              </h3>
              <button
                onClick={() => setShowDepositModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleNewDepositSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Depositor / Client Name *</label>
                <input
                  type="text"
                  required
                  value={newDepDepositor}
                  onChange={(e) => setNewDepDepositor(e.target.value)}
                  placeholder="e.g. Apex Global Holdings"
                  className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Deposit Type</label>
                  <select
                    value={newDepType}
                    onChange={(e) => setNewDepType(e.target.value as any)}
                    className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Trust Retainer">Trust Retainer (IOLTA)</option>
                    <option value="Earned Fee Settlement">Earned Fee Settlement</option>
                    <option value="Escrow Holding">Escrow Holding</option>
                    <option value="Capital Injection">Capital Injection</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Amount ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newDepAmount}
                    onChange={(e) => setNewDepAmount(e.target.value)}
                    placeholder="e.g. 25000.00"
                    className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Destination Bank Account</label>
                  <select
                    value={newDepAccount}
                    onChange={(e) => setNewDepAccount(e.target.value)}
                    className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Citibank IOLTA Client Trust Account (#1190)">Citibank IOLTA Client Trust Account (#1190)</option>
                    <option value="JPMorgan Chase Operating Checking (#4892)">JPMorgan Chase Operating Checking (#4892)</option>
                    <option value="Standard Chartered Escrow Holding (#7721)">Standard Chartered Escrow Holding (#7721)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Payment Method</label>
                  <select
                    value={newDepMethod}
                    onChange={(e) => setNewDepMethod(e.target.value as any)}
                    className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Wire Transfer">Wire Transfer</option>
                    <option value="ACH Direct">ACH Direct</option>
                    <option value="Certified Cheque">Certified Cheque</option>
                    <option value="RTGS">RTGS</option>
                    <option value="Credit Card">Credit Card</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Associated Legal Matter</label>
                <select
                  value={newDepMatter}
                  onChange={(e) => setNewDepMatter(e.target.value)}
                  className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="">-- Select Matter (Optional) --</option>
                  {matters.map((m) => (
                    <option key={m.id} value={m.matterNumber}>
                      {m.matterNumber} — {m.title} ({m.clientName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Deposit Notes</label>
                <textarea
                  rows={2}
                  value={newDepNotes}
                  onChange={(e) => setNewDepNotes(e.target.value)}
                  placeholder="Notes or reference wire remittance number"
                  className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-[#262838]">
                <button
                  type="button"
                  onClick={() => setShowDepositModal(false)}
                  className="px-4 py-2 bg-[#202230] hover:bg-[#282b3d] text-slate-300 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-xl"
                >
                  Record Deposit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NEW TRANSFER MODAL */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#1a1c26] border border-[#262838] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#262838] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <ArrowRightLeft className="w-4 h-4 text-cyan-400" />
                <span>Execute Bank Funds Transfer</span>
              </h3>
              <button
                onClick={() => setShowTransferModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleNewTransferSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Transfer Purpose / Type</label>
                <select
                  value={newTrfType}
                  onChange={(e) => setNewTrfType(e.target.value as any)}
                  className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="IOLTA Earned Fee Drawdown">IOLTA Earned Fee Drawdown (Trust to Operating)</option>
                  <option value="Disbursement Reimbursement">Disbursement Reimbursement</option>
                  <option value="Escrow Stakeholder Release">Escrow Stakeholder Release</option>
                  <option value="Inter-Account Liquidity">Inter-Account Liquidity Balance</option>
                  <option value="Client Settlement Payout">Client Settlement Payout</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">From Account (Source)</label>
                  <select
                    value={newTrfFrom}
                    onChange={(e) => setNewTrfFrom(e.target.value)}
                    className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Citibank IOLTA Client Trust Account (#1190)">Citibank IOLTA Client Trust (#1190)</option>
                    <option value="JPMorgan Chase Operating Checking (#4892)">JPMorgan Chase Operating (#4892)</option>
                    <option value="Standard Chartered Escrow Holding (#7721)">Standard Chartered Escrow (#7721)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">To Account (Destination)</label>
                  <select
                    value={newTrfTo}
                    onChange={(e) => setNewTrfTo(e.target.value)}
                    className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="JPMorgan Chase Operating Checking (#4892)">JPMorgan Chase Operating (#4892)</option>
                    <option value="Citibank IOLTA Client Trust Account (#1190)">Citibank IOLTA Client Trust (#1190)</option>
                    <option value="Standard Chartered Escrow Holding (#7721)">Standard Chartered Escrow (#7721)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Transfer Amount ($) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={newTrfAmount}
                  onChange={(e) => setNewTrfAmount(e.target.value)}
                  placeholder="e.g. 15000.00"
                  className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Authority & Notes</label>
                <textarea
                  rows={2}
                  value={newTrfNotes}
                  onChange={(e) => setNewTrfNotes(e.target.value)}
                  placeholder="Reason, invoice reference, or client authorization statement"
                  className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="p-2.5 bg-emerald-950/40 border border-emerald-500/30 rounded-xl text-emerald-400 text-[11px] flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 flex-shrink-0" />
                <span>Automatic Bar compliance checks applied: client trust ledger separation verified.</span>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-[#262838]">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-4 py-2 bg-[#202230] hover:bg-[#282b3d] text-slate-300 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-[#0f1015] font-bold rounded-xl"
                >
                  Execute Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LINK BANK ACCOUNT MODAL */}
      {showAccountModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#1a1c26] border border-[#262838] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#262838] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Banknote className="w-4 h-4 text-cyan-400" />
                <span>Link Commercial Bank Account / Cash Ledger</span>
              </h3>
              <button
                onClick={() => setShowAccountModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-[#14151f] rounded-xl border border-[#262838] space-y-2">
                <span className="font-semibold text-white">Supported Bank Integrations:</span>
                <p className="text-slate-400 text-[11px]">
                  JPMorgan Chase, Citibank Corporate, Standard Chartered, Bank of America, Barclays, and local Central Bank clearing networks.
                </p>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Account Display Name</label>
                <input
                  type="text"
                  placeholder="e.g. Barclays London Escrow GBP"
                  className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Account Type</label>
                  <select className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500">
                    <option>Operating Checking</option>
                    <option>IOLTA Client Trust</option>
                    <option>Commercial Escrow</option>
                    <option>Vault Cash</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">GL Code</label>
                  <input
                    type="text"
                    defaultValue="1050 - Bank Account"
                    className="w-full bg-[#202230] border border-[#2d3044] rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-[#262838]">
                <button
                  type="button"
                  onClick={() => setShowAccountModal(false)}
                  className="px-4 py-2 bg-[#202230] hover:bg-[#282b3d] text-slate-300 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAccountModal(false);
                    showToast('Bank connection initialized and awaiting live credentials.');
                  }}
                  className="px-4 py-2 bg-[#00c0ef] hover:bg-[#00acd6] text-[#0f1015] font-bold rounded-xl"
                >
                  Connect Account
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
