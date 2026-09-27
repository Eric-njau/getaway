import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  Tenant,
  Matter,
  User as AppUser,
  CRMSubTab,
  CRMClient,
  CRMMailboxMessage,
  CRMLead,
} from '../../types';
import {
  MOCK_CRM_CLIENTS,
  MOCK_CRM_MAILBOX,
  MOCK_CRM_LEADS,
} from '../../data/mockCRMData';
import { ClientsView } from './ClientsView';
import { MailboxView } from './MailboxView';
import { LeadsView } from './LeadsView';

export interface CRMSuiteProps {
  tenant: Tenant;
  currentUser: AppUser;
  matters: Matter[];
  initialSubTab?: CRMSubTab;
  onSubTabChange?: (tab: CRMSubTab) => void;
}

export const CRMSuite: React.FC<CRMSuiteProps> = ({
  tenant,
  currentUser,
  matters,
  initialSubTab = 'clients',
  onSubTabChange,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<CRMSubTab>(initialSubTab);

  // CRM State collections
  const [clients, setClients] = useState<CRMClient[]>(MOCK_CRM_CLIENTS);
  const [mailboxMessages, setMailboxMessages] = useState<CRMMailboxMessage[]>(MOCK_CRM_MAILBOX);
  const [leads, setLeads] = useState<CRMLead[]>(MOCK_CRM_LEADS);

  // Cross-module state (e.g. from Client to Mailbox)
  const [initialComposeRecipient, setInitialComposeRecipient] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleTabChange = (tab: CRMSubTab) => {
    setActiveSubTab(tab);
    if (onSubTabChange) onSubTabChange(tab);
  };

  // Client Handlers
  const handleAddClient = (newClient: CRMClient) => {
    setClients((prev) => [newClient, ...prev]);
    showToast(`Client "${newClient.name}" added to practice registry.`);
  };

  const handleUpdateClient = (updatedClient: CRMClient) => {
    setClients((prev) => prev.map((c) => (c.id === updatedClient.id ? updatedClient : c)));
    showToast(`Client dossier for "${updatedClient.name}" updated.`);
  };

  const handleDeleteClient = (clientId: string) => {
    setClients((prev) => prev.filter((c) => c.id !== clientId));
    showToast('Client record deleted.');
  };

  const handleBulkDeleteClients = (clientIds: string[]) => {
    const set = new Set(clientIds);
    setClients((prev) => prev.filter((c) => !set.has(c.id)));
    showToast(`${clientIds.length} client records deleted.`);
  };

  // Mailbox Handlers
  const handleSendMessage = (newMsg: CRMMailboxMessage) => {
    setMailboxMessages((prev) => [newMsg, ...prev]);
    showToast(`Privileged email dispatched to ${newMsg.recipient.name}.`);
  };

  const handleToggleStarMessage = (messageId: string) => {
    setMailboxMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, isStarred: !m.isStarred } : m))
    );
  };

  const handleMarkAsRead = (messageId: string) => {
    setMailboxMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m))
    );
  };

  const handleDeleteMessage = (messageId: string) => {
    setMailboxMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, folder: 'trash' } : m))
    );
    showToast('Message moved to Trash folder.');
  };

  // Compose Email to Client Shortcut
  const handleComposeToClient = (clientEmail: string, clientName: string) => {
    setInitialComposeRecipient(clientEmail);
    handleTabChange('mailbox');
  };

  // Lead Handlers
  const handleAddLead = (newLead: CRMLead) => {
    setLeads((prev) => [newLead, ...prev]);
    showToast(`New intake lead "${newLead.title || newLead.name}" added to pipeline.`);
  };

  const handleUpdateLead = (updatedLead: CRMLead) => {
    setLeads((prev) => prev.map((l) => (l.id === updatedLead.id ? updatedLead : l)));
    showToast(`Lead "${updatedLead.title || updatedLead.name}" updated.`);
  };

  const handleDeleteLead = (leadId: string) => {
    setLeads((prev) => prev.filter((l) => l.id !== leadId));
    showToast('Lead record removed.');
  };

  const handleBulkDeleteLeads = (leadIds: string[]) => {
    const set = new Set(leadIds);
    setLeads((prev) => prev.filter((l) => !set.has(l.id)));
    showToast(`${leadIds.length} lead records deleted.`);
  };

  // Convert Lead to Active Client
  const handleConvertLeadToClient = (lead: CRMLead) => {
    // Check if already in clients
    const alreadyExists = clients.some(
      (c) => c.email.toLowerCase() === lead.email.toLowerCase() || c.name.toLowerCase() === lead.name.toLowerCase()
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

    setClients((prev) => [newClient, ...prev]);
    setLeads((prev) =>
      prev.map((l) => (l.id === lead.id ? { ...l, status: 'Retained' } : l))
    );

    showToast(`🎉 Converted "${lead.name}" to an Active Client in practice registry!`);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 flex items-center space-x-2 bg-emerald-500 text-white px-4 py-3 rounded-2xl shadow-xl border border-emerald-400 text-xs font-semibold animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toastMessage}</span>
          <button onClick={() => setToastMessage(null)} className="ml-2 text-white/80 hover:text-white">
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
          onComposeEmailToClient={handleComposeToClient}
        />
      )}

      {activeSubTab === 'mailbox' && (
        <MailboxView
          messages={mailboxMessages}
          onSendMessage={handleSendMessage}
          onToggleStar={handleToggleStarMessage}
          onMarkAsRead={handleMarkAsRead}
          onDeleteMessage={handleDeleteMessage}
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
