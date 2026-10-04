import React, { useState, useEffect, Suspense, lazy } from 'react';
import { MOCK_TENANTS, MOCK_USERS } from './data/mockTenants';
import { MOCK_MATTERS } from './data/mockMatters';
import { MOCK_TRUST_TRANSACTIONS } from './data/mockLedgers';
import { MOCK_TIME_ENTRIES } from './data/mockTimeEntries';
import { Tenant, User, Matter, TrustTransaction, TimeEntry } from './types';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { TrustEngine } from './services/trustEngine';
import { LoadingOrbFallback } from './components/LoadingOrbFallback';
import type { CaseManagementTab } from './components/CaseManagementSuite';

// Lazy Loaded Top-Level Feature Modules with Code Splitting
const TenantAuthView = lazy(() =>
  import('./components/TenantAuthView').then((m) => ({ default: m.TenantAuthView }))
);
const DashboardOverview = lazy(() =>
  import('./components/DashboardOverview').then((m) => ({ default: m.DashboardOverview }))
);
const MatterManagement = lazy(() =>
  import('./components/MatterManagement').then((m) => ({ default: m.MatterManagement }))
);
const CaseManagementSuite = lazy(() =>
  import('./components/CaseManagementSuite').then((m) => ({ default: m.CaseManagementSuite }))
);
const TimeAndBilling = lazy(() =>
  import('./components/TimeAndBilling').then((m) => ({ default: m.TimeAndBilling }))
);
const FinanceSuite = lazy(() =>
  import('./components/Finance/FinanceSuite').then((m) => ({ default: m.FinanceSuite }))
);
const DocumentAssembly = lazy(() =>
  import('./components/DocumentAssembly').then((m) => ({ default: m.DocumentAssembly }))
);
const CRMSuite = lazy(() =>
  import('./components/CRMSuite').then((m) => ({ default: m.CRMSuite }))
);
const BackupDatabaseView = lazy(() =>
  import('./components/BackupDatabaseView').then((m) => ({ default: m.BackupDatabaseView }))
);
const CodeAndSchemaViewer = lazy(() =>
  import('./components/CodeAndSchemaViewer').then((m) => ({ default: m.CodeAndSchemaViewer }))
);
const ScalingEngineView = lazy(() =>
  import('./components/ScalingEngineView').then((m) => ({ default: m.ScalingEngineView }))
);
const ZeroTouchOnboardingModal = lazy(() =>
  import('./components/ZeroTouchOnboardingModal').then((m) => ({ default: m.ZeroTouchOnboardingModal }))
);
const NewMatterModal = lazy(() =>
  import('./components/NewMatterModal').then((m) => ({ default: m.NewMatterModal }))
);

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
  const [showOnboardingModal, setShowOnboardingModal] = useState<boolean>(false);

  // Finance Docket Authorization State (ABA Rule 1.15 & Security Lock)
  const [isFinanceUnlocked, setIsFinanceUnlocked] = useState<boolean>(false);
  const [authorizedFinancePersonnel, setAuthorizedFinancePersonnel] = useState<{
    email: string;
    name: string;
    role: string;
  } | null>(null);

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
    // Securely lock the finance docket on tenant switch
    setIsFinanceUnlocked(false);
    setAuthorizedFinancePersonnel(null);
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
    const result = TrustEngine.processTransaction(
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
        debitAccount: 'CLIENT_TRUST_BANK',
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
      <Suspense fallback={<LoadingOrbFallback message="Authenticating Law Firm Workspace..." state="breathing" fullScreen />}>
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
      </Suspense>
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
        isFinanceUnlocked={isFinanceUnlocked}
      />

      {/* Main Content Pane (Screenshot 389) */}
      <div className={`flex-1 flex flex-col h-screen overflow-hidden ${currentTab === 'calendar' ? 'bg-white' : 'bg-[#F0F2F5]'}`}>
        {/* Top Header Bar matching Screenshot 389 */}
        <TopHeader
          currentTenant={currentTenant}
          currentUser={currentUser}
          tenants={tenants}
          onSelectTenant={handleSelectTenant}
          onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          onOpenNewMatter={() => setShowNewMatterModal(true)}
          onToggleAuthView={() => setIsAuthView(true)}
          onOpenSearch={() => setCurrentTab('cases')}
        />

        {/* Scrollable Work Area with Lazy-Loaded Suspense */}
        <div className={`flex-1 overflow-y-auto p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto ${currentTab === 'calendar' ? 'bg-white' : ''}`}>
          <Suspense
            fallback={
              <LoadingOrbFallback
                message={
                  currentTab === 'dashboard'
                    ? 'Loading Executive Dashboard...'
                    : currentTab === 'scaling'
                    ? 'Connecting to Scaling Fleet...'
                    : currentTab.startsWith('finance') || currentTab === 'trust' || currentTab === 'billing'
                    ? 'Streaming Financial Hub & Ledgers...'
                    : currentTab.startsWith('documents')
                    ? 'Mounting SmartDocs & Cloud Vault...'
                    : currentTab.startsWith('crm') || currentTab === 'clients'
                    ? 'Loading CRM & Client Directory...'
                    : currentTab.startsWith('settings')
                    ? 'Opening System Backup Utilities...'
                    : currentTab === 'code'
                    ? 'Compiling SQL & Architecture Artifacts...'
                    : 'Loading Case Management Workspace...'
                }
                submessage="Fast module hydration with dynamic code splitting"
                state={
                  currentTab === 'scaling'
                    ? 'connecting'
                    : currentTab.startsWith('finance')
                    ? 'working'
                    : currentTab.startsWith('documents')
                    ? 'composing'
                    : currentTab.startsWith('crm')
                    ? 'weaving'
                    : currentTab.startsWith('settings')
                    ? 'shaping'
                    : currentTab === 'code'
                    ? 'searching'
                    : 'solving'
                }
                size={64}
              />
            }
          >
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

            {['cases', 'tasks', 'calendar', 'milestones'].includes(currentTab) && (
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
                    : currentTab.startsWith('finance-books') || currentTab === 'books'
                    ? 'books'
                    : 'sales'
                }
                initialSalesTab={
                  currentTab === 'finance-sales-quotations'
                    ? 'quotations'
                    : currentTab === 'finance-sales-estimates'
                    ? 'estimates'
                    : currentTab === 'finance-sales-invoices' || currentTab === 'finance-sales'
                    ? 'invoices'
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
                isUnlocked={isFinanceUnlocked}
                onUnlock={(user) => {
                  setIsFinanceUnlocked(true);
                  setAuthorizedFinancePersonnel(user);
                }}
                onLock={() => {
                  setIsFinanceUnlocked(false);
                  setAuthorizedFinancePersonnel(null);
                }}
                authorizedUser={authorizedFinancePersonnel}
                onBackToDashboard={() => setCurrentTab('dashboard')}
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

            {currentTab.startsWith('settings') && (
              <BackupDatabaseView
                tenant={currentTenant}
                currentUser={currentUser}
                onNavigateTab={(tab) => setCurrentTab(tab)}
                matters={allMatters}
                transactions={allTransactions}
                timeEntries={allTimeEntries}
              />
            )}

            {currentTab === 'code' && <CodeAndSchemaViewer />}
          </Suspense>
        </div>

        {/* Bottom Persistent Status Bar */}
        <footer className="mt-auto px-6 py-4 border-t border-slate-300/40 bg-transparent flex items-center justify-between text-xs text-slate-500">
          <div className="text-[11px]">
            <span>© 2026 {currentTenant.firmName}</span>
          </div>
        </footer>
      </div>

      {/* Zero-Touch Onboarding Modal */}
      {showOnboardingModal && (
        <Suspense fallback={<LoadingOrbFallback message="Launching Provisioning Engine..." state="working" fullScreen />}>
          <ZeroTouchOnboardingModal
            isOpen={showOnboardingModal}
            onClose={() => setShowOnboardingModal(false)}
            onTenantProvisioned={handleTenantProvisioned}
            existingTenants={tenants}
          />
        </Suspense>
      )}

      {/* New Matter Modal */}
      {showNewMatterModal && (
        <Suspense fallback={<LoadingOrbFallback message="Preparing Docket Intake..." state="solving" fullScreen />}>
          <NewMatterModal
            tenant={currentTenant}
            currentUser={currentUser}
            existingMatters={currentTenantMatters}
            isOpen={showNewMatterModal}
            onClose={() => setShowNewMatterModal(false)}
            onSaveMatter={handleSaveMatter}
          />
        </Suspense>
      )}
    </div>
  );
}
