import React, { useState, useEffect } from 'react';
import {
  Users,
  Mail,
  UserPlus,
  ShieldCheck,
  Building2,
  CheckCircle2,
  X,
  Layers,
  Sparkles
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

  // Badge Counts
  const unreadInboxCount = mailboxMessages.filter((m) => m.folder === 'inbox' && !m.isRead).length;
  const activeLeadsCount = leads.filter((l) => l.status !== 'Retained' && l.status !== 'Disqualified').length;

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

      {/* Top Banner & Title */}
      <div className="p-6 rounded-3xl bg-[#14151F] border border-[#262838] relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-950/80 text-cyan-400 border border-cyan-800/80 text-[10px] font-mono font-bold tracking-wider">
                CRM PRACTICE ENGINE
              </span>
              <span className="text-slate-400 text-xs">•</span>
              <span className="text-slate-400 text-xs font-mono">{tenant.firmName}</span>
            </div>
            <h2 className="text-xl font-bold text-white mt-1 font-sans">
              Legal CRM & Client Relationship Suite
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 max-w-2xl">
              Unified management for Client Directories, Encrypted Matter Mailboxes, and Lead Intake Pipelines.
            </p>
          </div>

          <div className="flex items-center space-x-2 font-mono text-xs text-slate-400">
            <div className="px-3 py-1.5 rounded-xl bg-[#1a1c29] border border-[#262838] flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>RLS TENANT SECURED</span>
            </div>
          </div>
        </div>

        {/* The 4 Sub-Tabs: Client, Leads, Mailbox, Campaigns */}
        <div className="mt-4 pt-4 border-t border-[#262838] flex flex-wrap items-center gap-2">
          {/* 1. Client */}
          <button
            onClick={() => handleTabChange('clients')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'clients'
                ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                : 'text-slate-300 hover:text-white hover:bg-[#202230]'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Client</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                activeSubTab === 'clients'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#202230] text-slate-400'
              }`}
            >
              {clients.length}
            </span>
          </button>

          {/* 2. Leads */}
          <button
            onClick={() => handleTabChange('leads')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'leads'
                ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                : 'text-slate-300 hover:text-white hover:bg-[#202230]'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Leads</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                activeSubTab === 'leads'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#202230] text-slate-400'
              }`}
            >
              {activeLeadsCount}
            </span>
          </button>

          {/* 3. Mailbox */}
          <button
            onClick={() => handleTabChange('mailbox')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'mailbox'
                ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                : 'text-slate-300 hover:text-white hover:bg-[#202230]'
            }`}
          >
            <Mail className="w-4 h-4" />
            <span>Mailbox</span>
            {unreadInboxCount > 0 && (
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                  activeSubTab === 'mailbox'
                    ? 'bg-rose-500 text-white'
                    : 'bg-rose-600/80 text-white'
                }`}
              >
                {unreadInboxCount}
              </span>
            )}
          </button>
        </div>
      </div>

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
