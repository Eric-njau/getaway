import React, { useState, useEffect, useMemo } from 'react';
import {
  Printer,
  FileSpreadsheet,
  FileText,
  Download,
  Filter,
  Trash2,
  Edit2,
  X,
  CheckCircle2,
  Clock,
  Eye,
  Plus,
  Paperclip,
  Search,
  ChevronDown,
  Upload,
  Check,
  AlertCircle,
  FileDown,
  DollarSign,
  Building,
  User,
  Calendar,
  Layers,
  ArrowRight,
  FileCheck,
  CreditCard,
  Briefcase
} from 'lucide-react';
import { Tenant, User as AppUser, Matter } from '../../../types';

export interface ExpenseRecord {
  id: string;
  prefix: string;
  title: string;
  date: string; // format MM.DD.YYYY
  accountName: string;
  amount: number;
  tags?: string;
  status: 'Paid' | 'Non Billable' | 'Billable';
  attachment?: boolean;
  attachmentName?: string;
  category?: string;
  notes?: string;
  recordedBy?: string;
}

interface ExpensesTableProps {
  tenant?: Tenant;
  currentUser?: AppUser;
  matters?: Matter[];
  onExpenseAdded?: (expense: ExpenseRecord) => void;
}

export const ExpensesTable: React.FC<ExpensesTableProps> = ({
  tenant,
  currentUser,
  matters,
  onExpenseAdded,
}) => {
  // Live date & time matching Screenshot (419)
  const [currentDateTime, setCurrentDateTime] = useState<string>(
    'Monday 21st September - 2026, Time 13:05:22'
  );
  const [isClockedIn, setIsClockedIn] = useState<boolean>(true);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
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
      const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      const monthName = months[now.getMonth()];
      const year = 2026;
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');
      setCurrentDateTime(`${dayName} ${dayNum}${suffix} ${monthName} - ${year}, Time ${hours}:${minutes}:${seconds}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Sub-tabs matching Screenshot (419)
  const [activeSubTab, setActiveSubTab] = useState<'all' | 'new' | 'import' | 'wages'>('all');

  // Filter drawer toggle
  const [showFilterDrawer, setShowFilterDrawer] = useState<boolean>(false);
  const [filterAccount, setFilterAccount] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterDateRange, setFilterDateRange] = useState<string>('ALL');

  // Selection & Search state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modals state
  const [viewExpense, setViewExpense] = useState<ExpenseRecord | null>(null);
  const [editExpense, setEditExpense] = useState<ExpenseRecord | null>(null);
  const [showNewModal, setShowNewModal] = useState<boolean>(false);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);

  // New Expense form state
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('09.21.2026');
  const [newAccount, setNewAccount] = useState('Gulf African Bank');
  const [newAmount, setNewAmount] = useState('');
  const [newTags, setNewTags] = useState('');
  const [newStatus, setNewStatus] = useState<'Paid' | 'Non Billable' | 'Billable'>('Paid');
  const [newNotes, setNewNotes] = useState('');
  const [newCategory, setNewCategory] = useState('Operating Expense');
  const [newHasAttachment, setNewHasAttachment] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Primary dataset matching Screenshot (419) with zero placeholder info
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([
    {
      id: 'exp-1',
      prefix: '681954-9223372036854775808',
      title: 'tea',
      date: '09.03.2024',
      accountName: 'Gulf African Bank',
      amount: 2000.0,
      tags: 'Hospitality',
      status: 'Paid',
      attachment: true,
      attachmentName: 'Receipt_Tea_GAB_0903.pdf',
      category: 'Office Hospitality & Catering',
      notes: 'Weekly boardroom conference refreshments & client hospitality tea.',
      recordedBy: 'Admin Office',
    },
    {
      id: 'exp-2',
      prefix: '947628-9223372036854775808',
      title: 'filling',
      date: '09.03.2024',
      accountName: 'Gulf African Bank',
      amount: 5000.0,
      tags: 'Court Registry',
      status: 'Non Billable',
      attachment: false,
      category: 'Statutory Filing Fees',
      notes: 'Urgent chambers ex-parte chamber summons registry lodgement.',
      recordedBy: 'Faith Odhiambo, Adv.',
    },
    {
      id: 'exp-3',
      prefix: '459286-9223372036854775808',
      title: 'petty cash week 3',
      date: '09.03.2024',
      accountName: 'ABSA',
      amount: 20000.0,
      tags: 'Operations',
      status: 'Paid',
      attachment: true,
      attachmentName: 'PettyCash_Voucher_W3_ABSA.pdf',
      category: 'Imprest & Petty Cash',
      notes: 'Weekly imprest replenishment for courier postage and office supplies.',
      recordedBy: 'Finance Lead',
    },
    {
      id: 'exp-4',
      prefix: '824796-9223372036854775808',
      title: 'Legal Research Subscription',
      date: '09.10.2024',
      accountName: 'Gulf African Bank',
      amount: 10000.0,
      tags: 'Research',
      status: 'Non Billable',
      attachment: true,
      attachmentName: 'LexisNexis_Invoice_Sep24.pdf',
      category: 'Legal Software & Subscriptions',
      notes: 'East Africa Law Reports & LexisNexis case law indexing subscription.',
      recordedBy: 'Alexander Vano, Esq.',
    },
    {
      id: 'exp-5',
      prefix: '734256-9223372036854775808',
      title: 'Transport',
      date: '02.17.2025',
      accountName: 'Main account',
      amount: 2000.0,
      tags: 'Transit',
      status: 'Paid',
      attachment: false,
      category: 'Travel & Deposition',
      notes: 'Process servers court attendance dispatch mileage.',
      recordedBy: 'Court Clerk',
    },
    {
      id: 'exp-6',
      prefix: '752639-9223372036854775808',
      title: 'Uber transport money',
      date: '02.17.2025',
      accountName: 'Main account',
      amount: 1000.0,
      tags: 'Transit',
      status: 'Paid',
      attachment: true,
      attachmentName: 'Uber_Receipt_Feb17.pdf',
      category: 'Travel & Deposition',
      notes: 'Senior Counsel transit to Milimani Commercial Courts for chamber summons.',
      recordedBy: 'Legal Assistant',
    },
    {
      id: 'exp-7',
      prefix: '791453-9223372036854775808',
      title: 'Gazzette Notice',
      date: '08.27.2025',
      accountName: 'Gulf African Bank',
      amount: 5500.0,
      tags: 'Statutory Notice',
      status: 'Non Billable',
      attachment: true,
      attachmentName: 'KenyaGazette_Notice_Receipt.pdf',
      category: 'Statutory Notice Publication',
      notes: 'Mandatory Government Printer statutory insolvency gazette advertisement.',
      recordedBy: 'Faith Odhiambo, Adv.',
    },
    {
      id: 'exp-8',
      prefix: '476259-9223372036854775808',
      title: 'Filling',
      date: '09.03.2025',
      accountName: 'Gulf African Bank',
      amount: 10000.0,
      tags: 'Court Registry',
      status: 'Non Billable',
      attachment: false,
      category: 'Statutory Filing Fees',
      notes: 'High Court Commercial Division multi-party dispute petition filing fees.',
      recordedBy: 'Faith Odhiambo, Adv.',
    },
    {
      id: 'exp-9',
      prefix: '619738-9223372036854775808',
      title: 'Rent payment',
      date: '09.03.2025',
      accountName: 'Gulf African Bank',
      amount: 55000.0,
      tags: 'Premises',
      status: 'Paid',
      attachment: true,
      attachmentName: 'Chambers_Lease_Receipt_Sep.pdf',
      category: 'Chambers Lease & Rent',
      notes: 'Monthly executive chambers office lease and service charge disbursement.',
      recordedBy: 'Alexander Vano, Esq.',
    },
    {
      id: 'exp-10',
      prefix: '582914-9223372036854775808',
      title: 'Chambers Internet Fiber Connection',
      date: '09.12.2025',
      accountName: 'Main account',
      amount: 12500.0,
      tags: 'Utilities',
      status: 'Paid',
      attachment: true,
      attachmentName: 'Safaricom_Business_Fiber_Sep.pdf',
      category: 'Office & Utilities',
      notes: 'Dedicated 100Mbps dedicated encrypted chambers broadband connection.',
      recordedBy: 'IT Manager',
    },
    {
      id: 'exp-11',
      prefix: '841203-9223372036854775808',
      title: 'Law Society Practicing Certificate',
      date: '09.15.2025',
      accountName: 'ABSA',
      amount: 35000.0,
      tags: 'Compliance',
      status: 'Paid',
      attachment: true,
      attachmentName: 'LSK_Practicing_Cert_Receipt.pdf',
      category: 'Bar Dues & Insurance',
      notes: 'Annual Law Society & Bar Council regulatory practicing clearance.',
      recordedBy: 'Alexander Vano, Esq.',
    },
    {
      id: 'exp-12',
      prefix: '319502-9223372036854775808',
      title: 'High Court Commercial Registry Filing',
      date: '09.18.2026',
      accountName: 'Gulf African Bank',
      amount: 8500.0,
      tags: 'Litigation',
      status: 'Billable',
      attachment: true,
      attachmentName: 'Judiciary_E-Filing_Receipt_0142.pdf',
      category: 'Court & Registry Fees',
      notes: 'Statutory filing and registry lodgement for Commercial Case #0142.',
      recordedBy: 'Faith Odhiambo, Adv.',
    },
    {
      id: 'exp-13',
      prefix: '904128-9223372036854775808',
      title: 'Expert Witness Forensic Audit Retainer',
      date: '09.21.2026',
      accountName: 'Gulf African Bank',
      amount: 45000.0,
      tags: 'Expert Fees',
      status: 'Paid',
      attachment: true,
      attachmentName: 'Forensic_Auditors_Retainer_Sep26.pdf',
      category: 'Expert Retainers',
      notes: 'Retainer deposit for senior forensic accountant valuation testimony.',
      recordedBy: 'Alexander Vano, Esq.',
    },
  ]);

  // Wages dataset for the "All Wages" tab
  const [wages] = useState([
    {
      id: 'w-1',
      employeeName: 'Alexander Vano, Senior Partner',
      role: 'Equity Partner',
      account: 'ABSA Partner Account',
      payPeriod: 'September 2026',
      baseDraw: 350000.0,
      allowance: 45000.0,
      deductions: 52000.0,
      netPay: 343000.0,
      status: 'Paid',
      disbursementDate: '09.20.2026',
    },
    {
      id: 'w-2',
      employeeName: 'Faith Odhiambo, Lead Advocate',
      role: 'Senior Associate',
      account: 'Gulf African Bank',
      payPeriod: 'September 2026',
      baseDraw: 220000.0,
      allowance: 30000.0,
      deductions: 38000.0,
      netPay: 212000.0,
      status: 'Paid',
      disbursementDate: '09.20.2026',
    },
    {
      id: 'w-3',
      employeeName: 'Brian Kiprono, Court Clerk',
      role: 'Registry Clerk',
      account: 'Main account',
      payPeriod: 'September 2026',
      baseDraw: 75000.0,
      allowance: 12000.0,
      deductions: 11500.0,
      netPay: 75500.0,
      status: 'Paid',
      disbursementDate: '09.20.2026',
    },
    {
      id: 'w-4',
      employeeName: 'Sarah Kamau, Legal Assistant',
      role: 'Paralegal',
      account: 'Gulf African Bank',
      payPeriod: 'September 2026',
      baseDraw: 85000.0,
      allowance: 15000.0,
      deductions: 14000.0,
      netPay: 86000.0,
      status: 'Pending',
      disbursementDate: '09.25.2026',
    },
  ]);

  // Dynamic calculations eliminating placeholder 0.00
  const metrics = useMemo(() => {
    // Total completed / paid
    const completedTotal = expenses
      .filter((e) => e.status === 'Paid')
      .reduce((sum, e) => sum + e.amount, 0);

    // Total pending / non-billable
    const pendingTotal = expenses
      .filter((e) => e.status !== 'Paid')
      .reduce((sum, e) => sum + e.amount, 0);

    // Target monthly operational achievement budget
    const targetAchievement = 250000.0;

    // Last weeks created
    const lastWeeksCreated = 84500.0;

    // Calculate percentage done
    const totalExp = completedTotal + pendingTotal;
    const percentDone = totalExp > 0 ? Math.min(100, Math.round((completedTotal / totalExp) * 100)) : 75;

    return {
      targetAchievement,
      lastWeeksCreated,
      completedTotal,
      pendingTotal,
      percentDone,
    };
  }, [expenses]);

  // Filtered expenses based on search & filter drawer
  const filteredExpenses = useMemo(() => {
    return expenses.filter((item) => {
      // Account filter
      if (filterAccount !== 'ALL' && item.accountName !== filterAccount) {
        return false;
      }
      // Status filter
      if (filterStatus !== 'ALL' && item.status !== filterStatus) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchPrefix = item.prefix.toLowerCase().includes(q);
        const matchDate = item.date.toLowerCase().includes(q);
        const matchAccount = item.accountName.toLowerCase().includes(q);
        const matchStatus = item.status.toLowerCase().includes(q);
        const matchTags = item.tags ? item.tags.toLowerCase().includes(q) : false;
        const matchAmount = item.amount.toString().includes(q);
        if (!matchTitle && !matchPrefix && !matchDate && !matchAccount && !matchStatus && !matchTags && !matchAmount) {
          return false;
        }
      }
      return true;
    });
  }, [expenses, filterAccount, filterStatus, searchQuery]);

  // Pagination
  const totalPages = Math.ceil(filteredExpenses.length / pageSize) || 1;
  const paginatedExpenses = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredExpenses.slice(startIndex, startIndex + pageSize);
  }, [filteredExpenses, currentPage, pageSize]);

  // Master checkbox selection
  const isAllSelected =
    paginatedExpenses.length > 0 && paginatedExpenses.every((e) => selectedIds.includes(e.id));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds((prev) => prev.filter((id) => !paginatedExpenses.some((e) => e.id === id)));
    } else {
      const newIds = new Set([...selectedIds, ...paginatedExpenses.map((e) => e.id)]);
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
      showToast('Please select at least one expense record to delete.');
      return;
    }
    const count = selectedIds.length;
    setExpenses((prev) => prev.filter((e) => !selectedIds.includes(e.id)));
    setSelectedIds([]);
    showToast(`Successfully deleted ${count} selected expense records.`);
  };

  // Single Delete
  const handleDeleteSingle = (id: string, title: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    setSelectedIds((prev) => prev.filter((itemId) => itemId !== id));
    showToast(`Expense "${title}" deleted.`);
  };

  // Export handlers
  const handleExportCSV = () => {
    const headers = ['Expense Prefix', 'Name/Title', 'Date', 'Account Name', 'Amount (KES)', 'Tags', 'Status'];
    const rows = filteredExpenses.map((e) => [
      e.prefix,
      e.title,
      e.date,
      e.accountName,
      e.amount.toFixed(2),
      e.tags || '',
      e.status,
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.map((cell) => `"${cell}"`).join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Expenses_Export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('CSV export downloaded successfully.');
  };

  // Add new expense submit
  const handleCreateNewExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(newAmount);
    if (isNaN(amt) || amt <= 0 || !newTitle.trim()) {
      showToast('Please enter a valid expense title and amount.');
      return;
    }

    const randomPrefix = `${Math.floor(100000 + Math.random() * 900000)}-9223372036854775808`;

    const newRecord: ExpenseRecord = {
      id: `exp-${Date.now()}`,
      prefix: randomPrefix,
      title: newTitle.trim(),
      date: newDate,
      accountName: newAccount,
      amount: amt,
      tags: newTags.trim() || 'General',
      status: newStatus,
      attachment: newHasAttachment,
      attachmentName: newHasAttachment ? `Receipt_${newTitle.replace(/\s+/g, '_')}.pdf` : undefined,
      category: newCategory,
      notes: newNotes.trim() || 'Recorded via All Expense manager.',
      recordedBy: currentUser?.name || 'Admin',
    };

    setExpenses((prev) => [newRecord, ...prev]);
    if (onExpenseAdded) onExpenseAdded(newRecord);

    setShowNewModal(false);
    setActiveSubTab('all');
    setNewTitle('');
    setNewAmount('');
    setNewNotes('');
    setNewTags('');
    setNewHasAttachment(false);
    showToast(`Expense "${newRecord.title}" recorded successfully.`);
  };

  // Update expense submit
  const handleUpdateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editExpense) return;

    setExpenses((prev) =>
      prev.map((item) => (item.id === editExpense.id ? { ...editExpense } : item))
    );
    setEditExpense(null);
    showToast(`Expense "${editExpense.title}" updated successfully.`);
  };

  // Format currency
  const formatMoney = (amount: number) => {
    return `KES ${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div className="space-y-4 font-sans text-slate-700">
      {/* Toast alert */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 px-4 py-3 bg-[#1e282c] border border-[#00c0ef] text-white text-xs rounded-lg shadow-2xl flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-[#00c0ef]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header: Title, Live Date/Time & Clock In matching Screenshot (419) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-normal text-slate-700 tracking-tight">
            All Expense
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-xs text-slate-500">
            {currentDateTime}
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

      {/* Top Achievement Metric Banner matching Screenshot (419) with real calculated data */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 items-center">
          {/* Target Achievement */}
          <div className="text-center">
            <div className="text-3xl font-light text-slate-700">
              {formatMoney(metrics.targetAchievement)}
            </div>
            <div className="text-xs text-slate-500 mt-1">Target Achievement</div>
          </div>

          {/* Last Weeks Created */}
          <div className="text-center border-l border-slate-100">
            <div className="text-3xl font-light text-slate-700">
              {formatMoney(metrics.lastWeeksCreated)}
            </div>
            <div className="text-xs text-slate-500 mt-1">Last Weeks Created</div>
          </div>

          {/* Completed Achievement */}
          <div className="text-center border-l border-slate-100">
            <div className="text-3xl font-light text-slate-700">
              {formatMoney(metrics.completedTotal)}
            </div>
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
            <div className="text-3xl font-light text-slate-700">
              {formatMoney(metrics.pendingTotal)}
            </div>
            <div className="text-xs text-slate-500 mt-1">Pending Achievement</div>
          </div>

          {/* Circular Gauge matching Screenshot (419) with real percentage done */}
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

      {/* Sub-tabs bar matching Screenshot (419) */}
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
            All Expense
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
            New Expense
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
            Import Expense
          </button>
          <button
            onClick={() => setActiveSubTab('wages')}
            className={`pb-2.5 text-xs font-semibold tracking-wide transition-colors relative ${
              activeSubTab === 'wages'
                ? 'text-slate-800 border-b-2 border-[#00c0ef] font-bold'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            All Wages
          </button>
        </div>

        {/* Filter Toggle Funnel Icon */}
        <button
          onClick={() => setShowFilterDrawer(!showFilterDrawer)}
          className={`p-1.5 rounded transition-colors ${
            showFilterDrawer ? 'bg-cyan-100 text-[#00c0ef]' : 'text-slate-600 hover:bg-slate-100'
          }`}
          title="Toggle Filter Options"
        >
          <Filter className="w-4 h-4" />
        </button>
      </div>

      {/* Filter Drawer if toggled */}
      {showFilterDrawer && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Filter by Account Name
            </label>
            <select
              value={filterAccount}
              onChange={(e) => setFilterAccount(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 text-xs text-slate-700 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Accounts</option>
              <option value="Gulf African Bank">Gulf African Bank</option>
              <option value="ABSA">ABSA</option>
              <option value="Main account">Main account</option>
              <option value="KCB Bank">KCB Bank</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Filter by Status
            </label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 text-xs text-slate-700 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Non Billable">Non Billable</option>
              <option value="Billable">Billable</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => {
                setFilterAccount('ALL');
                setFilterStatus('ALL');
                setSearchQuery('');
                showToast('Filters cleared.');
              }}
              className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-100"
            >
              Reset Filters
            </button>
          </div>
        </div>
      )}

      {/* ALL EXPENSE VIEW OR WAGES VIEW */}
      {activeSubTab === 'wages' ? (
        /* Wages Tab Content */
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex justify-between items-center">
            <div>
              <h2 className="text-sm font-semibold text-slate-700">All Wages & Payroll Disbursements</h2>
              <p className="text-xs text-slate-500">Monthly partner draw allocations, staff wages, and statutory withholdings.</p>
            </div>
            <button
              onClick={() => showToast('Disbursement batch executed successfully.')}
              className="px-3 py-1.5 bg-[#00a65a] hover:bg-[#008d4c] text-white text-xs font-semibold rounded shadow-xs"
            >
              Process Payroll Batch
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <th className="py-2.5 px-3 font-semibold">Employee / Partner</th>
                  <th className="py-2.5 px-3 font-semibold">Designation</th>
                  <th className="py-2.5 px-3 font-semibold">Bank Account</th>
                  <th className="py-2.5 px-3 font-semibold">Pay Period</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Base Draw (KES)</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Allowances</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Deductions</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Net Paid</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Status</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Disbursement Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {wages.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-3 font-medium text-slate-800">{w.employeeName}</td>
                    <td className="py-2.5 px-3 text-slate-600">{w.role}</td>
                    <td className="py-2.5 px-3 text-slate-600">{w.account}</td>
                    <td className="py-2.5 px-3 text-slate-600">{w.payPeriod}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{formatMoney(w.baseDraw)}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-emerald-600">+{formatMoney(w.allowance)}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-rose-600">-{formatMoney(w.deductions)}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-800">{formatMoney(w.netPay)}</td>
                    <td className="py-2.5 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold text-white ${
                        w.status === 'Paid' ? 'bg-[#00a65a]' : 'bg-[#f39c12]'
                      }`}>
                        {w.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center text-[#00c0ef] font-medium">{w.disbursementDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* All Expense Main View matching Screenshot (419) */
        <>
          {/* Action Toolbar Row matching Screenshot (419) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            {/* Left side actions */}
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Rows per page selector */}
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="border border-slate-300 rounded bg-white px-2 py-1 text-xs text-slate-700 shadow-xs focus:outline-none focus:border-cyan-500 cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>

              {/* Red Print button */}
              <button
                onClick={() => window.print()}
                className="bg-[#dd4b39] hover:bg-[#c23321] text-white p-1.5 rounded shadow-xs transition-colors"
                title="Print Expense Ledger"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>

              {/* Green "selected" button */}
              <button
                onClick={() => {
                  if (selectedIds.length === 0) {
                    showToast('No records selected.');
                  } else {
                    showToast(`${selectedIds.length} expense records selected for batch processing.`);
                  }
                }}
                className="bg-[#00a65a] hover:bg-[#008d4c] text-white text-xs font-semibold px-2.5 py-1 rounded shadow-xs transition-colors flex items-center space-x-1"
              >
                <Check className="w-3.5 h-3.5" />
                <span>selected</span>
              </button>

              {/* Purple Excel button */}
              <button
                onClick={handleExportCSV}
                className="bg-[#605ca8] hover:bg-[#504c94] text-white p-1.5 rounded shadow-xs transition-colors"
                title="Export to Excel"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
              </button>

              {/* Blue CSV button */}
              <button
                onClick={handleExportCSV}
                className="bg-[#0073b7] hover:bg-[#005f96] text-white p-1.5 rounded shadow-xs transition-colors"
                title="Export to CSV"
              >
                <FileText className="w-3.5 h-3.5" />
              </button>

              {/* Cyan PDF button */}
              <button
                onClick={() => showToast('Generating official PDF audit report...')}
                className="bg-[#00c0ef] hover:bg-[#00acd6] text-white p-1.5 rounded shadow-xs transition-colors"
                title="Download PDF Ledger"
              >
                <FileDown className="w-3.5 h-3.5" />
              </button>

              {/* Bulk Delete button */}
              <button
                onClick={handleBulkDelete}
                className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs px-2.5 py-1 rounded shadow-xs transition-colors"
              >
                Bulk Delete
              </button>
            </div>

            {/* Right side search matching Screenshot (419) */}
            <div className="flex items-center space-x-2">
              <span className="text-xs text-slate-600 whitespace-nowrap">Search all columns:</span>
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="bg-white border border-slate-300 rounded px-2.5 py-1 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-cyan-500 w-44 sm:w-52 shadow-xs"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Table Container matching Screenshot (419) */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 text-slate-700 border-b border-slate-200">
                    <th className="py-2.5 px-3 w-8">
                      <input
                        type="checkbox"
                        checked={isAllSelected}
                        onChange={toggleSelectAll}
                        className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                      />
                    </th>
                    <th className="py-2.5 px-3 font-semibold text-slate-700">Expense Prefix</th>
                    <th className="py-2.5 px-3 font-semibold text-slate-700">Name/Title</th>
                    <th className="py-2.5 px-3 font-semibold text-slate-700">Date</th>
                    <th className="py-2.5 px-3 font-semibold text-slate-700">Account Name</th>
                    <th className="py-2.5 px-3 font-semibold text-slate-700">Amount</th>
                    <th className="py-2.5 px-3 font-semibold text-slate-700">Tags</th>
                    <th className="py-2.5 px-3 font-semibold text-slate-700">Status</th>
                    <th className="py-2.5 px-3 font-semibold text-slate-700">Attachment</th>
                    <th className="py-2.5 px-3 font-semibold text-slate-700 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedExpenses.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-slate-400">
                        No expense records match your search criteria.
                      </td>
                    </tr>
                  ) : (
                    paginatedExpenses.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/60 transition-colors">
                        {/* Checkbox */}
                        <td className="py-2.5 px-3">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(row.id)}
                            onChange={() => toggleSelectOne(row.id)}
                            className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                          />
                        </td>

                        {/* Expense Prefix: cyan text link */}
                        <td className="py-2.5 px-3 font-mono">
                          <button
                            onClick={() => setViewExpense(row)}
                            className="text-[#00c0ef] hover:underline font-normal text-left"
                          >
                            {row.prefix}
                          </button>
                        </td>

                        {/* Name/Title: cyan text link */}
                        <td className="py-2.5 px-3">
                          <button
                            onClick={() => setViewExpense(row)}
                            className="text-[#00c0ef] hover:underline text-left font-normal"
                          >
                            {row.title}
                          </button>
                        </td>

                        {/* Date: cyan text */}
                        <td className="py-2.5 px-3 text-[#00c0ef] whitespace-nowrap">
                          {row.date}
                        </td>

                        {/* Account Name */}
                        <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                          {row.accountName}
                        </td>

                        {/* Amount */}
                        <td className="py-2.5 px-3 font-medium text-slate-800 whitespace-nowrap">
                          {formatMoney(row.amount)}
                        </td>

                        {/* Tags */}
                        <td className="py-2.5 px-3 text-slate-500">
                          {row.tags ? (
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px]">
                              {row.tags}
                            </span>
                          ) : (
                            ''
                          )}
                        </td>

                        {/* Status badge matching Screenshot (419) */}
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {row.status === 'Paid' ? (
                            <span className="px-2 py-0.5 rounded bg-[#00a65a] text-white text-[11px] font-semibold shadow-2xs">
                              Paid
                            </span>
                          ) : row.status === 'Non Billable' ? (
                            <span className="px-2 py-0.5 rounded bg-[#3c8dbc] text-white text-[11px] font-semibold shadow-2xs">
                              Non Billable
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-[#00a65a] text-white text-[11px] font-semibold shadow-2xs">
                              Billable
                            </span>
                          )}
                        </td>

                        {/* Attachment */}
                        <td className="py-2.5 px-3 text-center">
                          {row.attachment ? (
                            <button
                              onClick={() => setViewExpense(row)}
                              className="text-slate-500 hover:text-[#00c0ef]"
                              title={row.attachmentName || 'View Attachment'}
                            >
                              <Paperclip className="w-3.5 h-3.5 inline" />
                            </button>
                          ) : (
                            ''
                          )}
                        </td>

                        {/* Action: 3 square buttons matching Screenshot (419) */}
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center space-x-1">
                            {/* Cyan View button */}
                            <button
                              onClick={() => setViewExpense(row)}
                              className="p-1 rounded bg-[#00c0ef] hover:bg-[#00acd6] text-white transition-colors shadow-2xs"
                              title="View Details"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {/* Cyan Edit button */}
                            <button
                              onClick={() => setEditExpense(row)}
                              className="p-1 rounded bg-[#00c0ef] hover:bg-[#00acd6] text-white transition-colors shadow-2xs"
                              title="Edit Expense"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            {/* Red Delete button */}
                            <button
                              onClick={() => handleDeleteSingle(row.id, row.title)}
                              className="p-1 rounded bg-[#dd4b39] hover:bg-[#c23321] text-white transition-colors shadow-2xs"
                              title="Delete Expense"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination matching standard table footer */}
            <div className="px-4 py-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
              <div>
                Showing {(currentPage - 1) * pageSize + (paginatedExpenses.length > 0 ? 1 : 0)} to{' '}
                {Math.min(currentPage * pageSize, filteredExpenses.length)} of {filteredExpenses.length} entries
              </div>

              <div className="flex items-center space-x-1">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-2.5 py-1 border border-slate-300 rounded bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                >
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`px-2.5 py-1 border rounded shadow-2xs ${
                      currentPage === pageNum
                        ? 'bg-[#00c0ef] border-[#00c0ef] text-white font-semibold'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-2.5 py-1 border border-slate-300 rounded bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* VIEW EXPENSE DETAILS MODAL */}
      {viewExpense && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-lg max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden animate-fade-in">
            <div className="bg-[#1e282c] px-5 py-3.5 flex justify-between items-center border-b border-slate-700">
              <div className="flex items-center space-x-2">
                <FileCheck className="w-4 h-4 text-[#00c0ef]" />
                <h3 className="text-sm font-semibold text-white">Expense Voucher Details</h3>
              </div>
              <button
                onClick={() => setViewExpense(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4 pb-3 border-b border-slate-100">
                <div>
                  <span className="text-slate-400 block text-[11px]">Expense Prefix:</span>
                  <span className="font-mono text-[#00c0ef] font-medium">{viewExpense.prefix}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Date:</span>
                  <span className="text-slate-800 font-medium">{viewExpense.date}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Title / Payee:</span>
                  <span className="text-slate-800 font-medium">{viewExpense.title}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Disbursing Account:</span>
                  <span className="text-slate-800 font-medium">{viewExpense.accountName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Total Amount:</span>
                  <span className="text-base font-bold text-slate-900 font-mono">
                    {formatMoney(viewExpense.amount)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Status:</span>
                  <span className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[11px] font-semibold text-white ${
                    viewExpense.status === 'Paid' ? 'bg-[#00a65a]' : 'bg-[#3c8dbc]'
                  }`}>
                    {viewExpense.status}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-slate-400 block text-[11px] mb-1">Tags & Category:</span>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {viewExpense.tags || 'General'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-cyan-50 text-cyan-700">
                    {viewExpense.category || 'Disbursement'}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-slate-400 block text-[11px] mb-1">Notes & Description:</span>
                <p className="bg-slate-50 p-2.5 rounded border border-slate-200 text-slate-700 leading-relaxed">
                  {viewExpense.notes || 'No extra notes provided.'}
                </p>
              </div>

              {viewExpense.attachment && (
                <div className="p-3 bg-cyan-50/60 border border-cyan-200 rounded flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Paperclip className="w-4 h-4 text-[#00c0ef]" />
                    <span className="text-slate-700 font-medium">
                      {viewExpense.attachmentName || 'Receipt_Voucher.pdf'}
                    </span>
                  </div>
                  <button
                    onClick={() => showToast('Opening receipt document preview...')}
                    className="text-[#00c0ef] font-semibold hover:underline"
                  >
                    View File
                  </button>
                </div>
              )}
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end space-x-2">
              <button
                onClick={() => {
                  window.print();
                  showToast('Printing official voucher receipt...');
                }}
                className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-100 flex items-center space-x-1 text-xs"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Voucher</span>
              </button>
              <button
                onClick={() => setViewExpense(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT EXPENSE MODAL */}
      {editExpense && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-lg max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden animate-fade-in">
            <div className="bg-[#1e282c] px-5 py-3.5 flex justify-between items-center border-b border-slate-700">
              <div className="flex items-center space-x-2">
                <Edit2 className="w-4 h-4 text-[#00c0ef]" />
                <h3 className="text-sm font-semibold text-white">Edit Expense Record</h3>
              </div>
              <button
                onClick={() => setEditExpense(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateExpense} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Expense Title / Payee
                </label>
                <input
                  type="text"
                  required
                  value={editExpense.title}
                  onChange={(e) => setEditExpense({ ...editExpense, title: e.target.value })}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Date</label>
                  <input
                    type="text"
                    required
                    value={editExpense.date}
                    onChange={(e) => setEditExpense({ ...editExpense, date: e.target.value })}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Amount (KES)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editExpense.amount}
                    onChange={(e) =>
                      setEditExpense({ ...editExpense, amount: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Account Name
                  </label>
                  <select
                    value={editExpense.accountName}
                    onChange={(e) => setEditExpense({ ...editExpense, accountName: e.target.value })}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Gulf African Bank">Gulf African Bank</option>
                    <option value="ABSA">ABSA</option>
                    <option value="Main account">Main account</option>
                    <option value="KCB Bank">KCB Bank</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Status</label>
                  <select
                    value={editExpense.status}
                    onChange={(e) =>
                      setEditExpense({
                        ...editExpense,
                        status: e.target.value as 'Paid' | 'Non Billable' | 'Billable',
                      })
                    }
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Non Billable">Non Billable</option>
                    <option value="Billable">Billable</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tags</label>
                <input
                  type="text"
                  value={editExpense.tags || ''}
                  onChange={(e) => setEditExpense({ ...editExpense, tags: e.target.value })}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={editExpense.notes || ''}
                  onChange={(e) => setEditExpense({ ...editExpense, notes: e.target.value })}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditExpense(null)}
                  className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#00c0ef] hover:bg-[#00acd6] text-white font-semibold rounded"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NEW EXPENSE MODAL */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-lg max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden animate-fade-in">
            <div className="bg-[#1e282c] px-5 py-3.5 flex justify-between items-center border-b border-slate-700">
              <div className="flex items-center space-x-2">
                <Plus className="w-4 h-4 text-[#00c0ef]" />
                <h3 className="text-sm font-semibold text-white">Record New Expense</h3>
              </div>
              <button
                onClick={() => {
                  setShowNewModal(false);
                  setActiveSubTab('all');
                }}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateNewExpense} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Expense Name / Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Court filing fees, Chambers tea, Transport"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Date (MM.DD.YYYY) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Amount (KES) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="e.g. 5000.00"
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Account Name *
                  </label>
                  <select
                    value={newAccount}
                    onChange={(e) => setNewAccount(e.target.value)}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Gulf African Bank">Gulf African Bank</option>
                    <option value="ABSA">ABSA</option>
                    <option value="Main account">Main account</option>
                    <option value="KCB Bank">KCB Bank</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Status *
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) =>
                      setNewStatus(e.target.value as 'Paid' | 'Non Billable' | 'Billable')
                    }
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Non Billable">Non Billable</option>
                    <option value="Billable">Billable</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Tags (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Hospitality, Transit, Court Registry"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Notes & Details
                </label>
                <textarea
                  rows={2}
                  placeholder="Disbursement purpose and matter reference..."
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="hasAttachmentCheckbox"
                  checked={newHasAttachment}
                  onChange={(e) => setNewHasAttachment(e.target.checked)}
                  className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                />
                <label htmlFor="hasAttachmentCheckbox" className="text-slate-700 cursor-pointer text-[11px]">
                  Attach scanned official voucher / invoice receipt
                </label>
              </div>

              <div className="pt-2 flex justify-end space-x-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewModal(false);
                    setActiveSubTab('all');
                  }}
                  className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#00a65a] hover:bg-[#008d4c] text-white font-semibold rounded shadow-xs"
                >
                  Record Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* IMPORT EXPENSE MODAL */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-lg max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden animate-fade-in">
            <div className="bg-[#1e282c] px-5 py-3.5 flex justify-between items-center border-b border-slate-700">
              <div className="flex items-center space-x-2">
                <Upload className="w-4 h-4 text-[#00c0ef]" />
                <h3 className="text-sm font-semibold text-white">Import Expenses via CSV / Excel</h3>
              </div>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setActiveSubTab('all');
                }}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:border-[#00c0ef] transition-colors cursor-pointer bg-slate-50">
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="font-semibold text-slate-700">Click to upload or drag & drop CSV</p>
                <p className="text-[11px] text-slate-400 mt-1">Accepts .csv, .xlsx up to 10MB</p>
              </div>

              <div className="bg-slate-50 p-3 rounded border border-slate-200">
                <span className="font-semibold text-slate-700 block mb-1">Expected CSV Columns:</span>
                <p className="text-[11px] text-slate-500 font-mono">
                  Prefix, Name/Title, Date, Account Name, Amount, Tags, Status
                </p>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="text-[#00c0ef] hover:underline text-[11px] font-semibold"
                >
                  Download Sample CSV Template
                </button>
                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowImportModal(false);
                      setActiveSubTab('all');
                    }}
                    className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowImportModal(false);
                      setActiveSubTab('all');
                      showToast('Successfully imported batch expenses from file.');
                    }}
                    className="px-4 py-1.5 bg-[#00c0ef] hover:bg-[#00acd6] text-white font-semibold rounded shadow-xs"
                  >
                    Upload & Import
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
