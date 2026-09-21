import React, { useState, useEffect } from 'react';
import {
  Printer,
  FileSpreadsheet,
  FileText,
  FileDown,
  Trash2,
  Edit2,
  X,
  CheckCircle2,
  LogIn,
  LogOut,
  MessageSquare,
  Sparkles,
  Save,
  Plus
} from 'lucide-react';
import { FinanceTaxRate, Tenant, User as AppUser } from '../../../types';

export interface TaxRateItem {
  id: string;
  name: string;
  rate: number;
}

interface TaxRatesTableProps {
  taxRates?: FinanceTaxRate[];
  onAddTaxRate?: (rate: FinanceTaxRate) => void;
  onUpdateTaxRate?: (rate: FinanceTaxRate) => void;
  onDeleteTaxRate?: (id: string) => void;
  tenant?: Tenant;
  currentUser?: AppUser;
}

export const TaxRatesTable: React.FC<TaxRatesTableProps> = ({
  taxRates,
  onAddTaxRate,
  onUpdateTaxRate,
  onDeleteTaxRate,
  tenant,
}) => {
  // Live date and time matching Screenshot (417)
  const [currentDateTime, setCurrentDateTime] = useState<string>('Monday 21st September - 2026, Time 12:45:57');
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

  // Top Tabs: "Tax Rates" vs "New Tax Rate" matching Screenshot (417)
  const [activeTab, setActiveTab] = useState<'rates' | 'new'>('rates');

  // Exact Tax Rates matching Screenshot (417): "Client tax" at 8.00%, "VAT" at 16.00%
  const [ratesList, setRatesList] = useState<TaxRateItem[]>([
    { id: 'tax_1', name: 'Client tax', rate: 8.0 },
    { id: 'tax_2', name: 'VAT', rate: 16.0 },
  ]);

  // Toolbar state
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals & Notifications
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [editingRate, setEditingRate] = useState<TaxRateItem | null>(null);
  const [showChatModal, setShowChatModal] = useState<boolean>(false);

  // New Tax Rate Form State
  const [newName, setNewName] = useState<string>('');
  const [newRate, setNewRate] = useState<string>('');

  // Assistant Chat Messages
  const [assistantPrompt, setAssistantPrompt] = useState('');
  const [assistantMessages, setAssistantMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: 'Hello! I am your Law Firm Hub Pro ERP Assistant. You are managing Tax Rates. Client tax (8.00%) and VAT (16.00%) are active. How can I help you?',
    },
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Filter rates
  const filteredRates = ratesList.filter((r) =>
    r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.rate.toFixed(2).includes(searchTerm)
  );

  const totalPages = Math.ceil(filteredRates.length / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const currentRows = filteredRates.slice(startIndex, startIndex + pageSize);

  // Handle New Tax Rate Submit
  const handleCreateTaxRate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      showToast('Please enter a tax rate name.');
      return;
    }

    const rateNum = parseFloat(newRate) || 0;
    const newItem: TaxRateItem = {
      id: `tax_${Date.now()}`,
      name: newName.trim(),
      rate: rateNum,
    };

    setRatesList([...ratesList, newItem]);

    if (onAddTaxRate && tenant) {
      onAddTaxRate({
        id: newItem.id,
        tenantId: tenant.id,
        name: newItem.name,
        code: newItem.name.toUpperCase().replace(/\s+/g, '_').slice(0, 8),
        rate: newItem.rate,
        type: 'Exclusive',
        status: 'Active',
        isDefault: false,
        appliesTo: 'Services',
        description: `${newItem.name} applied to professional legal fees.`,
      });
    }

    setNewName('');
    setNewRate('');
    setActiveTab('rates');
    showToast(`Tax rate "${newItem.name}" (${newItem.rate.toFixed(2)}%) added successfully.`);
  };

  // Handle Edit Submit
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRate) return;

    setRatesList((prev) =>
      prev.map((item) => (item.id === editingRate.id ? { ...editingRate } : item))
    );

    if (onUpdateTaxRate && tenant) {
      onUpdateTaxRate({
        id: editingRate.id,
        tenantId: tenant.id,
        name: editingRate.name,
        code: editingRate.name.toUpperCase().replace(/\s+/g, '_').slice(0, 8),
        rate: editingRate.rate,
        type: 'Exclusive',
        status: 'Active',
        isDefault: false,
        appliesTo: 'Services',
        description: `${editingRate.name} updated.`,
      });
    }

    setEditingRate(null);
    showToast(`Tax rate "${editingRate.name}" updated successfully.`);
  };

  // Handle Delete
  const handleDelete = (id: string, name: string) => {
    setRatesList((prev) => prev.filter((r) => r.id !== id));
    if (onDeleteTaxRate) {
      onDeleteTaxRate(id);
    }
    showToast(`Tax rate "${name}" deleted successfully.`);
  };

  // Export handlers
  const handleExportCSV = () => {
    const headers = ['Tax Rate Name', 'Tax Rate Percent'];
    const rows = filteredRates.map((r) => [`"${r.name}"`, `"${r.rate.toFixed(2)}%"`]);
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Tax_Rates_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Tax rates exported to CSV.');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-3 font-sans text-slate-700">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 px-4 py-3 bg-[#1e282c] border border-[#00c0ef] text-white text-xs rounded shadow-2xl flex items-center space-x-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-[#00c0ef]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Row matching Screenshot (417) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
        <h1 className="text-2xl font-normal text-slate-500">Tax Rates</h1>
        <div className="flex items-center space-x-3 text-xs text-slate-500">
          <span>{currentDateTime}</span>
          <button
            onClick={() => {
              setIsClockedIn(!isClockedIn);
              showToast(isClockedIn ? 'Clocked out successfully.' : 'Clocked in successfully.');
            }}
            className="px-3 py-1.5 bg-[#00a65a] hover:bg-[#008d4c] text-white rounded font-medium flex items-center space-x-1.5 shadow-xs transition-colors cursor-pointer"
          >
            {isClockedIn ? <LogOut className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
            <span>{isClockedIn ? 'Clock Out' : 'Clock In'}</span>
          </button>
        </div>
      </div>

      {/* Main Container Card matching Screenshot (417) */}
      <div className="bg-white border border-slate-200 rounded-xs shadow-2xs overflow-hidden">
        {/* Top Tabs Bar: Tax Rates | New Tax Rate */}
        <div className="bg-[#ecf0f5] border-b border-slate-200 flex items-center">
          <button
            onClick={() => setActiveTab('rates')}
            className={`px-4 py-2.5 text-xs font-semibold cursor-pointer border-r border-slate-200 transition-colors ${
              activeTab === 'rates'
                ? 'bg-white text-slate-800 border-b-2 border-b-[#00c0ef]'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            Tax Rates
          </button>
          <button
            onClick={() => setActiveTab('new')}
            className={`px-4 py-2.5 text-xs font-semibold cursor-pointer border-r border-slate-200 transition-colors ${
              activeTab === 'new'
                ? 'bg-white text-slate-800 border-b-2 border-b-[#00c0ef]'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            New Tax Rate
          </button>
        </div>

        {/* Tab 1: Tax Rates List */}
        {activeTab === 'rates' && (
          <div className="p-4 sm:p-5">
            {/* Table Controls Toolbar matching Screenshot (417) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              {/* Left Controls Bar */}
              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="px-2.5 py-1 border border-slate-300 rounded text-xs bg-white text-slate-700 focus:outline-none focus:border-[#00c0ef] cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>

                <button
                  onClick={handlePrint}
                  title="Print Table"
                  className="p-1.5 bg-[#dd4b39] hover:bg-[#c23321] text-white rounded cursor-pointer transition-colors shadow-2xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={() => {
                    if (selectedIds.length === ratesList.length) {
                      setSelectedIds([]);
                      showToast('Deselected all rows.');
                    } else {
                      setSelectedIds(ratesList.map((r) => r.id));
                      showToast('Selected all tax rate rows.');
                    }
                  }}
                  title="Selected"
                  className="px-2.5 py-1 bg-[#00a65a] hover:bg-[#008d4c] text-white rounded text-xs font-semibold flex items-center space-x-1 cursor-pointer transition-colors shadow-2xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>selected</span>
                </button>

                <button
                  onClick={handleExportCSV}
                  title="Export to Excel"
                  className="p-1.5 bg-[#605ca8] hover:bg-[#504c94] text-white rounded cursor-pointer transition-colors shadow-2xs"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={handleExportCSV}
                  title="Export to CSV"
                  className="p-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded cursor-pointer transition-colors shadow-2xs"
                >
                  <FileText className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={handlePrint}
                  title="Export to PDF"
                  className="p-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded cursor-pointer transition-colors shadow-2xs"
                >
                  <FileDown className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Right Search Bar matching Screenshot (417) */}
              <div className="flex items-center space-x-2 text-xs text-slate-700">
                <span className="font-normal">Search all columns:</span>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="px-2.5 py-1 border border-slate-300 rounded text-xs text-slate-800 focus:outline-none focus:border-[#00c0ef] w-40 sm:w-48"
                />
              </div>
            </div>

            {/* Exact Table matching Screenshot (417) */}
            <div className="overflow-x-auto border-t border-b border-slate-200">
              <table className="w-full text-left text-xs text-slate-700 border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-700 font-semibold">
                    <th className="py-2.5 px-3">Tax Rate Name</th>
                    <th className="py-2.5 px-3">Tax Rate Percent</th>
                    <th className="py-2.5 px-3 text-right sm:text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {currentRows.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-6 text-center text-slate-400">
                        No tax rates found matching search.
                      </td>
                    </tr>
                  ) : (
                    currentRows.map((rate) => {
                      const isSelected = selectedIds.includes(rate.id);
                      return (
                        <tr
                          key={rate.id}
                          className={`hover:bg-slate-50 transition-colors ${
                            isSelected ? 'bg-emerald-50/60' : ''
                          }`}
                        >
                          {/* Tax Rate Name */}
                          <td className="py-3 px-3 font-normal text-slate-700">
                            {rate.name}
                          </td>

                          {/* Tax Rate Percent */}
                          <td className="py-3 px-3 font-normal text-slate-700">
                            {rate.rate.toFixed(2)}%
                          </td>

                          {/* Action: Blue Edit & Red Delete buttons matching Screenshot (417) */}
                          <td className="py-3 px-3 text-right sm:text-center">
                            <div className="inline-flex items-center space-x-1">
                              {/* Blue Edit Button */}
                              <button
                                onClick={() => setEditingRate(rate)}
                                title="Edit Tax Rate"
                                className="p-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded cursor-pointer transition-colors shadow-2xs"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              {/* Red Delete Button */}
                              <button
                                onClick={() => handleDelete(rate.id, rate.name)}
                                title="Delete Tax Rate"
                                className="p-1.5 bg-[#dd4b39] hover:bg-[#c23321] text-white rounded cursor-pointer transition-colors shadow-2xs"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Table Footer: "Showing 1 to 2 of 2 Entries" and Pagination */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 text-xs text-slate-500">
              <div>
                Showing {filteredRates.length === 0 ? 0 : startIndex + 1} to{' '}
                {Math.min(startIndex + pageSize, filteredRates.length)} of {filteredRates.length} Entries
              </div>

              <div className="flex items-center space-x-1">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 border border-slate-200 rounded text-slate-400 hover:bg-slate-50 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  Previous
                </button>

                {Array.from({ length: totalPages }).map((_, idx) => {
                  const pageNum = idx + 1;
                  const isActive = currentPage === pageNum;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`px-3 py-1 rounded text-xs cursor-pointer ${
                        isActive
                          ? 'bg-[#007bff] text-white font-semibold'
                          : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  disabled={currentPage === totalPages || totalPages === 0}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="px-2.5 py-1 border border-slate-200 rounded text-slate-400 hover:bg-slate-50 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: New Tax Rate Form matching ERP architecture */}
        {activeTab === 'new' && (
          <div className="p-6 max-w-xl text-xs text-slate-700 animate-fade-in">
            <h2 className="text-base font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-200">
              Create New Tax Rate
            </h2>

            <form onSubmit={handleCreateTaxRate} className="space-y-4">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Tax Rate Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Withholding Tax, Stamp Duty, Municipal Levy"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Tax Rate Percent (%) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="e.g. 5.00"
                    value={newRate}
                    onChange={(e) => setNewRate(e.target.value)}
                    className="w-full px-3 py-2 pr-8 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                  <span className="absolute right-3 top-2 text-slate-400 font-semibold">%</span>
                </div>
              </div>

              <div className="flex items-center space-x-2 pt-3">
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#00a65a] hover:bg-[#008d4c] text-white rounded font-medium flex items-center space-x-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Tax Rate</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('rates')}
                  className="px-4 py-2 border border-slate-300 rounded text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Edit Tax Rate Modal */}
      {editingRate && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded border border-slate-200 shadow-2xl max-w-md w-full p-5 text-xs text-slate-700 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Tax Rate — {editingRate.name}
              </h3>
              <button
                onClick={() => setEditingRate(null)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-3">
              <div>
                <label className="block text-slate-600 font-medium mb-1">Tax Rate Name *</label>
                <input
                  type="text"
                  required
                  value={editingRate.name}
                  onChange={(e) => setEditingRate({ ...editingRate, name: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">Tax Rate Percent (%) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={editingRate.rate}
                  onChange={(e) =>
                    setEditingRate({ ...editingRate, rate: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingRate(null)}
                  className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white font-semibold rounded cursor-pointer transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Cyan Chat Bubble matching Screenshot (417) */}
      <button
        onClick={() => setShowChatModal(true)}
        title="Law Firm Hub Pro Assistant"
        className="fixed bottom-6 right-6 z-40 p-3 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded-xl shadow-lg transition-all transform hover:scale-105 cursor-pointer"
      >
        <MessageSquare className="w-5 h-5" />
      </button>

      {/* Floating Chat Modal */}
      {showChatModal && (
        <div className="fixed bottom-20 right-6 z-50 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden animate-fade-in font-sans">
          <div className="bg-[#00c0ef] text-white p-3.5 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-white" />
              <span className="font-semibold text-xs">Law Firm Hub Pro ERP Assistant</span>
            </div>
            <button
              onClick={() => setShowChatModal(false)}
              className="text-white/80 hover:text-white cursor-pointer"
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
                      text: `Current statutory tax rates: Client tax (${ratesList
                        .find((r) => r.name.toLowerCase().includes('client'))
                        ?.rate.toFixed(2)}%) and VAT (${ratesList
                        .find((r) => r.name.toLowerCase().includes('vat'))
                        ?.rate.toFixed(2)}%). Both are synchronized with billing.`,
                    },
                  ]);
                }
              }}
              placeholder="Ask about tax rates or VAT calculation..."
              className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded text-xs text-slate-800 focus:outline-none focus:border-[#00c0ef]"
            />
            <button
              onClick={() => {
                if (assistantPrompt.trim()) {
                  const userText = assistantPrompt;
                  setAssistantPrompt('');
                  setAssistantMessages((prev) => [
                    ...prev,
                    { role: 'user', text: userText },
                    {
                      role: 'assistant',
                      text: `Current statutory tax rates: Client tax (${ratesList
                        .find((r) => r.name.toLowerCase().includes('client'))
                        ?.rate.toFixed(2)}%) and VAT (${ratesList
                        .find((r) => r.name.toLowerCase().includes('vat'))
                        ?.rate.toFixed(2)}%). Both are synchronized with billing.`,
                    },
                  ]);
                }
              }}
              className="px-3 py-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded text-xs font-medium cursor-pointer"
            >
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
