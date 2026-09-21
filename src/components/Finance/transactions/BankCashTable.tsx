import React, { useState, useMemo } from 'react';
import {
  Printer,
  FileSpreadsheet,
  FileText,
  FileDown,
  Pencil,
  Trash2,
  LogIn,
  CheckCircle2,
  PlusCircle,
  X
} from 'lucide-react';
import { Tenant, User as AppUser, Matter } from '../../../types';

export interface BankCashAccountItem {
  id: string;
  name: string;
  description: string;
  accountNumber: string;
  phone: string;
  balance: number;
}

interface BankCashTableProps {
  tenant?: Tenant;
  currentUser?: AppUser;
  matters?: Matter[];
}

export const BankCashTable: React.FC<BankCashTableProps> = () => {
  // Active Tab: 'all' (All Accounts) or 'new' (New Account)
  const [activeTab, setActiveTab] = useState<'all' | 'new'>('all');

  // Master Data: 3 accounts matching Screenshot (432)
  const [accounts, setAccounts] = useState<BankCashAccountItem[]>([
    {
      id: 'acc-1',
      name: 'Gulf African Bank',
      description: 'Kezo innovation Gulf African Bank',
      accountNumber: '',
      phone: '',
      balance: -478770.00
    },
    {
      id: 'acc-2',
      name: 'ABSA',
      description: '',
      accountNumber: '',
      phone: '',
      balance: -9479450.00
    },
    {
      id: 'acc-3',
      name: 'Main account',
      description: '',
      accountNumber: '',
      phone: '',
      balance: 18737345.20
    }
  ]);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Edit / Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState<string>('');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formAccountNumber, setFormAccountNumber] = useState<string>('');
  const [formPhone, setFormPhone] = useState<string>('');
  const [formBalance, setFormBalance] = useState<string>('');

  // Delete modal state
  const [accountToDelete, setAccountToDelete] = useState<BankCashAccountItem | null>(null);

  // Toast Notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Currency Formatter matching Screenshot (432): "KES -478,770.00" / "KES 18,737,345.20"
  const formatKES = (val: number): string => {
    const formatted = val.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return `KES ${formatted}`;
  };

  // Filter accounts by search query
  const filteredAccounts = useMemo(() => {
    if (!searchQuery.trim()) return accounts;
    const q = searchQuery.toLowerCase();
    return accounts.filter((acc) => {
      const matchName = acc.name.toLowerCase().includes(q);
      const matchDesc = acc.description.toLowerCase().includes(q);
      const matchNum = acc.accountNumber.toLowerCase().includes(q);
      const matchPhone = acc.phone.toLowerCase().includes(q);
      const matchBal = acc.balance.toString().includes(q);
      return matchName || matchDesc || matchNum || matchPhone || matchBal;
    });
  }, [accounts, searchQuery]);

  // Paginated accounts
  const totalEntries = filteredAccounts.length;
  const totalPages = Math.ceil(totalEntries / pageSize) || 1;
  const paginatedAccounts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredAccounts.slice(start, start + pageSize);
  }, [filteredAccounts, currentPage, pageSize]);

  // Reset Form
  const resetForm = () => {
    setFormName('');
    setFormDescription('');
    setFormAccountNumber('');
    setFormPhone('');
    setFormBalance('');
    setEditingId(null);
  };

  // Handle Save (Add or Update)
  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      showToast('Account name is required');
      return;
    }

    const numBalance = parseFloat(formBalance) || 0;

    if (editingId) {
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.id === editingId
            ? {
                ...acc,
                name: formName.trim(),
                description: formDescription.trim(),
                accountNumber: formAccountNumber.trim(),
                phone: formPhone.trim(),
                balance: numBalance
              }
            : acc
        )
      );
      showToast(`Account "${formName}" updated successfully`);
    } else {
      const newAcc: BankCashAccountItem = {
        id: `acc-${Date.now()}`,
        name: formName.trim(),
        description: formDescription.trim(),
        accountNumber: formAccountNumber.trim(),
        phone: formPhone.trim(),
        balance: numBalance
      };
      setAccounts((prev) => [...prev, newAcc]);
      showToast(`New account "${formName}" created successfully`);
    }

    resetForm();
    setActiveTab('all');
  };

  // Start Edit
  const handleStartEdit = (acc: BankCashAccountItem) => {
    setEditingId(acc.id);
    setFormName(acc.name);
    setFormDescription(acc.description);
    setFormAccountNumber(acc.accountNumber);
    setFormPhone(acc.phone);
    setFormBalance(acc.balance.toString());
    setActiveTab('new');
  };

  // Confirm Delete
  const handleConfirmDelete = () => {
    if (!accountToDelete) return;
    setAccounts((prev) => prev.filter((a) => a.id !== accountToDelete.id));
    showToast(`Account "${accountToDelete.name}" deleted successfully`);
    setAccountToDelete(null);
  };

  // Export to CSV
  const handleExportCSV = () => {
    const headers = ['Accounts', 'Description', 'Account Number', 'Phone', 'Balance'];
    const rows = filteredAccounts.map((a) => [
      `"${a.name}"`,
      `"${a.description}"`,
      `"${a.accountNumber}"`,
      `"${a.phone}"`,
      a.balance.toFixed(2)
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Bank_Cash_Accounts_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Accounts exported to CSV');
  };

  const handleExportExcel = () => {
    handleExportCSV();
    showToast('Accounts exported to Excel');
  };

  const handleExportPDF = () => {
    window.print();
    showToast('Preparing PDF export...');
  };

  return (
    <div className="space-y-4 text-slate-800">
      {/* Toast message notification */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 bg-[#00a65a] text-white px-4 py-2.5 rounded-lg shadow-lg flex items-center space-x-2 text-xs font-semibold animate-fade-in">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER BAR matching Screenshot (432) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <div>
          <h2 className="text-xl font-normal text-slate-700">Bank & Cash</h2>
        </div>
        <div className="flex items-center space-x-3 text-xs text-slate-500">
          <span className="hidden md:inline">Monday 21st September - 2026, Time 13:43:12</span>
          <button
            onClick={() => showToast('Clocked in successfully')}
            className="bg-[#00a65a] hover:bg-[#008d4c] text-white text-xs font-semibold px-3 py-1.5 rounded flex items-center space-x-1.5 shadow-xs transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Clock In</span>
          </button>
        </div>
      </div>

      {/* MAIN CONTAINER WITH TOP TABS matching Screenshot (432) */}
      <div className="bg-white border border-gray-200 shadow-sm rounded-none">
        {/* Top Tabs: All Accounts vs New Account */}
        <div className="flex items-center bg-[#f4f6f9] border-b border-gray-200 px-4 pt-2">
          <button
            onClick={() => {
              setActiveTab('all');
              resetForm();
            }}
            className={`px-4 py-2.5 text-xs font-medium border-t-2 transition-colors ${
              activeTab === 'all'
                ? 'bg-white border-t-[#00c0ef] text-gray-800 font-semibold shadow-xs -mb-[1px] border-l border-r border-gray-200'
                : 'border-t-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            All Accounts
          </button>
          <button
            onClick={() => setActiveTab('new')}
            className={`px-4 py-2.5 text-xs font-medium border-t-2 transition-colors ${
              activeTab === 'new'
                ? 'bg-white border-t-[#00c0ef] text-gray-800 font-semibold shadow-xs -mb-[1px] border-l border-r border-gray-200'
                : 'border-t-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            {editingId ? 'Edit Account' : 'New Account'}
          </button>
        </div>

        {/* TAB 1: ALL ACCOUNTS matching Screenshot (432) */}
        {activeTab === 'all' && (
          <div className="p-4 space-y-4">
            {/* Toolbar matching Screenshot (432) */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Left Action & Export Buttons */}
              <div className="flex items-center space-x-1.5">
                {/* 10 Dropdown */}
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="border border-gray-300 rounded px-2 py-1 text-xs text-gray-700 bg-white focus:outline-none focus:border-[#3c8dbc]"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>

                {/* Red Print Button */}
                <button
                  onClick={() => window.print()}
                  title="Print"
                  className="bg-[#dd4b39] hover:bg-[#c23321] text-white p-1.5 rounded flex items-center justify-center transition-colors shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                </button>

                {/* Green "selected" Button */}
                <button
                  onClick={() => showToast('Printing selected accounts...')}
                  title="Print Selected"
                  className="bg-[#00a65a] hover:bg-[#008d4c] text-white px-2.5 py-1 text-xs rounded flex items-center space-x-1 transition-colors shadow-xs"
                >
                  <Printer className="w-3 h-3" />
                  <span className="text-[11px]">selected</span>
                </button>

                {/* Purple Excel Button */}
                <button
                  onClick={handleExportExcel}
                  title="Export Excel"
                  className="bg-[#605ca8] hover:bg-[#524e96] text-white p-1.5 rounded flex items-center justify-center transition-colors shadow-xs"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                </button>

                {/* Blue CSV Button */}
                <button
                  onClick={handleExportCSV}
                  title="Export CSV"
                  className="bg-[#0073b7] hover:bg-[#005f96] text-white p-1.5 rounded flex items-center justify-center transition-colors shadow-xs"
                >
                  <FileText className="w-3.5 h-3.5" />
                </button>

                {/* Cyan PDF Button */}
                <button
                  onClick={handleExportPDF}
                  title="Export PDF"
                  className="bg-[#00c0ef] hover:bg-[#00a7d0] text-white p-1.5 rounded flex items-center justify-center transition-colors shadow-xs"
                >
                  <FileDown className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Right Search Input */}
              <div className="flex items-center space-x-2">
                <label className="text-xs text-gray-700 font-normal">Search all columns:</label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="border border-gray-300 rounded px-2.5 py-1 text-xs text-gray-800 bg-white focus:outline-none focus:border-[#3c8dbc] w-44 sm:w-56"
                />
              </div>
            </div>

            {/* Table matching Screenshot (432) */}
            <div className="overflow-x-auto border border-gray-100">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-700 bg-white">
                    <th className="py-2.5 px-4 font-semibold">Accounts</th>
                    <th className="py-2.5 px-4 font-semibold">Description</th>
                    <th className="py-2.5 px-4 font-semibold">Account Number</th>
                    <th className="py-2.5 px-4 font-semibold">Phone</th>
                    <th className="py-2.5 px-4 font-semibold">Balance</th>
                    <th className="py-2.5 px-4 font-semibold text-center w-24">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedAccounts.map((acc) => (
                    <tr key={acc.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="py-3 px-4 text-gray-800 font-normal whitespace-nowrap">{acc.name}</td>
                      <td className="py-3 px-4 text-gray-600 font-normal">{acc.description || ''}</td>
                      <td className="py-3 px-4 text-gray-600 font-normal whitespace-nowrap">{acc.accountNumber || ''}</td>
                      <td className="py-3 px-4 text-gray-600 font-normal whitespace-nowrap">{acc.phone || ''}</td>
                      <td className="py-3 px-4 text-gray-800 font-normal font-sans whitespace-nowrap">
                        {formatKES(acc.balance)}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center space-x-1.5">
                          {/* Blue Edit Button */}
                          <button
                            onClick={() => handleStartEdit(acc)}
                            title="Edit Account"
                            className="bg-[#3c8dbc] hover:bg-[#367fa9] text-white p-1 rounded transition-colors shadow-xs"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          {/* Red Delete Button */}
                          <button
                            onClick={() => setAccountToDelete(acc)}
                            title="Delete Account"
                            className="bg-[#dd4b39] hover:bg-[#c23321] text-white p-1 rounded transition-colors shadow-xs"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {paginatedAccounts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-gray-500">
                        No accounts found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer matching Screenshot (432) */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-gray-600">
              <div>
                Showing {totalEntries > 0 ? (currentPage - 1) * pageSize + 1 : 0} to{' '}
                {Math.min(currentPage * pageSize, totalEntries)} of {totalEntries} Entries
              </div>
              <div className="flex items-center space-x-1 select-none">
                <button
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1 rounded border border-gray-300 text-gray-500 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed bg-white"
                >
                  Previous
                </button>
                <button
                  className="px-3 py-1 rounded border bg-[#3c8dbc] border-[#3c8dbc] text-white font-bold"
                >
                  1
                </button>
                <button
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages || totalEntries === 0}
                  className="px-3 py-1 rounded border border-gray-300 text-gray-500 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed bg-white"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: NEW / EDIT ACCOUNT */}
        {activeTab === 'new' && (
          <div className="p-6 max-w-2xl">
            <h3 className="text-sm font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">
              {editingId ? 'Edit Account' : 'Create New Account'}
            </h3>
            <form onSubmit={handleSaveAccount} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  Account Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Standard Chartered Bank"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-gray-800 bg-white focus:outline-none focus:border-[#3c8dbc]"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1">Description</label>
                <input
                  type="text"
                  placeholder="e.g. Primary Operating Chambers Account"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-gray-800 bg-white focus:outline-none focus:border-[#3c8dbc]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Account Number</label>
                  <input
                    type="text"
                    placeholder="e.g. 010204928100"
                    value={formAccountNumber}
                    onChange={(e) => setFormAccountNumber(e.target.value)}
                    className="w-full border border-gray-300 rounded px-3 py-2 text-gray-800 bg-white focus:outline-none focus:border-[#3c8dbc]"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Phone</label>
                  <input
                    type="text"
                    placeholder="e.g. +254 700 000 000"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full border border-gray-300 rounded px-3 py-2 text-gray-800 bg-white focus:outline-none focus:border-[#3c8dbc]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  Balance (KES) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={formBalance}
                  onChange={(e) => setFormBalance(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-gray-800 bg-white focus:outline-none focus:border-[#3c8dbc]"
                />
              </div>

              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="submit"
                  className="bg-[#00a65a] hover:bg-[#008d4c] text-white font-semibold px-4 py-2 rounded transition-colors shadow-xs"
                >
                  {editingId ? 'Update Account' : 'Save Account'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setActiveTab('all');
                  }}
                  className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium px-4 py-2 rounded transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* CONFIRM DELETE MODAL */}
      {accountToDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-lg border border-gray-200 p-6 max-w-sm w-full space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <h4 className="text-sm font-bold text-gray-800">Confirm Deletion</h4>
              <button
                onClick={() => setAccountToDelete(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-gray-600">
              Are you sure you want to delete the account{' '}
              <strong className="text-gray-900">{accountToDelete.name}</strong>? This action cannot be
              undone.
            </p>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => setAccountToDelete(null)}
                className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-xs font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-3 py-1.5 bg-[#dd4b39] hover:bg-[#c23321] text-white rounded text-xs font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
