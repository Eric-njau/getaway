import React, { useState, useEffect, Suspense, lazy } from 'react';
import {
  Lock,
  ShieldCheck,
  Building2,
  KeyRound,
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
}) => {
  const [activeSubTab, setActiveSubTab] = useState<FinanceSubTab>(initialSubTab);

  // Dynamic Finance State collections
  const [sales, setSales] = useState<FinanceSale[]>(MOCK_FINANCE_SALES);
  const [transactions, setTransactions] = useState<FinanceGeneralTransaction[]>(
    MOCK_FINANCE_TRANSACTIONS
  );

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const handleAddSale = (newSale: FinanceSale) => {
    setSales((prev) => [newSale, ...prev]);
  };

  const handleRecordPayment = (saleId: string, amount: number) => {
    setSales((prev) =>
      prev.map((s) => {
        if (s.id === saleId) {
          const newPaid = s.paidAmount + amount;
          const newBalance = Math.max(0, s.totalAmount - newPaid);
          return {
            ...s,
            paidAmount: newPaid,
            balanceDue: newBalance,
            status: newBalance === 0 ? 'Paid' : 'Partially Paid',
          };
        }
        return s;
      })
    );
  };

  const handleAddTransaction = (newTx: FinanceGeneralTransaction) => {
    setTransactions((prev) => [newTx, ...prev]);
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
