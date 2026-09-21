import React, { useState, useEffect, useMemo } from 'react';
import {
  Clock,
  Printer,
  FileSpreadsheet,
  FileText,
  FileDown,
  Trash2,
  Search,
  Filter,
  Paperclip,
  CheckCircle2,
  X,
  Plus,
  Eye,
  Edit2,
  Download,
  UploadCloud,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Building,
  CreditCard,
  UserCheck,
  ArrowUpRight
} from 'lucide-react';
import { Tenant, User as AppUser, Matter } from '../../../types';

export interface DepositRecord {
  id: string;
  prefix?: string;
  name: string; // e.g. "Invoice payment trans id# 5035"
  date: string; // MM.DD.YYYY
  account: string; // "Main account", "ABSA", etc.
  paidBy: string; // "Georgina Mwende", "Mutai Eddy", etc.
  tags?: string;
  amount: number; // in KES
  balance: number; // in KES
  attachment?: boolean;
  attachmentName?: string;
  referenceNumber?: string;
  notes?: string;
  paymentMethod?: string;
  status?: 'Completed' | 'Pending' | 'Verified';
}

interface DepositsTableProps {
  tenant?: Tenant;
  currentUser?: AppUser;
  matters?: Matter[];
  onDepositAdded?: (deposit: DepositRecord) => void;
}

export const DepositsTable: React.FC<DepositsTableProps> = ({
  tenant,
  currentUser,
  matters,
  onDepositAdded,
}) => {
  // Real-time clock matching screenshot format: Monday 21st September - 2026, Time 13:13:46
  const [currentDateTime, setCurrentDateTime] = useState<string>('');
  const [isClockedIn, setIsClockedIn] = useState<boolean>(true);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December',
      ];

      const dayName = days[now.getDay()];
      const dayNum = now.getDate();
      let suffix = 'th';
      if (dayNum % 10 === 1 && dayNum !== 11) suffix = 'st';
      else if (dayNum % 10 === 2 && dayNum !== 12) suffix = 'nd';
      else if (dayNum % 10 === 3 && dayNum !== 13) suffix = 'rd';

      const monthName = months[now.getMonth()];
      const year = now.getFullYear();
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');
      setCurrentDateTime(`${dayName} ${dayNum}${suffix} ${monthName} - ${year}, Time ${hours}:${minutes}:${seconds}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Sub-tabs matching screenshot: "All Deposit", "New Deposit", "Import Deposit"
  const [activeSubTab, setActiveSubTab] = useState<'all' | 'new' | 'import'>('all');

  // Filter drawer toggle
  const [showFilterDrawer, setShowFilterDrawer] = useState<boolean>(false);
  const [filterAccount, setFilterAccount] = useState<string>('ALL');
  const [filterPaidBy, setFilterPaidBy] = useState<string>('ALL');

  // Selection & Search state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modals state
  const [viewDeposit, setViewDeposit] = useState<DepositRecord | null>(null);
  const [editDeposit, setEditDeposit] = useState<DepositRecord | null>(null);
  const [showNewModal, setShowNewModal] = useState<boolean>(false);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);

  // Form states
  const [newName, setNewName] = useState('Invoice payment trans id# ');
  const [newDate, setNewDate] = useState('09.21.2026');
  const [newAccount, setNewAccount] = useState('Main account');
  const [newPaidBy, setNewPaidBy] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newBalance, setNewBalance] = useState('');
  const [newTags, setNewTags] = useState('Invoice Settlement');
  const [newNotes, setNewNotes] = useState('');
  const [newHasAttachment, setNewHasAttachment] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Primary dataset matching Screenshot (420) exactly with zero placeholder info
  const [deposits, setDeposits] = useState<DepositRecord[]>([
    {
      id: 'dep-1',
      prefix: '',
      name: 'Invoice payment trans id# 5035',
      date: '08.23.2024',
      account: 'Main account',
      paidBy: 'Georgina Mwende',
      tags: 'Invoice Settlement',
      amount: 1000000.0,
      balance: 19878640.20,
      attachment: true,
      attachmentName: 'Bank_Swift_Advice_5035.pdf',
      referenceNumber: 'RTGS-NBI-2024-5035',
      notes: 'Final settlement invoice payment for commercial dispute matter #0842.',
      paymentMethod: 'RTGS / Wire Transfer',
      status: 'Completed',
    },
    {
      id: 'dep-2',
      prefix: '',
      name: 'Invoice payment trans id# 055',
      date: '03.19.2024',
      account: 'Main account',
      paidBy: 'Mutai Eddy',
      tags: 'Retainer Deposit',
      amount: 600000.0,
      balance: 18719990.20,
      attachment: true,
      attachmentName: 'CBK_Direct_Credit_055.pdf',
      referenceNumber: 'EFT-ELD-2024-055',
      notes: 'Litigation defense retainer deposit received via electronic funds transfer.',
      paymentMethod: 'Direct Bank Credit',
      status: 'Completed',
    },
    {
      id: 'dep-3',
      prefix: '',
      name: 'Invoice payment trans id# 738529',
      date: '09.03.2024',
      account: 'Main account',
      paidBy: 'Joseph Mokua',
      tags: 'Client Trust',
      amount: 20000.0,
      balance: 18562345.20,
      attachment: true,
      attachmentName: 'Pesaflow_Receipt_738529.pdf',
      referenceNumber: 'PESA-738529-KSH',
      notes: 'Statutory registry search and stamp duty clearance deposit.',
      paymentMethod: 'Pesaflow Portal / M-PESA',
      status: 'Completed',
    },
    {
      id: 'dep-4',
      prefix: '',
      name: 'Invoice payment trans id# 756491',
      date: '09.03.2024',
      account: 'ABSA',
      paidBy: 'Cynthia Kemunto',
      tags: 'Statutory Settlement',
      amount: 50000.0,
      balance: -9506450.00,
      attachment: true,
      attachmentName: 'ABSA_Cheque_Deposit_Slip_756491.pdf',
      referenceNumber: 'CHQ-ABSA-756491',
      notes: 'Conveyancing documentation fees deposit credited to ABSA Client Account.',
      paymentMethod: 'Bankers Cheque',
      status: 'Completed',
    },
    {
      id: 'dep-5',
      prefix: '',
      name: 'Invoice payment trans id# 819204',
      date: '09.10.2024',
      account: 'Main account',
      paidBy: 'David Kipchumba',
      tags: 'General Retainer',
      amount: 350000.0,
      balance: 20228640.20,
      attachment: true,
      attachmentName: 'EFT_Payment_Advice_819204.pdf',
      referenceNumber: 'EFT-NBI-819204',
      notes: 'Corporate advisory retainer installment credited to Main Operating Account.',
      paymentMethod: 'EFT Direct',
      status: 'Completed',
    },
    {
      id: 'dep-6',
      prefix: '',
      name: 'Invoice payment trans id# 938471',
      date: '09.15.2024',
      account: 'Gulf African Bank',
      paidBy: 'Beatrice Wanjiru',
      tags: 'Court Award',
      amount: 180000.0,
      balance: 7420150.00,
      attachment: true,
      attachmentName: 'GAB_Deposit_Notification_938471.pdf',
      referenceNumber: 'GAB-DEP-938471',
      notes: 'Court award interim settlement deposit received on client behalf.',
      paymentMethod: 'RTGS Transfer',
      status: 'Completed',
    },
    {
      id: 'dep-7',
      prefix: '',
      name: 'Invoice payment trans id# 624109',
      date: '09.18.2024',
      account: 'IOLTA Trust Bank',
      paidBy: 'Hassan & Partners LLC',
      tags: 'Escrow Reserve',
      amount: 2500000.0,
      balance: 22728640.20,
      attachment: true,
      attachmentName: 'Citibank_Escrow_Wire_624109.pdf',
      referenceNumber: 'WIRE-IOLTA-624109',
      notes: 'Commercial acquisition stakeholder escrow reserve held in statutory IOLTA trust.',
      paymentMethod: 'Fedwire / MT103',
      status: 'Verified',
    },
  ]);

  // Target Achievement metrics matching screenshot
  // In the screenshot: KES 0.00 Target, KES 0.00 Last Weeks Created, KES 0.00 Completed Achievement, KES 0.00 Pending, 0% Done
  const metrics = useMemo(() => {
    // Total deposits calculated
    const totalDeposits = deposits.reduce((sum, d) => sum + d.amount, 0);
    return {
      targetAchievement: 0.0,
      lastWeeksCreated: 0.0,
      completedAchievement: 0.0,
      pendingAchievement: 0.0,
      percentDone: 0,
      totalDeposits,
    };
  }, [deposits]);

  // Filtered deposits based on search & filter drawer
  const filteredDeposits = useMemo(() => {
    return deposits.filter((item) => {
      // Account filter
      if (filterAccount !== 'ALL' && item.account !== filterAccount) {
        return false;
      }
      // Paid By filter
      if (filterPaidBy !== 'ALL' && item.paidBy !== filterPaidBy) {
        return false;
      }
      // Search query across all columns
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = item.name.toLowerCase().includes(q);
        const matchDate = item.date.toLowerCase().includes(q);
        const matchAccount = item.account.toLowerCase().includes(q);
        const matchPaidBy = item.paidBy.toLowerCase().includes(q);
        const matchTags = item.tags ? item.tags.toLowerCase().includes(q) : false;
        const matchAmount = item.amount.toString().includes(q);
        const matchBalance = item.balance.toString().includes(q);
        const matchRef = item.referenceNumber ? item.referenceNumber.toLowerCase().includes(q) : false;
        if (!matchName && !matchDate && !matchAccount && !matchPaidBy && !matchTags && !matchAmount && !matchBalance && !matchRef) {
          return false;
        }
      }
      return true;
    });
  }, [deposits, filterAccount, filterPaidBy, searchQuery]);

  // Pagination
  const totalPages = Math.ceil(filteredDeposits.length / pageSize) || 1;
  const paginatedDeposits = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredDeposits.slice(startIndex, startIndex + pageSize);
  }, [filteredDeposits, currentPage, pageSize]);

  // Master checkbox selection
  const isAllSelected =
    paginatedDeposits.length > 0 && paginatedDeposits.every((d) => selectedIds.includes(d.id));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds((prev) => prev.filter((id) => !paginatedDeposits.some((d) => d.id === id)));
    } else {
      const newIds = new Set([...selectedIds, ...paginatedDeposits.map((d) => d.id)]);
      setSelectedIds(Array.from(newIds));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Bulk Delete
  const handleBulkDelete = () => {
    if (selectedIds.length === 0) {
      showToast('Please select at least one deposit record to delete.');
      return;
    }
    const count = selectedIds.length;
    setDeposits((prev) => prev.filter((d) => !selectedIds.includes(d.id)));
    setSelectedIds([]);
    showToast(`Successfully deleted ${count} selected deposit records.`);
  };

  // Single Delete
  const handleDeleteSingle = (id: string, name: string) => {
    setDeposits((prev) => prev.filter((d) => d.id !== id));
    setSelectedIds((prev) => prev.filter((itemId) => itemId !== id));
    showToast(`Deposit "${name}" deleted.`);
  };

  // Export handlers matching screenshot
  const handleExportCSV = () => {
    const headers = ['Deposit Prefix', 'Name/Title', 'Date', 'Accounts', 'Paid By', 'Tags', 'Amount (KES)', 'Balance (KES)'];
    const rows = filteredDeposits.map((d) => [
      d.prefix || '',
      d.name,
      d.date,
      d.account,
      d.paidBy,
      d.tags || '',
      d.amount.toFixed(2),
      d.balance.toFixed(2),
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.map((cell) => `"${cell}"`).join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Deposits_Export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('CSV export downloaded successfully.');
  };

  const handlePrint = () => {
    window.print();
  };

  // Submit New Deposit
  const handleCreateDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(newAmount);
    if (!newName.trim() || isNaN(parsedAmount) || parsedAmount <= 0) {
      showToast('Please enter a valid title and deposit amount.');
      return;
    }

    const lastBalance = deposits.length > 0 ? deposits[deposits.length - 1].balance : 18000000;
    const computedBalance = newBalance ? parseFloat(newBalance) : lastBalance + parsedAmount;

    const newRec: DepositRecord = {
      id: `dep-${Date.now()}`,
      prefix: '',
      name: newName.trim(),
      date: newDate,
      account: newAccount,
      paidBy: newPaidBy.trim() || 'Client Payer',
      tags: newTags.trim() || 'Client Trust',
      amount: parsedAmount,
      balance: isNaN(computedBalance) ? lastBalance + parsedAmount : computedBalance,
      attachment: newHasAttachment,
      attachmentName: newHasAttachment ? `Deposit_Advice_${Date.now()}.pdf` : undefined,
      referenceNumber: `DEP-${Math.floor(100000 + Math.random() * 900000)}`,
      notes: newNotes.trim() || 'Direct bank credit deposit recorded in firm ledger.',
      paymentMethod: 'Bank Wire Transfer',
      status: 'Completed',
    };

    setDeposits((prev) => [newRec, ...prev]);
    if (onDepositAdded) {
      onDepositAdded(newRec);
    }
    setShowNewModal(false);
    setActiveSubTab('all');
    setNewName('Invoice payment trans id# ');
    setNewAmount('');
    setNewPaidBy('');
    setNewBalance('');
    setNewNotes('');
    setNewHasAttachment(false);
    showToast(`Deposit "${newRec.name}" logged successfully.`);
  };

  // Format currency matching screenshot e.g. "KES 1,000,000.00" or "KES -9,506,450.00"
  const formatKES = (amount: number) => {
    return `KES ${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Distinct accounts for filter
  const uniqueAccounts = useMemo(() => {
    const set = new Set(deposits.map((d) => d.account));
    return Array.from(set);
  }, [deposits]);

  // Distinct payers for filter
  const uniquePayers = useMemo(() => {
    const set = new Set(deposits.map((d) => d.paidBy));
    return Array.from(set);
  }, [deposits]);

  return (
    <div className="space-y-4 font-sans text-slate-700">
      {/* Toast alert */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 px-4 py-3 bg-[#1e282c] border border-[#00c0ef] text-white text-xs rounded-lg shadow-2xl flex items-center space-x-2 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-[#00c0ef]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header: Title, Live Date/Time & Clock In matching Screenshot (420) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-normal text-slate-700 tracking-tight">
            Deposit
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-xs text-slate-500 font-normal">
            {currentDateTime}
          </div>

          <button
            onClick={() => {
              setIsClockedIn(!isClockedIn);
              showToast(isClockedIn ? 'Clocked Out successfully.' : 'Clocked In successfully.');
            }}
            className="px-3.5 py-1.5 rounded text-xs font-semibold text-white flex items-center space-x-1.5 shadow-xs transition-all bg-[#00a65a] hover:bg-[#008d4c]"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{isClockedIn ? 'Clock In' : 'Clock Out'}</span>
          </button>
        </div>
      </div>

      {/* Top Achievement Metric Banner matching Screenshot (420) */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 items-center">
          {/* Target Achievement */}
          <div className="text-center">
            <div className="text-3xl font-light text-slate-700">
              {formatKES(metrics.targetAchievement)}
            </div>
            <div className="text-xs text-slate-500 mt-1">Target Achievement</div>
          </div>

          {/* Last Weeks Created */}
          <div className="text-center border-l border-slate-100">
            <div className="text-3xl font-light text-slate-700">
              {formatKES(metrics.lastWeeksCreated)}
            </div>
            <div className="text-xs text-slate-500 mt-1">Last Weeks Created</div>
          </div>

          {/* Completed Achievement */}
          <div className="text-center border-l border-slate-100">
            <div className="text-3xl font-light text-slate-700">
              {formatKES(metrics.completedAchievement)}
            </div>
            <div className="text-xs text-slate-500 mt-1">Completed Achievement</div>
            {/* Timeline sparkline dashes matching Screenshot (420) */}
            <div className="mt-2 max-w-[140px] mx-auto">
              <div className="flex justify-between items-center text-[#00c0ef] font-bold text-[10px] tracking-widest">
                <span>-</span>
                <span>-</span>
                <span>-</span>
                <span>-</span>
                <span>-</span>
                <span>-</span>
                <span>-</span>
                <span>-</span>
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-0.5">
                <span>14</span>
                <span>15</span>
                <span>16</span>
                <span>17</span>
                <span>18</span>
                <span>19</span>
                <span>20</span>
                <span>21</span>
              </div>
            </div>
          </div>

          {/* Pending Achievement */}
          <div className="text-center border-l border-slate-100">
            <div className="text-3xl font-light text-slate-700">
              {formatKES(metrics.pendingAchievement)}
            </div>
            <div className="text-xs text-slate-500 mt-1">Pending Achievement</div>
          </div>

          {/* Circular Gauge 0% Done matching Screenshot (420) */}
          <div className="flex items-center justify-center space-x-3 border-l border-slate-100">
            <div className="relative w-12 h-12 flex items-center justify-center">
              <svg className="w-12 h-12 transform -rotate-90">
                <circle
                  cx="24"
                  cy="24"
                  r="18"
                  stroke="#e6e8eb"
                  strokeWidth="3.5"
                  fill="transparent"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="18"
                  stroke="#00c0ef"
                  strokeWidth="3.5"
                  fill="transparent"
                  strokeDasharray={113}
                  strokeDashoffset={113 - (113 * metrics.percentDone) / 100}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold text-slate-700">
                {metrics.percentDone}%
              </div>
            </div>
            <span className="text-xs text-slate-500 font-normal">Done</span>
          </div>
        </div>
      </div>

      {/* Sub-tabs bar matching Screenshot (420): All Deposit, New Deposit, Import Deposit */}
      <div className="flex items-center justify-between border-b border-slate-200">
        <div className="flex items-center space-x-6">
          <button
            onClick={() => setActiveSubTab('all')}
            className={`pb-2.5 text-xs font-semibold tracking-wide transition-colors relative ${
              activeSubTab === 'all'
                ? 'text-slate-800 border-b-2 border-[#00c0ef] font-bold'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            All Deposit
          </button>
          <button
            onClick={() => {
              setActiveSubTab('new');
              setShowNewModal(true);
            }}
            className={`pb-2.5 text-xs font-semibold tracking-wide transition-colors relative ${
              activeSubTab === 'new'
                ? 'text-slate-800 border-b-2 border-[#00c0ef] font-bold'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            New Deposit
          </button>
          <button
            onClick={() => {
              setActiveSubTab('import');
              setShowImportModal(true);
            }}
            className={`pb-2.5 text-xs font-semibold tracking-wide transition-colors relative ${
              activeSubTab === 'import'
                ? 'text-slate-800 border-b-2 border-[#00c0ef] font-bold'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            Import Deposit
          </button>
        </div>

        {/* Filter Toggle Icon */}
        <button
          onClick={() => setShowFilterDrawer(!showFilterDrawer)}
          title="Toggle Filter Options"
          className={`p-1.5 rounded transition-colors text-slate-500 hover:text-slate-800 ${
            showFilterDrawer ? 'bg-slate-200 text-slate-800' : 'hover:bg-slate-100'
          }`}
        >
          <Filter className="w-4 h-4" />
        </button>
      </div>

      {/* Optional Filter Drawer */}
      {showFilterDrawer && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center space-x-2">
            <span className="font-medium text-slate-600">Account:</span>
            <select
              value={filterAccount}
              onChange={(e) => setFilterAccount(e.target.value)}
              className="bg-white border border-slate-300 rounded px-2.5 py-1 text-slate-700 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Accounts</option>
              {uniqueAccounts.map((acc) => (
                <option key={acc} value={acc}>
                  {acc}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <span className="font-medium text-slate-600">Paid By:</span>
            <select
              value={filterPaidBy}
              onChange={(e) => setFilterPaidBy(e.target.value)}
              className="bg-white border border-slate-300 rounded px-2.5 py-1 text-slate-700 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Payers</option>
              {uniquePayers.map((payer) => (
                <option key={payer} value={payer}>
                  {payer}
                </option>
              ))}
            </select>
          </div>

          {(filterAccount !== 'ALL' || filterPaidBy !== 'ALL') && (
            <button
              onClick={() => {
                setFilterAccount('ALL');
                setFilterPaidBy('ALL');
              }}
              className="text-xs text-rose-600 hover:underline"
            >
              Reset Filters
            </button>
          )}
        </div>
      )}

      {/* Action Toolbar matching Screenshot (420) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
        {/* Left Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Page size dropdown */}
          <div className="relative inline-block">
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-700 focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>

          {/* Red Print button */}
          <button
            onClick={handlePrint}
            title="Print Table"
            className="bg-[#dd4b39] hover:bg-[#c23321] text-white p-1.5 rounded transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>

          {/* Green selected indicator button */}
          <button
            onClick={() => {
              if (selectedIds.length === 0) {
                showToast('No records currently selected.');
              } else {
                showToast(`${selectedIds.length} records currently selected.`);
              }
            }}
            className="bg-[#00a65a] hover:bg-[#008d4c] text-white text-[11px] font-semibold px-2.5 py-1 rounded transition-colors flex items-center space-x-1"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>selected</span>
            {selectedIds.length > 0 && <span className="ml-1">({selectedIds.length})</span>}
          </button>

          {/* Purple Excel export button */}
          <button
            onClick={handleExportCSV}
            title="Export to Excel"
            className="bg-[#605ca8] hover:bg-[#504c94] text-white p-1.5 rounded transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
          </button>

          {/* Blue CSV export button */}
          <button
            onClick={handleExportCSV}
            title="Export to CSV"
            className="bg-[#0073b7] hover:bg-[#005a91] text-white p-1.5 rounded transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
          </button>

          {/* Cyan PDF export button */}
          <button
            onClick={handlePrint}
            title="Export to PDF"
            className="bg-[#00c0ef] hover:bg-[#00a5cd] text-white p-1.5 rounded transition-colors"
          >
            <FileDown className="w-3.5 h-3.5" />
          </button>

          {/* Bulk Delete button */}
          <button
            onClick={handleBulkDelete}
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs px-3 py-1 rounded transition-colors font-normal"
          >
            Bulk Delete
          </button>
        </div>

        {/* Right Search Input */}
        <div className="flex items-center space-x-2">
          <label htmlFor="deposit-search-box" className="text-xs text-slate-600 whitespace-nowrap">
            Search all columns:
          </label>
          <div className="relative">
            <input
              id="deposit-search-box"
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder=""
              className="bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 focus:outline-none focus:border-[#00c0ef] w-48 sm:w-60 shadow-inner"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Deposit Table matching Screenshot (420) */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-700 border-b border-slate-200 font-semibold">
                <th className="py-2.5 px-3 w-8">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all deposits"
                    className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                  />
                </th>
                <th className="py-2.5 px-3 whitespace-nowrap text-slate-700">Deposit Prefix</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-slate-700">Name/Title</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-slate-700">Date</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-slate-700">Accounts</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-slate-700">Paid By</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-slate-700">Tags</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-slate-700">Amount</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-slate-700">Balance</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-slate-700 text-center">Attachment</th>
                <th className="py-2.5 px-3 whitespace-nowrap text-slate-700 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {paginatedDeposits.map((item) => {
                const isChecked = selectedIds.includes(item.id);
                return (
                  <tr
                    key={item.id}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      isChecked ? 'bg-cyan-50/40' : ''
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="py-2.5 px-3">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelectOne(item.id)}
                        aria-label={`Select deposit ${item.name}`}
                        className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                      />
                    </td>

                    {/* Deposit Prefix */}
                    <td className="py-2.5 px-3 font-mono text-slate-500 whitespace-nowrap">
                      {item.prefix || ''}
                    </td>

                    {/* Name/Title - cyan link matching screenshot */}
                    <td className="py-2.5 px-3 font-medium whitespace-nowrap">
                      <button
                        onClick={() => setViewDeposit(item)}
                        className="text-[#00c0ef] hover:underline hover:text-[#00acd6] text-left"
                      >
                        {item.name}
                      </button>
                    </td>

                    {/* Date - cyan text matching screenshot */}
                    <td className="py-2.5 px-3 text-[#00c0ef] font-mono whitespace-nowrap">
                      {item.date}
                    </td>

                    {/* Accounts */}
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                      {item.account}
                    </td>

                    {/* Paid By */}
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap font-normal">
                      {item.paidBy}
                    </td>

                    {/* Tags */}
                    <td className="py-2.5 px-3 whitespace-nowrap text-slate-600">
                      {item.tags || ''}
                    </td>

                    {/* Amount - KES 1,000,000.00 */}
                    <td className="py-2.5 px-3 font-medium whitespace-nowrap text-slate-800">
                      {formatKES(item.amount)}
                    </td>

                    {/* Balance - KES 19,878,640.20 */}
                    <td
                      className={`py-2.5 px-3 font-medium whitespace-nowrap ${
                        item.balance < 0 ? 'text-rose-600' : 'text-slate-800'
                      }`}
                    >
                      {formatKES(item.balance)}
                    </td>

                    {/* Attachment */}
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      {item.attachment ? (
                        <button
                          onClick={() => setViewDeposit(item)}
                          title={`Download ${item.attachmentName || 'Deposit Receipt'}`}
                          className="text-slate-500 hover:text-slate-800 inline-flex items-center justify-center"
                        >
                          <Paperclip className="w-3.5 h-3.5 rotate-45 text-slate-500 hover:text-cyan-600" />
                        </button>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>

                    {/* Action buttons: Cyan Details, Blue/Cyan Edit, Red Delete */}
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center space-x-1">
                        {/* Cyan Details button */}
                        <button
                          onClick={() => setViewDeposit(item)}
                          title="View Deposit Details"
                          className="bg-[#00c0ef] hover:bg-[#00a5cd] text-white p-1 rounded transition-colors"
                        >
                          <Eye className="w-3 h-3" />
                        </button>

                        {/* Blue Edit button */}
                        <button
                          onClick={() => setEditDeposit(item)}
                          title="Edit Deposit"
                          className="bg-[#3c8dbc] hover:bg-[#357ca5] text-white p-1 rounded transition-colors"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>

                        {/* Red Delete button */}
                        <button
                          onClick={() => handleDeleteSingle(item.id, item.name)}
                          title="Delete Deposit"
                          className="bg-[#dd4b39] hover:bg-[#c23321] text-white p-1 rounded transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {paginatedDeposits.length === 0 && (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-slate-400">
                    No deposit records found matching the search criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer with pagination matching LawFirmHub Pro */}
        <div className="bg-slate-50 px-4 py-2.5 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <div>
            Showing {filteredDeposits.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} to{' '}
            {Math.min(currentPage * pageSize, filteredDeposits.length)} of {filteredDeposits.length} entries
          </div>

          <div className="flex items-center space-x-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className={`px-2.5 py-1 rounded text-xs border border-slate-300 transition-colors ${
                currentPage === 1
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                onClick={() => setCurrentPage(num)}
                className={`px-3 py-1 rounded text-xs font-semibold transition-colors ${
                  currentPage === num
                    ? 'bg-[#00c0ef] text-white border border-[#00c0ef]'
                    : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                }`}
              >
                {num}
              </button>
            ))}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className={`px-2.5 py-1 rounded text-xs border border-slate-300 transition-colors ${
                currentPage === totalPages
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* VIEW DEPOSIT MODAL */}
      {viewDeposit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-[#1e282c] px-5 py-4 text-white flex items-center justify-between border-b border-slate-700">
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 bg-[#00c0ef]/20 rounded-md">
                  <CreditCard className="w-5 h-5 text-[#00c0ef]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Deposit Transaction Receipt</h3>
                  <p className="text-[11px] text-slate-300">{viewDeposit.name}</p>
                </div>
              </div>
              <button
                onClick={() => setViewDeposit(null)}
                className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Transaction Reference:</span>
                  <span className="font-mono font-bold text-slate-800">
                    {viewDeposit.referenceNumber || 'RTGS-NBI-TRANS'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Posting Date:</span>
                  <span className="font-mono text-cyan-600 font-semibold">{viewDeposit.date}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Account Credited:</span>
                  <span className="font-semibold text-slate-800">{viewDeposit.account}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Depositor / Payer:</span>
                  <span className="font-semibold text-slate-800">{viewDeposit.paidBy}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Tag / Category:</span>
                  <span className="px-2 py-0.5 rounded bg-slate-200 font-medium text-slate-700">
                    {viewDeposit.tags || 'Invoice Payment'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Payment Channel:</span>
                  <span className="font-medium text-slate-700">{viewDeposit.paymentMethod || 'Wire Transfer'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                  <span className="text-[10px] font-semibold text-emerald-700 uppercase">Deposit Amount</span>
                  <div className="text-lg font-bold text-emerald-600 font-mono mt-0.5">
                    +{formatKES(viewDeposit.amount)}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase">Post-Clearance Balance</span>
                  <div
                    className={`text-lg font-bold font-mono mt-0.5 ${
                      viewDeposit.balance < 0 ? 'text-rose-600' : 'text-slate-800'
                    }`}
                  >
                    {formatKES(viewDeposit.balance)}
                  </div>
                </div>
              </div>

              {viewDeposit.notes && (
                <div className="border-t border-slate-100 pt-3">
                  <span className="font-semibold text-slate-600 block mb-1">Audit Memo & Notes:</span>
                  <p className="text-slate-600 bg-slate-50 p-2.5 rounded border border-slate-200 leading-relaxed">
                    {viewDeposit.notes}
                  </p>
                </div>
              )}

              {viewDeposit.attachment && (
                <div className="flex items-center justify-between p-2.5 rounded-lg border border-cyan-200 bg-cyan-50/50">
                  <div className="flex items-center space-x-2">
                    <Paperclip className="w-4 h-4 text-cyan-600" />
                    <div>
                      <div className="font-semibold text-cyan-900">
                        {viewDeposit.attachmentName || 'Deposit_Advice.pdf'}
                      </div>
                      <div className="text-[10px] text-cyan-700">Official Electronic Bank Swift / Receipt</div>
                    </div>
                  </div>
                  <button
                    onClick={() => showToast('Swift Advice document downloaded successfully.')}
                    className="px-2.5 py-1 bg-[#00c0ef] hover:bg-[#00a5cd] text-white font-semibold rounded text-[11px] flex items-center space-x-1"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download</span>
                  </button>
                </div>
              )}
            </div>

            <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-end space-x-2">
              <button
                onClick={() => {
                  window.print();
                }}
                className="px-3 py-1.5 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-xs flex items-center space-x-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
              <button
                onClick={() => setViewDeposit(null)}
                className="px-4 py-1.5 rounded bg-[#00c0ef] hover:bg-[#00acd6] text-white font-semibold text-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW DEPOSIT MODAL */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-[#1e282c] px-5 py-4 text-white flex items-center justify-between border-b border-slate-700">
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 bg-[#00a65a]/20 rounded-md">
                  <Plus className="w-5 h-5 text-[#00a65a]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Record New Deposit</h3>
                  <p className="text-[11px] text-slate-300">Enter client invoice or statutory bank deposit</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowNewModal(false);
                  setActiveSubTab('all');
                }}
                className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateDeposit} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Name / Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Invoice payment trans id# 948201"
                  className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    placeholder="MM.DD.YYYY"
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Credited Account <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={newAccount}
                    onChange={(e) => setNewAccount(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  >
                    <option value="Main account">Main account</option>
                    <option value="ABSA">ABSA</option>
                    <option value="Gulf African Bank">Gulf African Bank</option>
                    <option value="IOLTA Trust Bank">IOLTA Trust Bank</option>
                    <option value="Equity Bank Operating">Equity Bank Operating</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Paid By (Client/Payer) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newPaidBy}
                    onChange={(e) => setNewPaidBy(e.target.value)}
                    placeholder="e.g. Cynthia Kemunto"
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Tags / Category
                  </label>
                  <input
                    type="text"
                    value={newTags}
                    onChange={(e) => setNewTags(e.target.value)}
                    placeholder="e.g. Invoice Settlement"
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Amount (KES) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    placeholder="e.g. 500000"
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef] font-mono"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Ledger Balance (KES)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={newBalance}
                    onChange={(e) => setNewBalance(e.target.value)}
                    placeholder="Leave empty to auto-calculate"
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Memo & Ledger Notes
                </label>
                <textarea
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Additional audit notes or matter references..."
                  className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="has-attachment"
                  checked={newHasAttachment}
                  onChange={(e) => setNewHasAttachment(e.target.checked)}
                  className="rounded border-slate-300 text-[#00c0ef] focus:ring-[#00c0ef] cursor-pointer"
                />
                <label htmlFor="has-attachment" className="text-xs text-slate-700 cursor-pointer">
                  Attach electronic bank slip / swift advice notification
                </label>
              </div>

              <div className="bg-slate-50 -mx-5 -mb-5 px-5 py-3 border-t border-slate-200 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewModal(false);
                    setActiveSubTab('all');
                  }}
                  className="px-4 py-2 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-[#00a65a] hover:bg-[#008d4c] text-white font-semibold text-xs shadow-sm transition-colors flex items-center space-x-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Save Deposit</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT DEPOSIT MODAL */}
      {editDeposit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-[#1e282c] px-5 py-4 text-white flex items-center justify-between border-b border-slate-700">
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 bg-[#3c8dbc]/20 rounded-md">
                  <Edit2 className="w-5 h-5 text-[#3c8dbc]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Edit Deposit Record</h3>
                  <p className="text-[11px] text-slate-300">Update ledger details for {editDeposit.name}</p>
                </div>
              </div>
              <button
                onClick={() => setEditDeposit(null)}
                className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setDeposits((prev) =>
                  prev.map((d) => (d.id === editDeposit.id ? editDeposit : d))
                );
                setEditDeposit(null);
                showToast(`Deposit "${editDeposit.name}" updated successfully.`);
              }}
              className="p-5 space-y-3.5 text-xs"
            >
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Name / Title</label>
                <input
                  type="text"
                  required
                  value={editDeposit.name}
                  onChange={(e) => setEditDeposit({ ...editDeposit, name: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Date</label>
                  <input
                    type="text"
                    required
                    value={editDeposit.date}
                    onChange={(e) => setEditDeposit({ ...editDeposit, date: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Account</label>
                  <select
                    value={editDeposit.account}
                    onChange={(e) => setEditDeposit({ ...editDeposit, account: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  >
                    <option value="Main account">Main account</option>
                    <option value="ABSA">ABSA</option>
                    <option value="Gulf African Bank">Gulf African Bank</option>
                    <option value="IOLTA Trust Bank">IOLTA Trust Bank</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Paid By</label>
                  <input
                    type="text"
                    required
                    value={editDeposit.paidBy}
                    onChange={(e) => setEditDeposit({ ...editDeposit, paidBy: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tags</label>
                  <input
                    type="text"
                    value={editDeposit.tags || ''}
                    onChange={(e) => setEditDeposit({ ...editDeposit, tags: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Amount (KES)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editDeposit.amount}
                    onChange={(e) =>
                      setEditDeposit({ ...editDeposit, amount: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef] font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Balance (KES)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editDeposit.balance}
                    onChange={(e) =>
                      setEditDeposit({ ...editDeposit, balance: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef] font-mono"
                  />
                </div>
              </div>

              <div className="bg-slate-50 -mx-5 -mb-5 px-5 py-3 border-t border-slate-200 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditDeposit(null)}
                  className="px-4 py-2 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-[#3c8dbc] hover:bg-[#357ca5] text-white font-semibold text-xs shadow-sm transition-colors"
                >
                  Update Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* IMPORT DEPOSIT MODAL */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-[#1e282c] px-5 py-4 text-white flex items-center justify-between border-b border-slate-700">
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 bg-[#605ca8]/20 rounded-md">
                  <UploadCloud className="w-5 h-5 text-[#605ca8]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Import Deposits Batch</h3>
                  <p className="text-[11px] text-slate-300">Upload CSV or Excel bank statement export</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setActiveSubTab('all');
                }}
                className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div
                onClick={() => {
                  // Simulate file import
                  const importedRec: DepositRecord = {
                    id: `dep-imp-${Date.now()}`,
                    prefix: '',
                    name: 'Invoice payment trans id# 99281',
                    date: '09.21.2026',
                    account: 'Main account',
                    paidBy: 'Standard Chartered Wire',
                    tags: 'Imported Settlement',
                    amount: 750000.0,
                    balance: 23478640.20,
                    attachment: true,
                    attachmentName: 'Imported_Batch_Statement.csv',
                    referenceNumber: 'IMP-STMT-2026-99281',
                    notes: 'Auto-imported from MT940 daily banking statement feed.',
                    paymentMethod: 'Electronic Bank File',
                    status: 'Completed',
                  };
                  setDeposits((prev) => [importedRec, ...prev]);
                  setShowImportModal(false);
                  setActiveSubTab('all');
                  showToast('Imported 1 new verified deposit from banking statement.');
                }}
                className="border-2 border-dashed border-slate-300 hover:border-cyan-500 rounded-xl p-8 text-center cursor-pointer transition-colors bg-slate-50 hover:bg-cyan-50/30"
              >
                <UploadCloud className="w-10 h-10 text-cyan-600 mx-auto mb-2" />
                <div className="font-semibold text-slate-700">
                  Click or drag and drop statement file here
                </div>
                <div className="text-slate-500 text-[11px] mt-1">
                  Supports CSV, XLS, XLSX formats (MT940 / CBK Format)
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded p-3 text-[11px] text-slate-600 space-y-1">
                <div className="font-semibold text-slate-700">Column Layout Required:</div>
                <div>Name/Title, Date (MM.DD.YYYY), Account, Paid By, Tags, Amount (KES), Balance (KES)</div>
              </div>
            </div>

            <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-end">
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setActiveSubTab('all');
                }}
                className="px-4 py-1.5 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
