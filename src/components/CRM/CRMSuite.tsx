import React, { useState, useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  Tenant,
  Matter,
  User as AppUser,
  CRMSubTab,
  CRMClient,
  CRMMailboxMessage,
  CRMWhatsAppMessage,
  CRMLead,
  SmartDocFile,
} from '../../types';
import {
  MOCK_CRM_CLIENTS,
  MOCK_CRM_MAILBOX,
  MOCK_CRM_LEADS,
} from '../../data/mockCRMData';
import { ClientsView } from './ClientsView';
import { MailboxView } from './MailboxView';
import { LeadsView } from './LeadsView';
import {
  subscribeTenantRecords,
  saveTenantRecord,
  deleteTenantRecord,
} from '../../services/firestoreTenantService';

export interface CRMSuiteProps {
  tenant: Tenant;
  currentUser: AppUser;
  matters: Matter[];
  initialSubTab?: CRMSubTab;
  onSubTabChange?: (tab: CRMSubTab) => void;
  isCloudMode?: boolean;
  ownerUid?: string;
  isPlatformOwner?: boolean;
}

export const CRMSuite: React.FC<CRMSuiteProps> = ({
  tenant,
  currentUser,
  matters,
  initialSubTab = 'clients',
  onSubTabChange,
  isCloudMode = false,
  ownerUid,
  isPlatformOwner = false,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<CRMSubTab>(initialSubTab);

  // CRM State collections (isolated per tenant in Cloud Mode)
  const [clients, setClients] = useState<CRMClient[]>(isCloudMode ? [] : MOCK_CRM_CLIENTS);
  const [mailboxMessages, setMailboxMessages] = useState<CRMMailboxMessage[]>(
    isCloudMode ? [] : MOCK_CRM_MAILBOX
  );
  const [whatsAppMessages, setWhatsAppMessages] = useState<CRMWhatsAppMessage[]>([]);
  const [leads, setLeads] = useState<CRMLead[]>(isCloudMode ? [] : MOCK_CRM_LEADS);
  const [vaultDocs, setVaultDocs] = useState<SmartDocFile[]>([]);

  const isClientRole = currentUser.role === 'Client';

  useEffect(() => {
    if (!isCloudMode || isClientRole) {
      setClients(isClientRole ? [] : MOCK_CRM_CLIENTS);
      setMailboxMessages(isClientRole ? [] : MOCK_CRM_MAILBOX);
      setWhatsAppMessages([]);
      setLeads(isClientRole ? [] : MOCK_CRM_LEADS);
      setVaultDocs([]);
      return;
    }

    const scope = {
      role: currentUser.role,
      uid: ownerUid,
      email: currentUser.email,
      isPlatformOwner,
    };

    const unsubClients = subscribeTenantRecords<CRMClient>(
      tenant.id,
      'crmClient',
      setClients,
      scope
    );
    const unsubLeads = subscribeTenantRecords<CRMLead>(
      tenant.id,
      'crmLead',
      setLeads,
      scope
    );
    const unsubMailbox = subscribeTenantRecords<CRMMailboxMessage>(
      tenant.id,
      'crmMailbox',
      (items) => {
        const sorted = [...items].sort((a, b) =>
          (b.timestamp || '').localeCompare(a.timestamp || '')
        );
        setMailboxMessages(sorted);
      },
      scope
    );
    const unsubWhatsApp = subscribeTenantRecords<CRMWhatsAppMessage>(
      tenant.id,
      'crmWhatsapp',
      (items) => {
        const sorted = [...items].sort((a, b) =>
          (a.createdAt || '').localeCompare(b.createdAt || '')
        );
        setWhatsAppMessages(sorted);
      },
      scope
    );
    const unsubDocs = subscribeTenantRecords<SmartDocFile>(
      tenant.id,
      'smartDoc',
      (items) => {
        setVaultDocs(items.filter((d) => d.itemType !== 'folder' && d.fileType !== 'folder'));
      },
      scope
    );

    return () => {
      unsubClients();
      unsubLeads();
      unsubMailbox();
      unsubWhatsApp();
      unsubDocs();
    };
  }, [
    isCloudMode,
    isClientRole,
    tenant.id,
    currentUser.role,
    currentUser.email,
    ownerUid,
    isPlatformOwner,
  ]);

  // Cross-module state (e.g. from Client to Mailbox)
  const [initialComposeRecipient, setInitialComposeRecipient] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastVariant, setToastVariant] = useState<'success' | 'error'>('success');

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  if (isClientRole) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
        <p className="text-sm font-bold text-slate-900">Access Restricted</p>
        <p className="text-xs text-slate-500">
          Firm CRM records are restricted to firm attorneys and staff.
        </p>
      </div>
    );
  }

  const showToast = (msg: string, variant: 'success' | 'error' = 'success') => {
    setToastVariant(variant);
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleTabChange = (tab: CRMSubTab) => {
    setActiveSubTab(tab);
    if (onSubTabChange) onSubTabChange(tab);
  };

  // Client Handlers
  const handleAddClient = (newClient: CRMClient) => {
    const scoped = { ...newClient, tenantId: tenant.id };
    setClients((prev) => [scoped, ...prev]);
    if (isCloudMode && ownerUid) {
      void saveTenantRecord(tenant.id, ownerUid, 'crmClient', scoped);
    }
    showToast(`Client "${scoped.name}" added to practice registry.`);
  };

  const handleUpdateClient = (updatedClient: CRMClient) => {
    const scoped = { ...updatedClient, tenantId: tenant.id };
    setClients((prev) => prev.map((c) => (c.id === scoped.id ? scoped : c)));
    if (isCloudMode && ownerUid) {
      void saveTenantRecord(tenant.id, ownerUid, 'crmClient', scoped);
    }
    showToast(`Client dossier for "${scoped.name}" updated.`);
  };

  const handleDeleteClient = (clientId: string) => {
    setClients((prev) => prev.filter((c) => c.id !== clientId));
    if (isCloudMode) {
      void deleteTenantRecord(tenant.id, clientId);
    }
    showToast('Client record deleted.');
  };

  const handleBulkDeleteClients = (clientIds: string[]) => {
    const set = new Set(clientIds);
    setClients((prev) => prev.filter((c) => !set.has(c.id)));
    if (isCloudMode) {
      clientIds.forEach((cid) => void deleteTenantRecord(tenant.id, cid));
    }
    showToast(`${clientIds.length} client records deleted.`);
  };

  // Mailbox Handlers (Firestore-backed across devices)
  const handleSaveMailboxMessage = async (newMsg: CRMMailboxMessage): Promise<void> => {
    const scoped: CRMMailboxMessage = {
      ...newMsg,
      tenantId: tenant.id,
    };

    if (isCloudMode && ownerUid) {
      try {
        await saveTenantRecord(tenant.id, ownerUid, 'crmMailbox', scoped, scoped.clientEmail);
        setMailboxMessages((prev) => [scoped, ...prev.filter((m) => m.id !== scoped.id)]);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to sync mailbox message.';
        showToast(message, 'error');
        throw new Error(message);
      }
    } else {
      setMailboxMessages((prev) => [scoped, ...prev.filter((m) => m.id !== scoped.id)]);
    }

    if (scoped.folder === 'drafts') {
      showToast('Draft saved to Cloud Mailbox.');
    } else if (scoped.folder === 'inbox') {
      showToast(`Incoming correspondence logged from ${scoped.sender.name}.`);
    } else if (scoped.deliveryStatus === 'Delivered') {
      showToast(
        `Email delivered to ${scoped.recipient.email || scoped.recipient.name}${
          scoped.deliveryProvider ? ` via ${scoped.deliveryProvider}` : ''
        }.`
      );
    } else if (scoped.deliveryStatus === 'Failed') {
      showToast(
        scoped.deliveryError || `External email delivery to ${scoped.recipient.email} failed.`,
        'error'
      );
    } else if (scoped.deliveryStatus === 'Archived Only') {
      showToast(
        `Saved to Sent archive only — configure an email API key in Secrets for live external delivery.`,
        'error'
      );
    } else {
      showToast(`Correspondence saved for ${scoped.recipient.name}.`);
    }
  };

  const handleToggleStarMessage = async (messageId: string): Promise<void> => {
    const target = mailboxMessages.find((m) => m.id === messageId);
    if (!target) return;
    const updated: CRMMailboxMessage = { ...target, isStarred: !target.isStarred };
    setMailboxMessages((prev) => prev.map((m) => (m.id === messageId ? updated : m)));
    if (isCloudMode && ownerUid) {
      try {
        await saveTenantRecord(tenant.id, ownerUid, 'crmMailbox', updated, updated.clientEmail);
      } catch (err) {
        setMailboxMessages((prev) => prev.map((m) => (m.id === messageId ? target : m)));
        showToast(
          err instanceof Error ? err.message : 'Could not update star status.',
          'error'
        );
      }
    }
  };

  const handleMarkAsRead = async (messageId: string): Promise<void> => {
    const target = mailboxMessages.find((m) => m.id === messageId);
    if (!target || target.isRead) return;
    const updated: CRMMailboxMessage = { ...target, isRead: true };
    setMailboxMessages((prev) => prev.map((m) => (m.id === messageId ? updated : m)));
    if (isCloudMode && ownerUid) {
      try {
        await saveTenantRecord(tenant.id, ownerUid, 'crmMailbox', updated, updated.clientEmail);
      } catch {
        // Ignore silent read sync retry
      }
    }
  };

  const handleDeleteMessages = async (messageIds: string[]): Promise<void> => {
    if (messageIds.length === 0) return;
    const idSet = new Set(messageIds);
    const targets = mailboxMessages.filter((m) => idSet.has(m.id));
    const toPermanentDelete = targets.filter((m) => m.folder === 'trash');
    const toTrash = targets.filter((m) => m.folder !== 'trash');

    const trashedUpdates: CRMMailboxMessage[] = toTrash.map((m) => ({
      ...m,
      previousFolder:
        m.folder === 'inbox' || m.folder === 'sent' || m.folder === 'drafts'
          ? m.folder
          : 'inbox',
      folder: 'trash',
    }));

    if (isCloudMode && ownerUid) {
      try {
        await Promise.all([
          ...trashedUpdates.map((item) =>
            saveTenantRecord(tenant.id, ownerUid, 'crmMailbox', item, item.clientEmail)
          ),
          ...toPermanentDelete.map((item) => deleteTenantRecord(tenant.id, item.id)),
        ]);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Could not delete selected messages.';
        showToast(message, 'error');
        throw new Error(message);
      }
    }

    const permIds = new Set(toPermanentDelete.map((m) => m.id));
    const trashMap = new Map(trashedUpdates.map((m) => [m.id, m]));
    setMailboxMessages((prev) =>
      prev
        .filter((m) => !permIds.has(m.id))
        .map((m) => trashMap.get(m.id) || m)
    );

    if (toPermanentDelete.length > 0 && toTrash.length === 0) {
      showToast(
        `Permanently deleted ${toPermanentDelete.length} message${toPermanentDelete.length > 1 ? 's' : ''}.`
      );
    } else {
      showToast(
        `Moved ${toTrash.length} message${toTrash.length > 1 ? 's' : ''} to Trash.`
      );
    }
  };

  const handleRestoreMessages = async (messageIds: string[]): Promise<void> => {
    if (messageIds.length === 0) return;
    const idSet = new Set(messageIds);
    const updates: CRMMailboxMessage[] = mailboxMessages
      .filter((m) => idSet.has(m.id) && m.folder === 'trash')
      .map((m) => ({
        ...m,
        folder: m.previousFolder || 'inbox',
        previousFolder: undefined,
      }));

    if (updates.length === 0) return;

    if (isCloudMode && ownerUid) {
      try {
        await Promise.all(
          updates.map((item) =>
            saveTenantRecord(tenant.id, ownerUid, 'crmMailbox', item, item.clientEmail)
          )
        );
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Could not restore messages from Trash.',
          'error'
        );
        return;
      }
    }

    const map = new Map(updates.map((u) => [u.id, u]));
    setMailboxMessages((prev) => prev.map((m) => map.get(m.id) || m));
    showToast(`Restored ${updates.length} message${updates.length > 1 ? 's' : ''} from Trash.`);
  };

  const handleSendWhatsAppMessage = async (newWa: CRMWhatsAppMessage): Promise<void> => {
    const scoped: CRMWhatsAppMessage = {
      ...newWa,
      tenantId: tenant.id,
    };

    if (isCloudMode && ownerUid) {
      try {
        await saveTenantRecord(tenant.id, ownerUid, 'crmWhatsapp', scoped);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to save WhatsApp correspondence log.';
        showToast(message, 'error');
        throw new Error(message);
      }
    }

    setWhatsAppMessages((prev) => [...prev, scoped]);
    if (scoped.sender !== 'firm') {
      showToast(`Client WhatsApp reply logged for ${scoped.clientName}.`);
    } else if (scoped.deliveryStatus === 'Delivered') {
      showToast(
        `WhatsApp message delivered to ${scoped.clientPhone}${
          scoped.deliveryProvider ? ` via ${scoped.deliveryProvider}` : ''
        }.`
      );
    } else if (scoped.deliveryStatus === 'Sent') {
      showToast(`Opened in WhatsApp App & logged for ${scoped.clientName}.`);
    } else if (scoped.deliveryStatus === 'Failed') {
      showToast(
        scoped.deliveryError || `WhatsApp delivery to ${scoped.clientPhone} failed.`,
        'error'
      );
    } else {
      showToast(
        `WhatsApp message logged only — use "Send in WhatsApp App & Log" or configure Meta/Twilio Secrets.`,
        'error'
      );
    }
  };

  // Compose Email to Client Shortcut
  const handleComposeToClient = (clientEmail: string) => {
    setInitialComposeRecipient(clientEmail);
    handleTabChange('mailbox');
  };

  // Lead Handlers
  const handleAddLead = (newLead: CRMLead) => {
    const scoped = { ...newLead, tenantId: tenant.id };
    setLeads((prev) => [scoped, ...prev]);
    if (isCloudMode && ownerUid) {
      void saveTenantRecord(tenant.id, ownerUid, 'crmLead', scoped);
    }
    showToast(`New intake lead "${scoped.title || scoped.name}" added to pipeline.`);
  };

  const handleUpdateLead = (updatedLead: CRMLead) => {
    const scoped = { ...updatedLead, tenantId: tenant.id };
    setLeads((prev) => prev.map((l) => (l.id === scoped.id ? scoped : l)));
    if (isCloudMode && ownerUid) {
      void saveTenantRecord(tenant.id, ownerUid, 'crmLead', scoped);
    }
    showToast(`Lead "${scoped.title || scoped.name}" updated.`);
  };

  const handleDeleteLead = (leadId: string) => {
    setLeads((prev) => prev.filter((l) => l.id !== leadId));
    if (isCloudMode) {
      void deleteTenantRecord(tenant.id, leadId);
    }
    showToast('Lead record removed.');
  };

  const handleBulkDeleteLeads = (leadIds: string[]) => {
    const set = new Set(leadIds);
    setLeads((prev) => prev.filter((l) => !set.has(l.id)));
    if (isCloudMode) {
      leadIds.forEach((lid) => void deleteTenantRecord(tenant.id, lid));
    }
    showToast(`${leadIds.length} lead records deleted.`);
  };

  // Convert Lead to Active Client
  const handleConvertLeadToClient = (lead: CRMLead) => {
    const alreadyExists = clients.some(
      (c) =>
        c.email.toLowerCase() === lead.email.toLowerCase() ||
        c.name.toLowerCase() === lead.name.toLowerCase()
    );

    if (alreadyExists) {
      showToast(`Client "${lead.name}" is already registered in directory.`);
      return;
    }

    const newClient: CRMClient = {
      id: `cli_${Date.now()}`,
      tenantId: tenant.id,
      name: lead.company ? `${lead.name} (${lead.company})` : lead.name,
      entityType: lead.company ? 'Corporate' : 'Individual',
      email: lead.email,
      phone: lead.phone,
      address: 'Nairobi, Kenya',
      taxId: `P0${Math.floor(10000000 + Math.random() * 90000000)}X`,
      category: 'Corporate',
      status: 'Active',
      kycStatus: 'Verified',
      assignedPartner: lead.assignedTo,
      portalAccess: true,
      totalMatters: 1,
      trustBalance: (lead.estimatedValue || 0) > 1000000 ? 500000 : 250000,
      totalBilled: 0,
      outstandingBalance: 0,
      joinedDate: new Date().toISOString().split('T')[0],
      notes: `Converted from lead intake. Practice Area: ${lead.practiceArea}. ${lead.notes}`,
    };

    const updatedLead = { ...lead, status: 'Retained' };
    setClients((prev) => [newClient, ...prev]);
    setLeads((prev) => prev.map((l) => (l.id === lead.id ? updatedLead : l)));
    if (isCloudMode && ownerUid) {
      void saveTenantRecord(tenant.id, ownerUid, 'crmClient', newClient);
      void saveTenantRecord(tenant.id, ownerUid, 'crmLead', updatedLead);
    }

    showToast(`Converted "${lead.name}" to an Active Client in practice registry!`);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center space-x-2 text-white px-4 py-3 rounded-2xl shadow-xl border text-xs font-semibold animate-in fade-in slide-in-from-top-4 ${
            toastVariant === 'error'
              ? 'bg-rose-600 border-rose-400'
              : 'bg-emerald-500 border-emerald-400'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="ml-2 text-white/80 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Render Active CRM Sub-View */}
      {activeSubTab === 'clients' && (
        <ClientsView
          clients={clients}
          onAddClient={handleAddClient}
          onUpdateClient={handleUpdateClient}
          onDeleteClient={handleDeleteClient}
          onBulkDeleteClients={handleBulkDeleteClients}
          tenant={tenant}
          currentUser={currentUser}
          matters={matters}
          onComposeEmailToClient={(email) => handleComposeToClient(email)}
        />
      )}

      {activeSubTab === 'mailbox' && (
        <MailboxView
          messages={mailboxMessages}
          whatsAppMessages={whatsAppMessages}
          vaultDocs={vaultDocs}
          isCloudMode={isCloudMode}
          onSendMessage={handleSaveMailboxMessage}
          onToggleStar={handleToggleStarMessage}
          onMarkAsRead={handleMarkAsRead}
          onDeleteMessage={(id) => handleDeleteMessages([id])}
          onBulkDeleteMessages={handleDeleteMessages}
          onRestoreMessages={handleRestoreMessages}
          onSendWhatsAppMessage={handleSendWhatsAppMessage}
          tenant={tenant}
          currentUser={currentUser}
          matters={matters}
          clients={clients}
          initialComposeRecipient={initialComposeRecipient}
          onClearInitialRecipient={() => setInitialComposeRecipient(null)}
        />
      )}

      {activeSubTab === 'leads' && (
        <LeadsView
          leads={leads}
          onAddLead={handleAddLead}
          onUpdateLead={handleUpdateLead}
          onDeleteLead={handleDeleteLead}
          onBulkDeleteLeads={handleBulkDeleteLeads}
          onConvertLeadToClient={handleConvertLeadToClient}
          tenant={tenant}
          currentUser={currentUser}
          matters={matters}
        />
      )}
    </div>
  );
};

export default CRMSuite;
