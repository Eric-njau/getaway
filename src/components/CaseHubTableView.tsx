import React, { useState, useMemo } from 'react';
import {
  Printer,
  Check,
  FileSpreadsheet,
  FileText,
  FileDown,
  Trash2,
  Filter,
  Plus,
  Search,
  ChevronDown,
  HelpCircle,
  User,
  Eye,
  Copy,
  Pencil,
  X,
  MessageSquare,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Scale,
  Calendar,
  Building,
  Gavel,
  Shield
} from 'lucide-react';
import { CaseHubItem, INITIAL_CASES_DATA } from '../data/mockCaseHubData';
import { Tenant, User as UserType, Matter } from '../types';

interface CaseHubTableViewProps {
  tenant: Tenant;
  currentUser: UserType;
  matters?: Matter[];
  isCloudMode?: boolean;
  onCreateMatter?: (matter: Matter) => void;
  onOpenNewCaseModal?: () => void;
  onSelectCaseForDossier?: (caseItem: CaseHubItem) => void;
}

function mapMatterToCaseHubItem(m: Matter): CaseHubItem {
  return {
    id: m.id,
    name: m.title,
    category: (m.practiceArea as CaseHubItem['category']) || 'Civil Case',
    tags: m.conflictStatus === 'Pending Review' ? ['Pending Review'] : [],
    client: m.clientName,
    endDate: m.openedDate || new Date().toISOString().split('T')[0],
    assignedType: 'lawyers',
    assignedAvatars: m.assignedCounsel?.map((c) => c.name) || [],
    status:
      m.status === 'Closed' || m.status === 'Settled'
        ? 'Closed'
        : 'Case Opening & Documentation',
    progress: m.status === 'Closed' || m.status === 'Settled' ? 100 : 35,
    docketNumber: m.matterNumber,
    court: String(m.customFields?.presiding_judge || 'Presiding Court'),
  };
}

export const CaseHubTableView: React.FC<CaseHubTableViewProps> = ({
  tenant,
  currentUser,
  matters = [],
  isCloudMode = false,
  onCreateMatter,
  onOpenNewCaseModal,
  onSelectCaseForDossier
}) => {
  // Cases state: strictly tenant-scoped matters in Cloud Mode; fallback to demo list in Sandbox
  const [cases, setCases] = useState<CaseHubItem[]>(
    isCloudMode ? matters.map(mapMatterToCaseHubItem) : INITIAL_CASES_DATA
  );

  React.useEffect(() => {
    if (isCloudMode) {
      setCases(matters.map(mapMatterToCaseHubItem));
    } else {
      setCases(INITIAL_CASES_DATA);
    }
  }, [isCloudMode, matters, tenant.id]);

  // Sub-tabs: 'all' | 'new' | 'import'
  const [activeSubTab, setActiveSubTab] = useState<'all' | 'new' | 'import'>('all');

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('All');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('All');
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);

  // Pagination
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Checkbox Selection
  const [selectedCaseIds, setSelectedCaseIds] = useState<string[]>([]);

  // Modals & Panels
  const [activeDossierCase, setActiveDossierCase] = useState<CaseHubItem | null>(null);
  const [editingCase, setEditingCase] = useState<CaseHubItem | null>(null);
  const [showNewCaseModal, setShowNewCaseModal] = useState<boolean>(false);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);
  const [showChatWidget, setShowChatWidget] = useState<boolean>(false);
  const [statusDropdownOpenId, setStatusDropdownOpenId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New Case Form State
  const [newCaseName, setNewCaseName] = useState('');
  const [newCaseCategory, setNewCaseCategory] = useState<CaseHubItem['category']>('Civil Case');
  const [newCaseClient, setNewCaseClient] = useState('');
  const [newCaseEndDate, setNewCaseEndDate] = useState('05.08.2026');
  const [newCaseAssignedType, setNewCaseAssignedType] = useState<'everyone' | 'lawyers'>('everyone');
  const [newCaseStatus, setNewCaseStatus] = useState<CaseHubItem['status']>('Case Opening & Documentation');
  const [newCaseCourt, setNewCaseCourt] = useState('Milimani Commercial Courts');
  const [newCaseDocket, setNewCaseDocket] = useState('');

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Filtered cases
  const filteredCases = useMemo(() => {
    return cases.filter((c) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.client.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.status.toLowerCase().includes(q) ||
        (c.docketNumber && c.docketNumber.toLowerCase().includes(q));

      const matchesCategory =
        selectedCategoryFilter === 'All' || c.category === selectedCategoryFilter;

      const matchesStatus =
        selectedStatusFilter === 'All' || c.status === selectedStatusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [cases, searchQuery, selectedCategoryFilter, selectedStatusFilter]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredCases.length / pageSize) || 1;
  const paginatedCases = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCases.slice(start, start + pageSize);
  }, [filteredCases, currentPage, pageSize]);

  // Toggle selection
  const toggleSelectAll = () => {
    if (selectedCaseIds.length === paginatedCases.length && paginatedCases.length > 0) {
      setSelectedCaseIds([]);
    } else {
      setSelectedCaseIds(paginatedCases.map((c) => c.id));
    }
  };

  const toggleSelectCase = (id: string) => {
    setSelectedCaseIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Bulk Delete
  const handleBulkDelete = () => {
    if (selectedCaseIds.length === 0) {
      triggerToast('Please select at least one case to delete');
      return;
    }
    const count = selectedCaseIds.length;
    setCases((prev) => prev.filter((c) => !selectedCaseIds.includes(c.id)));
    setSelectedCaseIds([]);
    triggerToast(`Successfully deleted ${count} case(s)`);
  };

  // Delete Single Case
  const handleDeleteCase = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete case: "${name}"?`)) {
      setCases((prev) => prev.filter((c) => c.id !== id));
      setSelectedCaseIds((prev) => prev.filter((i) => i !== id));
      triggerToast(`Case "${name}" has been deleted`);
    }
  };

  // Duplicate / Copy
  const handleDuplicateCase = (caseItem: CaseHubItem) => {
    const copyItem: CaseHubItem = {
      ...caseItem,
      id: `case-${Date.now()}`,
      name: `${caseItem.name} (Copy)`,
      docketNumber: caseItem.docketNumber ? `${caseItem.docketNumber}-DUP` : undefined
    };
    setCases((prev) => [copyItem, ...prev]);
    triggerToast(`Duplicated "${caseItem.name}" to docket list`);
  };

  // Change Status
  const handleStatusChange = (id: string, newStatus: CaseHubItem['status']) => {
    setCases((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c))
    );
    setStatusDropdownOpenId(null);
    triggerToast(`Status updated to ${newStatus}`);
  };

  // Save New Case
  const handleCreateCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCaseName.trim() || !newCaseClient.trim()) {
      triggerToast('Case name and client are required');
      return;
    }

    const newItem: CaseHubItem = {
      id: `case-${Date.now()}`,
      name: newCaseName.trim(),
      category: newCaseCategory,
      tags: [],
      client: newCaseClient.trim(),
      endDate: newCaseEndDate,
      assignedType: newCaseAssignedType,
      assignedAvatars: newCaseAssignedType === 'lawyers' ? [currentUser.name] : undefined,
      status: newCaseStatus,
      progress: newCaseStatus === 'Case Opening & Documentation' ? 15 : 40,
      docketNumber: newCaseDocket || `DOCK/${Math.floor(100 + Math.random() * 900)}/2026`,
      court: newCaseCourt,
      judge: 'High Court Assigned Bench'
    };

    setCases((prev) => [newItem, ...prev]);
    if (isCloudMode && onCreateMatter) {
      onCreateMatter({
        id: `mat_${Date.now()}`,
        tenantId: tenant.id,
        matterNumber: newItem.docketNumber || `CASE-${Date.now()}`,
        title: newItem.name,
        practiceArea: newItem.category,
        clientId: `cli_${Date.now()}`,
        clientName: newItem.client,
        status: 'Active',
        assignedCounsel: [{ id: currentUser.id, name: currentUser.name, role: currentUser.role }],
        parties: [{ id: `pty_${Date.now()}`, name: newItem.client, role: 'Client', isAdverse: false }],
        courtMilestones: [],
        conflictStatus: 'Cleared',
        openedDate: new Date().toISOString().split('T')[0],
        customFields: { presiding_judge: newCaseCourt },
        trustBalance: 0,
        operatingBalance: 0,
        unbilledWIP: 0,
      });
    }
    setShowNewCaseModal(false);
    setActiveSubTab('all');
    setNewCaseName('');
    setNewCaseClient('');
    triggerToast(`New Case "${newItem.name}" registered successfully`);
  };

  // Save Edited Case
  const handleSaveEditCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCase) return;

    setCases((prev) =>
      prev.map((c) => (c.id === editingCase.id ? editingCase : c))
    );
    setEditingCase(null);
    triggerToast(`Case "${editingCase.name}" updated successfully`);
  };

  // Export functions
  const handleExportCSV = () => {
    const headers = ['Case Name', 'Category', 'Client', 'End Date', 'Status', 'Docket'];
    const rows = filteredCases.map((c) => [
      `"${c.name.replace(/"/g, '""')}"`,
      `"${c.category}"`,
      `"${c.client.replace(/"/g, '""')}"`,
      `"${c.endDate}"`,
      `"${c.status}"`,
      `"${c.docketNumber || ''}"`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `cases_export_${tenant.slug || 'lawfirm'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast(`Exported ${filteredCases.length} cases to CSV`);
  };

  const handleExportExcel = () => {
    handleExportCSV();
  };

  const handleExportPDF = () => {
    setShowPrintModal(true);
  };

  // Helper for Status Badge styling
  const getStatusBadgeStyle = (status: CaseHubItem['status']) => {
    switch (status) {
      case 'Case Opening & Documentation':
        return 'bg-[#3B82F6] hover:bg-[#2563EB] text-white'; // Blue
      case 'Discovery':
      case 'Post-Trial':
        return 'bg-[#F97316] hover:bg-[#EA580C] text-white'; // Orange
      case 'Pleadings & Filings':
        return 'bg-[#0284C7] hover:bg-[#0369A1] text-white'; // Cyan/Sky
      case 'Trial':
        return 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white'; // Royal Blue
      case 'Closed':
        return 'bg-[#64748B] hover:bg-[#475569] text-white'; // Slate Gray
      default:
        return 'bg-[#3B82F6] text-white';
    }
  };

  return (
    <div className="space-y-4 font-sans text-slate-800">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-lg shadow-xl text-xs flex items-center space-x-2 border border-slate-700 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Container Card */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        {/* ========================================================================= */}
        {/* 1. TOP SUB-HEADER BAND (Matching Screenshot 396) */}
        {/* ========================================================================= */}
        <div className="bg-[#EBF5F7] px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
          {/* Sub-Tabs */}
          <div className="flex items-center space-x-6 text-xs">
            <button
              onClick={() => setActiveSubTab('all')}
              className={`font-semibold transition-colors pb-0.5 ${
                activeSubTab === 'all'
                  ? 'text-cyan-700 font-bold border-b-2 border-cyan-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Cases
            </button>

            <button
              onClick={() => {
                setActiveSubTab('new');
                setShowNewCaseModal(true);
              }}
              className={`font-medium transition-colors pb-0.5 ${
                activeSubTab === 'new'
                  ? 'text-cyan-700 font-bold border-b-2 border-cyan-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              New Case
            </button>

            <button
              onClick={() => {
                setActiveSubTab('import');
                setShowImportModal(true);
              }}
              className={`font-medium transition-colors pb-0.5 ${
                activeSubTab === 'import'
                  ? 'text-cyan-700 font-bold border-b-2 border-cyan-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Import Cases
            </button>
          </div>

          {/* Filter Funnel Icon Button [ Y ] */}
          <div className="relative">
            <button
              onClick={() => setShowFilterDrawer(!showFilterDrawer)}
              title="Toggle Filter Panel"
              className={`w-7 h-7 bg-white border rounded flex items-center justify-center text-slate-600 hover:text-slate-900 transition-colors shadow-2xs ${
                showFilterDrawer || selectedCategoryFilter !== 'All' || selectedStatusFilter !== 'All'
                  ? 'border-cyan-500 text-cyan-700 bg-cyan-50/50'
                  : 'border-slate-300'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
            </button>

            {/* Filter Dropdown Popover */}
            {showFilterDrawer && (
              <div className="absolute right-0 top-8 z-30 w-72 bg-white rounded-lg border border-slate-200 shadow-xl p-3.5 text-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="font-bold text-slate-800">Filter Cases</span>
                  <button
                    onClick={() => setShowFilterDrawer(false)}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 font-medium mb-1">Category</label>
                  <select
                    value={selectedCategoryFilter}
                    onChange={(e) => {
                      setSelectedCategoryFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-800"
                  >
                    <option value="All">All Categories</option>
                    <option value="Civil Case">Civil Case</option>
                    <option value="Family Law Case">Family Law Case</option>
                    <option value="Tribunal">Tribunal</option>
                    <option value="Environmental Law Case">Environmental Law Case</option>
                    <option value="Commercial Case">Commercial Case</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 font-medium mb-1">Status</label>
                  <select
                    value={selectedStatusFilter}
                    onChange={(e) => {
                      setSelectedStatusFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-800"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Case Opening & Documentation">Case Opening & Documentation</option>
                    <option value="Pleadings & Filings">Pleadings & Filings</option>
                    <option value="Discovery">Discovery</option>
                    <option value="Trial">Trial</option>
                    <option value="Post-Trial">Post-Trial</option>
                  </select>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => {
                      setSelectedCategoryFilter('All');
                      setSelectedStatusFilter('All');
                      setCurrentPage(1);
                    }}
                    className="text-cyan-600 hover:text-cyan-700 font-medium text-[11px]"
                  >
                    Reset Filters
                  </button>
                  <button
                    onClick={() => setShowFilterDrawer(false)}
                    className="px-2.5 py-1 bg-cyan-600 text-white rounded text-xs font-semibold"
                  >
                    Apply
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 2. ACTIONS TOOLBAR BAR (Matching Screenshot 396) */}
        {/* ========================================================================= */}
        <div className="p-3.5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white">
          {/* Left Controls: Page size, Red Print, Green selected, Purple/Blue/Cyan export, Bulk Delete */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Page Size Selector: [ 10 v ] */}
            <div className="relative inline-block">
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="appearance-none bg-white border border-slate-300 rounded px-3 py-1 pr-6 text-xs font-medium text-slate-700 hover:border-slate-400 focus:outline-none focus:border-cyan-500 cursor-pointer shadow-2xs"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

            {/* Red Print Icon Button */}
            <button
              onClick={() => setShowPrintModal(true)}
              title="Print Cases List"
              className="w-7 h-7 bg-[#DC3545] hover:bg-[#C82333] text-white rounded flex items-center justify-center transition-colors shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>

            {/* Green Selected Button / Pill */}
            <button
              onClick={toggleSelectAll}
              title={selectedCaseIds.length > 0 ? 'Clear selection' : 'Select all'}
              className="h-7 px-2.5 bg-[#28A745] hover:bg-[#218838] text-white rounded text-xs font-medium flex items-center space-x-1 transition-colors shadow-2xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{selectedCaseIds.length > 0 ? `${selectedCaseIds.length} selected` : 'selected'}</span>
            </button>

            {/* Purple Excel / Spreadsheet Button */}
            <button
              onClick={handleExportExcel}
              title="Export Excel / Spreadsheet"
              className="w-7 h-7 bg-[#6F42C1] hover:bg-[#59339D] text-white rounded flex items-center justify-center transition-colors shadow-2xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
            </button>

            {/* Blue CSV / Copy Button */}
            <button
              onClick={handleExportCSV}
              title="Export CSV"
              className="w-7 h-7 bg-[#0D6EFD] hover:bg-[#0B5ED7] text-white rounded flex items-center justify-center transition-colors shadow-2xs"
            >
              <FileText className="w-3.5 h-3.5" />
            </button>

            {/* Cyan PDF / Download Button */}
            <button
              onClick={handleExportPDF}
              title="Export PDF / Print View"
              className="w-7 h-7 bg-[#17A2B8] hover:bg-[#138496] text-white rounded flex items-center justify-center transition-colors shadow-2xs"
            >
              <FileDown className="w-3.5 h-3.5" />
            </button>

            {/* Bulk Delete Button */}
            <button
              onClick={handleBulkDelete}
              disabled={selectedCaseIds.length === 0}
              className={`h-7 px-3 border rounded text-xs font-medium transition-colors shadow-2xs ${
                selectedCaseIds.length > 0
                  ? 'border-rose-300 text-rose-600 bg-rose-50 hover:bg-rose-100 cursor-pointer'
                  : 'border-slate-300 text-slate-700 bg-white hover:bg-slate-50 cursor-default opacity-80'
              }`}
            >
              Bulk Delete
            </button>
          </div>

          {/* Right Controls: Search all columns: [ input ] */}
          <div className="flex items-center space-x-2 text-xs">
            <span className="text-slate-700 font-medium whitespace-nowrap">Search all columns:</span>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-44 sm:w-56 px-2.5 py-1 bg-white border border-slate-300 rounded text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-cyan-500 shadow-2xs"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 3. TABLE BODY (Matching Screenshot 396) */}
        {/* ========================================================================= */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            {/* Table Header */}
            <thead className="bg-[#FAFBFD] text-slate-600 font-bold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 w-8 text-center">
                  <input
                    type="checkbox"
                    checked={
                      paginatedCases.length > 0 &&
                      selectedCaseIds.length === paginatedCases.length
                    }
                    onChange={toggleSelectAll}
                    className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                  />
                </th>
                <th className="py-2.5 px-3 font-semibold text-slate-700 min-w-[200px]">Case Name</th>
                <th className="py-2.5 px-3 font-semibold text-slate-700">Category</th>
                <th className="py-2.5 px-3 font-semibold text-slate-700">Tags</th>
                <th className="py-2.5 px-3 font-semibold text-slate-700">Client</th>
                <th className="py-2.5 px-3 font-semibold text-slate-700">End Date</th>
                <th className="py-2.5 px-3 font-semibold text-slate-700">Assigned To</th>
                <th className="py-2.5 px-3 font-semibold text-slate-700 min-w-[170px]">Status</th>
                <th className="py-2.5 px-3 font-semibold text-slate-700 text-center w-24">Action</th>
              </tr>
            </thead>

            {/* Table Rows */}
            <tbody className="divide-y divide-slate-100">
              {paginatedCases.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <Search className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                    <p className="text-sm font-medium">No cases found matching your criteria</p>
                    <p className="text-xs text-slate-400 mt-1">Try clearing search or filters</p>
                  </td>
                </tr>
              ) : (
                paginatedCases.map((caseItem) => {
                  const isChecked = selectedCaseIds.includes(caseItem.id);

                  return (
                    <tr
                      key={caseItem.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isChecked ? 'bg-cyan-50/40' : ''
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-3 px-3 text-center align-top">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectCase(caseItem.id)}
                          className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 cursor-pointer mt-0.5"
                        />
                      </td>

                      {/* Case Name + Progress bar underneath */}
                      <td className="py-3 px-3 align-top">
                        <div>
                          <button
                            onClick={() => {
                              setActiveDossierCase(caseItem);
                              if (onSelectCaseForDossier) onSelectCaseForDossier(caseItem);
                            }}
                            className="text-[#0284C7] hover:underline font-medium text-left leading-snug break-words"
                          >
                            {caseItem.name}
                          </button>

                          {/* Subtle progress bar line underneath as seen in Screenshot 396 */}
                          <div className="w-full max-w-[190px] h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
                            <div
                              className="h-full bg-slate-300 rounded-full"
                              style={{ width: `${caseItem.progress || 25}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3 px-3 text-slate-600 align-top whitespace-nowrap">
                        {caseItem.category}
                      </td>

                      {/* Tags */}
                      <td className="py-3 px-3 text-slate-500 align-top">
                        {caseItem.tags && caseItem.tags.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {caseItem.tags.map((t, idx) => (
                              <span
                                key={idx}
                                className="px-1.5 py-0.2 bg-slate-100 text-slate-600 rounded text-[10px]"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Client */}
                      <td className="py-3 px-3 text-slate-700 font-medium align-top whitespace-nowrap">
                        {caseItem.client}
                      </td>

                      {/* End Date */}
                      <td className="py-3 px-3 text-slate-600 font-mono text-[11px] align-top whitespace-nowrap">
                        {caseItem.endDate}
                      </td>

                      {/* Assigned To: either Everyone ? with + below, or Avatars with green status dots + blue + below */}
                      <td className="py-3 px-3 align-top">
                        <div className="space-y-1">
                          {caseItem.assignedType === 'everyone' ? (
                            <div className="flex items-center space-x-1 text-slate-700">
                              <span className="text-xs">Everyone</span>
                              <HelpCircle className="w-3 h-3 text-slate-400" />
                            </div>
                          ) : (
                            <div className="flex items-center space-x-1">
                              {(caseItem.assignedAvatars && caseItem.assignedAvatars.length > 0
                                ? caseItem.assignedAvatars
                                : ['Lead Counsel']
                              ).map((_, avIdx) => (
                                <div
                                  key={avIdx}
                                  className="relative w-6 h-6 rounded-full bg-slate-300 text-slate-600 flex items-center justify-center text-[10px] font-bold"
                                >
                                  <User className="w-3.5 h-3.5 text-slate-600" />
                                  {/* Vibrant green online dot */}
                                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#28A745] ring-1 ring-white" />
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Blue Plus sign below */}
                          <button
                            onClick={() => {
                              setEditingCase(caseItem);
                            }}
                            title="Assign Advocate / Staff"
                            className="text-[#0D6EFD] hover:text-[#0B5ED7] font-bold text-xs flex items-center pt-0.5 leading-none"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                      {/* Status Dropdown Pill with Caret (Interactive) */}
                      <td className="py-3 px-3 align-top relative">
                        <div className="relative inline-block">
                          <button
                            onClick={() =>
                              setStatusDropdownOpenId(
                                statusDropdownOpenId === caseItem.id ? null : caseItem.id
                              )
                            }
                            className={`rounded-sm px-2 py-1 text-[11px] font-semibold flex items-center space-x-1.5 shadow-2xs transition-opacity hover:opacity-95 ${getStatusBadgeStyle(
                              caseItem.status
                            )}`}
                          >
                            <span>{caseItem.status}</span>
                            <span className="border-l border-white/30 pl-1">
                              <ChevronDown className="w-2.5 h-2.5" />
                            </span>
                          </button>

                          {/* Status Select Popover */}
                          {statusDropdownOpenId === caseItem.id && (
                            <div className="absolute left-0 top-7 z-40 w-52 bg-white rounded border border-slate-200 shadow-xl py-1 text-xs">
                              {(
                                [
                                  'Case Opening & Documentation',
                                  'Pleadings & Filings',
                                  'Discovery',
                                  'Trial',
                                  'Post-Trial',
                                  'Closed'
                                ] as CaseHubItem['status'][]
                              ).map((st) => (
                                <button
                                  key={st}
                                  onClick={() => handleStatusChange(caseItem.id, st)}
                                  className={`w-full text-left px-3 py-1.5 hover:bg-slate-50 transition-colors flex items-center justify-between text-xs ${
                                    caseItem.status === st
                                      ? 'font-bold text-cyan-600 bg-cyan-50/40'
                                      : 'text-slate-700'
                                  }`}
                                >
                                  <span>{st}</span>
                                  {caseItem.status === st && (
                                    <Check className="w-3 h-3 text-cyan-600" />
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Action Column: 4 Mini Square Buttons in 2 Rows (Screenshot 396) */}
                      <td className="py-3 px-3 align-top text-center">
                        <div className="inline-flex flex-col space-y-1">
                          {/* Top Row: Cyan (View), Purple (Copy), Blue (Edit) */}
                          <div className="flex items-center space-x-1">
                            {/* Cyan Button: View Details */}
                            <button
                              onClick={() => {
                                setActiveDossierCase(caseItem);
                                if (onSelectCaseForDossier) onSelectCaseForDossier(caseItem);
                              }}
                              title="View Case Details"
                              className="w-5 h-5 bg-[#00A7D0] hover:bg-[#0092B7] text-white rounded-xs flex items-center justify-center transition-colors shadow-2xs"
                            >
                              <Eye className="w-3 h-3" />
                            </button>

                            {/* Purple Button: Copy / Duplicate */}
                            <button
                              onClick={() => handleDuplicateCase(caseItem)}
                              title="Duplicate Case"
                              className="w-5 h-5 bg-[#6F42C1] hover:bg-[#5D37A3] text-white rounded-xs flex items-center justify-center transition-colors shadow-2xs"
                            >
                              <Copy className="w-3 h-3" />
                            </button>

                            {/* Blue Button: Edit Case */}
                            <button
                              onClick={() => setEditingCase(caseItem)}
                              title="Edit Case"
                              className="w-5 h-5 bg-[#0D6EFD] hover:bg-[#0B5ED7] text-white rounded-xs flex items-center justify-center transition-colors shadow-2xs"
                            >
                              <Pencil className="w-2.5 h-2.5" />
                            </button>
                          </div>

                          {/* Bottom Row: Red (Delete) */}
                          <div className="flex items-center">
                            <button
                              onClick={() => handleDeleteCase(caseItem.id, caseItem.name)}
                              title="Delete Case"
                              className="w-5 h-5 bg-[#DC3545] hover:bg-[#BB2D3B] text-white rounded-xs flex items-center justify-center transition-colors shadow-2xs"
                            >
                              <Trash2 className="w-2.5 h-2.5" />
                            </button>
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

        {/* ========================================================================= */}
        {/* 4. TABLE FOOTER & PAGINATION (Matching Screenshot 397) */}
        {/* ========================================================================= */}
        <div className="p-3.5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 bg-white">
          {/* Showing 1 to 10 of 36 Entries */}
          <div>
            Showing{' '}
            <span className="font-semibold text-slate-800">
              {filteredCases.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            </span>{' '}
            to{' '}
            <span className="font-semibold text-slate-800">
              {Math.min(currentPage * pageSize, filteredCases.length)}
            </span>{' '}
            of{' '}
            <span className="font-semibold text-slate-800">{filteredCases.length}</span> Entries
          </div>

          {/* Pagination Buttons: Previous, 1, 2, 3, 4, Next */}
          <div className="flex items-center space-x-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className={`px-2.5 py-1 border rounded text-xs transition-colors ${
                currentPage === 1
                  ? 'border-slate-200 text-slate-300 cursor-not-allowed bg-slate-50'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                onClick={() => setCurrentPage(pageNum)}
                className={`w-7 h-7 rounded text-xs font-semibold flex items-center justify-center transition-colors ${
                  currentPage === pageNum
                    ? 'bg-[#0D6EFD] text-white shadow-2xs'
                    : 'border border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages || totalPages === 0}
              className={`px-2.5 py-1 border rounded text-xs transition-colors ${
                currentPage === totalPages || totalPages === 0
                  ? 'border-slate-200 text-slate-300 cursor-not-allowed bg-slate-50'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. SYSTEM FOOTER (Matching Screenshot 397) */}
      {/* ========================================================================= */}
      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-500 border-t border-slate-200/80">
        <div>
          <span>© </span>
          <span className="text-[#0284C7] font-semibold hover:underline cursor-pointer">
            Law Firm Hub Pro ERP
          </span>
          <span>. All rights reserved.</span>
        </div>
        <div className="font-mono text-slate-400 mt-1 sm:mt-0">
          Version 6.0.4
        </div>
      </div>

      {/* Floating Chat Bubble Widget (Matching Screenshot 396/397 bottom-right icon) */}
      <div className="fixed bottom-5 right-5 z-40">
        <button
          onClick={() => setShowChatWidget(!showChatWidget)}
          title="Law Firm Hub Assistant"
          className="w-11 h-11 rounded-lg bg-[#00A7D0] hover:bg-[#008DAF] text-white flex items-center justify-center shadow-lg transition-transform active:scale-95"
        >
          <MessageSquare className="w-5 h-5" />
        </button>

        {showChatWidget && (
          <div className="absolute right-0 bottom-14 w-80 bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden text-xs animate-scale-in">
            <div className="bg-[#00A7D0] text-white p-3 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Gavel className="w-4 h-4" />
                <span className="font-bold">Legal Docket Assistant</span>
              </div>
              <button onClick={() => setShowChatWidget(false)} className="text-white/80 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 space-y-3 bg-slate-50 min-h-[160px]">
              <div className="bg-white p-2.5 rounded-lg border border-slate-200 text-slate-700 shadow-2xs leading-relaxed">
                Hello! I am your Court & Docket Assistant for <strong>{tenant.firmName}</strong>. You currently have <strong>{cases.length} total cases</strong> in the system across Civil, Environmental, Commercial, and Tribunal divisions.
              </div>
              <div className="text-[11px] text-slate-500 font-medium">Quick Actions:</div>
              <div className="flex flex-col space-y-1.5">
                <button
                  onClick={() => {
                    setSelectedCategoryFilter('Environmental Law Case');
                    setShowChatWidget(false);
                  }}
                  className="text-left px-2.5 py-1.5 bg-white border border-slate-200 rounded text-slate-700 hover:bg-cyan-50 hover:text-cyan-700 transition-colors"
                >
                  View 11 Environmental Law Cases
                </button>
                <button
                  onClick={() => {
                    setSelectedStatusFilter('Trial');
                    setShowChatWidget(false);
                  }}
                  className="text-left px-2.5 py-1.5 bg-white border border-slate-200 rounded text-slate-700 hover:bg-cyan-50 hover:text-cyan-700 transition-colors"
                >
                  Show Active Trial Hearings
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 6. MODALS */}
      {/* ========================================================================= */}

      {/* A. NEW CASE MODAL */}
      {showNewCaseModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden text-xs">
            <div className="bg-[#EBF5F7] px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Scale className="w-4 h-4 text-cyan-700" />
                <h3 className="font-bold text-slate-900 text-sm">Register New Case Docket</h3>
              </div>
              <button
                onClick={() => {
                  setShowNewCaseModal(false);
                  setActiveSubTab('all');
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCase} className="p-4 space-y-3.5">
              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  Case Name / Parties Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ann v Njoroge or In re Estate of..."
                  value={newCaseName}
                  onChange={(e) => setNewCaseName(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Category *</label>
                  <select
                    value={newCaseCategory}
                    onChange={(e) => setNewCaseCategory(e.target.value as any)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="Civil Case">Civil Case</option>
                    <option value="Family Law Case">Family Law Case</option>
                    <option value="Tribunal">Tribunal</option>
                    <option value="Environmental Law Case">Environmental Law Case</option>
                    <option value="Commercial Case">Commercial Case</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Client Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Georgina Mwende"
                    value={newCaseClient}
                    onChange={(e) => setNewCaseClient(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">End Date / Deadline</label>
                  <input
                    type="text"
                    value={newCaseEndDate}
                    onChange={(e) => setNewCaseEndDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs focus:border-cyan-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Court Docket No.</label>
                  <input
                    type="text"
                    placeholder="e.g. HCCC/102/2026"
                    value={newCaseDocket}
                    onChange={(e) => setNewCaseDocket(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Assigned To</label>
                  <select
                    value={newCaseAssignedType}
                    onChange={(e) => setNewCaseAssignedType(e.target.value as any)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="everyone">Everyone</option>
                    <option value="lawyers">Designated Advocates</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Status</label>
                  <select
                    value={newCaseStatus}
                    onChange={(e) => setNewCaseStatus(e.target.value as any)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="Case Opening & Documentation">Case Opening & Documentation</option>
                    <option value="Pleadings & Filings">Pleadings & Filings</option>
                    <option value="Discovery">Discovery</option>
                    <option value="Trial">Trial</option>
                    <option value="Post-Trial">Post-Trial</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">Court & Registry</label>
                <input
                  type="text"
                  value={newCaseCourt}
                  onChange={(e) => setNewCaseCourt(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewCaseModal(false);
                    setActiveSubTab('all');
                  }}
                  className="px-3 py-1.5 border border-slate-300 text-slate-700 rounded hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded font-bold shadow-2xs"
                >
                  Save Case
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* B. IMPORT CASES MODAL */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden text-xs">
            <div className="bg-[#EBF5F7] px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <UploadCloud className="w-4 h-4 text-cyan-700" />
                <h3 className="font-bold text-slate-900 text-sm">Import Cases CSV / Excel</h3>
              </div>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setActiveSubTab('all');
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-center">
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 bg-slate-50 hover:bg-slate-100/70 transition-colors cursor-pointer">
                <FileSpreadsheet className="w-10 h-10 text-cyan-600 mx-auto mb-2" />
                <p className="font-medium text-slate-700">Drag & Drop your CSV or Excel file here</p>
                <p className="text-[11px] text-slate-400 mt-1">Supports UTF-8 CSV with Case Name, Client, Category</p>
                <button
                  onClick={() => {
                    triggerToast('Sample CSV template loaded: 5 test dockets staged');
                    setShowImportModal(false);
                    setActiveSubTab('all');
                  }}
                  className="mt-3 px-3 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded text-xs font-semibold"
                >
                  Select File from Computer
                </button>
              </div>

              <div className="text-left bg-slate-50 p-3 rounded border border-slate-200 text-[11px] text-slate-600 space-y-1">
                <div className="font-bold text-slate-800">Required CSV Columns:</div>
                <div>• Case Name, Category, Client, End Date, Assigned, Status</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* C. EDIT CASE MODAL */}
      {editingCase && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden text-xs">
            <div className="bg-[#EBF5F7] px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Edit Case: {editingCase.name}</h3>
              <button onClick={() => setEditingCase(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditCase} className="p-4 space-y-3">
              <div>
                <label className="block text-slate-700 font-medium mb-1">Case Name</label>
                <input
                  type="text"
                  value={editingCase.name}
                  onChange={(e) => setEditingCase({ ...editingCase, name: e.target.value })}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Category</label>
                  <select
                    value={editingCase.category}
                    onChange={(e) => setEditingCase({ ...editingCase, category: e.target.value as any })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs"
                  >
                    <option value="Civil Case">Civil Case</option>
                    <option value="Family Law Case">Family Law Case</option>
                    <option value="Tribunal">Tribunal</option>
                    <option value="Environmental Law Case">Environmental Law Case</option>
                    <option value="Commercial Case">Commercial Case</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Client</label>
                  <input
                    type="text"
                    value={editingCase.client}
                    onChange={(e) => setEditingCase({ ...editingCase, client: e.target.value })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">End Date</label>
                  <input
                    type="text"
                    value={editingCase.endDate}
                    onChange={(e) => setEditingCase({ ...editingCase, endDate: e.target.value })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Status</label>
                  <select
                    value={editingCase.status}
                    onChange={(e) => setEditingCase({ ...editingCase, status: e.target.value as any })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs"
                  >
                    <option value="Case Opening & Documentation">Case Opening & Documentation</option>
                    <option value="Pleadings & Filings">Pleadings & Filings</option>
                    <option value="Discovery">Discovery</option>
                    <option value="Trial">Trial</option>
                    <option value="Post-Trial">Post-Trial</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditingCase(null)}
                  className="px-3 py-1.5 border border-slate-300 text-slate-700 rounded hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded font-bold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* D. CASE DOSSIER MODAL */}
      {activeDossierCase && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden text-xs animate-scale-in">
            <div className="bg-[#EBF5F7] px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <Gavel className="w-5 h-5 text-cyan-700" />
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">{activeDossierCase.name}</h3>
                  <div className="text-[11px] text-slate-500">
                    Docket: <span className="font-mono font-semibold">{activeDossierCase.docketNumber || 'HCCC/2026'}</span> • {activeDossierCase.category}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setActiveDossierCase(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div>
                  <div className="text-[10px] text-slate-400 font-semibold uppercase">Client</div>
                  <div className="font-bold text-slate-900 text-xs mt-0.5">{activeDossierCase.client}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 font-semibold uppercase">Current Status</div>
                  <div className="font-bold text-cyan-700 text-xs mt-0.5">{activeDossierCase.status}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 font-semibold uppercase">End Date</div>
                  <div className="font-mono text-slate-800 text-xs mt-0.5">{activeDossierCase.endDate}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 font-semibold uppercase">Presiding Court</div>
                  <div className="text-slate-800 text-xs mt-0.5">{activeDossierCase.court || 'Milimani Courts'}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 font-semibold uppercase">Assigned Judge</div>
                  <div className="text-slate-800 text-xs mt-0.5">{activeDossierCase.judge || 'Bench Assigned'}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 font-semibold uppercase">Litigation Progress</div>
                  <div className="font-mono text-slate-800 text-xs mt-0.5">{activeDossierCase.progress}% Complete</div>
                </div>
              </div>

              {activeDossierCase.notes && (
                <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-100 text-slate-700">
                  <div className="font-bold text-blue-900 text-xs mb-1">Litigation Directive & Notes:</div>
                  <p className="text-xs leading-relaxed">{activeDossierCase.notes}</p>
                </div>
              )}

              <div className="space-y-2">
                <div className="font-bold text-slate-800">Docket Actions:</div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      triggerToast('Court notice generated and sent to printer queue');
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-medium flex items-center space-x-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Court Notice</span>
                  </button>
                  <button
                    onClick={() => {
                      handleDuplicateCase(activeDossierCase);
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-medium flex items-center space-x-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicate Docket</span>
                  </button>
                  <button
                    onClick={() => {
                      setActiveDossierCase(null);
                      setEditingCase(activeDossierCase);
                    }}
                    className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded font-medium flex items-center space-x-1.5"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Case Details</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* E. PRINT PREVIEW MODAL */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-3xl w-full p-6 text-xs space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">{tenant.firmName} - Case Docket Registry</h3>
                <div className="text-slate-500 text-xs">Official Case Management Report • Generated {new Date().toLocaleDateString()}</div>
              </div>
              <button onClick={() => setShowPrintModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="border border-slate-200 rounded overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-2">#</th>
                    <th className="p-2">Case Name</th>
                    <th className="p-2">Category</th>
                    <th className="p-2">Client</th>
                    <th className="p-2">End Date</th>
                    <th className="p-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCases.slice(0, 15).map((c, i) => (
                    <tr key={c.id}>
                      <td className="p-2 font-mono text-slate-400">{i + 1}</td>
                      <td className="p-2 font-medium text-slate-900">{c.name}</td>
                      <td className="p-2 text-slate-600">{c.category}</td>
                      <td className="p-2 text-slate-700">{c.client}</td>
                      <td className="p-2 font-mono text-slate-600">{c.endDate}</td>
                      <td className="p-2 font-semibold text-slate-800">{c.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="text-[11px] text-slate-400">Showing first 15 of {filteredCases.length} entries for print</div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowPrintModal(false)}
                  className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    window.print();
                    setShowPrintModal(false);
                  }}
                  className="px-4 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded font-bold flex items-center space-x-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Send to Printer</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
