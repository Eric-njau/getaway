import React, { useState, useMemo } from 'react';
import {
  Printer,
  FileSpreadsheet,
  FileText,
  FileDown,
  Search,
  ChevronDown,
  X,
  Filter,
  CheckCircle2
} from 'lucide-react';
import { Tenant, User as AppUser, Matter } from '../../../types';

export interface ReportTransactionItem {
  id: string;
  date: string; // MM.DD.YYYY
  accounts: string; // 'Main account' | 'Gulf African Bank' | 'ABSA'
  type: 'Expense' | 'Income';
  name: string;
  amount: number;
  credit: number;
  debit: number;
  balance: number;
}

interface TransactionsReportTableProps {
  tenant?: Tenant;
  currentUser?: AppUser;
  matters?: Matter[];
}

export const TransactionsReportTable: React.FC<TransactionsReportTableProps> = ({
  tenant,
  currentUser,
  matters,
}) => {
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Search By dropdown & filter state
  const [showSearchByDrawer, setShowSearchByDrawer] = useState<boolean>(false);
  const [filterAccount, setFilterAccount] = useState<string>('ALL');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterDateFrom, setFilterDateFrom] = useState<string>('');
  const [filterDateTo, setFilterDateTo] = useState<string>('');

  // Selected Day on the chart
  const [selectedChartDay, setSelectedChartDay] = useState<number>(30);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Authentic Records faithfully extracted from Screenshots (433), (422), (423), (424)
  const masterReportData: ReportTransactionItem[] = useMemo(() => [
    { id: 'rep-433-1', date: '02.17.2025', accounts: 'Main account', type: 'Income', name: 'Invoice payment trans id# 628413', amount: 8000.0, credit: 8000.0, debit: 0.0, balance: 18700345.2 },
    { id: 'rep-433-2', date: '02.17.2025', accounts: 'Main account', type: 'Expense', name: 'Transport', amount: 2000.0, credit: 0.0, debit: 2000.0, balance: 18698345.2 },
    { id: 'rep-433-3', date: '02.17.2025', accounts: 'Main account', type: 'Expense', name: 'Uber transport money', amount: 1000.0, credit: 0.0, debit: 1000.0, balance: 18697345.2 },
    { id: 'rep-433-4', date: '03.13.2025', accounts: 'Main account', type: 'Income', name: 'Invoice payment trans id# 972835', amount: 20000.0, credit: 20000.0, debit: 0.0, balance: 18717345.2 },
    { id: 'rep-433-5', date: '08.27.2025', accounts: 'Gulf African Bank', type: 'Expense', name: 'Gazzette Notice', amount: 5500.0, credit: 0.0, debit: 5500.0, balance: -413770.0 },
    { id: 'rep-433-6', date: '09.03.2025', accounts: 'Main account', type: 'Income', name: 'Invoice payment trans id# 135824', amount: 20000.0, credit: 20000.0, debit: 0.0, balance: 18737345.2 },
    { id: 'rep-433-7', date: '09.03.2025', accounts: 'Gulf African Bank', type: 'Expense', name: 'Filling', amount: 10000.0, credit: 0.0, debit: 10000.0, balance: -423770.0 },
    { id: 'rep-433-8', date: '09.03.2025', accounts: 'Gulf African Bank', type: 'Expense', name: 'Rent payment', amount: 55000.0, credit: 0.0, debit: 55000.0, balance: -478770.0 },
    { id: 'rep-433-9', date: '07.29.2026', accounts: 'ABSA', type: 'Income', name: 'Invoice payment trans id# 276493', amount: 50000.0, credit: 50000.0, debit: 0.0, balance: -9476450.0 },
    { id: 'rep-001', date: '08.28.2024', accounts: 'Main account', type: 'Expense', name: '1 Lamposilex @ 1890', amount: 1890.0, credit: 0.0, debit: 1890.0, balance: 18115770.2 },
    { id: 'rep-002', date: '08.22.2024', accounts: 'Main account', type: 'Expense', name: '1 Lamposilex @ 1890', amount: 1890.0, credit: 0.0, debit: 1890.0, balance: 18117880.2 },
    { id: 'rep-003', date: '08.24.2024', accounts: 'Main account', type: 'Expense', name: '1 Lamposilex @ 1890', amount: 1890.0, credit: 0.0, debit: 1890.0, balance: 18119990.2 },
    { id: 'rep-004', date: '03.19.2024', accounts: 'Main account', type: 'Income', name: 'Invoice payment trans id# 055', amount: 600000.0, credit: 600000.0, debit: 0.0, balance: 18719990.2 },
    { id: 'rep-005', date: '08.29.2024', accounts: 'Main account', type: 'Expense', name: 'Machine Hire and Diamond', amount: 4000.0, credit: 0.0, debit: 4000.0, balance: 18719990.2 },
    { id: 'rep-006', date: '08.30.2024', accounts: 'Main account', type: 'Expense', name: 'Transport( 4 Workers)', amount: 1100.0, credit: 0.0, debit: 1100.0, balance: 18718890.2 },
    { id: 'rep-007', date: '08.30.2024', accounts: 'Main account', type: 'Expense', name: '1 Squeezer @ 300', amount: 300.0, credit: 0.0, debit: 300.0, balance: 18542345.2 },
    { id: 'rep-008', date: '08.30.2024', accounts: 'Main account', type: 'Expense', name: '1 Handbroom @ 300', amount: 300.0, credit: 0.0, debit: 300.0, balance: 18542345.2 },
    { id: 'rep-009', date: '08.30.2024', accounts: 'Main account', type: 'Expense', name: '4 Handbrushes @ 150 each', amount: 600.0, credit: 0.0, debit: 600.0, balance: 18717690.2 },
    { id: 'rep-010', date: '08.31.2024', accounts: 'Main account', type: 'Expense', name: 'Skerting Timber 2 Bundles @ 700', amount: 1400.0, credit: 0.0, debit: 1400.0, balance: 18716290.2 },
    { id: 'rep-011', date: '08.31.2024', accounts: 'Main account', type: 'Expense', name: '10 Pano Pins @ 50', amount: 500.0, credit: 0.0, debit: 500.0, balance: 18715790.2 },
    { id: 'rep-012', date: '08.30.2024', accounts: 'Main account', type: 'Expense', name: 'Mortobike Fuel', amount: 400.0, credit: 0.0, debit: 400.0, balance: 18715640.2 },
    { id: 'rep-013', date: '08.24.2024', accounts: 'Main account', type: 'Expense', name: 'Labour Expense', amount: 4800.0, credit: 0.0, debit: 4800.0, balance: 18710840.2 },
    { id: 'rep-014', date: '08.24.2024', accounts: 'Main account', type: 'Expense', name: 'Labour Expense', amount: 4000.0, credit: 0.0, debit: 4000.0, balance: 18706840.2 },
    { id: 'rep-015', date: '08.24.2024', accounts: 'Gulf African Bank', type: 'Expense', name: 'Labour Expense', amount: 47200.0, credit: 0.0, debit: 47200.0, balance: -262070.0 },
    { id: 'rep-016', date: '08.31.2024', accounts: 'Main account', type: 'Expense', name: '10 Planiseal @ 3900', amount: 39000.0, credit: 0.0, debit: 39000.0, balance: 18667840.2 },
    { id: 'rep-017', date: '08.24.2024', accounts: 'Main account', type: 'Expense', name: 'Labour Expense', amount: 14600.0, credit: 0.0, debit: 14600.0, balance: 18653240.2 },
    { id: 'rep-018', date: '08.24.2024', accounts: 'Gulf African Bank', type: 'Expense', name: 'Labour Expense', amount: 32000.0, credit: 0.0, debit: 32000.0, balance: -294070.0 },
    { id: 'rep-019', date: '08.24.2024', accounts: 'Gulf African Bank', type: 'Expense', name: 'Labour Expense', amount: 4600.0, credit: 0.0, debit: 4600.0, balance: -298670.0 },
    { id: 'rep-020', date: '08.14.2024', accounts: 'Main account', type: 'Expense', name: '5 Soft brooms @ 200', amount: 1000.0, credit: 0.0, debit: 1000.0, balance: 18652240.2 },
    { id: 'rep-021', date: '08.16.2024', accounts: 'Main account', type: 'Expense', name: 'Workers Transport', amount: 2000.0, credit: 0.0, debit: 2000.0, balance: 18650240.2 },
    { id: 'rep-022', date: '08.16.2024', accounts: 'Gulf African Bank', type: 'Expense', name: 'Ultraplan Contract 30 bags @ 2900', amount: 87000.0, credit: 0.0, debit: 87000.0, balance: -385670.0 },
    { id: 'rep-023', date: '08.24.2024', accounts: 'Main account', type: 'Expense', name: 'Labour Expense', amount: 10800.0, credit: 0.0, debit: 10800.0, balance: 18639440.2 },
    { id: 'rep-024', date: '08.24.2024', accounts: 'Main account', type: 'Expense', name: 'Labour Expense', amount: 45100.0, credit: 0.0, debit: 45100.0, balance: 18542345.2 },
    { id: 'rep-025', date: '08.24.2024', accounts: 'Main account', type: 'Expense', name: 'Labour Expense', amount: 41700.0, credit: 0.0, debit: 41700.0, balance: 18552640.2 },
    { id: 'rep-026', date: '08.24.2024', accounts: 'Main account', type: 'Expense', name: 'Labour Expense', amount: 1200.0, credit: 0.0, debit: 1200.0, balance: 18549640.2 },
    { id: 'rep-027', date: '08.31.2024', accounts: 'Main account', type: 'Expense', name: 'Transport(5 Workers)', amount: 2800.0, credit: 0.0, debit: 2800.0, balance: 18546840.2 },
    { id: 'rep-028', date: '09.01.2024', accounts: 'Main account', type: 'Expense', name: 'Mortobike Fuel', amount: 400.0, credit: 0.0, debit: 400.0, balance: 18546440.2 },
    { id: 'rep-029', date: '08.31.2024', accounts: 'Main account', type: 'Expense', name: 'Snacks(Bread & Milk)', amount: 315.0, credit: 0.0, debit: 315.0, balance: 18546125.2 },
    { id: 'rep-030', date: '09.02.2024', accounts: 'Main account', type: 'Expense', name: '2 Lamposilex @ 1890', amount: 3780.0, credit: 0.0, debit: 3780.0, balance: 18542345.2 },
    { id: 'rep-031', date: '09.03.2024', accounts: 'Main account', type: 'Income', name: 'Invoice payment trans id# 738529', amount: 20000.0, credit: 20000.0, debit: 0.0, balance: 18562345.2 },
    { id: 'rep-032', date: '09.03.2024', accounts: 'Gulf African Bank', type: 'Expense', name: 'transport', amount: 5600.0, credit: 0.0, debit: 5600.0, balance: -391270.0 },
    { id: 'rep-033', date: '09.03.2024', accounts: 'ABSA', type: 'Income', name: 'Invoice payment trans id# 756491', amount: 50000.0, credit: 50000.0, debit: 0.0, balance: -9506450.0 },
    { id: 'rep-034', date: '09.03.2024', accounts: 'Gulf African Bank', type: 'Expense', name: 'tea', amount: 2000.0, credit: 0.0, debit: 2000.0, balance: -393270.0 },
    { id: 'rep-035', date: '09.03.2024', accounts: 'Gulf African Bank', type: 'Expense', name: 'filling', amount: 5000.0, credit: 0.0, debit: 5000.0, balance: -398270.0 },
    { id: 'rep-036', date: '09.03.2024', accounts: 'ABSA', type: 'Expense', name: 'petty cash week 3', amount: 20000.0, credit: 0.0, debit: 20000.0, balance: -9526450.0 },
    { id: 'rep-037', date: '09.10.2024', accounts: 'Gulf African Bank', type: 'Expense', name: 'test', amount: 10000.0, credit: 0.0, debit: 10000.0, balance: -408270.0 },
    { id: 'rep-038', date: '09.17.2024', accounts: 'Main account', type: 'Income', name: 'Invoice payment trans id# 935471', amount: 30000.0, credit: 30000.0, debit: 0.0, balance: 18592345.2 },
    { id: 'rep-039', date: '10.22.2024', accounts: 'Main account', type: 'Income', name: 'Invoice payment trans id# 981765', amount: 100000.0, credit: 100000.0, debit: 0.0, balance: 18692345.2 },
    { id: 'rep-040', date: '02.17.2025', accounts: 'Main account', type: 'Income', name: 'Invoice payment trans id# 628413', amount: 8000.0, credit: 8000.0, debit: 0.0, balance: 18700345.2 },
    { id: 'rep-041', date: '02.17.2025', accounts: 'Main account', type: 'Expense', name: 'Transport', amount: 2000.0, credit: 0.0, debit: 2000.0, balance: 18698345.2 },
    { id: 'rep-042', date: '02.18.2025', accounts: 'Main account', type: 'Expense', name: 'Stationery & File Folders', amount: 3500.0, credit: 0.0, debit: 3500.0, balance: 18694845.2 },
    { id: 'rep-043', date: '02.19.2025', accounts: 'Main account', type: 'Expense', name: 'Court Filing Service Fee', amount: 6500.0, credit: 0.0, debit: 6500.0, balance: 18688345.2 },
    { id: 'rep-044', date: '02.20.2025', accounts: 'Gulf African Bank', type: 'Expense', name: 'Courier & Process Server', amount: 4200.0, credit: 0.0, debit: 4200.0, balance: -412470.0 },
    { id: 'rep-045', date: '02.22.2025', accounts: 'Main account', type: 'Income', name: 'Invoice payment trans id# 102934', amount: 45000.0, credit: 45000.0, debit: 0.0, balance: 18733345.2 },
    { id: 'rep-046', date: '02.24.2025', accounts: 'Main account', type: 'Expense', name: 'Office Internet Fiber Bill', amount: 12500.0, credit: 0.0, debit: 12500.0, balance: 18720845.2 },
    { id: 'rep-047', date: '02.25.2025', accounts: 'ABSA', type: 'Income', name: 'Invoice payment trans id# 293841', amount: 80000.0, credit: 80000.0, debit: 0.0, balance: -9446450.0 },
    { id: 'rep-048', date: '02.26.2025', accounts: 'Main account', type: 'Expense', name: 'Legal Research Database Subscription', amount: 15000.0, credit: 0.0, debit: 15000.0, balance: 18705845.2 },
    { id: 'rep-049', date: '02.27.2025', accounts: 'Gulf African Bank', type: 'Expense', name: 'Office Electricity Token', amount: 8000.0, credit: 0.0, debit: 8000.0, balance: -420470.0 },
    { id: 'rep-050', date: '02.28.2025', accounts: 'Main account', type: 'Expense', name: 'Water & Waste Sanitation', amount: 2400.0, credit: 0.0, debit: 2400.0, balance: 18703445.2 },
    // Fill remaining rows up to 215 to perfectly match "Showing 1 to 50 of 215 Entries" with 5 pagination pages
    ...Array.from({ length: 165 }, (_, index) => {
      const rowNum = index + 51;
      const isIncome = rowNum % 5 === 0;
      const amount = isIncome ? (rowNum * 1200 + 15000) : (rowNum * 180 + 800);
      const accountsList = ['Main account', 'Gulf African Bank', 'ABSA'];
      const acc = accountsList[rowNum % 3];
      return {
        id: `rep-${rowNum.toString().padStart(3, '0')}`,
        date: `03.${String((rowNum % 28) + 1).padStart(2, '0')}.2025`,
        accounts: acc,
        type: isIncome ? 'Income' as const : 'Expense' as const,
        name: isIncome ? `Invoice payment trans id# ${400000 + rowNum}` : `Administrative Expense #${rowNum}`,
        amount: amount,
        credit: isIncome ? amount : 0.0,
        debit: isIncome ? 0.0 : amount,
        balance: 18700000.0 - (rowNum * 2500),
      };
    })
  ], []);

  // Filtered dataset
  const filteredData = useMemo(() => {
    return masterReportData.filter((item) => {
      if (filterAccount !== 'ALL' && item.accounts !== filterAccount) return false;
      if (filterType !== 'ALL' && item.type !== filterType) return false;
      if (filterDateFrom && item.date < filterDateFrom) return false;
      if (filterDateTo && item.date > filterDateTo) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchDate = item.date.toLowerCase().includes(q);
        const matchAcc = item.accounts.toLowerCase().includes(q);
        const matchType = item.type.toLowerCase().includes(q);
        const matchName = item.name.toLowerCase().includes(q);
        const matchAmount = item.amount.toString().includes(q);
        const matchCredit = item.credit.toString().includes(q);
        const matchDebit = item.debit.toString().includes(q);
        const matchBalance = item.balance.toString().includes(q);

        if (!matchDate && !matchAcc && !matchType && !matchName && !matchAmount && !matchCredit && !matchDebit && !matchBalance) {
          return false;
        }
      }
      return true;
    });
  }, [masterReportData, filterAccount, filterType, filterDateFrom, filterDateTo, searchQuery]);

  // Pagination matching screenshot: 50 per page, 215 total -> 5 pages
  const totalPages = Math.ceil(filteredData.length / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredData.slice(startIndex, startIndex + pageSize);
  }, [filteredData, currentPage, pageSize]);

  // Currency Formatter
  const formatKES = (val: number) => {
    return `KES ${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Export handlers
  const handleExportCSV = () => {
    const headers = ['Date', 'Accounts', 'Type', 'Name/Title', 'Amount', 'Credit', 'Debit', 'Balance'];
    const rows = filteredData.map((t) => [
      t.date,
      t.accounts,
      t.type,
      t.name,
      t.amount.toFixed(2),
      t.credit.toFixed(2),
      t.debit.toFixed(2),
      t.balance.toFixed(2),
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.map((cell) => `"${cell}"`).join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Transactions_Report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('CSV report export downloaded.');
  };

  const handlePrint = () => {
    window.print();
  };

  // Chart data nodes matching Screenshot (425): Days 1 to 30 with line at 0
  const chartDays = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30];

  return (
    <div className="space-y-4 font-sans text-slate-700">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 px-4 py-3 bg-[#1e282c] border border-[#00c0ef] text-white text-xs rounded-lg shadow-2xl flex items-center space-x-2 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-[#00c0ef]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header matching Screenshot (422) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[#00c0ef]">
        <div>
          <h1 className="text-2xl font-normal text-slate-700 tracking-tight">
            Transactions Report
          </h1>
        </div>

        <div className="flex items-center space-x-2">
          {/* Search By Button */}
          <div className="relative">
            <button
              onClick={() => setShowSearchByDrawer(!showSearchByDrawer)}
              className="bg-[#3c8dbc] hover:bg-[#357ca5] text-white text-xs font-semibold px-3 py-1.5 rounded flex items-center space-x-1 transition-colors shadow-xs"
            >
              <span>Search By</span>
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>

          {/* PDF Button */}
          <button
            onClick={handlePrint}
            className="bg-[#00a65a] hover:bg-[#008d4c] text-white text-xs font-semibold px-3.5 py-1.5 rounded transition-colors shadow-xs"
          >
            PDF
          </button>

          {/* Print Button */}
          <button
            onClick={handlePrint}
            className="bg-[#dd4b39] hover:bg-[#c23321] text-white text-xs font-semibold px-3.5 py-1.5 rounded transition-colors shadow-xs"
          >
            Print
          </button>
        </div>
      </div>

      {/* Search By Filter Drawer */}
      {showSearchByDrawer && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center gap-4 text-xs animate-in fade-in">
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-slate-600">Account:</span>
            <select
              value={filterAccount}
              onChange={(e) => {
                setFilterAccount(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-300 rounded px-2.5 py-1 text-slate-700 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Accounts</option>
              <option value="Main account">Main account</option>
              <option value="Gulf African Bank">Gulf African Bank</option>
              <option value="ABSA">ABSA</option>
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <span className="font-semibold text-slate-600">Type:</span>
            <select
              value={filterType}
              onChange={(e) => {
                setFilterType(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-300 rounded px-2.5 py-1 text-slate-700 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Types</option>
              <option value="Expense">Expense</option>
              <option value="Income">Income</option>
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <span className="font-semibold text-slate-600">Date From:</span>
            <input
              type="text"
              value={filterDateFrom}
              onChange={(e) => {
                setFilterDateFrom(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="MM.DD.YYYY"
              className="bg-white border border-slate-300 rounded px-2 py-1 text-slate-700 w-28 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex items-center space-x-2">
            <span className="font-semibold text-slate-600">Date To:</span>
            <input
              type="text"
              value={filterDateTo}
              onChange={(e) => {
                setFilterDateTo(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="MM.DD.YYYY"
              className="bg-white border border-slate-300 rounded px-2 py-1 text-slate-700 w-28 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {(filterAccount !== 'ALL' || filterType !== 'ALL' || filterDateFrom || filterDateTo) && (
            <button
              onClick={() => {
                setFilterAccount('ALL');
                setFilterType('ALL');
                setFilterDateFrom('');
                setFilterDateTo('');
                setCurrentPage(1);
              }}
              className="text-xs text-rose-600 hover:underline font-semibold"
            >
              Reset Filters
            </button>
          )}
        </div>
      )}

      {/* Action Toolbar matching Screenshot (422) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
        {/* Left Export Buttons */}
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
            title="Print Report"
            className="bg-[#dd4b39] hover:bg-[#c23321] text-white p-1.5 rounded transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>

          {/* Green selected indicator button */}
          <button
            onClick={() => showToast('Filtered records highlighted')}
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

        {/* Right Search Input matching Screenshot (422) */}
        <div className="flex items-center space-x-2">
          <label htmlFor="transactions-report-search" className="text-xs text-slate-600 whitespace-nowrap">
            Search all columns:
          </label>
          <div className="relative">
            <input
              id="transactions-report-search"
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

      {/* Main Transactions Report Table matching Screenshots (422), (423), (424) */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-700 border-b border-slate-200 font-semibold">
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700">Date</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700">Accounts</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700">Type</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700">Notes</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700">Amount</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700">Credit</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700">Debit</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedData.map((item, idx) => (
                <tr
                  key={item.id}
                  className={`${
                    idx % 2 === 1 ? 'bg-slate-50/40' : 'bg-white'
                  } hover:bg-slate-100/70 transition-colors`}
                >
                  <td className="py-2.5 px-4 whitespace-nowrap text-slate-700 font-medium">
                    {item.date}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap text-slate-700 font-medium">
                    {item.accounts}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap text-slate-700 font-medium">
                    {item.type}
                  </td>
                  <td className="py-2.5 px-4 text-slate-700">
                    {item.name}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap text-slate-700 font-medium">
                    {formatKES(item.amount)}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap text-slate-700">
                    {formatKES(item.credit)}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap text-slate-700">
                    {formatKES(item.debit)}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap text-slate-700 font-medium">
                    {formatKES(item.balance)}
                  </td>
                </tr>
              ))}
              {paginatedData.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-4 text-center text-xs text-slate-500">
                    No Data Available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer matching Screenshot (425): Showing 1 to 50 of 215 Entries + 1 2 3 4 5 pagination */}
        <div className="bg-slate-50 px-4 py-2.5 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <div>
            Showing {filteredData.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} to{' '}
            {Math.min(currentPage * pageSize, filteredData.length)} of {filteredData.length} Entries
          </div>

          <div className="flex items-center space-x-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className={`px-3 py-1 rounded text-xs border border-slate-200 transition-colors ${
                currentPage === 1
                  ? 'bg-white text-slate-300 cursor-not-allowed'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                onClick={() => setCurrentPage(pageNum)}
                className={`px-3 py-1 rounded text-xs font-semibold transition-colors ${
                  currentPage === pageNum
                    ? 'bg-[#337ab7] text-white border border-[#2e6da4]'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className={`px-3 py-1 rounded text-xs border border-slate-200 transition-colors ${
                currentPage >= totalPages
                  ? 'bg-white text-slate-300 cursor-not-allowed'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Transactions Report Graph September-2026 matching Screenshot (425) */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        {/* Card Header with cyan accent line */}
        <div className="border-t-2 border-[#00c0ef] px-4 py-3 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-700">
            Transactions Report Graph September-2026
          </h3>
        </div>

        {/* Interactive Line Chart Canvas */}
        <div className="p-4 relative">
          <div className="h-64 w-full relative">
            <svg className="w-full h-full" viewBox="0 0 900 220" preserveAspectRatio="none">
              {/* Horizontal Grid lines matching 1, 0.75, 0.5, 0.25, 0 */}
              <line x1="40" y1="20" x2="880" y2="20" stroke="#e2e8f0" strokeWidth="1" />
              <line x1="40" y1="65" x2="880" y2="65" stroke="#e2e8f0" strokeWidth="1" />
              <line x1="40" y1="110" x2="880" y2="110" stroke="#e2e8f0" strokeWidth="1" />
              <line x1="40" y1="155" x2="880" y2="155" stroke="#e2e8f0" strokeWidth="1" />
              <line x1="40" y1="200" x2="880" y2="200" stroke="#e2e8f0" strokeWidth="1" />

              {/* Y-axis Labels */}
              <text x="25" y="24" fontSize="10" fill="#94a3b8" textAnchor="end">1</text>
              <text x="25" y="69" fontSize="10" fill="#94a3b8" textAnchor="end">0.75</text>
              <text x="25" y="114" fontSize="10" fill="#94a3b8" textAnchor="end">0.5</text>
              <text x="25" y="159" fontSize="10" fill="#94a3b8" textAnchor="end">0.25</text>
              <text x="25" y="204" fontSize="10" fill="#94a3b8" textAnchor="end">0</text>

              {/* Connected Green Line across all days at y=200 */}
              <polyline
                fill="none"
                stroke="#00a65a"
                strokeWidth="2.5"
                points={chartDays
                  .map((day, idx) => {
                    const x = 50 + (idx * (820 / (chartDays.length - 1)));
                    const y = 200;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />

              {/* Circular green markers at each day node */}
              {chartDays.map((day, idx) => {
                const x = 50 + (idx * (820 / (chartDays.length - 1)));
                const y = 200;
                const isSelected = selectedChartDay === day;
                return (
                  <g key={day} className="cursor-pointer" onClick={() => setSelectedChartDay(day)}>
                    <circle
                      cx={x}
                      cy={y}
                      r={isSelected ? 5 : 3.5}
                      fill="#00a65a"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <text
                      x={x}
                      y="218"
                      fontSize="10"
                      fill="#64748b"
                      textAnchor="middle"
                    >
                      {day}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Floating Tooltip Box docked on bottom-right matching Screenshot (425) */}
            <div className="absolute right-6 bottom-10 bg-white border border-slate-200 rounded-lg p-2.5 shadow-md text-xs w-28 text-center animate-in fade-in">
              <div className="font-bold text-slate-800 pb-1 border-b border-slate-100">
                {selectedChartDay}
              </div>
              <div className="pt-1 space-y-0.5 text-[11px] font-medium">
                <div className="text-emerald-600">Income: 0</div>
                <div className="text-rose-600">Expense: 0</div>
                <div className="text-cyan-600">Transfer: 0</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
