import React, { useState, useEffect, Suspense, lazy } from 'react';
import {
  Lock,
  ShieldCheck,
  KeyRound,
  X,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  Tenant,
  Matter,
  User as AppUser,
  FinanceSubTab,
  SalesSubTab,
  FinanceSale,
  FinanceGeneralTransaction,
  TrustTransaction,
  TransactionsSubTab,
} from '../../types';
import {
  MOCK_FINANCE_SALES,
  MOCK_FINANCE_TRANSACTIONS,
} from '../../data/mockFinanceData';
import { LoadingOrbFallback } from '../LoadingOrbFallback';
import { FinanceLockScreen } from './FinanceLockScreen';

import {
  subscribeTenantRecords,
  saveTenantRecord,
  provisionSeparateFinanceAccount,
} from '../../services/firestoreTenantService';

const SalesView = lazy(() => import('./SalesView').then((m) => ({ default: m.SalesView })));
const TransactionsView = lazy(() => import('./TransactionsView').then((m) => ({ default: m.TransactionsView })));
const BooksOfAccountView = lazy(() => import('./BooksOfAccountView').then((m) => ({ default: m.BooksOfAccountView })));

export interface FinanceSuiteProps {
  tenant: Tenant;
  currentUser: AppUser;
  matters: Matter[];
  trustTransactions: TrustTransaction[];
  onProcessTrustTransaction: (
    matter: Matter,
    amount: number,
    type: TrustTransaction['type'],
    description: string,
    refNumber: string
  ) => void;
  initialSubTab?: FinanceSubTab;
  onSubTabChange?: (tab: FinanceSubTab) => void;
  initialSalesTab?: SalesSubTab;
  onSalesTabChange?: (tab: SalesSubTab) => void;
  initialTransactionsTab?: TransactionsSubTab;
  onTransactionsTabChange?: (tab: TransactionsSubTab) => void;
  isUnlocked?: boolean;
  onUnlock?: (authorizedUser: { email: string; name: string; role: string }) => void;
  onLock?: () => void;
  authorizedUser?: { email: string; name: string; role: string } | null;
  onBackToDashboard?: () => void;
  isCloudMode?: boolean;
  ownerUid?: string;
  isPlatformOwner?: boolean;
}

export const FinanceSuite: React.FC<FinanceSuiteProps> = ({
  tenant,
  currentUser,
  matters,
  trustTransactions,
  onProcessTrustTransaction,
  initialSubTab = 'sales',
  onSubTabChange,
  initialSalesTab,
  onSalesTabChange,
  initialTransactionsTab,
  onTransactionsTabChange,
  isUnlocked = false,
  onUnlock,
  onLock,
  authorizedUser,
  onBackToDashboard,
  isCloudMode = false,
  ownerUid,
  isPlatformOwner = false,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<FinanceSubTab>(initialSubTab);
  const canManageFinanceAuth = isPlatformOwner || currentUser.role === 'Admin';
  const [showRotateModal, setShowRotateModal] = useState(false);
  const [rotateEmail, setRotateEmail] = useState('');
  const [rotatePassword, setRotatePassword] = useState('');
  const [rotateOfficer, setRotateOfficer] = useState(authorizedUser?.name || 'Finance Controller');
  const [rotateError, setRotateError] = useState<string | null>(null);
  const [rotating, setRotating] = useState(false);

  // Dynamic Finance State collections (cleanly isolated per tenant in Cloud Mode)
  const [sales, setSales] = useState<FinanceSale[]>(isCloudMode ? [] : MOCK_FINANCE_SALES);
  const [transactions, setTransactions] = useState<FinanceGeneralTransaction[]>(
    isCloudMode ? [] : MOCK_FINANCE_TRANSACTIONS
  );

  const isClientRole = currentUser.role === 'Client' && !isPlatformOwner;

  useEffect(() => {
    if (!isCloudMode || isClientRole) {
      setSales(isClientRole ? [] : MOCK_FINANCE_SALES);
      setTransactions(isClientRole ? [] : MOCK_FINANCE_TRANSACTIONS);
      return;
    }
    const scope = { role: currentUser.role, uid: ownerUid, email: currentUser.email, isPlatformOwner };
    const unsubSales = subscribeTenantRecords<FinanceSale>(
      tenant.id,
      'financeSale',
      setSales,
      scope
    );
    const unsubTx = subscribeTenantRecords<FinanceGeneralTransaction>(
      tenant.id,
      'financeTransaction',
      setTransactions,
      scope
    );
    return () => {
      unsubSales();
      unsubTx();
    };
  }, [isCloudMode, isClientRole, tenant.id, currentUser.role, currentUser.email, ownerUid, isPlatformOwner]);

  if (isClientRole) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
        <p className="text-sm font-bold text-slate-900">Access Restricted</p>
        <p className="text-xs text-slate-500">
          Firm accounting and finance ledgers are restricted to authorized firm personnel.
        </p>
        {onBackToDashboard && (
          <button
            onClick={onBackToDashboard}
            className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold"
          >
            Return to Client Portal
          </button>
        )}
      </div>
    );
  }

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const handleAddSale = (newSale: FinanceSale) => {
    const scoped = { ...newSale, tenantId: tenant.id };
    setSales((prev) => [scoped, ...prev]);
    if (isCloudMode && ownerUid) {
      void saveTenantRecord(tenant.id, ownerUid, 'financeSale', scoped);
    }
  };

  const handleRecordPayment = (saleId: string, amount: number) => {
    setSales((prev) =>
      prev.map((s) => {
        if (s.id === saleId) {
          const newPaid = s.paidAmount + amount;
          const newBalance = Math.max(0, s.totalAmount - newPaid);
          const updated: FinanceSale = {
            ...s,
            paidAmount: newPaid,
            balanceDue: newBalance,
            status: newBalance === 0 ? 'Paid' : 'Partially Paid',
          };
          if (isCloudMode && ownerUid) {
            void saveTenantRecord(tenant.id, ownerUid, 'financeSale', updated);
          }
          return updated;
        }
        return s;
      })
    );
  };

  const handleAddTransaction = (newTx: FinanceGeneralTransaction) => {
    const scoped = { ...newTx, tenantId: tenant.id };
    setTransactions((prev) => [scoped, ...prev]);
    if (isCloudMode && ownerUid) {
      void saveTenantRecord(tenant.id, ownerUid, 'financeTransaction', scoped);
    }
  };

  const handleRotateFinanceCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setRotateError(null);
    setRotating(true);
    try {
      const updated = await provisionSeparateFinanceAccount({
        tenantId: tenant.id,
        ownerUid: currentUser.id,
        portalEmail: currentUser.email || '',
        financeEmail: rotateEmail,
        financePassword: rotatePassword,
        officerName: rotateOfficer,
      });
      if (onUnlock) {
        onUnlock({
          email: updated.financeEmail,
          name: updated.officerName,
          role: 'Billing Admin',
        });
      }
      setRotateEmail('');
      setRotatePassword('');
      setShowRotateModal(false);
    } catch (err) {
      setRotateError(err instanceof Error ? err.message : 'Failed to update Finance credentials.');
    } finally {
      setRotating(false);
    }
  };

  // If Finance Docket is locked, display the secure authorization gate
  if (!isUnlocked) {
    return (
      <FinanceLockScreen
        tenant={tenant}
        currentUser={currentUser}
        onUnlock={(user) => {
          if (onUnlock) onUnlock(user);
        }}
        onBackToDashboard={onBackToDashboard}
        isCloudMode={isCloudMode}
        canManageFinanceAuth={canManageFinanceAuth}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Authorized Session Status Header */}
      <div className="bg-[#1a1c26] border border-[#2a2d3d] rounded-2xl p-3.5 px-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs shadow-md">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <ShieldCheck className="w-4.5 h-4.5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-bold text-white tracking-wide">Finance Docket Unlocked</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[10px] border border-emerald-500/30">
                Authorized Personnel Session
              </span>
            </div>
            <p className="text-slate-400 text-[11px] mt-0.5">
              Authenticated: <span className="text-slate-200 font-semibold">{authorizedUser?.name || currentUser.name}</span> ({authorizedUser?.role || currentUser.role}) • {authorizedUser?.email || currentUser.email}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {isCloudMode && canManageFinanceAuth && (
            <button
              onClick={() => {
                setRotateError(null);
                setRotateEmail('');
                setRotatePassword('');
                setShowRotateModal(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center space-x-1.5 text-xs font-semibold transition-all shadow-sm"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-400" />
              <span>Change Finance Login</span>
            </button>
          )}
          {onLock && (
            <button
              onClick={onLock}
              className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-950/60 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-600/40 flex items-center space-x-1.5 text-xs font-semibold transition-all shadow-sm"
              title="Lock financial records and re-arm docket security"
            >
              <Lock className="w-3.5 h-3.5 text-cyan-400" />
              <span>Lock Finance Docket</span>
            </button>
          )}
        </div>
      </div>

      {showRotateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-white font-bold text-sm">
                <KeyRound className="w-4 h-4 text-cyan-400" />
                <span>Update Separate Finance Login</span>
              </div>
              <button
                type="button"
                onClick={() => setShowRotateModal(false)}
                className="p-1 text-slate-400 hover:text-white rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Assign a new dedicated Finance email and password for {tenant.firmName} (must differ from {currentUser.email}).
            </p>
            {rotateError && (
              <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{rotateError}</span>
              </div>
            )}
            <form onSubmit={(e) => void handleRotateFinanceCredentials(e)} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Finance Officer Name</label>
                <input
                  type="text"
                  required
                  value={rotateOfficer}
                  onChange={(e) => setRotateOfficer(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">New Finance Email</label>
                <input
                  type="email"
                  required
                  placeholder="accounts@firm.com"
                  value={rotateEmail}
                  onChange={(e) => setRotateEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Finance Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Enter password"
                  value={rotatePassword}
                  onChange={(e) => setRotatePassword(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRotateModal(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rotating}
                  className="px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center space-x-1.5"
                >
                  {rotating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Credentials</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Suspense
        fallback={
          <LoadingOrbFallback
            message={
              activeSubTab === 'sales'
                ? 'Loading Invoices & Sales Ledger...'
                : activeSubTab === 'transactions'
                ? 'Loading Operating & Trust Transactions...'
                : 'Generating Financial Statements & Books...'
            }
            submessage="Asynchronously loading financial ledger engine"
            state={activeSubTab === 'books' ? 'shaping' : 'working'}
            size={64}
          />
        }
      >
        {/* Render Active Sub-View */}
        {activeSubTab === 'sales' && (
          <SalesView
            sales={sales}
            onAddSale={handleAddSale}
            onRecordPayment={handleRecordPayment}
            tenant={tenant}
            currentUser={currentUser}
            matters={matters}
            initialActiveTab={initialSalesTab}
            onTabChange={onSalesTabChange}
          />
        )}

        {activeSubTab === 'transactions' && (
          <TransactionsView
            transactions={transactions}
            onAddTransaction={handleAddTransaction}
            tenant={tenant}
            currentUser={currentUser}
            matters={matters}
            initialCategory={initialTransactionsTab}
            onCategoryChange={onTransactionsTabChange}
          />
        )}

        {activeSubTab === 'books' && (
          <BooksOfAccountView
            tenant={tenant}
            currentUser={currentUser}
            matters={matters}
          />
        )}
      </Suspense>
    </div>
  );
};

export default FinanceSuite;
