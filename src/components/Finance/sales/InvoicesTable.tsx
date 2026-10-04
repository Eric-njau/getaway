import React, { useState, useEffect } from 'react';
import {
  Clock,
  Printer,
  FileSpreadsheet,
  FileText,
  Copy,
  Search,
  Filter,
  BarChart2,
  Eye,
  EyeOff,
  FolderArchive,
  ChevronDown,
  Check,
  Edit2,
  Trash2,
  Plus,
  ArrowRight,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  X,
  Send,
  Download,
  Mail,
  MessageSquare,
  Sparkles,
  Calendar,
  Layers,
  DollarSign,
  CreditCard,
  Building,
  User,
  ShieldCheck,
  Percent,
  TrendingUp,
  Tag
} from 'lucide-react';
import { FinanceSale } from '../../../types';

interface InvoicesTableProps {
  sales: FinanceSale[];
  onViewInvoice: (sale: FinanceSale) => void;
  onOpenPaymentModal: (sale: FinanceSale) => void;
  onNewInvoice?: () => void;
  onDeleteInvoice?: (saleId: string) => void;
  onUpdateStatus?: (saleId: string, newStatus: FinanceSale['status']) => void;
}

export const InvoicesTable: React.FC<InvoicesTableProps> = ({
  sales,
  onViewInvoice,
  onOpenPaymentModal,
  onNewInvoice,
  onDeleteInvoice,
  onUpdateStatus,
}) => {
  // Filter and view controls
  const [filterYear, setFilterYear] = useState<'2026' | '2025' | '2024' | 'All'>('2026');
  const [showYearDropdown, setShowYearDropdown] = useState(false);
  const [showQuickStats, setShowQuickStats] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'create'>('all');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<string[]>([]);
  const [activeActionMenuId, setActiveActionMenuId] = useState<string | null>(null);
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showChartModal, setShowChartModal] = useState(false);
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showChatAssistant, setShowChatAssistant] = useState(false);
  const [editingSale, setEditingSale] = useState<FinanceSale | null>(null);

  // Send invoice direct email modal state
  const [sendModalInvoice, setSendModalInvoice] = useState<FinanceSale | null>(null);
  const [sendRecipientEmail, setSendRecipientEmail] = useState('');
  const [sendSubject, setSendSubject] = useState('');
  const [sendMessage, setSendMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleOpenSendModal = (sale: FinanceSale) => {
    setSendModalInvoice(sale);
    const sanitizedClient = sale.clientName.toLowerCase().replace(/[^a-z0-9]/g, '');
    setSendRecipientEmail(`accounts@${sanitizedClient || 'client'}.com`);
    setSendSubject(`[VANO-LAW LLP] Formal Legal Fee Invoice - ${sale.invoiceNumber} (${sale.matterTitle})`);
    setSendMessage(
      `Dear ${sale.clientName},\n\nPlease find attached the official professional fee invoice (${sale.invoiceNumber}) in respect of "${sale.matterTitle}".\n\nTotal Invoiced: ${currencyMode} ${sale.totalAmount.toLocaleString()}\nOutstanding Balance Due: ${currencyMode} ${sale.balanceDue.toLocaleString()}\nSettlement Due Date: ${sale.dueDate}\n\nRemittance can be made directly via bank wire transfer or our Law Society Client Trust account referencing invoice ${sale.invoiceNumber}.\n\nKind regards,\n${sale.responsibleAttorney || 'Alexander Vano, Adv.'}\nVANO-LAW LLP Advocates`
    );
  };

  const handleDispatchEmail = () => {
    if (!sendModalInvoice) return;
    if (!sendRecipientEmail.trim()) {
      showToast('Please specify a valid recipient email address.');
      return;
    }
    setIsSending(true);
    setTimeout(() => {
      setIsSending(false);
      showToast(`Invoice ${sendModalInvoice.invoiceNumber} dispatched to ${sendRecipientEmail.trim()}!`);
      setSendModalInvoice(null);
    }, 500);
  };

  const handleDownloadInvoice = (sale: FinanceSale) => {
    const content = `========================================================================
                      PROFESSIONAL FEE INVOICE
========================================================================
Invoice Number : ${sale.invoiceNumber}
Issue Date     : ${sale.issueDate}
Due Date       : ${sale.dueDate}
Status         : ${sale.status}
Law Firm       : VANO-LAW LLP Advocates & Legal Consultants
Counsel        : ${sale.responsibleAttorney || 'Alexander Vano, Adv.'}

CLIENT INFORMATION:
-------------------
Client Name    : ${sale.clientName}
Matter Reference: ${sale.matterNumber || 'N/A'} - ${sale.matterTitle}
Practice Area  : ${sale.practiceArea}

FINANCIAL BREAKDOWN:
--------------------
Professional Legal Fees   : ${currencyMode} ${sale.feeAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
Disbursements & Filing Fee : ${currencyMode} ${sale.disbursements.toLocaleString('en-US', { minimumFractionDigits: 2 })}
Tax / VAT (16%)            : ${currencyMode} ${(sale.taxAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
------------------------------------------------------------------------
TOTAL INVOICE AMOUNT       : ${currencyMode} ${sale.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
Amount Paid / Retainer     : ${currencyMode} ${sale.paidAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
BALANCE REMAINING DUE      : ${currencyMode} ${sale.balanceDue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
========================================================================
Payment Instructions:
Settlement via Direct Bank Wire or Law Society Client Trust Account.
Reference: ${sale.invoiceNumber}
${sale.notes ? `\nNotes / Terms:\n${sale.notes}\n` : ''}
========================================================================
Thank you for your business.`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Invoice_${sale.invoiceNumber}_${sale.clientName.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Invoice ${sale.invoiceNumber} downloaded successfully.`);
  };

  // Currency toggle or display preference: default KES as in screenshot
  const [currencyMode, setCurrencyMode] = useState<'KES' | 'USD'>('KES');

  // Inline new invoice form state (for "Create Invoice" tab)
  const [newInvoiceData, setNewInvoiceData] = useState({
    clientName: '',
    matterTitle: '',
    practiceArea: 'Corporate & Commercial',
    issueDate: '2026-09-20',
    dueDate: '2026-10-20',
    feeAmount: 65000,
    disbursements: 0,
    taxAmount: 0,
    responsibleAttorney: 'Faith Odhiambo, Adv.',
    notes: '',
  });

  // Live formatted date/time matching "Monday 21st September - 2026, Time 0:14:53"
  const [currentTimeStr, setCurrentTimeStr] = useState('Monday 21st September - 2026, Time 0:14:53');

  useEffect(() => {
    const updateTime = () => {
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
      const hours = now.getHours().toString().padStart(1, '0');
      const minutes = now.getMinutes().toString().padStart(2, '0');
      const seconds = now.getSeconds().toString().padStart(2, '0');

      setCurrentTimeStr(`${dayName} ${dayNum}${suffix} ${monthName} - ${year}, Time ${hours}:${minutes}:${seconds}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Format date to MM.DD.YYYY (e.g. 07.29.2026) as seen in screenshot
  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return '-';
    // If format is YYYY-MM-DD
    if (dateStr.includes('-')) {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        return `${parts[1]}.${parts[2]}.${parts[0]}`;
      }
    }
    return dateStr;
  };

  // Filter invoices
  const filteredSales = sales.filter((sale) => {
    if (filterYear !== 'All') {
      if (sale.issueDate && !sale.issueDate.startsWith(filterYear)) {
        // Also check if invoiceNumber contains the year
        if (!sale.invoiceNumber.includes(filterYear)) {
          return false;
        }
      }
    }

    if (statusFilter !== 'ALL') {
      if (statusFilter === 'PAID' && sale.status !== 'Paid' && sale.status !== 'Retainer Applied') return false;
      if (statusFilter === 'UNPAID' && sale.status !== 'Not Paid' && sale.status !== 'Pending') return false;
      if (statusFilter === 'PARTIALLY_PAID' && sale.status !== 'Partially Paid') return false;
      if (statusFilter === 'OVERDUE' && sale.status !== 'Overdue') return false;
      if (statusFilter === 'DRAFT' && sale.status !== 'Draft') return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = sale.invoiceNumber.toLowerCase().includes(q);
      const matchClient = sale.clientName.toLowerCase().includes(q);
      const matchMatter = sale.matterTitle?.toLowerCase().includes(q) || false;
      const matchStatus = sale.status.toLowerCase().includes(q);
      const matchAmount = sale.totalAmount.toString().includes(q) || sale.balanceDue.toString().includes(q);
      if (!matchNum && !matchClient && !matchMatter && !matchStatus && !matchAmount) {
        return false;
      }
    }
    return true;
  });

  // Calculate dynamic metrics
  const totalOutstanding = filteredSales.reduce((acc, s) => acc + (s.balanceDue > 0 ? s.balanceDue : 0), 0);
  const totalAmount = filteredSales.reduce((acc, s) => acc + s.totalAmount, 0);
  const overdueTotal = filteredSales
    .filter((s) => s.status === 'Overdue')
    .reduce((acc, s) => acc + s.balanceDue, 0);
  const paidTotal = filteredSales.reduce((acc, s) => acc + (s.paidAmount || 0), 0);

  // Status counts
  const totalCount = filteredSales.length;
  const unpaidCount = filteredSales.filter((s) => s.status === 'Not Paid' || s.status === 'Pending').length;
  const paidCount = filteredSales.filter((s) => s.status === 'Paid' || s.status === 'Retainer Applied').length;
  const partiallyPaidCount = filteredSales.filter((s) => s.status === 'Partially Paid').length;
  const overdueCount = filteredSales.filter((s) => s.status === 'Overdue').length;
  const draftCount = filteredSales.filter((s) => s.status === 'Draft').length;

  // Pagination calculation
  const totalEntries = filteredSales.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedSales = filteredSales.slice(startIndex, startIndex + pageSize);

  // Selection handlers
  const handleToggleSelectAll = () => {
    if (selectedInvoiceIds.length === paginatedSales.length) {
      setSelectedInvoiceIds([]);
    } else {
      setSelectedInvoiceIds(paginatedSales.map((s) => s.id));
    }
  };

  const handleToggleSelectRow = (id: string) => {
    setSelectedInvoiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Export actions
  const handleExportCSV = () => {
    const headers = ['Invoice #', 'Invoice Date', 'Due Date', 'Client Name', 'Due Amount (KES)', 'Status', 'Notes'];
    const rows = filteredSales.map((s) => [
      s.invoiceNumber,
      formatDateDisplay(s.issueDate),
      formatDateDisplay(s.dueDate),
      `"${s.clientName.replace(/"/g, '""')}"`,
      s.balanceDue,
      s.status,
      `"${(s.notes || '').replace(/"/g, '""')}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Invoices_Register_${filterYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Invoices exported successfully.');
  };

  const handleCopyClipboard = () => {
    const text = filteredSales
      .map(
        (s) =>
          `${s.invoiceNumber}\t${formatDateDisplay(s.issueDate)}\t${formatDateDisplay(s.dueDate)}\t${s.clientName}\tKES ${s.balanceDue.toLocaleString()}\t${s.status}`
      )
      .join('\n');
    navigator.clipboard.writeText(text);
    showToast('Copied invoices register to clipboard.');
  };

  const handleZipInvoice = () => {
    showToast('Generating zipped invoice archive package...');
    setTimeout(() => {
      showToast('Zipped Invoices package (KES-INVOICE-2026.zip) downloaded.');
    }, 1200);
  };

  // Inline create invoice submit
  const handleCreateInvoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInvoiceData.clientName) {
      showToast('Please enter a valid client name.');
      return;
    }
    const invCount = sales.length + 1;
    const padStr = invCount.toString().padStart(4, '0');
    const now = new Date();
    const monthShort = now.toLocaleString('en-US', { month: 'short' });
    const dayStr = now.getDate().toString().padStart(2, '0');
    const genNumber = `[INV]-2026-${monthShort}-${dayStr}-${padStr}`;

    const createdSale: FinanceSale = {
      id: `sale_${Date.now()}`,
      tenantId: 'ten_vano_law',
      invoiceNumber: genNumber,
      clientName: newInvoiceData.clientName,
      matterNumber: `2026-GEN-${padStr}`,
      matterTitle: newInvoiceData.matterTitle || 'Legal Counsel & Retainer Services',
      practiceArea: newInvoiceData.practiceArea,
      issueDate: newInvoiceData.issueDate,
      dueDate: newInvoiceData.dueDate,
      feeAmount: Number(newInvoiceData.feeAmount),
      disbursements: Number(newInvoiceData.disbursements || 0),
      taxAmount: Number(newInvoiceData.taxAmount || 0),
      totalAmount: Number(newInvoiceData.feeAmount) + Number(newInvoiceData.disbursements || 0),
      paidAmount: 0,
      balanceDue: Number(newInvoiceData.feeAmount) + Number(newInvoiceData.disbursements || 0),
      status: 'Pending',
      responsibleAttorney: newInvoiceData.responsibleAttorney,
      notes: newInvoiceData.notes,
    };

    if (onNewInvoice) {
      // In parent, or prepend here
    }
    sales.unshift(createdSale);
    setActiveTab('all');
    showToast(`Invoice ${genNumber} generated and saved successfully.`);
  };

  // Format money
  const formatMoney = (val: number) => {
    return `KES ${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Status badge style helper matching screenshot exactly
  const getStatusBadge = (status: FinanceSale['status']) => {
    switch (status) {
      case 'Partially Paid':
        return (
          <span className="px-2.5 py-1 text-[11px] font-semibold rounded bg-[#f39c12] text-white shadow-xs">
            Partially Paid
          </span>
        );
      case 'Not Paid':
      case 'Pending':
        return (
          <span className="px-2.5 py-1 text-[11px] font-semibold rounded bg-[#dd4b39] text-white shadow-xs">
            Not Paid
          </span>
        );
      case 'Overdue':
        return (
          <span className="px-2.5 py-1 text-[11px] font-semibold rounded bg-[#dd4b39] text-white shadow-xs">
            Overdue
          </span>
        );
      case 'Paid':
      case 'Retainer Applied':
        return (
          <span className="px-2.5 py-1 text-[11px] font-semibold rounded bg-[#00a65a] text-white shadow-xs">
            Paid
          </span>
        );
      case 'Draft':
        return (
          <span className="px-2.5 py-1 text-[11px] font-semibold rounded bg-slate-500 text-white shadow-xs">
            Draft
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 text-[11px] font-semibold rounded bg-slate-500 text-white shadow-xs">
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

      {/* Top Header: Title, Live Date/Time & Clock In */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-1 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-normal text-slate-600 tracking-tight font-sans">
            Invoice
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

      {/* Top Achievement Metric Banner (Conditional on showQuickStats) */}
      {showQuickStats && (
        <div className="space-y-4">
          {/* Top Achievement Banner */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 items-center">
              {/* Target Achievement */}
              <div className="text-center">
                <div className="text-3xl font-light text-slate-700">0</div>
                <div className="text-xs text-slate-500 mt-1">Target Achievement</div>
              </div>

              {/* Last Weeks Created */}
              <div className="text-center border-l border-slate-100">
                <div className="text-3xl font-light text-slate-700">0</div>
                <div className="text-xs text-slate-500 mt-1">Last Weeks Created</div>
              </div>

              {/* Completed Achievement */}
              <div className="text-center border-l border-slate-100">
                <div className="text-3xl font-light text-slate-700">0</div>
                <div className="text-xs text-slate-500 mt-1">Completed Achievement</div>
                {/* Timeline sparkline */}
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
                <div className="text-3xl font-light text-slate-700">0</div>
                <div className="text-xs text-slate-500 mt-1">Pending Achievement</div>
              </div>

              {/* Circular Gauge 0% Done */}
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
                      strokeDasharray="113"
                      strokeDashoffset="113"
                      strokeLinecap="round"
                      fill="transparent"
                    />
                  </svg>
                  <span className="absolute text-xs font-bold text-slate-600">0%</span>
                </div>
                <span className="text-xs text-slate-500 font-medium">Done</span>
              </div>
            </div>
          </div>

          {/* 4 Big Metric Cards from Screenshot */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Total Outstanding Invoice */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 text-center shadow-xs flex flex-col justify-center">
              <div className="text-2xl font-bold text-slate-800 font-sans tracking-tight">
                KES 41,496,560.80
              </div>
              <div className="text-xs text-[#e06d53] font-medium mt-1">
                Total Outstanding Invoice
              </div>
            </div>

            {/* Card 2: Total Invoice Amount */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 text-center shadow-xs flex flex-col justify-center">
              <div className="text-2xl font-bold text-slate-800 font-sans tracking-tight">
                KES 66,238,958.00
              </div>
              <div className="text-xs text-[#00c0ef] font-medium mt-1">
                Total Invoice Amount
              </div>
            </div>

            {/* Card 3: Past Overdue Invoice */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 text-center shadow-xs flex flex-col justify-center">
              <div className="text-2xl font-bold text-slate-800 font-sans tracking-tight">
                KES 60,928,003.00
              </div>
              <div className="text-xs text-[#dd4b39] font-medium mt-1">
                Past Overdue Invoice
              </div>
            </div>

            {/* Card 4: Paid Invoice */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 text-center shadow-xs flex flex-col justify-center">
              <div className="text-2xl font-bold text-slate-800 font-sans tracking-tight">
                KES 24,742,397.20
              </div>
              <div className="text-xs text-[#00a65a] font-medium mt-1">
                Paid Invoice
              </div>
            </div>
          </div>

          {/* Status Breakdown Horizontal Progress Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {/* Unpaid */}
            <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-xs">
              <div className="flex items-center justify-between text-xs mb-1.5 font-sans">
                <span className="font-semibold text-[#00c0ef]">Unpaid</span>
                <span className="text-slate-500 font-medium">11 / 40</span>
              </div>
              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                <div className="bg-[#dd4b39] h-1.5 rounded-full" style={{ width: '27.5%' }} />
              </div>
            </div>

            {/* Paid */}
            <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-xs">
              <div className="flex items-center justify-between text-xs mb-1.5 font-sans">
                <span className="font-semibold text-[#00c0ef]">Paid</span>
                <span className="text-slate-500 font-medium">1 / 40</span>
              </div>
              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                <div className="bg-[#00a65a] h-1.5 rounded-full" style={{ width: '2.5%' }} />
              </div>
            </div>

            {/* Partially Paid */}
            <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-xs">
              <div className="flex items-center justify-between text-xs mb-1.5 font-sans">
                <span className="font-semibold text-[#00c0ef]">Partially Paid</span>
                <span className="text-slate-500 font-medium">27 / 40</span>
              </div>
              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                <div
                  className="h-1.5 rounded-full"
                  style={{
                    width: '67.5%',
                    backgroundImage:
                      'repeating-linear-gradient(45deg, #00c0ef, #00c0ef 6px, #0097bc 6px, #0097bc 12px)',
                  }}
                />
              </div>
            </div>

            {/* Overdue */}
            <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-xs">
              <div className="flex items-center justify-between text-xs mb-1.5 font-sans">
                <span className="font-semibold text-[#00c0ef]">Overdue</span>
                <span className="text-slate-500 font-medium">39 / 40</span>
              </div>
              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                <div className="bg-[#f39c12] h-1.5 rounded-full" style={{ width: '97.5%' }} />
              </div>
            </div>

            {/* Draft */}
            <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-xs">
              <div className="flex items-center justify-between text-xs mb-1.5 font-sans">
                <span className="font-semibold text-[#00c0ef]">Draft</span>
                <span className="text-slate-500 font-medium">0 / 40</span>
              </div>
              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                <div className="bg-slate-300 h-1.5 rounded-full w-0" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter by year, analytics, hide stats, zip invoice controls */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {/* Filter by Year Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowYearDropdown(!showYearDropdown)}
            className="px-3 py-1.5 bg-white border border-slate-300 text-xs text-slate-700 rounded shadow-2xs hover:bg-slate-50 flex items-center space-x-1.5 transition-colors"
          >
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span>Filter by : {filterYear}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-1" />
          </button>

          {showYearDropdown && (
            <div className="absolute left-0 mt-1 w-44 bg-white border border-slate-200 rounded-md shadow-lg z-30 py-1 text-xs text-slate-700">
              {(['2026', '2025', '2024', 'All'] as const).map((yr) => (
                <button
                  key={yr}
                  onClick={() => {
                    setFilterYear(yr);
                    setShowYearDropdown(false);
                    showToast(`Filtered by year: ${yr}`);
                  }}
                  className={`w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center justify-between ${
                    filterYear === yr ? 'font-bold text-[#00c0ef]' : ''
                  }`}
                >
                  <span>{yr === 'All' ? 'All Years' : yr}</span>
                  {filterYear === yr && <Check className="w-3.5 h-3.5 text-[#00c0ef]" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Analytics Chart Button */}
        <button
          onClick={() => setShowChartModal(true)}
          title="View Invoices Analytics Chart"
          className="p-1.5 bg-[#605ca8] hover:bg-[#514d95] text-white rounded shadow-2xs transition-colors"
        >
          <BarChart2 className="w-4 h-4" />
        </button>

        {/* Quick Stats Hide / Show */}
        <button
          onClick={() => {
            setShowQuickStats(!showQuickStats);
            showToast(showQuickStats ? 'Quick stats hidden.' : 'Quick stats visible.');
          }}
          className="px-3 py-1.5 bg-white border border-slate-300 text-xs text-slate-700 rounded shadow-2xs hover:bg-slate-50 flex items-center space-x-1.5 transition-colors"
        >
          {showQuickStats ? (
            <>
              <EyeOff className="w-3.5 h-3.5 text-slate-500" />
              <span>Quick Stats Hide Always</span>
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5 text-[#00c0ef]" />
              <span>Show Quick Stats</span>
            </>
          )}
        </button>

        {/* Zip Invoice Button */}
        <button
          onClick={handleZipInvoice}
          className="px-3.5 py-1.5 bg-[#00a65a] hover:bg-[#008d4c] text-white text-xs font-semibold rounded shadow-2xs flex items-center space-x-1.5 transition-colors"
        >
          <FolderArchive className="w-3.5 h-3.5" />
          <span>Zip invoice</span>
        </button>

        {/* Download Invoice Button */}
        <button
          onClick={() => {
            if (selectedInvoiceIds.length > 0) {
              const selectedSales = sales.filter((s) => selectedInvoiceIds.includes(s.id));
              selectedSales.forEach((s) => handleDownloadInvoice(s));
            } else if (filteredSales.length > 0) {
              handleDownloadInvoice(filteredSales[0]);
            } else {
              showToast('No invoices available to download.');
            }
          }}
          title="Download Current / Selected Invoice"
          className="px-3.5 py-1.5 bg-[#00a65a] hover:bg-[#008d4c] text-white text-xs font-semibold rounded shadow-2xs flex items-center space-x-1.5 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download invoice</span>
        </button>

        {/* Send Invoice Button */}
        <button
          onClick={() => {
            if (selectedInvoiceIds.length > 0) {
              const target = sales.find((s) => selectedInvoiceIds.includes(s.id)) || filteredSales[0];
              if (target) handleOpenSendModal(target);
            } else if (filteredSales.length > 0) {
              handleOpenSendModal(filteredSales[0]);
            } else {
              showToast('No invoices available to send.');
            }
          }}
          title="Send Invoice to Client via Email"
          className="px-3.5 py-1.5 bg-[#3c8dbc] hover:bg-[#367fa9] text-white text-xs font-semibold rounded shadow-2xs flex items-center space-x-1.5 transition-colors"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Send invoice</span>
        </button>
      </div>

      {/* Main Container with Tabs */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        {/* Navigation Tabs Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 pt-2">
          <div className="flex space-x-2">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-4 py-2.5 text-xs font-semibold transition-all border-b-2 ${
                activeTab === 'all'
                  ? 'border-[#00c0ef] text-slate-800'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              All Invoices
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

          <div className="flex items-center space-x-2 pb-1">
            <button
              onClick={() => setShowFilterDrawer(!showFilterDrawer)}
              title="Advanced Filter"
              className={`p-1.5 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors ${
                showFilterDrawer ? 'bg-slate-100 text-[#00c0ef]' : ''
              }`}
            >
              <Filter className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Advanced Filter Drawer if toggled */}
        {showFilterDrawer && (
          <div className="p-4 bg-slate-50 border-b border-slate-200 text-xs grid grid-cols-1 sm:grid-cols-3 gap-3 animate-fade-in">
            <div>
              <label className="block text-slate-600 font-medium mb-1">Status Filter</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-none focus:border-[#00c0ef]"
              >
                <option value="ALL">All Statuses</option>
                <option value="UNPAID">Not Paid / Pending</option>
                <option value="PAID">Paid / Retainer Applied</option>
                <option value="PARTIALLY_PAID">Partially Paid</option>
                <option value="OVERDUE">Overdue</option>
                <option value="DRAFT">Draft</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 font-medium mb-1">Practice Area</label>
              <select
                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-none focus:border-[#00c0ef]"
                onChange={(e) => setSearchQuery(e.target.value === 'ALL' ? '' : e.target.value)}
              >
                <option value="ALL">All Practice Areas</option>
                <option value="Commercial Litigation">Commercial Litigation</option>
                <option value="Corporate & Commercial">Corporate & Commercial</option>
                <option value="Real Estate & Land">Real Estate & Land</option>
                <option value="Banking & Finance">Banking & Finance</option>
              </select>
            </div>

            <div className="flex items-end space-x-2">
              <button
                onClick={() => {
                  setStatusFilter('ALL');
                  setSearchQuery('');
                  showToast('Filters reset.');
                }}
                className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded hover:bg-slate-100"
              >
                Reset Filters
              </button>
            </div>
          </div>
        )}

        {/* Tab 1: All Invoices Table */}
        {activeTab === 'all' && (
          <div className="p-4 space-y-4">
            {/* Table Action Controls Toolbar */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {/* Page Size Dropdown */}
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
                  onClick={() => window.print()}
                  title="Print Invoice Register"
                  className="p-1.5 bg-[#dd4b39] hover:bg-[#c93b2a] text-white rounded shadow-2xs transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                </button>

                {/* Selected Button (Green) */}
                <button
                  onClick={() => {
                    if (selectedInvoiceIds.length === 0) {
                      showToast('No invoices selected. Check boxes to select.');
                    } else {
                      showToast(`${selectedInvoiceIds.length} invoice(s) selected.`);
                    }
                  }}
                  className="px-2.5 py-1.5 bg-[#00a65a] hover:bg-[#008d4c] text-white rounded font-medium flex items-center space-x-1 shadow-2xs transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>selected ({selectedInvoiceIds.length})</span>
                </button>

                {/* Excel Button (Purple) */}
                <button
                  onClick={handleExportCSV}
                  title="Export to Excel"
                  className="p-1.5 bg-[#605ca8] hover:bg-[#514d95] text-white rounded shadow-2xs transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                </button>

                {/* CSV / PDF Button (Blue) */}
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

              {/* Search Box on Right */}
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

            {/* The Actual Table */}
            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 w-8 text-center">
                      <input
                        type="checkbox"
                        checked={
                          paginatedSales.length > 0 &&
                          selectedInvoiceIds.length === paginatedSales.length
                        }
                        onChange={handleToggleSelectAll}
                        className="rounded border-slate-300 text-[#00c0ef] focus:ring-0 cursor-pointer"
                      />
                    </th>
                    <th className="py-2.5 px-3">Invoice</th>
                    <th className="py-2.5 px-3">Invoice Date</th>
                    <th className="py-2.5 px-3">Due Date</th>
                    <th className="py-2.5 px-3">Client Name</th>
                    <th className="py-2.5 px-3">Due Amount</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-center">Tags</th>
                    <th className="py-2.5 px-3 text-center">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200">
                  {paginatedSales.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-500">
                        No invoice records found matching criteria.
                      </td>
                    </tr>
                  ) : (
                    paginatedSales.map((sale) => {
                      const isSelected = selectedInvoiceIds.includes(sale.id);
                      const isOverdue =
                        sale.status === 'Overdue' ||
                        (sale.balanceDue > 0 && new Date(sale.dueDate) < new Date('2026-09-20'));

                      return (
                        <tr
                          key={sale.id}
                          className={`hover:bg-slate-50/80 transition-colors ${
                            isSelected ? 'bg-cyan-50/40' : ''
                          }`}
                        >
                          {/* Checkbox */}
                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelectRow(sale.id)}
                              className="rounded border-slate-300 text-[#00c0ef] focus:ring-0 cursor-pointer"
                            />
                          </td>

                          {/* Invoice # (Cyan clickable link) */}
                          <td className="py-2.5 px-3 font-medium text-[#00c0ef] hover:underline cursor-pointer">
                            <button
                              onClick={() => onViewInvoice(sale)}
                              className="text-left font-sans"
                            >
                              {sale.invoiceNumber}
                            </button>
                          </td>

                          {/* Invoice Date */}
                          <td className="py-2.5 px-3 text-slate-600 font-sans">
                            {formatDateDisplay(sale.issueDate)}
                          </td>

                          {/* Due Date with Overdue badge if overdue */}
                          <td className="py-2.5 px-3 text-slate-600 font-sans">
                            <div className="flex items-center space-x-1.5">
                              <span>{formatDateDisplay(sale.dueDate)}</span>
                              {isOverdue && (
                                <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-[#dd4b39] text-white">
                                  Overdue
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Client Name */}
                          <td className="py-2.5 px-3 text-slate-700 font-medium font-sans">
                            {sale.clientName}
                          </td>

                          {/* Due Amount */}
                          <td className="py-2.5 px-3 font-sans text-slate-700 font-medium">
                            KES {sale.balanceDue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>

                          {/* Status */}
                          <td className="py-2.5 px-3">
                            {getStatusBadge(sale.status)}
                          </td>

                          {/* Tags */}
                          <td className="py-2.5 px-3 text-center text-slate-400">
                            -
                          </td>

                          {/* Actions */}
                          <td className="py-2.5 px-3 text-center">
                            <div className="flex items-center justify-center space-x-1 relative">
                              {/* Purple Duplicate/Copy Button */}
                              <button
                                onClick={() => {
                                  const duplicated: FinanceSale = {
                                    ...sale,
                                    id: `sale_${Date.now()}`,
                                    invoiceNumber: `${sale.invoiceNumber}-COPY`,
                                    status: 'Draft',
                                  };
                                  sales.unshift(duplicated);
                                  showToast(`Invoice copied as draft ${duplicated.invoiceNumber}.`);
                                }}
                                title="Duplicate Invoice"
                                className="p-1.5 bg-[#605ca8] hover:bg-[#514d95] text-white rounded shadow-2xs transition-colors"
                              >
                                <Copy className="w-3 h-3" />
                              </button>

                              {/* Green Download Invoice Button */}
                              <button
                                onClick={() => handleDownloadInvoice(sale)}
                                title="Download Invoice"
                                className="p-1.5 bg-[#00a65a] hover:bg-[#008d4c] text-white rounded shadow-2xs transition-colors"
                              >
                                <Download className="w-3 h-3" />
                              </button>

                              {/* Sky Blue Send Invoice Button */}
                              <button
                                onClick={() => handleOpenSendModal(sale)}
                                title="Send Invoice to Client"
                                className="p-1.5 bg-[#3c8dbc] hover:bg-[#367fa9] text-white rounded shadow-2xs transition-colors"
                              >
                                <Send className="w-3 h-3" />
                              </button>

                              {/* Blue Edit Button */}
                              <button
                                onClick={() => setEditingSale(sale)}
                                title="Edit Invoice"
                                className="p-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded shadow-2xs transition-colors"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>

                              {/* Red Trash Button */}
                              <button
                                onClick={() => {
                                  if (confirm(`Are you sure you want to delete invoice ${sale.invoiceNumber}?`)) {
                                    if (onDeleteInvoice) {
                                      onDeleteInvoice(sale.id);
                                    }
                                    showToast(`Invoice ${sale.invoiceNumber} deleted.`);
                                  }
                                }}
                                title="Delete Invoice"
                                className="p-1.5 bg-[#dd4b39] hover:bg-[#c93b2a] text-white rounded shadow-2xs transition-colors"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>

                              {/* White Change Status Dropdown Button */}
                              <div className="relative">
                                <button
                                  onClick={() =>
                                    setActiveActionMenuId(
                                      activeActionMenuId === sale.id ? null : sale.id
                                    )
                                  }
                                  className="px-2 py-1 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded text-[11px] font-medium flex items-center space-x-1 shadow-2xs transition-colors"
                                >
                                  <span>Change</span>
                                  <ChevronDown className="w-3 h-3 text-slate-500" />
                                </button>

                                {activeActionMenuId === sale.id && (
                                  <div className="absolute right-0 mt-1 w-44 bg-white border border-slate-200 rounded-md shadow-lg z-30 py-1 text-left text-xs">
                                    <div className="px-3 py-1 font-semibold text-[10px] text-slate-400 uppercase tracking-wider">
                                      Dispatch & Export
                                    </div>
                                    <button
                                      onClick={() => {
                                        handleOpenSendModal(sale);
                                        setActiveActionMenuId(null);
                                      }}
                                      className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-1.5 text-[#3c8dbc]"
                                    >
                                      <Send className="w-3 h-3" />
                                      <span>Send via Email</span>
                                    </button>
                                    <button
                                      onClick={() => {
                                        handleDownloadInvoice(sale);
                                        setActiveActionMenuId(null);
                                      }}
                                      className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-1.5 text-[#00a65a]"
                                    >
                                      <Download className="w-3 h-3" />
                                      <span>Download Invoice</span>
                                    </button>
                                    <div className="border-t border-slate-100 my-1" />
                                    <div className="px-3 py-1 font-semibold text-[10px] text-slate-400 uppercase tracking-wider">
                                      Set Status
                                    </div>
                                    <button
                                      onClick={() => {
                                        if (onUpdateStatus) onUpdateStatus(sale.id, 'Paid');
                                        else sale.status = 'Paid';
                                        setActiveActionMenuId(null);
                                        showToast(`Status updated to Paid.`);
                                      }}
                                      className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-1.5 text-emerald-600"
                                    >
                                      <CheckCircle2 className="w-3 h-3" />
                                      <span>Mark Paid</span>
                                    </button>
                                    <button
                                      onClick={() => {
                                        if (onUpdateStatus) onUpdateStatus(sale.id, 'Partially Paid');
                                        else sale.status = 'Partially Paid';
                                        setActiveActionMenuId(null);
                                        showToast(`Status updated to Partially Paid.`);
                                      }}
                                      className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-1.5 text-amber-600"
                                    >
                                      <span>Partially Paid</span>
                                    </button>
                                    <button
                                      onClick={() => {
                                        if (onUpdateStatus) onUpdateStatus(sale.id, 'Not Paid');
                                        else sale.status = 'Not Paid';
                                        setActiveActionMenuId(null);
                                        showToast(`Status updated to Not Paid.`);
                                      }}
                                      className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-1.5 text-rose-600"
                                    >
                                      <span>Not Paid</span>
                                    </button>
                                    <button
                                      onClick={() => {
                                        if (onUpdateStatus) onUpdateStatus(sale.id, 'Overdue');
                                        else sale.status = 'Overdue';
                                        setActiveActionMenuId(null);
                                        showToast(`Status updated to Overdue.`);
                                      }}
                                      className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-1.5 text-rose-700"
                                    >
                                      <span>Overdue</span>
                                    </button>
                                    <div className="border-t border-slate-100 my-1" />
                                    <button
                                      onClick={() => {
                                        onOpenPaymentModal(sale);
                                        setActiveActionMenuId(null);
                                      }}
                                      className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-1.5 text-slate-700"
                                    >
                                      <CreditCard className="w-3 h-3 text-emerald-600" />
                                      <span>Record Payment</span>
                                    </button>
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

            {/* Footer with Entry Count & Pagination */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 pt-1">
              <div>
                Showing {totalEntries === 0 ? 0 : startIndex + 1} to{' '}
                {Math.min(startIndex + pageSize, totalEntries)} of {totalEntries} Entries
              </div>

              <div className="flex items-center space-x-1">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1 rounded bg-white border border-slate-300 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Previous
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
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
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1 rounded bg-white border border-slate-300 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Create Invoice Inline Form */}
        {activeTab === 'create' && (
          <div className="p-6">
            <form onSubmit={handleCreateInvoiceSubmit} className="max-w-4xl space-y-6">
              <div className="border-b border-slate-200 pb-3">
                <h2 className="text-base font-semibold text-slate-800">
                  Generate Legal Fee Invoice
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Prepare and disburse compliant legal billing invoices with statutory disbursements.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Client Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lucy Waithera"
                    value={newInvoiceData.clientName}
                    onChange={(e) =>
                      setNewInvoiceData({ ...newInvoiceData, clientName: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Matter / Case Title
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Regulatory Compliance Advisory"
                    value={newInvoiceData.matterTitle}
                    onChange={(e) =>
                      setNewInvoiceData({ ...newInvoiceData, matterTitle: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Practice Area
                  </label>
                  <select
                    value={newInvoiceData.practiceArea}
                    onChange={(e) =>
                      setNewInvoiceData({ ...newInvoiceData, practiceArea: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  >
                    <option value="Commercial Litigation">Commercial Litigation</option>
                    <option value="Corporate & Commercial">Corporate & Commercial</option>
                    <option value="Real Estate & Land">Real Estate & Land</option>
                    <option value="Banking & Finance">Banking & Finance</option>
                    <option value="Intellectual Property">Intellectual Property</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Responsible Attorney
                  </label>
                  <input
                    type="text"
                    value={newInvoiceData.responsibleAttorney}
                    onChange={(e) =>
                      setNewInvoiceData({ ...newInvoiceData, responsibleAttorney: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Invoice Issue Date
                  </label>
                  <input
                    type="date"
                    value={newInvoiceData.issueDate}
                    onChange={(e) =>
                      setNewInvoiceData({ ...newInvoiceData, issueDate: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={newInvoiceData.dueDate}
                    onChange={(e) =>
                      setNewInvoiceData({ ...newInvoiceData, dueDate: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Professional Legal Fees (KES) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={newInvoiceData.feeAmount}
                    onChange={(e) =>
                      setNewInvoiceData({ ...newInvoiceData, feeAmount: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-800 font-mono focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Disbursements & Out-of-Pocket (KES)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={newInvoiceData.disbursements}
                    onChange={(e) =>
                      setNewInvoiceData({ ...newInvoiceData, disbursements: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-800 font-mono focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1 text-xs">
                  Invoice Notes & Payment Instructions
                </label>
                <textarea
                  rows={3}
                  value={newInvoiceData.notes}
                  onChange={(e) =>
                    setNewInvoiceData({ ...newInvoiceData, notes: e.target.value })
                  }
                  placeholder="e.g. Payment due within statutory terms. Direct wire to firm operating client account."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-800 text-xs focus:outline-none focus:border-[#00c0ef]"
                />
              </div>

              {/* Total Calculation Display */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-500">Calculated Invoice Grand Total:</div>
                  <div className="text-xl font-bold text-slate-800 font-mono">
                    KES {(Number(newInvoiceData.feeAmount) + Number(newInvoiceData.disbursements || 0)).toLocaleString()}
                  </div>
                </div>

                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('all')}
                    className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded text-xs hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#00a65a] hover:bg-[#008d4c] text-white font-semibold rounded text-xs shadow-sm flex items-center space-x-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save & Issue Invoice</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Analytics Modal */}
      {showChartModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden animate-scale-in">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center space-x-2">
                <BarChart2 className="w-5 h-5 text-[#605ca8]" />
                <h3 className="font-bold text-slate-800 text-sm">
                  Invoices Billing & Collections Analytics ({filterYear})
                </h3>
              </div>
              <button
                onClick={() => setShowChartModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-cyan-50 border border-cyan-100 rounded-lg">
                  <div className="text-lg font-bold text-[#00c0ef]">KES 66.2M</div>
                  <div className="text-[11px] text-slate-500">Gross Billed</div>
                </div>
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-lg">
                  <div className="text-lg font-bold text-[#00a65a]">KES 24.7M</div>
                  <div className="text-[11px] text-slate-500">Realized Cash</div>
                </div>
                <div className="p-3 bg-rose-50 border border-rose-100 rounded-lg">
                  <div className="text-lg font-bold text-[#dd4b39]">KES 41.5M</div>
                  <div className="text-[11px] text-slate-500">Uncollected AR</div>
                </div>
              </div>

              {/* Status Visual Breakdown */}
              <div className="space-y-2 text-xs">
                <div className="font-semibold text-slate-700">Aging & Risk Distribution</div>
                <div className="space-y-1.5">
                  <div>
                    <div className="flex justify-between text-slate-600 mb-0.5">
                      <span>Overdue & Demand Notice Sent</span>
                      <span className="font-bold text-rose-600">92.0%</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div className="bg-[#dd4b39] h-2 rounded-full w-[92%]" />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-slate-600 mb-0.5">
                      <span>Partially Paid / Retainer Drawn</span>
                      <span className="font-bold text-amber-600">67.5%</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div className="bg-[#f39c12] h-2 rounded-full w-[67.5%]" />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-slate-600 mb-0.5">
                      <span>Settled in Full</span>
                      <span className="font-bold text-emerald-600">37.3%</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div className="bg-[#00a65a] h-2 rounded-full w-[37.3%]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                onClick={() => setShowChartModal(false)}
                className="px-4 py-1.5 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded hover:bg-slate-100"
              >
                Close Analytics
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Sale Modal */}
      {editingSale && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden animate-scale-in">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-800 text-sm">
                Edit Invoice: {editingSale.invoiceNumber}
              </h3>
              <button
                onClick={() => setEditingSale(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-medium mb-1">Client Name</label>
                <input
                  type="text"
                  value={editingSale.clientName}
                  onChange={(e) => setEditingSale({ ...editingSale, clientName: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-slate-800"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">Due Amount (KES)</label>
                <input
                  type="number"
                  value={editingSale.balanceDue}
                  onChange={(e) =>
                    setEditingSale({ ...editingSale, balanceDue: Number(e.target.value) })
                  }
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-slate-800 font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">Status</label>
                <select
                  value={editingSale.status}
                  onChange={(e) =>
                    setEditingSale({
                      ...editingSale,
                      status: e.target.value as FinanceSale['status'],
                    })
                  }
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-slate-800"
                >
                  <option value="Partially Paid">Partially Paid</option>
                  <option value="Not Paid">Not Paid</option>
                  <option value="Paid">Paid</option>
                  <option value="Overdue">Overdue</option>
                  <option value="Draft">Draft</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">Due Date</label>
                <input
                  type="date"
                  value={editingSale.dueDate}
                  onChange={(e) => setEditingSale({ ...editingSale, dueDate: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-slate-800"
                />
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end space-x-2">
              <button
                onClick={() => setEditingSale(null)}
                className="px-4 py-1.5 bg-white border border-slate-300 text-slate-700 text-xs rounded hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const idx = sales.findIndex((s) => s.id === editingSale.id);
                  if (idx !== -1) {
                    sales[idx] = editingSale;
                  }
                  setEditingSale(null);
                  showToast('Invoice updated successfully.');
                }}
                className="px-4 py-1.5 bg-[#00c0ef] text-white text-xs font-semibold rounded hover:bg-[#00a7d0]"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send Invoice Modal */}
      {sendModalInvoice && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden animate-scale-in text-xs">
            {/* Header */}
            <div className="p-4 bg-gradient-to-r from-[#3c8dbc] to-[#286090] text-white flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-white/10 rounded-lg">
                  <Mail className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">Send Invoice via Email</h3>
                  <p className="text-[11px] text-blue-100">
                    {sendModalInvoice.invoiceNumber} — {sendModalInvoice.clientName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSendModalInvoice(null)}
                className="p-1 rounded-lg text-blue-100 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Quick Invoice Summary Strip */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-3 gap-2 text-center">
                <div>
                  <span className="block text-[10px] text-slate-400 font-semibold uppercase">Total Amount</span>
                  <span className="font-mono font-bold text-slate-800">
                    {currencyMode} {sendModalInvoice.totalAmount.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 font-semibold uppercase">Balance Due</span>
                  <span className="font-mono font-bold text-rose-600">
                    {currencyMode} {sendModalInvoice.balanceDue.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 font-semibold uppercase">Due Date</span>
                  <span className="font-medium text-slate-700">{sendModalInvoice.dueDate}</span>
                </div>
              </div>

              {/* Recipient Email */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1 text-xs">Recipient Email</label>
                <div className="relative">
                  <input
                    type="email"
                    value={sendRecipientEmail}
                    onChange={(e) => setSendRecipientEmail(e.target.value)}
                    placeholder="client.billing@example.com"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-[#3c8dbc] focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1 text-xs">Subject Line</label>
                <input
                  type="text"
                  value={sendSubject}
                  onChange={(e) => setSendSubject(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-[#3c8dbc] focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* Message */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1 text-xs">Email Message Body</label>
                <textarea
                  rows={5}
                  value={sendMessage}
                  onChange={(e) => setSendMessage(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-800 font-sans focus:outline-none focus:border-[#3c8dbc] focus:ring-2 focus:ring-blue-100 leading-relaxed text-xs"
                />
              </div>

              {/* Attachment Preview Card */}
              <div className="p-3 bg-blue-50/60 border border-blue-200/70 rounded-xl flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 bg-white rounded-lg border border-blue-200 shadow-2xs">
                    <FileText className="w-4 h-4 text-[#3c8dbc]" />
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800 text-xs block">
                      {sendModalInvoice.invoiceNumber}.pdf
                    </span>
                    <span className="text-[10px] text-slate-500">Official Formal Legal Tax Invoice • 142 KB</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadInvoice(sendModalInvoice)}
                  className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-md text-slate-700 text-[11px] font-medium flex items-center space-x-1 shadow-2xs transition-colors"
                >
                  <Download className="w-3 h-3 text-emerald-600" />
                  <span>Download</span>
                </button>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleDownloadInvoice(sendModalInvoice)}
                className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors shadow-2xs"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span>Download Invoice</span>
              </button>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setSendModalInvoice(null)}
                  className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSending}
                  onClick={handleDispatchEmail}
                  className="px-4 py-2 bg-[#3c8dbc] hover:bg-[#367fa9] text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 shadow-md shadow-blue-500/20 transition-all disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSending ? 'Sending...' : 'Send Invoice'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Bottom-Right Chat Bubble Button matching screenshot */}
      <button
        onClick={() => setShowChatAssistant(!showChatAssistant)}
        title="Legal Billing Assistant"
        className="fixed bottom-6 right-6 z-40 w-12 h-12 rounded-lg bg-[#00c0ef] hover:bg-[#00a7d0] text-white shadow-xl flex items-center justify-center transition-transform hover:scale-105"
      >
        <MessageSquare className="w-6 h-6 fill-white" />
      </button>

      {/* Floating Chat Assistant Drawer */}
      {showChatAssistant && (
        <div className="fixed bottom-20 right-6 z-50 w-80 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden text-xs animate-scale-in">
          <div className="p-3 bg-[#00c0ef] text-white flex items-center justify-between font-semibold">
            <div className="flex items-center space-x-1.5">
              <Sparkles className="w-4 h-4" />
              <span>Billing Assistant</span>
            </div>
            <button
              onClick={() => setShowChatAssistant(false)}
              className="hover:opacity-80"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 space-y-3 max-h-72 overflow-y-auto bg-slate-50">
            <div className="p-2.5 bg-white rounded border border-slate-200 text-slate-700 leading-relaxed">
              Hello Counsel! How can I assist with your statutory billing, overdue interest calculations, or fee notes today?
            </div>
            <div className="flex flex-col space-y-1.5">
              <button
                onClick={() => {
                  setSearchQuery('Lucy Waithera');
                  setShowChatAssistant(false);
                  showToast('Filtering for Lucy Waithera invoices.');
                }}
                className="text-left px-2.5 py-1.5 bg-cyan-50 border border-cyan-200 rounded text-[#00c0ef] hover:bg-cyan-100 transition-colors"
              >
                🔍 Search Lucy Waithera invoices
              </button>
              <button
                onClick={() => {
                  setStatusFilter('OVERDUE');
                  setShowChatAssistant(false);
                  showToast('Showing overdue invoices.');
                }}
                className="text-left px-2.5 py-1.5 bg-rose-50 border border-rose-200 rounded text-[#dd4b39] hover:bg-rose-100 transition-colors"
              >
                ⚠️ View all overdue accounts
              </button>
              <button
                onClick={() => {
                  handleZipInvoice();
                  setShowChatAssistant(false);
                }}
                className="text-left px-2.5 py-1.5 bg-emerald-50 border border-emerald-200 rounded text-[#00a65a] hover:bg-emerald-100 transition-colors"
              >
                📦 Download zip archive
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
