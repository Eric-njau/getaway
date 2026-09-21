import React, { useState, useEffect } from 'react';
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
import { SalesView } from './SalesView';
import { TransactionsView } from './TransactionsView';
import { BooksOfAccountView } from './BooksOfAccountView';
import { WorkInProgressView } from './WorkInProgressView';
import { TrustAccountsView } from './TrustAccountsView';
import { LegalKPIsView } from './LegalKPIsView';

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

  const handleConvertWipToSale = (newSale: FinanceSale) => {
    setSales((prev) => [newSale, ...prev]);
  };

  return (
    <div className="space-y-6">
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
        />
      )}

      {activeSubTab === 'wip' && (
        <WorkInProgressView
          tenant={tenant}
          currentUser={currentUser}
          matters={matters}
          onConvertWipToSale={handleConvertWipToSale}
        />
      )}

      {activeSubTab === 'trust' && (
        <TrustAccountsView
          tenant={tenant}
          currentUser={currentUser}
          matters={matters}
          transactions={trustTransactions}
          onProcessTransaction={onProcessTrustTransaction}
        />
      )}

      {activeSubTab === 'kpis' && (
        <LegalKPIsView
          tenant={tenant}
          currentUser={currentUser}
        />
      )}
    </div>
  );
};

export default FinanceSuite;
