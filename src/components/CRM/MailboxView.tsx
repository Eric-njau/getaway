import React, { useState, useMemo, useEffect } from 'react';
import {
  Mail,
  Inbox,
  Send,
  FileText,
  Star,
  Trash2,
  Clock,
  RefreshCw,
  Plus,
  MessageSquare,
  Check,
  Printer,
  Download,
  Reply,
  Forward,
  X,
  ShieldCheck,
  Paperclip,
  User,
  ArrowLeft,
  CheckCircle2,
  Eye,
  Calendar,
  Search
} from 'lucide-react';
import { CRMMailboxMessage, Tenant, Matter, User as AppUser, CRMClient } from '../../types';

interface MailboxViewProps {
  messages: CRMMailboxMessage[];
  onSendMessage: (message: CRMMailboxMessage) => void;
  onToggleStar: (messageId: string) => void;
  onMarkAsRead: (messageId: string) => void;
  onDeleteMessage: (messageId: string) => void;
  tenant: Tenant;
  currentUser: AppUser;
  matters: Matter[];
  clients: CRMClient[];
  initialComposeRecipient?: string | null;
  onClearInitialRecipient?: () => void;
}

type MailboxFolder =
  | 'inbox'
  | 'sent'
  | 'whatsapp'
  | 'drafts'
  | 'favourites'
  | 'trash'
  | 'statistics';

export const MailboxView: React.FC<MailboxViewProps> = ({
  messages: propMessages,
  onSendMessage,
  onToggleStar,
  onMarkAsRead,
  onDeleteMessage,
  tenant,
  currentUser,
  matters,
  clients,
  initialComposeRecipient,
  onClearInitialRecipient,
}) => {
  // Active Navigation Tab: Inbox, Sent, WhatsApp Chat, Drafts, Favourites, Trash, Sent Statistics
  const [activeTab, setActiveTab] = useState<MailboxFolder>('inbox');

  // Selected email to view details (null = message list / empty view)
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);

  // Local message list with state management
  const [localMessages, setLocalMessages] = useState<CRMMailboxMessage[]>(propMessages);

  // Sync prop changes
  useEffect(() => {
    setLocalMessages(propMessages);
  }, [propMessages]);

  // Track counts matching Screenshot 408
  const [emailsSentCount, setEmailsSentCount] = useState(4);
  const [smsSentCount] = useState(0);
  const [whatsAppSentCount, setWhatsAppSentCount] = useState(0);

  // Mode to match exact screenshot state ("There is no email to display" in Inbox)
  // When false or when refreshed/toggled, users can view loaded sample emails
  const [showEmptyInboxState, setShowEmptyInboxState] = useState(true);

  // Bulk Selection
  const [selectedMessageIds, setSelectedMessageIds] = useState<Set<string>>(new Set());

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');

  // Toast / Notification
  const [notification, setNotification] = useState<string | null>(null);

  // Compose Modal State
  const [showComposeModal, setShowComposeModal] = useState(Boolean(initialComposeRecipient));
  const [composeRecipientEmail, setComposeRecipientEmail] = useState(initialComposeRecipient || '');
  const [composeRecipientName, setComposeRecipientName] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeMatterNumber, setComposeMatterNumber] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [composePrivileged, setComposePrivileged] = useState(true);
  const [composeAttachmentName, setComposeAttachmentName] = useState('');

  // WhatsApp chat interactive state
  const [selectedWhatsAppClient, setSelectedWhatsAppClient] = useState<CRMClient | null>(clients[0] || null);
  const [whatsAppMessageInput, setWhatsAppMessageInput] = useState('');
  const [whatsAppChatHistory, setWhatsAppChatHistory] = useState<
    Array<{ id: string; sender: 'firm' | 'client'; text: string; time: string }>
  >([
    {
      id: 'wa_1',
      sender: 'firm',
      text: 'Good afternoon. Please be advised that the Milimani Family Court pre-trial mention has been gazetted for 25th September.',
      time: '14:15',
    },
    {
      id: 'wa_2',
      sender: 'client',
      text: 'Thank you Counsel Vano. We have acknowledged and will attend virtually via the Judiciary link.',
      time: '14:22',
    },
  ]);

  // Clock In & Live Time State matching Screenshot 408
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [clockInTime, setClockInTime] = useState<Date | null>(null);
  const [clockElapsed, setClockElapsed] = useState('00:00:00');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Live timer interval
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

  // Initial recipient hook
  useEffect(() => {
    if (initialComposeRecipient) {
      setComposeRecipientEmail(initialComposeRecipient);
      const match = clients.find((c) => c.email === initialComposeRecipient);
      if (match) setComposeRecipientName(match.name);
      setShowComposeModal(true);
    }
  }, [initialComposeRecipient, clients]);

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

  // Date format matching Screenshot 408: "Sunday 20th September - 2026, Time 23:27:56"
  const formatDateScreenshotStyle = (d: Date) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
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

  // Folder Counts
  const inboxMessages = useMemo(() => localMessages.filter((m) => m.folder === 'inbox'), [localMessages]);
  const sentMessages = useMemo(() => localMessages.filter((m) => m.folder === 'sent'), [localMessages]);
  const draftsMessages = useMemo(() => localMessages.filter((m) => m.folder === 'drafts'), [localMessages]);
  const favouritesMessages = useMemo(() => localMessages.filter((m) => m.isStarred), [localMessages]);
  const trashMessages = useMemo(() => localMessages.filter((m) => m.folder === 'trash'), [localMessages]);

  // Current folder's displayed messages
  const currentFolderMessages = useMemo(() => {
    let list: CRMMailboxMessage[] = [];
    if (activeTab === 'inbox') {
      list = showEmptyInboxState ? [] : inboxMessages;
    } else if (activeTab === 'sent') {
      list = sentMessages;
    } else if (activeTab === 'drafts') {
      list = draftsMessages;
    } else if (activeTab === 'favourites') {
      list = favouritesMessages;
    } else if (activeTab === 'trash') {
      list = trashMessages;
    }

    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(
      (m) =>
        m.subject.toLowerCase().includes(q) ||
        m.sender.name.toLowerCase().includes(q) ||
        m.sender.email.toLowerCase().includes(q) ||
        m.recipient.name.toLowerCase().includes(q) ||
        m.body.toLowerCase().includes(q) ||
        (m.matterNumber && m.matterNumber.toLowerCase().includes(q))
    );
  }, [
    activeTab,
    showEmptyInboxState,
    inboxMessages,
    sentMessages,
    draftsMessages,
    favouritesMessages,
    trashMessages,
    searchQuery,
  ]);

  const activeViewingMessage = useMemo(() => {
    return localMessages.find((m) => m.id === selectedMessageId) || null;
  }, [localMessages, selectedMessageId]);

  // Bulk selection handling
  const allCurrentSelected =
    currentFolderMessages.length > 0 &&
    currentFolderMessages.every((m) => selectedMessageIds.has(m.id));

  const handleToggleSelectAll = () => {
    if (allCurrentSelected) {
      setSelectedMessageIds(new Set());
    } else {
      const newSet = new Set(selectedMessageIds);
      currentFolderMessages.forEach((m) => newSet.add(m.id));
      setSelectedMessageIds(newSet);
    }
  };

  const handleToggleSelectRow = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newSet = new Set(selectedMessageIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedMessageIds(newSet);
  };

  const handleDeleteSelected = () => {
    if (selectedMessageIds.size === 0) {
      showToast('Select at least one message using the checkbox to delete.');
      return;
    }
    const count = selectedMessageIds.size;
    setLocalMessages((prev) =>
      prev.map((m) => (selectedMessageIds.has(m.id) ? { ...m, folder: 'trash' } : m))
    );
    setSelectedMessageIds(new Set());
    if (selectedMessageId && selectedMessageIds.has(selectedMessageId)) {
      setSelectedMessageId(null);
    }
    showToast(`Moved ${count} message(s) to Trash.`);
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      // Toggle between empty display and showing the loaded inbox message
      setShowEmptyInboxState((prev) => !prev);
      showToast(
        showEmptyInboxState
          ? 'Mailbox synchronized: 1 new incoming email loaded from server.'
          : 'Mailbox view synchronized.'
      );
    }, 600);
  };

  const handleSendCompose = (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeRecipientEmail.trim() || !composeSubject.trim() || !composeBody.trim()) return;

    const linkedMatter = matters.find((m) => m.matterNumber === composeMatterNumber);

    const newMessage: CRMMailboxMessage = {
      id: `mail_${Date.now()}`,
      tenantId: tenant.id,
      folder: 'sent',
      sender: {
        name: currentUser.name,
        email: `${currentUser.name.toLowerCase().replace(/\s+/g, '.')}@${tenant.firmName.toLowerCase().replace(/[^a-z]/g, '') || 'firm'}.com`,
      },
      recipient: {
        name: composeRecipientName.trim() || composeRecipientEmail.trim(),
        email: composeRecipientEmail.trim(),
      },
      subject: composeSubject.trim(),
      body: composeBody.trim(),
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      matterNumber: composeMatterNumber || undefined,
      matterTitle: linkedMatter?.title,
      clientName: linkedMatter?.clientName || composeRecipientName.trim(),
      isRead: true,
      isStarred: false,
      hasAttachments: Boolean(composeAttachmentName.trim()),
      attachmentNames: composeAttachmentName.trim() ? [composeAttachmentName.trim()] : undefined,
      privileged: composePrivileged,
    };

    onSendMessage(newMessage);
    setLocalMessages((prev) => [newMessage, ...prev]);
    setEmailsSentCount((prev) => prev + 1);

    setShowComposeModal(false);
    if (onClearInitialRecipient) onClearInitialRecipient();

    // Reset Form
    setComposeRecipientEmail('');
    setComposeRecipientName('');
    setComposeSubject('');
    setComposeMatterNumber('');
    setComposeBody('');
    setComposeAttachmentName('');

    showToast(`Email dispatched to "${newMessage.recipient.email}". Sent count updated.`);
  };

  const handleSendWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!whatsAppMessageInput.trim()) return;

    const newMsg = {
      id: `wa_${Date.now()}`,
      sender: 'firm' as const,
      text: whatsAppMessageInput.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setWhatsAppChatHistory((prev) => [...prev, newMsg]);
    setWhatsAppMessageInput('');
    setWhatsAppSentCount((prev) => prev + 1);
    showToast('WhatsApp statutory message sent via business gateway.');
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

      {/* Top Header: "Mailbox" on left, Date/Time and "Clock In" on right (Exact match to Screenshot 408) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <h1 className="text-2xl font-semibold text-slate-700 dark:text-slate-200 tracking-tight">
          Mailbox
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

      {/* 3 Top KPI Cards: Emails Sent (4), SMS Sent (0), WhatsApp Sent (0) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1. Emails Sent */}
        <div className="bg-white dark:bg-[#14151F] border border-slate-200 dark:border-[#262838] rounded-xl p-5 text-center shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-normal">Emails Sent</div>
          <div className="text-2xl font-bold text-[#0284c7] mt-1 font-mono">{emailsSentCount}</div>
        </div>

        {/* 2. SMS Sent */}
        <div className="bg-white dark:bg-[#14151F] border border-slate-200 dark:border-[#262838] rounded-xl p-5 text-center shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-normal">SMS Sent</div>
          <div className="text-2xl font-bold text-[#10b981] mt-1 font-mono">{smsSentCount}</div>
        </div>

        {/* 3. WhatsApp Sent */}
        <div className="bg-white dark:bg-[#14151F] border border-slate-200 dark:border-[#262838] rounded-xl p-5 text-center shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-normal">WhatsApp Sent</div>
          <div className="text-2xl font-bold text-[#10b981] mt-1 font-mono">{whatsAppSentCount}</div>
        </div>
      </div>

      {/* Main Mailbox Container (Side-by-Side Cards) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column Card: "All Messages" with cyan underline and navigation menu */}
        <div className="lg:col-span-4 xl:col-span-3 bg-white dark:bg-[#14151F] border border-slate-200 dark:border-[#262838] rounded-xl shadow-xs overflow-hidden">
          {/* Header Title */}
          <div className="px-5 py-3.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
            All Messages
          </div>

          {/* Distinct Cyan Line (Exact Screenshot 408 match) */}
          <div className="h-0.5 bg-[#00a3c4] w-full" />

          {/* Vertical Menu Navigation */}
          <div className="py-2">
            {/* 1. Inbox */}
            <button
              onClick={() => {
                setActiveTab('inbox');
                setSelectedMessageId(null);
              }}
              className={`w-full flex items-center justify-between px-5 py-2.5 text-xs transition-colors ${
                activeTab === 'inbox'
                  ? 'bg-[#00a3c4] text-white font-medium'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Inbox className="w-4 h-4" />
                <span>Inbox</span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  activeTab === 'inbox'
                    ? 'bg-sky-400/40 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                1
              </span>
            </button>

            {/* 2. Sent */}
            <button
              onClick={() => {
                setActiveTab('sent');
                setSelectedMessageId(null);
              }}
              className={`w-full flex items-center justify-between px-5 py-2.5 text-xs transition-colors ${
                activeTab === 'sent'
                  ? 'bg-[#00a3c4] text-white font-medium'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Mail className="w-4 h-4" />
                <span>Sent</span>
              </div>
              {sentMessages.length > 0 && (
                <span
                  className={`text-[11px] ${
                    activeTab === 'sent' ? 'text-white/80' : 'text-slate-400'
                  }`}
                >
                  {sentMessages.length}
                </span>
              )}
            </button>

            {/* 3. WhatsApp Chat */}
            <button
              onClick={() => {
                setActiveTab('whatsapp');
                setSelectedMessageId(null);
              }}
              className={`w-full flex items-center justify-between px-5 py-2.5 text-xs transition-colors ${
                activeTab === 'whatsapp'
                  ? 'bg-[#00a3c4] text-white font-medium'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center space-x-3">
                <MessageSquare className="w-4 h-4" />
                <span>WhatsApp Chat</span>
              </div>
            </button>

            {/* 4. Drafts */}
            <button
              onClick={() => {
                setActiveTab('drafts');
                setSelectedMessageId(null);
              }}
              className={`w-full flex items-center justify-between px-5 py-2.5 text-xs transition-colors ${
                activeTab === 'drafts'
                  ? 'bg-[#00a3c4] text-white font-medium'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center space-x-3">
                <FileText className="w-4 h-4" />
                <span>Drafts</span>
              </div>
              {draftsMessages.length > 0 && (
                <span
                  className={`text-[11px] ${
                    activeTab === 'drafts' ? 'text-white/80' : 'text-slate-400'
                  }`}
                >
                  {draftsMessages.length}
                </span>
              )}
            </button>

            {/* 5. Favourites */}
            <button
              onClick={() => {
                setActiveTab('favourites');
                setSelectedMessageId(null);
              }}
              className={`w-full flex items-center justify-between px-5 py-2.5 text-xs transition-colors ${
                activeTab === 'favourites'
                  ? 'bg-[#00a3c4] text-white font-medium'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span>Favourites</span>
              </div>
              {favouritesMessages.length > 0 && (
                <span
                  className={`text-[11px] ${
                    activeTab === 'favourites' ? 'text-white/80' : 'text-slate-400'
                  }`}
                >
                  {favouritesMessages.length}
                </span>
              )}
            </button>

            {/* 6. Trash */}
            <button
              onClick={() => {
                setActiveTab('trash');
                setSelectedMessageId(null);
              }}
              className={`w-full flex items-center justify-between px-5 py-2.5 text-xs transition-colors ${
                activeTab === 'trash'
                  ? 'bg-[#00a3c4] text-white font-medium'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Trash2 className="w-4 h-4" />
                <span>Trash</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#f97316] text-white">
                {trashMessages.length}
              </span>
            </button>

            {/* 7. Sent Statistics */}
            <button
              onClick={() => {
                setActiveTab('statistics');
                setSelectedMessageId(null);
              }}
              className={`w-full flex items-center justify-between px-5 py-2.5 text-xs transition-colors ${
                activeTab === 'statistics'
                  ? 'bg-[#00a3c4] text-white font-medium'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Mail className="w-4 h-4" />
                <span>Sent Statistics</span>
              </div>
            </button>
          </div>
        </div>

        {/* Right Column Card: Toolbar & Content Area */}
        <div className="lg:col-span-8 xl:col-span-9 bg-white dark:bg-[#14151F] border border-slate-200 dark:border-[#262838] rounded-xl shadow-xs overflow-hidden min-h-[420px] flex flex-col">
          {/* Top Actions Toolbar (Exact match to Screenshot 408) */}
          <div className="px-5 py-3 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {/* Square Checkbox Button */}
              <button
                onClick={handleToggleSelectAll}
                title={allCurrentSelected ? 'Deselect all' : 'Select all'}
                className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
              >
                <div
                  className={`w-3.5 h-3.5 rounded-xs border ${
                    allCurrentSelected
                      ? 'bg-[#00a3c4] border-[#00a3c4] flex items-center justify-center text-white'
                      : 'border-slate-400 dark:border-slate-500'
                  }`}
                >
                  {allCurrentSelected && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
              </button>

              {/* Trash icon button */}
              <button
                onClick={handleDeleteSelected}
                title="Delete selected emails"
                className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 hover:bg-red-50 hover:border-red-300 dark:hover:bg-red-950/40 text-slate-600 dark:text-slate-400 hover:text-red-600 flex items-center justify-center transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              {/* Refresh icon button */}
              <button
                onClick={handleRefresh}
                title="Refresh inbox"
                className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-[#00a3c4] flex items-center justify-center transition-colors"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#00a3c4]' : ''}`}
                />
              </button>

              {/* Red Compose + button */}
              <button
                onClick={() => setShowComposeModal(true)}
                className="px-3.5 py-1 bg-[#ef4444] hover:bg-red-600 active:scale-95 text-white font-medium text-xs rounded transition-all shadow-xs flex items-center space-x-1"
              >
                <span>Compose +</span>
              </button>
            </div>

            {/* Optional search input within right card */}
            {currentFolderMessages.length > 0 && !selectedMessageId && (
              <div className="relative hidden sm:block">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter messages..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#00a3c4]"
                />
              </div>
            )}
          </div>

          {/* Distinct Cyan Line Underneath Toolbar (Exact Screenshot 408 match) */}
          <div className="h-0.5 bg-[#00a3c4] w-full" />

          {/* Card Body Content */}
          <div className="flex-1 flex flex-col">
            {/* 1. Detail view if a message is clicked */}
            {selectedMessageId && activeViewingMessage ? (
              <div className="p-6 space-y-4 flex-1">
                {/* Back to list button */}
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <button
                    onClick={() => setSelectedMessageId(null)}
                    className="flex items-center space-x-1.5 text-xs text-[#00a3c4] hover:underline font-semibold"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to {activeTab}</span>
                  </button>

                  <div className="flex items-center space-x-2 text-xs">
                    <button
                      onClick={() => onToggleStar(activeViewingMessage.id)}
                      className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-amber-400 transition-colors"
                      title="Star / Favourite"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          activeViewingMessage.isStarred ? 'text-amber-400 fill-amber-400' : ''
                        }`}
                      />
                    </button>
                    <button
                      onClick={() => {
                        onDeleteMessage(activeViewingMessage.id);
                        setSelectedMessageId(null);
                        showToast('Message deleted.');
                      }}
                      className="p-1.5 rounded hover:bg-red-50 hover:text-red-600 text-slate-400 transition-colors"
                      title="Delete message"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => window.print()}
                      className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 transition-colors"
                      title="Print"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Email Heading & Meta */}
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
                      {activeViewingMessage.subject}
                    </h2>
                    <span className="text-xs text-slate-400 whitespace-nowrap font-mono">
                      {activeViewingMessage.timestamp}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center space-x-1.5">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">From:</span>
                      <span>
                        {activeViewingMessage.sender.name} &lt;{activeViewingMessage.sender.email}&gt;
                      </span>
                    </div>
                    <span>•</span>
                    <div className="flex items-center space-x-1.5">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">To:</span>
                      <span>
                        {activeViewingMessage.recipient.name} &lt;{activeViewingMessage.recipient.email}&gt;
                      </span>
                    </div>
                  </div>

                  {/* Badges: Matter link & Legal Privilege */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {activeViewingMessage.matterNumber && (
                      <span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[11px] font-mono font-medium">
                        Matter #{activeViewingMessage.matterNumber}
                      </span>
                    )}
                    {activeViewingMessage.privileged && (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] flex items-center space-x-1 font-medium">
                        <ShieldCheck className="w-3 h-3" />
                        <span>Advocate-Client Privileged</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Body Content */}
                <div className="bg-slate-50/70 dark:bg-[#161824] rounded-lg p-5 border border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed font-sans">
                  {activeViewingMessage.body}
                </div>

                {/* Attachments */}
                {activeViewingMessage.attachmentNames && activeViewingMessage.attachmentNames.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center space-x-1.5">
                      <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                      <span>Attachments ({activeViewingMessage.attachmentNames.length})</span>
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {activeViewingMessage.attachmentNames.map((att, idx) => (
                        <div
                          key={idx}
                          className="flex items-center space-x-2 px-3 py-1.5 bg-white dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded text-xs shadow-2xs"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#00a3c4]" />
                          <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                            {att}
                          </span>
                          <button
                            onClick={() => showToast(`Downloaded "${att}"`)}
                            className="text-slate-400 hover:text-[#00a3c4] transition-colors pl-1"
                            title="Download file"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quick Reply Bar */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center space-x-2">
                  <button
                    onClick={() => {
                      setComposeRecipientEmail(activeViewingMessage.sender.email);
                      setComposeRecipientName(activeViewingMessage.sender.name);
                      setComposeSubject(`RE: ${activeViewingMessage.subject.replace(/^RE:\s*/i, '')}`);
                      setComposeMatterNumber(activeViewingMessage.matterNumber || '');
                      setShowComposeModal(true);
                    }}
                    className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-[#00a3c4] hover:bg-cyan-600 text-white rounded text-xs font-medium transition-all shadow-xs"
                  >
                    <Reply className="w-3.5 h-3.5" />
                    <span>Reply to Counsel</span>
                  </button>
                </div>
              </div>
            ) : activeTab === 'whatsapp' ? (
              /* WhatsApp Chat View */
              <div className="p-6 space-y-4 flex-1 flex flex-col">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                        WhatsApp Legal Communications Gateway
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        End-to-end encrypted client messaging & statutory hearing alerts
                      </p>
                    </div>
                  </div>

                  <select
                    value={selectedWhatsAppClient?.id || ''}
                    onChange={(e) => {
                      const c = clients.find((item) => item.id === e.target.value);
                      if (c) setSelectedWhatsAppClient(c);
                    }}
                    className="px-3 py-1.5 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Chat Feed */}
                <div className="flex-1 min-h-[240px] bg-slate-50 dark:bg-[#12131c] rounded-lg p-4 border border-slate-200 dark:border-slate-800 overflow-y-auto space-y-3">
                  {whatsAppChatHistory.map((chat) => (
                    <div
                      key={chat.id}
                      className={`flex flex-col ${
                        chat.sender === 'firm' ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-md px-3.5 py-2 rounded-lg text-xs ${
                          chat.sender === 'firm'
                            ? 'bg-[#10b981] text-white rounded-br-none'
                            : 'bg-white dark:bg-[#1e202e] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-bl-none shadow-2xs'
                        }`}
                      >
                        {chat.text}
                      </div>
                      <span className="text-[10px] text-slate-400 mt-0.5 px-1">{chat.time}</span>
                    </div>
                  ))}
                </div>

                {/* WhatsApp Message Input */}
                <form onSubmit={handleSendWhatsApp} className="flex items-center space-x-2 pt-2">
                  <input
                    type="text"
                    value={whatsAppMessageInput}
                    onChange={(e) => setWhatsAppMessageInput(e.target.value)}
                    placeholder={`Message ${selectedWhatsAppClient?.name || 'client'} on WhatsApp...`}
                    className="flex-1 px-3 py-2 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#10b981] hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold transition-all shadow-xs flex items-center space-x-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            ) : activeTab === 'statistics' ? (
              /* Sent Statistics View */
              <div className="p-6 space-y-4 flex-1">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    Outbound Correspondence Dispatch Statistics
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Comprehensive audit trail and delivery confirmation for statutory legal mail
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
                    <div className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                      Total Dispatched
                    </div>
                    <div className="text-xl font-bold font-mono text-blue-700 dark:text-blue-300 mt-1">
                      {emailsSentCount} Emails
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                    <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                      Delivery Rate
                    </div>
                    <div className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-300 mt-1">
                      100% Verified
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800">
                    <div className="text-xs text-purple-600 dark:text-purple-400 font-medium">
                      Read Attestation Rate
                    </div>
                    <div className="text-xl font-bold font-mono text-purple-700 dark:text-purple-300 mt-1">
                      75.0%
                    </div>
                  </div>
                </div>

                {/* Audit Logs Table */}
                <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 dark:bg-[#161824] text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Recipient</th>
                        <th className="px-4 py-2.5 font-semibold">Subject</th>
                        <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                        <th className="px-4 py-2.5 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      <tr>
                        <td className="px-4 py-2 text-slate-800 dark:text-slate-200 font-medium">
                          lucy.wanjiku@ke-holdings.co.ke
                        </td>
                        <td className="px-4 py-2 text-slate-600 dark:text-slate-400">
                          Court Attendance Record & Ruling Directions (#2025-FAM-0205)
                        </td>
                        <td className="px-4 py-2 text-slate-400 font-mono">2026-09-18 15:30</td>
                        <td className="px-4 py-2">
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold text-[10px]">
                            Delivered & Read
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-slate-800 dark:text-slate-200 font-medium">
                          legal@nova3group.com
                        </td>
                        <td className="px-4 py-2 text-slate-600 dark:text-slate-400">
                          ELC Pre-Trial Conference Submissions Bundle (#2025-ELC-0482)
                        </td>
                        <td className="px-4 py-2 text-slate-400 font-mono">2026-09-17 11:15</td>
                        <td className="px-4 py-2">
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold text-[10px]">
                            Delivered & Read
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-slate-800 dark:text-slate-200 font-medium">
                          m.oconnor@globalaerolessors.aero
                        </td>
                        <td className="px-4 py-2 text-slate-600 dark:text-slate-400">
                          Cape Town Convention IR Search Opinion (#2025-CORP-0119)
                        </td>
                        <td className="px-4 py-2 text-slate-400 font-mono">2026-09-16 16:40</td>
                        <td className="px-4 py-2">
                          <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-semibold text-[10px]">
                            Delivered
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-slate-800 dark:text-slate-200 font-medium">
                          trustops@stanbic.com
                        </td>
                        <td className="px-4 py-2 text-slate-600 dark:text-slate-400">
                          IOLTA Client Funds Audit Attestation Form Q3
                        </td>
                        <td className="px-4 py-2 text-slate-400 font-mono">2026-09-15 09:10</td>
                        <td className="px-4 py-2">
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold text-[10px]">
                            Delivered & Read
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            ) : currentFolderMessages.length === 0 ? (
              /* EXACT MATCH TO SCREENSHOT 408: "There is no email to display" */
              <div className="p-8 text-slate-500 dark:text-slate-400 text-sm font-normal">
                There is no email to display
              </div>
            ) : (
              /* Message list when messages are loaded/available */
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {currentFolderMessages.map((msg) => {
                  const isSelected = selectedMessageIds.has(msg.id);
                  return (
                    <div
                      key={msg.id}
                      onClick={() => {
                        setSelectedMessageId(msg.id);
                        if (!msg.isRead) onMarkAsRead(msg.id);
                      }}
                      className={`flex items-center px-4 py-3 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors ${
                        !msg.isRead ? 'font-semibold bg-cyan-50/20 dark:bg-cyan-950/10' : ''
                      }`}
                    >
                      {/* Checkbox */}
                      <button
                        onClick={(e) => handleToggleSelectRow(msg.id, e)}
                        className="p-1 text-slate-400 hover:text-slate-600 mr-2"
                      >
                        <div
                          className={`w-3.5 h-3.5 rounded-xs border ${
                            isSelected
                              ? 'bg-[#00a3c4] border-[#00a3c4] flex items-center justify-center text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </div>
                      </button>

                      {/* Star icon */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleStar(msg.id);
                        }}
                        className="p-1 text-slate-300 hover:text-amber-400 mr-3 transition-colors"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            msg.isStarred ? 'text-amber-400 fill-amber-400' : ''
                          }`}
                        />
                      </button>

                      {/* Sender / Recipient */}
                      <div className="w-40 sm:w-48 truncate text-slate-800 dark:text-slate-200 pr-2">
                        {activeTab === 'sent' ? msg.recipient.name : msg.sender.name}
                      </div>

                      {/* Subject and preview */}
                      <div className="flex-1 truncate text-slate-600 dark:text-slate-400 pr-3">
                        <span className="text-slate-800 dark:text-slate-200 mr-1.5">
                          {msg.subject}
                        </span>
                        <span className="text-slate-400 dark:text-slate-500 font-normal">
                          - {msg.body.replace(/\n+/g, ' ').substring(0, 60)}...
                        </span>
                      </div>

                      {/* Attachment indicator */}
                      {msg.hasAttachments && (
                        <Paperclip className="w-3.5 h-3.5 text-slate-400 mr-3 flex-shrink-0" />
                      )}

                      {/* Timestamp */}
                      <div className="text-[11px] text-slate-400 whitespace-nowrap font-mono">
                        {msg.timestamp.split(' ')[0]}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compose Legal Email Modal */}
      {showComposeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#14151F] rounded-2xl max-w-2xl w-full border border-slate-200 dark:border-[#262838] shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-[#00a3c4]/10 flex items-center justify-center text-[#00a3c4]">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    Compose Legal Email
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Encrypted correspondence linked to client matters with audit logging
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowComposeModal(false);
                  if (onClearInitialRecipient) onClearInitialRecipient();
                }}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendCompose} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                    Recipient Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={composeRecipientEmail}
                    onChange={(e) => setComposeRecipientEmail(e.target.value)}
                    placeholder="lucy.wanjiku@ke-holdings.co.ke"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#00a3c4]"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                    Recipient Full Name
                  </label>
                  <input
                    type="text"
                    value={composeRecipientName}
                    onChange={(e) => setComposeRecipientName(e.target.value)}
                    placeholder="e.g. Lucy Wanjiku"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#00a3c4]"
                  />
                </div>

                <div className="col-span-1 md:col-span-2">
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                    Subject Line *
                  </label>
                  <input
                    type="text"
                    required
                    value={composeSubject}
                    onChange={(e) => setComposeSubject(e.target.value)}
                    placeholder="RE: Hearing Adjournment & Social Welfare Assessment Directions"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#00a3c4]"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                    Link to Active Matter Docket
                  </label>
                  <select
                    value={composeMatterNumber}
                    onChange={(e) => setComposeMatterNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#00a3c4] font-mono text-[11px]"
                  >
                    <option value="">No Linked Docket (General Correspondence)</option>
                    {matters.map((m) => (
                      <option key={m.id} value={m.matterNumber}>
                        #{m.matterNumber} - {m.title.substring(0, 28)}...
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                    Privilege & Statutory Protection
                  </label>
                  <div className="flex items-center space-x-2 mt-2">
                    <input
                      type="checkbox"
                      id="priv-checkbox"
                      checked={composePrivileged}
                      onChange={(e) => setComposePrivileged(e.target.checked)}
                      className="rounded border-slate-300 dark:border-slate-600 text-[#00a3c4] focus:ring-0"
                    />
                    <label
                      htmlFor="priv-checkbox"
                      className="text-slate-700 dark:text-slate-300 select-none cursor-pointer"
                    >
                      Attach Advocate-Client Privilege Notice
                    </label>
                  </div>
                </div>

                <div className="col-span-1 md:col-span-2">
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                    Attachment (Optional Document)
                  </label>
                  <input
                    type="text"
                    value={composeAttachmentName}
                    onChange={(e) => setComposeAttachmentName(e.target.value)}
                    placeholder="e.g. Formal_Court_Attendance_Certificate.pdf"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#00a3c4] font-mono text-[11px]"
                  />
                </div>

                <div className="col-span-1 md:col-span-2">
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                    Message Body *
                  </label>
                  <textarea
                    rows={5}
                    required
                    value={composeBody}
                    onChange={(e) => setComposeBody(e.target.value)}
                    placeholder="Dear Counsel / Client, please be advised..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#00a3c4] leading-relaxed"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-400 flex items-center space-x-1 font-mono">
                  <span>Sender:</span>
                  <span className="text-[#00a3c4] font-semibold">{currentUser.name}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowComposeModal(false);
                      if (onClearInitialRecipient) onClearInitialRecipient();
                    }}
                    className="px-3.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-[#ef4444] hover:bg-red-600 text-white font-medium rounded shadow-xs flex items-center space-x-1.5 transition-all"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Email</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
