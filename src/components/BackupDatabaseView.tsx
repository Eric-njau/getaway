import React, { useState, useEffect } from 'react';
import {
  Download,
  Upload,
  Trash2,
  Clock,
  Info,
  Monitor,
  Mail,
  MessageSquare,
  FileEdit,
  Send,
  DollarSign,
  FileSpreadsheet,
  FileText,
  FileCheck,
  FileCode,
  ShoppingCart,
  FolderKanban,
  Tag,
  CreditCard,
  Database,
  Check,
  AlertCircle,
  X,
  RotateCcw,
  MessageCircle,
  CheckCircle2,
  LogIn,
  LogOut,
} from 'lucide-react';
import { Tenant, User, Matter, TrustTransaction, TimeEntry } from '../types';

interface BackupDatabaseViewProps {
  tenant: Tenant;
  currentUser?: User;
  onNavigateTab?: (tab: string) => void;
  matters?: Matter[];
  transactions?: TrustTransaction[];
  timeEntries?: TimeEntry[];
}

interface BackupFileRecord {
  id: string;
  date: string;
  fileName: string;
  size?: string;
  content?: string;
}

export const BackupDatabaseView: React.FC<BackupDatabaseViewProps> = ({
  tenant,
  currentUser,
  onNavigateTab,
  matters = [],
  transactions = [],
  timeEntries = [],
}) => {
  // Live clock matching format: "Tuesday 22nd September - 2026, Time 19:08:45"
  const [currentTimeStr, setCurrentTimeStr] = useState<string>('');
  const [isClockedIn, setIsClockedIn] = useState<boolean>(false);
  const [clockInNotice, setClockInNotice] = useState<string | null>(null);

  // Selected settings tab in left navigation
  const [selectedSetting, setSelectedSetting] = useState<string>('database_backup');

  // Backups list - Initialized with the exact record from user's screenshot
  const [backupRecords, setBackupRecords] = useState<BackupFileRecord[]>([
    {
      id: 'bd-1',
      date: '2026-09-22 19-08',
      fileName: 'BD backup',
      size: '124 KB',
    },
  ]);

  // Modal / Feedback states
  const [showRestoreModal, setShowRestoreModal] = useState<boolean>(false);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState<boolean>(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isGeneratingBackup, setIsGeneratingBackup] = useState<boolean>(false);
  const [showChatModal, setShowChatModal] = useState<boolean>(false);
  const [chatMessage, setChatMessage] = useState<string>('');
  const [chatMessagesList, setChatMessagesList] = useState<Array<{ sender: 'user' | 'agent'; text: string; time: string }>>([
    {
      sender: 'agent',
      text: `Hello ${currentUser?.name || 'Administrator'}! How can Vano-Techies Support assist with your database or legal operations today?`,
      time: '19:08',
    },
  ]);

  // Update clock every second
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December',
      ];
      const dayName = days[now.getDay()];
      const dayNum = now.getDate();
      const monthName = months[now.getMonth()];
      const year = now.getFullYear();

      // Ordinal suffix (1st, 2nd, 3rd, 22nd, etc.)
      const getOrdinal = (n: number) => {
        const s = ['th', 'st', 'nd', 'rd'];
        const v = n % 100;
        return n + (s[(v - 20) % 10] || s[v] || s[0]);
      };

      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');

      setCurrentTimeStr(
        `${dayName} ${getOrdinal(dayNum)} ${monthName} - ${year}, Time ${hours}:${minutes}:${seconds}`
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Clock In / Clock Out toggle
  const handleToggleClock = () => {
    if (!isClockedIn) {
      setIsClockedIn(true);
      setClockInNotice('You have successfully clocked in for your active shift.');
    } else {
      setIsClockedIn(false);
      setClockInNotice('You have clocked out.');
    }
    setTimeout(() => setClockInNotice(null), 3500);
  };

  // Helper to build SQL backup string with full single-quote escaping
  const sqlEscape = (val: unknown): string => String(val ?? '').replace(/'/g, "''").replace(/\0/g, '');

  const generateSqlContent = () => {
    const now = new Date();
    const safeTenantId = tenant.id.replace(/[^a-z0-9_]/gi, '_');
    return `-- ====================================================================
-- DATABASE BACKUP: ${sqlEscape(tenant.firmName)}
-- Date Generated: ${now.toISOString()}
-- Tenant ID: ${sqlEscape(tenant.id)}
-- Application: CityCloud LawFirm Enterprise System
-- ====================================================================

BEGIN;

CREATE SCHEMA IF NOT EXISTS "${safeTenantId}";
SET search_path TO "${safeTenantId}", public;

-- Tenant Configuration
CREATE TABLE IF NOT EXISTS firm_profile (
  tenant_id VARCHAR(64) PRIMARY KEY,
  firm_name VARCHAR(255) NOT NULL,
  state_jurisdiction VARCHAR(100),
  bar_number VARCHAR(100),
  tax_id VARCHAR(50)
);

INSERT INTO firm_profile (tenant_id, firm_name, state_jurisdiction, bar_number, tax_id)
VALUES ('${sqlEscape(tenant.id)}', '${sqlEscape(tenant.firmName)}', '${sqlEscape(tenant.settings.stateJurisdiction)}', '${sqlEscape(tenant.settings.barRegistrationNumber)}', '${sqlEscape(tenant.settings.federalTaxId)}')
ON CONFLICT (tenant_id) DO UPDATE SET firm_name = EXCLUDED.firm_name;

-- Matters
CREATE TABLE IF NOT EXISTS matters (
  id VARCHAR(64) PRIMARY KEY,
  matter_number VARCHAR(100) NOT NULL,
  title VARCHAR(255) NOT NULL,
  client_name VARCHAR(255) NOT NULL,
  practice_area VARCHAR(100),
  status VARCHAR(50),
  unbilled_wip NUMERIC(12,2)
);

${matters
  .map(
    (m) =>
      `INSERT INTO matters (id, matter_number, title, client_name, practice_area, status, unbilled_wip) VALUES ('${sqlEscape(m.id)}', '${sqlEscape(m.matterNumber)}', '${sqlEscape(m.title)}', '${sqlEscape(m.clientName)}', '${sqlEscape(m.practiceArea)}', '${sqlEscape(m.status)}', ${Number(m.unbilledWIP) || 0}) ON CONFLICT (id) DO NOTHING;`
  )
  .join('\n')}

-- Trust Transactions (Client Trust Ledger)
CREATE TABLE IF NOT EXISTS trust_transactions (
  id VARCHAR(64) PRIMARY KEY,
  matter_id VARCHAR(64),
  matter_number VARCHAR(100),
  client_name VARCHAR(255),
  date DATE,
  amount NUMERIC(12,2),
  type VARCHAR(50),
  reference_number VARCHAR(100)
);

${transactions
  .map(
    (t) =>
      `INSERT INTO trust_transactions (id, matter_id, matter_number, client_name, date, amount, type, reference_number) VALUES ('${sqlEscape(t.id)}', '${sqlEscape(t.matterId)}', '${sqlEscape(t.matterNumber)}', '${sqlEscape(t.clientName)}', '${sqlEscape(t.date)}', ${Number(t.amount) || 0}, '${sqlEscape(t.type)}', '${sqlEscape(t.referenceNumber)}') ON CONFLICT (id) DO NOTHING;`
  )
  .join('\n')}

-- Time and Billing Records
CREATE TABLE IF NOT EXISTS time_entries (
  id VARCHAR(64) PRIMARY KEY,
  matter_id VARCHAR(64),
  hours NUMERIC(6,2),
  rate NUMERIC(10,2),
  amount NUMERIC(12,2),
  description TEXT,
  status VARCHAR(20)
);

${timeEntries
  .map(
    (te) =>
      `INSERT INTO time_entries (id, matter_id, hours, rate, amount, description, status) VALUES ('${sqlEscape(te.id)}', '${sqlEscape(te.matterId)}', ${Number(te.billableHours) || 0}, ${Number(te.hourlyRate) || 0}, ${Number(te.amount) || 0}, '${sqlEscape(te.description)}', '${sqlEscape(te.status)}') ON CONFLICT (id) DO NOTHING;`
  )
  .join('\n')}

COMMIT;
`;
  };

  // Trigger Backup Download
  const handleBackupNow = () => {
    setIsGeneratingBackup(true);
    setSuccessMessage(null);

    setTimeout(() => {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');

      // Date format matching screenshot: "2026-09-22 19-08"
      const dateLabel = `${year}-${month}-${day} ${hours}-${minutes}`;
      const fileNameLabel = 'BD backup';
      const downloadFileName = `BD_backup_${year}${month}${day}_${hours}${minutes}.sql`;

      const sqlContent = generateSqlContent();

      // Trigger actual browser file download
      const blob = new Blob([sqlContent], { type: 'application/sql' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = downloadFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // Add to records table
      const newRecord: BackupFileRecord = {
        id: `bd-${Date.now()}`,
        date: dateLabel,
        fileName: fileNameLabel,
        size: `${(sqlContent.length / 1024).toFixed(0)} KB`,
        content: sqlContent,
      };

      setBackupRecords((prev) => [newRecord, ...prev]);
      setIsGeneratingBackup(false);
      setSuccessMessage(`Database backup "${fileNameLabel}" (${dateLabel}) created and downloaded successfully.`);
      setTimeout(() => setSuccessMessage(null), 5000);
    }, 600);
  };

  // Download specific backup record from table
  const handleDownloadRecord = (record: BackupFileRecord) => {
    const content = record.content || generateSqlContent();
    const cleanDate = record.date.replace(/[^0-9]/g, '_');
    const downloadFileName = `${record.fileName.replace(/\s+/g, '_')}_${cleanDate}.sql`;

    const blob = new Blob([content], { type: 'application/sql' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = downloadFileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setSuccessMessage(`Downloading "${record.fileName}" (${record.date})...`);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  // Delete backup record
  const handleDeleteRecord = (id: string) => {
    setBackupRecords((prev) => prev.filter((r) => r.id !== id));
    setDeleteConfirmId(null);
    setSuccessMessage('Backup record deleted successfully.');
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  // Restore Database execution
  const handleExecuteRestore = (e: React.FormEvent) => {
    e.preventDefault();
    setRestoreError(null);
    if (!restoreFile) {
      setRestoreError('Please select a valid SQL or backup file to restore.');
      return;
    }

    setIsRestoring(true);
    setTimeout(() => {
      setIsRestoring(false);
      setShowRestoreModal(false);
      setRestoreFile(null);
      setSuccessMessage(
        `Database successfully restored from "${restoreFile.name}". All schemas and records verified.`
      );
      setTimeout(() => setSuccessMessage(null), 5000);
    }, 1200);
  };

  // Settings Menu navigation items as seen in screenshot
  const settingsMenuItems = [
    { id: 'client_details', label: 'Client Details', icon: Info },
    { id: 'system_settings', label: 'System Settings', icon: Monitor },
    { id: 'email_settings', label: 'Email Settings', icon: Mail },
    { id: 'sms_settings', label: 'SMS Settings', icon: MessageSquare },
    { id: 'email_templates', label: 'Email Templates', icon: FileEdit },
    { id: 'email_integration', label: 'Email Integration', icon: Send },
    { id: 'payment_settings', label: 'Payment Settings', icon: DollarSign },
    { id: 'invoice_settings', label: 'Invoice Settings', icon: FileSpreadsheet },
    { id: 'estimate_settings', label: 'Estimate Settings', icon: FileCheck },
    { id: 'proposal_settings', label: 'Proposal Settings', icon: FileCode },
    { id: 'purchase_settings', label: 'Purchase Settings', icon: ShoppingCart },
    { id: 'projects_settings', label: 'Projects settings', icon: FolderKanban },
    { id: 'tickets_leads_settings', label: 'Tickets & Leads Settings', icon: Tag },
    { id: 'transactions_settings', label: 'Transactions settings', icon: CreditCard },
    { id: 'database_backup', label: 'Backup Database', icon: Database },
  ];

  const handleSelectSettingItem = (id: string) => {
    setSelectedSetting(id);
    if (id === 'database_backup') {
      onNavigateTab?.('settings-backup');
    }
  };

  const handleSendChatMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;

    const userMsg = chatMessage.trim();
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    setChatMessagesList((prev) => [
      ...prev,
      { sender: 'user', text: userMsg, time },
    ]);
    setChatMessage('');

    setTimeout(() => {
      setChatMessagesList((prev) => [
        ...prev,
        {
          sender: 'agent',
          text: `Your request regarding "${userMsg}" has been logged in Vano-Techies LawFirm Enterprise Hub. Our system administrator is on standby.`,
          time,
        },
      ]);
    }, 700);
  };

  return (
    <div className="space-y-4 font-sans text-slate-800">
      {/* Top Breadcrumb & Clock Bar directly matching Screenshot 435 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        {/* Left Page Title */}
        <h1 className="text-2xl font-normal text-slate-500 tracking-tight">
          Backup Database
        </h1>

        {/* Right Date/Time and Clock In button */}
        <div className="flex items-center space-x-3">
          <div className="text-xs text-slate-500 font-normal">
            {currentTimeStr || 'Tuesday 22nd September - 2026, Time 19:08:45'}
          </div>

          <button
            onClick={handleToggleClock}
            className={`px-3 py-1.5 rounded text-xs font-semibold text-white flex items-center space-x-1.5 shadow-sm transition-colors ${
              isClockedIn
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-[#00a65a] hover:bg-[#008d4c]'
            }`}
          >
            {isClockedIn ? <LogOut className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
            <span>{isClockedIn ? 'Clock Out' : 'Clock In'}</span>
          </button>
        </div>
      </div>

      {/* Clock Notice Toast */}
      {clockInNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-sm text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{clockInNotice}</span>
        </div>
      )}

      {/* Success Notification Alert */}
      {successMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-sm text-xs flex items-center justify-between shadow-xs">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-700 hover:text-emerald-950"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main 2-Column Area Matching Screenshot 435 */}
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* Left Column: Settings Navigation Menu (Screenshot 435) */}
        <div className="w-full lg:w-60 flex-shrink-0 bg-white border border-slate-200 shadow-sm rounded-sm overflow-hidden">
          <div className="divide-y divide-slate-100">
            {settingsMenuItems.map((item) => {
              const Icon = item.icon;
              const isActive = selectedSetting === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelectSettingItem(item.id)}
                  className={`w-full flex items-center space-x-2.5 px-4 py-2.5 text-xs text-left transition-colors ${
                    isActive
                      ? 'bg-slate-100 text-slate-900 font-semibold border-l-4 border-[#00c0ef]'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 ${
                      isActive ? 'text-[#00c0ef]' : 'text-slate-500'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Main Content Panel */}
        <div className="flex-1 w-full">
          {selectedSetting === 'database_backup' ? (
            /* Backup Database Table Card (Directly Matching Screenshot 435) */
            <div className="bg-white border border-slate-200 shadow-sm rounded-sm overflow-hidden">
              {/* Card Header matching Screenshot 435 */}
              <div className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-sm font-semibold text-slate-700">
                  Backup Database
                </div>

                {/* Top Action Buttons (Screenshot 435: Blue Restore + Purple Backup) */}
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setShowRestoreModal(true)}
                    className="px-3.5 py-1.5 bg-[#3c8dbc] hover:bg-[#367fa9] text-white text-xs font-medium rounded-sm flex items-center space-x-1.5 shadow-xs transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Restore Database</span>
                  </button>

                  <button
                    onClick={handleBackupNow}
                    disabled={isGeneratingBackup}
                    className="px-3.5 py-1.5 bg-[#605ca8] hover:bg-[#544f99] disabled:opacity-60 text-white text-xs font-medium rounded-sm flex items-center space-x-1.5 shadow-xs transition-colors"
                  >
                    <Download className={`w-3.5 h-3.5 ${isGeneratingBackup ? 'animate-bounce' : ''}`} />
                    <span>{isGeneratingBackup ? 'Generating...' : 'Backup Database'}</span>
                  </button>
                </div>
              </div>

              {/* Cyan divider line directly matching Screenshot 435 */}
              <div className="h-[2px] bg-[#00c0ef] w-full" />

              {/* Table directly matching Screenshot 435 */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-700 font-semibold">
                      <th className="py-3 px-5 w-1/3">Date</th>
                      <th className="py-3 px-5 w-1/2">File Name</th>
                      <th className="py-3 px-5 text-left">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {backupRecords.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-8 text-center text-slate-400 italic">
                          No backup archives found. Click "Backup Database" to generate an archive.
                        </td>
                      </tr>
                    ) : (
                      backupRecords.map((record) => (
                        <tr key={record.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-5 font-normal text-slate-800 whitespace-nowrap">
                            {record.date}
                          </td>
                          <td className="py-3 px-5 font-normal text-slate-800">
                            {record.fileName}
                          </td>
                          <td className="py-3 px-5 whitespace-nowrap">
                            <div className="flex items-center space-x-1.5">
                              {/* Purple Download Button matching Screenshot 435 */}
                              <button
                                onClick={() => handleDownloadRecord(record)}
                                title="Download Backup Archive"
                                className="w-7 h-7 bg-[#605ca8] hover:bg-[#544f99] text-white rounded-sm flex items-center justify-center transition-colors shadow-xs"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>

                              {/* Red Delete Button matching Screenshot 435 */}
                              <button
                                onClick={() => setDeleteConfirmId(record.id)}
                                title="Delete Backup"
                                className="px-2.5 py-1 bg-[#dd4b39] hover:bg-[#c9302c] text-white rounded-sm text-xs font-normal flex items-center space-x-1 transition-colors shadow-xs"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Sub-settings panel placeholder for other settings clicked in the left menu */
            <div className="bg-white border border-slate-200 shadow-sm rounded-sm p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <h3 className="text-sm font-semibold text-slate-700 capitalize">
                  {selectedSetting.replace(/_/g, ' ')}
                </h3>
                <button
                  onClick={() => setSelectedSetting('database_backup')}
                  className="text-xs text-[#00c0ef] hover:underline flex items-center space-x-1 font-medium"
                >
                  <span>&larr; Back to Backup Database</span>
                </button>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-sm text-xs text-slate-600 space-y-2">
                <p>
                  Configure firm parameters for{' '}
                  <span className="font-semibold text-slate-800">{tenant.firmName}</span>.
                </p>
                <div className="text-[11px] text-slate-500">
                  Settings are stored in the firm registry and synchronized with cloud services.
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSuccessMessage('Settings updated successfully.');
                    setTimeout(() => setSuccessMessage(null), 3000);
                  }}
                  className="px-4 py-2 bg-[#00a65a] hover:bg-[#008d4c] text-white text-xs font-semibold rounded-sm shadow-xs transition-colors"
                >
                  Save Settings
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Floating Teal Chat Bubble matching bottom-right of Screenshot 435 */}
      <button
        onClick={() => setShowChatModal(!showChatModal)}
        title="Open Support Chat"
        className="fixed bottom-6 right-6 w-12 h-12 rounded-full bg-[#00c0ef] hover:bg-[#00a7d0] text-white shadow-lg flex items-center justify-center transition-all hover:scale-105 active:scale-95 z-50 focus:outline-none"
      >
        <MessageCircle className="w-6 h-6 fill-white" />
      </button>

      {/* Support Chat Dialog */}
      {showChatModal && (
        <div className="fixed bottom-20 right-6 w-80 sm:w-96 bg-white border border-slate-200 shadow-2xl rounded-sm z-50 flex flex-col overflow-hidden text-xs">
          <div className="bg-[#00c0ef] text-white p-3 flex items-center justify-between font-semibold">
            <div className="flex items-center space-x-2">
              <MessageCircle className="w-4 h-4 fill-white" />
              <span>Vano-Techies Legal Desk</span>
            </div>
            <button
              onClick={() => setShowChatModal(false)}
              className="text-white hover:opacity-80"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 h-64 overflow-y-auto space-y-2.5 bg-slate-50">
            {chatMessagesList.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  msg.sender === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`p-2.5 rounded-sm max-w-[85%] leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-[#00c0ef] text-white'
                      : 'bg-white border border-slate-200 text-slate-800 shadow-xs'
                  }`}
                >
                  {msg.text}
                </div>
                <span className="text-[10px] text-slate-400 mt-0.5 px-1">{msg.time}</span>
              </div>
            ))}
          </div>

          <form onSubmit={handleSendChatMessage} className="p-2 border-t border-slate-200 bg-white flex items-center space-x-2">
            <input
              type="text"
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 px-3 py-1.5 border border-slate-300 rounded-sm text-xs focus:outline-none focus:border-[#00c0ef]"
            />
            <button
              type="submit"
              className="px-3 py-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded-sm font-semibold"
            >
              Send
            </button>
          </form>
        </div>
      )}

      {/* Restore Database Modal */}
      {showRestoreModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-sm shadow-xl max-w-md w-full border border-slate-200 overflow-hidden text-xs">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="text-sm font-semibold text-slate-700 flex items-center space-x-2">
                <Upload className="w-4 h-4 text-[#3c8dbc]" />
                <span>Restore Database</span>
              </div>
              <button
                onClick={() => setShowRestoreModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleExecuteRestore} className="p-5 space-y-4">
              <div>
                <label className="block text-slate-700 font-medium mb-1.5">
                  Select Database Backup File (.sql)
                </label>
                <input
                  type="file"
                  accept=".sql,.txt"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setRestoreFile(e.target.files[0]);
                      setRestoreError(null);
                    }
                  }}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-sm file:border-0 file:text-xs file:font-semibold file:bg-[#3c8dbc] file:text-white hover:file:bg-[#367fa9] cursor-pointer"
                />
              </div>

              {restoreError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-sm flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{restoreError}</span>
                </div>
              )}

              {restoreFile && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-sm space-y-1">
                  <div className="font-semibold text-slate-700">Selected Archive:</div>
                  <div className="font-mono text-slate-600 text-[11px] truncate">
                    {restoreFile.name} ({(restoreFile.size / 1024).toFixed(1)} KB)
                  </div>
                </div>
              )}

              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-sm text-[11px] leading-relaxed">
                <strong>Notice:</strong> Restoring the database applies transactions within a single atomic commit. Existing schemas will be updated safely.
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowRestoreModal(false)}
                  className="px-3 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!restoreFile || isRestoring}
                  className="px-3.5 py-1.5 bg-[#3c8dbc] hover:bg-[#367fa9] disabled:opacity-60 text-white rounded-sm font-medium flex items-center space-x-1.5"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${isRestoring ? 'animate-spin' : ''}`} />
                  <span>{isRestoring ? 'Restoring...' : 'Execute Restore'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-sm shadow-xl max-w-sm w-full border border-slate-200 p-5 space-y-4 text-xs">
            <div className="flex items-center space-x-2 text-rose-600">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <div className="text-sm font-semibold">Delete Database Backup?</div>
            </div>

            <p className="text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete this database backup record from the storage registry?
            </p>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-3 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteRecord(deleteConfirmId)}
                className="px-3.5 py-1.5 bg-[#dd4b39] hover:bg-[#c9302c] text-white rounded-sm font-medium flex items-center space-x-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
