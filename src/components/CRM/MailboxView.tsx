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
  MessageSquare,
  Check,
  Printer,
  Download,
  Reply,
  Forward,
  X,
  ShieldCheck,
  Paperclip,
  ArrowLeft,
  CheckCircle2,
  Search,
  RotateCcw,
  ExternalLink,
  MailPlus,
  Cloud,
  Loader2,
  AlertCircle,
  Wifi,
  WifiOff,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../../firebase';
import {
  connectGmailAccount,
  disconnectGmailSession,
  getGmailConnectionState,
  sendViaGmailApi,
  subscribeGmailConnection,
  syncGmailInbox,
} from '../../services/gmailService';
import {
  CRMMailboxMessage,
  CRMWhatsAppMessage,
  Tenant,
  Matter,
  User as AppUser,
  CRMClient,
  SmartDocFile,
} from '../../types';

interface CommsGatewayStatus {
  emailConfigured: boolean;
  emailProvider: string | null;
  mailFromConfigured: boolean;
  whatsappConfigured: boolean;
  whatsappProvider: string | null;
}

function getDeliveryBadgeClasses(status?: string): string {
  switch (status) {
    case 'Delivered':
      return 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
    case 'Failed':
      return 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';
    case 'Archived Only':
      return 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
    case 'Draft':
      return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
    case 'Received':
      return 'bg-cyan-100 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800';
    default:
      return 'bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800';
  }
}

interface MailboxViewProps {
  messages: CRMMailboxMessage[];
  whatsAppMessages?: CRMWhatsAppMessage[];
  vaultDocs?: SmartDocFile[];
  isCloudMode?: boolean;
  onSendMessage: (message: CRMMailboxMessage) => void | Promise<void>;
  onToggleStar: (messageId: string) => void | Promise<void>;
  onMarkAsRead: (messageId: string) => void | Promise<void>;
  onDeleteMessage: (messageId: string) => void | Promise<void>;
  onBulkDeleteMessages?: (messageIds: string[]) => void | Promise<void>;
  onRestoreMessages?: (messageIds: string[]) => void | Promise<void>;
  onSendWhatsAppMessage?: (message: CRMWhatsAppMessage) => void | Promise<void>;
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

function sanitizeDownloadFilename(rawName: string): string {
  const cleaned = rawName.replace(/[/\\?%*:|"<>]/g, '_').replace(/^\.+/, '').trim();
  return cleaned.slice(0, 120) || 'correspondence.txt';
}

function buildMailtoHref(toEmail: string, subject: string, body: string): string {
  const cleanEmail = toEmail.trim();
  const params = new URLSearchParams();
  if (subject.trim()) params.set('subject', subject.trim());
  if (body.trim()) params.set('body', body.trim());
  const query = params.toString();
  return `mailto:${encodeURIComponent(cleanEmail)}${query ? `?${query}` : ''}`;
}

function sanitizePhoneForWhatsApp(phone: string): string {
  return phone.replace(/[^0-9]/g, '');
}

export const MailboxView: React.FC<MailboxViewProps> = ({
  messages: propMessages,
  whatsAppMessages = [],
  vaultDocs = [],
  isCloudMode = false,
  onSendMessage,
  onToggleStar,
  onMarkAsRead,
  onDeleteMessage,
  onBulkDeleteMessages,
  onRestoreMessages,
  onSendWhatsAppMessage,
  tenant,
  currentUser,
  matters,
  clients,
  initialComposeRecipient,
  onClearInitialRecipient,
}) => {
  const [activeTab, setActiveTab] = useState<MailboxFolder>('inbox');
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [localMessages, setLocalMessages] = useState<CRMMailboxMessage[]>(propMessages);

  useEffect(() => {
    setLocalMessages(propMessages);
  }, [propMessages]);

  // Bulk Selection & Search
  const [selectedMessageIds, setSelectedMessageIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [notification, setNotification] = useState<string | null>(null);

  // Compose / Draft / Log Inbound Modal State
  const [showComposeModal, setShowComposeModal] = useState(Boolean(initialComposeRecipient));
  const [composeMode, setComposeMode] = useState<'outbound' | 'inbound'>('outbound');
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [composeRecipientEmail, setComposeRecipientEmail] = useState(
    initialComposeRecipient || ''
  );
  const [composeRecipientName, setComposeRecipientName] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeMatterNumber, setComposeMatterNumber] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [composePrivileged, setComposePrivileged] = useState(true);
  const [composeAttachmentName, setComposeAttachmentName] = useState('');
  const [launchMailAppOnSend, setLaunchMailAppOnSend] = useState(false);
  const [isSubmittingCompose, setIsSubmittingCompose] = useState(false);
  const [composeError, setComposeError] = useState<string | null>(null);
  const [pendingGmailConfirmation, setPendingGmailConfirmation] = useState(false);

  // Live Delivery Gateway Status & Gmail Connection (in-memory OAuth)
  const [gatewayStatus, setGatewayStatus] = useState<CommsGatewayStatus | null>(null);
  const [isLoadingGatewayStatus, setIsLoadingGatewayStatus] = useState(false);
  const [showGatewaySetupHelp, setShowGatewaySetupHelp] = useState(false);
  const [gmailState, setGmailState] = useState(() => getGmailConnectionState());
  const [isConnectingGmail, setIsConnectingGmail] = useState(false);
  const [isSyncingGmail, setIsSyncingGmail] = useState(false);

  // WhatsApp chat interactive state
  const [selectedWhatsAppClientId, setSelectedWhatsAppClientId] = useState<string>(
    clients[0]?.id || '__custom__'
  );
  const [customWhatsAppName, setCustomWhatsAppName] = useState('');
  const [customWhatsAppPhone, setCustomWhatsAppPhone] = useState('');
  const [whatsAppDirection, setWhatsAppDirection] = useState<'firm' | 'client'>('firm');
  const [whatsAppMessageInput, setWhatsAppMessageInput] = useState('');
  const [isSendingWhatsApp, setIsSendingWhatsApp] = useState(false);
  const [whatsAppError, setWhatsAppError] = useState<string | null>(null);

  // Clock In & Live Time State
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [clockInTime, setClockInTime] = useState<Date | null>(null);
  const [clockElapsed, setClockElapsed] = useState('00:00:00');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchGatewayStatus = async () => {
    const fbUser = auth.currentUser;
    if (!fbUser) {
      setGatewayStatus(null);
      return;
    }
    setIsLoadingGatewayStatus(true);
    try {
      const idToken = await fbUser.getIdToken();
      const res = await fetch('/api/comms/status', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });
      if (!res.ok) return;
      const data = (await res.json()) as CommsGatewayStatus;
      setGatewayStatus(data);
    } catch {
      // Keep previous status if offline
    } finally {
      setIsLoadingGatewayStatus(false);
    }
  };

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        void fetchGatewayStatus();
      } else {
        setGatewayStatus(null);
      }
    });
    const unsubscribeGmail = subscribeGmailConnection(() => {
      setGmailState(getGmailConnectionState());
    });
    return () => {
      unsubscribeAuth();
      unsubscribeGmail();
    };
  }, []);

  const handleSyncGmailInbox = async (silent = false) => {
    if (!getGmailConnectionState().connected) return;
    setIsSyncingGmail(true);
    try {
      const syncedItems = await syncGmailInbox(tenant.id, 12);
      const existingIds = new Set(localMessages.map((m) => m.id));
      const newItems = syncedItems.filter((item) => !existingIds.has(item.id));
      for (const item of newItems) {
        await onSendMessage(item);
      }
      if (!silent) {
        showToast(
          newItems.length > 0
            ? `Synced ${newItems.length} new email${newItems.length > 1 ? 's' : ''} from Gmail Inbox.`
            : 'Gmail Inbox is up to date.'
        );
      }
    } catch (err) {
      if (!silent) {
        showToast(err instanceof Error ? err.message : 'Failed to sync Gmail Inbox.');
      }
    } finally {
      setIsSyncingGmail(false);
    }
  };

  const handleConnectGmail = async () => {
    setIsConnectingGmail(true);
    try {
      const res = await connectGmailAccount();
      setGmailState({ connected: true, email: res.email });
      showToast(`Gmail connected${res.email ? ` (${res.email})` : ''}. Syncing Inbox...`);
      await handleSyncGmailInbox(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user') && !msg.includes('cancelled-popup-request')) {
        showToast(msg || 'Could not connect Gmail account.');
      }
    } finally {
      setIsConnectingGmail(false);
    }
  };

  useEffect(() => {
    if (!selectedWhatsAppClientId && clients.length > 0) {
      setSelectedWhatsAppClientId(clients[0].id);
    } else if (
      selectedWhatsAppClientId &&
      selectedWhatsAppClientId !== '__custom__' &&
      clients.length > 0 &&
      !clients.some((c) => c.id === selectedWhatsAppClientId)
    ) {
      setSelectedWhatsAppClientId(clients[0].id);
    }
  }, [clients, selectedWhatsAppClientId]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let elapsedTimer: ReturnType<typeof setInterval> | undefined;
    if (isClockedIn && clockInTime) {
      elapsedTimer = setInterval(() => {
        const diff = Math.floor((new Date().getTime() - clockInTime.getTime()) / 1000);
        const hours = String(Math.floor(diff / 3600)).padStart(2, '0');
        const minutes = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
        const seconds = String(diff % 60).padStart(2, '0');
        setClockElapsed(`${hours}:${minutes}:${seconds}`);
      }, 1000);
    }
    return () => {
      if (elapsedTimer) clearInterval(elapsedTimer);
    };
  }, [isClockedIn, clockInTime]);

  useEffect(() => {
    if (initialComposeRecipient) {
      setComposeMode('outbound');
      setEditingDraftId(null);
      setComposeRecipientEmail(initialComposeRecipient);
      const match = clients.find(
        (c) => c.email.toLowerCase() === initialComposeRecipient.toLowerCase()
      );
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
      showToast('Advocate correspondence session clocked in.');
    } else {
      setIsClockedIn(false);
      showToast(`Clocked out. Correspondence session duration: ${clockElapsed}.`);
      setClockInTime(null);
      setClockElapsed('00:00:00');
    }
  };

  const formatDateHeader = (d: Date) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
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

  // Folder Collections
  const inboxMessages = useMemo(
    () => localMessages.filter((m) => m.folder === 'inbox'),
    [localMessages]
  );
  const unreadInboxCount = useMemo(
    () => inboxMessages.filter((m) => !m.isRead).length,
    [inboxMessages]
  );
  const sentMessages = useMemo(
    () => localMessages.filter((m) => m.folder === 'sent'),
    [localMessages]
  );
  const draftsMessages = useMemo(
    () => localMessages.filter((m) => m.folder === 'drafts'),
    [localMessages]
  );
  const favouritesMessages = useMemo(
    () => localMessages.filter((m) => m.isStarred && m.folder !== 'trash'),
    [localMessages]
  );
  const trashMessages = useMemo(
    () => localMessages.filter((m) => m.folder === 'trash'),
    [localMessages]
  );

  // Real KPI Metrics
  const emailsSentCount = sentMessages.length;
  const inboxReceivedCount = inboxMessages.length;
  const whatsAppSentCount = useMemo(
    () => whatsAppMessages.filter((w) => w.sender === 'firm').length,
    [whatsAppMessages]
  );

  const selectedWhatsAppClient = useMemo(
    () => clients.find((c) => c.id === selectedWhatsAppClientId) || null,
    [clients, selectedWhatsAppClientId]
  );

  const activeWhatsAppHistory = useMemo(() => {
    if (selectedWhatsAppClient) {
      return whatsAppMessages.filter(
        (m) =>
          m.clientId === selectedWhatsAppClient.id ||
          m.clientPhone === selectedWhatsAppClient.phone
      );
    }
    if (customWhatsAppPhone.trim()) {
      const clean = sanitizePhoneForWhatsApp(customWhatsAppPhone);
      return whatsAppMessages.filter(
        (m) => sanitizePhoneForWhatsApp(m.clientPhone) === clean
      );
    }
    return whatsAppMessages;
  }, [whatsAppMessages, selectedWhatsAppClient, customWhatsAppPhone]);

  // Current folder's displayed messages
  const currentFolderMessages = useMemo(() => {
    let list: CRMMailboxMessage[] = [];
    if (activeTab === 'inbox') {
      list = inboxMessages;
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
        m.recipient.email.toLowerCase().includes(q) ||
        m.body.toLowerCase().includes(q) ||
        (m.matterNumber && m.matterNumber.toLowerCase().includes(q))
    );
  }, [
    activeTab,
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

  const handleDeleteSelected = async () => {
    if (selectedMessageIds.size === 0) {
      showToast('Select at least one message using the checkbox first.');
      return;
    }
    const ids = Array.from(selectedMessageIds);
    try {
      if (onBulkDeleteMessages) {
        await onBulkDeleteMessages(ids);
      } else {
        for (const id of ids) {
          await onDeleteMessage(id);
        }
      }
      setSelectedMessageIds(new Set());
      if (selectedMessageId && selectedMessageIds.has(selectedMessageId)) {
        setSelectedMessageId(null);
      }
    } catch {
      // Parent displays cloud error toast
    }
  };

  const handleRestoreSelected = async () => {
    if (selectedMessageIds.size === 0 || !onRestoreMessages) return;
    const ids = Array.from(selectedMessageIds);
    await onRestoreMessages(ids);
    setSelectedMessageIds(new Set());
    if (selectedMessageId && selectedMessageIds.has(selectedMessageId)) {
      setSelectedMessageId(null);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    void fetchGatewayStatus();
    if (gmailState.connected) {
      void handleSyncGmailInbox(false).finally(() => setIsRefreshing(false));
      return;
    }
    setTimeout(() => {
      setIsRefreshing(false);
      showToast(
        isCloudMode
          ? `Cloud Mailbox synchronized (${inboxMessages.length} Inbox, ${sentMessages.length} Sent, ${draftsMessages.length} Drafts).`
          : 'Mailbox synchronized.'
      );
    }, 350);
  };

  const resetComposeForm = () => {
    setEditingDraftId(null);
    setComposeMode('outbound');
    setComposeRecipientEmail('');
    setComposeRecipientName('');
    setComposeSubject('');
    setComposeMatterNumber('');
    setComposeBody('');
    setComposeAttachmentName('');
    setLaunchMailAppOnSend(false);
    setComposeError(null);
    setPendingGmailConfirmation(false);
  };

  const openComposeModal = (options?: {
    mode?: 'outbound' | 'inbound';
    draft?: CRMMailboxMessage;
    recipientEmail?: string;
    recipientName?: string;
    subject?: string;
    body?: string;
    matterNumber?: string;
  }) => {
    resetComposeForm();
    setComposeMode(options?.mode || 'outbound');
    if (options?.draft) {
      setEditingDraftId(options.draft.id);
      setComposeRecipientEmail(options.draft.recipient.email);
      setComposeRecipientName(options.draft.recipient.name);
      setComposeSubject(options.draft.subject);
      setComposeMatterNumber(options.draft.matterNumber || '');
      setComposeBody(options.draft.body);
      setComposePrivileged(options.draft.privileged);
      setComposeAttachmentName(options.draft.attachmentNames?.[0] || '');
    } else {
      if (options?.recipientEmail) setComposeRecipientEmail(options.recipientEmail);
      if (options?.recipientName) setComposeRecipientName(options.recipientName);
      if (options?.subject) setComposeSubject(options.subject);
      if (options?.body) setComposeBody(options.body);
      if (options?.matterNumber) setComposeMatterNumber(options.matterNumber);
    }
    setShowComposeModal(true);
  };

  const submitMailboxRecord = async (
    targetFolder: 'sent' | 'drafts' | 'inbox',
    forceArchiveOnFailure = false,
    gmailConfirmed = false
  ) => {
    const cleanEmail = composeRecipientEmail.trim();
    const cleanSubject = composeSubject.trim();
    const cleanBody = composeBody.trim();
    setComposeError(null);

    if (targetFolder !== 'drafts' && (!cleanEmail || !cleanSubject || !cleanBody)) {
      setComposeError('Enter recipient email address, subject, and message body.');
      return;
    }
    if (targetFolder === 'sent' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setComposeError('Enter a valid recipient email address (e.g. client@example.com).');
      return;
    }
    if (targetFolder === 'drafts' && !cleanSubject && !cleanBody && !cleanEmail) {
      setComposeError('Add a recipient, subject, or note before saving a draft.');
      return;
    }

    const useGmailForOutbound =
      targetFolder === 'sent' &&
      !forceArchiveOnFailure &&
      gmailState.connected &&
      !gatewayStatus?.emailConfigured;

    if (useGmailForOutbound && !gmailConfirmed) {
      setPendingGmailConfirmation(true);
      return;
    }
    setPendingGmailConfirmation(false);

    const firmDomain =
      tenant.firmName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'firm';
    const userAddress =
      (useGmailForOutbound && gmailState.email) ||
      currentUser.email ||
      `${currentUser.name.toLowerCase().replace(/\s+/g, '.')}@${firmDomain}.com`;

    const linkedMatter = matters.find((m) => m.matterNumber === composeMatterNumber);
    const counterpartName = composeRecipientName.trim() || cleanEmail || 'Unspecified Recipient';

    let deliveryStatus: CRMMailboxMessage['deliveryStatus'] =
      targetFolder === 'drafts' ? 'Draft' : targetFolder === 'inbox' ? 'Received' : 'Archived Only';
    let deliveryProvider: string | undefined;
    let providerMessageId: string | undefined;
    let deliveryError: string | undefined;

    setIsSubmittingCompose(true);
    try {
      if (targetFolder === 'sent' && !forceArchiveOnFailure) {
        if (useGmailForOutbound) {
          try {
            const gmailRes = await sendViaGmailApi({
              toEmail: cleanEmail,
              toName: counterpartName,
              subject: cleanSubject,
              body: cleanBody,
              matterNumber: composeMatterNumber || undefined,
              privileged: composePrivileged,
              firmName: tenant.firmName,
            });
            deliveryStatus = 'Delivered';
            deliveryProvider = 'gmail';
            providerMessageId = gmailRes.messageId;
          } catch (err) {
            setComposeError(
              err instanceof Error ? err.message : 'Gmail could not send this email.'
            );
            setIsSubmittingCompose(false);
            return;
          }
        } else {
          const fbUser = auth.currentUser;
          if (fbUser) {
            try {
              const idToken = await fbUser.getIdToken();
              const res = await fetch('/api/comms/email', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                  to: cleanEmail,
                  toName: counterpartName,
                  subject: cleanSubject,
                  body: cleanBody,
                  matterNumber: composeMatterNumber || undefined,
                  privileged: composePrivileged,
                  firmName: tenant.firmName,
                }),
              });
              const data = (await res.json().catch(() => ({}))) as {
                delivered?: boolean;
                configured?: boolean;
                provider?: string;
                providerMessageId?: string;
                error?: string;
              };

              if (res.ok && data.delivered) {
                deliveryStatus = 'Delivered';
                deliveryProvider = data.provider;
                providerMessageId = data.providerMessageId;
              } else if (res.status === 503 || data.configured === false) {
                deliveryStatus = 'Archived Only';
                deliveryError =
                  data.error ||
                  'No email provider configured yet. Connect Gmail with Google or add Resend/Brevo keys.';
              } else {
                const errMsg =
                  data.error ||
                  'Email gateway rejected this message. Check recipient or domain setup.';
                setComposeError(errMsg);
                setIsSubmittingCompose(false);
                return;
              }
            } catch {
              setComposeError(
                'Network error while contacting email delivery API. Try again or save to Sent Archive.'
              );
              setIsSubmittingCompose(false);
              return;
            }
          } else {
            deliveryStatus = 'Archived Only';
            deliveryError =
              'Local session only — sign in with Cloud Account or connect Gmail for live email dispatch.';
          }
        }
      } else if (targetFolder === 'sent' && forceArchiveOnFailure) {
        deliveryStatus = 'Failed';
        deliveryError = composeError || 'External delivery failed; archived manually.';
      }

      const newMessage: CRMMailboxMessage = {
        id: editingDraftId || `mail_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        tenantId: tenant.id,
        folder: targetFolder,
        sender:
          targetFolder === 'inbox'
            ? { name: counterpartName, email: cleanEmail }
            : { name: currentUser.name, email: userAddress },
        recipient:
          targetFolder === 'inbox'
            ? { name: currentUser.name, email: userAddress }
            : { name: counterpartName, email: cleanEmail },
        subject: cleanSubject || '(No Subject)',
        body: cleanBody,
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
        matterNumber: composeMatterNumber || undefined,
        matterTitle: linkedMatter?.title,
        clientName: linkedMatter?.clientName || counterpartName,
        clientEmail: linkedMatter?.clientEmail,
        isRead: targetFolder !== 'inbox',
        isStarred: false,
        hasAttachments: Boolean(composeAttachmentName.trim()),
        attachmentNames: composeAttachmentName.trim()
          ? [composeAttachmentName.trim()]
          : undefined,
        privileged: composePrivileged,
        deliveryStatus,
        deliveryProvider,
        providerMessageId,
        deliveryError,
      };

      await onSendMessage(newMessage);

      if (targetFolder === 'sent' && launchMailAppOnSend && cleanEmail) {
        const a = document.createElement('a');
        a.href = buildMailtoHref(cleanEmail, cleanSubject, cleanBody);
        a.click();
      }

      setShowComposeModal(false);
      if (onClearInitialRecipient) onClearInitialRecipient();
      resetComposeForm();
      setActiveTab(targetFolder);
      setSelectedMessageId(null);
    } catch {
      // Parent displays cloud error toast
    } finally {
      setIsSubmittingCompose(false);
    }
  };

  const handleSendCompose = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitMailboxRecord(composeMode === 'inbound' ? 'inbox' : 'sent');
  };

  const handleDownloadMessageCopy = (msg: CRMMailboxMessage) => {
    const safeName = sanitizeDownloadFilename(`${msg.subject || 'correspondence'}.eml`);
    const lines = [
      `Subject: ${msg.subject}`,
      `From: ${msg.sender.name} <${msg.sender.email}>`,
      `To: ${msg.recipient.name} <${msg.recipient.email}>`,
      `Date: ${msg.timestamp}`,
      msg.matterNumber ? `Matter-Docket: ${msg.matterNumber}` : null,
      msg.privileged ? 'X-Privilege-Notice: Advocate-Client Privileged' : null,
      msg.deliveryStatus ? `X-Delivery-Status: ${msg.deliveryStatus}` : null,
      msg.deliveryProvider ? `X-Delivery-Provider: ${msg.deliveryProvider}` : null,
      msg.attachmentNames?.length ? `Attachments: ${msg.attachmentNames.join(', ')}` : null,
      '',
      msg.body,
    ]
      .filter((l) => l !== null)
      .join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    a.rel = 'noopener noreferrer';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Downloaded "${safeName}".`);
  };

  const sendOrLogWhatsApp = async (
    forceArchiveOnFailure = false,
    sentViaWhatsAppApp = false
  ) => {
    const cleanText = whatsAppMessageInput.trim();
    if (!cleanText) return;
    setWhatsAppError(null);

    const clientId =
      selectedWhatsAppClient?.id ||
      (customWhatsAppPhone.trim()
        ? `custom_${sanitizePhoneForWhatsApp(customWhatsAppPhone)}`
        : 'general_whatsapp');
    const clientName =
      selectedWhatsAppClient?.name || customWhatsAppName.trim() || 'Client Contact';
    const clientPhone =
      selectedWhatsAppClient?.phone || customWhatsAppPhone.trim() || 'Unlisted';

    let deliveryStatus: CRMWhatsAppMessage['deliveryStatus'] =
      whatsAppDirection === 'client'
        ? 'Received'
        : sentViaWhatsAppApp
        ? 'Sent'
        : 'Archived Only';
    let deliveryProvider: string | undefined = sentViaWhatsAppApp ? 'whatsapp-web' : undefined;
    let providerMessageId: string | undefined;
    let deliveryError: string | undefined;

    if (whatsAppDirection === 'firm' && sanitizePhoneForWhatsApp(clientPhone).length < 7) {
      setWhatsAppError(
        'Enter a valid recipient WhatsApp number with country code (e.g. +254712345678).'
      );
      return;
    }

    setIsSendingWhatsApp(true);
    try {
      if (whatsAppDirection === 'firm' && !forceArchiveOnFailure && !sentViaWhatsAppApp) {
        const fbUser = auth.currentUser;
        if (fbUser) {
          try {
            const idToken = await fbUser.getIdToken();
            const res = await fetch('/api/comms/whatsapp', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({
                toPhone: clientPhone,
                message: cleanText,
              }),
            });
            const data = (await res.json().catch(() => ({}))) as {
              delivered?: boolean;
              configured?: boolean;
              provider?: string;
              providerMessageId?: string;
              error?: string;
            };

            if (res.ok && data.delivered) {
              deliveryStatus = 'Delivered';
              deliveryProvider = data.provider;
              providerMessageId = data.providerMessageId;
            } else if (res.status === 503 || data.configured === false) {
              deliveryStatus = 'Archived Only';
              deliveryError =
                data.error ||
                'Live WhatsApp gateway is not configured on this server. Saved to log only.';
            } else {
              setWhatsAppError(
                data.error || 'WhatsApp gateway rejected this message. Check recipient phone or template rules.'
              );
              setIsSendingWhatsApp(false);
              return;
            }
          } catch {
            setWhatsAppError('Network error while contacting WhatsApp API.');
            setIsSendingWhatsApp(false);
            return;
          }
        } else {
          deliveryStatus = 'Archived Only';
          deliveryError = 'Local session only — sign in with Cloud Account for live WhatsApp delivery.';
        }
      } else if (whatsAppDirection === 'firm' && forceArchiveOnFailure) {
        deliveryStatus = 'Failed';
        deliveryError = whatsAppError || 'External WhatsApp delivery failed; logged manually.';
      }

      const newWa: CRMWhatsAppMessage = {
        id: `wa_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        tenantId: tenant.id,
        clientId,
        clientName,
        clientPhone,
        sender: whatsAppDirection,
        text: cleanText,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        createdAt: new Date().toISOString(),
        deliveryStatus,
        deliveryProvider,
        providerMessageId,
        deliveryError,
      };

      if (onSendWhatsAppMessage) {
        await onSendWhatsAppMessage(newWa);
      }
      setWhatsAppMessageInput('');
      setWhatsAppError(null);
    } catch {
      // Parent handles toast
    } finally {
      setIsSendingWhatsApp(false);
    }
  };

  const handleSendWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendOrLogWhatsApp(false);
  };

  const activeWhatsAppNumber = sanitizePhoneForWhatsApp(
    selectedWhatsAppClient?.phone || customWhatsAppPhone
  );

  return (
    <div className="space-y-4 font-sans">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-4 right-4 z-50 flex items-center space-x-2 bg-emerald-600 text-white px-4 py-2.5 rounded-xl shadow-xl text-xs font-semibold animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-4 h-4" />
          <span>{notification}</span>
          <button
            onClick={() => setNotification(null)}
            className="ml-2 text-white/80 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="flex items-center space-x-3">
          <h1 className="text-2xl font-semibold text-slate-700 dark:text-slate-200 tracking-tight">
            Mailbox
          </h1>
          {isCloudMode && (
            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
              <Cloud className="w-3 h-3" />
              <span>Cloud Sync Active</span>
            </span>
          )}
        </div>

        <div className="flex items-center space-x-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-normal whitespace-nowrap">
            {formatDateHeader(currentTime)}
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

      {/* 3 Top KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#14151F] border border-slate-200 dark:border-[#262838] rounded-xl p-5 text-center shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-normal">Emails Sent</div>
          <div className="text-2xl font-bold text-[#0284c7] mt-1 font-mono">{emailsSentCount}</div>
        </div>

        <div className="bg-white dark:bg-[#14151F] border border-slate-200 dark:border-[#262838] rounded-xl p-5 text-center shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-normal">
            Inbox Correspondence
          </div>
          <div className="text-2xl font-bold text-[#10b981] mt-1 font-mono">
            {inboxReceivedCount}
          </div>
        </div>

        <div className="bg-white dark:bg-[#14151F] border border-slate-200 dark:border-[#262838] rounded-xl p-5 text-center shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-normal">
            WhatsApp Sent
          </div>
          <div className="text-2xl font-bold text-[#10b981] mt-1 font-mono">
            {whatsAppSentCount}
          </div>
        </div>
      </div>

      {/* Live Delivery Gateway Status Banner */}
      {isCloudMode && (
        <div className="bg-white dark:bg-[#14151F] border border-slate-200 dark:border-[#262838] rounded-xl px-4 py-2.5 text-xs shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center space-x-1.5">
                {gatewayStatus?.emailConfigured || gmailState.connected ? (
                  <Wifi className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-amber-500" />
                )}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Email Delivery:
                </span>
                {gatewayStatus?.emailConfigured ? (
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 font-medium capitalize">
                    Live ({gatewayStatus.emailProvider})
                  </span>
                ) : gmailState.connected ? (
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 font-medium">
                    Live via Gmail ({gmailState.email || 'Connected'})
                  </span>
                ) : isLoadingGatewayStatus && !gatewayStatus ? (
                  <span className="text-slate-400">Checking...</span>
                ) : (
                  <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 font-medium">
                    Connect Gmail or Add Email Key
                  </span>
                )}
              </div>

              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>

              <div className="flex items-center space-x-1.5">
                {gatewayStatus?.whatsappConfigured ? (
                  <Wifi className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-amber-500" />
                )}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  WhatsApp Delivery:
                </span>
                {isLoadingGatewayStatus && !gatewayStatus ? (
                  <span className="text-slate-400">Checking...</span>
                ) : gatewayStatus?.whatsappConfigured ? (
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 font-medium capitalize">
                    Live ({gatewayStatus.whatsappProvider})
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 font-medium">
                    WhatsApp Web Direct + Log
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!gmailState.connected ? (
                <button
                  type="button"
                  disabled={isConnectingGmail}
                  onClick={() => void handleConnectGmail()}
                  className="inline-flex items-center space-x-2 px-3 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-full text-[11px] font-medium shadow-2xs transition-colors disabled:opacity-60"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 48 48" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  <span>
                    {isConnectingGmail ? 'Connecting Gmail...' : 'Sign in with Google (Gmail)'}
                  </span>
                </button>
              ) : (
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    disabled={isSyncingGmail}
                    onClick={() => void handleSyncGmailInbox(false)}
                    className="px-2.5 py-1 bg-[#00a3c4]/10 hover:bg-[#00a3c4]/20 text-[#00a3c4] rounded font-semibold text-[11px] flex items-center space-x-1 transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${isSyncingGmail ? 'animate-spin' : ''}`} />
                    <span>{isSyncingGmail ? 'Syncing Gmail...' : 'Sync Gmail Inbox'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      disconnectGmailSession();
                      showToast('Gmail disconnected from this session.');
                    }}
                    className="px-2 py-1 text-[11px] text-slate-500 hover:text-rose-600 font-medium"
                  >
                    Disconnect
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGatewaySetupHelp((prev) => !prev)}
                className="flex items-center space-x-1 text-[#00a3c4] hover:underline font-medium"
              >
                <span>{showGatewaySetupHelp ? 'Hide Options' : 'Free Provider Options'}</span>
                {showGatewaySetupHelp ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {showGatewaySetupHelp && (
            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] text-slate-600 dark:text-slate-300">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 space-y-1">
                <div className="font-bold text-slate-800 dark:text-slate-100">
                  Option 1 (Instant): Built-in Gmail Delivery — Zero Setup
                </div>
                <p>
                  Click <strong>Sign in with Google (Gmail)</strong> above to read incoming Gmail
                  messages and send real emails directly from your Google account.
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  Optional Free Bulk APIs: <strong>Resend</strong> (3,000 emails/mo free) via{' '}
                  <code className="font-mono text-[#00a3c4]">RESEND_API_KEY</code> or{' '}
                  <strong>Brevo</strong> (300/day free) via{' '}
                  <code className="font-mono">BREVO_API_KEY</code> +{' '}
                  <code className="font-mono text-[#00a3c4]">MAIL_FROM_EMAIL</code>.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 space-y-1">
                <div className="font-bold text-slate-800 dark:text-slate-100">
                  Option 2: Free WhatsApp Delivery Options
                </div>
                <p>
                  <strong>Instant (No API Needed):</strong> Use <strong>Send in WhatsApp App &amp; Log</strong>{' '}
                  below to open the pre-filled client chat directly in WhatsApp Web/App.
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  <strong>Automated API (Free Tier):</strong> Create a free developer app on{' '}
                  <strong>Meta for Developers</strong> for a free test number &amp; 1,000 free
                  service conversations/mo, then add{' '}
                  <code className="font-mono text-[#00a3c4]">WHATSAPP_ACCESS_TOKEN</code> &amp;{' '}
                  <code className="font-mono text-[#00a3c4]">WHATSAPP_PHONE_NUMBER_ID</code>.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Mailbox Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Navigation Column */}
        <div className="lg:col-span-4 xl:col-span-3 bg-white dark:bg-[#14151F] border border-slate-200 dark:border-[#262838] rounded-xl shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
            All Messages
          </div>

          <div className="h-0.5 bg-[#00a3c4] w-full" />

          <div className="py-2">
            {/* 1. Inbox */}
            <button
              onClick={() => {
                setActiveTab('inbox');
                setSelectedMessageId(null);
                setSelectedMessageIds(new Set());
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
              {(unreadInboxCount > 0 || inboxMessages.length > 0) && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    activeTab === 'inbox'
                      ? 'bg-sky-400/40 text-white'
                      : unreadInboxCount > 0
                      ? 'bg-[#00a3c4] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {unreadInboxCount > 0 ? unreadInboxCount : inboxMessages.length}
                </span>
              )}
            </button>

            {/* 2. Sent */}
            <button
              onClick={() => {
                setActiveTab('sent');
                setSelectedMessageId(null);
                setSelectedMessageIds(new Set());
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
                setSelectedMessageIds(new Set());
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
              {whatsAppMessages.length > 0 && (
                <span
                  className={`text-[11px] ${
                    activeTab === 'whatsapp' ? 'text-white/80' : 'text-slate-400'
                  }`}
                >
                  {whatsAppMessages.length}
                </span>
              )}
            </button>

            {/* 4. Drafts */}
            <button
              onClick={() => {
                setActiveTab('drafts');
                setSelectedMessageId(null);
                setSelectedMessageIds(new Set());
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
                setSelectedMessageIds(new Set());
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
                setSelectedMessageIds(new Set());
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
                setSelectedMessageIds(new Set());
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
          {/* Top Actions Toolbar */}
          <div className="px-5 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center space-x-2 flex-wrap">
              {/* Select All Checkbox */}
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

              {/* Restore button when in Trash */}
              {activeTab === 'trash' && selectedMessageIds.size > 0 && onRestoreMessages && (
                <button
                  onClick={() => void handleRestoreSelected()}
                  title="Restore selected messages"
                  className="px-2.5 h-7 rounded border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-medium flex items-center space-x-1 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore</span>
                </button>
              )}

              {/* Trash / Permanent Delete */}
              <button
                onClick={() => void handleDeleteSelected()}
                title={
                  activeTab === 'trash'
                    ? 'Permanently delete selected'
                    : 'Move selected emails to Trash'
                }
                className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 hover:bg-red-50 hover:border-red-300 dark:hover:bg-red-950/40 text-slate-600 dark:text-slate-400 hover:text-red-600 flex items-center justify-center transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              {/* Refresh */}
              <button
                onClick={handleRefresh}
                title="Refresh mailbox"
                className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-[#00a3c4] flex items-center justify-center transition-colors"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#00a3c4]' : ''}`}
                />
              </button>

              {/* Compose */}
              <button
                onClick={() => openComposeModal({ mode: 'outbound' })}
                className="px-3.5 py-1 bg-[#ef4444] hover:bg-red-600 active:scale-95 text-white font-medium text-xs rounded transition-all shadow-xs flex items-center space-x-1"
              >
                <span>Compose +</span>
              </button>

              {/* Log Incoming Correspondence */}
              <button
                onClick={() => openComposeModal({ mode: 'inbound' })}
                title="Archive an incoming email or reply from a client or opposing counsel"
                className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium text-xs rounded transition-colors flex items-center space-x-1"
              >
                <MailPlus className="w-3.5 h-3.5 text-[#00a3c4]" />
                <span className="hidden sm:inline">Log Incoming</span>
              </button>
            </div>

            {activeTab !== 'whatsapp' && activeTab !== 'statistics' && !selectedMessageId && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter messages..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#00a3c4] w-40 sm:w-52"
                />
              </div>
            )}
          </div>

          <div className="h-0.5 bg-[#00a3c4] w-full" />

          {/* Card Body Content */}
          <div className="flex-1 flex flex-col">
            {selectedMessageId && activeViewingMessage ? (
              <div className="p-6 space-y-4 flex-1">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <button
                    onClick={() => setSelectedMessageId(null)}
                    className="flex items-center space-x-1.5 text-xs text-[#00a3c4] hover:underline font-semibold"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to {activeTab}</span>
                  </button>

                  <div className="flex items-center space-x-2 text-xs">
                    {activeViewingMessage.folder === 'trash' && onRestoreMessages && (
                      <button
                        onClick={() => {
                          void onRestoreMessages([activeViewingMessage.id]);
                          setSelectedMessageId(null);
                        }}
                        className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-medium flex items-center space-x-1"
                        title="Restore from Trash"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Restore</span>
                      </button>
                    )}
                    <button
                      onClick={() => void onToggleStar(activeViewingMessage.id)}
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
                        void onDeleteMessage(activeViewingMessage.id);
                        setSelectedMessageId(null);
                      }}
                      className="p-1.5 rounded hover:bg-red-50 hover:text-red-600 text-slate-400 transition-colors"
                      title={
                        activeViewingMessage.folder === 'trash'
                          ? 'Delete permanently'
                          : 'Move to Trash'
                      }
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDownloadMessageCopy(activeViewingMessage)}
                      className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-[#00a3c4] transition-colors"
                      title="Download .eml copy"
                    >
                      <Download className="w-4 h-4" />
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
                        {activeViewingMessage.recipient.name} &lt;
                        {activeViewingMessage.recipient.email}&gt;
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {activeViewingMessage.deliveryStatus && (
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${getDeliveryBadgeClasses(
                          activeViewingMessage.deliveryStatus
                        )}`}
                      >
                        {activeViewingMessage.deliveryStatus}
                        {activeViewingMessage.deliveryProvider
                          ? ` via ${activeViewingMessage.deliveryProvider}`
                          : ''}
                      </span>
                    )}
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
                  {activeViewingMessage.deliveryError &&
                    activeViewingMessage.deliveryStatus !== 'Delivered' && (
                      <div className="mt-2.5 flex items-start space-x-2 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300">
                        <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span>{activeViewingMessage.deliveryError}</span>
                      </div>
                    )}
                </div>

                <div className="bg-slate-50/70 dark:bg-[#161824] rounded-lg p-5 border border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed font-sans">
                  {activeViewingMessage.body}
                </div>

                {activeViewingMessage.attachmentNames &&
                  activeViewingMessage.attachmentNames.length > 0 && (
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
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      const replyTo =
                        activeViewingMessage.folder === 'sent'
                          ? activeViewingMessage.recipient
                          : activeViewingMessage.sender;
                      openComposeModal({
                        mode: 'outbound',
                        recipientEmail: replyTo.email,
                        recipientName: replyTo.name,
                        subject: `RE: ${activeViewingMessage.subject.replace(/^RE:\s*/i, '')}`,
                        matterNumber: activeViewingMessage.matterNumber || '',
                        body: `\n\n--- On ${activeViewingMessage.timestamp}, ${activeViewingMessage.sender.name} wrote: ---\n${activeViewingMessage.body}`,
                      });
                    }}
                    className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-[#00a3c4] hover:bg-cyan-600 text-white rounded text-xs font-medium transition-all shadow-xs"
                  >
                    <Reply className="w-3.5 h-3.5" />
                    <span>Reply</span>
                  </button>

                  <button
                    onClick={() => {
                      openComposeModal({
                        mode: 'outbound',
                        subject: `FWD: ${activeViewingMessage.subject.replace(/^FWD:\s*/i, '')}`,
                        matterNumber: activeViewingMessage.matterNumber || '',
                        body: `\n\n--- Forwarded Message (${activeViewingMessage.timestamp}) ---\nFrom: ${activeViewingMessage.sender.name} <${activeViewingMessage.sender.email}>\nTo: ${activeViewingMessage.recipient.name} <${activeViewingMessage.recipient.email}>\n\n${activeViewingMessage.body}`,
                      });
                    }}
                    className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded text-xs font-medium transition-all"
                  >
                    <Forward className="w-3.5 h-3.5" />
                    <span>Forward</span>
                  </button>

                  {activeViewingMessage.recipient.email && (
                    <a
                      href={buildMailtoHref(
                        activeViewingMessage.folder === 'sent'
                          ? activeViewingMessage.recipient.email
                          : activeViewingMessage.sender.email,
                        `RE: ${activeViewingMessage.subject.replace(/^RE:\s*/i, '')}`,
                        ''
                      )}
                      className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded text-xs font-medium transition-all"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#00a3c4]" />
                      <span>Open in Mail App</span>
                    </a>
                  )}
                </div>
              </div>
            ) : activeTab === 'whatsapp' ? (
              <div className="p-6 space-y-4 flex-1 flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                        WhatsApp Legal Communications Log
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Cloud-archived client messaging & direct WhatsApp dispatch
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {clients.length > 0 && (
                      <select
                        value={selectedWhatsAppClientId}
                        onChange={(e) => {
                          setSelectedWhatsAppClientId(e.target.value);
                          setWhatsAppError(null);
                        }}
                        className="px-3 py-1.5 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
                      >
                        {clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.phone})
                          </option>
                        ))}
                        <option value="__custom__">Other / Custom Phone Number...</option>
                      </select>
                    )}

                    {(clients.length === 0 || selectedWhatsAppClientId === '__custom__') && (
                      <div className="flex items-center space-x-2">
                        <input
                          type="text"
                          value={customWhatsAppName}
                          onChange={(e) => setCustomWhatsAppName(e.target.value)}
                          placeholder="Contact name"
                          className="px-2.5 py-1.5 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded text-xs w-32 text-slate-700 dark:text-slate-200"
                        />
                        <input
                          type="tel"
                          value={customWhatsAppPhone}
                          onChange={(e) => setCustomWhatsAppPhone(e.target.value)}
                          placeholder="+2547..."
                          className="px-2.5 py-1.5 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded text-xs w-36 text-slate-700 dark:text-slate-200"
                        />
                      </div>
                    )}

                    {activeWhatsAppNumber && (
                      <a
                        href={`https://wa.me/${activeWhatsAppNumber}${
                          whatsAppMessageInput.trim()
                            ? `?text=${encodeURIComponent(whatsAppMessageInput.trim())}`
                            : ''
                        }`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded text-xs font-semibold flex items-center space-x-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Chat Feed */}
                <div className="flex-1 min-h-[240px] bg-slate-50 dark:bg-[#12131c] rounded-lg p-4 border border-slate-200 dark:border-slate-800 overflow-y-auto space-y-3">
                  {activeWhatsAppHistory.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs text-slate-400">
                      No WhatsApp messages logged for this contact yet. Send or record a message below.
                    </div>
                  ) : (
                    activeWhatsAppHistory.map((chat) => (
                      <div
                        key={chat.id}
                        className={`flex flex-col ${
                          chat.sender === 'firm' ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div className="text-[10px] text-slate-400 mb-0.5 px-1">
                          {chat.sender === 'firm' ? currentUser.name : chat.clientName}
                        </div>
                        <div
                          className={`max-w-md px-3.5 py-2 rounded-lg text-xs ${
                            chat.sender === 'firm'
                              ? 'bg-[#10b981] text-white rounded-br-none'
                              : 'bg-white dark:bg-[#1e202e] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-bl-none shadow-2xs'
                          }`}
                        >
                          {chat.text}
                        </div>
                        <div className="flex items-center space-x-1.5 mt-0.5 px-1">
                          <span className="text-[10px] text-slate-400">{chat.time}</span>
                          {chat.sender === 'firm' && chat.deliveryStatus && (
                            <span
                              className={`px-1.5 py-0 rounded border text-[9px] font-semibold ${getDeliveryBadgeClasses(
                                chat.deliveryStatus
                              )}`}
                            >
                              {chat.deliveryStatus}
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {whatsAppError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center space-x-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{whatsAppError}</span>
                    </div>
                    <button
                      type="button"
                      disabled={isSendingWhatsApp || !whatsAppMessageInput.trim()}
                      onClick={() => void sendOrLogWhatsApp(true)}
                      className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
                    >
                      Log Failed Attempt Anyway
                    </button>
                  </div>
                )}

                {/* WhatsApp Message Input */}
                <form
                  onSubmit={(e) => void handleSendWhatsApp(e)}
                  className="flex flex-wrap items-center gap-2 pt-2"
                >
                  <select
                    value={whatsAppDirection}
                    onChange={(e) => {
                      setWhatsAppDirection(e.target.value as 'firm' | 'client');
                      setWhatsAppError(null);
                    }}
                    className="px-2.5 py-2 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-200"
                  >
                    <option value="firm">Firm Outbound</option>
                    <option value="client">Log Client Reply</option>
                  </select>
                  <input
                    type="text"
                    value={whatsAppMessageInput}
                    onChange={(e) => setWhatsAppMessageInput(e.target.value)}
                    placeholder={`Message ${
                      selectedWhatsAppClient?.name || customWhatsAppName || 'client'
                    } on WhatsApp...`}
                    className="flex-1 min-w-[200px] px-3 py-2 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                  {whatsAppDirection === 'firm' &&
                    !gatewayStatus?.whatsappConfigured &&
                    activeWhatsAppNumber &&
                    whatsAppMessageInput.trim() && (
                      <a
                        href={`https://wa.me/${activeWhatsAppNumber}?text=${encodeURIComponent(
                          whatsAppMessageInput.trim()
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => void sendOrLogWhatsApp(false, true)}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-all shadow-xs flex items-center space-x-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Send in WhatsApp App &amp; Log</span>
                      </a>
                    )}
                  <button
                    type="submit"
                    disabled={isSendingWhatsApp || !whatsAppMessageInput.trim()}
                    className="px-4 py-2 bg-[#10b981] hover:bg-emerald-600 disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition-all shadow-xs flex items-center space-x-1.5"
                  >
                    {isSendingWhatsApp ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {whatsAppDirection === 'firm'
                        ? gatewayStatus?.whatsappConfigured
                          ? 'Send WhatsApp'
                          : 'Save & Log'
                        : 'Log Reply'}
                    </span>
                  </button>
                </form>
              </div>
            ) : activeTab === 'statistics' ? (
              <div className="p-6 space-y-4 flex-1">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    Outbound Correspondence Dispatch Statistics
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Live audit trail of persisted firm correspondence in {tenant.firmName}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
                    <div className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                      Sent Vault Total
                    </div>
                    <div className="text-xl font-bold font-mono text-blue-700 dark:text-blue-300 mt-1">
                      {sentMessages.length} {sentMessages.length === 1 ? 'Email' : 'Emails'}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                    <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                      Externally Delivered
                    </div>
                    <div className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-300 mt-1">
                      {sentMessages.filter((m) => m.deliveryStatus === 'Delivered').length} Delivered
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800">
                    <div className="text-xs text-purple-600 dark:text-purple-400 font-medium">
                      Matter-Linked Emails
                    </div>
                    <div className="text-xl font-bold font-mono text-purple-700 dark:text-purple-300 mt-1">
                      {sentMessages.filter((m) => Boolean(m.matterNumber)).length} Linked
                    </div>
                  </div>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 dark:bg-[#161824] text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Recipient</th>
                        <th className="px-4 py-2.5 font-semibold">Subject</th>
                        <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                        <th className="px-4 py-2.5 font-semibold">Delivery</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {sentMessages.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                            No outbound emails recorded yet. Click Compose + to send correspondence.
                          </td>
                        </tr>
                      ) : (
                        sentMessages.map((msg) => (
                          <tr
                            key={msg.id}
                            onClick={() => {
                              setActiveTab('sent');
                              setSelectedMessageId(msg.id);
                            }}
                            className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                          >
                            <td className="px-4 py-2 text-slate-800 dark:text-slate-200 font-medium">
                              {msg.recipient.email || msg.recipient.name}
                            </td>
                            <td className="px-4 py-2 text-slate-600 dark:text-slate-400">
                              {msg.subject}
                              {msg.matterNumber ? ` (#${msg.matterNumber})` : ''}
                            </td>
                            <td className="px-4 py-2 text-slate-400 font-mono">
                              {msg.timestamp}
                            </td>
                            <td className="px-4 py-2">
                              <span
                                className={`px-2 py-0.5 rounded border font-semibold text-[10px] ${getDeliveryBadgeClasses(
                                  msg.deliveryStatus || 'Archived Only'
                                )}`}
                              >
                                {msg.deliveryStatus || 'Archived Only'}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : currentFolderMessages.length === 0 ? (
              <div className="p-8 text-slate-500 dark:text-slate-400 text-sm font-normal flex flex-col items-start space-y-3">
                <span>
                  {searchQuery.trim()
                    ? `No messages matching "${searchQuery}".`
                    : 'There is no email to display'}
                </span>
                {!searchQuery.trim() && activeTab === 'inbox' && (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => openComposeModal({ mode: 'outbound' })}
                      className="px-3 py-1.5 bg-[#00a3c4] hover:bg-cyan-600 text-white text-xs font-medium rounded transition-colors"
                    >
                      Compose Email
                    </button>
                    <button
                      onClick={() => openComposeModal({ mode: 'inbound' })}
                      className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-medium rounded transition-colors"
                    >
                      Log Incoming Email
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {currentFolderMessages.map((msg) => {
                  const isSelected = selectedMessageIds.has(msg.id);
                  return (
                    <div
                      key={msg.id}
                      onClick={() => {
                        if (msg.folder === 'drafts') {
                          openComposeModal({ mode: 'outbound', draft: msg });
                          return;
                        }
                        setSelectedMessageId(msg.id);
                        if (!msg.isRead) void onMarkAsRead(msg.id);
                      }}
                      className={`flex items-center px-4 py-3 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors ${
                        !msg.isRead ? 'font-semibold bg-cyan-50/20 dark:bg-cyan-950/10' : ''
                      }`}
                    >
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

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          void onToggleStar(msg.id);
                        }}
                        className="p-1 text-slate-300 hover:text-amber-400 mr-3 transition-colors"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            msg.isStarred ? 'text-amber-400 fill-amber-400' : ''
                          }`}
                        />
                      </button>

                      <div className="w-40 sm:w-48 truncate text-slate-800 dark:text-slate-200 pr-2">
                        {msg.folder === 'sent' || msg.folder === 'drafts'
                          ? msg.recipient.name || msg.recipient.email || '(Draft)'
                          : msg.sender.name}
                      </div>

                      <div className="flex-1 truncate text-slate-600 dark:text-slate-400 pr-3">
                        {msg.folder === 'drafts' && (
                          <span className="text-amber-600 dark:text-amber-400 font-semibold mr-1.5">
                            [Draft]
                          </span>
                        )}
                        <span className="text-slate-800 dark:text-slate-200 mr-1.5">
                          {msg.subject}
                        </span>
                        <span className="text-slate-400 dark:text-slate-500 font-normal">
                          - {msg.body.replace(/\n+/g, ' ').substring(0, 60)}
                        </span>
                      </div>

                      {msg.folder === 'sent' && msg.deliveryStatus && (
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold mr-2 whitespace-nowrap ${getDeliveryBadgeClasses(
                            msg.deliveryStatus
                          )}`}
                        >
                          {msg.deliveryStatus}
                        </span>
                      )}

                      {msg.hasAttachments && (
                        <Paperclip className="w-3.5 h-3.5 text-slate-400 mr-3 flex-shrink-0" />
                      )}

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

      {/* Compose / Edit Draft / Log Incoming Email Modal */}
      {showComposeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#14151F] rounded-2xl max-w-2xl w-full border border-slate-200 dark:border-[#262838] shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-[#00a3c4]/10 flex items-center justify-center text-[#00a3c4]">
                  {composeMode === 'inbound' ? (
                    <MailPlus className="w-4 h-4" />
                  ) : (
                    <Mail className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {composeMode === 'inbound'
                      ? 'Log Incoming Correspondence'
                      : editingDraftId
                      ? 'Edit Email Draft'
                      : 'Compose Legal Email'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {composeMode === 'inbound'
                      ? 'Archive received client or opposing-counsel email into firm Inbox'
                      : 'Cloud-synced correspondence linked to client matters'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowComposeModal(false);
                  if (onClearInitialRecipient) onClearInitialRecipient();
                  resetComposeForm();
                }}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSendCompose(e)} className="space-y-3 text-xs">
              {clients.length > 0 && (
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                    Quick-Select CRM Client
                  </label>
                  <select
                    value=""
                    onChange={(e) => {
                      const picked = clients.find((c) => c.id === e.target.value);
                      if (picked) {
                        setComposeRecipientEmail(picked.email);
                        setComposeRecipientName(picked.name);
                      }
                    }}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#00a3c4]"
                  >
                    <option value="">Choose a client from directory (optional)...</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                    {composeMode === 'inbound' ? 'Sender Email *' : 'Recipient Email *'}
                  </label>
                  <input
                    type="email"
                    required
                    value={composeRecipientEmail}
                    onChange={(e) => setComposeRecipientEmail(e.target.value)}
                    placeholder="client@example.com"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#00a3c4]"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                    {composeMode === 'inbound' ? 'Sender Name' : 'Recipient Full Name'}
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
                    placeholder="RE: Hearing Adjournment & Assessment Directions"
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
                        #{m.matterNumber} - {m.title.substring(0, 28)}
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
                    Attachment Reference (SmartDocs Vault or Document Name)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={composeAttachmentName}
                      onChange={(e) => setComposeAttachmentName(e.target.value)}
                      placeholder="e.g. Court_Attendance_Certificate.pdf"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#00a3c4] font-mono text-[11px]"
                    />
                    {vaultDocs.length > 0 && (
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) setComposeAttachmentName(e.target.value);
                        }}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-[#1a1c29] border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#00a3c4] text-[11px]"
                      >
                        <option value="">Attach from File Manager Vault...</option>
                        {vaultDocs.map((d) => (
                          <option key={d.id} value={d.fileName}>
                            {d.fileName}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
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

                {composeMode === 'outbound' &&
                  !gmailState.connected &&
                  !gatewayStatus?.emailConfigured && (
                    <div className="col-span-1 md:col-span-2 p-2.5 rounded-lg bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-sky-900 dark:text-sky-200">
                      <span>
                        No email provider connected yet — connect your Gmail account to deliver
                        externally right now.
                      </span>
                      <button
                        type="button"
                        disabled={isConnectingGmail}
                        onClick={() => void handleConnectGmail()}
                        className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-white text-slate-700 border border-slate-300 rounded-full font-medium hover:bg-slate-50"
                      >
                        <svg className="w-3.5 h-3.5" viewBox="0 0 48 48" aria-hidden="true">
                          <path
                            fill="#EA4335"
                            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                          />
                          <path
                            fill="#4285F4"
                            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                          />
                          <path
                            fill="#34A853"
                            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                          />
                        </svg>
                        <span>{isConnectingGmail ? 'Connecting...' : 'Sign in with Google'}</span>
                      </button>
                    </div>
                  )}

                {composeMode === 'outbound' && (
                  <div className="col-span-1 md:col-span-2 flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="launch-mail-app"
                      checked={launchMailAppOnSend}
                      onChange={(e) => setLaunchMailAppOnSend(e.target.checked)}
                      className="rounded border-slate-300 dark:border-slate-600 text-[#00a3c4] focus:ring-0"
                    />
                    <label
                      htmlFor="launch-mail-app"
                      className="text-slate-600 dark:text-slate-400 select-none cursor-pointer"
                    >
                      Also open in default device Mail app to transmit externally
                    </label>
                  </div>
                )}
              </div>

              {pendingGmailConfirmation && (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 space-y-2.5 text-xs">
                  <div className="font-bold text-amber-900 dark:text-amber-200 flex items-center space-x-1.5">
                    <Mail className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>Confirm Sending Email via Gmail</span>
                  </div>
                  <p className="text-amber-800 dark:text-amber-300 leading-relaxed">
                    Send this real email from{' '}
                    <strong>{gmailState.email || currentUser.email}</strong> to{' '}
                    <strong>{composeRecipientEmail.trim()}</strong> with subject{' '}
                    <strong>&ldquo;{composeSubject.trim()}&rdquo;</strong>?
                  </p>
                  <div className="flex items-center justify-end space-x-2">
                    <button
                      type="button"
                      onClick={() => setPendingGmailConfirmation(false)}
                      className="px-3 py-1.5 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-medium hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isSubmittingCompose}
                      onClick={() => void submitMailboxRecord('sent', false, true)}
                      className="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center space-x-1.5"
                    >
                      {isSubmittingCompose ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>Confirm &amp; Send via Gmail</span>
                    </button>
                  </div>
                </div>
              )}

              {composeError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{composeError}</span>
                  </div>
                  {composeMode === 'outbound' && (
                    <button
                      type="button"
                      disabled={isSubmittingCompose}
                      onClick={() => void submitMailboxRecord('sent', true)}
                      className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
                    >
                      Archive Failed Send
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-400 flex items-center space-x-1 font-mono">
                  <span>{composeMode === 'inbound' ? 'Logged by:' : 'Sender:'}</span>
                  <span className="text-[#00a3c4] font-semibold">{currentUser.name}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowComposeModal(false);
                      if (onClearInitialRecipient) onClearInitialRecipient();
                      resetComposeForm();
                    }}
                    className="px-3.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded font-medium"
                  >
                    Cancel
                  </button>
                  {composeMode === 'outbound' && (
                    <button
                      type="button"
                      disabled={isSubmittingCompose}
                      onClick={() => void submitMailboxRecord('drafts')}
                      className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-medium rounded shadow-xs transition-all"
                    >
                      Save Draft
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={isSubmittingCompose}
                    className="px-4 py-1.5 bg-[#ef4444] hover:bg-red-600 disabled:opacity-50 text-white font-medium rounded shadow-xs flex items-center space-x-1.5 transition-all"
                  >
                    {isSubmittingCompose ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>{composeMode === 'inbound' ? 'Save to Inbox' : 'Send Email'}</span>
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
