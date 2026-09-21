import React, { useState, useEffect } from 'react';
import {
  Clock,
  Printer,
  FileSpreadsheet,
  FileText,
  Copy,
  Search,
  Check,
  Edit2,
  Trash2,
  ChevronDown,
  CheckCircle2,
  X,
  Plus,
  MessageSquare,
  Sparkles,
  DollarSign,
  CreditCard,
  Send,
  Zap,
  Repeat,
  RefreshCw,
  Eye
} from 'lucide-react';
import { FinanceRecurringInvoice } from '../../../types';

interface RecurringInvoicesTableProps {
  recurringProfiles: FinanceRecurringInvoice[];
  onViewProfile?: (profile: FinanceRecurringInvoice) => void;
  onRunCycleNow?: (profile: FinanceRecurringInvoice) => void;
  onToggleStatus?: (profileId: string) => void;
  onNewRecurring?: (profile: FinanceRecurringInvoice) => void;
  onDeleteRecurring?: (profileId: string) => void;
  onUpdateStatus?: (profileId: string, newStatus: FinanceRecurringInvoice['status']) => void;
}

export const RecurringInvoicesTable: React.FC<RecurringInvoicesTableProps> = ({
  recurringProfiles,
  onViewProfile,
  onRunCycleNow,
  onToggleStatus,
  onNewRecurring,
  onDeleteRecurring,
  onUpdateStatus,
}) => {
  // Local list state - initialize with empty if user wants exact screenshot replica, or profiles
  // We provide sample profiles and a quick button to toggle empty screenshot replica vs loaded records
  const [items, setItems] = useState<FinanceRecurringInvoice[]>([]);
  const [activeTab, setActiveTab] = useState<'recurring' | 'create'>('recurring');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeActionMenuId, setActiveActionMenuId] = useState<string | null>(null);
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<FinanceRecurringInvoice | null>(null);
  const [showAssistantModal, setShowAssistantModal] = useState(false);
  const [assistantPrompt, setAssistantPrompt] = useState('');
  const [assistantMessages, setAssistantMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: 'Hello! I am your Law Firm Hub Pro recurring billing assistant. How can I assist with your retainers or scheduled invoices today?',
    },
  ]);

  // Real-time date display matching "Monday 21st September - 2026, Time 12:31:15"
  const [currentTimeStr, setCurrentTimeStr] = useState('Monday 21st September - 2026, Time 12:31:15');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      const dayName = days[now.getDay()];
      const dayNum = now.getDate();
      const suffix =
        dayNum === 1 || dayNum === 21 || dayNum === 31
          ? 'st'
          : dayNum === 2 || dayNum === 22
          ? 'nd'
          : dayNum === 3 || dayNum === 23
          ? 'rd'
          : 'th';
      const monthName = months[now.getMonth()];
      const year = 2026;
      const hours = now.getHours().toString().padStart(2, '0');
      const minutes = now.getMinutes().toString().padStart(2, '0');
      const seconds = now.getSeconds().toString().padStart(2, '0');

      setCurrentTimeStr(`${dayName} ${dayNum}${suffix} ${monthName} - ${year}, Time ${hours}:${minutes}:${seconds}`);
    };

    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Convert raw profile or date string to MM.DD.YYYY
  const formatDateDisplay = (dateStr?: string) => {
    if (!dateStr) return '-';
    if (dateStr.includes('-')) {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        return `${parts[1]}.${parts[2]}.${parts[0]}`;
      }
    }
    return dateStr;
  };

  // Filtered rows
  const filteredItems = items.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const invNum = (item.invoiceNumber || item.profileNumber).toLowerCase();
    const client = item.clientName.toLowerCase();
    const status = item.status.toLowerCase();
    const amount = (item.dueAmount || item.totalAmount).toString();
    return invNum.includes(q) || client.includes(q) || status.includes(q) || amount.includes(q);
  });

  const totalEntries = filteredItems.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedItems = filteredItems.slice(startIndex, startIndex + pageSize);

  // Toggle selection
  const handleToggleSelectAll = () => {
    if (selectedIds.length === paginatedItems.length && paginatedItems.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedItems.map((item) => item.id));
    }
  };

  const handleToggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // Exports
  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    if (filteredItems.length === 0) {
      showToast('No records available to export.');
      return;
    }
    const headers = ['Invoice', 'Due Date', 'Client Name', 'Due Amount (KES)', 'Status', 'Tags'];
    const rows = filteredItems.map((item) => [
      item.invoiceNumber || item.profileNumber,
      formatDateDisplay(item.dueDate || item.nextRunDate),
      `"${item.clientName.replace(/"/g, '""')}"`,
      item.dueAmount || item.totalAmount,
      item.status,
      '-',
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Recurring_Invoices_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Recurring invoices CSV downloaded.');
  };

  const handleCopyClipboard = () => {
    if (filteredItems.length === 0) {
      showToast('No records available to copy.');
      return;
    }
    const text = filteredItems
      .map(
        (i) =>
          `${i.invoiceNumber || i.profileNumber}\t${formatDateDisplay(i.dueDate || i.nextRunDate)}\t${i.clientName}\tKES ${(i.dueAmount || i.totalAmount).toLocaleString()}\t${i.status}`
      )
      .join('\n');
    navigator.clipboard.writeText(text);
    showToast('Copied to clipboard.');
  };

  // Seed sample data for testing when requested
  const handleLoadSampleData = () => {
    const samples: FinanceRecurringInvoice[] = [
      {
        id: 'rec_inv_001',
        tenantId: 'ten_vano_law',
        profileNumber: 'REC-2026-001',
        invoiceNumber: '[REC-INV]-2026-Sep-21-0001',
        profileName: 'Corporate General Counsel Retainer',
        clientName: 'Lucy Waithera',
        matterTitle: 'Regulatory Compliance & Statutory Filing Retainer',
        practiceArea: 'Corporate & Commercial',
        frequency: 'Monthly',
        feeAmount: 66000,
        disbursements: 0,
        totalAmount: 66000,
        dueAmount: 66000,
        startDate: '2026-01-01',
        nextRunDate: '2026-09-21',
        dueDate: '2026-09-21',
        completedCycles: 8,
        status: 'Active',
        autoSendEmail: true,
        paymentMethod: 'ACH Direct Debit',
        responsibleAttorney: 'Faith Odhiambo, Adv.',
        notes: 'Monthly corporate governance & compliance cycle.',
      },
      {
        id: 'rec_inv_002',
        tenantId: 'ten_vano_law',
        profileNumber: 'REC-2026-002',
        invoiceNumber: '[REC-INV]-2026-Sep-28-0002',
        profileName: 'Land & Asset Monitoring Retainer',
        clientName: 'Isaac Nyabuto',
        matterTitle: 'Real Estate Portfolio & Title Conveyance Retainer',
        practiceArea: 'Real Estate & Land',
        frequency: 'Monthly',
        feeAmount: 58000,
        disbursements: 0,
        totalAmount: 58000,
        dueAmount: 58000,
        startDate: '2026-03-01',
        nextRunDate: '2026-09-28',
        dueDate: '2026-09-28',
        completedCycles: 6,
        status: 'Not Paid',
        autoSendEmail: true,
        paymentMethod: 'Wire Transfer',
        responsibleAttorney: 'Alexander Vano, Esq.',
        notes: 'Monthly real estate conveyancing retainership.',
      },
      {
        id: 'rec_inv_003',
        tenantId: 'ten_vano_law',
        profileNumber: 'REC-2026-003',
        invoiceNumber: '[REC-INV]-2026-Oct-01-0003',
        profileName: 'Outside Corporate Counsel',
        clientName: 'Apex Health Holdings, Inc.',
        matterTitle: 'General Corporate Governance & Securities Retainer',
        practiceArea: 'Corporate & M&A',
        frequency: 'Monthly',
        feeAmount: 35000,
        disbursements: 1200,
        totalAmount: 36200,
        dueAmount: 36200,
        startDate: '2026-01-01',
        nextRunDate: '2026-10-01',
        dueDate: '2026-10-01',
        completedCycles: 9,
        status: 'Paid',
        autoSendEmail: true,
        paymentMethod: 'ACH Direct Debit',
        responsibleAttorney: 'Alexander Vano, Esq.',
        notes: 'Monthly corporate governance retainer.',
      },
    ];
    setItems(samples);
    showToast('Loaded 3 sample recurring invoices.');
  };

  const handleClearToScreenshot = () => {
    setItems([]);
    setSelectedIds([]);
    showToast('Reset to default screenshot view (No Data Available).');
  };

  // Create Invoice Form State
  const [newFormData, setNewFormData] = useState({
    clientName: '',
    profileName: 'Legal Retainer Services',
    matterTitle: '',
    frequency: 'Monthly' as 'Weekly' | 'Monthly' | 'Quarterly' | 'Annual',
    dueDate: '2026-09-21',
    dueAmount: 50000,
    practiceArea: 'Corporate & Commercial',
    responsibleAttorney: 'Faith Odhiambo, Adv.',
    autoSendEmail: true,
    paymentMethod: 'ACH Direct Debit',
    notes: '',
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFormData.clientName.trim()) {
      showToast('Please enter a client name.');
      return;
    }

    const count = items.length + 1;
    const pad = count.toString().padStart(4, '0');
    const createdItem: FinanceRecurringInvoice = {
      id: `rec_created_${Date.now()}`,
      tenantId: 'ten_vano_law',
      profileNumber: `REC-2026-${pad}`,
      invoiceNumber: `[REC-INV]-2026-Sep-21-${pad}`,
      profileName: newFormData.profileName,
      clientName: newFormData.clientName,
      matterTitle: newFormData.matterTitle || 'Corporate Retainer Services',
      practiceArea: newFormData.practiceArea,
      frequency: newFormData.frequency,
      feeAmount: Number(newFormData.dueAmount),
      disbursements: 0,
      totalAmount: Number(newFormData.dueAmount),
      dueAmount: Number(newFormData.dueAmount),
      startDate: newFormData.dueDate,
      nextRunDate: newFormData.dueDate,
      dueDate: newFormData.dueDate,
      completedCycles: 1,
      status: 'Active',
      autoSendEmail: newFormData.autoSendEmail,
      paymentMethod: newFormData.paymentMethod,
      responsibleAttorney: newFormData.responsibleAttorney,
      notes: newFormData.notes,
    };

    setItems((prev) => [createdItem, ...prev]);
    if (onNewRecurring) {
      onNewRecurring(createdItem);
    }
    setActiveTab('recurring');
    showToast(`Recurring Invoice ${createdItem.invoiceNumber} created successfully.`);
  };

  // Status Badge
  const getStatusBadge = (status: FinanceRecurringInvoice['status']) => {
    switch (status) {
      case 'Active':
      case 'Paid':
        return (
          <span className="px-2.5 py-1 text-[11px] font-semibold rounded bg-[#00a65a] text-white shadow-2xs">
            {status === 'Active' ? 'Active' : 'Paid'}
          </span>
        );
      case 'Not Paid':
        return (
          <span className="px-2.5 py-1 text-[11px] font-semibold rounded bg-[#dd4b39] text-white shadow-2xs">
            Not Paid
          </span>
        );
      case 'Partially Paid':
        return (
          <span className="px-2.5 py-1 text-[11px] font-semibold rounded bg-[#f39c12] text-white shadow-2xs">
            Partially Paid
          </span>
        );
      case 'Paused':
        return (
          <span className="px-2.5 py-1 text-[11px] font-semibold rounded bg-[#f39c12] text-white shadow-2xs">
            Paused
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 text-[11px] font-semibold rounded bg-slate-500 text-white shadow-2xs">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-4 font-sans text-slate-700">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 px-4 py-3 bg-[#1e282c] border border-[#00c0ef] text-white text-xs rounded-lg shadow-2xl flex items-center space-x-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-[#00c0ef]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header: Title, Live Date/Time & Clock In matching Screenshot (414) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-normal text-slate-600 tracking-tight font-sans">
            Recurring Invoice
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-xs text-slate-500 font-sans">
            {currentTimeStr}
          </div>

          <button
            onClick={() => {
              setIsClockedIn(!isClockedIn);
              showToast(isClockedIn ? 'Clocked Out successfully.' : 'Clocked In successfully.');
            }}
            className="px-3 py-1.5 rounded text-xs font-semibold text-white flex items-center space-x-1.5 shadow-sm transition-all bg-[#00a65a] hover:bg-[#008d4c]"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{isClockedIn ? 'Clocked In' : 'Clock In'}</span>
          </button>
        </div>
      </div>

      {/* Quick Testing Bar to easily view either 1:1 Screenshot Empty State OR Sample Populated State */}
      <div className="flex items-center justify-between text-xs py-1 text-slate-500">
        <div className="flex items-center space-x-2">
          <span className="text-[11px] text-slate-400">View mode:</span>
          {items.length === 0 ? (
            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium text-[11px] border border-emerald-200">
              Exact Screenshot View (No Data Available)
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded bg-cyan-50 text-cyan-700 font-medium text-[11px] border border-cyan-200">
              Populated View ({items.length} records)
            </span>
          )}
        </div>

        <div className="flex items-center space-x-2">
          {items.length === 0 ? (
            <button
              onClick={handleLoadSampleData}
              className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs transition-colors flex items-center space-x-1 border border-slate-300"
            >
              <Plus className="w-3 h-3 text-[#00c0ef]" />
              <span>Load Sample Data</span>
            </button>
          ) : (
            <button
              onClick={handleClearToScreenshot}
              className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs transition-colors flex items-center space-x-1 border border-slate-300"
            >
              <RefreshCw className="w-3 h-3 text-slate-500" />
              <span>Reset to Screenshot (Empty)</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Container Card matching Screenshot (414) */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        {/* Navigation Tabs */}
        <div className="flex items-center border-b border-slate-200 px-4 pt-2">
          <button
            onClick={() => setActiveTab('recurring')}
            className={`px-4 py-2.5 text-xs font-semibold transition-all border-b-2 ${
              activeTab === 'recurring'
                ? 'border-[#00c0ef] text-slate-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Recurring Invoice
          </button>
          <button
            onClick={() => setActiveTab('create')}
            className={`px-4 py-2.5 text-xs font-semibold transition-all border-b-2 ${
              activeTab === 'create'
                ? 'border-[#00c0ef] text-slate-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Create Invoice
          </button>
        </div>

        {/* Tab 1: Recurring Invoice Table */}
        {activeTab === 'recurring' && (
          <div className="p-4 space-y-4">
            {/* Action Bar: 10 dropdown, Print, selected, Excel, CSV, Copy, Search */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {/* 10 Dropdown */}
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-none focus:border-[#00c0ef]"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>

                {/* Print Button (Red) */}
                <button
                  onClick={handlePrint}
                  title="Print"
                  className="p-1.5 bg-[#dd4b39] hover:bg-[#c93b2a] text-white rounded shadow-2xs transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                </button>

                {/* Selected Button (Green) with Document Icon */}
                <button
                  onClick={() => {
                    if (selectedIds.length === 0) {
                      showToast('No invoices selected.');
                    } else {
                      showToast(`${selectedIds.length} invoice(s) selected.`);
                    }
                  }}
                  className="px-2.5 py-1.5 bg-[#00a65a] hover:bg-[#008d4c] text-white rounded font-medium flex items-center space-x-1 shadow-2xs transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>selected{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}</span>
                </button>

                {/* Excel Button (Purple) */}
                <button
                  onClick={handleExportCSV}
                  title="Export to Excel"
                  className="p-1.5 bg-[#605ca8] hover:bg-[#514d95] text-white rounded shadow-2xs transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                </button>

                {/* CSV/PDF Button (Blue) */}
                <button
                  onClick={handleExportCSV}
                  title="Export to CSV"
                  className="p-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded shadow-2xs transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                </button>

                {/* Copy Button (Cyan) */}
                <button
                  onClick={handleCopyClipboard}
                  title="Copy Data"
                  className="p-1.5 bg-[#39cccc] hover:bg-[#2ec0c0] text-white rounded shadow-2xs transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Search all columns on Right */}
              <div className="flex items-center space-x-2">
                <span className="text-slate-600 text-xs">Search all columns:</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder=""
                  className="px-2.5 py-1 bg-white border border-slate-300 rounded text-slate-800 text-xs focus:outline-none focus:border-[#00c0ef] w-48 transition-colors"
                />
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Invoice</th>
                    <th className="py-2.5 px-3">Due Date</th>
                    <th className="py-2.5 px-3">Client Name</th>
                    <th className="py-2.5 px-3">Due Amount</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-center">Tags</th>
                    <th className="py-2.5 px-3 text-center">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200">
                  {paginatedItems.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-7 text-center text-slate-500 font-normal">
                        No Data Available
                      </td>
                    </tr>
                  ) : (
                    paginatedItems.map((item) => {
                      const isSelected = selectedIds.includes(item.id);
                      const invNumber = item.invoiceNumber || item.profileNumber;
                      const dueDateFormatted = formatDateDisplay(item.dueDate || item.nextRunDate);
                      const dueAmt = item.dueAmount || item.totalAmount;

                      return (
                        <tr
                          key={item.id}
                          className={`hover:bg-slate-50/80 transition-colors ${
                            isSelected ? 'bg-cyan-50/40' : ''
                          }`}
                        >
                          {/* Invoice Number (Cyan clickable link) */}
                          <td className="py-2.5 px-3 font-medium text-[#00c0ef] hover:underline cursor-pointer">
                            <button
                              onClick={() => {
                                if (onViewProfile) onViewProfile(item);
                                else showToast(`Viewing invoice ${invNumber}`);
                              }}
                              className="text-left font-sans"
                            >
                              {invNumber}
                            </button>
                          </td>

                          {/* Due Date */}
                          <td className="py-2.5 px-3 text-slate-600 font-sans">
                            {dueDateFormatted}
                          </td>

                          {/* Client Name */}
                          <td className="py-2.5 px-3 text-slate-700 font-medium font-sans">
                            {item.clientName}
                          </td>

                          {/* Due Amount */}
                          <td className="py-2.5 px-3 font-sans text-slate-700 font-medium">
                            KES {dueAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>

                          {/* Status Badge */}
                          <td className="py-2.5 px-3">
                            {getStatusBadge(item.status)}
                          </td>

                          {/* Tags */}
                          <td className="py-2.5 px-3 text-center text-slate-400">
                            -
                          </td>

                          {/* Action Buttons */}
                          <td className="py-2.5 px-3 text-center">
                            <div className="flex items-center justify-center space-x-1 relative">
                              {/* Purple Duplicate/Copy */}
                              <button
                                onClick={() => {
                                  const copyItem: FinanceRecurringInvoice = {
                                    ...item,
                                    id: `rec_${Date.now()}`,
                                    invoiceNumber: `${invNumber}-COPY`,
                                    status: 'Active',
                                  };
                                  setItems((prev) => [copyItem, ...prev]);
                                  showToast(`Recurring invoice duplicated as ${copyItem.invoiceNumber}.`);
                                }}
                                title="Duplicate"
                                className="p-1.5 bg-[#605ca8] hover:bg-[#514d95] text-white rounded shadow-2xs transition-colors"
                              >
                                <Copy className="w-3 h-3" />
                              </button>

                              {/* Blue Edit */}
                              <button
                                onClick={() => setEditingItem(item)}
                                title="Edit"
                                className="p-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded shadow-2xs transition-colors"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>

                              {/* Red Delete */}
                              <button
                                onClick={() => {
                                  if (confirm(`Are you sure you want to delete ${invNumber}?`)) {
                                    setItems((prev) => prev.filter((i) => i.id !== item.id));
                                    if (onDeleteRecurring) onDeleteRecurring(item.id);
                                    showToast(`${invNumber} deleted.`);
                                  }
                                }}
                                title="Delete"
                                className="p-1.5 bg-[#dd4b39] hover:bg-[#c93b2a] text-white rounded shadow-2xs transition-colors"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>

                              {/* White Change ▾ Dropdown */}
                              <div className="relative">
                                <button
                                  onClick={() =>
                                    setActiveActionMenuId(
                                      activeActionMenuId === item.id ? null : item.id
                                    )
                                  }
                                  className="px-2 py-1 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded text-[11px] font-medium flex items-center space-x-1 shadow-2xs transition-colors"
                                >
                                  <span>Change</span>
                                  <ChevronDown className="w-3 h-3 text-slate-500" />
                                </button>

                                {activeActionMenuId === item.id && (
                                  <div className="absolute right-0 mt-1 w-36 bg-white border border-slate-200 rounded-md shadow-lg z-30 py-1 text-left text-xs">
                                    <div className="px-3 py-1 font-semibold text-[10px] text-slate-400 uppercase tracking-wider">
                                      Update Status
                                    </div>
                                    <button
                                      onClick={() => {
                                        setItems((prev) =>
                                          prev.map((i) => (i.id === item.id ? { ...i, status: 'Active' } : i))
                                        );
                                        setActiveActionMenuId(null);
                                        showToast('Status changed to Active.');
                                      }}
                                      className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-1.5 text-emerald-600"
                                    >
                                      <Check className="w-3 h-3" />
                                      <span>Active</span>
                                    </button>
                                    <button
                                      onClick={() => {
                                        setItems((prev) =>
                                          prev.map((i) => (i.id === item.id ? { ...i, status: 'Paused' } : i))
                                        );
                                        setActiveActionMenuId(null);
                                        showToast('Status changed to Paused.');
                                      }}
                                      className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-1.5 text-amber-600"
                                    >
                                      <span>Pause</span>
                                    </button>
                                    <button
                                      onClick={() => {
                                        setItems((prev) =>
                                          prev.map((i) => (i.id === item.id ? { ...i, status: 'Not Paid' } : i))
                                        );
                                        setActiveActionMenuId(null);
                                        showToast('Status changed to Not Paid.');
                                      }}
                                      className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-1.5 text-rose-600"
                                    >
                                      <span>Not Paid</span>
                                    </button>
                                    <div className="border-t border-slate-100 my-1" />
                                    {onRunCycleNow && (
                                      <button
                                        onClick={() => {
                                          onRunCycleNow(item);
                                          setActiveActionMenuId(null);
                                        }}
                                        className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-1.5 text-cyan-600"
                                      >
                                        <Zap className="w-3 h-3" />
                                        <span>Bill Cycle Now</span>
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer with Entry Count & Pagination matching Screenshot (414) */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 pt-1">
              <div>
                Showing {totalEntries === 0 ? 0 : startIndex + 1} to{' '}
                {Math.min(startIndex + pageSize, totalEntries)} of {totalEntries} Entries
              </div>

              <div className="flex items-center space-x-1">
                <button
                  disabled={currentPage === 1 || totalEntries === 0}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className={`px-3 py-1.5 rounded border text-xs transition-colors ${
                    currentPage === 1 || totalEntries === 0
                      ? 'border-slate-200 text-slate-400 bg-slate-50/50 cursor-not-allowed'
                      : 'border-slate-300 text-slate-700 bg-white hover:bg-slate-50'
                  }`}
                >
                  Previous
                </button>

                {totalEntries > 0 &&
                  Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                    <button
                      key={pg}
                      onClick={() => setCurrentPage(pg)}
                      className={`w-7 h-7 rounded flex items-center justify-center font-medium transition-colors ${
                        currentPage === pg
                          ? 'bg-[#007bff] text-white'
                          : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {pg}
                    </button>
                  ))}

                <button
                  disabled={currentPage === totalPages || totalEntries === 0}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className={`px-3 py-1.5 rounded border text-xs transition-colors ${
                    currentPage === totalPages || totalEntries === 0
                      ? 'border-slate-200 text-slate-400 bg-slate-50/50 cursor-not-allowed'
                      : 'border-slate-300 text-slate-700 bg-white hover:bg-slate-50'
                  }`}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Create Invoice Form */}
        {activeTab === 'create' && (
          <div className="p-6">
            <form onSubmit={handleCreateSubmit} className="max-w-2xl space-y-4 text-xs">
              <div className="border-b border-slate-200 pb-3">
                <h2 className="text-base font-semibold text-slate-800">
                  New Recurring Invoice Schedule
                </h2>
                <p className="text-slate-500 mt-0.5">
                  Configure recurring retainer billing cycles, schedules, and automatic client reminders.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Client Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lucy Waithera"
                    value={newFormData.clientName}
                    onChange={(e) => setNewFormData({ ...newFormData, clientName: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-800 text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Profile / Matter Title</label>
                  <input
                    type="text"
                    placeholder="e.g. General Corporate Retainer"
                    value={newFormData.profileName}
                    onChange={(e) => setNewFormData({ ...newFormData, profileName: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-800 text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Billing Frequency</label>
                  <select
                    value={newFormData.frequency}
                    onChange={(e) =>
                      setNewFormData({
                        ...newFormData,
                        frequency: e.target.value as 'Weekly' | 'Monthly' | 'Quarterly' | 'Annual',
                      })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-800 text-xs focus:outline-none focus:border-[#00c0ef]"
                  >
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Annual">Annual</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Due Date / Next Run Date</label>
                  <input
                    type="date"
                    value={newFormData.dueDate}
                    onChange={(e) => setNewFormData({ ...newFormData, dueDate: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-800 text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Due Amount (KES) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newFormData.dueAmount}
                    onChange={(e) => setNewFormData({ ...newFormData, dueAmount: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-800 text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Practice Area</label>
                  <select
                    value={newFormData.practiceArea}
                    onChange={(e) => setNewFormData({ ...newFormData, practiceArea: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-800 text-xs focus:outline-none focus:border-[#00c0ef]"
                  >
                    <option value="Corporate & Commercial">Corporate & Commercial</option>
                    <option value="Real Estate & Land">Real Estate & Land</option>
                    <option value="Commercial Litigation">Commercial Litigation</option>
                    <option value="Banking & Finance">Banking & Finance</option>
                    <option value="Intellectual Property">Intellectual Property</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Responsible Attorney</label>
                <input
                  type="text"
                  value={newFormData.responsibleAttorney}
                  onChange={(e) => setNewFormData({ ...newFormData, responsibleAttorney: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-800 text-xs focus:outline-none focus:border-[#00c0ef]"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Notes / Terms</label>
                <textarea
                  rows={3}
                  value={newFormData.notes}
                  onChange={(e) => setNewFormData({ ...newFormData, notes: e.target.value })}
                  placeholder="Terms for this recurring schedule..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-800 text-xs focus:outline-none focus:border-[#00c0ef]"
                />
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="autoSendCheck"
                  checked={newFormData.autoSendEmail}
                  onChange={(e) => setNewFormData({ ...newFormData, autoSendEmail: e.target.checked })}
                  className="rounded border-slate-300 text-[#00c0ef] focus:ring-0 cursor-pointer"
                />
                <label htmlFor="autoSendCheck" className="text-slate-700 text-xs cursor-pointer select-none">
                  Automatically email generated invoices to client billing contact upon dispatch
                </label>
              </div>

              <div className="flex items-center space-x-3 pt-3">
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#00a65a] hover:bg-[#008d4c] text-white font-semibold rounded text-xs shadow-xs transition-colors"
                >
                  Save Recurring Invoice
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('recurring')}
                  className="px-4 py-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium rounded text-xs transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Edit Item Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-lg border border-slate-200 shadow-2xl max-w-lg w-full p-5 text-xs text-slate-700 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Recurring Invoice — {editingItem.invoiceNumber || editingItem.profileNumber}
              </h3>
              <button
                onClick={() => setEditingItem(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-slate-600 font-medium mb-1">Client Name</label>
                <input
                  type="text"
                  value={editingItem.clientName}
                  onChange={(e) => setEditingItem({ ...editingItem, clientName: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Due Amount (KES)</label>
                  <input
                    type="number"
                    value={editingItem.dueAmount || editingItem.totalAmount}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        dueAmount: Number(e.target.value),
                        totalAmount: Number(e.target.value),
                      })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">Status</label>
                  <select
                    value={editingItem.status}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        status: e.target.value as FinanceRecurringInvoice['status'],
                      })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                  >
                    <option value="Active">Active</option>
                    <option value="Paid">Paid</option>
                    <option value="Not Paid">Not Paid</option>
                    <option value="Partially Paid">Partially Paid</option>
                    <option value="Paused">Paused</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200">
              <button
                onClick={() => setEditingItem(null)}
                className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setItems((prev) =>
                    prev.map((i) => (i.id === editingItem.id ? editingItem : i))
                  );
                  setEditingItem(null);
                  showToast('Recurring invoice updated.');
                }}
                className="px-4 py-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white font-semibold rounded"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Cyan Chat Bubble matching Screenshot (414) in bottom right */}
      <button
        onClick={() => setShowAssistantModal(true)}
        title="Law Firm Hub Pro Assistant"
        className="fixed bottom-6 right-6 z-40 p-3 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded-xl shadow-lg transition-all transform hover:scale-105"
      >
        <MessageSquare className="w-5 h-5" />
      </button>

      {/* Assistant Modal / Drawer */}
      {showAssistantModal && (
        <div className="fixed bottom-20 right-6 z-50 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden animate-fade-in font-sans">
          <div className="bg-[#00c0ef] text-white p-3.5 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-white" />
              <span className="font-semibold text-xs">Law Firm Hub Pro Billing Assistant</span>
            </div>
            <button
              onClick={() => setShowAssistantModal(false)}
              className="text-white/80 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 max-h-72 overflow-y-auto space-y-2.5 text-xs text-slate-700 bg-slate-50/50">
            {assistantMessages.map((msg, i) => (
              <div
                key={i}
                className={`p-2.5 rounded-lg leading-relaxed ${
                  msg.role === 'assistant'
                    ? 'bg-white border border-slate-200 text-slate-700'
                    : 'bg-[#00c0ef] text-white ml-6'
                }`}
              >
                {msg.text}
              </div>
            ))}
          </div>

          <div className="p-2 border-t border-slate-200 bg-white flex items-center space-x-1.5">
            <input
              type="text"
              value={assistantPrompt}
              onChange={(e) => setAssistantPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && assistantPrompt.trim()) {
                  const userText = assistantPrompt;
                  setAssistantPrompt('');
                  setAssistantMessages((prev) => [
                    ...prev,
                    { role: 'user', text: userText },
                    {
                      role: 'assistant',
                      text: `I have noted: "${userText}". All scheduled recurring retainer invoices are in compliance with Law Firm Hub Pro ERP guidelines.`,
                    },
                  ]);
                }
              }}
              placeholder="Ask billing questions..."
              className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded text-xs text-slate-800 focus:outline-none focus:border-[#00c0ef]"
            />
            <button
              onClick={() => {
                if (!assistantPrompt.trim()) return;
                const userText = assistantPrompt;
                setAssistantPrompt('');
                setAssistantMessages((prev) => [
                  ...prev,
                  { role: 'user', text: userText },
                  {
                    role: 'assistant',
                    text: `I have noted: "${userText}". All scheduled recurring retainer invoices are in compliance with Law Firm Hub Pro ERP guidelines.`,
                  },
                ]);
              }}
              className="p-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Footer Branding from Screenshot (414) */}
      <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 pt-4 pb-2">
        <div>
          © <span className="text-[#00c0ef] font-medium">Law Firm Hub Pro ERP</span>. All rights reserved.
        </div>
        <div className="text-slate-400 mt-1 sm:mt-0 font-sans">
          Version 6.0.4
        </div>
      </div>
    </div>
  );
};
