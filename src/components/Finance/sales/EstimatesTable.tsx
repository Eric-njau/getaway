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
  MessageSquare,
  Sparkles,
  Calendar,
  Layers,
  DollarSign
} from 'lucide-react';
import { FinanceEstimate } from '../../../types';

interface EstimatesTableProps {
  estimates: FinanceEstimate[];
  onViewEstimate: (estimate: FinanceEstimate) => void;
  onConvertToInvoice: (estimate: FinanceEstimate) => void;
  onUpdateStatus: (estimateId: string, newStatus: FinanceEstimate['status']) => void;
  onNewEstimate?: () => void;
  onDeleteEstimate?: (estimateId: string) => void;
}

export const EstimatesTable: React.FC<EstimatesTableProps> = ({
  estimates,
  onViewEstimate,
  onConvertToInvoice,
  onUpdateStatus,
  onNewEstimate,
  onDeleteEstimate,
}) => {
  // Filter and view controls
  const [filterYear, setFilterYear] = useState<'2026' | '2025' | '2024' | 'All'>('2026');
  const [showYearDropdown, setShowYearDropdown] = useState(false);
  const [showQuickStats, setShowQuickStats] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'create'>('all');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEstimateIds, setSelectedEstimateIds] = useState<string[]>([]);
  const [activeActionMenuId, setActiveActionMenuId] = useState<string | null>(null);
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showChartModal, setShowChartModal] = useState(false);
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Inline new estimate form state (for "Create Estimate" tab)
  const [newEstimateData, setNewEstimateData] = useState({
    clientName: '',
    matterTitle: '',
    practiceArea: 'Commercial Litigation',
    hourlyRate: 500,
    estimatedHours: 20,
    estimatedDisbursements: 2000,
    validUntil: '2026-10-31',
    responsibleAttorney: 'Alexander Vano, Esq.',
    notes: '',
  });

  // Live formatted date/time matching "Monday 21st September - 2026, Time 0:10:25"
  const [currentTimeStr, setCurrentTimeStr] = useState('Monday 21st September - 2026, Time 0:10:25');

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

  // Filter estimates
  const filteredEstimates = estimates.filter((est) => {
    if (statusFilter !== 'ALL' && est.status !== statusFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = est.estimateNumber.toLowerCase().includes(q);
      const matchClient = est.clientName.toLowerCase().includes(q);
      const matchMatter = est.matterTitle?.toLowerCase().includes(q) || false;
      const matchStatus = est.status.toLowerCase().includes(q);
      const matchAmount = est.totalAmount.toString().includes(q);
      if (!matchNum && !matchClient && !matchMatter && !matchStatus && !matchAmount) {
        return false;
      }
    }
    return true;
  });

  // Pagination calculation
  const totalEntries = filteredEstimates.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedEstimates = filteredEstimates.slice(startIndex, startIndex + pageSize);

  // Selection handlers
  const handleToggleSelectAll = () => {
    if (selectedEstimateIds.length === paginatedEstimates.length) {
      setSelectedEstimateIds([]);
    } else {
      setSelectedEstimateIds(paginatedEstimates.map((e) => e.id));
    }
  };

  const handleToggleSelectRow = (id: string) => {
    setSelectedEstimateIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Export actions
  const handleExportCSV = () => {
    const headers = ['Estimate #', 'Estimate Date', 'Expire Date', 'Client Name', 'Amount (KES)', 'Status'];
    const rows = filteredEstimates.map((e) => [
      e.estimateNumber,
      e.createdDate,
      e.validUntil,
      `"${e.clientName.replace(/"/g, '""')}"`,
      e.totalAmount,
      e.status,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Estimates_Export_${filterYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Estimates exported successfully.');
  };

  const handleCopyClipboard = () => {
    const text = filteredEstimates
      .map(
        (e) =>
          `${e.estimateNumber}\t${e.createdDate}\t${e.validUntil}\t${e.clientName}\tKES ${e.totalAmount.toLocaleString()}\t${e.status}`
      )
      .join('\n');
    navigator.clipboard.writeText(text);
    showToast('Copied estimates data to clipboard.');
  };

  const handleZipEstimate = () => {
    showToast('Generating zipped estimate archive package...');
    setTimeout(() => {
      showToast('Zipped Estimates package (KES-ESTIMATES-2026.zip) downloaded.');
    }, 1200);
  };

  // Status badge style helper
  const getStatusBadge = (status: FinanceEstimate['status']) => {
    switch (status) {
      case 'Draft':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-[#dd4b39] text-white">Draft</span>;
      case 'Sent':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-[#00c0ef] text-white">Sent</span>;
      case 'Expired':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-[#dd4b39] text-white">Expired</span>;
      case 'Declined':
      case 'Rejected':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-[#f39c12] text-white">Declined</span>;
      case 'Accepted':
      case 'Approved':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-[#00a65a] text-white">Accepted</span>;
      case 'Invoiced':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-[#605ca8] text-white">Invoiced</span>;
      default:
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-slate-500 text-white">{status}</span>;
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
          <h1 className="text-2xl font-normal text-slate-700 tracking-tight font-sans">
            Estimates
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
            className={`px-3 py-1.5 rounded text-xs font-semibold text-white flex items-center space-x-1.5 shadow-sm transition-all ${
              isClockedIn ? 'bg-[#00a65a] hover:bg-[#008d4c]' : 'bg-[#00a65a] hover:bg-[#008d4c]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{isClockedIn ? 'Clocked In' : 'Clock In'}</span>
          </button>
        </div>
      </div>

      {/* Top Achievement Metric Banner & 5 Status Cards (Conditional on showQuickStats) */}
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

          {/* 5 KPI Status Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
            {/* Card 1: Draft */}
            <div className="flex flex-col">
              <div className="bg-white border border-slate-200 rounded-t-lg p-4 text-center shadow-xs">
                <div className="text-lg font-bold text-slate-800 font-sans">
                  KES 1,160.00
                </div>
                <div className="text-xs text-slate-500 mt-0.5">Draft</div>
              </div>
              <div className="bg-white border-x border-b border-slate-200 rounded-b-lg p-2.5 shadow-xs">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-purple-700">Draft</span>
                  <span className="text-slate-500">1 / 1</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#00c0ef] h-1.5 rounded-full w-full" />
                </div>
              </div>
            </div>

            {/* Card 2: Sent */}
            <div className="flex flex-col">
              <div className="bg-white border border-slate-200 rounded-t-lg p-4 text-center shadow-xs">
                <div className="text-lg font-bold text-slate-800 font-sans">
                  KES 0.00
                </div>
                <div className="text-xs text-[#00c0ef] font-medium mt-0.5">Sent</div>
              </div>
              <div className="bg-white border-x border-b border-slate-200 rounded-b-lg p-2.5 shadow-xs">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#00c0ef]">Sent</span>
                  <span className="text-slate-500">0 / 1</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#00c0ef] h-1.5 rounded-full w-0" />
                </div>
              </div>
            </div>

            {/* Card 3: Expired */}
            <div className="flex flex-col">
              <div className="bg-white border border-slate-200 rounded-t-lg p-4 text-center shadow-xs">
                <div className="text-lg font-bold text-slate-800 font-sans">
                  KES 1,160.00
                </div>
                <div className="text-xs text-[#dd4b39] font-medium mt-0.5">Expired</div>
              </div>
              <div className="bg-white border-x border-b border-slate-200 rounded-b-lg p-2.5 shadow-xs">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#dd4b39]">Expired</span>
                  <span className="text-slate-500">1 / 1</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-1.5 rounded-full w-full bg-blue-500"
                    style={{
                      backgroundImage:
                        'linear-gradient(45deg,rgba(255,255,255,.25) 25%,transparent 25%,transparent 50%,rgba(255,255,255,.25) 50%,rgba(255,255,255,.25) 75%,transparent 75%,transparent)',
                      backgroundSize: '0.75rem 0.75rem',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Card 4: Declined */}
            <div className="flex flex-col">
              <div className="bg-white border border-slate-200 rounded-t-lg p-4 text-center shadow-xs">
                <div className="text-lg font-bold text-slate-800 font-sans">
                  KES 0.00
                </div>
                <div className="text-xs text-[#f39c12] font-medium mt-0.5">Declined</div>
              </div>
              <div className="bg-white border-x border-b border-slate-200 rounded-b-lg p-2.5 shadow-xs">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#f39c12]">Declined</span>
                  <span className="text-slate-500">0 / 1</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#f39c12] h-1.5 rounded-full w-0" />
                </div>
              </div>
            </div>

            {/* Card 5: Accepted */}
            <div className="flex flex-col">
              <div className="bg-white border border-slate-200 rounded-t-lg p-4 text-center shadow-xs">
                <div className="text-lg font-bold text-slate-800 font-sans">
                  KES 0.00
                </div>
                <div className="text-xs text-[#00a65a] font-medium mt-0.5">Accepted</div>
              </div>
              <div className="bg-white border-x border-b border-slate-200 rounded-b-lg p-2.5 shadow-xs">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#00a65a]">Accepted</span>
                  <span className="text-slate-500">0 / 1</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#00a65a] h-1.5 rounded-full w-0" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action / Filter Sub-Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 py-1">
        <div className="flex flex-wrap items-center gap-2">
          {/* Filter by Year Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowYearDropdown(!showYearDropdown)}
              className="px-3 py-1.5 rounded bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center space-x-1.5 shadow-2xs"
            >
              <Search className="w-3 h-3 text-slate-400" />
              <span>Filter by : {filterYear}</span>
              <ChevronDown className="w-3 h-3 text-slate-500" />
            </button>

            {showYearDropdown && (
              <div className="absolute left-0 top-full mt-1 w-44 bg-white border border-slate-200 rounded shadow-lg z-20 py-1 text-xs text-slate-700">
                {(['2026', '2025', '2024', 'All'] as const).map((yr) => (
                  <button
                    key={yr}
                    onClick={() => {
                      setFilterYear(yr);
                      setShowYearDropdown(false);
                      showToast(`Filtered estimates by year: ${yr}`);
                    }}
                    className={`w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center justify-between ${
                      filterYear === yr ? 'font-bold text-[#00c0ef]' : ''
                    }`}
                  >
                    <span>{yr === 'All' ? 'All Years' : `Year ${yr}`}</span>
                    {filterYear === yr && <Check className="w-3 h-3" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Purple Analytics Chart Button */}
          <button
            onClick={() => setShowChartModal(true)}
            title="View Analytics & Trends"
            className="p-2 rounded bg-[#605ca8] hover:bg-[#504c94] text-white shadow-2xs transition-colors"
          >
            <BarChart2 className="w-3.5 h-3.5" />
          </button>

          {/* Quick Stats Toggle */}
          <button
            onClick={() => setShowQuickStats(!showQuickStats)}
            className="px-3 py-1.5 rounded bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center space-x-1.5 shadow-2xs"
          >
            {showQuickStats ? (
              <>
                <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                <span>Quick Stats Hide Always</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5 text-slate-500" />
                <span>Quick Stats Show Always</span>
              </>
            )}
          </button>

          {/* Green Zip Estimate Button */}
          <button
            onClick={handleZipEstimate}
            className="px-3 py-1.5 rounded bg-[#00a65a] hover:bg-[#008d4c] text-white text-xs font-semibold flex items-center space-x-1 shadow-2xs transition-colors"
          >
            <FolderArchive className="w-3.5 h-3.5" />
            <span>Zip Estimate</span>
          </button>
        </div>
      </div>

      {/* Tabs Bar: All Estimates & Create Estimate */}
      <div className="bg-slate-100 border border-slate-200 rounded-t-lg flex items-center justify-between px-3 pt-2">
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 text-xs font-semibold rounded-t border-t-2 transition-all ${
              activeTab === 'all'
                ? 'bg-white border-t-[#00c0ef] text-slate-800 border-x border-slate-200 shadow-xs'
                : 'border-t-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            All Estimates
          </button>
          <button
            onClick={() => {
              if (onNewEstimate) {
                onNewEstimate();
              } else {
                setActiveTab('create');
              }
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-t border-t-2 transition-all ${
              activeTab === 'create'
                ? 'bg-white border-t-[#00c0ef] text-slate-800 border-x border-slate-200 shadow-xs'
                : 'border-t-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            Create Estimate
          </button>
        </div>

        {/* Filter Drawer Toggle */}
        <button
          onClick={() => setShowFilterDrawer(!showFilterDrawer)}
          title="Filter Results"
          className="p-1.5 rounded border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 shadow-2xs mb-1"
        >
          <Filter className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* If "Create Estimate" Tab is Selected */}
      {activeTab === 'create' ? (
        <div className="bg-white border-x border-b border-slate-200 p-6 rounded-b-lg shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-800">Draft New Legal Fee Estimate</h2>
              <p className="text-xs text-slate-500">Issue proposed scope, phased hours, and capped fee collar for client approval.</p>
            </div>
            <button
              onClick={() => setActiveTab('all')}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center space-x-1"
            >
              <X className="w-4 h-4" />
              <span>Cancel</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Client Name *</label>
              <input
                type="text"
                placeholder="e.g. Muthoni Njoka"
                value={newEstimateData.clientName}
                onChange={(e) => setNewEstimateData({ ...newEstimateData, clientName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded focus:border-[#00c0ef] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Matter / Scope Title *</label>
              <input
                type="text"
                placeholder="e.g. Conveyancing & Title Search Retainer"
                value={newEstimateData.matterTitle}
                onChange={(e) => setNewEstimateData({ ...newEstimateData, matterTitle: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded focus:border-[#00c0ef] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Practice Area</label>
              <select
                value={newEstimateData.practiceArea}
                onChange={(e) => setNewEstimateData({ ...newEstimateData, practiceArea: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded focus:border-[#00c0ef] focus:outline-none bg-white"
              >
                <option value="Commercial Litigation">Commercial Litigation</option>
                <option value="Corporate & M&A">Corporate & M&A</option>
                <option value="Property & Conveyancing">Property & Conveyancing</option>
                <option value="Intellectual Property">Intellectual Property</option>
                <option value="Banking & Project Finance">Banking & Project Finance</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Estimated Hours</label>
              <input
                type="number"
                value={newEstimateData.estimatedHours}
                onChange={(e) => setNewEstimateData({ ...newEstimateData, estimatedHours: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded focus:border-[#00c0ef] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Hourly Rate (KES)</label>
              <input
                type="number"
                value={newEstimateData.hourlyRate}
                onChange={(e) => setNewEstimateData({ ...newEstimateData, hourlyRate: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded focus:border-[#00c0ef] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Estimated Disbursements (KES)</label>
              <input
                type="number"
                value={newEstimateData.estimatedDisbursements}
                onChange={(e) => setNewEstimateData({ ...newEstimateData, estimatedDisbursements: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded focus:border-[#00c0ef] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Valid Until Date</label>
              <input
                type="date"
                value={newEstimateData.validUntil}
                onChange={(e) => setNewEstimateData({ ...newEstimateData, validUntil: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded focus:border-[#00c0ef] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end space-x-2">
            <button
              onClick={() => setActiveTab('all')}
              className="px-4 py-2 border border-slate-300 rounded text-slate-600 text-xs font-semibold hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (!newEstimateData.clientName || !newEstimateData.matterTitle) {
                  showToast('Please fill out Client Name and Matter Title.');
                  return;
                }
                const total = newEstimateData.estimatedHours * newEstimateData.hourlyRate + newEstimateData.estimatedDisbursements;
                const newEst: FinanceEstimate = {
                  id: `est_${Date.now()}`,
                  tenantId: 'ten_vano_law',
                  estimateNumber: `EST-2026-${Math.floor(1000 + Math.random() * 9000)}`,
                  clientName: newEstimateData.clientName,
                  matterTitle: newEstimateData.matterTitle,
                  practiceArea: newEstimateData.practiceArea,
                  createdDate: new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }),
                  validUntil: newEstimateData.validUntil,
                  estimatedHours: newEstimateData.estimatedHours,
                  hourlyRate: newEstimateData.hourlyRate,
                  feeAmount: newEstimateData.estimatedHours * newEstimateData.hourlyRate,
                  estimatedDisbursements: newEstimateData.estimatedDisbursements,
                  totalAmount: total,
                  status: 'Draft',
                  responsibleAttorney: newEstimateData.responsibleAttorney,
                  phases: [{ phaseName: 'Phase 1: Retainer & Filing', hours: newEstimateData.estimatedHours, amount: total }],
                  notes: newEstimateData.notes,
                };
                estimates.unshift(newEst);
                showToast(`Estimate ${newEst.estimateNumber} created successfully.`);
                setActiveTab('all');
              }}
              className="px-4 py-2 bg-[#00a65a] hover:bg-[#008d4c] text-white rounded text-xs font-semibold shadow-sm"
            >
              Save & Issue Estimate
            </button>
          </div>
        </div>
      ) : (
        /* All Estimates Table & Controls */
        <div className="bg-white border-x border-b border-slate-200 rounded-b-lg shadow-xs">
          {/* Table Controls Toolbar */}
          <div className="p-3 border-b border-slate-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Left side actions */}
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Page size dropdown: 10 ▾ */}
              <div className="relative">
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="px-2.5 py-1 text-xs border border-slate-300 rounded bg-white text-slate-700 focus:outline-none focus:border-[#00c0ef] font-medium"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>

              {/* Red Print button */}
              <button
                onClick={() => window.print()}
                title="Print Register"
                className="p-1.5 rounded bg-[#d9534f] hover:bg-[#c9302c] text-white shadow-2xs transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>

              {/* Green Selected button */}
              <button
                onClick={() => {
                  if (selectedEstimateIds.length === 0) {
                    showToast('No rows selected. Check the checkbox on rows to select.');
                  } else {
                    showToast(`${selectedEstimateIds.length} estimate(s) selected.`);
                  }
                }}
                className="px-2.5 py-1 rounded bg-[#00a65a] hover:bg-[#008d4c] text-white text-xs font-semibold flex items-center space-x-1 shadow-2xs transition-colors"
              >
                <Check className="w-3 h-3" />
                <span>selected</span>
              </button>

              {/* Purple Excel export button */}
              <button
                onClick={handleExportCSV}
                title="Export to Excel"
                className="p-1.5 rounded bg-[#605ca8] hover:bg-[#504c94] text-white shadow-2xs transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
              </button>

              {/* Blue CSV button */}
              <button
                onClick={handleExportCSV}
                title="Export CSV"
                className="p-1.5 rounded bg-[#0073b7] hover:bg-[#005a91] text-white shadow-2xs transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
              </button>

              {/* Cyan Copy to Clipboard button */}
              <button
                onClick={handleCopyClipboard}
                title="Copy Table to Clipboard"
                className="p-1.5 rounded bg-[#00c0ef] hover:bg-[#009abf] text-white shadow-2xs transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Right side: Search all columns */}
            <div className="flex items-center space-x-2">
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
                className="px-2.5 py-1 text-xs border border-slate-300 rounded bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00c0ef] w-48 md:w-56"
              />
            </div>
          </div>

          {/* Filter Drawer (if active) */}
          {showFilterDrawer && (
            <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-slate-700">Filter by Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-2 py-1 bg-white border border-slate-300 rounded text-slate-700"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="Draft">Draft</option>
                  <option value="Sent">Sent</option>
                  <option value="Expired">Expired</option>
                  <option value="Declined">Declined</option>
                  <option value="Accepted">Accepted</option>
                </select>
              </div>

              <button
                onClick={() => {
                  setStatusFilter('ALL');
                  setSearchQuery('');
                  showToast('Filters cleared.');
                }}
                className="text-xs text-slate-500 hover:text-slate-800 underline"
              >
                Reset Filters
              </button>
            </div>
          )}

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-bold">
                  <th className="py-2.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={
                        paginatedEstimates.length > 0 &&
                        selectedEstimateIds.length === paginatedEstimates.length
                      }
                      onChange={handleToggleSelectAll}
                      className="rounded border-slate-300 text-[#00c0ef] focus:ring-0 cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700 whitespace-nowrap">Estimate #</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700 whitespace-nowrap">Estimate Date</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700 whitespace-nowrap">Expire Date</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700 whitespace-nowrap">Client Name</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700 whitespace-nowrap">Amount</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700 whitespace-nowrap">Tags</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700 text-center whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white text-slate-700">
                {paginatedEstimates.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      No estimates found matching criteria.
                    </td>
                  </tr>
                ) : (
                  paginatedEstimates.map((est) => {
                    const isSelected = selectedEstimateIds.includes(est.id);
                    const isExpired = est.isExpired || est.status === 'Expired';
                    return (
                      <tr
                        key={est.id}
                        className={`hover:bg-slate-50 transition-colors ${
                          isSelected ? 'bg-cyan-50/40' : ''
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectRow(est.id)}
                            className="rounded border-slate-300 text-[#00c0ef] focus:ring-0 cursor-pointer"
                          />
                        </td>

                        {/* Estimate # */}
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <button
                            onClick={() => onViewEstimate(est)}
                            className="font-semibold text-[#00c0ef] hover:underline cursor-pointer"
                          >
                            {est.estimateNumber}
                          </button>
                        </td>

                        {/* Estimate Date */}
                        <td className="py-2.5 px-3 whitespace-nowrap text-slate-600">
                          {est.createdDate}
                        </td>

                        {/* Expire Date */}
                        <td className="py-2.5 px-3 whitespace-nowrap text-slate-600">
                          <span>{est.validUntil}</span>
                          {isExpired && (
                            <span className="ml-2 px-1.5 py-0.5 text-[10px] font-bold rounded bg-[#dd4b39] text-white">
                              Expired
                            </span>
                          )}
                        </td>

                        {/* Client Name */}
                        <td className="py-2.5 px-3 font-medium text-slate-800 whitespace-nowrap">
                          {est.clientName}
                        </td>

                        {/* Amount */}
                        <td className="py-2.5 px-3 font-semibold text-slate-800 whitespace-nowrap">
                          KES {est.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>

                        {/* Status */}
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {getStatusBadge(est.status)}
                        </td>

                        {/* Tags */}
                        <td className="py-2.5 px-3 text-slate-400 whitespace-nowrap">
                          {est.tags && est.tags.length > 0 ? (
                            est.tags.map((t) => (
                              <span key={t} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] mr-1">
                                {t}
                              </span>
                            ))
                          ) : (
                            <span>-</span>
                          )}
                        </td>

                        {/* Action Buttons: Purple Copy, Blue Edit, Red Trash, White Dropdown */}
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          <div className="inline-flex items-center space-x-1">
                            {/* Purple copy/view button */}
                            <button
                              onClick={() => {
                                onViewEstimate(est);
                                showToast(`Previewing estimate ${est.estimateNumber}`);
                              }}
                              title="View/Copy Estimate"
                              className="p-1 rounded bg-[#605ca8] hover:bg-[#504c94] text-white shadow-2xs"
                            >
                              <Copy className="w-3 h-3" />
                            </button>

                            {/* Blue edit button */}
                            <button
                              onClick={() => {
                                onViewEstimate(est);
                                showToast(`Editing estimate ${est.estimateNumber}`);
                              }}
                              title="Edit Estimate"
                              className="p-1 rounded bg-[#0073b7] hover:bg-[#005a91] text-white shadow-2xs"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>

                            {/* Red trash button */}
                            <button
                              onClick={() => {
                                if (onDeleteEstimate) {
                                  onDeleteEstimate(est.id);
                                }
                                showToast(`Estimate ${est.estimateNumber} deleted.`);
                              }}
                              title="Delete Estimate"
                              className="p-1 rounded bg-[#d9534f] hover:bg-[#c9302c] text-white shadow-2xs"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>

                            {/* Dropdown Menu Toggle */}
                            <div className="relative">
                              <button
                                onClick={() =>
                                  setActiveActionMenuId(activeActionMenuId === est.id ? null : est.id)
                                }
                                className="px-1.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 text-xs shadow-2xs"
                              >
                                <ChevronDown className="w-3 h-3" />
                              </button>

                              {activeActionMenuId === est.id && (
                                <div className="absolute right-0 top-full mt-1 w-44 bg-white border border-slate-200 rounded shadow-xl z-30 py-1 text-left text-xs text-slate-700">
                                  <button
                                    onClick={() => {
                                      onViewEstimate(est);
                                      setActiveActionMenuId(null);
                                    }}
                                    className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-2"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-slate-500" />
                                    <span>View Estimate</span>
                                  </button>

                                  <button
                                    onClick={() => {
                                      onConvertToInvoice(est);
                                      setActiveActionMenuId(null);
                                      showToast(`Estimate ${est.estimateNumber} converted to Invoice.`);
                                    }}
                                    className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center space-x-2 text-cyan-600 font-medium"
                                  >
                                    <ArrowRight className="w-3.5 h-3.5" />
                                    <span>Convert to Invoice</span>
                                  </button>

                                  <div className="border-t border-slate-100 my-1" />
                                  <div className="px-3 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                                    Change Status
                                  </div>

                                  <button
                                    onClick={() => {
                                      onUpdateStatus(est.id, 'Draft');
                                      setActiveActionMenuId(null);
                                      showToast('Status changed to Draft');
                                    }}
                                    className="w-full text-left px-3 py-1 hover:bg-slate-100 flex items-center space-x-2 text-xs"
                                  >
                                    <span className="w-2 h-2 rounded-full bg-[#dd4b39]" />
                                    <span>Mark as Draft</span>
                                  </button>

                                  <button
                                    onClick={() => {
                                      onUpdateStatus(est.id, 'Sent');
                                      setActiveActionMenuId(null);
                                      showToast('Status changed to Sent');
                                    }}
                                    className="w-full text-left px-3 py-1 hover:bg-slate-100 flex items-center space-x-2 text-xs"
                                  >
                                    <span className="w-2 h-2 rounded-full bg-[#00c0ef]" />
                                    <span>Mark as Sent</span>
                                  </button>

                                  <button
                                    onClick={() => {
                                      onUpdateStatus(est.id, 'Accepted');
                                      setActiveActionMenuId(null);
                                      showToast('Status changed to Accepted');
                                    }}
                                    className="w-full text-left px-3 py-1 hover:bg-slate-100 flex items-center space-x-2 text-xs"
                                  >
                                    <span className="w-2 h-2 rounded-full bg-[#00a65a]" />
                                    <span>Mark as Accepted</span>
                                  </button>

                                  <button
                                    onClick={() => {
                                      onUpdateStatus(est.id, 'Expired');
                                      setActiveActionMenuId(null);
                                      showToast('Status changed to Expired');
                                    }}
                                    className="w-full text-left px-3 py-1 hover:bg-slate-100 flex items-center space-x-2 text-xs"
                                  >
                                    <span className="w-2 h-2 rounded-full bg-[#dd4b39]" />
                                    <span>Mark as Expired</span>
                                  </button>

                                  <button
                                    onClick={() => {
                                      onUpdateStatus(est.id, 'Declined');
                                      setActiveActionMenuId(null);
                                      showToast('Status changed to Declined');
                                    }}
                                    className="w-full text-left px-3 py-1 hover:bg-slate-100 flex items-center space-x-2 text-xs"
                                  >
                                    <span className="w-2 h-2 rounded-full bg-[#f39c12]" />
                                    <span>Mark as Declined</span>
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

          {/* Table Footer: Showing X to Y of Z Entries & Pagination */}
          <div className="p-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            <div>
              Showing {totalEntries === 0 ? 0 : startIndex + 1} to{' '}
              {Math.min(startIndex + pageSize, totalEntries)} of {totalEntries} Entries
            </div>

            <div className="flex items-center">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 border border-slate-300 rounded-l bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed text-slate-600"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx + 1}
                  onClick={() => setCurrentPage(idx + 1)}
                  className={`px-3 py-1 border-t border-b border-r ${
                    currentPage === idx + 1
                      ? 'bg-[#337ab7] text-white font-bold border-[#337ab7]'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 border-t border-b border-r border-slate-300 rounded-r bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed text-slate-600"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Cyan Chat Support Bubble (Exact as in Screenshot 412) */}
      <button
        onClick={() => showToast('LawFirmHub Pro Live Support Assistant connected.')}
        title="Live Support & Help Desk"
        className="fixed bottom-6 right-6 z-40 w-12 h-12 rounded-full bg-[#00c0ef] text-white shadow-xl flex items-center justify-center cursor-pointer hover:bg-[#009abf] hover:scale-105 transition-transform"
      >
        <MessageSquare className="w-6 h-6 fill-current" />
      </button>

      {/* Analytics Modal (Purple Chart Trigger) */}
      {showChartModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-xl w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center space-x-2 text-[#605ca8]">
                <BarChart2 className="w-5 h-5" />
                <h3 className="text-base font-bold text-slate-800">Estimates Analytics & Performance</h3>
              </div>
              <button
                onClick={() => setShowChartModal(false)}
                className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-600">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-slate-50 rounded border border-slate-200">
                  <div className="text-xl font-bold text-[#dd4b39]">KES 1,160.00</div>
                  <div className="text-[11px] text-slate-500 mt-1">Draft Value</div>
                </div>
                <div className="p-3 bg-slate-50 rounded border border-slate-200">
                  <div className="text-xl font-bold text-[#00c0ef]">KES 0.00</div>
                  <div className="text-[11px] text-slate-500 mt-1">Sent Value</div>
                </div>
                <div className="p-3 bg-slate-50 rounded border border-slate-200">
                  <div className="text-xl font-bold text-[#00a65a]">0%</div>
                  <div className="text-[11px] text-slate-500 mt-1">Acceptance Rate</div>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded border border-slate-200">
                <div className="font-semibold text-slate-700 mb-2">Weekly Activity Velocity (September 2026)</div>
                <div className="flex items-end space-x-2 h-20 pt-2 border-b border-slate-200">
                  {['14', '15', '16', '17', '18', '19', '20', '21'].map((d, i) => (
                    <div key={d} className="flex-1 flex flex-col items-center">
                      <div
                        className="w-full bg-[#00c0ef]/80 rounded-t transition-all hover:bg-[#00c0ef]"
                        style={{ height: `${i === 7 ? '30%' : '10%'}` }}
                      />
                      <span className="text-[10px] text-slate-500 font-mono mt-1">{d}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowChartModal(false)}
                className="px-4 py-2 bg-[#605ca8] text-white text-xs font-semibold rounded hover:bg-[#504c94]"
              >
                Close Analytics
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
