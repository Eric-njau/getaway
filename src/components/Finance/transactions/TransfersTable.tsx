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
  Building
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
  const [showNewModal, setShowNewModal] = useState<boolean>(false);

  // Form states for New Transfer
  const [newFromAccount, setNewFromAccount] = useState('Main account');
  const [newToAccount, setNewToAccount] = useState('ABSA');
  const [newAmount, setNewAmount] = useState('');
  const [newDate, setNewDate] = useState('09.21.2026');
  const [newReference, setNewReference] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newHasAttachment, setNewHasAttachment] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Primary dataset: empty by default to match Screenshot (421) "No Data Available"
  const [transfers, setTransfers] = useState<TransferRecord[]>([]);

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
        if (!matchFrom && !matchTo && !matchDate && !matchAmount && !matchRef) {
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
    if (filteredTransfers.length === 0) {
      showToast('No transfer records to export.');
      return;
    }
    const headers = ['From Account', 'To Account', 'Amount (KES)', 'Date', 'Reference', 'Status'];
    const rows = filteredTransfers.map((t) => [
      t.fromAccount,
      t.toAccount,
      t.amount.toFixed(2),
      t.date,
      t.referenceNumber || '',
      t.status || 'Completed',
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.map((cell) => `"${cell}"`).join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Transfers_Export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('CSV export downloaded successfully.');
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

    const newRec: TransferRecord = {
      id: `trf-${Date.now()}`,
      fromAccount: newFromAccount,
      toAccount: newToAccount,
      amount: parsedAmount,
      date: newDate,
      attachment: newHasAttachment,
      attachmentName: newHasAttachment ? `Transfer_Slip_${Date.now()}.pdf` : undefined,
      referenceNumber: newReference.trim() || `TRF-${Math.floor(100000 + Math.random() * 900000)}`,
      notes: newNotes.trim() || 'Inter-account transfer logged in firm ledger.',
      status: 'Completed',
    };

    setTransfers((prev) => [newRec, ...prev]);
    if (onTransferAdded) {
      onTransferAdded(newRec);
    }
    setShowNewModal(false);
    setActiveSubTab('all');
    setNewAmount('');
    setNewReference('');
    setNewNotes('');
    setNewHasAttachment(false);
    showToast(`Transfer of KES ${parsedAmount.toLocaleString()} recorded successfully.`);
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

      {/* Sub-tabs bar matching Screenshot (421): All Transfer, New Transfer + Filter */}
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
            All Transfer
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
            New Transfer
          </button>
        </div>

        {/* Filter Toggle Icon */}
        <button
          onClick={() => setShowFilterDrawer(!showFilterDrawer)}
          title="Toggle Filter Options"
          className={`p-1.5 rounded border border-slate-200 bg-white transition-colors text-slate-600 hover:text-slate-900 shadow-xs ${
            showFilterDrawer ? 'bg-slate-100 text-slate-900 border-slate-300' : 'hover:bg-slate-50'
          }`}
        >
          <Filter className="w-4 h-4" />
        </button>
      </div>

      {/* Filter Drawer */}
      {showFilterDrawer && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center space-x-2">
            <span className="font-medium text-slate-600">From Account:</span>
            <select
              value={filterFromAccount}
              onChange={(e) => setFilterFromAccount(e.target.value)}
              className="bg-white border border-slate-300 rounded px-2.5 py-1 text-slate-700 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Accounts</option>
              <option value="Main account">Main account</option>
              <option value="ABSA">ABSA</option>
              <option value="Gulf African Bank">Gulf African Bank</option>
              <option value="IOLTA Trust Bank">IOLTA Trust Bank</option>
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <span className="font-medium text-slate-600">To Account:</span>
            <select
              value={filterToAccount}
              onChange={(e) => setFilterToAccount(e.target.value)}
              className="bg-white border border-slate-300 rounded px-2.5 py-1 text-slate-700 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Accounts</option>
              <option value="Main account">Main account</option>
              <option value="ABSA">ABSA</option>
              <option value="Gulf African Bank">Gulf African Bank</option>
              <option value="Petty Cash">Petty Cash</option>
            </select>
          </div>

          {(filterFromAccount !== 'ALL' || filterToAccount !== 'ALL') && (
            <button
              onClick={() => {
                setFilterFromAccount('ALL');
                setFilterToAccount('ALL');
              }}
              className="text-xs text-rose-600 hover:underline"
            >
              Reset Filters
            </button>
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
              showToast(transfers.length === 0 ? 'No records available to select.' : '0 records currently selected.');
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
                    <td className="py-2.5 px-4 text-center whitespace-nowrap">
                      {item.attachment ? (
                        <button
                          onClick={() => setViewTransfer(item)}
                          title={`Download ${item.attachmentName || 'Transfer Slip'}`}
                          className="text-slate-500 hover:text-slate-800 inline-flex items-center justify-center"
                        >
                          <Paperclip className="w-3.5 h-3.5 rotate-45 text-slate-500 hover:text-cyan-600" />
                        </button>
                      ) : (
                        <span className="text-slate-300">-</span>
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
                  setActiveSubTab('all');
                }}
                className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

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
                    <option value="IOLTA Trust Bank">IOLTA Trust Bank</option>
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
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800 focus:outline-none focus:border-[#00c0ef]"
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

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="hasAttachmentTransfer"
                  checked={newHasAttachment}
                  onChange={(e) => setNewHasAttachment(e.target.checked)}
                  className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                />
                <label htmlFor="hasAttachmentTransfer" className="text-slate-600 font-medium cursor-pointer">
                  Attach signed authorization / transfer advice slip
                </label>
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
                  className="px-4 py-1.5 rounded bg-[#00c0ef] hover:bg-[#00acd6] text-white font-semibold transition-colors flex items-center space-x-1.5"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>Execute Transfer</span>
                </button>
              </div>
            </form>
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
                  <p className="text-[11px] text-slate-300">{viewTransfer.referenceNumber}</p>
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
                  <span className="text-slate-500">Amount:</span>
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    {formatKES(viewTransfer.amount)}
                  </span>
                </div>
              </div>

              {viewTransfer.notes && (
                <div>
                  <span className="font-semibold text-slate-600 block mb-1">Notes:</span>
                  <p className="text-slate-600 bg-slate-50 p-2.5 rounded border border-slate-200">
                    {viewTransfer.notes}
                  </p>
                </div>
              )}
            </div>

            <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-end space-x-2">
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
    </div>
  );
};
