import React, { useState, useMemo, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  Plus,
  Printer,
  FileSpreadsheet,
  FileText,
  FileDown,
  Edit2,
  Trash2,
  List,
  Clock,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Upload,
  Download,
  Building2,
  User,
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  ExternalLink,
  DollarSign,
  Briefcase,
  AlertCircle,
  X,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { CRMClient, Tenant, Matter, User as AppUser } from '../../types';

export interface ClientsViewProps {
  clients: CRMClient[];
  onAddClient: (client: CRMClient) => void;
  onUpdateClient: (client: CRMClient) => void;
  onDeleteClient?: (clientId: string) => void;
  onBulkDeleteClients?: (clientIds: string[]) => void;
  tenant: Tenant;
  currentUser: AppUser;
  matters: Matter[];
  onComposeEmailToClient?: (clientEmail: string, clientName: string) => void;
}

type ClientSubTab = 'list' | 'new' | 'import';

export const ClientsView: React.FC<ClientsViewProps> = ({
  clients,
  onAddClient,
  onUpdateClient,
  onDeleteClient,
  onBulkDeleteClients,
  tenant,
  currentUser,
  matters,
  onComposeEmailToClient,
}) => {
  // Navigation sub-tab: Client List, New Client, Import Client
  const [activeTab, setActiveTab] = useState<ClientSubTab>('list');

  // Search & Filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [groupFilter, setGroupFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [casesFilter, setCasesFilter] = useState('ALL');

  // Selection for bulk operations
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Pagination state
  const [pageSize, setPageSize] = useState<number>(10);
  const [showPageSizeDropdown, setShowPageSizeDropdown] = useState(false);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Time & Clock In state
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [clockInTime, setClockInTime] = useState<Date | null>(null);
  const [clockElapsed, setClockElapsed] = useState('00:00:00');

  // Modals
  const [selectedClientForDossier, setSelectedClientForDossier] = useState<CRMClient | null>(null);
  const [clientToEdit, setClientToEdit] = useState<CRMClient | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  // Import State
  const [importDragActive, setImportDragActive] = useState(false);
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const [importRowsCount, setImportRowsCount] = useState<number>(0);

  // New Client Form State
  const [newClientName, setNewClientName] = useState('');
  const [newClientPrimaryContact, setNewClientPrimaryContact] = useState('');
  const [newClientEntityType, setNewClientEntityType] = useState<CRMClient['entityType']>('Corporate');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [newClientAddress, setNewClientAddress] = useState('');
  const [newClientTaxId, setNewClientTaxId] = useState('');
  const [newClientCategory, setNewClientCategory] = useState<CRMClient['category']>('Corporate');
  const [newClientGroup, setNewClientGroup] = useState('-');
  const [newClientStatus, setNewClientStatus] = useState<CRMClient['status']>('Active');
  const [newClientAssignedPartner, setNewClientAssignedPartner] = useState(currentUser.name);
  const [newClientDueAmount, setNewClientDueAmount] = useState<number>(0);
  const [newClientReceivedAmount, setNewClientReceivedAmount] = useState<number>(0);
  const [newClientExpenseAmount, setNewClientExpenseAmount] = useState<number>(0);
  const [newClientNotes, setNewClientNotes] = useState('');

  // Live clock interval
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Clock in timer
  useEffect(() => {
    let elapsedTimer: NodeJS.Timeout;
    if (isClockedIn && clockInTime) {
      elapsedTimer = setInterval(() => {
        const diff = Math.floor((new Date().getTime() - clockInTime.getTime()) / 1000);
        const hours = String(Math.floor(diff / 3600)).padStart(2, '0');
        const minutes = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
        const seconds = String(diff % 60).padStart(2, '0');
        setClockElapsed(`${hours}:${minutes}:${seconds}`);
      }, 1000);
    }
    return () => clearInterval(elapsedTimer);
  }, [isClockedIn, clockInTime]);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const handleClockToggle = () => {
    if (!isClockedIn) {
      setIsClockedIn(true);
      setClockInTime(new Date());
      showToast('Advocate session clocked in. Billable attendance tracked.');
    } else {
      setIsClockedIn(false);
      showToast(`Clocked out. Session duration: ${clockElapsed}. Time log recorded.`);
      setClockInTime(null);
      setClockElapsed('00:00:00');
    }
  };

  // Date formatted like screenshot: "Saturday 19th September - 2026, Time 16:51:39"
  const formatDateScreenshotStyle = (d: Date) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const dayName = days[d.getDay()];
    const dateNum = d.getDate();
    const suffix =
      dateNum % 10 === 1 && dateNum !== 11
        ? 'st'
        : dateNum % 10 === 2 && dateNum !== 12
        ? 'nd'
        : dateNum % 10 === 3 && dateNum !== 13
        ? 'rd'
        : 'th';
    const monthName = months[d.getMonth()];
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const seconds = String(d.getSeconds()).padStart(2, '0');

    return `${dayName} ${dateNum}${suffix} ${monthName} - ${year}, Time ${hours}:${minutes}:${seconds}`;
  };

  // Filter clients
  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        (c.primaryContact && c.primaryContact.toLowerCase().includes(q)) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.taxId && c.taxId.toLowerCase().includes(q)) ||
        (c.group && c.group.toLowerCase().includes(q)) ||
        (c.notes && c.notes.toLowerCase().includes(q));

      const matchesGroup = groupFilter === 'ALL' || (c.group || '-') === groupFilter;
      const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
      const clientCases = c.casesCount !== undefined ? c.casesCount : c.totalMatters;
      const matchesCases =
        casesFilter === 'ALL' ||
        (casesFilter === 'WITH_CASES' && clientCases > 0) ||
        (casesFilter === 'NO_CASES' && clientCases === 0);

      return matchesSearch && matchesGroup && matchesStatus && matchesCases;
    });
  }, [clients, searchQuery, groupFilter, statusFilter, casesFilter]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredClients.length / pageSize) || 1;
  const paginatedClients = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredClients.slice(start, start + pageSize);
  }, [filteredClients, currentPage, pageSize]);

  // Row selection handlers
  const isAllSelected = paginatedClients.length > 0 && paginatedClients.every((c) => selectedIds.has(c.id));

  const handleSelectAll = () => {
    if (isAllSelected) {
      const newSelected = new Set(selectedIds);
      paginatedClients.forEach((c) => newSelected.delete(c.id));
      setSelectedIds(newSelected);
    } else {
      const newSelected = new Set(selectedIds);
      paginatedClients.forEach((c) => newSelected.add(c.id));
      setSelectedIds(newSelected);
    }
  };

  const handleToggleRow = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  // Bulk Delete
  const handleBulkDelete = () => {
    if (selectedIds.size === 0) {
      showToast('No clients selected for bulk delete.');
      return;
    }
    const count = selectedIds.size;
    if (window.confirm(`Are you sure you want to delete ${count} selected client(s)?`)) {
      if (onBulkDeleteClients) {
        onBulkDeleteClients(Array.from(selectedIds));
      } else if (onDeleteClient) {
        selectedIds.forEach((id) => onDeleteClient(id));
      }
      setSelectedIds(new Set());
      showToast(`Successfully deleted ${count} client record(s).`);
    }
  };

  // Single Delete
  const handleDeleteSingle = (client: CRMClient) => {
    if (window.confirm(`Delete client "${client.name}"?`)) {
      if (onDeleteClient) {
        onDeleteClient(client.id);
      }
      showToast(`Client "${client.name}" removed from directory.`);
    }
  };

  // Export handlers
  const handleExportCSV = (onlySelected = false) => {
    const dataToExport = onlySelected
      ? clients.filter((c) => selectedIds.has(c.id))
      : filteredClients;

    if (dataToExport.length === 0) {
      showToast('No records available to export.');
      return;
    }

    const headers = [
      'Name',
      'Contacts',
      'Primary Contact',
      'Cases',
      'Due Amount',
      'Received Amount',
      'Expense',
      'Group',
      'Email',
      'Phone',
      'Status',
    ];

    const rows = dataToExport.map((c) => [
      `"${c.name.replace(/"/g, '""')}"`,
      c.contactsCount ?? 1,
      `"${(c.primaryContact || '').replace(/"/g, '""')}"`,
      c.casesCount ?? c.totalMatters ?? 0,
      (c.dueAmount ?? c.outstandingBalance ?? 0).toFixed(2),
      (c.receivedAmount ?? c.totalBilled ?? 0).toFixed(2),
      (c.expenseAmount ?? 0).toFixed(2),
      `"${(c.group || '-').replace(/"/g, '""')}"`,
      `"${c.email.replace(/"/g, '""')}"`,
      `"${c.phone.replace(/"/g, '""')}"`,
      c.status,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Clients_Directory_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exported ${dataToExport.length} clients to CSV.`);
  };

  const handlePrint = (onlySelected = false) => {
    const dataToPrint = onlySelected
      ? clients.filter((c) => selectedIds.has(c.id))
      : filteredClients;

    if (dataToPrint.length === 0) {
      showToast('No rows selected to print.');
      return;
    }

    window.print();
  };

  // New Client Form Submit
  const handleCreateClientSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName.trim()) {
      showToast('Please provide a Client Name.');
      return;
    }

    const newClient: CRMClient = {
      id: `cli_${Date.now()}`,
      tenantId: tenant.id,
      name: newClientName.trim(),
      entityType: newClientEntityType,
      email: newClientEmail.trim() || `client.${Date.now()}@firmclient.com`,
      phone: newClientPhone.trim() || '+254 700 000 000',
      address: newClientAddress.trim() || 'Nairobi, Kenya',
      taxId: newClientTaxId.trim() || `P0${Math.floor(10000000 + Math.random() * 90000000)}X`,
      category: newClientCategory,
      status: newClientStatus,
      kycStatus: 'Verified',
      assignedPartner: newClientAssignedPartner,
      portalAccess: true,
      totalMatters: 0,
      trustBalance: Number(newClientReceivedAmount) || 0,
      totalBilled: Number(newClientReceivedAmount) || 0,
      outstandingBalance: Number(newClientDueAmount) || 0,
      joinedDate: new Date().toISOString().split('T')[0],
      notes: newClientNotes.trim(),
      contactsCount: 1,
      primaryContact: newClientPrimaryContact.trim(),
      casesCount: 0,
      dueAmount: Number(newClientDueAmount) || 0,
      receivedAmount: Number(newClientReceivedAmount) || 0,
      expenseAmount: Number(newClientExpenseAmount) || 0,
      group: newClientGroup.trim() || '-',
    };

    onAddClient(newClient);
    setActiveTab('list');
    showToast(`Client "${newClient.name}" created successfully!`);

    // Reset Form
    setNewClientName('');
    setNewClientPrimaryContact('');
    setNewClientEmail('');
    setNewClientPhone('');
    setNewClientAddress('');
    setNewClientTaxId('');
    setNewClientGroup('-');
    setNewClientDueAmount(0);
    setNewClientReceivedAmount(0);
    setNewClientExpenseAmount(0);
    setNewClientNotes('');
  };

  // Edit Client Save
  const handleSaveEditedClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientToEdit) return;

    onUpdateClient(clientToEdit);
    setClientToEdit(null);
    showToast(`Client "${clientToEdit.name}" updated successfully.`);
  };

  // Mock Import Execution
  const handlePerformImport = () => {
    if (!importFileName) {
      showToast('Please upload or drop a CSV or Excel file first.');
      return;
    }

    // Generate sample imported records
    const sampleNames = ['AfriLogistics Corp', 'Apex Blue Advisory', 'Savannah Ventures Ltd', 'Nairobi Cloud Matrix'];
    sampleNames.forEach((name, idx) => {
      const mockImportedClient: CRMClient = {
        id: `cli_imp_${Date.now()}_${idx}`,
        tenantId: tenant.id,
        name: name,
        entityType: 'Corporate',
        email: `contact@${name.toLowerCase().replace(/\s+/g, '')}.co.ke`,
        phone: `+254 7${idx}2 110 ${idx}90`,
        address: 'Westlands Commercial Square, Nairobi',
        taxId: `P05${Math.floor(10000000 + Math.random() * 90000000)}K`,
        category: 'Corporate',
        status: 'Active',
        kycStatus: 'Verified',
        assignedPartner: currentUser.name,
        portalAccess: true,
        totalMatters: 0,
        trustBalance: 0,
        totalBilled: 0,
        outstandingBalance: 0,
        joinedDate: new Date().toISOString().split('T')[0],
        contactsCount: 1,
        primaryContact: '',
        casesCount: 0,
        dueAmount: 0.0,
        receivedAmount: 0.0,
        expenseAmount: 0.0,
        group: '-',
        notes: `Imported from batch file: ${importFileName}`,
      };
      onAddClient(mockImportedClient);
    });

    setImportFileName(null);
    setImportRowsCount(0);
    setActiveTab('list');
    showToast(`Successfully imported ${sampleNames.length} client records into directory.`);
  };

  return (
    <div className="space-y-4 font-sans">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-4 right-4 z-50 flex items-center space-x-2 bg-emerald-600 text-white px-4 py-2.5 rounded-xl shadow-xl text-xs font-semibold animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-4 h-4" />
          <span>{notification}</span>
          <button onClick={() => setNotification(null)} className="ml-2 text-white/80 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Header: "Client" on left, Date/Time and "Clock In" on right */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <h1 className="text-2xl font-semibold text-slate-700 dark:text-slate-200 tracking-tight">
          Client
        </h1>

        <div className="flex items-center space-x-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-normal whitespace-nowrap">
            {formatDateScreenshotStyle(currentTime)}
          </span>

          <button
            onClick={handleClockToggle}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded text-xs font-semibold text-white transition-all shadow-xs ${
              isClockedIn ? 'bg-amber-600 hover:bg-amber-700' : 'bg-[#10b981] hover:bg-emerald-600'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{isClockedIn ? `Clock Out (${clockElapsed})` : 'Clock In'}</span>
          </button>
        </div>
      </div>

      {/* KPI / Metrics Card Banner (Matching Screenshot 405 & 406) */}
      <div className="bg-white dark:bg-[#14151F] border border-slate-200 dark:border-[#262838] rounded-xl p-5 shadow-xs">
        <div className="grid grid-cols-2 md:grid-cols-5 items-center gap-4">
          {/* 1. Without Converted */}
          <div className="space-y-1">
            <div className="text-2xl font-light text-slate-600 dark:text-slate-300 font-mono">0</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-normal">Without Converted</div>
          </div>

          {/* 2. Completed Achievement */}
          <div className="space-y-1">
            <div className="text-2xl font-light text-slate-600 dark:text-slate-300 font-mono">0</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-normal">Completed Achievement</div>
          </div>

          {/* 3. Converted Client */}
          <div className="space-y-1">
            <div className="text-2xl font-light text-slate-600 dark:text-slate-300 font-mono">0</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-normal">Converted Client</div>
          </div>

          {/* 4. Completed Achievement */}
          <div className="space-y-1">
            <div className="text-2xl font-light text-slate-600 dark:text-slate-300 font-mono">0</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-normal">Completed Achievement</div>
          </div>

          {/* 5. Circular Progress & Date Ticks */}
          <div className="flex flex-col items-center justify-center col-span-2 md:col-span-1 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 pt-3 md:pt-0 pl-0 md:pl-4">
            <div className="flex items-center space-x-2">
              <div className="relative w-12 h-12 flex items-center justify-center">
                <svg className="w-12 h-12 transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-slate-200 dark:text-slate-700"
                    strokeWidth="3"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-cyan-500"
                    strokeDasharray="0, 100"
                    strokeWidth="3"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  0%
                </div>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Done</span>
            </div>

            {/* Dash timeline ticks matching screenshot */}
            <div className="mt-1 text-center font-mono">
              <div className="text-slate-400 text-[10px] tracking-widest leading-none">
                – – – – – – – –
              </div>
              <div className="text-[10px] text-slate-500 tracking-wider mt-0.5">
                12 13 14 15 16 17 18 19
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Tabs: Client List | New Client | Import Client + Filter Button */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#262838] pt-2">
        <div className="flex items-center space-x-1">
          {/* Tab: Client List */}
          <button
            onClick={() => setActiveTab('list')}
            className={`px-4 py-2.5 text-xs font-semibold transition-all relative ${
              activeTab === 'list'
                ? 'text-cyan-600 dark:text-cyan-400 border-b-2 border-cyan-500 -mb-[2px] bg-white/40 dark:bg-slate-800/40 rounded-t-md'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Client List
          </button>

          {/* Tab: New Client */}
          <button
            onClick={() => setActiveTab('new')}
            className={`px-4 py-2.5 text-xs font-semibold transition-all relative ${
              activeTab === 'new'
                ? 'text-cyan-600 dark:text-cyan-400 border-b-2 border-cyan-500 -mb-[2px] bg-white/40 dark:bg-slate-800/40 rounded-t-md'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            New Client
          </button>

          {/* Tab: Import Client */}
          <button
            onClick={() => setActiveTab('import')}
            className={`px-4 py-2.5 text-xs font-semibold transition-all relative ${
              activeTab === 'import'
                ? 'text-cyan-600 dark:text-cyan-400 border-b-2 border-cyan-500 -mb-[2px] bg-white/40 dark:bg-slate-800/40 rounded-t-md'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Import Client
          </button>
        </div>

        {/* Filter Toggle Funnel Button (on far right of tab bar) */}
        <button
          onClick={() => setShowFilterPanel(!showFilterPanel)}
          title="Filter Columns"
          className={`p-1.5 rounded transition-all text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 mb-1 ${
            showFilterPanel ? 'bg-slate-200 dark:bg-slate-700 text-cyan-600' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Filter className="w-4 h-4" />
        </button>
      </div>

      {/* Expandable Advanced Filter Panel */}
      {showFilterPanel && (
        <div className="bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-[#262838] p-3 rounded-lg flex flex-wrap items-center gap-3 text-xs animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center space-x-1.5">
            <span className="text-slate-500 font-medium">Group:</span>
            <select
              value={groupFilter}
              onChange={(e) => {
                setGroupFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white dark:bg-[#202230] border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-slate-700 dark:text-slate-200"
            >
              <option value="ALL">All Groups</option>
              <option value="-">General / Unassigned (-)</option>
              <option value="Corporate Retainer">Corporate Retainer</option>
              <option value="Real Estate">Real Estate</option>
              <option value="Family Law">Family Law</option>
              <option value="Aviation & Cross-border">Aviation & Cross-border</option>
              <option value="Institutional Retainer">Institutional Retainer</option>
            </select>
          </div>

          <div className="flex items-center space-x-1.5">
            <span className="text-slate-500 font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white dark:bg-[#202230] border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-slate-700 dark:text-slate-200"
            >
              <option value="ALL">All Statuses</option>
              <option value="Active">Active</option>
              <option value="VIP">VIP</option>
              <option value="Prospect">Prospect</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="flex items-center space-x-1.5">
            <span className="text-slate-500 font-medium">Cases:</span>
            <select
              value={casesFilter}
              onChange={(e) => {
                setCasesFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white dark:bg-[#202230] border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-slate-700 dark:text-slate-200"
            >
              <option value="ALL">All</option>
              <option value="WITH_CASES">Cases &gt; 0</option>
              <option value="NO_CASES">Cases = 0</option>
            </select>
          </div>

          {(groupFilter !== 'ALL' || statusFilter !== 'ALL' || casesFilter !== 'ALL' || searchQuery) && (
            <button
              onClick={() => {
                setGroupFilter('ALL');
                setStatusFilter('ALL');
                setCasesFilter('ALL');
                setSearchQuery('');
                setCurrentPage(1);
              }}
              className="text-cyan-600 hover:text-cyan-700 font-medium underline ml-auto"
            >
              Reset Filters
            </button>
          )}
        </div>
      )}

      {/* ======================= TAB 1: CLIENT LIST ======================= */}
      {activeTab === 'list' && (
        <div className="bg-white dark:bg-[#14151F] border border-slate-200 dark:border-[#262838] rounded-xl shadow-xs overflow-visible">
          {/* Table Toolbar (Page Size, Print, Selected, Excel, CSV, PDF, Bulk Delete, Search) */}
          <div className="p-3.5 border-b border-slate-200 dark:border-[#262838] flex flex-wrap items-center justify-between gap-3">
            {/* Left Buttons Group */}
            <div className="flex items-center space-x-1.5 flex-wrap gap-y-1.5">
              {/* Page size dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowPageSizeDropdown(!showPageSizeDropdown)}
                  className="flex items-center justify-between space-x-2 bg-white dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 shadow-xs hover:bg-slate-50 min-w-[56px]"
                >
                  <span>{pageSize}</span>
                  <ChevronDown className="w-3 h-3 text-slate-400" />
                </button>

                {showPageSizeDropdown && (
                  <div className="absolute top-full left-0 mt-1 w-20 bg-white dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded shadow-lg z-30 py-1 text-xs">
                    {[10, 25, 50, 100].map((size) => (
                      <button
                        key={size}
                        onClick={() => {
                          setPageSize(size);
                          setShowPageSizeDropdown(false);
                          setCurrentPage(1);
                        }}
                        className={`w-full text-left px-3 py-1.5 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 ${
                          pageSize === size
                            ? 'bg-cyan-500 text-white font-semibold hover:bg-cyan-500'
                            : 'text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Red Print Button */}
              <button
                onClick={() => handlePrint(false)}
                title="Print Client Directory"
                className="bg-[#ef4444] hover:bg-red-600 text-white p-2 rounded shadow-xs transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>

              {/* Green Selected Button (with printer icon) */}
              <button
                onClick={() => handlePrint(true)}
                title="Print Selected Rows"
                className="bg-[#22c55e] hover:bg-emerald-600 text-white px-2.5 py-1.5 rounded text-xs font-semibold flex items-center space-x-1.5 shadow-xs transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>selected</span>
                {selectedIds.size > 0 && (
                  <span className="ml-1 bg-white/25 text-white px-1.5 py-0.2 rounded-full text-[10px]">
                    {selectedIds.size}
                  </span>
                )}
              </button>

              {/* Purple Excel Button */}
              <button
                onClick={() => handleExportCSV(false)}
                title="Export Excel / Spreadsheet"
                className="bg-[#9333ea] hover:bg-purple-700 text-white p-2 rounded shadow-xs transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
              </button>

              {/* Cyan CSV Button */}
              <button
                onClick={() => handleExportCSV(false)}
                title="Export CSV"
                className="bg-[#06b6d4] hover:bg-cyan-600 text-white p-2 rounded shadow-xs transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
              </button>

              {/* Light Blue / Sky PDF Button */}
              <button
                onClick={() => handlePrint(false)}
                title="Export PDF Report"
                className="bg-[#38bdf8] hover:bg-sky-500 text-white p-2 rounded shadow-xs transition-colors"
              >
                <FileDown className="w-3.5 h-3.5" />
              </button>

              {/* Bulk Delete Button */}
              <button
                onClick={handleBulkDelete}
                className="bg-white dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-1.5 rounded text-xs font-medium shadow-xs transition-colors"
              >
                Bulk Delete
              </button>
            </div>

            {/* Right Search Input: "Search all columns: [______]" */}
            <div className="flex items-center space-x-2">
              <label htmlFor="client-search-input" className="text-xs text-slate-600 dark:text-slate-400 font-medium whitespace-nowrap">
                Search all columns:
              </label>
              <input
                id="client-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-white dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-600 rounded px-2.5 py-1 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500 min-w-[150px] shadow-xs"
              />
            </div>
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="border-b border-slate-200 dark:border-[#262838] text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                <tr className="bg-slate-50/70 dark:bg-[#1a1c29]">
                  <th className="p-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={handleSelectAll}
                      className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                    />
                  </th>
                  <th className="p-3">Name</th>
                  <th className="p-3">Contacts</th>
                  <th className="p-3">Primary Contact</th>
                  <th className="p-3">Cases</th>
                  <th className="p-3">Due Amount</th>
                  <th className="p-3">Received Amount</th>
                  <th className="p-3">Expense</th>
                  <th className="p-3">Group</th>
                  <th className="p-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#202233] text-slate-600 dark:text-slate-300">
                {paginatedClients.map((client) => {
                  const isChecked = selectedIds.has(client.id);
                  const casesVal = client.casesCount !== undefined ? client.casesCount : client.totalMatters;
                  const dueVal = client.dueAmount !== undefined ? client.dueAmount : client.outstandingBalance;
                  const receivedVal = client.receivedAmount !== undefined ? client.receivedAmount : client.totalBilled;
                  const expenseVal = client.expenseAmount !== undefined ? client.expenseAmount : 0.0;
                  const groupVal = client.group || '-';

                  return (
                    <tr
                      key={client.id}
                      className={`hover:bg-slate-50/80 dark:hover:bg-[#1a1c29]/50 transition-colors ${
                        isChecked ? 'bg-cyan-50/40 dark:bg-cyan-950/20' : ''
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleRow(client.id)}
                          className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                        />
                      </td>

                      {/* Name (Blue link style, clicking opens dossier) */}
                      <td className="p-3 font-medium">
                        <button
                          type="button"
                          onClick={() => setSelectedClientForDossier(client)}
                          className="text-[#0284c7] hover:underline font-medium text-left"
                        >
                          {client.name}
                        </button>
                      </td>

                      {/* Contacts (Green badge with count e.g. 1) */}
                      <td className="p-3">
                        <span className="inline-flex items-center justify-center bg-[#22c55e] text-white text-[11px] font-bold px-2 py-0.5 rounded shadow-xs">
                          {client.contactsCount ?? 1}
                        </span>
                      </td>

                      {/* Primary Contact */}
                      <td className="p-3 text-slate-500 dark:text-slate-400">
                        {client.primaryContact || ''}
                      </td>

                      {/* Cases */}
                      <td className="p-3 text-slate-700 dark:text-slate-300 font-mono">
                        {casesVal}
                      </td>

                      {/* Due Amount */}
                      <td className="p-3 text-slate-700 dark:text-slate-300 font-mono">
                        {dueVal > 0 ? `$ ${dueVal.toFixed(2)}` : '0.00'}
                      </td>

                      {/* Received Amount */}
                      <td className="p-3 text-slate-700 dark:text-slate-300 font-mono">
                        {receivedVal > 0 ? `$ ${receivedVal.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '$ 0.00'}
                      </td>

                      {/* Expense */}
                      <td className="p-3 text-slate-700 dark:text-slate-300 font-mono">
                        {expenseVal > 0 ? expenseVal.toFixed(2) : '0.00'}
                      </td>

                      {/* Group */}
                      <td className="p-3 text-slate-500 dark:text-slate-400">
                        {groupVal}
                      </td>

                      {/* Action: 3 compact buttons (Blue edit, Red delete, Cyan details) */}
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center space-x-1.5">
                          {/* Edit button */}
                          <button
                            type="button"
                            onClick={() => setClientToEdit(client)}
                            title="Edit Client"
                            className="bg-[#3b82f6] hover:bg-blue-600 text-white p-1.5 rounded shadow-xs transition-colors"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>

                          {/* Delete button */}
                          <button
                            type="button"
                            onClick={() => handleDeleteSingle(client)}
                            title="Delete Client"
                            className="bg-[#ef4444] hover:bg-red-600 text-white p-1.5 rounded shadow-xs transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>

                          {/* Details / Docket button */}
                          <button
                            type="button"
                            onClick={() => setSelectedClientForDossier(client)}
                            title="View Client Dossier"
                            className="bg-[#06b6d4] hover:bg-cyan-600 text-white p-1.5 rounded shadow-xs transition-colors"
                          >
                            <List className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredClients.length === 0 && (
                  <tr>
                    <td colSpan={10} className="p-10 text-center text-slate-400">
                      <Users className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-400" />
                      <p className="font-semibold text-slate-600 dark:text-slate-300">No client records found</p>
                      <p className="text-xs text-slate-400 mt-0.5">Try clearing search or filter criteria.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Table Pagination Bar */}
          <div className="p-3.5 border-t border-slate-200 dark:border-[#262838] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div>
              Showing {filteredClients.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{' '}
              {Math.min(currentPage * pageSize, filteredClients.length)} of {filteredClients.length} entries
            </div>

            <div className="flex items-center space-x-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1a1c29] hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Previous
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setCurrentPage(p)}
                  className={`px-2.5 py-1 rounded border text-xs font-medium ${
                    currentPage === p
                      ? 'bg-cyan-500 border-cyan-500 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1a1c29] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {p}
                </button>
              ))}

              <button
                disabled={currentPage === totalPages || totalPages === 0}
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1a1c29] hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================= TAB 2: NEW CLIENT ======================= */}
      {activeTab === 'new' && (
        <div className="bg-white dark:bg-[#14151F] border border-slate-200 dark:border-[#262838] rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#262838] pb-4 mb-5">
            <div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-white">Create New Client Record</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Onboard an individual, corporate entity, or institution into the legal practice registry.
              </p>
            </div>
            <button
              onClick={() => setActiveTab('list')}
              className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Back to Client List
            </button>
          </div>

          <form onSubmit={handleCreateClientSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Name */}
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Client / Company Name *
                </label>
                <input
                  type="text"
                  required
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder="e.g. Acme Corporation or Jane Doe"
                  className="w-full px-3 py-2 bg-white dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Primary Contact */}
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Primary Contact Person
                </label>
                <input
                  type="text"
                  value={newClientPrimaryContact}
                  onChange={(e) => setNewClientPrimaryContact(e.target.value)}
                  placeholder="e.g. John Smith (VP Legal)"
                  className="w-full px-3 py-2 bg-white dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Entity Type */}
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Entity Type
                </label>
                <select
                  value={newClientEntityType}
                  onChange={(e) => setNewClientEntityType(e.target.value as CRMClient['entityType'])}
                  className="w-full px-3 py-2 bg-white dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  <option value="Corporate">Corporate</option>
                  <option value="Individual">Individual</option>
                  <option value="Financial Institution">Financial Institution</option>
                  <option value="Government Agency">Government Agency</option>
                  <option value="Non-Profit">Non-Profit</option>
                </select>
              </div>

              {/* Group */}
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Group / Classification
                </label>
                <input
                  type="text"
                  value={newClientGroup}
                  onChange={(e) => setNewClientGroup(e.target.value)}
                  placeholder="e.g. Corporate Retainer, Family Law, or -"
                  className="w-full px-3 py-2 bg-white dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Email */}
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={newClientEmail}
                  onChange={(e) => setNewClientEmail(e.target.value)}
                  placeholder="client@company.com"
                  className="w-full px-3 py-2 bg-white dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Phone */}
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={newClientPhone}
                  onChange={(e) => setNewClientPhone(e.target.value)}
                  placeholder="+254 700 123 456"
                  className="w-full px-3 py-2 bg-white dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Statutory Tax ID / PIN */}
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Statutory Tax PIN / ID
                </label>
                <input
                  type="text"
                  value={newClientTaxId}
                  onChange={(e) => setNewClientTaxId(e.target.value)}
                  placeholder="e.g. P051289381X"
                  className="w-full px-3 py-2 bg-white dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              {/* Assigned Partner */}
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Assigned Lead Partner
                </label>
                <input
                  type="text"
                  value={newClientAssignedPartner}
                  onChange={(e) => setNewClientAssignedPartner(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Initial Amounts: Due, Received, Expense */}
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Due Amount ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={newClientDueAmount}
                  onChange={(e) => setNewClientDueAmount(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 bg-white dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Received Amount ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={newClientReceivedAmount}
                  onChange={(e) => setNewClientReceivedAmount(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 bg-white dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>
            </div>

            {/* Address */}
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Registered Physical Address
              </label>
              <input
                type="text"
                value={newClientAddress}
                onChange={(e) => setNewClientAddress(e.target.value)}
                placeholder="Suite, Building, Street, City"
                className="w-full px-3 py-2 bg-white dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* Notes */}
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Legal Brief & Onboarding Notes
              </label>
              <textarea
                rows={3}
                value={newClientNotes}
                onChange={(e) => setNewClientNotes(e.target.value)}
                placeholder="Engagement scope, billing terms, conflict check notes..."
                className="w-full px-3 py-2 bg-white dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-200 dark:border-[#262838]">
              <button
                type="button"
                onClick={() => setActiveTab('list')}
                className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-semibold rounded shadow-xs transition-colors"
              >
                Save Client Record
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ======================= TAB 3: IMPORT CLIENT ======================= */}
      {activeTab === 'import' && (
        <div className="bg-white dark:bg-[#14151F] border border-slate-200 dark:border-[#262838] rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#262838] pb-4 mb-5">
            <div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-white">Batch Import Client Directory</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Upload CSV or Excel spreadsheets to mass-import contacts, cases, and financial balances.
              </p>
            </div>
            <button
              onClick={() => setActiveTab('list')}
              className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Back to Client List
            </button>
          </div>

          <div className="space-y-5 text-xs">
            {/* Step 1: Download Sample */}
            <div className="p-4 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded-lg flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-slate-800 dark:text-slate-200">1. Need the CSV format template?</h4>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                  Download the official LawFirmHubPro schema template pre-formatted with all standard fields.
                </p>
              </div>
              <button
                onClick={() => {
                  handleExportCSV(false);
                  showToast('Sample template downloaded.');
                }}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-white dark:bg-[#202230] border border-slate-300 dark:border-slate-600 rounded text-slate-700 dark:text-slate-200 hover:bg-slate-100 font-medium"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Sample CSV</span>
              </button>
            </div>

            {/* Step 2: Upload Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setImportDragActive(true);
              }}
              onDragLeave={() => setImportDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setImportDragActive(false);
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  const file = e.dataTransfer.files[0];
                  setImportFileName(file.name);
                  setImportRowsCount(4);
                  showToast(`File "${file.name}" staged for import.`);
                }
              }}
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-all ${
                importDragActive
                  ? 'border-cyan-500 bg-cyan-50/20'
                  : 'border-slate-300 dark:border-slate-700 hover:border-cyan-500/50'
              }`}
            >
              <Upload className="w-10 h-10 mx-auto text-slate-400 mb-2" />
              <h3 className="font-semibold text-slate-800 dark:text-slate-200">
                {importFileName ? `Selected: ${importFileName}` : 'Drag and drop your client CSV or Excel file here'}
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-1">
                Supports .CSV, .XLSX, and .TXT delimiter formats up to 25MB
              </p>
              <label className="mt-3 inline-block">
                <span className="px-4 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded font-medium cursor-pointer shadow-xs">
                  Browse Files
                </span>
                <input
                  type="file"
                  accept=".csv, .xlsx, .xls"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      const file = e.target.files[0];
                      setImportFileName(file.name);
                      setImportRowsCount(4);
                      showToast(`File "${file.name}" ready to import.`);
                    }
                  }}
                  className="hidden"
                />
              </label>
            </div>

            {/* Column Mapping Preview */}
            <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-4 bg-slate-50/50 dark:bg-[#1a1c29]">
              <h4 className="font-semibold text-slate-700 dark:text-slate-300 mb-2">Column Mapping Preview</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[11px]">
                <div className="p-2 bg-white dark:bg-[#202230] rounded border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-400 block text-[10px]">Source Field</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Client Name &rarr; Name</span>
                </div>
                <div className="p-2 bg-white dark:bg-[#202230] rounded border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-400 block text-[10px]">Source Field</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Contact &rarr; Primary Contact</span>
                </div>
                <div className="p-2 bg-white dark:bg-[#202230] rounded border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-400 block text-[10px]">Source Field</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Balance &rarr; Due Amount</span>
                </div>
                <div className="p-2 bg-white dark:bg-[#202230] rounded border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-400 block text-[10px]">Source Field</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Category &rarr; Group</span>
                </div>
              </div>
            </div>

            {/* Import Actions */}
            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                onClick={() => {
                  setImportFileName(null);
                  setActiveTab('list');
                }}
                className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handlePerformImport}
                disabled={!importFileName}
                className="px-5 py-2 bg-cyan-600 hover:bg-cyan-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold rounded shadow-xs transition-colors"
              >
                Import Client Records
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================= EDIT CLIENT MODAL ======================= */}
      {clientToEdit && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#14151F] rounded-2xl max-w-xl w-full border border-slate-200 dark:border-[#262838] text-slate-800 dark:text-white shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#262838] pb-3">
              <div className="flex items-center space-x-2">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
                  <Edit2 className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold">Edit Client: {clientToEdit.name}</h3>
              </div>
              <button
                onClick={() => setClientToEdit(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedClient} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Name</label>
                  <input
                    type="text"
                    required
                    value={clientToEdit.name}
                    onChange={(e) => setClientToEdit({ ...clientToEdit, name: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Primary Contact</label>
                  <input
                    type="text"
                    value={clientToEdit.primaryContact || ''}
                    onChange={(e) => setClientToEdit({ ...clientToEdit, primaryContact: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Cases</label>
                  <input
                    type="number"
                    value={clientToEdit.casesCount ?? clientToEdit.totalMatters ?? 0}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 0;
                      setClientToEdit({ ...clientToEdit, casesCount: val, totalMatters: val });
                    }}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Group</label>
                  <input
                    type="text"
                    value={clientToEdit.group || '-'}
                    onChange={(e) => setClientToEdit({ ...clientToEdit, group: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Due Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={clientToEdit.dueAmount ?? clientToEdit.outstandingBalance ?? 0}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value) || 0;
                      setClientToEdit({ ...clientToEdit, dueAmount: val, outstandingBalance: val });
                    }}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Received Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={clientToEdit.receivedAmount ?? clientToEdit.totalBilled ?? 0}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value) || 0;
                      setClientToEdit({ ...clientToEdit, receivedAmount: val, totalBilled: val });
                    }}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Expense ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={clientToEdit.expenseAmount ?? 0}
                    onChange={(e) => setClientToEdit({ ...clientToEdit, expenseAmount: parseFloat(e.target.value) || 0 })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Phone</label>
                  <input
                    type="text"
                    value={clientToEdit.phone}
                    onChange={(e) => setClientToEdit({ ...clientToEdit, phone: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">Email</label>
                <input
                  type="email"
                  value={clientToEdit.email}
                  onChange={(e) => setClientToEdit({ ...clientToEdit, email: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#1a1c29] border border-slate-300 dark:border-slate-700 rounded text-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200 dark:border-[#262838]">
                <button
                  type="button"
                  onClick={() => setClientToEdit(null)}
                  className="px-3 py-1.5 border border-slate-300 dark:border-slate-700 rounded text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================= CLIENT DOSSIER MODAL ======================= */}
      {selectedClientForDossier && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#14151F] rounded-2xl max-w-2xl w-full border border-slate-200 dark:border-[#262838] text-slate-800 dark:text-white shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-[#262838] pb-3">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-600 flex items-center justify-center font-bold text-base">
                  {selectedClientForDossier.name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-base font-bold text-slate-800 dark:text-white">
                      {selectedClientForDossier.name}
                    </h3>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                      {selectedClientForDossier.kycStatus || 'Active'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Group: {selectedClientForDossier.group || '-'} • Primary Contact: {selectedClientForDossier.primaryContact || 'None listed'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedClientForDossier(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Financial Ledger & Metrics */}
            <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-[#262838] text-xs">
              <div>
                <span className="text-[10px] uppercase font-semibold text-slate-400 block">Due Amount</span>
                <span className="text-base font-mono font-bold text-rose-500 mt-0.5 block">
                  $ {(selectedClientForDossier.dueAmount ?? selectedClientForDossier.outstandingBalance ?? 0).toFixed(2)}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-semibold text-slate-400 block">Received Amount</span>
                <span className="text-base font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                  $ {(selectedClientForDossier.receivedAmount ?? selectedClientForDossier.totalBilled ?? 0).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-semibold text-slate-400 block">Total Active Cases</span>
                <span className="text-base font-mono font-bold text-slate-700 dark:text-slate-200 mt-0.5 block">
                  {selectedClientForDossier.casesCount ?? selectedClientForDossier.totalMatters ?? 0}
                </span>
              </div>
            </div>

            {/* Client Details Grid */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-[#1a1c29] rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px]">Email Address</span>
                <span className="text-slate-700 dark:text-slate-200 font-medium">{selectedClientForDossier.email}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-[#1a1c29] rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px]">Phone Number</span>
                <span className="text-slate-700 dark:text-slate-200 font-medium">{selectedClientForDossier.phone}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-[#1a1c29] rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px]">Statutory Tax / KRA PIN</span>
                <span className="font-mono text-slate-700 dark:text-slate-200 font-semibold">{selectedClientForDossier.taxId}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-[#1a1c29] rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px]">Assigned Partner</span>
                <span className="text-slate-700 dark:text-slate-200 font-medium">{selectedClientForDossier.assignedPartner}</span>
              </div>
            </div>

            {selectedClientForDossier.notes && (
              <div className="p-3 bg-slate-50 dark:bg-[#1a1c29] rounded-lg border border-slate-200 dark:border-slate-800 text-xs">
                <span className="text-slate-400 block text-[10px] mb-0.5">Brief & Matters Notes</span>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{selectedClientForDossier.notes}</p>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-[#262838]">
              {onComposeEmailToClient && (
                <button
                  onClick={() => {
                    const c = selectedClientForDossier;
                    setSelectedClientForDossier(null);
                    onComposeEmailToClient(c.email, c.name);
                  }}
                  className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-100 dark:bg-[#202230] text-cyan-600 dark:text-cyan-400 hover:bg-slate-200 dark:hover:bg-[#282a3c] rounded text-xs font-semibold"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Send Legal Mail</span>
                </button>
              )}

              <div className="flex items-center space-x-2 ml-auto">
                <button
                  onClick={() => {
                    setClientToEdit(selectedClientForDossier);
                    setSelectedClientForDossier(null);
                  }}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium"
                >
                  Edit Client
                </button>
                <button
                  onClick={() => setSelectedClientForDossier(null)}
                  className="px-4 py-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-white rounded text-xs font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
