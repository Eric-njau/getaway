import React, { useState, useMemo, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  Plus,
  ShieldCheck,
  Building2,
  User,
  Phone,
  Mail,
  MapPin,
  DollarSign,
  Briefcase,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  ArrowRight,
  TrendingUp,
  LayoutGrid,
  List,
  Sparkles,
  UserCheck,
  ShieldAlert,
  RotateCcw,
  Printer,
  FileSpreadsheet,
  Copy,
  FileText,
  ChevronDown,
  HelpCircle,
  Edit3,
  Trash2,
  Upload,
  Download,
  Check
} from 'lucide-react';
import { CRMLead, Tenant, Matter, User as AppUser } from '../../types';

interface LeadsViewProps {
  leads: CRMLead[];
  onAddLead: (lead: CRMLead) => void;
  onUpdateLead: (lead: CRMLead) => void;
  onDeleteLead?: (leadId: string) => void;
  onBulkDeleteLeads?: (leadIds: string[]) => void;
  onConvertLeadToClient: (lead: CRMLead) => void;
  tenant: Tenant;
  currentUser: AppUser;
  matters: Matter[];
}

export const LeadsView: React.FC<LeadsViewProps> = ({
  leads,
  onAddLead,
  onUpdateLead,
  onDeleteLead,
  onBulkDeleteLeads,
  onConvertLeadToClient,
  tenant,
  currentUser,
  matters,
}) => {
  // Primary view mode: 'table' (matches Screenshot 409) or 'kanban'
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [activeTab, setActiveTab] = useState<'all' | 'new' | 'import'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Status dropdown popover for row
  const [openStatusDropdownId, setOpenStatusDropdownId] = useState<string | null>(null);

  // Assign Counsel Popover
  const [assigningLead, setAssigningLead] = useState<CRMLead | null>(null);
  const [selectedAssignee, setSelectedAssignee] = useState<string>('Everyone');

  // Modals
  const [selectedLeadForDetail, setSelectedLeadForDetail] = useState<CRMLead | null>(null);
  const [showNewLeadModal, setShowNewLeadModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [editingLead, setEditingLead] = useState<CRMLead | null>(null);

  // Toast notification
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Clock In / Clock Out State with Live Time
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [clockInTime, setClockInTime] = useState<Date | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [currentTimeStr, setCurrentTimeStr] = useState('');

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
        dayNum % 10 === 1 && dayNum !== 11
          ? 'st'
          : dayNum % 10 === 2 && dayNum !== 12
          ? 'nd'
          : dayNum % 10 === 3 && dayNum !== 13
          ? 'rd'
          : 'th';
      const monthName = months[now.getMonth()];
      const year = now.getFullYear();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const ss = String(now.getSeconds()).padStart(2, '0');

      setCurrentTimeStr(`${dayName} ${dayNum}${suffix} ${monthName} - ${year}, Time ${hh}:${mm}:${ss}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let timer: any;
    if (isClockedIn) {
      timer = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isClockedIn]);

  const toggleClock = () => {
    if (!isClockedIn) {
      setIsClockedIn(true);
      setClockInTime(new Date());
      setElapsedSeconds(0);
      showToast('Attendance recorded: Clocked IN successfully.');
    } else {
      setIsClockedIn(false);
      showToast(`Session recorded: Clocked OUT. Total time: ${Math.floor(elapsedSeconds / 60)}m ${elapsedSeconds % 60}s.`);
    }
  };

  // New Lead Form State
  const [newTitle, setNewTitle] = useState('');
  const [newContactName, setNewContactName] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPracticeArea, setNewPracticeArea] = useState('Commercial Litigation');
  const [newEstimatedValue, setNewEstimatedValue] = useState<number>(1000000);
  const [newSource, setNewSource] = useState<string>('Google');
  const [newStatus, setNewStatus] = useState<string>('Open');
  const [newAssignedTo, setNewAssignedTo] = useState('Everyone');
  const [newNotes, setNewNotes] = useState('');

  // Kanban Pipeline Stages
  const pipelineStages = [
    'New Inquiry',
    'Open',
    'In talks',
    'Consultation Scheduled',
    'Proposal Sent',
    'Retained',
  ];

  // Filtered Leads
  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      const q = searchQuery.toLowerCase().trim();
      const title = (l.title || '').toLowerCase();
      const name = (l.name || '').toLowerCase();
      const contactName = (l.contactName || '').toLowerCase();
      const company = (l.company || '').toLowerCase();
      const email = (l.email || '').toLowerCase();
      const phone = (l.phone || '').toLowerCase();
      const source = (l.source || '').toLowerCase();
      const status = (l.status || '').toLowerCase();
      const assigned = (l.assignedTo || '').toLowerCase();

      const matchesSearch =
        !q ||
        title.includes(q) ||
        name.includes(q) ||
        contactName.includes(q) ||
        company.includes(q) ||
        email.includes(q) ||
        phone.includes(q) ||
        source.includes(q) ||
        status.includes(q) ||
        assigned.includes(q);

      const matchesSource = sourceFilter === 'ALL' || l.source === sourceFilter;
      const matchesStatus = statusFilter === 'ALL' || l.status === statusFilter || l.subStatus === statusFilter;

      return matchesSearch && matchesSource && matchesStatus;
    });
  }, [leads, searchQuery, sourceFilter, statusFilter]);

  // Paginated Leads
  const totalEntries = filteredLeads.length;
  const totalPages = Math.ceil(totalEntries / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedLeads = filteredLeads.slice(startIndex, startIndex + pageSize);

  // Checkbox handlers
  const isAllSelected = paginatedLeads.length > 0 && paginatedLeads.every((l) => selectedIds.includes(l.id));
  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedLeads.map((l) => l.id));
    }
  };

  const handleToggleSelectRow = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  // Bulk Delete
  const handleBulkDelete = () => {
    if (selectedIds.length === 0) {
      showToast('Please select at least one lead to delete.');
      return;
    }
    if (window.confirm(`Are you sure you want to delete ${selectedIds.length} selected lead(s)?`)) {
      if (onBulkDeleteLeads) {
        onBulkDeleteLeads(selectedIds);
      } else if (onDeleteLead) {
        selectedIds.forEach((id) => onDeleteLead(id));
      }
      setSelectedIds([]);
      showToast(`${selectedIds.length} lead(s) deleted successfully.`);
    }
  };

  // Print Table
  const handlePrint = () => {
    window.print();
  };

  const handlePrintSelected = () => {
    if (selectedIds.length === 0) {
      showToast('No leads selected. Printing all entries.');
      window.print();
      return;
    }
    showToast(`Preparing print document for ${selectedIds.length} selected lead(s)...`);
    window.print();
  };

  // Export CSV
  const handleExportExcel = () => {
    const leadsToExport = selectedIds.length > 0
      ? leads.filter((l) => selectedIds.includes(l.id))
      : filteredLeads;

    const headers = ['Title', 'Contact Name', 'Email', 'Phone', 'Source', 'Status', 'Last Contact', 'Assigned To'];
    const rows = leadsToExport.map((l) => [
      `"${(l.title || l.name).replace(/"/g, '""')}"`,
      `"${(l.contactName || l.name).replace(/"/g, '""')}"`,
      `"${l.email}"`,
      `"${l.phone}"`,
      `"${l.source}"`,
      `"${l.status}"`,
      `"${l.lastContact || '2 years ago'}"`,
      `"${l.assignedTo || 'Everyone'}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `leads_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exported ${leadsToExport.length} lead(s) to CSV/Excel.`);
  };

  // Copy Data
  const handleCopyData = () => {
    const leadsToCopy = selectedIds.length > 0
      ? leads.filter((l) => selectedIds.includes(l.id))
      : filteredLeads;

    const text = leadsToCopy
      .map((l) => `${l.title || l.name}\t${l.contactName || l.name}\t${l.email}\t${l.phone}\t${l.source}\t${l.status}\t${l.assignedTo || 'Everyone'}`)
      .join('\n');

    navigator.clipboard.writeText(text);
    showToast(`Copied ${leadsToCopy.length} lead(s) to clipboard.`);
  };

  // Export PDF
  const handleExportPDF = () => {
    showToast('Generating formatted PDF report...');
    window.print();
  };

  // Quick Change Status
  const handleUpdateStatus = (lead: CRMLead, newStatusVal: string) => {
    const updated: CRMLead = {
      ...lead,
      status: newStatusVal,
      subStatus: newStatusVal === 'Closed' ? 'Closed' : 'Open',
    };
    onUpdateLead(updated);
    setOpenStatusDropdownId(null);
    showToast(`Status for "${lead.title || lead.name}" updated to "${newStatusVal}".`);
  };

  // Assign counsel handler
  const handleSaveAssignee = () => {
    if (!assigningLead) return;
    const updated: CRMLead = {
      ...assigningLead,
      assignedTo: selectedAssignee,
    };
    onUpdateLead(updated);
    setAssigningLead(null);
    showToast(`Lead assigned to ${selectedAssignee}.`);
  };

  // Create Lead
  const handleCreateLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactName.trim() && !newTitle.trim()) return;

    const lead: CRMLead = {
      id: `lead_${Date.now()}`,
      tenantId: tenant.id,
      title: newTitle.trim() || newContactName.trim(),
      name: newContactName.trim() || newTitle.trim(),
      contactName: newContactName.trim() || newTitle.trim(),
      company: newCompany.trim() || undefined,
      email: newEmail.trim() || 'inquiry@client.com',
      phone: newPhone.trim() || '0700000000',
      practiceArea: newPracticeArea,
      estimatedValue: Number(newEstimatedValue) || 1000000,
      tags: [],
      source: newSource,
      intakeDate: new Date().toISOString().split('T')[0],
      lastContact: 'Just now',
      status: newStatus,
      subStatus: 'Open',
      score: 'Hot',
      assignedTo: newAssignedTo,
      notes: newNotes.trim() || 'New lead intake.',
      conflictCheckStatus: 'Passed',
    };

    onAddLead(lead);
    setShowNewLeadModal(false);
    showToast(`Lead "${lead.title}" added to directory.`);

    // Reset
    setNewTitle('');
    setNewContactName('');
    setNewCompany('');
    setNewEmail('');
    setNewPhone('');
    setNewNotes('');
  };

  // Edit Lead
  const handleEditLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLead) return;
    onUpdateLead(editingLead);
    setEditingLead(null);
    showToast(`Lead "${editingLead.title || editingLead.name}" updated.`);
  };

  // Quick Conflict Check
  const handleRunConflictCheck = (lead: CRMLead) => {
    const conflictFound = matters.some(
      (m) =>
        m.clientName.toLowerCase().includes(lead.name.toLowerCase()) ||
        (lead.company && m.clientName.toLowerCase().includes(lead.company.toLowerCase()))
    );

    const newConflictStatus = conflictFound ? 'Flagged' : 'Passed';
    const updated: CRMLead = {
      ...lead,
      conflictCheckStatus: newConflictStatus,
      notes: conflictFound
        ? `${lead.notes || ''} [Adverse Party Conflict match flagged in active matters!]`
        : `${lead.notes || ''} [Ethical Conflict clearance verified on ${new Date().toLocaleDateString()}]`,
    };

    onUpdateLead(updated);
    if (selectedLeadForDetail?.id === lead.id) {
      setSelectedLeadForDetail(updated);
    }
    showToast(`Conflict check complete: ${newConflictStatus}`);
  };

  return (
    <div className="space-y-4">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-4 right-4 z-50 flex items-center space-x-2 bg-emerald-600 text-white px-4 py-2.5 rounded-xl shadow-xl border border-emerald-400 text-xs font-semibold animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toastMsg}</span>
          <button onClick={() => setToastMsg(null)} className="ml-2 text-white/80 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* TOP HEADER ROW: Leads + Date/Time + Green Clock In Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <h1 className="text-2xl font-light text-slate-300 tracking-wide">Leads</h1>

        <div className="flex items-center space-x-3 text-xs">
          <span className="text-slate-400 font-normal">
            {currentTimeStr || 'Sunday 20th September - 2026, Time 23:36:15'}
          </span>

          <button
            onClick={toggleClock}
            className={`px-3 py-1.5 rounded text-white font-medium flex items-center space-x-1.5 shadow-sm transition-all active:scale-[0.98] ${
              isClockedIn ? 'bg-amber-600 hover:bg-amber-700' : 'bg-[#10b981] hover:bg-[#059669]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>
              {isClockedIn
                ? `Clock Out (${Math.floor(elapsedSeconds / 60)}:${String(elapsedSeconds % 60).padStart(2, '0')})`
                : 'Clock In'}
            </span>
          </button>
        </div>
      </div>

      {/* RED "Switch to KANBAN" BUTTON */}
      <div>
        <button
          onClick={() => setViewMode(viewMode === 'table' ? 'kanban' : 'table')}
          className="bg-[#ef4444] hover:bg-[#dc2626] text-white px-3 py-1.5 rounded text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-all active:scale-[0.98]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{viewMode === 'table' ? 'Switch to KANBAN' : 'Switch to LIST'}</span>
        </button>
      </div>

      {/* MAIN CONTAINER: Matches Screenshot 409 light style */}
      <div className="rounded-t-lg overflow-hidden border border-slate-200 shadow-sm bg-white">
        {/* SUB-TABS BAR (Greyish-blue bar with All Leads, New Leads, Import Leads, and Filter button) */}
        <div className="bg-[#dce4e8] px-4 flex items-center justify-between border-b border-slate-300">
          <div className="flex items-center space-x-1 text-xs">
            <button
              onClick={() => {
                setActiveTab('all');
                setViewMode('table');
              }}
              className={`px-5 py-3 font-semibold transition-colors ${
                activeTab === 'all'
                  ? 'text-slate-900 bg-white/40 border-b-2 border-slate-700'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              All Leads
            </button>

            <button
              onClick={() => {
                setShowNewLeadModal(true);
              }}
              className="px-5 py-3 font-medium text-slate-700 hover:text-slate-900 transition-colors"
            >
              New Leads
            </button>

            <button
              onClick={() => {
                setShowImportModal(true);
              }}
              className="px-5 py-3 font-medium text-slate-700 hover:text-slate-900 transition-colors"
            >
              Import Leads
            </button>
          </div>

          <button
            onClick={() => setShowFilterPanel(!showFilterPanel)}
            className={`p-1.5 bg-white border border-slate-300 rounded shadow-xs hover:bg-slate-50 transition-colors ${
              showFilterPanel ? 'border-cyan-500 ring-1 ring-cyan-500' : ''
            }`}
            title="Filter Columns"
          >
            <Filter className="w-3.5 h-3.5 text-slate-700" />
          </button>
        </div>

        {/* OPTIONAL QUICK FILTER PANEL */}
        {showFilterPanel && (
          <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex flex-wrap items-center gap-4 text-xs text-slate-700">
            <div className="flex items-center space-x-2">
              <span className="font-semibold text-slate-600">Filter Source:</span>
              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="border border-slate-300 rounded px-2.5 py-1 bg-white text-xs focus:outline-none focus:border-cyan-500"
              >
                <option value="ALL">All Sources</option>
                <option value="Google">Google</option>
                <option value="Twitter">Twitter</option>
                <option value="Just Dial">Just Dial</option>
                <option value="Website Inquiry">Website Inquiry</option>
                <option value="Referral">Referral</option>
              </select>
            </div>

            <div className="flex items-center space-x-2">
              <span className="font-semibold text-slate-600">Filter Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-slate-300 rounded px-2.5 py-1 bg-white text-xs focus:outline-none focus:border-cyan-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="In talks">In talks</option>
                <option value="Open">Open</option>
                <option value="Closed">Closed</option>
              </select>
            </div>

            {(sourceFilter !== 'ALL' || statusFilter !== 'ALL') && (
              <button
                onClick={() => {
                  setSourceFilter('ALL');
                  setStatusFilter('ALL');
                }}
                className="text-cyan-700 hover:underline font-semibold"
              >
                Reset Filters
              </button>
            )}
          </div>
        )}

        {/* TABLE CONTROLS TOOLBAR (Page length, Print, Selected, Excel, Copy, PDF, Bulk Delete, Search) */}
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs bg-white">
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Page Size Select */}
            <div className="relative">
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="border border-slate-300 rounded px-2.5 py-1 pr-6 text-xs text-slate-700 bg-white focus:outline-none focus:border-cyan-500 appearance-none font-sans"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
              <ChevronDown className="w-3 h-3 text-slate-500 absolute right-2 top-2 pointer-events-none" />
            </div>

            {/* Red Print Button */}
            <button
              onClick={handlePrint}
              className="bg-[#ef4444] hover:bg-[#dc2626] text-white p-1.5 rounded shadow-xs transition-colors"
              title="Print All Leads"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>

            {/* Green "selected" Button */}
            <button
              onClick={handlePrintSelected}
              className="bg-[#22c55e] hover:bg-[#16a34a] text-white px-2.5 py-1 rounded flex items-center space-x-1 font-semibold text-xs shadow-xs transition-colors"
              title="Print or Process Selected"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>selected</span>
            </button>

            {/* Purple Excel Button */}
            <button
              onClick={handleExportExcel}
              className="bg-[#8b5cf6] hover:bg-[#7c3aed] text-white p-1.5 rounded shadow-xs transition-colors"
              title="Export to Excel / CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
            </button>

            {/* Light Blue Copy Button */}
            <button
              onClick={handleCopyData}
              className="bg-[#38bdf8] hover:bg-[#0284c7] text-white p-1.5 rounded shadow-xs transition-colors"
              title="Copy Table Data"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>

            {/* Cyan PDF Button */}
            <button
              onClick={handleExportPDF}
              className="bg-[#06b6d4] hover:bg-[#0891b2] text-white p-1.5 rounded shadow-xs transition-colors"
              title="Download PDF"
            >
              <FileText className="w-3.5 h-3.5" />
            </button>

            {/* Bulk Delete Button */}
            <button
              onClick={handleBulkDelete}
              className="border border-slate-300 hover:border-rose-400 hover:text-rose-600 text-slate-700 px-3 py-1 rounded text-xs font-medium bg-white transition-colors ml-1"
            >
              Bulk Delete
            </button>
          </div>

          {/* Search all columns */}
          <div className="flex items-center space-x-2">
            <span className="text-slate-600 text-xs whitespace-nowrap">Search all columns:</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="border border-slate-300 rounded px-2.5 py-1 text-xs text-slate-800 bg-white focus:outline-none focus:border-cyan-500 w-44"
            />
          </div>
        </div>

        {/* CONDITIONAL: TABLE VIEW OR KANBAN VIEW */}
        {viewMode === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-white border-b border-slate-200 text-slate-700 font-semibold text-[11px] whitespace-nowrap">
                <tr>
                  <th className="py-3 px-3 w-8">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={handleToggleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 text-cyan-600 focus:ring-0 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3">Title</th>
                  <th className="py-3 px-3">Contact Name</th>
                  <th className="py-3 px-3">Email</th>
                  <th className="py-3 px-3">Phone</th>
                  <th className="py-3 px-3">Tags</th>
                  <th className="py-3 px-3">Source</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Last Contact</th>
                  <th className="py-3 px-3">Assigned To</th>
                  <th className="py-3 px-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {paginatedLeads.map((lead) => (
                  <tr
                    key={lead.id}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      selectedIds.includes(lead.id) ? 'bg-cyan-50/40' : ''
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="py-3 px-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(lead.id)}
                        onChange={() => handleToggleSelectRow(lead.id)}
                        className="w-4 h-4 rounded border-slate-300 text-cyan-600 focus:ring-0 cursor-pointer"
                      />
                    </td>

                    {/* Title */}
                    <td className="py-3 px-3 font-medium">
                      <button
                        onClick={() => setSelectedLeadForDetail(lead)}
                        className="text-[#0284c7] hover:underline text-left text-xs font-medium"
                      >
                        {lead.title || lead.name}
                      </button>
                    </td>

                    {/* Contact Name */}
                    <td className="py-3 px-3 text-slate-700">
                      {lead.contactName || lead.name}
                    </td>

                    {/* Email */}
                    <td className="py-3 px-3 text-slate-700 font-mono text-[11px]">
                      {lead.email}
                    </td>

                    {/* Phone */}
                    <td className="py-3 px-3 text-slate-700 font-mono text-[11px]">
                      {lead.phone}
                    </td>

                    {/* Tags */}
                    <td className="py-3 px-3 text-slate-500">
                      {lead.tags && lead.tags.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {lead.tags.map((t, idx) => (
                            <span key={idx} className="bg-slate-100 text-slate-600 text-[10px] px-1.5 py-0.5 rounded">
                              {t}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span></span>
                      )}
                    </td>

                    {/* Source: Badge */}
                    <td className="py-3 px-3">
                      <span className="bg-[#0284c7] text-white text-[11px] font-medium px-2.5 py-0.5 rounded whitespace-nowrap">
                        {lead.source}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-3">
                      <div className="flex items-center space-x-1.5">
                        <span className="text-slate-700 text-xs whitespace-nowrap">
                          {lead.status}
                        </span>

                        <div className="relative">
                          <button
                            onClick={() =>
                              setOpenStatusDropdownId(openStatusDropdownId === lead.id ? null : lead.id)
                            }
                            className="bg-[#22c55e] hover:bg-[#16a34a] text-white text-[11px] font-semibold px-2 py-0.5 rounded flex items-center space-x-0.5 shadow-xs transition-colors"
                          >
                            <span>{lead.subStatus || 'Open'}</span>
                            <ChevronDown className="w-3 h-3" />
                          </button>

                          {/* Status Popover Dropdown */}
                          {openStatusDropdownId === lead.id && (
                            <div className="absolute left-0 top-full mt-1 w-32 bg-white border border-slate-200 rounded-lg shadow-lg z-30 py-1 text-xs text-slate-700">
                              <button
                                onClick={() => handleUpdateStatus(lead, 'Open')}
                                className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center justify-between"
                              >
                                <span>Open</span>
                                {lead.status === 'Open' && <Check className="w-3 h-3 text-emerald-600" />}
                              </button>
                              <button
                                onClick={() => handleUpdateStatus(lead, 'In talks')}
                                className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center justify-between"
                              >
                                <span>In talks</span>
                                {lead.status === 'In talks' && <Check className="w-3 h-3 text-emerald-600" />}
                              </button>
                              <button
                                onClick={() => handleUpdateStatus(lead, 'Proposal Sent')}
                                className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center justify-between"
                              >
                                <span>Proposal</span>
                                {lead.status === 'Proposal Sent' && <Check className="w-3 h-3 text-emerald-600" />}
                              </button>
                              <button
                                onClick={() => handleUpdateStatus(lead, 'Retained')}
                                className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center justify-between"
                              >
                                <span>Retained</span>
                                {lead.status === 'Retained' && <Check className="w-3 h-3 text-emerald-600" />}
                              </button>
                              <button
                                onClick={() => handleUpdateStatus(lead, 'Closed')}
                                className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center justify-between text-rose-600"
                              >
                                <span>Closed</span>
                                {lead.status === 'Closed' && <Check className="w-3 h-3 text-rose-600" />}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Last Contact */}
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap text-xs">
                      {lead.lastContact || '2 years ago'}
                    </td>

                    {/* Assigned To */}
                    <td className="py-3 px-3">
                      <div>
                        <div className="flex items-center space-x-1">
                          <span className="text-slate-700 text-xs font-medium">
                            {lead.assignedTo || 'Everyone'}
                          </span>
                          <span title="Accessible to all attorneys & fee earners">
                            <HelpCircle className="w-3.5 h-3.5 text-slate-400 cursor-help" />
                          </span>
                        </div>
                        <button
                          onClick={() => {
                            setAssigningLead(lead);
                            setSelectedAssignee(lead.assignedTo || 'Everyone');
                          }}
                          className="text-[#0284c7] hover:text-[#0369a1] font-bold text-sm leading-none mt-0.5 block"
                          title="Assign counsel"
                        >
                          +
                        </button>
                      </div>
                    </td>

                    {/* Action: Blue Edit & Red Trash */}
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center space-x-1">
                        <button
                          onClick={() => setEditingLead(lead)}
                          className="bg-[#0284c7] hover:bg-[#0369a1] text-white p-1 rounded shadow-xs transition-colors"
                          title="Edit Lead"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => {
                            if (window.confirm(`Delete lead "${lead.title || lead.name}"?`)) {
                              if (onDeleteLead) onDeleteLead(lead.id);
                              showToast('Lead deleted.');
                            }
                          }}
                          className="bg-[#ef4444] hover:bg-[#dc2626] text-white p-1 rounded shadow-xs transition-colors"
                          title="Delete Lead"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {paginatedLeads.length === 0 && (
                  <tr>
                    <td colSpan={11} className="py-8 text-center text-slate-400 text-xs">
                      No leads found matching query.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* KANBAN BOARD VIEW */
          <div className="p-4 bg-slate-50 overflow-x-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 min-w-[1200px]">
              {pipelineStages.map((stage) => {
                const stageLeads = filteredLeads.filter(
                  (l) => l.status === stage || (stage === 'Open' && l.status === 'New Inquiry')
                );

                return (
                  <div key={stage} className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <span className="text-xs font-bold text-slate-800 truncate">{stage}</span>
                      <span className="px-2 py-0.5 bg-slate-100 rounded-full text-slate-700 font-mono text-[10px] font-bold">
                        {stageLeads.length}
                      </span>
                    </div>

                    <div className="space-y-2 flex-1 min-h-[350px]">
                      {stageLeads.map((lead) => (
                        <div
                          key={lead.id}
                          onClick={() => setSelectedLeadForDetail(lead)}
                          className="p-3 bg-white hover:bg-slate-50 border border-slate-200 hover:border-cyan-500 rounded-xl cursor-pointer transition-all shadow-xs space-y-1.5"
                        >
                          <div className="font-semibold text-xs text-[#0284c7] hover:underline truncate">
                            {lead.title || lead.name}
                          </div>

                          <div className="text-[11px] text-slate-600 truncate">
                            {lead.contactName || lead.name}
                          </div>

                          <div className="text-[10px] text-slate-500 truncate font-mono">
                            {lead.phone}
                          </div>

                          <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px]">
                            <span className="bg-[#0284c7] text-white px-1.5 py-0.5 rounded text-[9px]">
                              {lead.source}
                            </span>
                            <span className="text-slate-500 font-mono">
                              {lead.assignedTo || 'Everyone'}
                            </span>
                          </div>
                        </div>
                      ))}

                      {stageLeads.length === 0 && (
                        <div className="h-28 border border-dashed border-slate-200 rounded-lg flex items-center justify-center text-slate-400 text-xs">
                          No leads
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* PAGINATION FOOTER */}
        <div className="px-4 py-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-white">
          <span className="text-slate-500">
            Showing {totalEntries === 0 ? 0 : startIndex + 1} to {Math.min(startIndex + pageSize, totalEntries)} of {totalEntries} Entries
          </span>

          <div className="flex items-center space-x-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className={`px-3 py-1 rounded text-xs border border-slate-200 ${
                currentPage === 1
                  ? 'text-slate-300 bg-slate-50 cursor-not-allowed'
                  : 'text-slate-700 bg-white hover:bg-slate-50'
              }`}
            >
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                onClick={() => setCurrentPage(pageNum)}
                className={`px-3 py-1 rounded text-xs font-semibold ${
                  currentPage === pageNum
                    ? 'bg-[#0284c7] text-white'
                    : 'text-slate-700 bg-white border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className={`px-3 py-1 rounded text-xs border border-slate-200 ${
                currentPage === totalPages
                  ? 'text-slate-300 bg-slate-50 cursor-not-allowed'
                  : 'text-slate-700 bg-white hover:bg-slate-50'
              }`}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* MODAL: ASSIGN COUNSEL */}
      {assigningLead && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full border border-slate-200 shadow-2xl p-5 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="font-bold text-slate-800 text-sm">Assign Lead Counsel</h3>
              <button onClick={() => setAssigningLead(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-600">
              Assign responsible advocate or team member for:
              <div className="font-semibold text-slate-800 mt-1">
                {assigningLead.title || assigningLead.name}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <label className="block text-slate-700 font-medium">Select Assignee</label>
              <select
                value={selectedAssignee}
                onChange={(e) => setSelectedAssignee(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-cyan-500"
              >
                <option value="Everyone">Everyone (All Fee Earners)</option>
                <option value="Alexander Vano, Esq.">Alexander Vano, Esq. (Managing Partner)</option>
                <option value="Faith Odhiambo, Adv.">Faith Odhiambo, Adv. (Partner)</option>
                <option value="Senior Litigation Desk">Senior Litigation Desk</option>
                <option value="Conveyancing Team">Conveyancing Team</option>
              </select>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setAssigningLead(null)}
                className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveAssignee}
                className="px-4 py-1.5 bg-[#0284c7] hover:bg-[#0369a1] text-white font-semibold rounded shadow-xs"
              >
                Save Assignment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NEW LEAD INTAKE */}
      {showNewLeadModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">New Intake Lead</h3>
                <p className="text-xs text-slate-500">Record a new prospective matter or client inquiry</p>
              </div>
              <button onClick={() => setShowNewLeadModal(false)} className="p-1.5 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateLeadSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-slate-700 font-medium mb-1">Matter / Inquiry Title *</label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Commercial Lease Contract Dispute"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Contact Name *</label>
                  <input
                    type="text"
                    required
                    value={newContactName}
                    onChange={(e) => setNewContactName(e.target.value)}
                    placeholder="e.g. Isaac Nyabuto"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Company / Entity</label>
                  <input
                    type="text"
                    value={newCompany}
                    onChange={(e) => setNewCompany(e.target.value)}
                    placeholder="e.g. Meghan Distributors Ltd"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="isaac@example.com"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="0712345678"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Source</label>
                  <select
                    value={newSource}
                    onChange={(e) => setNewSource(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Google">Google</option>
                    <option value="Twitter">Twitter</option>
                    <option value="Just Dial">Just Dial</option>
                    <option value="Website Inquiry">Website Inquiry</option>
                    <option value="Referral">Referral</option>
                    <option value="LinkedIn">LinkedIn</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Status</label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="In talks">In talks</option>
                    <option value="Open">Open</option>
                    <option value="Proposal Sent">Proposal Sent</option>
                    <option value="Retained">Retained</option>
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-slate-700 font-medium mb-1">Assigned To</label>
                  <select
                    value={newAssignedTo}
                    onChange={(e) => setNewAssignedTo(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Everyone">Everyone</option>
                    <option value="Alexander Vano, Esq.">Alexander Vano, Esq.</option>
                    <option value="Faith Odhiambo, Adv.">Faith Odhiambo, Adv.</option>
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-slate-700 font-medium mb-1">Inquiry Scope & Notes</label>
                  <textarea
                    rows={3}
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    placeholder="Case scope, court jurisdiction, transaction volume, or initial client comments..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowNewLeadModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0284c7] hover:bg-[#0369a1] text-white font-semibold rounded-lg shadow-sm"
                >
                  Save Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT LEAD */}
      {editingLead && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Edit Lead Record</h3>
                <p className="text-xs text-slate-500">Update contact, pipeline, and assignment details</p>
              </div>
              <button onClick={() => setEditingLead(null)} className="p-1.5 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditLeadSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-slate-700 font-medium mb-1">Matter Title</label>
                  <input
                    type="text"
                    required
                    value={editingLead.title || editingLead.name}
                    onChange={(e) => setEditingLead({ ...editingLead, title: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Contact Name</label>
                  <input
                    type="text"
                    required
                    value={editingLead.contactName || editingLead.name}
                    onChange={(e) => setEditingLead({ ...editingLead, contactName: e.target.value, name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={editingLead.email}
                    onChange={(e) => setEditingLead({ ...editingLead, email: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Phone</label>
                  <input
                    type="text"
                    required
                    value={editingLead.phone}
                    onChange={(e) => setEditingLead({ ...editingLead, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Source</label>
                  <input
                    type="text"
                    value={editingLead.source}
                    onChange={(e) => setEditingLead({ ...editingLead, source: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Status</label>
                  <select
                    value={editingLead.status}
                    onChange={(e) => setEditingLead({ ...editingLead, status: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="In talks">In talks</option>
                    <option value="Open">Open</option>
                    <option value="Proposal Sent">Proposal Sent</option>
                    <option value="Retained">Retained</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Assigned To</label>
                  <select
                    value={editingLead.assignedTo || 'Everyone'}
                    onChange={(e) => setEditingLead({ ...editingLead, assignedTo: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Everyone">Everyone</option>
                    <option value="Alexander Vano, Esq.">Alexander Vano, Esq.</option>
                    <option value="Faith Odhiambo, Adv.">Faith Odhiambo, Adv.</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingLead(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0284c7] hover:bg-[#0369a1] text-white font-semibold rounded-lg shadow-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: IMPORT LEADS */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Import Leads from CSV / Excel</h3>
                <p className="text-xs text-slate-500">Bulk upload legal prospects, inquiries, and contact lists</p>
              </div>
              <button onClick={() => setShowImportModal(false)} className="p-1.5 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-cyan-500 transition-colors cursor-pointer bg-slate-50">
              <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <div className="text-xs font-semibold text-slate-700">
                Drop your CSV or XLSX file here, or browse
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Supports standard headers: Title, Contact Name, Email, Phone, Source
              </p>
            </div>

            <div className="bg-cyan-50 border border-cyan-100 rounded-xl p-3 text-xs text-cyan-800">
              <div className="font-semibold mb-1">CSV Template Format:</div>
              <div className="font-mono text-[11px] text-cyan-900">
                Title,Contact Name,Email,Phone,Source,Assigned To
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-xs">
              <button
                onClick={() => {
                  const sampleCsv = 'Title,Contact Name,Email,Phone,Source,Assigned To\n"Commercial Lease Dispute","Jane Doe","jane@sample.com","0711223344","Google","Everyone"';
                  const blob = new Blob([sampleCsv], { type: 'text/csv' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'leads_import_template.csv';
                  a.click();
                  showToast('Template downloaded.');
                }}
                className="text-[#0284c7] hover:underline font-semibold flex items-center space-x-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Sample CSV Template</span>
              </button>

              <button
                onClick={() => {
                  // Simulate successful batch import
                  const imported: CRMLead = {
                    id: `lead_imp_${Date.now()}`,
                    tenantId: tenant.id,
                    title: 'Acme Logistics Retainer Review',
                    contactName: 'Dennis Mutua',
                    name: 'Dennis Mutua',
                    email: 'd.mutua@acmelogistics.co.ke',
                    phone: '0718899001',
                    source: 'Google',
                    status: 'Open',
                    subStatus: 'Open',
                    assignedTo: 'Everyone',
                    lastContact: 'Just now',
                    practiceArea: 'Commercial Litigation',
                    estimatedValue: 1500000,
                    tags: ['Imported'],
                    score: 'Hot',
                    notes: 'Batch imported from verified legal inquiry sheet.',
                    conflictCheckStatus: 'Passed',
                  };
                  onAddLead(imported);
                  setShowImportModal(false);
                  showToast('Imported 1 lead record into directory.');
                }}
                className="px-4 py-2 bg-[#0284c7] hover:bg-[#0369a1] text-white font-semibold rounded-lg shadow-sm"
              >
                Import Sample Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: LEAD DETAIL INTELLIGENCE */}
      {selectedLeadForDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95 text-slate-800">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-base font-bold text-slate-900">
                    {selectedLeadForDetail.title || selectedLeadForDetail.name}
                  </h3>
                  <span className="bg-[#0284c7] text-white text-[10px] font-semibold px-2 py-0.5 rounded">
                    {selectedLeadForDetail.source}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Contact: {selectedLeadForDetail.contactName || selectedLeadForDetail.name} • Status: {selectedLeadForDetail.status}
                </p>
              </div>
              <button
                onClick={() => setSelectedLeadForDetail(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Details Cards */}
            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-semibold">Phone Contact</span>
                <span className="text-sm font-mono font-bold text-slate-900">
                  {selectedLeadForDetail.phone}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-semibold">Email</span>
                <span className="text-xs font-mono text-slate-900">
                  {selectedLeadForDetail.email}
                </span>
              </div>
            </div>

            {/* Information Grid */}
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-500 block text-[10px] font-semibold">Assigned To</span>
                  <span className="text-slate-900 font-medium">
                    {selectedLeadForDetail.assignedTo || 'Everyone'}
                  </span>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-500 block text-[10px] font-semibold">Last Contact</span>
                  <span className="text-slate-900 font-medium">
                    {selectedLeadForDetail.lastContact || '2 years ago'}
                  </span>
                </div>
              </div>

              {selectedLeadForDetail.notes && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-500 block text-[10px] font-semibold uppercase">Matter Notes & Scope</span>
                  <p className="text-slate-700 mt-1 leading-relaxed text-xs">
                    {selectedLeadForDetail.notes}
                  </p>
                </div>
              )}
            </div>

            {/* Actions Bar */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-xs">
              <button
                onClick={() => handleRunConflictCheck(selectedLeadForDetail)}
                className="flex items-center space-x-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Run Conflict Check</span>
              </button>

              <button
                onClick={() => {
                  onConvertLeadToClient(selectedLeadForDetail);
                  setSelectedLeadForDetail(null);
                }}
                className="px-4 py-2 bg-[#10b981] hover:bg-[#059669] text-white font-bold rounded-lg shadow-sm flex items-center space-x-1.5"
              >
                <UserCheck className="w-4 h-4" />
                <span>Convert to Active Client</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
