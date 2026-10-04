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
  ArrowRightLeft,
  Building,
  Lock,
  AlertTriangle,
  Check,
  Copy,
  RefreshCw,
  Hash,
  ShieldCheck
} from 'lucide-react';
import { Tenant, User as AppUser, Matter } from '../../../types';

export interface TransferRecord {
  id: string;
  fromAccount: string;
  toAccount: string;
  amount: number;
  date: string;
  attachment?: boolean;
  attachmentName?: string;
  attachmentSize?: string;
  messageCode?: string; // Carrier / Bank Transfer / Swift / RTGS Message Code
  timeUpdated?: string; // Timestamp of transfer advice verification (e.g. 13:18:52)
  isCodeLocked?: boolean; // Once entered and changes made, code is locked and cannot be altered
  referenceNumber?: string;
  notes?: string;
  status?: 'Completed' | 'Pending' | 'Verified';
}

interface TransfersTableProps {
  tenant?: Tenant;
  currentUser?: AppUser;
  matters?: Matter[];
  onTransferAdded?: (transfer: TransferRecord) => void;
}

export const TransfersTable: React.FC<TransfersTableProps> = ({
  tenant,
  currentUser,
  matters,
  onTransferAdded,
}) => {
  // Real-time clock matching screenshot format: Monday 21st September - 2026, Time 13:18:52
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

  // Sub-tabs matching screenshot: "All Transfer", "New Transfer"
  const [activeSubTab, setActiveSubTab] = useState<'all' | 'new'>('all');

  // Filter drawer toggle
  const [showFilterDrawer, setShowFilterDrawer] = useState<boolean>(false);
  const [filterFromAccount, setFilterFromAccount] = useState<string>('ALL');
  const [filterToAccount, setFilterToAccount] = useState<string>('ALL');

  // Search & Pagination state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modals state
  const [viewTransfer, setViewTransfer] = useState<TransferRecord | null>(null);
  const [editTransfer, setEditTransfer] = useState<TransferRecord | null>(null);
  const [attachmentModalTransfer, setAttachmentModalTransfer] = useState<TransferRecord | null>(null);
  const [showNewModal, setShowNewModal] = useState<boolean>(false);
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

  // Form states for New Transfer
  const [newFromAccount, setNewFromAccount] = useState('Main account');
  const [newToAccount, setNewToAccount] = useState('ABSA');
  const [newAmount, setNewAmount] = useState('');
  const [newDate, setNewDate] = useState('09.21.2026');
  const [newReference, setNewReference] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newHasAttachment, setNewHasAttachment] = useState(false);
  const [newAttachmentFileName, setNewAttachmentFileName] = useState('Transfer_Advice_Slip.pdf');
  const [newMessageCode, setNewMessageCode] = useState('');
  const [newTimeUpdated, setNewTimeUpdated] = useState('13:18:52');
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

  const handleUpdateTime = (transferId: string, customTime?: string) => {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const timeString = customTime || `${hours}:${minutes}:${seconds}`;

    setTransfers((prev) =>
      prev.map((t) => (t.id === transferId ? { ...t, timeUpdated: timeString } : t))
    );

    if (viewTransfer && viewTransfer.id === transferId) {
      setViewTransfer((prev) => (prev ? { ...prev, timeUpdated: timeString } : null));
    }
    if (attachmentModalTransfer && attachmentModalTransfer.id === transferId) {
      setAttachmentModalTransfer((prev) => (prev ? { ...prev, timeUpdated: timeString } : null));
    }
    if (editTransfer && editTransfer.id === transferId) {
      setEditTransfer((prev) => (prev ? { ...prev, timeUpdated: timeString } : null));
    }

    showToast(`Transfer timestamp updated to ${timeString}`);
  };

  // Primary dataset: realistic legal transfers with immutable codes & live timestamps
  const [transfers, setTransfers] = useState<TransferRecord[]>([
    {
      id: 'trf-1',
      fromAccount: 'Main account',
      toAccount: 'ABSA',
      amount: 450000.0,
      date: '09.18.2026',
      attachment: true,
      attachmentName: 'Transfer_Authorization_Adv_0918.pdf',
      attachmentSize: '210 KB',
      messageCode: 'RTGS-NBI-TRF-0918',
      timeUpdated: '13:18:52',
      isCodeLocked: true,
      referenceNumber: 'TRF-ABSA-2026-0918',
      notes: 'Operational cash float transfer to ABSA payroll branch clearing account.',
      status: 'Completed',
    },
    {
      id: 'trf-2',
      fromAccount: 'Client Trust Bank',
      toAccount: 'Main account',
      amount: 850000.0,
      date: '09.15.2026',
      attachment: true,
      attachmentName: 'Earned_Fee_Transfer_Advice_0915.pdf',
      attachmentSize: '195 KB',
      messageCode: 'CBK-EFT-TRF-850K',
      timeUpdated: '11:24:30',
      isCodeLocked: true,
      referenceNumber: 'TRF-TRUST-2026-0915',
      notes: 'Drawdown of earned fees from trust account to firm main operating account following invoice approval.',
      status: 'Completed',
    },
    {
      id: 'trf-3',
      fromAccount: 'Main account',
      toAccount: 'Gulf African Bank',
      amount: 120000.0,
      date: '09.10.2026',
      attachment: true,
      attachmentName: 'GAB_Treasury_Transfer_0910.pdf',
      attachmentSize: '178 KB',
      messageCode: 'SWIFT-GAB-TRF-1200',
      timeUpdated: '15:45:10',
      isCodeLocked: true,
      referenceNumber: 'TRF-GAB-2026-0910',
      notes: 'Statutory registry search reserve account funding.',
      status: 'Verified',
    },
  ]);

  // Filtered transfers based on search & filter drawer
  const filteredTransfers = useMemo(() => {
    return transfers.filter((item) => {
      // From account filter
      if (filterFromAccount !== 'ALL' && item.fromAccount !== filterFromAccount) {
        return false;
      }
      // To account filter
      if (filterToAccount !== 'ALL' && item.toAccount !== filterToAccount) {
        return false;
      }
      // Search query across all columns
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchFrom = item.fromAccount.toLowerCase().includes(q);
        const matchTo = item.toAccount.toLowerCase().includes(q);
        const matchDate = item.date.toLowerCase().includes(q);
        const matchAmount = item.amount.toString().includes(q);
        const matchRef = item.referenceNumber ? item.referenceNumber.toLowerCase().includes(q) : false;
        const matchCode = item.messageCode ? item.messageCode.toLowerCase().includes(q) : false;
        if (!matchFrom && !matchTo && !matchDate && !matchAmount && !matchRef && !matchCode) {
          return false;
        }
      }
      return true;
    });
  }, [transfers, filterFromAccount, filterToAccount, searchQuery]);

  // Pagination
  const totalPages = Math.ceil(filteredTransfers.length / pageSize) || 1;
  const paginatedTransfers = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredTransfers.slice(startIndex, startIndex + pageSize);
  }, [filteredTransfers, currentPage, pageSize]);

  // Delete single transfer
  const handleDeleteSingle = (id: string) => {
    setTransfers((prev) => prev.filter((t) => t.id !== id));
    showToast('Transfer record deleted successfully.');
  };

  // Export handlers matching screenshot
  const handleExportCSV = () => {
    if (transfers.length === 0) {
      showToast('No transfer records to export.');
      return;
    }
    const headers = ['From Account', 'To Account', 'Amount (KES)', 'Date', 'Message Code', 'Time Updated', 'Reference Number', 'Notes'];
    const rows = filteredTransfers.map((t) => [
      `"${t.fromAccount}"`,
      `"${t.toAccount}"`,
      t.amount,
      `"${t.date}"`,
      `"${t.messageCode || 'N/A'}"`,
      `"${t.timeUpdated || 'N/A'}"`,
      `"${t.referenceNumber || ''}"`,
      `"${t.notes || ''}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Firm_Transfers_Export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Transfers exported to CSV successfully.');
  };

  const handlePrint = () => {
    window.print();
  };

  // Submit New Transfer
  const handleCreateTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(newAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      showToast('Please enter a valid transfer amount.');
      return;
    }
    if (newFromAccount === newToAccount) {
      showToast('Source and destination accounts must be different.');
      return;
    }

    // If attachment has a messageCode entered, trigger double check alert before saving
    if (newHasAttachment && newMessageCode.trim()) {
      setShowNewDoubleCheckAlert(true);
      setNewReEnteredCode('');
      setNewReEnterError(null);
      return;
    }

    finalizeCreateTransfer();
  };

  const finalizeCreateTransfer = () => {
    const parsedAmount = parseFloat(newAmount);

    const newRec: TransferRecord = {
      id: `trf-${Date.now()}`,
      fromAccount: newFromAccount,
      toAccount: newToAccount,
      amount: parsedAmount,
      date: newDate,
      attachment: newHasAttachment,
      attachmentName: newHasAttachment ? (newAttachmentFileName.trim() || `Transfer_Slip_${Date.now()}.pdf`) : undefined,
      attachmentSize: newHasAttachment ? newAttachmentSize : undefined,
      messageCode: newHasAttachment ? (newMessageCode.trim() || undefined) : undefined,
      timeUpdated: newHasAttachment ? (newTimeUpdated.trim() || new Date().toLocaleTimeString('en-GB')) : undefined,
      isCodeLocked: newHasAttachment && newMessageCode.trim() ? true : false,
      referenceNumber: newReference.trim() || `TRF-${Math.floor(100000 + Math.random() * 900000)}`,
      notes: newNotes.trim() || 'Inter-account transfer logged in firm ledger.',
      status: 'Completed',
    };

    setTransfers((prev) => [newRec, ...prev]);
    if (onTransferAdded) {
      onTransferAdded(newRec);
    }
    setShowNewModal(false);
    setShowNewDoubleCheckAlert(false);
    setNewReEnteredCode('');
    setNewReEnterError(null);
    setActiveSubTab('all');
    setNewAmount('');
    setNewReference('');
    setNewNotes('');
    setNewHasAttachment(false);
    setNewMessageCode('');
    setNewTimeUpdated(new Date().toLocaleTimeString('en-GB'));
    showToast(`Transfer of KES ${parsedAmount.toLocaleString()} recorded successfully.`);
  };

  // Submit Edit Transfer
  const handleUpdateTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTransfer) return;

    // If attachment has a code entered and it is not yet locked, show double-check verification alert
    if (editTransfer.attachment && editTransfer.messageCode?.trim() && !editTransfer.isCodeLocked) {
      setShowEditDoubleCheckAlert(true);
      setEditReEnteredCode('');
      setEditReEnterError(null);
      return;
    }

    finalizeUpdateTransfer(editTransfer);
  };

  const finalizeUpdateTransfer = (recordToSave: TransferRecord) => {
    const finalized: TransferRecord = {
      ...recordToSave,
      isCodeLocked: recordToSave.attachment && recordToSave.messageCode?.trim() ? true : recordToSave.isCodeLocked,
    };
    setTransfers((prev) =>
      prev.map((t) => (t.id === finalized.id ? finalized : t))
    );
    if (viewTransfer && viewTransfer.id === finalized.id) {
      setViewTransfer(finalized);
    }
    setEditTransfer(null);
    setShowEditDoubleCheckAlert(false);
    setEditReEnteredCode('');
    setEditReEnterError(null);
    showToast(`Transfer "${finalized.referenceNumber || finalized.id}" updated successfully.`);
  };

  // Format currency
  const formatKES = (amount: number) => {
    return `KES ${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div className="space-y-4 font-sans text-slate-700">
      {/* Toast alert */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 px-4 py-3 bg-[#1e282c] border border-[#00c0ef] text-white text-xs rounded-lg shadow-2xl flex items-center space-x-2 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-[#00c0ef]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header: Title, Live Date/Time & Clock In matching Screenshot (421) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-normal text-slate-700 tracking-tight">
            Transfer
          </h1>
        </div>

        {/* Live Date, Time & Clock In Button matching Screenshot */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="text-xs text-slate-600 font-medium tracking-tight">
            {currentDateTime || 'Loading date & time...'}
          </div>

          <button
            onClick={() => {
              setIsClockedIn(!isClockedIn);
              showToast(isClockedIn ? 'Clocked out of accounting session.' : 'Clocked into accounting session.');
            }}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded bg-[#3c8dbc] hover:bg-[#357ca5] text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Clock In</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs & Filter matching Screenshot (421): "All Transfer", "New Transfer" */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setActiveSubTab('all')}
            className={`px-4 py-2 text-xs font-semibold rounded-t border-b-2 transition-all ${
              activeSubTab === 'all'
                ? 'border-[#00c0ef] text-[#00c0ef] bg-white shadow-2xs'
                : 'border-transparent text-slate-500 hover:text-slate-700 bg-transparent'
            }`}
          >
            All Transfer
          </button>
          <button
            onClick={() => {
              setActiveSubTab('new');
              setShowNewModal(true);
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-t border-b-2 transition-all flex items-center space-x-1.5 ${
              activeSubTab === 'new'
                ? 'border-[#00c0ef] text-[#00c0ef] bg-white shadow-2xs'
                : 'border-transparent text-slate-500 hover:text-slate-700 bg-transparent'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Transfer</span>
          </button>
        </div>

        {/* Filter Toggle Button */}
        <div>
          <button
            onClick={() => setShowFilterDrawer(!showFilterDrawer)}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors border ${
              showFilterDrawer
                ? 'bg-cyan-50 border-cyan-300 text-cyan-800'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filter</span>
          </button>
        </div>
      </div>

      {/* Filter Drawer */}
      {showFilterDrawer && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs animate-in fade-in">
          <div>
            <label className="block text-slate-600 font-semibold mb-1">From Account</label>
            <select
              value={filterFromAccount}
              onChange={(e) => {
                setFilterFromAccount(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Source Accounts</option>
              <option value="Main account">Main account</option>
              <option value="ABSA">ABSA</option>
              <option value="Gulf African Bank">Gulf African Bank</option>
              <option value="Client Trust Bank">Client Trust Bank</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">To Account</label>
            <select
              value={filterToAccount}
              onChange={(e) => {
                setFilterToAccount(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Destination Accounts</option>
              <option value="ABSA">ABSA</option>
              <option value="Main account">Main account</option>
              <option value="Gulf African Bank">Gulf African Bank</option>
              <option value="Petty Cash">Petty Cash</option>
            </select>
          </div>

          {(filterFromAccount !== 'ALL' || filterToAccount !== 'ALL') && (
            <div className="flex items-end">
              <button
                onClick={() => {
                  setFilterFromAccount('ALL');
                  setFilterToAccount('ALL');
                  setCurrentPage(1);
                }}
                className="text-xs text-rose-600 hover:underline py-1.5"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* Action Toolbar matching Screenshot (421) */}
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

          {/* Green selected indicator button matching screenshot (421) */}
          <button
            onClick={() => {
              showToast(transfers.length === 0 ? 'No records available to select.' : `${transfers.length} records available.`);
            }}
            className="bg-[#00a65a] hover:bg-[#008d4c] text-white text-[11px] font-semibold px-2.5 py-1 rounded transition-colors flex items-center space-x-1"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>selected</span>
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
        </div>

        {/* Right Search Input matching Screenshot (421) */}
        <div className="flex items-center space-x-2">
          <label htmlFor="transfer-search-box" className="text-xs text-slate-600 whitespace-nowrap">
            Search all columns:
          </label>
          <div className="relative">
            <input
              id="transfer-search-box"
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

      {/* Main Transfer Table matching Screenshot (421) */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-700 border-b border-slate-200 font-semibold">
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700">From Account</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700">To Account</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700">Amount</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700">Date</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700 text-center">Attachment</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {paginatedTransfers.length > 0 ? (
                paginatedTransfers.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-4 font-medium text-slate-800 whitespace-nowrap">
                      {item.fromAccount}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-800 whitespace-nowrap">
                      {item.toAccount}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-slate-800 whitespace-nowrap">
                      {formatKES(item.amount)}
                    </td>
                    <td className="py-2.5 px-4 text-[#00c0ef] font-mono whitespace-nowrap">
                      {item.date}
                    </td>
                    {/* Attachment Column with Message Code & Time Updating */}
                    <td className="py-2.5 px-4 text-center whitespace-nowrap">
                      {item.attachment ? (
                        <button
                          onClick={() => setAttachmentModalTransfer(item)}
                          title={`Attachment: ${item.attachmentName || 'Transfer Slip'} • Message Code: ${item.messageCode || 'N/A'} • Time Updated: ${item.timeUpdated || 'N/A'}`}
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
                            setAttachmentModalTransfer({
                              ...item,
                              attachment: true,
                              attachmentName: `Transfer_Advice_${item.id}.pdf`,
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
                    <td className="py-2.5 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center space-x-1">
                        <button
                          onClick={() => setViewTransfer(item)}
                          title="View Transfer Details"
                          className="bg-[#00c0ef] hover:bg-[#00a5cd] text-white p-1 rounded transition-colors"
                        >
                          <Eye className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => setEditTransfer(item)}
                          title="Edit Transfer"
                          className="bg-[#3c8dbc] hover:bg-[#357ca5] text-white p-1 rounded transition-colors"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => handleDeleteSingle(item.id)}
                          title="Delete Transfer"
                          className="bg-[#dd4b39] hover:bg-[#c23321] text-white p-1 rounded transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                /* Exactly matching Screenshot (421): No Data Available row */
                <tr>
                  <td
                    colSpan={6}
                    className="py-4 px-4 text-center text-xs text-slate-500 bg-slate-50/50"
                  >
                    No Data Available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer matching Screenshot (421): Showing 0 to 0 of 0 Entries + Previous/Next */}
        <div className="bg-slate-50 px-4 py-2.5 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <div>
            Showing {filteredTransfers.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} to{' '}
            {Math.min(currentPage * pageSize, filteredTransfers.length)} of {filteredTransfers.length} Entries
          </div>

          <div className="flex items-center space-x-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1 || filteredTransfers.length === 0}
              className={`px-3 py-1 rounded text-xs border border-slate-200 transition-colors ${
                currentPage === 1 || filteredTransfers.length === 0
                  ? 'bg-white text-slate-300 cursor-not-allowed border-slate-200'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              Previous
            </button>

            {filteredTransfers.length > 0 && (
              <span className="px-3 py-1 rounded text-xs font-semibold bg-[#00c0ef] text-white border border-[#00c0ef]">
                {currentPage}
              </span>
            )}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages || filteredTransfers.length === 0}
              className={`px-3 py-1 rounded text-xs border border-slate-200 transition-colors ${
                currentPage >= totalPages || filteredTransfers.length === 0
                  ? 'bg-white text-slate-300 cursor-not-allowed border-slate-200'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* NEW TRANSFER MODAL */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-[#1e282c] px-5 py-4 text-white flex items-center justify-between border-b border-slate-700">
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 bg-[#00c0ef]/20 rounded-md">
                  <ArrowRightLeft className="w-5 h-5 text-[#00c0ef]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Execute Account Transfer</h3>
                  <p className="text-[11px] text-slate-300">Move funds between firm or trust bank accounts</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowNewModal(false);
                  setShowNewDoubleCheckAlert(false);
                  setNewReEnteredCode('');
                  setNewReEnterError(null);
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
                      finalizeCreateTransfer();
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
              <form onSubmit={handleCreateTransfer} className="p-5 space-y-3.5 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      From Account <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={newFromAccount}
                      onChange={(e) => setNewFromAccount(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                    >
                      <option value="Main account">Main account</option>
                      <option value="ABSA">ABSA</option>
                      <option value="Gulf African Bank">Gulf African Bank</option>
                      <option value="Client Trust Bank">Client Trust Bank</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      To Account <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={newToAccount}
                      onChange={(e) => setNewToAccount(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                    >
                      <option value="ABSA">ABSA</option>
                      <option value="Main account">Main account</option>
                      <option value="Gulf African Bank">Gulf African Bank</option>
                      <option value="Petty Cash">Petty Cash</option>
                    </select>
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
                      min="1"
                      required
                      value={newAmount}
                      onChange={(e) => setNewAmount(e.target.value)}
                      placeholder="e.g. 50000"
                      className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef] font-mono"
                    />
                  </div>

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
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Reference / Authorization #
                  </label>
                  <input
                    type="text"
                    value={newReference}
                    onChange={(e) => setNewReference(e.target.value)}
                    placeholder="e.g. TRF-ABSA-2026-091"
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Notes & Purpose
                  </label>
                  <textarea
                    rows={2}
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    placeholder="e.g. Operating cash replenishment from Main account"
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                {/* Attachment Section */}
                <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-3">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="hasAttachmentTransfer"
                      checked={newHasAttachment}
                      onChange={(e) => setNewHasAttachment(e.target.checked)}
                      className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                    />
                    <label htmlFor="hasAttachmentTransfer" className="text-slate-700 font-semibold cursor-pointer">
                      Attach signed authorization / transfer advice slip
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
                          placeholder="e.g. Transfer_Advice_Slip.pdf"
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
                            placeholder="e.g. RTGS-TRF-90218"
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

                <div className="pt-3 border-t border-slate-200 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewModal(false);
                      setActiveSubTab('all');
                    }}
                    className="px-3.5 py-1.5 rounded border border-slate-300 text-slate-600 hover:bg-slate-100 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded bg-[#00c0ef] hover:bg-[#00acd6] text-white font-semibold transition-colors flex items-center space-x-1.5 shadow-sm"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>Execute Transfer</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* EDIT TRANSFER MODAL */}
      {editTransfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-[#1e282c] px-5 py-4 text-white flex items-center justify-between border-b border-slate-700">
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 bg-[#3c8dbc]/20 rounded-md">
                  <Edit2 className="w-5 h-5 text-[#3c8dbc]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Edit Transfer Record</h3>
                  <p className="text-[11px] text-slate-300">Update transfer details for {editTransfer.referenceNumber || editTransfer.id}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setEditTransfer(null);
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
                    {editTransfer.messageCode || 'N/A'}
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
                        : editReEnteredCode && editReEnteredCode.trim() === (editTransfer.messageCode || '').trim()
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
                  {editReEnteredCode && editReEnteredCode.trim() === (editTransfer.messageCode || '').trim() && (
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
                      if (editReEnteredCode.trim() !== (editTransfer.messageCode || '').trim()) {
                        setEditReEnterError('The re-entered code does not match the highlighted code above.');
                        return;
                      }
                      finalizeUpdateTransfer({
                        ...editTransfer,
                        isCodeLocked: true,
                      });
                    }}
                    disabled={!editReEnteredCode.trim() || editReEnteredCode.trim() !== (editTransfer.messageCode || '').trim()}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-xs shadow-md transition-colors flex items-center space-x-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Confirm & Lock Code</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUpdateTransferSubmit} className="p-5 space-y-3.5 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">From Account</label>
                    <select
                      value={editTransfer.fromAccount}
                      onChange={(e) => setEditTransfer({ ...editTransfer, fromAccount: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                    >
                      <option value="Main account">Main account</option>
                      <option value="ABSA">ABSA</option>
                      <option value="Gulf African Bank">Gulf African Bank</option>
                      <option value="Client Trust Bank">Client Trust Bank</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">To Account</label>
                    <select
                      value={editTransfer.toAccount}
                      onChange={(e) => setEditTransfer({ ...editTransfer, toAccount: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                    >
                      <option value="ABSA">ABSA</option>
                      <option value="Main account">Main account</option>
                      <option value="Gulf African Bank">Gulf African Bank</option>
                      <option value="Petty Cash">Petty Cash</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Amount (KES)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={editTransfer.amount}
                      onChange={(e) => setEditTransfer({ ...editTransfer, amount: parseFloat(e.target.value) || 0 })}
                      className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef] font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Date</label>
                    <input
                      type="text"
                      required
                      value={editTransfer.date}
                      onChange={(e) => setEditTransfer({ ...editTransfer, date: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Reference Number</label>
                  <input
                    type="text"
                    value={editTransfer.referenceNumber || ''}
                    onChange={(e) => setEditTransfer({ ...editTransfer, referenceNumber: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Notes</label>
                  <textarea
                    rows={2}
                    value={editTransfer.notes || ''}
                    onChange={(e) => setEditTransfer({ ...editTransfer, notes: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                {/* Attachment Section */}
                <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-3">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="edit-transfer-attachment"
                      checked={editTransfer.attachment || false}
                      onChange={(e) =>
                        setEditTransfer({
                          ...editTransfer,
                          attachment: e.target.checked,
                          attachmentName: editTransfer.attachmentName || `Transfer_Slip_${editTransfer.id}.pdf`,
                          attachmentSize: editTransfer.attachmentSize || '184 KB',
                          messageCode: editTransfer.messageCode || '',
                          timeUpdated: editTransfer.timeUpdated || new Date().toLocaleTimeString('en-GB'),
                        })
                      }
                      className="rounded border-slate-300 text-[#00c0ef] focus:ring-[#00c0ef] cursor-pointer"
                    />
                    <label htmlFor="edit-transfer-attachment" className="text-xs font-semibold text-slate-700 cursor-pointer">
                      Attach electronic bank transfer / swift advice slip
                    </label>
                  </div>

                  {editTransfer.attachment && (
                    <div className="pt-2 border-t border-slate-200 space-y-3 animate-in fade-in">
                      <div>
                        <label className="font-medium text-slate-600 block mb-1 text-[11px]">
                          Attachment File Name
                        </label>
                        <input
                          type="text"
                          value={editTransfer.attachmentName || ''}
                          onChange={(e) =>
                            setEditTransfer({ ...editTransfer, attachmentName: e.target.value })
                          }
                          placeholder="e.g. Transfer_Advice_Slip.pdf"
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
                            {editTransfer.isCodeLocked && (
                              <span className="text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-medium flex items-center space-x-0.5">
                                <Lock className="w-2.5 h-2.5 text-amber-600" />
                                <span>Locked</span>
                              </span>
                            )}
                          </div>
                          {editTransfer.isCodeLocked ? (
                            <div className="w-full bg-slate-100 border border-slate-300 rounded px-2.5 py-1.5 text-slate-700 font-mono text-xs flex items-center justify-between shadow-inner cursor-not-allowed">
                              <span>{editTransfer.messageCode || 'N/A'}</span>
                              <Lock className="w-3 h-3 text-slate-400" />
                            </div>
                          ) : (
                            <input
                              type="text"
                              value={editTransfer.messageCode || ''}
                              onChange={(e) =>
                                setEditTransfer({ ...editTransfer, messageCode: e.target.value })
                              }
                              placeholder="e.g. RTGS-TRF-78219"
                              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 font-mono text-xs focus:outline-none focus:border-[#00c0ef]"
                            />
                          )}
                          <span className="text-[10px] text-slate-400 mt-0.5 block">
                            {editTransfer.isCodeLocked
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
                                setEditTransfer({
                                  ...editTransfer,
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
                            value={editTransfer.timeUpdated || ''}
                            onChange={(e) =>
                              setEditTransfer({ ...editTransfer, timeUpdated: e.target.value })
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
                      setEditTransfer(null);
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

      {/* VIEW TRANSFER MODAL */}
      {viewTransfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-[#1e282c] px-5 py-4 text-white flex items-center justify-between border-b border-slate-700">
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 bg-[#00c0ef]/20 rounded-md">
                  <ArrowRightLeft className="w-5 h-5 text-[#00c0ef]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Transfer Transaction Details</h3>
                  <p className="text-[11px] text-slate-300">{viewTransfer.referenceNumber || 'TRF-TRANSFER'}</p>
                </div>
              </div>
              <button
                onClick={() => setViewTransfer(null)}
                className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">From Source Account:</span>
                  <span className="font-semibold text-slate-800">{viewTransfer.fromAccount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">To Destination Account:</span>
                  <span className="font-semibold text-emerald-700">{viewTransfer.toAccount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Transfer Date:</span>
                  <span className="font-mono text-cyan-600 font-semibold">{viewTransfer.date}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Reference Number:</span>
                  <span className="font-mono font-bold text-slate-800">
                    {viewTransfer.referenceNumber || 'TRF-AUTO'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Transfer Amount:</span>
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    {formatKES(viewTransfer.amount)}
                  </span>
                </div>
              </div>

              {viewTransfer.notes && (
                <div>
                  <span className="font-semibold text-slate-600 block mb-1">Notes:</span>
                  <p className="text-slate-600 bg-slate-50 p-2.5 rounded border border-slate-200 leading-relaxed">
                    {viewTransfer.notes}
                  </p>
                </div>
              )}

              {/* Attachment Section with Message Code and Time Updating */}
              {viewTransfer.attachment && (
                <div className="rounded-xl border border-cyan-200 bg-cyan-50/40 p-3.5 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-cyan-200/60">
                    <div className="flex items-center space-x-2.5">
                      <div className="p-2 bg-cyan-100 rounded-lg text-cyan-700">
                        <Paperclip className="w-4 h-4 rotate-45" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-800 text-xs">
                          {viewTransfer.attachmentName || 'Transfer_Advice.pdf'}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Signed Authorization Slip • {viewTransfer.attachmentSize || '184 KB'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => {
                          const docContent = `========================================================================\nTRANSFER ATTACHMENT SLIP & SETTLEMENT ADVICE\n========================================================================\nReference: ${viewTransfer.referenceNumber || 'N/A'}\nFrom Account: ${viewTransfer.fromAccount}\nTo Account: ${viewTransfer.toAccount}\nDate: ${viewTransfer.date}\nAmount: KES ${viewTransfer.amount.toLocaleString()}\nMessage Code: ${viewTransfer.messageCode || 'N/A'}\nTime Updated: ${viewTransfer.timeUpdated || 'N/A'}\nNotes: ${viewTransfer.notes || 'None'}\nStatus: Verified Bank Clearance\n========================================================================`;
                          const blob = new Blob([docContent], { type: 'text/plain;charset=utf-8' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = viewTransfer.attachmentName || 'Transfer_Advice.txt';
                          document.body.appendChild(a);
                          a.click();
                          document.body.removeChild(a);
                          URL.revokeObjectURL(url);
                          showToast('Transfer slip downloaded successfully.');
                        }}
                        className="px-2.5 py-1 bg-white hover:bg-cyan-50 border border-cyan-300 text-cyan-800 font-semibold rounded text-[11px] flex items-center space-x-1 shadow-2xs transition-colors"
                      >
                        <Download className="w-3 h-3 text-cyan-600" />
                        <span>Download</span>
                      </button>
                      <button
                        onClick={() => {
                          setAttachmentModalTransfer(viewTransfer);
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
                          onClick={() => handleCopyCode(viewTransfer.messageCode || 'N/A')}
                          title="Copy Message Code"
                          className="text-cyan-700 hover:text-cyan-900 text-[10px] font-semibold flex items-center space-x-0.5 bg-cyan-50 hover:bg-cyan-100 px-1.5 py-0.5 rounded border border-cyan-200 transition-colors"
                        >
                          {copiedCode === (viewTransfer.messageCode || 'N/A') ? (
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
                        <span>{viewTransfer.messageCode || 'N/A'}</span>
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
                          onClick={() => handleUpdateTime(viewTransfer.id)}
                          title="Update timestamp to current time"
                          className="text-emerald-700 hover:text-emerald-900 text-[10px] font-semibold flex items-center space-x-1 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded border border-emerald-200 transition-colors"
                        >
                          <RefreshCw className="w-2.5 h-2.5" />
                          <span>Update Now</span>
                        </button>
                      </div>
                      <div className="font-mono font-bold text-xs text-emerald-700 bg-emerald-50/60 px-2 py-1.5 rounded border border-emerald-200 flex items-center justify-between">
                        <span>{viewTransfer.timeUpdated || '13:18:52'}</span>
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
                <span>Print Advice</span>
              </button>
              <button
                onClick={() => setViewTransfer(null)}
                className="px-4 py-1.5 rounded bg-[#00c0ef] hover:bg-[#00acd6] text-white font-semibold text-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TRANSFER ATTACHMENT & MESSAGE VERIFICATION INSPECTOR MODAL */}
      {attachmentModalTransfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95">
            {/* Header */}
            <div className="bg-[#1e282c] px-6 py-4 text-white flex items-center justify-between border-b border-slate-700">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-cyan-500/20 text-[#00c0ef] rounded-lg">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Transfer Attachment Verification</h3>
                  <p className="text-[11px] text-slate-300">
                    {attachmentModalTransfer.fromAccount} → {attachmentModalTransfer.toAccount} • {formatKES(attachmentModalTransfer.amount)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setAttachmentModalTransfer(null);
                  setShowDoubleCheckAlert(false);
                  setReEnteredCode('');
                  setReEnterError(null);
                }}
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
                    {attachmentModalTransfer.messageCode || 'N/A'}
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
                        : reEnteredCode && reEnteredCode.trim() === (attachmentModalTransfer.messageCode || '').trim()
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
                  {reEnteredCode && reEnteredCode.trim() === (attachmentModalTransfer.messageCode || '').trim() && (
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
                      if (reEnteredCode.trim() !== (attachmentModalTransfer.messageCode || '').trim()) {
                        setReEnterError('The re-entered code does not match the highlighted code above.');
                        return;
                      }
                      // Save and permanently lock!
                      const finalizedTransfer: TransferRecord = {
                        ...attachmentModalTransfer,
                        messageCode: attachmentModalTransfer.messageCode?.trim(),
                        isCodeLocked: true,
                      };
                      setTransfers((prev) =>
                        prev.map((t) => (t.id === finalizedTransfer.id ? finalizedTransfer : t))
                      );
                      if (viewTransfer && viewTransfer.id === finalizedTransfer.id) {
                        setViewTransfer(finalizedTransfer);
                      }
                      setShowDoubleCheckAlert(false);
                      setReEnteredCode('');
                      setReEnterError(null);
                      setAttachmentModalTransfer(null);
                      showToast('Transfer transaction code verified, saved, and permanently locked.');
                    }}
                    disabled={!reEnteredCode.trim() || reEnteredCode.trim() !== (attachmentModalTransfer.messageCode || '').trim()}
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
                          {attachmentModalTransfer.attachmentName || 'Transfer_Advice.pdf'}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          File Size: {attachmentModalTransfer.attachmentSize || '184 KB'} • Status: Official Authorization Slip
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const docContent = `========================================================================\nTRANSFER ATTACHMENT SLIP & SETTLEMENT ADVICE\n========================================================================\nReference: ${attachmentModalTransfer.referenceNumber || 'N/A'}\nFrom Account: ${attachmentModalTransfer.fromAccount}\nTo Account: ${attachmentModalTransfer.toAccount}\nDate: ${attachmentModalTransfer.date}\nAmount: KES ${attachmentModalTransfer.amount.toLocaleString()}\nMessage Code: ${attachmentModalTransfer.messageCode || 'N/A'}\nTime Updated: ${attachmentModalTransfer.timeUpdated || 'N/A'}\nNotes: ${attachmentModalTransfer.notes || 'None'}\nStatus: Verified Bank Clearance\n========================================================================`;
                        const blob = new Blob([docContent], { type: 'text/plain;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = attachmentModalTransfer.attachmentName || 'Transfer_Advice.txt';
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                        showToast('Transfer advice slip downloaded successfully.');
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
                      {attachmentModalTransfer.isCodeLocked ? (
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

                    {attachmentModalTransfer.isCodeLocked ? (
                      <div className="flex items-center space-x-2">
                        <div className="flex-1 px-3 py-2 bg-slate-100 border border-slate-300 rounded-lg font-mono font-bold text-slate-800 text-xs flex items-center justify-between shadow-inner">
                          <span>{attachmentModalTransfer.messageCode || 'N/A'}</span>
                          <span className="flex items-center space-x-1 text-[10px] text-amber-800 bg-amber-100/90 px-2 py-0.5 rounded border border-amber-300 font-semibold font-sans">
                            <Lock className="w-3 h-3 text-amber-700" />
                            <span>Locked & Immutable</span>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(attachmentModalTransfer.messageCode || '')}
                          className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center space-x-1 border border-slate-300 transition-colors"
                        >
                          {copiedCode === attachmentModalTransfer.messageCode ? (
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
                          value={attachmentModalTransfer.messageCode || ''}
                          onChange={(e) =>
                            setAttachmentModalTransfer({
                              ...attachmentModalTransfer,
                              messageCode: e.target.value,
                            })
                          }
                          placeholder="Enter transaction message code..."
                          className="flex-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono font-bold text-slate-900 text-xs focus:bg-white focus:outline-none focus:border-[#00c0ef]"
                        />
                        <button
                          type="button"
                          onClick={() => handleCopyCode(attachmentModalTransfer.messageCode || '')}
                          className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center space-x-1 border border-slate-300 transition-colors"
                        >
                          {copiedCode === attachmentModalTransfer.messageCode ? (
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
                      {attachmentModalTransfer.isCodeLocked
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
                        value={attachmentModalTransfer.timeUpdated || ''}
                        onChange={(e) =>
                          setAttachmentModalTransfer({
                            ...attachmentModalTransfer,
                            timeUpdated: e.target.value,
                          })
                        }
                        placeholder="HH:mm:ss"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono font-bold text-emerald-700 text-xs focus:bg-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Extra Transfer Audit Info */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-2 gap-2 text-slate-600 text-[11px]">
                    <div>
                      <span className="block text-[10px] uppercase font-bold text-slate-400">Source Account</span>
                      <span className="font-medium text-slate-800">{attachmentModalTransfer.fromAccount}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase font-bold text-slate-400">Destination Account</span>
                      <span className="font-medium text-emerald-700">{attachmentModalTransfer.toAccount}</span>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAttachmentModalTransfer(null);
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
                      if (!attachmentModalTransfer.isCodeLocked && attachmentModalTransfer.messageCode?.trim()) {
                        setShowDoubleCheckAlert(true);
                        setReEnteredCode('');
                        setReEnterError(null);
                        return;
                      }

                      // Otherwise, code is already locked or empty, save adjustments
                      setTransfers((prev) =>
                        prev.map((t) => (t.id === attachmentModalTransfer.id ? attachmentModalTransfer : t))
                      );
                      if (viewTransfer && viewTransfer.id === attachmentModalTransfer.id) {
                        setViewTransfer(attachmentModalTransfer);
                      }
                      setAttachmentModalTransfer(null);
                      showToast('Transfer attachment verification updated successfully.');
                    }}
                    className="px-4 py-2 rounded-lg bg-[#00c0ef] hover:bg-[#00acd6] text-white font-semibold text-xs shadow-sm transition-colors flex items-center space-x-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>{attachmentModalTransfer.isCodeLocked ? 'Save Changes' : 'Verify & Lock Code'}</span>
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
