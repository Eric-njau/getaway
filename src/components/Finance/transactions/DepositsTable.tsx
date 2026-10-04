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
  ArrowUpRight,
  Copy,
  Check,
  RefreshCw,
  Hash,
  MessageSquare,
  Calendar,
  Lock,
  AlertTriangle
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
  attachmentSize?: string;
  messageCode?: string; // Carrier / Gateway Message Code (e.g. M-Pesa, Pesaflow, RTGS, Swift reference)
  timeUpdated?: string; // Timestamp of message / verification update (e.g. 13:13:46)
  isCodeLocked?: boolean; // Once entered and changes made, code is locked and cannot be altered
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
  const [attachmentModalDeposit, setAttachmentModalDeposit] = useState<DepositRecord | null>(null);
  const [showNewModal, setShowNewModal] = useState<boolean>(false);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Double-check verification modal states for Attachment Verification
  const [showDoubleCheckAlert, setShowDoubleCheckAlert] = useState<boolean>(false);
  const [reEnteredCode, setReEnteredCode] = useState<string>('');
  const [reEnterError, setReEnterError] = useState<string | null>(null);

  const [showNewDoubleCheckAlert, setShowNewDoubleCheckAlert] = useState<boolean>(false);
  const [newReEnteredCode, setNewReEnteredCode] = useState<string>('');
  const [newReEnterError, setNewReEnterError] = useState<string | null>(null);

  const [showEditDoubleCheckAlert, setShowEditDoubleCheckAlert] = useState<boolean>(false);
  const [editReEnteredCode, setEditReEnteredCode] = useState<string>('');
  const [editReEnterError, setEditReEnterError] = useState<string | null>(null);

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
  const [newAttachmentFileName, setNewAttachmentFileName] = useState('Deposit_Advice_Slip.pdf');
  const [newMessageCode, setNewMessageCode] = useState('');
  const [newTimeUpdated, setNewTimeUpdated] = useState('13:13:46');
  const [newAttachmentSize, setNewAttachmentSize] = useState('184 KB');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleCopyCode = (code: string) => {
    if (!code || code === 'N/A') return;
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    showToast(`Message code "${code}" copied to clipboard.`);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const handleUpdateTime = (depositId: string, customTime?: string) => {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const timeString = customTime || `${hours}:${minutes}:${seconds}`;

    setDeposits((prev) =>
      prev.map((d) => (d.id === depositId ? { ...d, timeUpdated: timeString } : d))
    );

    if (viewDeposit && viewDeposit.id === depositId) {
      setViewDeposit((prev) => (prev ? { ...prev, timeUpdated: timeString } : null));
    }
    if (attachmentModalDeposit && attachmentModalDeposit.id === depositId) {
      setAttachmentModalDeposit((prev) => (prev ? { ...prev, timeUpdated: timeString } : null));
    }
    if (editDeposit && editDeposit.id === depositId) {
      setEditDeposit((prev) => (prev ? { ...prev, timeUpdated: timeString } : null));
    }

    showToast(`Time updated to ${timeString}`);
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
      attachmentSize: '194 KB',
      messageCode: 'RTGS-NBI-5035-SWIFT',
      timeUpdated: '13:13:46',
      isCodeLocked: true,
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
      attachmentSize: '245 KB',
      messageCode: 'CBK-EFT-055-ELD',
      timeUpdated: '11:42:15',
      isCodeLocked: true,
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
      attachmentSize: '168 KB',
      messageCode: 'MPESA-QKD9283109',
      timeUpdated: '14:28:09',
      isCodeLocked: true,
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
      attachmentSize: '312 KB',
      messageCode: 'ABSA-CLR-756491',
      timeUpdated: '10:05:33',
      isCodeLocked: true,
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
      attachmentSize: '188 KB',
      messageCode: 'EFT-NBI-819204-TX',
      timeUpdated: '16:51:22',
      isCodeLocked: true,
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
      attachmentSize: '210 KB',
      messageCode: 'GAB-RTGS-938471',
      timeUpdated: '09:18:40',
      isCodeLocked: true,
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
      account: 'Client Trust Bank',
      paidBy: 'Hassan & Partners LLC',
      tags: 'Escrow Reserve',
      amount: 2500000.0,
      balance: 22728640.20,
      attachment: true,
      attachmentName: 'Citibank_Escrow_Wire_624109.pdf',
      attachmentSize: '420 KB',
      messageCode: 'FEDWIRE-624109-NY',
      timeUpdated: '15:37:11',
      isCodeLocked: true,
      referenceNumber: 'WIRE-TRUST-624109',
      notes: 'Commercial acquisition stakeholder escrow reserve held in statutory client trust.',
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

    if (newHasAttachment && newMessageCode.trim() && !showNewDoubleCheckAlert) {
      setShowNewDoubleCheckAlert(true);
      setNewReEnteredCode('');
      setNewReEnterError(null);
      return;
    }

    finalizeCreateDeposit();
  };

  const finalizeCreateDeposit = () => {
    const parsedAmount = parseFloat(newAmount);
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
      attachmentName: newHasAttachment ? (newAttachmentFileName.trim() || `Deposit_Advice_${Date.now()}.pdf`) : undefined,
      attachmentSize: newHasAttachment ? newAttachmentSize : undefined,
      messageCode: newHasAttachment ? (newMessageCode.trim() || undefined) : undefined,
      timeUpdated: newHasAttachment ? (newTimeUpdated.trim() || new Date().toLocaleTimeString('en-GB')) : undefined,
      isCodeLocked: newHasAttachment && newMessageCode.trim() ? true : false,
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
    setShowNewDoubleCheckAlert(false);
    setNewReEnteredCode('');
    setNewReEnterError(null);
    setActiveSubTab('all');
    setNewName('Invoice payment trans id# ');
    setNewAmount('');
    setNewPaidBy('');
    setNewBalance('');
    setNewNotes('');
    setNewHasAttachment(false);
    setNewMessageCode('');
    setNewTimeUpdated(new Date().toLocaleTimeString('en-GB'));
    showToast(`Deposit "${newRec.name}" logged successfully.`);
  };

  const handleUpdateDepositSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDeposit) return;

    // If attachment has a code entered and it is not yet locked, show double-check verification alert
    if (editDeposit.attachment && editDeposit.messageCode?.trim() && !editDeposit.isCodeLocked) {
      setShowEditDoubleCheckAlert(true);
      setEditReEnteredCode('');
      setEditReEnterError(null);
      return;
    }

    finalizeUpdateDeposit(editDeposit);
  };

  const finalizeUpdateDeposit = (recordToSave: DepositRecord) => {
    const finalized: DepositRecord = {
      ...recordToSave,
      isCodeLocked: recordToSave.attachment && recordToSave.messageCode?.trim() ? true : recordToSave.isCodeLocked,
    };
    setDeposits((prev) =>
      prev.map((d) => (d.id === finalized.id ? finalized : d))
    );
    if (viewDeposit && viewDeposit.id === finalized.id) {
      setViewDeposit(finalized);
    }
    setEditDeposit(null);
    setShowEditDoubleCheckAlert(false);
    setEditReEnteredCode('');
    setEditReEnterError(null);
    showToast(`Deposit "${finalized.name}" updated successfully.`);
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
                          onClick={() => setAttachmentModalDeposit(item)}
                          title={`Attachment: ${item.attachmentName || 'Deposit Slip'} • Message Code: ${item.messageCode || 'N/A'} • Time Updated: ${item.timeUpdated || 'N/A'}`}
                          className="inline-flex items-center space-x-1.5 px-2 py-1 rounded bg-slate-50 hover:bg-cyan-50 border border-slate-200 hover:border-cyan-300 text-slate-700 transition-all group cursor-pointer shadow-2xs"
                        >
                          <Paperclip className="w-3.5 h-3.5 rotate-45 text-cyan-600 group-hover:scale-110 transition-transform flex-shrink-0" />
                          <div className="flex flex-col text-left">
                            <span className="font-mono text-[9px] font-bold text-cyan-900 leading-tight">
                              {item.messageCode || 'ATTACHED'}
                            </span>
                            {item.timeUpdated && (
                              <span className="text-[8px] text-slate-500 font-medium flex items-center leading-tight">
                                <Clock className="w-2 h-2 text-emerald-600 inline mr-0.5" />
                                <span>{item.timeUpdated}</span>
                              </span>
                            )}
                          </div>
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            setAttachmentModalDeposit({
                              ...item,
                              attachment: true,
                              attachmentName: `Deposit_Slip_${item.id}.pdf`,
                              attachmentSize: '184 KB',
                              messageCode: '',
                              isCodeLocked: false,
                              timeUpdated: new Date().toLocaleTimeString('en-GB'),
                            });
                          }}
                          className="text-slate-300 hover:text-cyan-600 hover:bg-slate-100 px-2 py-0.5 rounded text-[11px] font-semibold transition-colors"
                          title="Click to attach slip, message code & time"
                        >
                          + Add
                        </button>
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

              {/* Attachment Section with Message Code and Time Updating */}
              {viewDeposit.attachment && (
                <div className="rounded-xl border border-cyan-200 bg-cyan-50/40 p-3.5 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-cyan-200/60">
                    <div className="flex items-center space-x-2.5">
                      <div className="p-2 bg-cyan-100 rounded-lg text-cyan-700">
                        <Paperclip className="w-4 h-4 rotate-45" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-800 text-xs">
                          {viewDeposit.attachmentName || 'Deposit_Advice.pdf'}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Official Electronic Bank Swift / Advice • {viewDeposit.attachmentSize || '184 KB'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => {
                          const docContent = `========================================================================\nDEPOSIT ATTACHMENT SLIP & REMITTANCE ADVICE\n========================================================================\nName: ${viewDeposit.name}\nReference: ${viewDeposit.referenceNumber || 'N/A'}\nMessage Code: ${viewDeposit.messageCode || 'N/A'}\nTime Updated: ${viewDeposit.timeUpdated || 'N/A'}\nAmount: KES ${viewDeposit.amount.toLocaleString()}\nPost-Clearance Balance: KES ${viewDeposit.balance.toLocaleString()}\nAccount Credited: ${viewDeposit.account}\nPaid By: ${viewDeposit.paidBy}\nCategory: ${viewDeposit.tags || 'Deposit'}\nStatus: Verified Electronic Clearance\n========================================================================`;
                          const blob = new Blob([docContent], { type: 'text/plain;charset=utf-8' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = viewDeposit.attachmentName || 'Deposit_Advice.txt';
                          document.body.appendChild(a);
                          a.click();
                          document.body.removeChild(a);
                          URL.revokeObjectURL(url);
                          showToast('Attachment downloaded successfully.');
                        }}
                        className="px-2.5 py-1 bg-white hover:bg-cyan-50 border border-cyan-300 text-cyan-800 font-semibold rounded text-[11px] flex items-center space-x-1 shadow-2xs transition-colors"
                      >
                        <Download className="w-3 h-3 text-cyan-600" />
                        <span>Download</span>
                      </button>
                      <button
                        onClick={() => {
                          setAttachmentModalDeposit(viewDeposit);
                        }}
                        className="px-2.5 py-1 bg-[#00c0ef] hover:bg-[#00a5cd] text-white font-semibold rounded text-[11px] flex items-center space-x-1 shadow-2xs transition-colors"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Inspect / Edit</span>
                      </button>
                    </div>
                  </div>

                  {/* Section for Message Code and Time Updating */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    {/* Message Code Section */}
                    <div className="bg-white p-3 rounded-lg border border-cyan-200/90 shadow-2xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider flex items-center space-x-1">
                          <Hash className="w-3 h-3 text-cyan-600" />
                          <span>Message Code</span>
                        </span>
                        <button
                          onClick={() => handleCopyCode(viewDeposit.messageCode || 'N/A')}
                          title="Copy Message Code"
                          className="text-cyan-700 hover:text-cyan-900 text-[10px] font-semibold flex items-center space-x-0.5 bg-cyan-50 hover:bg-cyan-100 px-1.5 py-0.5 rounded border border-cyan-200 transition-colors"
                        >
                          {copiedCode === (viewDeposit.messageCode || 'N/A') ? (
                            <>
                              <Check className="w-2.5 h-2.5 text-emerald-600" />
                              <span className="text-emerald-700">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-2.5 h-2.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="font-mono font-bold text-xs text-slate-900 bg-slate-50 px-2 py-1.5 rounded border border-slate-200 truncate flex items-center justify-between">
                        <span>{viewDeposit.messageCode || 'N/A'}</span>
                        <div className="flex items-center space-x-1">
                          <Lock className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                          <span className="text-[9px] font-sans font-semibold text-amber-700">Locked</span>
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-400">Permanently locked transaction code • Cannot be altered</div>
                    </div>

                    {/* Time Updating Section */}
                    <div className="bg-white p-3 rounded-lg border border-cyan-200/90 shadow-2xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider flex items-center space-x-1">
                          <Clock className="w-3 h-3 text-emerald-600" />
                          <span>Time Updating</span>
                        </span>
                        <button
                          onClick={() => handleUpdateTime(viewDeposit.id)}
                          title="Update timestamp to current time"
                          className="text-emerald-700 hover:text-emerald-900 text-[10px] font-semibold flex items-center space-x-1 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded border border-emerald-200 transition-colors"
                        >
                          <RefreshCw className="w-2.5 h-2.5" />
                          <span>Update Now</span>
                        </button>
                      </div>
                      <div className="font-mono font-bold text-xs text-emerald-700 bg-emerald-50/60 px-2 py-1.5 rounded border border-emerald-200 flex items-center justify-between">
                        <span>{viewDeposit.timeUpdated || '13:13:46'}</span>
                        <span className="flex items-center space-x-1">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                          </span>
                          <span className="text-[9px] font-sans font-medium text-emerald-600">Synced</span>
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400">Timestamp synchronized with clearing clock</div>
                    </div>
                  </div>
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

            {showNewDoubleCheckAlert ? (
              <div className="p-6 space-y-5 animate-in fade-in zoom-in-95 text-xs">
                <div className="flex flex-col items-center text-center space-y-2">
                  <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center shadow-inner">
                    <AlertTriangle className="w-6 h-6 animate-pulse" />
                  </div>
                  <h4 className="text-lg font-black text-slate-900 tracking-tight">
                    is this the right code
                  </h4>
                  <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
                    Please double-check the transaction code carefully before saving. Once confirmed, this code will be permanently locked and cannot be altered.
                  </p>
                </div>

                {/* Highlighted particular code */}
                <div className="p-4 rounded-2xl bg-amber-50/80 border-2 border-amber-300 text-center space-y-2 shadow-xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
                    Highlighted Transaction Code
                  </span>
                  <div className="font-mono text-2xl font-black tracking-widest text-slate-900 bg-white py-3 px-6 rounded-xl border border-amber-200 inline-block shadow-inner select-all">
                    {newMessageCode}
                  </div>
                </div>

                {/* Section for re enter code */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-left">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    re enter code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={newReEnteredCode}
                    onChange={(e) => {
                      setNewReEnteredCode(e.target.value);
                      setNewReEnterError(null);
                    }}
                    placeholder="Re-enter code here to confirm..."
                    className={`w-full px-3.5 py-2.5 bg-white rounded-lg border font-mono font-bold text-sm focus:outline-none transition-all shadow-xs ${
                      newReEnterError
                        ? 'border-rose-500 text-rose-900 focus:ring-2 focus:ring-rose-500/20'
                        : newReEnteredCode && newReEnteredCode.trim() === newMessageCode.trim()
                        ? 'border-emerald-500 text-emerald-900 focus:ring-2 focus:ring-emerald-500/20'
                        : 'border-slate-300 text-slate-900 focus:border-[#00c0ef]'
                    }`}
                  />
                  {newReEnterError && (
                    <p className="text-xs text-rose-600 font-semibold flex items-center space-x-1.5 mt-1 animate-in fade-in">
                      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{newReEnterError}</span>
                    </p>
                  )}
                  {newReEnteredCode && newReEnteredCode.trim() === newMessageCode.trim() && (
                    <p className="text-xs text-emerald-600 font-semibold flex items-center space-x-1.5 mt-1 animate-in fade-in">
                      <Check className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>Codes match. Ready to permanently lock into records.</span>
                    </p>
                  )}
                </div>

                {/* Action buttons */}
                <div className="bg-slate-50 -mx-6 -mb-6 px-6 py-4 border-t border-slate-200 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewDoubleCheckAlert(false);
                      setNewReEnteredCode('');
                      setNewReEnterError(null);
                    }}
                    className="px-4 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-xs transition-colors"
                  >
                    Back / Edit Code
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newReEnteredCode.trim()) {
                        setNewReEnterError('Please re-enter the code before saving.');
                        return;
                      }
                      if (newReEnteredCode.trim() !== newMessageCode.trim()) {
                        setNewReEnterError('The re-entered code does not match the highlighted code above.');
                        return;
                      }
                      finalizeCreateDeposit();
                    }}
                    disabled={!newReEnteredCode.trim() || newReEnteredCode.trim() !== newMessageCode.trim()}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-xs shadow-md transition-colors flex items-center space-x-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Confirm & Lock Code</span>
                  </button>
                </div>
              </div>
            ) : (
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
                    <option value="Client Trust Bank">Client Trust Bank</option>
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

              {/* Attachment Section */}
              <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-3">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="has-attachment"
                    checked={newHasAttachment}
                    onChange={(e) => setNewHasAttachment(e.target.checked)}
                    className="rounded border-slate-300 text-[#00c0ef] focus:ring-[#00c0ef] cursor-pointer"
                  />
                  <label htmlFor="has-attachment" className="text-xs font-semibold text-slate-700 cursor-pointer">
                    Attach electronic bank slip / swift advice notification
                  </label>
                </div>

                {newHasAttachment && (
                  <div className="pt-2 border-t border-slate-200 space-y-3 animate-in fade-in">
                    <div>
                      <label className="font-medium text-slate-600 block mb-1 text-[11px]">
                        Attachment File Name
                      </label>
                      <input
                        type="text"
                        value={newAttachmentFileName}
                        onChange={(e) => setNewAttachmentFileName(e.target.value)}
                        placeholder="e.g. Bank_Advice_Slip.pdf"
                        className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 text-xs focus:outline-none focus:border-[#00c0ef]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {/* Section for Message Code */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-medium text-slate-600 text-[11px] flex items-center space-x-1">
                            <Hash className="w-3 h-3 text-cyan-600" />
                            <span>Message Code</span>
                          </label>
                          <span className="text-[10px] text-slate-400 font-medium">Permanent once saved</span>
                        </div>
                        <input
                          type="text"
                          value={newMessageCode}
                          onChange={(e) => setNewMessageCode(e.target.value)}
                          placeholder="e.g. MPESA-QKD78219"
                          className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 font-mono text-xs focus:outline-none focus:border-[#00c0ef]"
                        />
                      </div>

                      {/* Section for Time Updating */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-medium text-slate-600 text-[11px] flex items-center space-x-1">
                            <Clock className="w-3 h-3 text-emerald-600" />
                            <span>Time Updating</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              const now = new Date();
                              const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
                              setNewTimeUpdated(timeStr);
                            }}
                            className="text-[10px] text-emerald-600 hover:text-emerald-800 font-semibold flex items-center space-x-0.5"
                          >
                            <RefreshCw className="w-2.5 h-2.5" />
                            <span>Now</span>
                          </button>
                        </div>
                        <input
                          type="text"
                          value={newTimeUpdated}
                          onChange={(e) => setNewTimeUpdated(e.target.value)}
                          placeholder="HH:mm:ss"
                          className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 font-mono text-xs focus:outline-none focus:border-[#00c0ef]"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-slate-50 -mx-5 -mb-5 px-5 py-3 border-t border-slate-200 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewModal(false);
                    setShowNewDoubleCheckAlert(false);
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
            )}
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
                onClick={() => {
                  setEditDeposit(null);
                  setShowEditDoubleCheckAlert(false);
                  setEditReEnteredCode('');
                  setEditReEnterError(null);
                }}
                className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {showEditDoubleCheckAlert ? (
              <div className="p-6 space-y-5 animate-in fade-in zoom-in-95 text-xs">
                <div className="flex flex-col items-center text-center space-y-2">
                  <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center shadow-inner">
                    <AlertTriangle className="w-6 h-6 animate-pulse" />
                  </div>
                  <h4 className="text-lg font-black text-slate-900 tracking-tight">
                    is this the right code
                  </h4>
                  <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
                    Please double-check the transaction code carefully before saving. Once confirmed, this code will be permanently locked and cannot be altered.
                  </p>
                </div>

                {/* Highlighted particular code */}
                <div className="p-4 rounded-2xl bg-amber-50/80 border-2 border-amber-300 text-center space-y-2 shadow-xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
                    Highlighted Transaction Code
                  </span>
                  <div className="font-mono text-2xl font-black tracking-widest text-slate-900 bg-white py-3 px-6 rounded-xl border border-amber-200 inline-block shadow-inner select-all">
                    {editDeposit.messageCode || 'N/A'}
                  </div>
                </div>

                {/* Section for re enter code */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-left">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    re enter code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={editReEnteredCode}
                    onChange={(e) => {
                      setEditReEnteredCode(e.target.value);
                      setEditReEnterError(null);
                    }}
                    placeholder="Re-enter code here to confirm..."
                    className={`w-full px-3.5 py-2.5 bg-white rounded-lg border font-mono font-bold text-sm focus:outline-none transition-all shadow-xs ${
                      editReEnterError
                        ? 'border-rose-500 text-rose-900 focus:ring-2 focus:ring-rose-500/20'
                        : editReEnteredCode && editReEnteredCode.trim() === (editDeposit.messageCode || '').trim()
                        ? 'border-emerald-500 text-emerald-900 focus:ring-2 focus:ring-emerald-500/20'
                        : 'border-slate-300 text-slate-900 focus:border-[#00c0ef]'
                    }`}
                  />
                  {editReEnterError && (
                    <p className="text-xs text-rose-600 font-semibold flex items-center space-x-1.5 mt-1 animate-in fade-in">
                      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{editReEnterError}</span>
                    </p>
                  )}
                  {editReEnteredCode && editReEnteredCode.trim() === (editDeposit.messageCode || '').trim() && (
                    <p className="text-xs text-emerald-600 font-semibold flex items-center space-x-1.5 mt-1 animate-in fade-in">
                      <Check className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>Codes match. Ready to permanently lock into records.</span>
                    </p>
                  )}
                </div>

                {/* Action buttons */}
                <div className="bg-slate-50 -mx-6 -mb-6 px-6 py-4 border-t border-slate-200 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditDoubleCheckAlert(false);
                      setEditReEnteredCode('');
                      setEditReEnterError(null);
                    }}
                    className="px-4 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-xs transition-colors"
                  >
                    Back / Edit Code
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!editReEnteredCode.trim()) {
                        setEditReEnterError('Please re-enter the code before saving.');
                        return;
                      }
                      if (editReEnteredCode.trim() !== (editDeposit.messageCode || '').trim()) {
                        setEditReEnterError('The re-entered code does not match the highlighted code above.');
                        return;
                      }
                      finalizeUpdateDeposit({
                        ...editDeposit,
                        isCodeLocked: true,
                      });
                    }}
                    disabled={!editReEnteredCode.trim() || editReEnteredCode.trim() !== (editDeposit.messageCode || '').trim()}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-xs shadow-md transition-colors flex items-center space-x-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Confirm & Lock Code</span>
                  </button>
                </div>
              </div>
            ) : (
            <form
              onSubmit={handleUpdateDepositSubmit}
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
                    <option value="Client Trust Bank">Client Trust Bank</option>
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

              {/* Attachment Section */}
              <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-3">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="edit-has-attachment"
                    checked={editDeposit.attachment || false}
                    onChange={(e) =>
                      setEditDeposit({
                        ...editDeposit,
                        attachment: e.target.checked,
                        attachmentName: editDeposit.attachmentName || `Deposit_Slip_${editDeposit.id}.pdf`,
                        attachmentSize: editDeposit.attachmentSize || '184 KB',
                        messageCode: editDeposit.messageCode || '',
                        timeUpdated: editDeposit.timeUpdated || new Date().toLocaleTimeString('en-GB'),
                      })
                    }
                    className="rounded border-slate-300 text-[#00c0ef] focus:ring-[#00c0ef] cursor-pointer"
                  />
                  <label htmlFor="edit-has-attachment" className="text-xs font-semibold text-slate-700 cursor-pointer">
                    Attach electronic bank slip / swift advice notification
                  </label>
                </div>

                {editDeposit.attachment && (
                  <div className="pt-2 border-t border-slate-200 space-y-3 animate-in fade-in">
                    <div>
                      <label className="font-medium text-slate-600 block mb-1 text-[11px]">
                        Attachment File Name
                      </label>
                      <input
                        type="text"
                        value={editDeposit.attachmentName || ''}
                        onChange={(e) =>
                          setEditDeposit({ ...editDeposit, attachmentName: e.target.value })
                        }
                        placeholder="e.g. Bank_Advice_Slip.pdf"
                        className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 text-xs focus:outline-none focus:border-[#00c0ef]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {/* Section for Message Code */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-medium text-slate-600 text-[11px] flex items-center space-x-1">
                            <Hash className="w-3 h-3 text-cyan-600" />
                            <span>Message Code</span>
                          </label>
                          {editDeposit.isCodeLocked && (
                            <span className="text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-medium flex items-center space-x-0.5">
                              <Lock className="w-2.5 h-2.5 text-amber-600" />
                              <span>Locked</span>
                            </span>
                          )}
                        </div>
                        {editDeposit.isCodeLocked ? (
                          <div className="w-full bg-slate-100 border border-slate-300 rounded px-2.5 py-1.5 text-slate-700 font-mono text-xs flex items-center justify-between shadow-inner cursor-not-allowed">
                            <span>{editDeposit.messageCode || 'N/A'}</span>
                            <Lock className="w-3 h-3 text-slate-400" />
                          </div>
                        ) : (
                          <input
                            type="text"
                            value={editDeposit.messageCode || ''}
                            onChange={(e) =>
                              setEditDeposit({ ...editDeposit, messageCode: e.target.value })
                            }
                            placeholder="e.g. MPESA-QKD78219"
                            className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 font-mono text-xs focus:outline-none focus:border-[#00c0ef]"
                          />
                        )}
                        <span className="text-[10px] text-slate-400 mt-0.5 block">
                          {editDeposit.isCodeLocked
                            ? 'Code is permanently locked and cannot be altered.'
                            : 'Once saved, this code cannot be altered.'}
                        </span>
                      </div>

                      {/* Section for Time Updating */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-medium text-slate-600 text-[11px] flex items-center space-x-1">
                            <Clock className="w-3 h-3 text-emerald-600" />
                            <span>Time Updating</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              const now = new Date();
                              const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
                              setEditDeposit({
                                ...editDeposit,
                                timeUpdated: timeStr,
                              });
                            }}
                            className="text-[10px] text-emerald-600 hover:text-emerald-800 font-semibold flex items-center space-x-0.5"
                          >
                            <RefreshCw className="w-2.5 h-2.5" />
                            <span>Now</span>
                          </button>
                        </div>
                        <input
                          type="text"
                          value={editDeposit.timeUpdated || ''}
                          onChange={(e) =>
                            setEditDeposit({ ...editDeposit, timeUpdated: e.target.value })
                          }
                          placeholder="HH:mm:ss"
                          className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 font-mono text-xs focus:outline-none focus:border-[#00c0ef]"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-slate-50 -mx-5 -mb-5 px-5 py-3 border-t border-slate-200 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditDeposit(null);
                    setShowEditDoubleCheckAlert(false);
                    setEditReEnteredCode('');
                    setEditReEnterError(null);
                  }}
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
            )}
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

      {/* ATTACHMENT & MESSAGE VERIFICATION INSPECTOR MODAL */}
      {attachmentModalDeposit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 text-xs">
            {/* Header */}
            <div className="bg-[#1e282c] px-5 py-4 text-white flex items-center justify-between border-b border-slate-700">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-[#00c0ef]/20 rounded-lg">
                  <Paperclip className="w-5 h-5 text-[#00c0ef] rotate-45" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Deposit Attachment Verification</h3>
                  <p className="text-[11px] text-slate-300">
                    {attachmentModalDeposit.name} • {formatKES(attachmentModalDeposit.amount)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAttachmentModalDeposit(null)}
                className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            {showDoubleCheckAlert ? (
              <div className="p-6 space-y-5 animate-in fade-in zoom-in-95">
                <div className="flex flex-col items-center text-center space-y-2">
                  <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center shadow-inner">
                    <AlertTriangle className="w-6 h-6 animate-pulse" />
                  </div>
                  <h4 className="text-lg font-black text-slate-900 tracking-tight">
                    is this the right code
                  </h4>
                  <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
                    Please double-check the transaction code carefully before saving. Once confirmed, this code will be permanently locked and cannot be altered.
                  </p>
                </div>

                {/* Highlighted particular code */}
                <div className="p-4 rounded-2xl bg-amber-50/80 border-2 border-amber-300 text-center space-y-2 shadow-xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
                    Highlighted Transaction Code
                  </span>
                  <div className="font-mono text-2xl font-black tracking-widest text-slate-900 bg-white py-3 px-6 rounded-xl border border-amber-200 inline-block shadow-inner select-all">
                    {attachmentModalDeposit.messageCode || 'N/A'}
                  </div>
                </div>

                {/* Section for re enter code */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-left">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    re enter code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={reEnteredCode}
                    onChange={(e) => {
                      setReEnteredCode(e.target.value);
                      setReEnterError(null);
                    }}
                    placeholder="Re-enter code here to confirm..."
                    className={`w-full px-3.5 py-2.5 bg-white rounded-lg border font-mono font-bold text-sm focus:outline-none transition-all shadow-xs ${
                      reEnterError
                        ? 'border-rose-500 text-rose-900 focus:ring-2 focus:ring-rose-500/20'
                        : reEnteredCode && reEnteredCode.trim() === (attachmentModalDeposit.messageCode || '').trim()
                        ? 'border-emerald-500 text-emerald-900 focus:ring-2 focus:ring-emerald-500/20'
                        : 'border-slate-300 text-slate-900 focus:border-[#00c0ef]'
                    }`}
                  />
                  {reEnterError && (
                    <p className="text-xs text-rose-600 font-semibold flex items-center space-x-1.5 mt-1 animate-in fade-in">
                      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{reEnterError}</span>
                    </p>
                  )}
                  {reEnteredCode && reEnteredCode.trim() === (attachmentModalDeposit.messageCode || '').trim() && (
                    <p className="text-xs text-emerald-600 font-semibold flex items-center space-x-1.5 mt-1 animate-in fade-in">
                      <Check className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>Codes match. Click below to confirm and permanently lock.</span>
                    </p>
                  )}
                </div>

                {/* Footer in Alert Mode */}
                <div className="bg-slate-50 -mx-6 -mb-6 px-6 py-4 border-t border-slate-200 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setShowDoubleCheckAlert(false);
                      setReEnteredCode('');
                      setReEnterError(null);
                    }}
                    className="px-4 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-xs transition-colors"
                  >
                    Back / Edit Code
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!reEnteredCode.trim()) {
                        setReEnterError('Please re-enter the code before saving.');
                        return;
                      }
                      if (reEnteredCode.trim() !== (attachmentModalDeposit.messageCode || '').trim()) {
                        setReEnterError('The re-entered code does not match the highlighted code above.');
                        return;
                      }
                      // Save and permanently lock!
                      const finalizedDeposit: DepositRecord = {
                        ...attachmentModalDeposit,
                        messageCode: attachmentModalDeposit.messageCode?.trim(),
                        isCodeLocked: true,
                      };
                      setDeposits((prev) =>
                        prev.map((d) => (d.id === finalizedDeposit.id ? finalizedDeposit : d))
                      );
                      if (viewDeposit && viewDeposit.id === finalizedDeposit.id) {
                        setViewDeposit(finalizedDeposit);
                      }
                      setShowDoubleCheckAlert(false);
                      setReEnteredCode('');
                      setReEnterError(null);
                      setAttachmentModalDeposit(null);
                      showToast('Transaction code verified, saved, and permanently locked.');
                    }}
                    disabled={!reEnteredCode.trim() || reEnteredCode.trim() !== (attachmentModalDeposit.messageCode || '').trim()}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-xs shadow-md transition-colors flex items-center space-x-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Confirm & Lock Code</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
                  {/* Document Summary Card */}
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between shadow-2xs">
                    <div className="flex items-center space-x-3">
                      <div className="p-2.5 bg-cyan-100 text-cyan-700 rounded-lg">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="font-bold text-slate-800 text-xs block">
                          {attachmentModalDeposit.attachmentName || 'Deposit_Advice.pdf'}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          File Size: {attachmentModalDeposit.attachmentSize || '184 KB'} • Status: Official Remittance Advice
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const docContent = `========================================================================\nDEPOSIT ATTACHMENT SLIP & REMITTANCE ADVICE\n========================================================================\nName: ${attachmentModalDeposit.name}\nReference: ${attachmentModalDeposit.referenceNumber || 'N/A'}\nMessage Code: ${attachmentModalDeposit.messageCode || 'N/A'}\nTime Updated: ${attachmentModalDeposit.timeUpdated || 'N/A'}\nAmount: KES ${attachmentModalDeposit.amount.toLocaleString()}\nPost-Clearance Balance: KES ${attachmentModalDeposit.balance.toLocaleString()}\nAccount Credited: ${attachmentModalDeposit.account}\nPaid By: ${attachmentModalDeposit.paidBy}\nCategory: ${attachmentModalDeposit.tags || 'Deposit'}\nStatus: Verified Electronic Clearance\n========================================================================`;
                        const blob = new Blob([docContent], { type: 'text/plain;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = attachmentModalDeposit.attachmentName || 'Deposit_Advice.txt';
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                        showToast('Attachment slip downloaded successfully.');
                      }}
                      className="px-3 py-1.5 bg-[#00c0ef] hover:bg-[#00a5cd] text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 shadow-2xs transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                  </div>

                  {/* SECTION: MESSAGE CODE */}
                  <div className="border border-slate-200 rounded-xl p-3.5 bg-white shadow-2xs space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-1.5">
                        <Hash className="w-4 h-4 text-cyan-600" />
                        <span className="font-bold text-slate-800 text-xs uppercase tracking-wide">
                          Transaction Message Code
                        </span>
                      </div>
                      {attachmentModalDeposit.isCodeLocked ? (
                        <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 flex items-center space-x-1">
                          <Lock className="w-3 h-3 text-amber-600" />
                          <span>Code Permanently Locked</span>
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded-full border border-cyan-200 flex items-center space-x-1">
                          <ShieldCheck className="w-3 h-3 text-cyan-600" />
                          <span>Pending Final Lock</span>
                        </span>
                      )}
                    </div>

                    {attachmentModalDeposit.isCodeLocked ? (
                      <div className="flex items-center space-x-2">
                        <div className="flex-1 px-3 py-2 bg-slate-100 border border-slate-300 rounded-lg font-mono font-bold text-slate-800 text-xs flex items-center justify-between shadow-inner">
                          <span>{attachmentModalDeposit.messageCode || 'N/A'}</span>
                          <span className="flex items-center space-x-1 text-[10px] text-amber-800 bg-amber-100/90 px-2 py-0.5 rounded border border-amber-300 font-semibold font-sans">
                            <Lock className="w-3 h-3 text-amber-700" />
                            <span>Locked & Immutable</span>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(attachmentModalDeposit.messageCode || '')}
                          className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center space-x-1 border border-slate-300 transition-colors"
                        >
                          {copiedCode === attachmentModalDeposit.messageCode ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-700">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy Code</span>
                            </>
                          )}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <input
                          type="text"
                          value={attachmentModalDeposit.messageCode || ''}
                          onChange={(e) =>
                            setAttachmentModalDeposit({
                              ...attachmentModalDeposit,
                              messageCode: e.target.value,
                            })
                          }
                          placeholder="Enter transaction message code..."
                          className="flex-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono font-bold text-slate-900 text-xs focus:bg-white focus:outline-none focus:border-[#00c0ef]"
                        />
                        <button
                          type="button"
                          onClick={() => handleCopyCode(attachmentModalDeposit.messageCode || '')}
                          className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center space-x-1 border border-slate-300 transition-colors"
                        >
                          {copiedCode === attachmentModalDeposit.messageCode ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-700">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy Code</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                    <p className="text-[10px] text-slate-500">
                      {attachmentModalDeposit.isCodeLocked
                        ? 'This transaction code is permanently locked and cannot be altered.'
                        : 'Double check carefully. Once saved, this transaction code will be permanently locked and cannot be altered.'}
                    </p>
                  </div>

                  {/* SECTION: TIME UPDATING */}
                  <div className="border border-slate-200 rounded-xl p-3.5 bg-white shadow-2xs space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-1.5">
                        <Clock className="w-4 h-4 text-emerald-600" />
                        <span className="font-bold text-slate-800 text-xs uppercase tracking-wide">
                          Time Updating & Verification Timestamp
                        </span>
                      </div>
                    </div>

                    <div>
                      <input
                        type="text"
                        value={attachmentModalDeposit.timeUpdated || ''}
                        onChange={(e) =>
                          setAttachmentModalDeposit({
                            ...attachmentModalDeposit,
                            timeUpdated: e.target.value,
                          })
                        }
                        placeholder="HH:mm:ss"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono font-bold text-emerald-700 text-xs focus:bg-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Extra Attachment Audit Info */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-2 gap-2 text-slate-600 text-[11px]">
                    <div>
                      <span className="block text-[10px] uppercase font-bold text-slate-400">Account</span>
                      <span className="font-medium text-slate-800">{attachmentModalDeposit.account}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase font-bold text-slate-400">Depositor</span>
                      <span className="font-medium text-slate-800">{attachmentModalDeposit.paidBy}</span>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAttachmentModalDeposit(null);
                      setShowDoubleCheckAlert(false);
                    }}
                    className="px-4 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-xs transition-colors"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      // If not already locked and has a messageCode, trigger the double-check confirmation
                      if (!attachmentModalDeposit.isCodeLocked && attachmentModalDeposit.messageCode?.trim()) {
                        setShowDoubleCheckAlert(true);
                        setReEnteredCode('');
                        setReEnterError(null);
                        return;
                      }

                      // Otherwise, code is already locked or empty, save adjustments
                      setDeposits((prev) =>
                        prev.map((d) => (d.id === attachmentModalDeposit.id ? attachmentModalDeposit : d))
                      );
                      if (viewDeposit && viewDeposit.id === attachmentModalDeposit.id) {
                        setViewDeposit(attachmentModalDeposit);
                      }
                      setAttachmentModalDeposit(null);
                      showToast('Deposit attachment verification updated successfully.');
                    }}
                    className="px-4 py-2 rounded-lg bg-[#00c0ef] hover:bg-[#00acd6] text-white font-semibold text-xs shadow-sm transition-colors flex items-center space-x-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>{attachmentModalDeposit.isCodeLocked ? 'Save Changes' : 'Verify & Lock Code'}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
