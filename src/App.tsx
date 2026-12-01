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
import { useFirebase } from './context/FirebaseContext';
import {
  subscribeTenantMatters,
  subscribeTenantTrustTransactions,
  subscribeTenantTimeEntries,
  createMatterInFirestore,
  updateMatterInFirestore,
  recordTrustTransactionInFirestore,
  createTimeEntryInFirestore,
  provisionIsolatedTenantWorkspace,
  extractFirebaseRecoveryParams,
  type ParsedRecoveryParams,
} from './services/firestoreTenantService';

// Lazy Loaded Top-Level Feature Modules with Code Splitting
const TenantAuthView = lazy(() =>
  import('./components/TenantAuthView').then((m) => ({ default: m.TenantAuthView }))
);
const AuthActionModal = lazy(() =>
  import('./components/Auth/AuthActionModal').then((m) => ({ default: m.AuthActionModal }))
);
const DashboardOverview = lazy(() =>
  import('./components/DashboardOverview').then((m) => ({ default: m.DashboardOverview }))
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
const ScalingEngineView = lazy(() =>
  import('./components/ScalingEngineView').then((m) => ({ default: m.ScalingEngineView }))
);
const ClientAccessManager = lazy(() =>
  import('./components/ClientAccessManager').then((m) => ({ default: m.ClientAccessManager }))
);
const ZeroTouchOnboardingModal = lazy(() =>
  import('./components/ZeroTouchOnboardingModal').then((m) => ({ default: m.ZeroTouchOnboardingModal }))
);
const NewMatterModal = lazy(() =>
  import('./components/NewMatterModal').then((m) => ({ default: m.NewMatterModal }))
);

export default function App() {
  const {
    firebaseUser,
    authReady,
    isPlatformOwner,
    cloudTenants,
    activeTenantId,
    userRole,
    isCloudLoading,
    accessStatus,
    signOutFirebase,
    reloadFirebaseUser,
    selectCloudTenant,
    refreshCloudTenants,
  } = useFirebase();

  // Offline Sandbox Fallback State
  const [isSandboxPreview, setIsSandboxPreview] = useState<boolean>(false);
  const [sandboxTenants, setSandboxTenants] = useState<Tenant[]>(MOCK_TENANTS);
  const [sandboxTenant, setSandboxTenant] = useState<Tenant>(MOCK_TENANTS[0]);
  const sandboxUsers = MOCK_USERS[sandboxTenant.id] || MOCK_USERS['ten_vano_law'] || [];
  const [sandboxUser, setSandboxUser] = useState<User>(sandboxUsers[0]);
  const [sandboxMatters, setSandboxMatters] = useState<Matter[]>(MOCK_MATTERS);
  const [sandboxTransactions, setSandboxTransactions] = useState<TrustTransaction[]>(MOCK_TRUST_TRANSACTIONS);
  const [sandboxTimeEntries, setSandboxTimeEntries] = useState<TimeEntry[]>(MOCK_TIME_ENTRIES);

  // Cloud Firestore Live Tenant State
  const [cloudMatters, setCloudMatters] = useState<Matter[]>([]);
  const [cloudTransactions, setCloudTransactions] = useState<TrustTransaction[]>([]);
  const [cloudTimeEntries, setCloudTimeEntries] = useState<TimeEntry[]>([]);

  const activeCloudTenant =
    cloudTenants.find((t) => t.id === activeTenantId) || cloudTenants[0] || null;
  const isCloudMode = Boolean(authReady && firebaseUser && activeCloudTenant);

  const tenants = isCloudMode ? cloudTenants : sandboxTenants;
  const currentTenant = isCloudMode && activeCloudTenant ? activeCloudTenant : sandboxTenant;

  const currentUser: User =
    isCloudMode && firebaseUser && activeCloudTenant
      ? {
          id: firebaseUser.uid,
          tenantId: activeCloudTenant.id,
          name:
            firebaseUser.displayName ||
            firebaseUser.email?.split('@')[0] ||
            'Authorized Counsel',
          email: firebaseUser.email || '',
          role: userRole || 'Admin',
          isActive: true,
        }
      : sandboxUser;

  const isClientRole = currentUser.role === 'Client' && !isPlatformOwner;
  const canAccessAdminSettings = isPlatformOwner || currentUser.role === 'Admin';

  const currentTenantMatters = isCloudMode
    ? cloudMatters
    : sandboxMatters.filter((m) => m.tenantId === sandboxTenant.id);

  const currentTenantTransactions = isCloudMode
    ? cloudTransactions
    : sandboxTransactions.filter((tx) => tx.tenantId === sandboxTenant.id);

  const currentTenantTimeEntries = isCloudMode
    ? cloudTimeEntries
    : sandboxTimeEntries.filter((te) => te.tenantId === sandboxTenant.id);

  const [selectedMatter, setSelectedMatter] = useState<Matter | null>(
    currentTenantMatters[0] || null
  );

  // Active View Tab & Incoming Firebase Recovery Link Action
  const [pendingRecoveryAction, setPendingRecoveryAction] = useState<ParsedRecoveryParams | null>(
    () => {
      if (typeof window === 'undefined') return null;
      return extractFirebaseRecoveryParams(window.location.href);
    }
  );
  const [currentTab, setCurrentTab] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('tab') === 'finance' || sp.get('vault') === 'finance') {
        return 'finance-sales';
      }
    }
    return 'dashboard';
  });
  const [isAuthView, setIsAuthView] = useState<boolean>(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);

  const clearRecoveryQueryParams = () => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    ['mode', 'oobCode', 'apiKey', 'continueUrl', 'lang', 'vault', 'tab'].forEach((k) =>
      url.searchParams.delete(k)
    );
    window.history.replaceState({}, '', url.toString());
  };

  // Immediately strip sensitive one-time recovery params from address bar / history
  useEffect(() => {
    if (pendingRecoveryAction) {
      clearRecoveryQueryParams();
    }
  }, [pendingRecoveryAction]);

  // Modals
  const [showNewMatterModal, setShowNewMatterModal] = useState<boolean>(false);
  const [showOnboardingModal, setShowOnboardingModal] = useState<boolean>(false);

  // Finance Docket Authorization State
  const [isFinanceUnlocked, setIsFinanceUnlocked] = useState<boolean>(false);
  const [authorizedFinancePersonnel, setAuthorizedFinancePersonnel] = useState<{
    email: string;
    name: string;
    role: string;
  } | null>(null);

  // Redirect unauthorized roles away from restricted admin/staff routes
  useEffect(() => {
    const isRestrictedForClient =
      currentTab.startsWith('crm') ||
      currentTab === 'clients' ||
      currentTab === 'mailbox' ||
      currentTab === 'leads' ||
      currentTab.startsWith('finance') ||
      currentTab === 'sales' ||
      currentTab === 'transactions' ||
      currentTab === 'books' ||
      currentTab === 'wip' ||
      currentTab === 'kpis' ||
      currentTab === 'trust' ||
      currentTab === 'billing' ||
      currentTab.startsWith('settings') ||
      currentTab === 'scaling' ||
      currentTab === 'client_access';

    if (isClientRole && isRestrictedForClient) {
      setCurrentTab('dashboard');
      return;
    }
    if (!canAccessAdminSettings && currentTab.startsWith('settings')) {
      setCurrentTab('dashboard');
      return;
    }
    if (!isPlatformOwner && (currentTab === 'scaling' || currentTab === 'client_access')) {
      setCurrentTab('dashboard');
      return;
    }
    if (currentTab === 'code') {
      setCurrentTab('dashboard');
    }
  }, [currentTab, isClientRole, canAccessAdminSettings, isPlatformOwner]);

  // Subscribe to Firestore tenant-isolated collections whenever authenticated & tenant is active
  useEffect(() => {
    if (!authReady || !firebaseUser || !activeCloudTenant) {
      setCloudMatters([]);
      setCloudTransactions([]);
      setCloudTimeEntries([]);
      return;
    }

    const accessScope = {
      role: userRole || 'Admin',
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      isPlatformOwner,
    };

    const unsubMatters = subscribeTenantMatters(
      activeCloudTenant.id,
      (list) => {
        setCloudMatters(list);
        setSelectedMatter((prev) => {
          if (prev && list.some((m) => m.id === prev.id)) {
            return list.find((m) => m.id === prev.id) || list[0] || null;
          }
          return list[0] || null;
        });
      },
      accessScope
    );

    const unsubTx = subscribeTenantTrustTransactions(
      activeCloudTenant.id,
      setCloudTransactions,
      accessScope
    );

    const unsubTime = subscribeTenantTimeEntries(
      activeCloudTenant.id,
      setCloudTimeEntries,
      accessScope
    );

    return () => {
      unsubMatters();
      unsubTx();
      unsubTime();
    };
  }, [authReady, firebaseUser, activeCloudTenant?.id, userRole, isPlatformOwner]);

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
    if (isCloudMode) {
      void selectCloudTenant(tenant.id);
    } else {
      setSandboxTenant(tenant);
      const newUsers = MOCK_USERS[tenant.id] || [];
      if (newUsers.length > 0) {
        setSandboxUser(newUsers[0]);
      }
      const tenantFirstMatter = sandboxMatters.find((m) => m.tenantId === tenant.id) || null;
      setSelectedMatter(tenantFirstMatter);
    }
    setIsFinanceUnlocked(false);
    setAuthorizedFinancePersonnel(null);
  };

  // Add Time Entry Handler
  const handleAddTimeEntry = (newEntry: TimeEntry) => {
    if (isCloudMode && firebaseUser && activeCloudTenant) {
      const targetMatter = cloudMatters.find((m) => m.id === newEntry.matterId);
      const updatedWIP = (targetMatter?.unbilledWIP || 0) + newEntry.amount;
      void createTimeEntryInFirestore(
        activeCloudTenant.id,
        firebaseUser.uid,
        {
          ...newEntry,
          tenantId: activeCloudTenant.id,
          clientEmail: targetMatter?.clientEmail || newEntry.clientEmail,
        },
        updatedWIP
      );
      return;
    }

    setSandboxTimeEntries((prev) => [newEntry, ...prev]);
    setSandboxMatters((prev) =>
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

    if (isCloudMode && firebaseUser && activeCloudTenant) {
      void recordTrustTransactionInFirestore(
        activeCloudTenant.id,
        firebaseUser.uid,
        {
          ...result.transaction,
          tenantId: activeCloudTenant.id,
          clientEmail: matter.clientEmail,
        },
        result.newTrustBalance,
        result.newOperatingBalance
      );
      return;
    }

    setSandboxTransactions((prev) => [result.transaction, ...prev]);
    setSandboxMatters((prev) =>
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
  const handleClearConflict = (matterId: string) => {
    if (isCloudMode && activeCloudTenant) {
      void updateMatterInFirestore(activeCloudTenant.id, matterId, {
        status: 'Active',
        conflictStatus: 'Cleared',
        conflictClearedBy: `${currentUser.name} (${currentUser.role})`,
        conflictClearedAt: new Date().toISOString(),
      });
      return;
    }

    setSandboxMatters((prev) =>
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
    const resolvedClientEmail =
      isClientRole && currentUser.email
        ? currentUser.email.toLowerCase()
        : newMatter.clientEmail?.trim().toLowerCase() || undefined;
    const matterWithClientEmail: Matter = {
      ...newMatter,
      clientEmail: resolvedClientEmail,
    };

    const initialTx: TrustTransaction | undefined =
      matterWithClientEmail.trustBalance > 0
        ? {
            id: `tx_${Date.now()}`,
            tenantId: currentTenant.id,
            matterId: matterWithClientEmail.id,
            matterNumber: matterWithClientEmail.matterNumber,
            clientName: matterWithClientEmail.clientName,
            clientEmail: resolvedClientEmail,
            date: new Date().toISOString(),
            amount: matterWithClientEmail.trustBalance,
            type: 'TRUST_DEPOSIT',
            debitAccount: 'CLIENT_TRUST_BANK',
            creditAccount: 'CLIENT_TRUST_LIABILITY',
            description: 'Initial Retainer Deposit per Engagement Agreement',
            referenceNumber: `WIRE-INIT-${Math.floor(100000 + Math.random() * 900000)}`,
            authorizedBy: `${currentUser.name} (${currentUser.role})`,
          }
        : undefined;

    if (isCloudMode && firebaseUser && activeCloudTenant) {
      void createMatterInFirestore(
        activeCloudTenant.id,
        firebaseUser.uid,
        { ...matterWithClientEmail, tenantId: activeCloudTenant.id },
        initialTx
      );
      setSelectedMatter(matterWithClientEmail);
      return;
    }

    setSandboxMatters((prev) => [matterWithClientEmail, ...prev]);
    setSelectedMatter(matterWithClientEmail);
    if (initialTx) {
      setSandboxTransactions((prev) => [initialTx, ...prev]);
    }
  };

  // Zero-Touch Tenant Provisioned Handler
  const handleTenantProvisioned = async (
    newTenant: Tenant,
    adminUser: User,
    initialMatter: Matter,
    initialTransaction: TrustTransaction
  ) => {
    if (firebaseUser) {
      await provisionIsolatedTenantWorkspace({
        firebaseUser,
        firmName: newTenant.firmName,
        slug: newTenant.slug,
        tier: newTenant.tier,
        barRegistrationNumber: newTenant.settings.barRegistrationNumber,
        stateJurisdiction: newTenant.settings.stateJurisdiction,
        customDomain: newTenant.customDomain,
        primaryColor: newTenant.branding.primaryColor,
        accentColor: newTenant.branding.accentColor,
        seedInitialMatter: initialMatter,
        seedInitialTransaction: initialTransaction,
      });
      await refreshCloudTenants();
      setCurrentTab('scaling');
      return;
    }

    setSandboxTenants((prev) => [newTenant, ...prev]);
    setSandboxMatters((prev) => [initialMatter, ...prev]);
    setSandboxTransactions((prev) => [initialTransaction, ...prev]);
    handleSelectTenant(newTenant);
    setSandboxUser(adminUser);
    setCurrentTab('scaling');
  };

  const handleSignOut = async () => {
    setIsFinanceUnlocked(false);
    setAuthorizedFinancePersonnel(null);
    setIsSandboxPreview(false);
    if (firebaseUser) {
      await signOutFirebase();
    }
    setIsAuthView(true);
  };

  // Wait for Firebase Auth initialization
  if (!authReady || (firebaseUser && isCloudLoading && accessStatus === 'loading')) {
    return (
      <LoadingOrbFallback
        message="Connecting to Cloud Workspace..."
        submessage="Verifying portal authorization and tenant isolation"
        state="connecting"
        fullScreen
      />
    );
  }

  // Strictly enforce verified & paid/authorized portal access before entering workspace
  const shouldShowAuthScreen =
    isAuthView ||
    !firebaseUser ||
    accessStatus !== 'authorized' ||
    !activeCloudTenant;

  const renderRecoveryModal = () =>
    pendingRecoveryAction ? (
      <Suspense fallback={null}>
        <AuthActionModal
          mode={pendingRecoveryAction.mode}
          oobCode={pendingRecoveryAction.oobCode}
          vault={pendingRecoveryAction.vault || 'portal'}
          tenantId={activeCloudTenant?.id}
          canManageFinanceAuth={
            Boolean(firebaseUser) &&
            accessStatus === 'authorized' &&
            Boolean(activeCloudTenant) &&
            (isPlatformOwner || userRole === 'Admin')
          }
          portalEmail={firebaseUser?.email || ''}
          onComplete={({ mode, vault }) => {
            setPendingRecoveryAction(null);
            clearRecoveryQueryParams();
            if (mode === 'verifyEmail' && firebaseUser) {
              void reloadFirebaseUser();
            }
            if (vault === 'finance') {
              setIsFinanceUnlocked(false);
              setAuthorizedFinancePersonnel(null);
              setCurrentTab('finance-sales');
            } else if (mode === 'resetPassword' && firebaseUser) {
              setIsFinanceUnlocked(false);
              setAuthorizedFinancePersonnel(null);
              void signOutFirebase();
            }
          }}
          onDismiss={() => {
            setPendingRecoveryAction(null);
            clearRecoveryQueryParams();
          }}
        />
      </Suspense>
    ) : null;

  if (shouldShowAuthScreen) {
    return (
      <>
        <Suspense
          fallback={
            <LoadingOrbFallback
              message="Authenticating Law Firm Workspace..."
              state="breathing"
              fullScreen
            />
          }
        >
          <TenantAuthView
            tenant={currentTenant}
            onLoginSuccess={(user) => {
              if (!firebaseUser) {
                setSandboxUser(user);
              }
              setIsAuthView(false);
            }}
            onSelectOtherTenant={(slug) => {
              const t = tenants.find((item) => item.slug === slug);
              if (t) handleSelectTenant(t);
            }}
            availableTenants={tenants}
          />
        </Suspense>
        {renderRecoveryModal()}
      </>
    );
  }

  // Primary Application Workspace
  return (
    <div className="flex h-screen overflow-hidden bg-[#F0F2F5] font-sans text-slate-900 selection:bg-blue-100 selection:text-blue-900">
      {renderRecoveryModal()}
      <Sidebar
        currentTenant={currentTenant}
        currentUser={currentUser}
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        onToggleAuthView={() => setIsAuthView(true)}
        tenants={tenants}
        onSelectTenant={handleSelectTenant}
        onOpenOnboardingModal={isPlatformOwner ? () => setShowOnboardingModal(true) : undefined}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isFinanceUnlocked={isFinanceUnlocked}
        isPlatformOwner={isPlatformOwner}
      />

      <div
        className={`flex-1 flex flex-col h-screen overflow-hidden ${
          currentTab === 'calendar' ? 'bg-white' : 'bg-[#F0F2F5]'
        }`}
      >
        <TopHeader
          currentTenant={currentTenant}
          currentUser={currentUser}
          tenants={tenants}
          onSelectTenant={handleSelectTenant}
          onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          onOpenNewMatter={() => setShowNewMatterModal(true)}
          onToggleAuthView={() => setIsAuthView(true)}
          onSignOut={() => void handleSignOut()}
          onOpenSearch={() => setCurrentTab('cases')}
        />

        <div
          className={`flex-1 overflow-y-auto p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto ${
            currentTab === 'calendar' ? 'bg-white' : ''
          }`}
        >
          <Suspense
            fallback={
              <LoadingOrbFallback
                message={
                  currentTab === 'dashboard'
                    ? 'Loading Executive Dashboard...'
                    : currentTab === 'scaling'
                    ? 'Connecting to Scaling Fleet...'
                    : currentTab.startsWith('finance') ||
                      currentTab === 'trust' ||
                      currentTab === 'billing'
                    ? 'Streaming Financial Hub & Ledgers...'
                    : currentTab.startsWith('documents')
                    ? 'Mounting SmartDocs & Cloud Vault...'
                    : currentTab.startsWith('crm') || currentTab === 'clients'
                    ? 'Loading CRM & Client Directory...'
                    : currentTab.startsWith('settings')
                    ? 'Opening System Backup Utilities...'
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
                onOpenOnboardingModal={isPlatformOwner ? () => setShowOnboardingModal(true) : undefined}
              />
            )}

            {currentTab === 'scaling' && isPlatformOwner && (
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
                isCloudMode={isCloudMode}
                ownerUid={firebaseUser?.uid}
                onCreateMatter={handleSaveMatter}
              />
            )}

            {!isClientRole && (currentTab === 'trust' || currentTab === 'billing') && (
              <TimeAndBilling
                tenant={currentTenant}
                currentUser={currentUser}
                matters={currentTenantMatters}
                timeEntries={currentTenantTimeEntries}
                onAddTimeEntry={handleAddTimeEntry}
              />
            )}

            {!isClientRole &&
              (currentTab.startsWith('finance') ||
                currentTab === 'sales' ||
                currentTab === 'transactions' ||
                currentTab === 'books' ||
                currentTab === 'wip' ||
                currentTab === 'kpis') && (
                <FinanceSuite
                  tenant={currentTenant}
                  currentUser={currentUser}
                  matters={currentTenantMatters}
                  trustTransactions={currentTenantTransactions}
                  onProcessTrustTransaction={handleProcessTrustTransaction}
                  initialSubTab={
                    currentTab.startsWith('finance-transactions') ||
                    currentTab === 'transactions'
                      ? 'transactions'
                      : currentTab.startsWith('finance-books') ||
                        currentTab === 'books'
                      ? 'books'
                      : 'sales'
                  }
                  initialSalesTab={
                    currentTab === 'finance-sales-quotations'
                      ? 'quotations'
                      : currentTab === 'finance-sales-estimates'
                      ? 'estimates'
                      : currentTab === 'finance-sales-invoices' ||
                        currentTab === 'finance-sales'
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
                  isCloudMode={isCloudMode}
                  ownerUid={firebaseUser?.uid}
                  isPlatformOwner={isPlatformOwner}
                />
              )}

            {currentTab.startsWith('documents') && (
              <DocumentAssembly
                tenant={currentTenant}
                currentUser={currentUser}
                matters={currentTenantMatters}
                initialSubTab={
                  currentTab === 'documents-templates' ? 'templates' : 'files'
                }
                onSubTabChange={(subTab) => {
                  const map: Record<string, string> = {
                    files: 'documents-files',
                    templates: 'documents-templates',
                  };
                  setCurrentTab(map[subTab] || 'documents-files');
                }}
                isCloudMode={isCloudMode}
                ownerUid={firebaseUser?.uid}
                isPlatformOwner={isPlatformOwner}
              />
            )}

            {!isClientRole &&
              (currentTab.startsWith('crm') ||
                currentTab === 'clients' ||
                currentTab === 'mailbox' ||
                currentTab === 'leads') && (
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
                  isCloudMode={isCloudMode}
                  ownerUid={firebaseUser?.uid}
                  isPlatformOwner={isPlatformOwner}
                />
              )}

            {canAccessAdminSettings && currentTab.startsWith('settings') && (
              <BackupDatabaseView
                tenant={currentTenant}
                currentUser={currentUser}
                onNavigateTab={(tab) => setCurrentTab(tab)}
                matters={currentTenantMatters}
                transactions={currentTenantTransactions}
                timeEntries={currentTenantTimeEntries}
              />
            )}

            {currentTab === 'client_access' && isPlatformOwner && (
              <ClientAccessManager
                tenants={tenants}
                onRefreshTenants={refreshCloudTenants}
                onSelectTenant={(t) => {
                  handleSelectTenant(t);
                  setCurrentTab('dashboard');
                }}
              />
            )}
          </Suspense>
        </div>

        <footer className="mt-auto px-6 py-4 border-t border-slate-300/40 bg-transparent flex items-center justify-between text-xs text-slate-500">
          <div className="text-[11px]">
            <span>© 2026 {currentTenant.firmName}</span>
          </div>
        </footer>
      </div>

      {showOnboardingModal && isPlatformOwner && (
        <Suspense
          fallback={
            <LoadingOrbFallback
              message="Launching Provisioning Engine..."
              state="working"
              fullScreen
            />
          }
        >
          <ZeroTouchOnboardingModal
            isOpen={showOnboardingModal}
            onClose={() => setShowOnboardingModal(false)}
            onTenantProvisioned={handleTenantProvisioned}
            existingTenants={tenants}
          />
        </Suspense>
      )}

      {showNewMatterModal && (
        <Suspense
          fallback={
            <LoadingOrbFallback
              message="Preparing Docket Intake..."
              state="solving"
              fullScreen
            />
          }
        >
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
