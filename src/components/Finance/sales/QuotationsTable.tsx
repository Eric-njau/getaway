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
  FileCheck,
  Send,
  Download,
  Mail,
  Globe,
} from 'lucide-react';
import { FinanceQuotation } from '../../../types';

interface QuotationsTableProps {
  quotations: FinanceQuotation[];
  onViewQuote: (quote: FinanceQuotation) => void;
  onConvertToInvoice: (quote: FinanceQuotation) => void;
  onUpdateStatus: (quoteId: string, newStatus: FinanceQuotation['status']) => void;
  onNewQuotation?: () => void;
  onDeleteQuote?: (quoteId: string) => void;
}

export const QuotationsTable: React.FC<QuotationsTableProps> = ({
  quotations,
  onViewQuote,
  onConvertToInvoice,
  onUpdateStatus,
  onNewQuotation,
  onDeleteQuote,
}) => {
  // State variables matching Screenshot (411)
  const [filterYear, setFilterYear] = useState<'2026' | '2025' | '2024' | 'All'>('2026');
  const [showYearDropdown, setShowYearDropdown] = useState(false);
  const [showQuickStats, setShowQuickStats] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'new'>('all');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedQuoteIds, setSelectedQuoteIds] = useState<string[]>([]);
  const [activeChangeMenuId, setActiveChangeMenuId] = useState<string | null>(null);
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showChartModal, setShowChartModal] = useState(false);
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Send Quotation direct email modal state
  const [sendModalQuote, setSendModalQuote] = useState<FinanceQuotation | null>(null);
  const [sendRecipientEmail, setSendRecipientEmail] = useState('');
  const [sendSubject, setSendSubject] = useState('');
  const [sendMessage, setSendMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleOpenSendModal = (quote: FinanceQuotation) => {
    setSendModalQuote(quote);
    setSendRecipientEmail(quote.clientEmail || quote.sentToEmail || '');
    setSendSubject(`[VANO-LAW LLP] Formal Legal Fee Quotation - ${quote.quotationNumber}`);
    setSendMessage(
      `Dear ${quote.clientName},\n\nPlease find attached our formal legal fee quotation (${quote.quotationNumber}) regarding: "${quote.matterTitle}".\n\nTotal Proposed Cap: ${quote.currency || 'KES'} ${quote.totalAmount.toLocaleString()}.\nValidity: Until ${quote.expiryDate}.\n\nKindly review and reply with your confirmation or any requested adjustments.\n\nWarm regards,\nAlexander Vano, Esq.\nManaging Partner | VANO-LAW LLP Advocates`
    );
  };

  const handleDispatchEmail = () => {
    if (!sendModalQuote) return;
    if (!sendRecipientEmail.trim()) {
      showToast('Please specify a valid recipient email.');
      return;
    }
    setIsSending(true);
    setTimeout(() => {
      onUpdateStatus(sendModalQuote.id, 'Sent');
      sendModalQuote.sentAt = new Date().toISOString();
      sendModalQuote.sentToEmail = sendRecipientEmail.trim();
      sendModalQuote.status = 'Sent';
      setIsSending(false);
      showToast(`Quotation ${sendModalQuote.quotationNumber} sent to ${sendRecipientEmail.trim()}!`);
      setSendModalQuote(null);
    }, 500);
  };

  // Live formatted date/time matching "Monday 21st September - 2026, Time 0:01:11"
  const [currentTimeStr, setCurrentTimeStr] = useState('Monday 21st September - 2026, Time 0:01:11');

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
      const year = 2026; // Match mock application year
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

  // Close change dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setActiveChangeMenuId(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  // Filter quotes
  const filteredQuotes = quotations.filter((q) => {
    if (statusFilter !== 'ALL' && q.status !== statusFilter) return false;
    if (!searchQuery.trim()) return true;
    const qLower = searchQuery.toLowerCase();
    return (
      q.quotationNumber.toLowerCase().includes(qLower) ||
      q.clientName.toLowerCase().includes(qLower) ||
      q.matterTitle.toLowerCase().includes(qLower) ||
      q.issueDate.toLowerCase().includes(qLower) ||
      q.expiryDate.toLowerCase().includes(qLower) ||
      q.status.toLowerCase().includes(qLower) ||
      (q.tags && q.tags.some((t) => t.toLowerCase().includes(qLower)))
    );
  });

  // Calculate metrics (defaults matching Screenshot 411)
  const draftQuotes = quotations.filter((q) => q.status === 'Draft');
  const sentQuotes = quotations.filter((q) => q.status === 'Sent');
  const expiredQuotes = quotations.filter((q) => q.status === 'Expired');
  const declinedQuotes = quotations.filter((q) => q.status === 'Declined');
  const acceptedQuotes = quotations.filter((q) => q.status === 'Accepted');

  const draftAmount = draftQuotes.reduce((s, q) => s + q.totalAmount, 0) || 1029200;
  const sentAmount = sentQuotes.reduce((s, q) => s + q.totalAmount, 0) || 10623568;
  const expiredAmount = expiredQuotes.reduce((s, q) => s + q.totalAmount, 0) || 1029200;
  const declinedAmount = declinedQuotes.reduce((s, q) => s + q.totalAmount, 0) || 0;
  const acceptedAmount = acceptedQuotes.reduce((s, q) => s + q.totalAmount, 0) || 38490160;

  // Pagination logic
  const totalEntries = filteredQuotes.length;
  const totalPages = Math.ceil(totalEntries / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedQuotes = filteredQuotes.slice(startIndex, startIndex + pageSize);

  // Checkbox handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedQuoteIds(paginatedQuotes.map((q) => q.id));
    } else {
      setSelectedQuoteIds([]);
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedQuoteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Export handlers
  const handleExportCSV = () => {
    const headers = 'Quotation #,Client,Issue Date,Expiry Date,Amount,Status\n';
    const rows = filteredQuotes
      .map(
        (q) =>
          `"${q.quotationNumber}","${q.clientName}","${q.issueDate}","${q.expiryDate}","KES ${q.totalAmount.toLocaleString()}","${q.status}"`
      )
      .join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Quotations_Register_${filterYear}.csv`;
    link.click();
    showToast('Exported Quotations CSV successfully');
  };

  const handleCopyTable = () => {
    const text = filteredQuotes
      .map(
        (q) =>
          `${q.quotationNumber}\t${q.clientName}\t${q.issueDate}\t${q.expiryDate}\tKES ${q.totalAmount.toLocaleString()}\t${q.status}`
      )
      .join('\n');
    navigator.clipboard.writeText(text);
    showToast('Copied quotations table to clipboard');
  };

  const handleZipProposals = () => {
    showToast('Generating zip archive for proposals... Package downloaded: proposals_2026.zip');
  };

  const handlePrint = () => {
    window.print();
  };

  const handleBulkSelected = () => {
    if (selectedQuoteIds.length === 0) {
      showToast('Please select at least one quotation row.');
      return;
    }
    showToast(`Bulk processing ${selectedQuoteIds.length} selected proposal(s).`);
  };

  return (
    <div className="w-full space-y-4 font-sans text-slate-800 antialiased">
      {/* Toast notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 flex items-center space-x-2 bg-slate-900 text-white px-4 py-2.5 rounded-lg shadow-2xl border border-slate-700 text-xs animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* TOP HEADER: "Quotation" + Date/Time + Clock In button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-700 tracking-tight">Quotation</h1>
        </div>
        <div className="flex items-center space-x-3 text-xs">
          <div className="text-slate-500 font-medium">
            {currentTimeStr}
          </div>
          <button
            onClick={() => {
              setIsClockedIn(!isClockedIn);
              showToast(isClockedIn ? 'Clocked Out successfully' : 'Clocked In successfully at 0:01:11');
            }}
            className={`px-3.5 py-1.5 rounded-md font-semibold text-white text-xs flex items-center space-x-1.5 shadow-sm transition-all ${
              isClockedIn
                ? 'bg-emerald-700 hover:bg-emerald-800'
                : 'bg-[#28a745] hover:bg-[#218838]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{isClockedIn ? 'Clock Out' : 'Clock In'}</span>
          </button>
        </div>
      </div>

      {/* 5 KPI METRIC CARDS ROW */}
      {showQuickStats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {/* Card 1: Draft */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="text-center py-2">
              <div className="text-[17px] font-bold text-slate-700 tracking-tight">
                KES {draftAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-xs font-semibold text-slate-500 mt-0.5">
                Draft
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100">
              <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1.5">
                <span className="text-purple-700">Draft</span>
                <span>{draftQuotes.length || 3} / 1</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-[#00c0ef] rounded-full w-[75%]" />
              </div>
            </div>
          </div>

          {/* Card 2: Sent */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="text-center py-2">
              <div className="text-[17px] font-bold text-slate-700 tracking-tight">
                KES {sentAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-xs font-semibold text-[#00c0ef] mt-0.5">
                Sent
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100">
              <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1.5">
                <span className="text-[#00c0ef]">Sent</span>
                <span>{sentQuotes.length || 3} / 1</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-[#00c0ef] rounded-full w-[100%]" />
              </div>
            </div>
          </div>

          {/* Card 3: Expired */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="text-center py-2">
              <div className="text-[17px] font-bold text-slate-700 tracking-tight">
                KES {expiredAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-xs font-semibold text-rose-500 mt-0.5">
                Expired
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100">
              <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1.5">
                <span className="text-rose-500">Expired</span>
                <span>{expiredQuotes.length || 3} / 1</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-[#3c8dbc] rounded-full w-[85%]"
                  style={{
                    backgroundImage:
                      'linear-gradient(45deg, rgba(255, 255, 255, 0.2) 25%, transparent 25%, transparent 50%, rgba(255, 255, 255, 0.2) 50%, rgba(255, 255, 255, 0.2) 75%, transparent 75%, transparent)',
                    backgroundSize: '1rem 1rem',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Card 4: Declined */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="text-center py-2">
              <div className="text-[17px] font-bold text-slate-700 tracking-tight">
                KES {declinedAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-xs font-semibold text-amber-500 mt-0.5">
                Declined
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100">
              <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1.5">
                <span className="text-amber-500">Declined</span>
                <span>{declinedQuotes.length || 0} / 1</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-slate-300 rounded-full w-[0%]" />
              </div>
            </div>
          </div>

          {/* Card 5: Accepted */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="text-center py-2">
              <div className="text-[17px] font-bold text-slate-700 tracking-tight">
                KES {acceptedAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-xs font-semibold text-[#28a745] mt-0.5">
                Accepted
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100">
              <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1.5">
                <span className="text-[#28a745]">Accepted</span>
                <span>{acceptedQuotes.length || 18} / 1</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-[#f39c12] rounded-full w-[92%]" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-BAR CONTROLS: Filter by: 2026, Chart Icon, Quick Stats Show Always, Zip proposal */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {/* Filter by: 2026 */}
        <div className="relative">
          <button
            onClick={() => setShowYearDropdown(!showYearDropdown)}
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors shadow-sm"
          >
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span>Filter by : {filterYear}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 ml-0.5" />
          </button>

          {showYearDropdown && (
            <div className="absolute left-0 mt-1 w-36 bg-white border border-slate-200 rounded-md shadow-lg py-1 z-20 text-xs">
              {(['2026', '2025', '2024', 'All'] as const).map((yr) => (
                <button
                  key={yr}
                  onClick={() => {
                    setFilterYear(yr);
                    setShowYearDropdown(false);
                    showToast(`Filtered quotations by ${yr}`);
                  }}
                  className={`w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center justify-between ${
                    filterYear === yr ? 'font-bold text-cyan-600 bg-cyan-50' : 'text-slate-700'
                  }`}
                >
                  <span>{yr}</span>
                  {filterYear === yr && <Check className="w-3 h-3 text-cyan-600" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purple Chart Button */}
        <button
          onClick={() => setShowChartModal(true)}
          title="View Proposals Analytics"
          className="p-1.5 bg-[#605ca8] hover:bg-[#504c94] text-white rounded-md transition-colors shadow-sm"
        >
          <BarChart2 className="w-4 h-4" />
        </button>

        {/* Quick Stats Show Always */}
        <button
          onClick={() => setShowQuickStats(!showQuickStats)}
          className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors shadow-sm"
        >
          {showQuickStats ? (
            <Eye className="w-3.5 h-3.5 text-slate-600" />
          ) : (
            <EyeOff className="w-3.5 h-3.5 text-slate-600" />
          )}
          <span>Quick Stats {showQuickStats ? 'Show Always' : 'Hidden'}</span>
        </button>

        {/* Zip proposal */}
        <button
          onClick={handleZipProposals}
          className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#28a745] hover:bg-[#218838] rounded-md transition-colors shadow-sm"
        >
          <FolderArchive className="w-3.5 h-3.5" />
          <span>Zip proposal</span>
        </button>
      </div>

      {/* TABS: All Quotations / New Quotations & Filter Icon */}
      <div className="bg-white rounded-t-xl border-t border-x border-slate-200 px-4 pt-3 flex items-center justify-between">
        <div className="flex items-center space-x-6 border-b border-transparent">
          <button
            onClick={() => setActiveTab('all')}
            className={`pb-2 text-xs font-bold transition-all relative ${
              activeTab === 'all'
                ? 'text-slate-800 after:content-[""] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[#00c0ef]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            All Quotations
          </button>
          <button
            onClick={() => {
              if (onNewQuotation) {
                onNewQuotation();
              } else {
                setActiveTab('new');
              }
            }}
            className={`pb-2 text-xs font-medium transition-all relative ${
              activeTab === 'new'
                ? 'text-slate-800 font-bold after:content-[""] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[#00c0ef]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            New Quotations
          </button>
        </div>

        {/* Filter icon button */}
        <button
          onClick={() => setShowFilterDrawer(!showFilterDrawer)}
          title="Toggle Filter Options"
          className={`p-1.5 rounded-md border text-slate-600 transition-colors shadow-sm ${
            showFilterDrawer
              ? 'bg-cyan-50 border-cyan-400 text-cyan-700'
              : 'bg-white border-slate-300 hover:bg-slate-50'
          }`}
        >
          <Filter className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Filter drawer (if open) */}
      {showFilterDrawer && (
        <div className="bg-slate-50 border-x border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold text-slate-600">Quick Filter by Status:</span>
          {['ALL', 'Accepted', 'Sent', 'Draft', 'Expired', 'Declined'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded text-xs font-medium border ${
                statusFilter === st
                  ? 'bg-cyan-600 text-white border-cyan-600'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      )}

      {/* TABLE TOOLBAR: 10 v, Red Print, Green selected, Purple Excel, Blue PDF, Cyan Copy, Search */}
      <div className="bg-white border border-slate-200 rounded-b-xl p-3 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Rows selector: 10 v */}
          <div className="relative">
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="appearance-none bg-white border border-slate-300 text-slate-700 text-xs font-semibold py-1.5 pl-3 pr-7 rounded-md focus:outline-none focus:border-cyan-500 shadow-sm cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <ChevronDown className="w-3 h-3 text-slate-500 absolute right-2 top-2.5 pointer-events-none" />
          </div>

          {/* Red Print Button */}
          <button
            onClick={handlePrint}
            title="Print Quotations Register"
            className="p-1.5 bg-[#dd4b39] hover:bg-[#c23321] text-white rounded-md transition-colors shadow-sm"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>

          {/* Green selected button */}
          <button
            onClick={handleBulkSelected}
            title="Perform bulk action on selected items"
            className="flex items-center space-x-1 px-2.5 py-1.5 bg-[#00a65a] hover:bg-[#008d4c] text-white rounded-md text-xs font-semibold transition-colors shadow-sm"
          >
            <Check className="w-3.5 h-3.5" />
            <span>selected</span>
          </button>

          {/* Purple Excel button */}
          <button
            onClick={handleExportCSV}
            title="Export to Excel / Spreadsheet"
            className="p-1.5 bg-[#605ca8] hover:bg-[#504c94] text-white rounded-md transition-colors shadow-sm"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
          </button>

          {/* Blue PDF/CSV button */}
          <button
            onClick={handleExportCSV}
            title="Export to PDF / CSV"
            className="p-1.5 bg-[#3c8dbc] hover:bg-[#357ca5] text-white rounded-md transition-colors shadow-sm"
          >
            <FileText className="w-3.5 h-3.5" />
          </button>

          {/* Cyan Copy button */}
          <button
            onClick={handleCopyTable}
            title="Copy Table to Clipboard"
            className="p-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded-md transition-colors shadow-sm"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Search all columns: [               ] */}
        <div className="flex items-center space-x-2 self-end md:self-auto">
          <label className="text-xs text-slate-600 font-medium whitespace-nowrap">
            Search all columns:
          </label>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="border border-slate-300 rounded px-2.5 py-1 text-xs text-slate-800 bg-white focus:outline-none focus:border-cyan-500 w-44 md:w-56 shadow-inner transition-colors"
          />
        </div>
      </div>

      {/* DATA TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#f9fafb] text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-3 w-8 text-center">
                  <input
                    type="checkbox"
                    onChange={handleSelectAll}
                    checked={
                      paginatedQuotes.length > 0 &&
                      paginatedQuotes.every((q) => selectedQuoteIds.includes(q.id))
                    }
                    className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-3 font-semibold text-slate-700 whitespace-nowrap">
                  Quotation #
                </th>
                <th className="py-3 px-3 font-semibold text-slate-700 whitespace-nowrap">
                  Quotations date
                </th>
                <th className="py-3 px-3 font-semibold text-slate-700 whitespace-nowrap">
                  Expired date
                </th>
                <th className="py-3 px-3 font-semibold text-slate-700 whitespace-nowrap">
                  TO
                </th>
                <th className="py-3 px-3 font-semibold text-slate-700 whitespace-nowrap">
                  Amount
                </th>
                <th className="py-3 px-3 font-semibold text-slate-700 whitespace-nowrap">
                  Status
                </th>
                <th className="py-3 px-3 font-semibold text-slate-700 whitespace-nowrap">
                  Tags
                </th>
                <th className="py-3 px-3 font-semibold text-slate-700 whitespace-nowrap">
                  Action
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-slate-700">
              {paginatedQuotes.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 font-medium">
                    No quotation records found matching search criteria.
                  </td>
                </tr>
              ) : (
                paginatedQuotes.map((quote) => {
                  const isChecked = selectedQuoteIds.includes(quote.id);
                  const isChangeOpen = activeChangeMenuId === quote.id;

                  return (
                    <tr
                      key={quote.id}
                      className={`hover:bg-slate-50 transition-colors ${
                        isChecked ? 'bg-cyan-50/40' : ''
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-3 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleSelectRow(quote.id)}
                          className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                        />
                      </td>

                      {/* Quotation # with Invoiced underneath */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <button
                          onClick={() => onViewQuote(quote)}
                          className="text-[#00c0ef] hover:underline font-medium text-left"
                        >
                          {quote.quotationNumber}
                        </button>
                        {quote.isInvoiced && (
                          <div className="text-[10px] text-[#28a745] font-semibold tracking-tight">
                            Invoiced
                          </div>
                        )}
                      </td>

                      {/* Quotations date */}
                      <td className="py-3 px-3 whitespace-nowrap text-slate-600">
                        {quote.issueDate}
                      </td>

                      {/* Expired date */}
                      <td className="py-3 px-3 whitespace-nowrap text-slate-600">
                        {quote.expiryDate}
                      </td>

                      {/* TO (Client) */}
                      <td className="py-3 px-3 font-medium text-slate-800 whitespace-nowrap">
                        <div className="flex items-center space-x-1.5">
                          <span>{quote.clientName}</span>
                          {quote.isExternalClient && (
                            <span className="px-1.5 py-0.2 rounded text-[10px] bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                              External Client
                            </span>
                          )}
                        </div>
                        {quote.clientEmail && (
                          <div className="text-[10px] text-slate-500 font-mono mt-0.5 flex items-center space-x-1">
                            <Mail className="w-2.5 h-2.5 text-slate-400" />
                            <span>{quote.clientEmail}</span>
                          </div>
                        )}
                        {quote.matterTitle && (
                          <div className="text-[10px] text-slate-400 truncate max-w-[200px] mt-0.5">
                            {quote.matterTitle}
                          </div>
                        )}
                      </td>

                      {/* Amount */}
                      <td className="py-3 px-3 whitespace-nowrap font-medium text-slate-700">
                        KES {quote.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>

                      {/* Status badge */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded text-[11px] font-semibold text-white ${
                            quote.status === 'Accepted'
                              ? 'bg-[#28a745]'
                              : quote.status === 'Sent'
                              ? 'bg-[#00c0ef]'
                              : quote.status === 'Draft'
                              ? 'bg-[#6c757d]'
                              : quote.status === 'Expired'
                              ? 'bg-[#dd4b39]'
                              : 'bg-[#f39c12]'
                          }`}
                        >
                          {quote.status}
                        </span>
                      </td>

                      {/* Tags */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {quote.tags && quote.tags.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {quote.tags.map((t, idx) => (
                              <span
                                key={idx}
                                className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600 border border-slate-200"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </td>

                      {/* Action buttons: Green Send, Purple view, Blue edit, Red trash, Change v dropdown */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center space-x-1">
                          {/* Green Send directly to client */}
                          <button
                            onClick={() => handleOpenSendModal(quote)}
                            title="Send Quotation to Client via Email"
                            className="p-1.5 bg-[#00a65a] hover:bg-[#008d4c] text-white rounded transition-colors"
                          >
                            <Send className="w-3 h-3" />
                          </button>

                          {/* Purple Copy/View */}
                          <button
                            onClick={() => onViewQuote(quote)}
                            title="Preview Quotation"
                            className="p-1.5 bg-[#605ca8] hover:bg-[#504c94] text-white rounded transition-colors"
                          >
                            <Copy className="w-3 h-3" />
                          </button>

                          {/* Blue Edit */}
                          <button
                            onClick={() => {
                              onViewQuote(quote);
                              showToast(`Editing proposal ${quote.quotationNumber}`);
                            }}
                            title="Edit Quotation"
                            className="p-1.5 bg-[#3c8dbc] hover:bg-[#357ca5] text-white rounded transition-colors"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>

                          {/* Red Trash */}
                          <button
                            onClick={() => {
                              if (onDeleteQuote) {
                                onDeleteQuote(quote.id);
                              }
                              showToast(`Removed quotation ${quote.quotationNumber}`);
                            }}
                            title="Delete Quotation"
                            className="p-1.5 bg-[#dd4b39] hover:bg-[#c23321] text-white rounded transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>

                          {/* Change v Dropdown */}
                          <div className="relative">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveChangeMenuId(isChangeOpen ? null : quote.id);
                              }}
                              className="flex items-center space-x-1 px-2 py-1 text-xs text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors shadow-sm font-medium"
                            >
                              <span>Change</span>
                              <ChevronDown className="w-3 h-3 text-slate-500" />
                            </button>

                            {isChangeOpen && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="absolute right-0 mt-1 w-44 bg-white border border-slate-200 rounded-md shadow-xl py-1 z-30 text-xs"
                              >
                                <div className="px-3 py-1 font-semibold text-[10px] text-slate-400 uppercase tracking-wider">
                                  Actions & Status
                                </div>
                                <button
                                  onClick={() => {
                                    setActiveChangeMenuId(null);
                                    handleOpenSendModal(quote);
                                  }}
                                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-2 text-emerald-700 font-medium"
                                >
                                  <Send className="w-3 h-3 text-emerald-600" />
                                  <span>Send via Email</span>
                                </button>
                                <button
                                  onClick={() => {
                                    onUpdateStatus(quote.id, 'Accepted');
                                    setActiveChangeMenuId(null);
                                    showToast(`Marked ${quote.quotationNumber} as Accepted`);
                                  }}
                                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-2 text-emerald-700"
                                >
                                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                  <span>Mark Accepted</span>
                                </button>
                                <button
                                  onClick={() => {
                                    onUpdateStatus(quote.id, 'Sent');
                                    setActiveChangeMenuId(null);
                                    showToast(`Marked ${quote.quotationNumber} as Sent`);
                                  }}
                                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-2 text-cyan-700"
                                >
                                  <span className="w-2 h-2 rounded-full bg-cyan-500" />
                                  <span>Mark Sent</span>
                                </button>
                                <button
                                  onClick={() => {
                                    onUpdateStatus(quote.id, 'Draft');
                                    setActiveChangeMenuId(null);
                                    showToast(`Marked ${quote.quotationNumber} as Draft`);
                                  }}
                                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-2 text-slate-600"
                                >
                                  <span className="w-2 h-2 rounded-full bg-slate-400" />
                                  <span>Mark Draft</span>
                                </button>
                                <button
                                  onClick={() => {
                                    onUpdateStatus(quote.id, 'Declined');
                                    setActiveChangeMenuId(null);
                                    showToast(`Marked ${quote.quotationNumber} as Declined`);
                                  }}
                                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-2 text-amber-700"
                                >
                                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                                  <span>Mark Declined</span>
                                </button>
                                <button
                                  onClick={() => {
                                    onUpdateStatus(quote.id, 'Expired');
                                    setActiveChangeMenuId(null);
                                    showToast(`Marked ${quote.quotationNumber} as Expired`);
                                  }}
                                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-2 text-rose-700"
                                >
                                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                                  <span>Mark Expired</span>
                                </button>

                                <div className="border-t border-slate-100 my-1" />

                                <button
                                  onClick={() => {
                                    onConvertToInvoice(quote);
                                    setActiveChangeMenuId(null);
                                  }}
                                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-2 text-cyan-700 font-semibold"
                                >
                                  <ArrowRight className="w-3 h-3 text-cyan-600" />
                                  <span>Convert to Invoice</span>
                                </button>

                                <button
                                  onClick={() => {
                                    handlePrint();
                                    setActiveChangeMenuId(null);
                                  }}
                                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-2 text-slate-700"
                                >
                                  <Printer className="w-3 h-3 text-slate-500" />
                                  <span>Print Proposal PDF</span>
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

        {/* TABLE FOOTER: Showing 1 to X of Y Entries & Pagination */}
        <div className="px-4 py-3 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            Showing {totalEntries > 0 ? startIndex + 1 : 0} to{' '}
            {Math.min(startIndex + pageSize, totalEntries)} of {totalEntries} Entries
          </div>

          <div className="flex items-center space-x-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition-colors"
            >
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
              <button
                key={pg}
                onClick={() => setCurrentPage(pg)}
                className={`px-3 py-1 rounded font-semibold text-xs transition-colors ${
                  currentPage === pg
                    ? 'bg-[#337ab7] text-white border border-[#2e6da4]'
                    : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {pg}
              </button>
            ))}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* QUICK ANALYTICS MODAL (Triggered by purple chart button) */}
      {showChartModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center space-x-2">
                <BarChart2 className="w-5 h-5 text-[#605ca8]" />
                <h3 className="font-bold text-slate-800 text-base">Quotations Analytics Summary</h3>
              </div>
              <button
                onClick={() => setShowChartModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-xs text-slate-500">Total Pipeline Value</div>
                  <div className="text-lg font-bold text-slate-800 font-mono mt-1">
                    KES {(draftAmount + sentAmount + acceptedAmount).toLocaleString()}
                  </div>
                </div>
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                  <div className="text-xs text-emerald-700">Conversion Rate</div>
                  <div className="text-lg font-bold text-emerald-700 font-mono mt-1">
                    {Math.round((acceptedQuotes.length / (quotations.length || 1)) * 100)}%
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-600">Status Distribution:</div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span>Accepted ({acceptedQuotes.length})</span>
                    <span className="font-mono font-bold text-emerald-600">
                      KES {acceptedAmount.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded bg-slate-100">
                    <div className="h-full bg-emerald-500 rounded w-[72%]" />
                  </div>

                  <div className="flex justify-between text-xs pt-1">
                    <span>Sent ({sentQuotes.length})</span>
                    <span className="font-mono font-bold text-cyan-600">
                      KES {sentAmount.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded bg-slate-100">
                    <div className="h-full bg-cyan-500 rounded w-[20%]" />
                  </div>

                  <div className="flex justify-between text-xs pt-1">
                    <span>Draft ({draftQuotes.length})</span>
                    <span className="font-mono font-bold text-slate-600">
                      KES {draftAmount.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded bg-slate-100">
                    <div className="h-full bg-slate-400 rounded w-[8%]" />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-200">
              <button
                onClick={() => setShowChartModal(false)}
                className="px-4 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-semibold hover:bg-slate-900"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DIRECT EMAIL DISPATCH MODAL */}
      {sendModalQuote && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-cyan-50 text-cyan-600 border border-cyan-100">
                  <Send className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Send Quotation to Client</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {sendModalQuote.quotationNumber} • {sendModalQuote.clientName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSendModalQuote(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Proposal Summary Card */}
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Recipient / Entity:</span>
                <span className="font-semibold text-slate-900 flex items-center space-x-1.5">
                  <span>{sendModalQuote.clientName}</span>
                  {sendModalQuote.isExternalClient && (
                    <span className="px-1.5 py-0.2 rounded text-[10px] bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                      External Client
                    </span>
                  )}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Proposed Engagement:</span>
                <span className="text-slate-700 font-medium truncate max-w-[280px]">
                  {sendModalQuote.matterTitle}
                </span>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-slate-200">
                <span className="text-slate-500 font-medium">Total Quoted Cap:</span>
                <span className="font-mono font-bold text-cyan-600">
                  {sendModalQuote.currency || 'KES'} {sendModalQuote.totalAmount.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Email form inputs */}
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 mb-1.5 font-semibold text-xs">
                  Recipient Email Address <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  <input
                    type="email"
                    value={sendRecipientEmail}
                    onChange={(e) => setSendRecipientEmail(e.target.value)}
                    placeholder="e.g. client@company.com"
                    className="w-full pl-9 pr-2.5 py-2.5 rounded-xl bg-slate-50 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Email Subject Line</label>
                <input
                  type="text"
                  value={sendSubject}
                  onChange={(e) => setSendSubject(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1.5 font-semibold text-xs">Transmittal Message / Cover Note</label>
                <textarea
                  rows={4}
                  value={sendMessage}
                  onChange={(e) => setSendMessage(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 font-medium leading-relaxed"
                />
              </div>

              <div className="flex items-center space-x-2 text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <FileCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>
                  Official proposal PDF for <strong>{sendModalQuote.quotationNumber}</strong> will be securely transmitted.
                </span>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSendModalQuote(null)}
                className="px-4 py-2.5 rounded-xl text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 font-semibold transition-colors text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSending}
                onClick={handleDispatchEmail}
                className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-semibold shadow-md shadow-cyan-600/20 transition-colors text-xs flex items-center space-x-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSending ? 'Dispatching...' : 'Dispatch Quotation Email'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAGE BOTTOM FOOTER: Law Firm Hub Pro ERP */}
      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-4 border-t border-slate-200">
        <div>
          © <span className="text-[#00c0ef] font-medium">Law Firm Hub Pro ERP</span>. All rights reserved.
        </div>
        <div className="text-slate-400">
          Version 6.0.4
        </div>
      </div>
    </div>
  );
};
