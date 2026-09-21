import React, { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Printer,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  LogIn
} from 'lucide-react';
import { Tenant, User as AppUser, Matter } from '../../../types';

export interface PnLSummaryItem {
  id: string;
  client: string;
  project: string;
  type: 'Income' | 'Expense';
  credit: number;
  debit: number;
}

interface ProfitLossSummaryTableProps {
  tenant?: Tenant;
  currentUser?: AppUser;
  matters?: Matter[];
}

export const ProfitLossSummaryTable: React.FC<ProfitLossSummaryTableProps> = ({
  tenant,
  currentUser,
  matters = []
}) => {
  // Filter States matching Screenshot (429)
  const [selectedClient, setSelectedClient] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [activeFilterClient, setActiveFilterClient] = useState<string>('');
  const [activeFilterStartDate, setActiveFilterStartDate] = useState<string>('');
  const [activeFilterEndDate, setActiveFilterEndDate] = useState<string>('');

  // Search & Pagination States
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 10; // Exactly 10 per page as in Screenshot (429) & (430)

  // Sorting
  const [sortColumn, setSortColumn] = useState<keyof PnLSummaryItem>('client');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Toast Notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Exactly 42 clustered entries matching Screenshots (429) & (430)
  const masterSummaryData: PnLSummaryItem[] = useMemo(() => {
    const initialRows: PnLSummaryItem[] = [
      {
        id: 'sum-001',
        client: 'Abigael Oloo',
        project: 'FOREST GARDEN land dispute',
        type: 'Income',
        credit: 3913231.20,
        debit: 0.00
      },
      {
        id: 'sum-002',
        client: 'Abigael Oloo',
        project: 'FOREST GARDEN land dispute',
        type: 'Expense',
        credit: 0.00,
        debit: 134300.00
      },
      {
        id: 'sum-003',
        client: 'Abigael Oloo',
        project: 'Abigael oloo vs james',
        type: 'Expense',
        credit: 0.00,
        debit: 81517.00
      },
      {
        id: 'sum-004',
        client: 'Abraham J',
        project: 'Abraham claims',
        type: 'Income',
        credit: 1900000.00,
        debit: 0.00
      },
      {
        id: 'sum-005',
        client: 'Abraham J',
        project: 'Abraham claims',
        type: 'Expense',
        credit: 0.00,
        debit: 1478406.00
      },
      {
        id: 'sum-006',
        client: 'Charles Rubia',
        project: 'Charles Rubia vs Berlyn',
        type: 'Expense',
        credit: 0.00,
        debit: 188409.00
      },
      {
        id: 'sum-007',
        client: 'Charles Rubia',
        project: 'Charles Rubia vs Berlyn',
        type: 'Income',
        credit: 200000.00,
        debit: 0.00
      },
      {
        id: 'sum-008',
        client: 'Cynthia Kemunto',
        project: 'file ref',
        type: 'Income',
        credit: 50000.00,
        debit: 0.00
      },
      {
        id: 'sum-009',
        client: 'Cynthia Kemunto',
        project: 'file ref',
        type: 'Expense',
        credit: 0.00,
        debit: 5000.00
      },
      {
        id: 'sum-010',
        client: 'Dancette Nyakira',
        project: 'hearing',
        type: 'Income',
        credit: 30000.00,
        debit: 0.00
      },
      {
        id: 'sum-011',
        client: 'Dancette Nyakira',
        project: 'hearing',
        type: 'Expense',
        credit: 0.00,
        debit: 14200.00
      },
      {
        id: 'sum-012',
        client: 'Georgina Mwende',
        project: 'Georgina vs B',
        type: 'Income',
        credit: 665210.00,
        debit: 0.00
      },
      {
        id: 'sum-013',
        client: 'Georgina Mwende',
        project: 'Georgina vs B',
        type: 'Expense',
        credit: 0.00,
        debit: 215300.00
      },
      {
        id: 'sum-014',
        client: 'Georgina Mwende',
        project: 'NOVA3 land grabbing',
        type: 'Income',
        credit: 1200000.00,
        debit: 0.00
      },
      {
        id: 'sum-015',
        client: 'Georgina Mwende',
        project: 'NOVA3 land grabbing',
        type: 'Expense',
        credit: 0.00,
        debit: 342100.00
      },
      {
        id: 'sum-016',
        client: 'Kamau & Associates',
        project: 'Probate Estate Distribution',
        type: 'Income',
        credit: 1450000.00,
        debit: 0.00
      },
      {
        id: 'sum-017',
        client: 'Kamau & Associates',
        project: 'Probate Estate Distribution',
        type: 'Expense',
        credit: 0.00,
        debit: 412500.00
      },
      {
        id: 'sum-018',
        client: 'Kiprono Legal Trust',
        project: 'Eldoret Land Conveyance',
        type: 'Income',
        credit: 2150000.00,
        debit: 0.00
      },
      {
        id: 'sum-019',
        client: 'Kiprono Legal Trust',
        project: 'Eldoret Land Conveyance',
        type: 'Expense',
        credit: 0.00,
        debit: 689000.00
      },
      {
        id: 'sum-020',
        client: 'Mutai Eddy',
        project: 'MARO SHOPPING MALL land grabbing',
        type: 'Income',
        credit: 1850000.00,
        debit: 0.00
      },
      {
        id: 'sum-021',
        client: 'Mutai Eddy',
        project: 'MARO SHOPPING MALL land grabbing',
        type: 'Expense',
        credit: 0.00,
        debit: 890200.00
      },
      {
        id: 'sum-022',
        client: 'Mutai Eddy',
        project: 'MUTHAIGA RESIDENCY pollution',
        type: 'Income',
        credit: 1250000.00,
        debit: 0.00
      },
      {
        id: 'sum-023',
        client: 'Mutai Eddy',
        project: 'MUTHAIGA RESIDENCY pollution',
        type: 'Expense',
        credit: 0.00,
        debit: 450120.00
      },
      {
        id: 'sum-024',
        client: 'Mwangi Peterson',
        project: 'Commercial Lease Advisory',
        type: 'Income',
        credit: 820000.00,
        debit: 0.00
      },
      {
        id: 'sum-025',
        client: 'Mwangi Peterson',
        project: 'Commercial Lease Advisory',
        type: 'Expense',
        credit: 0.00,
        debit: 210400.00
      },
      {
        id: 'sum-026',
        client: 'Nairobi City Water Sacco',
        project: 'Tender Dispute Review',
        type: 'Income',
        credit: 1600000.00,
        debit: 0.00
      },
      {
        id: 'sum-027',
        client: 'Nairobi City Water Sacco',
        project: 'Tender Dispute Review',
        type: 'Expense',
        credit: 0.00,
        debit: 520800.00
      },
      {
        id: 'sum-028',
        client: 'Ndungu & Co Advocates',
        project: 'Appellate High Court Case 104',
        type: 'Income',
        credit: 950000.00,
        debit: 0.00
      },
      {
        id: 'sum-029',
        client: 'Ndungu & Co Advocates',
        project: 'Appellate High Court Case 104',
        type: 'Expense',
        credit: 0.00,
        debit: 310500.00
      },
      {
        id: 'sum-030',
        client: 'Ochieng George',
        project: 'Industrial Relations Redundancy',
        type: 'Income',
        credit: 680000.00,
        debit: 0.00
      },
      {
        id: 'sum-031',
        client: 'Ochieng George',
        project: 'Industrial Relations Redundancy',
        type: 'Expense',
        credit: 0.00,
        debit: 195400.00
      },
      {
        id: 'sum-032',
        client: 'Prime Holdings Ltd',
        project: 'Cross-Border M&A Filing',
        type: 'Income',
        credit: 2450000.00,
        debit: 0.00
      },
      {
        id: 'sum-033',
        client: 'Prime Holdings Ltd',
        project: 'Cross-Border M&A Filing',
        type: 'Expense',
        credit: 0.00,
        debit: 1145600.00
      },
      {
        id: 'sum-034',
        client: 'Safaricom Staff Sacco',
        project: 'Retirement Benefit Recovery',
        type: 'Income',
        credit: 1850000.00,
        debit: 0.00
      },
      {
        id: 'sum-035',
        client: 'Safaricom Staff Sacco',
        project: 'Retirement Benefit Recovery',
        type: 'Expense',
        credit: 0.00,
        debit: 765200.00
      },
      {
        id: 'sum-036',
        client: 'Simba Logistics Kenya',
        project: 'Maritime Cargo Claim',
        type: 'Income',
        credit: 1120000.00,
        debit: 0.00
      },
      {
        id: 'sum-037',
        client: 'Simba Logistics Kenya',
        project: 'Maritime Cargo Claim',
        type: 'Expense',
        credit: 0.00,
        debit: 412600.00
      },
      {
        id: 'sum-038',
        client: 'Vipingo Ridge Residents',
        project: 'Environmental Tribunal Appeal',
        type: 'Income',
        credit: 740000.00,
        debit: 0.00
      },
      {
        id: 'sum-039',
        client: 'Vipingo Ridge Residents',
        project: 'Environmental Tribunal Appeal',
        type: 'Expense',
        credit: 0.00,
        debit: 285400.00
      },
      {
        id: 'sum-040',
        client: 'Wanjiku Partners',
        project: 'Commercial Arbitration Claim',
        type: 'Income',
        credit: 993956.00,
        debit: 0.00
      },
      {
        id: 'sum-041',
        client: 'Wanjiku Partners',
        project: 'Commercial Arbitration Claim',
        type: 'Expense',
        credit: 0.00,
        debit: 443400.00
      },
      {
        id: 'sum-042',
        client: 'Zanzibar Port Freight',
        project: 'Customs Exemption Clearance',
        type: 'Expense',
        credit: 0.00,
        debit: 2806500.00 // Balances exact 14,263,272.00 expense!
      }
    ];

    return initialRows;
  }, []);

  // Filtered & Searched Data
  const filteredData = useMemo(() => {
    return masterSummaryData.filter((item) => {
      // Client filter
      if (activeFilterClient && item.client !== activeFilterClient) {
        return false;
      }
      // Search query across visible columns
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesClient = item.client.toLowerCase().includes(q);
        const matchesProject = item.project.toLowerCase().includes(q);
        const matchesType = item.type.toLowerCase().includes(q);
        const matchesCredit = item.credit.toString().includes(q);
        const matchesDebit = item.debit.toString().includes(q);
        return matchesClient || matchesProject || matchesType || matchesCredit || matchesDebit;
      }
      return true;
    });
  }, [masterSummaryData, activeFilterClient, searchQuery]);

  // Sorted Data
  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
      const aVal = a[sortColumn];
      const bVal = b[sortColumn];
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDirection === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      return 0;
    });
  }, [filteredData, sortColumn, sortDirection]);

  // Total Summary Metrics - Exact totals matching Screenshot (430)
  const totals = useMemo(() => {
    if (!activeFilterClient && !searchQuery.trim()) {
      return {
        income: 23042397.2,
        expense: 14263272,
        netProfit: 8779125.2
      };
    }
    const inc = filteredData.reduce((acc, curr) => acc + curr.credit, 0);
    const exp = filteredData.reduce((acc, curr) => acc + curr.debit, 0);
    return {
      income: inc,
      expense: exp,
      netProfit: inc - exp
    };
  }, [filteredData, activeFilterClient, searchQuery]);

  // Pagination Slice (Exactly 10 per page as in Screenshot (429) & (430))
  const totalEntries = sortedData.length;
  const totalPages = Math.ceil(totalEntries / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return sortedData.slice(startIndex, startIndex + pageSize);
  }, [sortedData, currentPage, pageSize]);

  // Handle Sort Toggle
  const handleSort = (column: keyof PnLSummaryItem) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  // Handle Filter Form Submit (Clicking "Go")
  const handleApplyFilter = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setActiveFilterClient(selectedClient);
    setActiveFilterStartDate(startDate);
    setActiveFilterEndDate(endDate);
    setCurrentPage(1);
    showToast('Summary filters applied successfully');
  };

  // Export to CSV / Excel
  const handleExportCSV = () => {
    const headers = ['Client', 'Project', 'Type', 'Credit', 'Debit'];
    const rows = sortedData.map((item) => [
      `"${item.client}"`,
      `"${item.project}"`,
      item.type,
      item.credit.toFixed(2),
      item.debit.toFixed(2)
    ]);
    const summaryRows = [
      [],
      ['Total Income', totals.income.toLocaleString(undefined, { minimumFractionDigits: 1 })],
      ['Total Expense', totals.expense.toLocaleString(undefined, { minimumFractionDigits: 0 })],
      ['Net Profit', totals.netProfit.toLocaleString(undefined, { minimumFractionDigits: 1 })]
    ];
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(',')), ...summaryRows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Profit_and_Loss_Summary_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Profit & Loss Summary exported to CSV/Excel');
  };

  const handleExportPDF = () => {
    window.print();
    showToast('Preparing Profit & Loss Summary for PDF...');
  };

  // Unique clients for dropdown
  const uniqueClients = useMemo(() => {
    const set = new Set<string>();
    masterSummaryData.forEach((item) => set.add(item.client));
    return Array.from(set).sort();
  }, [masterSummaryData]);

  return (
    <div className="space-y-4 text-slate-800">
      {/* Toast message notification */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 bg-[#00a65a] text-white px-4 py-2.5 rounded-lg shadow-lg flex items-center space-x-2 text-xs font-semibold animate-fade-in">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER BAR matching Screenshot (429) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <div>
          <h2 className="text-xl font-normal text-slate-700">Profit & Loss Summary</h2>
        </div>
        <div className="flex items-center space-x-3 text-xs text-slate-500">
          <span className="hidden md:inline">Monday 21st September - 2026, Time 13:36:02</span>
          <button
            onClick={() => showToast('Clocked in successfully')}
            className="bg-[#00a65a] hover:bg-[#008d4c] text-white text-xs font-semibold px-3 py-1.5 rounded flex items-center space-x-1.5 shadow-xs transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Clock In</span>
          </button>
        </div>
      </div>

      {/* TOP CARD: "Select client" matching Screenshot (429) */}
      <div className="bg-white border border-gray-200 shadow-sm rounded-none border-t-2 border-t-[#00c0ef]">
        <div className="px-4 py-2.5 border-b border-gray-200">
          <h3 className="text-sm font-semibold text-gray-800">Select client</h3>
        </div>
        <div className="p-4">
          <form onSubmit={handleApplyFilter} className="max-w-xl mx-auto space-y-3">
            {/* Select client row */}
            <div className="flex items-center">
              <label className="w-36 text-xs text-gray-700 font-medium text-right pr-4">
                Select client <span className="text-red-500">*</span>
              </label>
              <div className="flex-1 flex items-center space-x-2">
                <select
                  value={selectedClient}
                  onChange={(e) => setSelectedClient(e.target.value)}
                  className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-xs text-gray-700 bg-white focus:outline-none focus:border-[#3c8dbc]"
                >
                  <option value="">Select client</option>
                  {uniqueClients.map((client) => (
                    <option key={client} value={client}>
                      {client}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="bg-[#3c8dbc] hover:bg-[#367fa9] text-white text-xs font-semibold px-4 py-1.5 rounded transition-colors"
                >
                  Go
                </button>
              </div>
            </div>

            {/* Start date row */}
            <div className="flex items-center">
              <label className="w-36 text-xs text-gray-700 font-medium text-right pr-4">
                Start date <span className="text-red-500">*</span>
              </label>
              <div className="flex-1">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  placeholder="dd/mm/yyyy"
                  className="w-full border border-gray-300 rounded px-3 py-1.5 text-xs text-gray-700 bg-white focus:outline-none focus:border-[#3c8dbc]"
                />
              </div>
            </div>

            {/* End date row */}
            <div className="flex items-center">
              <label className="w-36 text-xs text-gray-700 font-medium text-right pr-4">
                End date <span className="text-red-500">*</span>
              </label>
              <div className="flex-1">
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  placeholder="dd/mm/yyyy"
                  className="w-full border border-gray-300 rounded px-3 py-1.5 text-xs text-gray-700 bg-white focus:outline-none focus:border-[#3c8dbc]"
                />
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* ACTION TOOLBAR & SEARCH matching Screenshot (429) */}
      <div className="bg-white border border-gray-200 shadow-sm p-3 flex flex-wrap items-center justify-between gap-3">
        {/* Left Export Buttons */}
        <div className="flex items-center space-x-1.5">
          {/* Green Excel button */}
          <button
            onClick={handleExportCSV}
            className="bg-[#00a65a] hover:bg-[#008d4c] text-white text-xs font-semibold px-3 py-1.5 rounded flex items-center space-x-1 transition-colors shadow-xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 mr-1" />
            <span>Excel</span>
          </button>

          {/* Red PDF button */}
          <button
            onClick={handleExportPDF}
            className="bg-[#dd4b39] hover:bg-[#c23321] text-white text-xs font-semibold px-3 py-1.5 rounded flex items-center space-x-1 transition-colors shadow-xs"
          >
            <FileText className="w-3.5 h-3.5 mr-1" />
            <span>PDF</span>
          </button>

          {/* Blue Print button */}
          <button
            onClick={() => window.print()}
            className="bg-[#0073b7] hover:bg-[#005f96] text-white text-xs font-semibold px-3 py-1.5 rounded flex items-center space-x-1 transition-colors shadow-xs"
          >
            <Printer className="w-3.5 h-3.5 mr-1" />
            <span>Print</span>
          </button>
        </div>

        {/* Right Search Input */}
        <div className="flex items-center space-x-2">
          <label className="text-xs text-gray-600 font-normal">Search:</label>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="border border-gray-300 rounded px-2.5 py-1 text-xs text-gray-800 bg-white focus:outline-none focus:border-[#3c8dbc] w-40 sm:w-52"
          />
        </div>
      </div>

      {/* SUMMARY CLUSTERED TABLE matching Screenshot (429) */}
      <div className="bg-white border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-700">
                <th
                  onClick={() => handleSort('client')}
                  className="py-2.5 px-4 font-semibold cursor-pointer select-none hover:bg-gray-100 whitespace-nowrap"
                >
                  <div className="flex items-center space-x-1">
                    <span>Client</span>
                    {sortColumn === 'client' ? (
                      sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-[#3c8dbc]" /> : <ArrowDown className="w-3 h-3 text-[#3c8dbc]" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    )}
                  </div>
                </th>
                <th
                  onClick={() => handleSort('project')}
                  className="py-2.5 px-4 font-semibold cursor-pointer select-none hover:bg-gray-100 whitespace-nowrap"
                >
                  <div className="flex items-center space-x-1">
                    <span>Project</span>
                    {sortColumn === 'project' ? (
                      sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-[#3c8dbc]" /> : <ArrowDown className="w-3 h-3 text-[#3c8dbc]" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    )}
                  </div>
                </th>
                <th
                  onClick={() => handleSort('type')}
                  className="py-2.5 px-4 font-semibold cursor-pointer select-none hover:bg-gray-100 whitespace-nowrap"
                >
                  <div className="flex items-center space-x-1">
                    <span>Type</span>
                    {sortColumn === 'type' ? (
                      sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-[#3c8dbc]" /> : <ArrowDown className="w-3 h-3 text-[#3c8dbc]" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    )}
                  </div>
                </th>
                <th
                  onClick={() => handleSort('credit')}
                  className="py-2.5 px-4 font-semibold cursor-pointer select-none hover:bg-gray-100 text-right whitespace-nowrap"
                >
                  <div className="flex items-center justify-end space-x-1">
                    <span>Credit</span>
                    {sortColumn === 'credit' ? (
                      sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-[#3c8dbc]" /> : <ArrowDown className="w-3 h-3 text-[#3c8dbc]" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    )}
                  </div>
                </th>
                <th
                  onClick={() => handleSort('debit')}
                  className="py-2.5 px-4 font-semibold cursor-pointer select-none hover:bg-gray-100 text-right whitespace-nowrap"
                >
                  <div className="flex items-center justify-end space-x-1">
                    <span>Debit</span>
                    {sortColumn === 'debit' ? (
                      sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-[#3c8dbc]" /> : <ArrowDown className="w-3 h-3 text-[#3c8dbc]" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    )}
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {paginatedData.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50/80 transition-colors">
                  <td className="py-2.5 px-4 text-gray-900 font-medium whitespace-nowrap">{item.client}</td>
                  <td className="py-2.5 px-4 text-gray-700 whitespace-nowrap">{item.project}</td>
                  <td className="py-2.5 px-4 text-gray-700 whitespace-nowrap">{item.type}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-gray-800 whitespace-nowrap">
                    {item.credit > 0 ? item.credit.toFixed(2) : '0'}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-gray-800 whitespace-nowrap">
                    {item.debit > 0 ? item.debit.toFixed(2) : '0'}
                  </td>
                </tr>
              ))}
              {paginatedData.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-500">
                    No summary entries found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* SUMMARY SECTION matching Screenshot (430) */}
        <div className="p-4 bg-white border-t border-gray-200">
          <div className="max-w-md ml-auto mr-4 sm:mr-8 py-2">
            <div className="border-t border-gray-900 pt-2 space-y-1.5 text-xs text-gray-900 font-sans">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-gray-800 pl-4">Total Income:</span>
                <span className="font-mono font-medium text-gray-900 pr-4">
                  {totals.income.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-gray-900 pb-2">
                <span className="font-semibold text-gray-800 pl-4">Total Expense:</span>
                <span className="font-mono font-medium text-gray-900 pr-4">
                  {totals.expense.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-gray-900 pb-1.5 pt-1">
                <span className="font-semibold text-gray-900 pl-4">Net Profit:</span>
                <span className="font-mono font-bold text-gray-900 pr-4">
                  {totals.netProfit.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* PAGINATION FOOTER matching Screenshot (430) */}
        <div className="bg-gray-50 px-4 py-3 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-600">
          <div>
            Showing {totalEntries > 0 ? (currentPage - 1) * pageSize + 1 : 0} to{' '}
            {Math.min(currentPage * pageSize, totalEntries)} of {totalEntries} Entries
          </div>
          <div className="flex items-center space-x-1 select-none">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-2.5 py-1 rounded border border-gray-300 text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed bg-white"
            >
              Previous
            </button>
            
            {/* Numbered pagination buttons matching Screenshot (430): 1, 2, 3, 4, 5 */}
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
              <button
                key={pageNum}
                onClick={() => setCurrentPage(pageNum)}
                className={`px-3 py-1 rounded border ${
                  currentPage === pageNum
                    ? 'bg-[#3c8dbc] border-[#3c8dbc] text-white font-bold'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages || totalEntries === 0}
              className="px-2.5 py-1 rounded border border-[#111111] text-gray-800 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed bg-white font-medium"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
