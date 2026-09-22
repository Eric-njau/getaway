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
  CheckCircle2,
  LogIn,
  Plus
} from 'lucide-react';
import { Tenant, User as AppUser, Matter } from '../../../types';

export interface JournalTransactionItem {
  id: string;
  date: string; // MM.DD.YYYY
  accounts: string; // 'Main account' | 'Gulf African Bank' | 'ABSA'
  type: 'Income' | 'Expense';
  notes: string;
  amount: number;
  credit: number;
  debit: number;
  balance: number;
}

interface JournalsTableProps {
  tenant?: Tenant;
  currentUser?: AppUser;
  matters?: Matter[];
  onOpenNewJournalModal?: () => void;
}

export const JournalsTable: React.FC<JournalsTableProps> = ({
  tenant,
  currentUser,
  matters,
  onOpenNewJournalModal,
}) => {
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Search By dropdown drawer
  const [showSearchByDrawer, setShowSearchByDrawer] = useState<boolean>(false);
  const [filterAccount, setFilterAccount] = useState<string>('ALL');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterDateFrom, setFilterDateFrom] = useState<string>('');
  const [filterDateTo, setFilterDateTo] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Authentic 9 Journal Transaction Rows faithfully matching Screenshot (433)
  const masterJournalData: JournalTransactionItem[] = useMemo(() => [
    {
      id: 'jrn-001',
      date: '02.17.2025',
      accounts: 'Main account',
      type: 'Income',
      notes: 'Invoice payment trans id# 628413',
      amount: 8000.0,
      credit: 8000.0,
      debit: 0.0,
      balance: 18700345.2,
    },
    {
      id: 'jrn-002',
      date: '02.17.2025',
      accounts: 'Main account',
      type: 'Expense',
      notes: 'Transport',
      amount: 2000.0,
      credit: 0.0,
      debit: 2000.0,
      balance: 18698345.2,
    },
    {
      id: 'jrn-003',
      date: '02.17.2025',
      accounts: 'Main account',
      type: 'Expense',
      notes: 'Uber transport money',
      amount: 1000.0,
      credit: 0.0,
      debit: 1000.0,
      balance: 18697345.2,
    },
    {
      id: 'jrn-004',
      date: '03.13.2025',
      accounts: 'Main account',
      type: 'Income',
      notes: 'Invoice payment trans id# 972835',
      amount: 20000.0,
      credit: 20000.0,
      debit: 0.0,
      balance: 18717345.2,
    },
    {
      id: 'jrn-005',
      date: '08.27.2025',
      accounts: 'Gulf African Bank',
      type: 'Expense',
      notes: 'Gazzette Notice',
      amount: 5500.0,
      credit: 0.0,
      debit: 5500.0,
      balance: -413770.0,
    },
    {
      id: 'jrn-006',
      date: '09.03.2025',
      accounts: 'Main account',
      type: 'Income',
      notes: 'Invoice payment trans id# 135824',
      amount: 20000.0,
      credit: 20000.0,
      debit: 0.0,
      balance: 18737345.2,
    },
    {
      id: 'jrn-007',
      date: '09.03.2025',
      accounts: 'Gulf African Bank',
      type: 'Expense',
      notes: 'Filling',
      amount: 10000.0,
      credit: 0.0,
      debit: 10000.0,
      balance: -423770.0,
    },
    {
      id: 'jrn-008',
      date: '09.03.2025',
      accounts: 'Gulf African Bank',
      type: 'Expense',
      notes: 'Rent payment',
      amount: 55000.0,
      credit: 0.0,
      debit: 55000.0,
      balance: -478770.0,
    },
    {
      id: 'jrn-009',
      date: '07.29.2026',
      accounts: 'ABSA',
      type: 'Income',
      notes: 'Invoice payment trans id# 276493',
      amount: 50000.0,
      credit: 50000.0,
      debit: 0.0,
      balance: -9476450.0,
    },
  ], []);

  // Filtered dataset
  const filteredData = useMemo(() => {
    return masterJournalData.filter((item) => {
      if (filterAccount !== 'ALL' && item.accounts !== filterAccount) return false;
      if (filterType !== 'ALL' && item.type !== filterType) return false;
      if (filterDateFrom && item.date < filterDateFrom) return false;
      if (filterDateTo && item.date > filterDateTo) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchDate = item.date.toLowerCase().includes(q);
        const matchAcc = item.accounts.toLowerCase().includes(q);
        const matchType = item.type.toLowerCase().includes(q);
        const matchNotes = item.notes.toLowerCase().includes(q);
        const matchAmount = item.amount.toString().includes(q);
        const matchCredit = item.credit.toString().includes(q);
        const matchDebit = item.debit.toString().includes(q);
        const matchBalance = item.balance.toString().includes(q);

        if (
          !matchDate &&
          !matchAcc &&
          !matchType &&
          !matchNotes &&
          !matchAmount &&
          !matchCredit &&
          !matchDebit &&
          !matchBalance
        ) {
          return false;
        }
      }
      return true;
    });
  }, [masterJournalData, filterAccount, filterType, filterDateFrom, filterDateTo, searchQuery]);

  // Pagination matching screenshot: 10 per page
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
    const headers = ['Date', 'Accounts', 'Type', 'Notes', 'Amount', 'Credit', 'Debit', 'Balance'];
    const rows = filteredData.map((t) => [
      t.date,
      t.accounts,
      t.type,
      t.notes,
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
    link.setAttribute('download', `Journals_Report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('CSV journal entries export downloaded.');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-4 font-sans text-slate-700">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 px-4 py-3 bg-[#1e282c] border border-[#00c0ef] text-white text-xs rounded-lg shadow-2xl flex items-center space-x-2 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-[#00c0ef]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header matching Screenshot (433) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[#00c0ef]">
        <div>
          <h1 className="text-2xl font-normal text-slate-700 tracking-tight">
            All Transactions
          </h1>
        </div>

        <div className="flex items-center space-x-3">
          <span className="text-xs text-slate-500 font-sans hidden md:inline">
            Tuesday 22nd September - 2026, Time 18:34:15
          </span>
          <button
            onClick={() => showToast('Clock In status logged for user')}
            className="bg-[#00a65a] hover:bg-[#008d4c] text-white text-xs font-semibold px-3.5 py-1.5 rounded flex items-center space-x-1.5 transition-colors shadow-xs"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Clock In</span>
          </button>
        </div>
      </div>

      {/* Transactions Report Card matching Screenshot (433) */}
      <div className="bg-white border border-slate-200 rounded shadow-xs overflow-hidden border-t-2 border-t-[#00c0ef]">
        {/* Card Header */}
        <div className="px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white">
          <h2 className="text-sm font-semibold text-slate-700">
            Transactions Report
          </h2>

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

              {/* Search By Dropdown Drawer */}
              {showSearchByDrawer && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-lg shadow-xl p-3 z-30 space-y-3 animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="text-xs font-bold text-slate-700 flex items-center space-x-1">
                      <Filter className="w-3.5 h-3.5 text-[#3c8dbc]" />
                      <span>Search By Filters</span>
                    </span>
                    <button
                      onClick={() => setShowSearchByDrawer(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Account</label>
                      <select
                        value={filterAccount}
                        onChange={(e) => {
                          setFilterAccount(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1 text-slate-700 focus:outline-none focus:border-[#3c8dbc]"
                      >
                        <option value="ALL">All Accounts</option>
                        <option value="Main account">Main account</option>
                        <option value="Gulf African Bank">Gulf African Bank</option>
                        <option value="ABSA">ABSA</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Transaction Type</label>
                      <select
                        value={filterType}
                        onChange={(e) => {
                          setFilterType(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1 text-slate-700 focus:outline-none focus:border-[#3c8dbc]"
                      >
                        <option value="ALL">All Types</option>
                        <option value="Income">Income</option>
                        <option value="Expense">Expense</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Date From (MM.DD.YYYY)</label>
                      <input
                        type="text"
                        placeholder="e.g. 02.17.2025"
                        value={filterDateFrom}
                        onChange={(e) => {
                          setFilterDateFrom(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1 text-slate-700 focus:outline-none focus:border-[#3c8dbc]"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Date To (MM.DD.YYYY)</label>
                      <input
                        type="text"
                        placeholder="e.g. 09.03.2025"
                        value={filterDateTo}
                        onChange={(e) => {
                          setFilterDateTo(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1 text-slate-700 focus:outline-none focus:border-[#3c8dbc]"
                      />
                    </div>

                    <div className="pt-2 flex justify-between">
                      <button
                        onClick={() => {
                          setFilterAccount('ALL');
                          setFilterType('ALL');
                          setFilterDateFrom('');
                          setFilterDateTo('');
                          setCurrentPage(1);
                        }}
                        className="text-xs text-slate-500 hover:text-slate-800 underline"
                      >
                        Reset
                      </button>
                      <button
                        onClick={() => setShowSearchByDrawer(false)}
                        className="bg-[#3c8dbc] text-white text-xs px-3 py-1 rounded hover:bg-[#357ca5]"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                </div>
              )}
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

            {onOpenNewJournalModal && (
              <button
                onClick={onOpenNewJournalModal}
                className="bg-[#00c0ef] hover:bg-[#00a5cd] text-white text-xs font-semibold px-3 py-1.5 rounded flex items-center space-x-1 transition-colors shadow-xs"
                title="Post New Journal Entry"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Post Entry</span>
              </button>
            )}
          </div>
        </div>

        {/* Toolbar matching Screenshot (433) */}
        <div className="p-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white">
          <div className="flex items-center space-x-1.5">
            {/* Page length dropdown */}
            <div className="flex items-center space-x-1 mr-1">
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

          {/* Right Search Input matching Screenshot (433) */}
          <div className="flex items-center space-x-2">
            <label htmlFor="journals-report-search" className="text-xs text-slate-600 whitespace-nowrap">
              Search all columns:
            </label>
            <div className="relative">
              <input
                id="journals-report-search"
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

        {/* Main Journals / Transactions Table matching Screenshot (433) */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-700 border-b border-slate-200 font-semibold">
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700 font-semibold">Date</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700 font-semibold">Accounts</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700 font-semibold">Type</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700 font-semibold">Notes</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700 font-semibold">Amount</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700 font-semibold">Credit</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700 font-semibold">Debit</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-slate-700 font-semibold">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {paginatedData.map((item, idx) => (
                <tr
                  key={item.id}
                  className={`${
                    idx % 2 === 1 ? 'bg-slate-50/40' : 'bg-white'
                  } hover:bg-cyan-50/20 transition-colors`}
                >
                  <td className="py-2.5 px-4 whitespace-nowrap font-sans text-slate-700">
                    {item.date}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap font-sans text-slate-800">
                    {item.accounts}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap font-sans">
                    <span
                      className={`font-semibold ${
                        item.type === 'Income' ? 'text-emerald-700' : 'text-slate-700'
                      }`}
                    >
                      {item.type}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-sans text-slate-800 max-w-xs truncate">
                    {item.notes}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap font-sans text-slate-800">
                    {formatKES(item.amount)}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap font-sans text-slate-800">
                    {formatKES(item.credit)}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap font-sans text-slate-800">
                    {formatKES(item.debit)}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap font-sans text-slate-800">
                    {formatKES(item.balance)}
                  </td>
                </tr>
              ))}

              {paginatedData.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No journal transactions found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer & Pagination matching Screenshot (433) */}
        <div className="px-4 py-3 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
          <div>
            Showing {filteredData.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{' '}
            {Math.min(currentPage * pageSize, filteredData.length)} of {filteredData.length} Entries
          </div>

          <div className="flex items-center space-x-1">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className={`px-3 py-1 rounded border text-xs transition-colors ${
                currentPage === 1
                  ? 'border-slate-200 text-slate-300 cursor-not-allowed bg-slate-50'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-100 bg-white'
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
                    ? 'bg-[#3c8dbc] text-white border border-[#3c8dbc]'
                    : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages || totalPages === 0}
              className={`px-3 py-1 rounded border text-xs transition-colors ${
                currentPage === totalPages || totalPages === 0
                  ? 'border-slate-200 text-slate-300 cursor-not-allowed bg-slate-50'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-100 bg-white'
              }`}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
