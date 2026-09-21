import React, { useState, useEffect } from 'react';
import { MOCK_TENANTS, MOCK_USERS } from './data/mockTenants';
import { MOCK_MATTERS } from './data/mockMatters';
import { MOCK_TRUST_TRANSACTIONS } from './data/mockLedgers';
import { MOCK_TIME_ENTRIES } from './data/mockTimeEntries';
import { Tenant, User, Matter, TrustTransaction, TimeEntry } from './types';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { TenantAuthView } from './components/TenantAuthView';
import { DashboardOverview } from './components/DashboardOverview';
import { MatterManagement } from './components/MatterManagement';
import { CaseManagementSuite, CaseManagementTab } from './components/CaseManagementSuite';
import { ConflictSearchEngine } from './components/ConflictSearchEngine';
import { TimeAndBilling } from './components/TimeAndBilling';
import { IOLTATrustAccounting } from './components/IOLTATrustAccounting';
import { FinanceSuite } from './components/Finance/FinanceSuite';
import { DocumentAssembly } from './components/DocumentAssembly';
import { CRMSuite } from './components/CRMSuite';
import { FirmBrandingSettings } from './components/FirmBrandingSettings';
import { CodeAndSchemaViewer } from './components/CodeAndSchemaViewer';
import { ScalingEngineView } from './components/ScalingEngineView';
import { ZeroTouchOnboardingModal } from './components/ZeroTouchOnboardingModal';
import { NewMatterModal } from './components/NewMatterModal';
import { IOLTAEngine } from './services/ioltaEngine';
import { Printer, X } from 'lucide-react';

export default function App() {
  // Master State (Initial: Geo-Masters Surveyors)
  const [tenants, setTenants] = useState<Tenant[]>(MOCK_TENANTS);
  const [currentTenant, setCurrentTenant] = useState<Tenant>(MOCK_TENANTS[0]);

  // Current Users for the Active Tenant
  const tenantUsers = MOCK_USERS[currentTenant.id] || MOCK_USERS['ten_geomasters_kenya'] || [];
  const [currentUser, setCurrentUser] = useState<User>(tenantUsers[0]);

  // Matters for active tenant (simulating RLS filtering: tenant_id = app.current_tenant_id)
  const [allMatters, setAllMatters] = useState<Matter[]>(MOCK_MATTERS);
  const currentTenantMatters = allMatters.filter((m) => m.tenantId === currentTenant.id);
  const [selectedMatter, setSelectedMatter] = useState<Matter | null>(currentTenantMatters[0] || null);

  // Ledgers for active tenant
  const [allTransactions, setAllTransactions] = useState<TrustTransaction[]>(MOCK_TRUST_TRANSACTIONS);
  const currentTenantTransactions = allTransactions.filter((tx) => tx.tenantId === currentTenant.id);

  // Time entries for active tenant
  const [allTimeEntries, setAllTimeEntries] = useState<TimeEntry[]>(MOCK_TIME_ENTRIES);
  const currentTenantTimeEntries = allTimeEntries.filter((te) => te.tenantId === currentTenant.id);

  // Active View Tab (matches Screenshot 388)
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [isAuthView, setIsAuthView] = useState<boolean>(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);

  // Modals
  const [showNewMatterModal, setShowNewMatterModal] = useState<boolean>(false);
  const [showMasterRecordModal, setShowMasterRecordModal] = useState<boolean>(false);
  const [showOnboardingModal, setShowOnboardingModal] = useState<boolean>(false);

  // Apply dynamic CSS variables whenever tenant changes
  useEffect(() => {
    document.documentElement.style.setProperty(
      '--tenant-primary-color',
      currentTenant.branding.primaryColor
    );
    document.documentElement.style.setProperty(
      '--tenant-accent-color',
      currentTenant.branding.accentColor
    );
    document.documentElement.style.setProperty(
      '--tenant-secondary-color',
      currentTenant.branding.secondaryColor
    );
  }, [currentTenant]);

  // Switch Tenant
  const handleSelectTenant = (tenant: Tenant) => {
    setCurrentTenant(tenant);
    const newUsers = MOCK_USERS[tenant.id] || [];
    if (newUsers.length > 0) {
      setCurrentUser(newUsers[0]);
    }
    const tenantFirstMatter = allMatters.find((m) => m.tenantId === tenant.id) || null;
    setSelectedMatter(tenantFirstMatter);
  };

  // Add Time Entry Handler
  const handleAddTimeEntry = (newEntry: TimeEntry) => {
    setAllTimeEntries((prev) => [newEntry, ...prev]);

    // Update WIP for target matter
    setAllMatters((prev) =>
      prev.map((m) =>
        m.id === newEntry.matterId ? { ...m, unbilledWIP: m.unbilledWIP + newEntry.amount } : m
      )
    );
  };

  // Process Double-Entry Trust Transaction
  const handleProcessTrustTransaction = (
    matter: Matter,
    amount: number,
    type: TrustTransaction['type'],
    description: string,
    refNumber: string
  ) => {
    const result = IOLTAEngine.processTransaction(
      matter,
      amount,
      type,
      description,
      `${currentUser.name} (${currentUser.role})`,
      refNumber
    );

    setAllTransactions((prev) => [result.transaction, ...prev]);

    // Update matter balances
    setAllMatters((prev) =>
      prev.map((m) =>
        m.id === matter.id
          ? {
              ...m,
              trustBalance: result.newTrustBalance,
              operatingBalance: result.newOperatingBalance,
            }
          : m
      )
    );
  };

  // Partner Conflict Clearance Handler
  const handleClearConflict = (matterId: string, partnerNotes?: string) => {
    setAllMatters((prev) =>
      prev.map((m) =>
        m.id === matterId
          ? {
              ...m,
              status: 'Active',
              conflictStatus: 'Cleared',
              conflictClearedBy: `${currentUser.name} (${currentUser.role})`,
              conflictClearedAt: new Date().toISOString(),
            }
          : m
      )
    );
  };

  // New Matter Creation Handler
  const handleSaveMatter = (newMatter: Matter) => {
    setAllMatters((prev) => [newMatter, ...prev]);
    setSelectedMatter(newMatter);
    if (newMatter.trustBalance > 0) {
      // Record initial trust deposit
      const initialTx: TrustTransaction = {
        id: `tx_${Date.now()}`,
        tenantId: currentTenant.id,
        matterId: newMatter.id,
        matterNumber: newMatter.matterNumber,
        clientName: newMatter.clientName,
        date: new Date().toISOString(),
        amount: newMatter.trustBalance,
        type: 'TRUST_DEPOSIT',
        debitAccount: 'IOLTA_TRUST_BANK',
        creditAccount: 'CLIENT_TRUST_LIABILITY',
        description: 'Initial Retainer Deposit per Engagement Agreement',
        referenceNumber: `WIRE-INIT-${Math.floor(100000 + Math.random() * 900000)}`,
        authorizedBy: `${currentUser.name} (${currentUser.role})`,
      };
      setAllTransactions((prev) => [initialTx, ...prev]);
    }
  };

  // Update Tenant Branding & Settings Handler
  const handleUpdateTenant = (updatedTenant: Tenant) => {
    setCurrentTenant(updatedTenant);
    setTenants((prev) => prev.map((t) => (t.id === updatedTenant.id ? updatedTenant : t)));
  };

  // Zero-Touch Tenant Provisioned Handler
  const handleTenantProvisioned = (
    newTenant: Tenant,
    adminUser: User,
    initialMatter: Matter,
    initialTransaction: TrustTransaction
  ) => {
    setTenants((prev) => [newTenant, ...prev]);
    setAllMatters((prev) => [initialMatter, ...prev]);
    setAllTransactions((prev) => [initialTransaction, ...prev]);
    handleSelectTenant(newTenant);
    setCurrentUser(adminUser);
    setCurrentTab('scaling');
  };

  // If user requests authentication screen (Screenshot 387)
  if (isAuthView) {
    return (
      <TenantAuthView
        tenant={currentTenant}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          setIsAuthView(false);
        }}
        onSelectOtherTenant={(slug) => {
          const t = tenants.find((item) => item.slug === slug);
          if (t) handleSelectTenant(t);
        }}
        availableTenants={tenants}
      />
    );
  }

  // Primary Application Workspace (Screenshot 389)
  return (
    <div className="flex h-screen overflow-hidden bg-[#F0F2F5] font-sans text-slate-900 selection:bg-blue-100 selection:text-blue-900">
      {/* Dark Cobalt Left Sidebar (Screenshot 389) */}
      <Sidebar
        currentTenant={currentTenant}
        currentUser={currentUser}
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        onToggleAuthView={() => setIsAuthView(true)}
        tenants={tenants}
        onSelectTenant={handleSelectTenant}
        onOpenOnboardingModal={() => setShowOnboardingModal(true)}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />

      {/* Main Content Pane (Screenshot 389) */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#F0F2F5]">
        {/* Top Header Bar matching Screenshot 389 */}
        <TopHeader
          currentTenant={currentTenant}
          currentUser={currentUser}
          tenants={tenants}
          onSelectTenant={handleSelectTenant}
          onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          onOpenNewMatter={() => setShowNewMatterModal(true)}
          onToggleAuthView={() => setIsAuthView(true)}
          onOpenSearch={() => setCurrentTab('matters')}
        />

        {/* Scrollable Work Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto">
          {currentTab === 'dashboard' && (
            <DashboardOverview
              tenant={currentTenant}
              currentUser={currentUser}
              matters={currentTenantMatters}
              transactions={currentTenantTransactions}
              timeEntries={currentTenantTimeEntries}
              onNavigate={setCurrentTab}
              onOpenNewMatter={() => setShowNewMatterModal(true)}
              onOpenNewTimer={() => setCurrentTab('billing')}
              onOpenNewTrustTx={() => setCurrentTab('trust')}
              onOpenOnboardingModal={() => setShowOnboardingModal(true)}
            />
          )}

          {currentTab === 'scaling' && (
            <ScalingEngineView
              currentTenant={currentTenant}
              tenants={tenants}
              onSelectTenant={handleSelectTenant}
              onOpenOnboardingModal={() => setShowOnboardingModal(true)}
            />
          )}

          {['cases', 'tasks', 'calendar', 'matters', 'conflicts', 'milestones'].includes(currentTab) && (
            <CaseManagementSuite
              tenant={currentTenant}
              currentUser={currentUser}
              matters={currentTenantMatters}
              selectedMatter={selectedMatter}
              onSelectMatter={setSelectedMatter}
              onOpenNewMatterModal={() => setShowNewMatterModal(true)}
              onClearConflict={handleClearConflict}
              activeSubTab={
                currentTab === 'milestones'
                  ? 'calendar'
                  : (currentTab as CaseManagementTab)
              }
              onSubTabChange={(newSubTab) => setCurrentTab(newSubTab)}
            />
          )}

          {(currentTab.startsWith('finance') || currentTab === 'trust' || currentTab === 'billing' || currentTab === 'sales' || currentTab === 'transactions' || currentTab === 'books' || currentTab === 'wip' || currentTab === 'kpis') && (
            <FinanceSuite
              tenant={currentTenant}
              currentUser={currentUser}
              matters={currentTenantMatters}
              trustTransactions={currentTenantTransactions}
              onProcessTrustTransaction={handleProcessTrustTransaction}
              initialSubTab={
                currentTab.startsWith('finance-transactions') || currentTab === 'transactions'
                  ? 'transactions'
                  : currentTab === 'finance-books' || currentTab === 'books'
                  ? 'books'
                  : currentTab === 'finance-wip' || currentTab === 'wip' || currentTab === 'billing'
                  ? 'wip'
                  : currentTab === 'finance-trust' || currentTab === 'trust'
                  ? 'trust'
                  : currentTab === 'finance-kpis' || currentTab === 'kpis'
                  ? 'kpis'
                  : 'sales'
              }
              initialSalesTab={
                currentTab === 'finance-sales-quotations'
                  ? 'quotations'
                  : currentTab === 'finance-sales-estimates'
                  ? 'estimates'
                  : currentTab === 'finance-sales-invoices' || currentTab === 'finance-sales'
                  ? 'invoices'
                  : currentTab === 'finance-sales-recurring'
                  ? 'recurring'
                  : currentTab === 'finance-sales-credit_notes'
                  ? 'credit_notes'
                  : currentTab === 'finance-sales-payments_received'
                  ? 'payments_received'
                  : currentTab === 'finance-sales-tax_rates'
                  ? 'tax_rates'
                  : 'invoices'
              }
              onSubTabChange={(subTab) => {
                const map: Record<string, string> = {
                  sales: 'finance-sales',
                  transactions: 'finance-transactions',
                  books: 'finance-books',
                  wip: 'finance-wip',
                  trust: 'finance-trust',
                  kpis: 'finance-kpis',
                };
                setCurrentTab(map[subTab] || 'finance-sales');
              }}
              onSalesTabChange={(salesTab) => {
                setCurrentTab(`finance-sales-${salesTab}`);
              }}
              initialTransactionsTab={
                currentTab === 'finance-transactions-expense'
                  ? 'expense'
                  : currentTab === 'finance-transactions-deposit'
                  ? 'deposit'
                  : currentTab === 'finance-transactions-transfer'
                  ? 'transfer'
                  : currentTab === 'finance-transactions-report'
                  ? 'report'
                  : currentTab === 'finance-transactions-pnl_general'
                  ? 'pnl_general'
                  : currentTab === 'finance-transactions-pnl_summary'
                  ? 'pnl_summary'
                  : currentTab === 'finance-transactions-balance_sheet'
                  ? 'balance_sheet'
                  : currentTab === 'finance-transactions-bank_cash'
                  ? 'bank_cash'
                  : 'expense'
              }
              onTransactionsTabChange={(txTab) => {
                setCurrentTab(`finance-transactions-${txTab}`);
              }}
            />
          )}

          {currentTab.startsWith('documents') && (
            <DocumentAssembly
              tenant={currentTenant}
              currentUser={currentUser}
              matters={currentTenantMatters}
              initialSubTab={
                currentTab === 'documents-templates'
                  ? 'templates'
                  : 'files'
              }
              onSubTabChange={(subTab) => {
                const map: Record<string, string> = {
                  files: 'documents-files',
                  templates: 'documents-templates',
                };
                setCurrentTab(map[subTab] || 'documents-files');
              }}
            />
          )}

          {(currentTab.startsWith('crm') || currentTab === 'clients' || currentTab === 'mailbox' || currentTab === 'leads') && (
            <CRMSuite
              tenant={currentTenant}
              currentUser={currentUser}
              matters={currentTenantMatters}
              initialSubTab={
                currentTab === 'crm-mailbox' || currentTab === 'mailbox'
                  ? 'mailbox'
                  : currentTab === 'crm-leads' || currentTab === 'leads'
                  ? 'leads'
                  : 'clients'
              }
              onSubTabChange={(subTab) => {
                const map: Record<string, string> = {
                  clients: 'crm-clients',
                  mailbox: 'crm-mailbox',
                  leads: 'crm-leads',
                };
                setCurrentTab(map[subTab] || 'crm-clients');
              }}
            />
          )}

          {currentTab === 'settings' && (
            <FirmBrandingSettings
              tenant={currentTenant}
              onUpdateTenant={handleUpdateTenant}
            />
          )}

          {currentTab === 'code' && <CodeAndSchemaViewer />}
        </div>

        {/* Bottom Persistent Status Bar (Direct from Screenshot 388) */}
        <footer className="mt-auto px-6 py-4 border-t border-slate-300/40 bg-transparent flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          {/* Left: DB Cluster Status */}
          <button
            onClick={() => setCurrentTab('scaling')}
            className="flex items-center space-x-2 font-mono text-[11px] font-semibold text-slate-700 hover:text-blue-700 transition-colors cursor-pointer"
            title="Click to view PgBouncer Connection Pooling & Scaling Engine"
          >
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>DB CLUSTER: SYNCED | PGBOUNCER (4,820 Sockets / 96 Backend) | RLS ACTIVE</span>
          </button>

          {/* Right: Copyright & Master PDF Link */}
          <div className="flex items-center space-x-4 text-[11px]">
            <span>© 2026 {currentTenant.firmName}</span>
            <button
              onClick={() => setShowMasterRecordModal(true)}
              className="font-bold hover:underline transition-colors cursor-pointer"
              style={{ color: currentTenant.branding.primaryColor || '#0038B8' }}
            >
              GENERATE IOLTA TRUST & DOCKET AUDIT (PDF)
            </button>
          </div>
        </footer>
      </div>

      {/* Zero-Touch Onboarding Modal */}
      <ZeroTouchOnboardingModal
        isOpen={showOnboardingModal}
        onClose={() => setShowOnboardingModal(false)}
        onTenantProvisioned={handleTenantProvisioned}
        existingTenants={tenants}
      />

      {/* New Matter Modal */}
      <NewMatterModal
        tenant={currentTenant}
        currentUser={currentUser}
        existingMatters={currentTenantMatters}
        isOpen={showNewMatterModal}
        onClose={() => setShowNewMatterModal(false)}
        onSaveMatter={handleSaveMatter}
      />

      {/* Master Record Modal */}
      {showMasterRecordModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-7 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between">
              <div>
                <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-mono font-bold">
                  OFFICIAL AUDIT EXPORT
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-1 font-sans">
                  Master Practice & IOLTA Trust Audit Record
                </h3>
                <p className="text-xs text-slate-500">
                  Certified practice ledger, IOLTA escrow holdings, and matter manifest for {currentTenant.firmName}.
                </p>
              </div>
              <button 
                onClick={() => setShowMasterRecordModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-3 font-mono">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">TIMESTAMP:</span>
                <span className="font-bold text-slate-800">{new Date().toISOString()}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">ACTIVE LEGAL DOCKETS:</span>
                <span className="font-bold text-slate-800">{currentTenantMatters.length} Dockets In Registry</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">SECURITY ISOLATION ENGINE:</span>
                <span className="font-bold text-emerald-600">POSTGRESQL 15.2 (ROW-LEVEL SECURITY ACTIVE)</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">IOLTA ESCROW HOLDINGS:</span>
                <span className="font-bold text-slate-800">${currentTenantMatters.reduce((acc, m) => acc + m.trustBalance, 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">STATE BAR REGISTRATION:</span>
                <span className="font-bold text-blue-700">{currentTenant.settings.barRegistrationNumber}</span>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => setShowMasterRecordModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
              >
                Close
              </button>
              <button
                onClick={() => {
                  window.print();
                  setShowMasterRecordModal(false);
                }}
                className="px-5 py-2 text-white text-xs font-bold rounded-xl shadow flex items-center space-x-1.5"
                style={{ backgroundColor: currentTenant.branding.primaryColor || '#0038B8' }}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Certified Master Record</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
