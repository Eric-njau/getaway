import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Plus,
  Search,
  Filter,
  Download,
  Printer,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  CreditCard,
  Building,
  User,
  ArrowUpRight,
  Eye,
  Check,
  X,
  Repeat,
  FileSpreadsheet,
  FileMinus,
  Wallet,
  Calendar,
  Sparkles,
  Layers,
  ArrowRight,
  Percent
} from 'lucide-react';
import {
  FinanceSale,
  Tenant,
  User as AppUser,
  Matter,
  SalesSubTab,
  FinanceQuotation,
  FinanceEstimate,
  FinanceRecurringInvoice,
  FinanceCreditNote,
  FinancePaymentReceived,
  FinanceTaxRate,
} from '../../types';
import {
  MOCK_FINANCE_SALES,
  MOCK_FINANCE_QUOTATIONS,
  MOCK_FINANCE_ESTIMATES,
  MOCK_FINANCE_RECURRING,
  MOCK_FINANCE_CREDIT_NOTES,
  MOCK_FINANCE_PAYMENTS_RECEIVED,
  MOCK_FINANCE_TAX_RATES,
} from '../../data/mockFinanceData';
import { QuotationsTable } from './sales/QuotationsTable';
import { EstimatesTable } from './sales/EstimatesTable';
import { InvoicesTable } from './sales/InvoicesTable';
import { RecurringInvoicesTable } from './sales/RecurringInvoicesTable';
import { CreditNotesTable } from './sales/CreditNotesTable';
import { PaymentsReceivedTable } from './sales/PaymentsReceivedTable';
import { TaxRatesTable } from './sales/TaxRatesTable';
import {
  NewQuotationModal,
  NewEstimateModal,
  NewRecurringModal,
  NewCreditNoteModal,
  RecordPaymentModal,
  DocumentPreviewModal,
} from './sales/SalesModals';

interface SalesViewProps {
  sales: FinanceSale[];
  onAddSale: (newSale: FinanceSale) => void;
  onRecordPayment: (saleId: string, amount: number) => void;
  tenant: Tenant;
  currentUser: AppUser;
  matters: Matter[];
  quotations?: FinanceQuotation[];
  onAddQuotation?: (quote: FinanceQuotation) => void;
  estimates?: FinanceEstimate[];
  onAddEstimate?: (est: FinanceEstimate) => void;
  recurringProfiles?: FinanceRecurringInvoice[];
  onAddRecurringProfile?: (rec: FinanceRecurringInvoice) => void;
  creditNotes?: FinanceCreditNote[];
  onAddCreditNote?: (cn: FinanceCreditNote) => void;
  paymentsReceived?: FinancePaymentReceived[];
  onAddPaymentReceived?: (pay: FinancePaymentReceived) => void;
  initialActiveTab?: SalesSubTab;
  onTabChange?: (tab: SalesSubTab) => void;
}

export const SalesView: React.FC<SalesViewProps> = ({
  sales,
  onAddSale,
  onRecordPayment,
  tenant,
  currentUser,
  matters,
  quotations: initialQuotations,
  onAddQuotation,
  estimates: initialEstimates,
  onAddEstimate,
  recurringProfiles: initialRecurring,
  onAddRecurringProfile,
  creditNotes: initialCreditNotes,
  onAddCreditNote,
  paymentsReceived: initialPayments,
  onAddPaymentReceived,
  initialActiveTab = 'invoices',
  onTabChange,
}) => {
  // Active Sales Category Sub-Tab: quotation, estimates, invoice, recurring invoice, credit note, payment received, tax rates
  const [activeTab, setActiveTab] = useState<SalesSubTab>(initialActiveTab);

  useEffect(() => {
    if (initialActiveTab && initialActiveTab !== activeTab) {
      setActiveTab(initialActiveTab);
    }
  }, [initialActiveTab]);

  const handleSelectTab = (tab: SalesSubTab) => {
    setActiveTab(tab);
    if (onTabChange) {
      onTabChange(tab);
    }
    setStatusFilter('ALL');
    setSearchQuery('');
  };

  // Local state with fallbacks to rich mock data
  const [salesList, setSalesList] = useState<FinanceSale[]>(
    sales && sales.length > 0 ? sales : MOCK_FINANCE_SALES
  );

  useEffect(() => {
    if (sales && sales.length > 0) {
      setSalesList(sales);
    }
  }, [sales]);

  const [quotationsList, setQuotationsList] = useState<FinanceQuotation[]>(
    initialQuotations || MOCK_FINANCE_QUOTATIONS
  );
  const [estimatesList, setEstimatesList] = useState<FinanceEstimate[]>(
    initialEstimates || MOCK_FINANCE_ESTIMATES
  );
  const [recurringList, setRecurringList] = useState<FinanceRecurringInvoice[]>(
    initialRecurring || MOCK_FINANCE_RECURRING
  );
  const [creditNotesList, setCreditNotesList] = useState<FinanceCreditNote[]>(
    initialCreditNotes || MOCK_FINANCE_CREDIT_NOTES
  );
  const [paymentsList, setPaymentsList] = useState<FinancePaymentReceived[]>(
    initialPayments || MOCK_FINANCE_PAYMENTS_RECEIVED
  );
  const [taxRatesList, setTaxRatesList] = useState<FinanceTaxRate[]>(MOCK_FINANCE_TAX_RATES);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [practiceFilter, setPracticeFilter] = useState<string>('ALL');

  // Modals state
  const [showNewQuotationModal, setShowNewQuotationModal] = useState(false);
  const [showNewEstimateModal, setShowNewEstimateModal] = useState(false);
  const [showNewInvoiceModal, setShowNewInvoiceModal] = useState(false);
  const [showNewRecurringModal, setShowNewRecurringModal] = useState(false);
  const [showNewCreditNoteModal, setShowNewCreditNoteModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentSelectedSale, setPaymentSelectedSale] = useState<FinanceSale | null>(null);

  // Document Preview Modal
  const [previewDoc, setPreviewDoc] = useState<{
    isOpen: boolean;
    type: 'quotation' | 'estimate' | 'invoice' | 'recurring' | 'credit_note' | 'payment_received';
    data: any;
  }>({
    isOpen: false,
    type: 'invoice',
    data: null,
  });

  // Invoice creation form fields
  const [newClientName, setNewClientName] = useState('');
  const [newMatterId, setNewMatterId] = useState(matters[0]?.id || '');
  const [newFeeAmount, setNewFeeAmount] = useState('45000');
  const [newDisbursements, setNewDisbursements] = useState('1500');
  const [newDueDate, setNewDueDate] = useState('2026-10-31');
  const [newNotes, setNewNotes] = useState('');

  // ----------------------------------------------------
  // Handlers for Document Actions & Conversions
  // ----------------------------------------------------

  // Add Quotation
  const handleCreateQuotation = (newQuote: FinanceQuotation) => {
    setQuotationsList((prev) => [newQuote, ...prev]);
    if (onAddQuotation) onAddQuotation(newQuote);
  };

  // Convert Quotation -> Invoice
  const handleConvertQuoteToInvoice = (quote: FinanceQuotation) => {
    const newInvoice: FinanceSale = {
      id: `sale_${Date.now()}`,
      tenantId: tenant.id,
      invoiceNumber: `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      clientName: quote.clientName,
      matterNumber: quote.matterNumber || '2026-CONV-001',
      matterTitle: quote.matterTitle,
      practiceArea: quote.practiceArea,
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: quote.expiryDate,
      feeAmount: quote.feeAmount,
      disbursements: quote.disbursements,
      taxAmount: 0,
      totalAmount: quote.totalAmount,
      paidAmount: 0,
      balanceDue: quote.totalAmount,
      status: 'Pending',
      responsibleAttorney: quote.responsibleAttorney,
      notes: `Converted from Quotation proposal ${quote.quotationNumber}: ${quote.scopeOfWork}`,
    };

    onAddSale(newInvoice);

    // Update Quote status to Accepted
    setQuotationsList((prev) =>
      prev.map((q) => (q.id === quote.id ? { ...q, status: 'Accepted' } : q))
    );

    setActiveTab('invoices');
  };

  // Add Estimate
  const handleCreateEstimate = (newEst: FinanceEstimate) => {
    setEstimatesList((prev) => [newEst, ...prev]);
    if (onAddEstimate) onAddEstimate(newEst);
  };

  // Convert Estimate -> Invoice
  const handleConvertEstimateToInvoice = (est: FinanceEstimate) => {
    const newInvoice: FinanceSale = {
      id: `sale_${Date.now()}`,
      tenantId: tenant.id,
      invoiceNumber: `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      clientName: est.clientName,
      matterNumber: est.matterNumber || '2026-EST-001',
      matterTitle: est.matterTitle,
      practiceArea: est.practiceArea,
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: est.validUntil,
      feeAmount: est.feeAmount,
      disbursements: est.estimatedDisbursements,
      taxAmount: 0,
      totalAmount: est.totalAmount,
      paidAmount: 0,
      balanceDue: est.totalAmount,
      status: 'Pending',
      responsibleAttorney: est.responsibleAttorney,
      notes: `Billed from Estimate ${est.estimateNumber} (${est.estimatedHours} hrs @ $${est.hourlyRate}/hr)`,
    };

    onAddSale(newInvoice);

    // Mark estimate as Invoiced
    setEstimatesList((prev) =>
      prev.map((e) => (e.id === est.id ? { ...e, status: 'Invoiced' } : e))
    );

    setActiveTab('invoices');
  };

  // Add Recurring Profile
  const handleCreateRecurring = (newRec: FinanceRecurringInvoice) => {
    setRecurringList((prev) => [newRec, ...prev]);
    if (onAddRecurringProfile) onAddRecurringProfile(newRec);
  };

  // Run Recurring Cycle Now
  const handleRunRecurringCycleNow = (profile: FinanceRecurringInvoice) => {
    const newInvoice: FinanceSale = {
      id: `sale_${Date.now()}`,
      tenantId: tenant.id,
      invoiceNumber: `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      clientName: profile.clientName,
      matterNumber: '2026-RET-CYCLE',
      matterTitle: profile.matterTitle,
      practiceArea: profile.practiceArea,
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      feeAmount: profile.feeAmount,
      disbursements: profile.disbursements,
      taxAmount: 0,
      totalAmount: profile.totalAmount,
      paidAmount: 0,
      balanceDue: profile.totalAmount,
      status: 'Pending',
      responsibleAttorney: profile.responsibleAttorney,
      notes: `Scheduled ${profile.frequency} retainer billing cycle #${profile.completedCycles + 1} (${profile.profileName})`,
    };

    onAddSale(newInvoice);

    // Increment completed cycles
    setRecurringList((prev) =>
      prev.map((p) =>
        p.id === profile.id
          ? {
              ...p,
              completedCycles: p.completedCycles + 1,
              lastRunDate: new Date().toISOString().split('T')[0],
            }
          : p
      )
    );

    setActiveTab('invoices');
  };

  // Toggle Recurring Profile Status
  const handleToggleRecurringStatus = (profileId: string) => {
    setRecurringList((prev) =>
      prev.map((p) =>
        p.id === profileId
          ? { ...p, status: p.status === 'Active' ? 'Paused' : 'Active' }
          : p
      )
    );
  };

  // Add Credit Note
  const handleCreateCreditNote = (newCN: FinanceCreditNote) => {
    setCreditNotesList((prev) => [newCN, ...prev]);
    if (onAddCreditNote) onAddCreditNote(newCN);

    // If allocated to invoice, reduce invoice balanceDue
    if (newCN.allocatedToInvoice) {
      const targetSale = sales.find((s) => s.invoiceNumber === newCN.originalInvoiceNumber);
      if (targetSale) {
        const newBalance = Math.max(0, targetSale.balanceDue - newCN.creditAmount);
        onRecordPayment(targetSale.id, newCN.creditAmount);
      }
    }
  };

  // Apply Draft Credit Note
  const handleApplyCreditNote = (cn: FinanceCreditNote) => {
    setCreditNotesList((prev) =>
      prev.map((c) => (c.id === cn.id ? { ...c, status: 'Applied', allocatedToInvoice: true } : c))
    );

    const targetSale = sales.find((s) => s.invoiceNumber === cn.originalInvoiceNumber);
    if (targetSale) {
      onRecordPayment(targetSale.id, cn.creditAmount);
    }
  };

  // Record Payment Received
  const handleCreatePaymentReceived = (payment: FinancePaymentReceived) => {
    setPaymentsList((prev) => [payment, ...prev]);
    if (onAddPaymentReceived) onAddPaymentReceived(payment);

    // Update the invoice in sales
    const targetSale = sales.find((s) => s.invoiceNumber === payment.invoiceNumber);
    if (targetSale) {
      onRecordPayment(targetSale.id, payment.amount);
    }
  };

  // Standard Create Invoice
  const handleCreateInvoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetMatter = matters.find((m) => m.id === newMatterId);
    const fee = parseFloat(newFeeAmount) || 0;
    const disb = parseFloat(newDisbursements) || 0;
    const total = fee + disb;

    const newSaleItem: FinanceSale = {
      id: `sale_${Date.now()}`,
      tenantId: tenant.id,
      invoiceNumber: `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      clientName: newClientName || targetMatter?.clientName || 'Corporate Client',
      matterNumber: targetMatter?.matterNumber || '2026-GEN-001',
      matterTitle: targetMatter?.title || 'General Legal Representation',
      practiceArea: targetMatter?.practiceArea || 'Commercial Litigation',
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: newDueDate,
      feeAmount: fee,
      disbursements: disb,
      taxAmount: 0,
      totalAmount: total,
      paidAmount: 0,
      balanceDue: total,
      status: 'Pending',
      responsibleAttorney: currentUser.name,
      notes: newNotes,
    };

    onAddSale(newSaleItem);
    setShowNewInvoiceModal(false);
    setNewClientName('');
    setNewNotes('');
  };

  // ----------------------------------------------------
  // Metrics calculation depending on active sub-tab
  // ----------------------------------------------------
  const totalSalesAmount = sales.reduce((acc, s) => acc + s.totalAmount, 0);
  const totalCollected = sales.reduce((acc, s) => acc + s.paidAmount, 0);
  const totalOutstanding = sales.reduce((acc, s) => acc + s.balanceDue, 0);
  const overdueCount = sales.filter((s) => s.status === 'Overdue').length;

  const totalQuotedAmount = quotationsList.reduce((acc, q) => acc + q.totalAmount, 0);
  const acceptedQuotesCount = quotationsList.filter((q) => q.status === 'Accepted').length;

  const totalEstimatedBudget = estimatesList.reduce((acc, e) => acc + e.totalAmount, 0);
  const approvedEstimatesCount = estimatesList.filter((e) => e.status === 'Approved' || e.status === 'Invoiced').length;

  const totalRecurringMonthly = recurringList
    .filter((r) => r.status === 'Active')
    .reduce((acc, r) => acc + r.totalAmount, 0);

  const totalCreditsIssued = creditNotesList.reduce((acc, c) => acc + c.creditAmount, 0);

  const totalPaymentsRecorded = paymentsList.reduce((acc, p) => acc + p.amount, 0);

  // ----------------------------------------------------
  // Filtering for active tab
  // ----------------------------------------------------
  const filteredQuotations = quotationsList.filter((q) => {
    const matchesSearch =
      q.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.quotationNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.matterTitle.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPractice = practiceFilter === 'ALL' || q.practiceArea === practiceFilter;
    const matchesStatus = statusFilter === 'ALL' || q.status.toUpperCase() === statusFilter;
    return matchesSearch && matchesPractice && matchesStatus;
  });

  const filteredEstimates = estimatesList.filter((est) => {
    const matchesSearch =
      est.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      est.estimateNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      est.matterTitle.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPractice = practiceFilter === 'ALL' || est.practiceArea === practiceFilter;
    const matchesStatus = statusFilter === 'ALL' || est.status.toUpperCase() === statusFilter;
    return matchesSearch && matchesPractice && matchesStatus;
  });

  const filteredSales = sales.filter((sale) => {
    const matchesSearch =
      sale.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sale.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sale.matterTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sale.matterNumber.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'PAID' && (sale.status === 'Paid' || sale.status === 'Retainer Applied')) ||
      (statusFilter === 'PENDING' && (sale.status === 'Pending' || sale.status === 'Partially Paid')) ||
      (statusFilter === 'OVERDUE' && sale.status === 'Overdue');
    const matchesPractice = practiceFilter === 'ALL' || sale.practiceArea === practiceFilter;
    return matchesSearch && matchesStatus && matchesPractice;
  });

  const filteredRecurring = recurringList.filter((rec) => {
    const matchesSearch =
      rec.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rec.profileNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rec.profileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rec.matterTitle.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPractice = practiceFilter === 'ALL' || rec.practiceArea === practiceFilter;
    const matchesStatus = statusFilter === 'ALL' || rec.status.toUpperCase() === statusFilter;
    return matchesSearch && matchesPractice && matchesStatus;
  });

  const filteredCreditNotes = creditNotesList.filter((cn) => {
    const matchesSearch =
      cn.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cn.creditNoteNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cn.originalInvoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cn.matterTitle.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPractice = practiceFilter === 'ALL' || cn.practiceArea === practiceFilter;
    const matchesStatus = statusFilter === 'ALL' || cn.status.toUpperCase() === statusFilter;
    return matchesSearch && matchesPractice && matchesStatus;
  });

  const filteredPayments = paymentsList.filter((pay) => {
    const matchesSearch =
      pay.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pay.receiptNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pay.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pay.referenceNumber.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || pay.status.toUpperCase() === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Export active table to CSV
  const handleExportCSV = () => {
    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    let filenamePrefix = 'sales_ledger';

    if (activeTab === 'quotations') {
      filenamePrefix = 'quotations_register';
      headers = ['Quote #', 'Client', 'Matter', 'Practice Area', 'Issue Date', 'Expiry Date', 'Fee', 'Disb', 'Total', 'Status'];
      rows = filteredQuotations.map((q) => [
        q.quotationNumber,
        `"${q.clientName}"`,
        `"${q.matterTitle}"`,
        q.practiceArea,
        q.issueDate,
        q.expiryDate,
        q.feeAmount,
        q.disbursements,
        q.totalAmount,
        q.status,
      ]);
    } else if (activeTab === 'estimates') {
      filenamePrefix = 'estimates_register';
      headers = ['Estimate #', 'Client', 'Matter', 'Hours', 'Rate', 'Total Budget', 'Valid Until', 'Status'];
      rows = filteredEstimates.map((e) => [
        e.estimateNumber,
        `"${e.clientName}"`,
        `"${e.matterTitle}"`,
        e.estimatedHours,
        e.hourlyRate,
        e.totalAmount,
        e.validUntil,
        e.status,
      ]);
    } else if (activeTab === 'invoices') {
      filenamePrefix = 'invoices_sales_ledger';
      headers = ['Invoice #', 'Client', 'Matter', 'Practice Area', 'Issue Date', 'Due Date', 'Total Amount', 'Paid Amount', 'Balance Due', 'Status'];
      rows = filteredSales.map((s) => [
        s.invoiceNumber,
        `"${s.clientName}"`,
        `"${s.matterTitle}"`,
        s.practiceArea,
        s.issueDate,
        s.dueDate,
        s.totalAmount,
        s.paidAmount,
        s.balanceDue,
        s.status,
      ]);
    } else if (activeTab === 'recurring') {
      filenamePrefix = 'recurring_retainer_profiles';
      headers = ['Profile #', 'Profile Name', 'Client', 'Frequency', 'Amount', 'Next Run', 'Completed Cycles', 'Status'];
      rows = filteredRecurring.map((r) => [
        r.profileNumber,
        `"${r.profileName}"`,
        `"${r.clientName}"`,
        r.frequency,
        r.totalAmount,
        r.nextRunDate,
        r.completedCycles,
        r.status,
      ]);
    } else if (activeTab === 'credit_notes') {
      filenamePrefix = 'credit_notes_register';
      headers = ['Credit Note #', 'Original Invoice', 'Client', 'Date', 'Reason', 'Credit Amount', 'Status'];
      rows = filteredCreditNotes.map((c) => [
        c.creditNoteNumber,
        c.originalInvoiceNumber,
        `"${c.clientName}"`,
        c.issueDate,
        c.reason,
        c.creditAmount,
        c.status,
      ]);
    } else if (activeTab === 'payments_received') {
      filenamePrefix = 'payments_received_receipts';
      headers = ['Receipt #', 'Invoice Ref', 'Client', 'Payment Date', 'Method', 'Ref #', 'Account', 'Amount', 'Status'];
      rows = filteredPayments.map((p) => [
        p.receiptNumber,
        p.invoiceNumber,
        `"${p.clientName}"`,
        p.paymentDate,
        p.paymentMethod,
        p.referenceNumber,
        p.depositedToAccount,
        p.amount,
        p.status,
      ]);
    }

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${filenamePrefix}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">

      {/* Render Table Corresponding to Selected Sales Sub-Tab */}
      {activeTab === 'quotations' && (
        <QuotationsTable
          quotations={quotationsList}
          onViewQuote={(quote) => setPreviewDoc({ isOpen: true, type: 'quotation', data: quote })}
          onConvertToInvoice={handleConvertQuoteToInvoice}
          onUpdateStatus={(quoteId, newStatus) =>
            setQuotationsList((prev) =>
              prev.map((q) => (q.id === quoteId ? { ...q, status: newStatus } : q))
            )
          }
          onNewQuotation={() => setShowNewQuotationModal(true)}
          onDeleteQuote={(quoteId) =>
            setQuotationsList((prev) => prev.filter((q) => q.id !== quoteId))
          }
        />
      )}

      {activeTab === 'estimates' && (
        <EstimatesTable
          estimates={estimatesList}
          onViewEstimate={(est) => setPreviewDoc({ isOpen: true, type: 'estimate', data: est })}
          onConvertToInvoice={handleConvertEstimateToInvoice}
          onUpdateStatus={(estId, newStatus) =>
            setEstimatesList((prev) =>
              prev.map((e) => (e.id === estId ? { ...e, status: newStatus } : e))
            )
          }
          onNewEstimate={() => setShowNewEstimateModal(true)}
          onDeleteEstimate={(estId) =>
            setEstimatesList((prev) => prev.filter((e) => e.id !== estId))
          }
        />
      )}

      {activeTab === 'invoices' && (
        <InvoicesTable
          sales={salesList}
          onViewInvoice={(sale) => setPreviewDoc({ isOpen: true, type: 'invoice', data: sale })}
          onOpenPaymentModal={(sale) => {
            setPaymentSelectedSale(sale);
            setShowPaymentModal(true);
          }}
          onNewInvoice={() => setShowNewInvoiceModal(true)}
          onDeleteInvoice={(saleId) => setSalesList((prev) => prev.filter((s) => s.id !== saleId))}
          onUpdateStatus={(saleId, newStatus) =>
            setSalesList((prev) =>
              prev.map((s) => (s.id === saleId ? { ...s, status: newStatus } : s))
            )
          }
        />
      )}

      {activeTab === 'recurring' && (
        <RecurringInvoicesTable
          recurringProfiles={filteredRecurring}
          onViewProfile={(profile) => setPreviewDoc({ isOpen: true, type: 'recurring', data: profile })}
          onRunCycleNow={handleRunRecurringCycleNow}
          onToggleStatus={handleToggleRecurringStatus}
          onNewRecurring={(newProfile) => setRecurringList((prev) => [newProfile, ...prev])}
          onDeleteRecurring={(id) => setRecurringList((prev) => prev.filter((r) => r.id !== id))}
          onUpdateStatus={(id, newStatus) =>
            setRecurringList((prev) =>
              prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
            )
          }
        />
      )}

      {activeTab === 'credit_notes' && (
        <CreditNotesTable
          creditNotes={filteredCreditNotes}
          onViewCreditNote={(cn) => setPreviewDoc({ isOpen: true, type: 'credit_note', data: cn })}
          onApplyCreditNote={handleApplyCreditNote}
        />
      )}

      {activeTab === 'payments_received' && (
        <PaymentsReceivedTable
          payments={filteredPayments}
          onViewReceipt={(pay) => setPreviewDoc({ isOpen: true, type: 'payment_received', data: pay })}
        />
      )}

      {activeTab === 'tax_rates' && (
        <TaxRatesTable
          taxRates={taxRatesList}
          onAddTaxRate={(newRate) => setTaxRatesList((prev) => [newRate, ...prev])}
          onUpdateTaxRate={(updated) =>
            setTaxRatesList((prev) =>
              prev.map((r) => {
                if (updated.isDefault && r.id !== updated.id) {
                  return { ...r, isDefault: false };
                }
                return r.id === updated.id ? updated : r;
              })
            )
          }
          onDeleteTaxRate={(id) => setTaxRatesList((prev) => prev.filter((r) => r.id !== id))}
          tenant={tenant}
          currentUser={currentUser}
        />
      )}

      {/* ---------------------------------------------------- */}
      {/* Modals */}
      {/* ---------------------------------------------------- */}

      {/* 1. New Quotation Modal */}
      <NewQuotationModal
        isOpen={showNewQuotationModal}
        onClose={() => setShowNewQuotationModal(false)}
        onSubmit={handleCreateQuotation}
        matters={matters}
        tenant={tenant}
        currentUser={currentUser}
      />

      {/* 2. New Estimate Modal */}
      <NewEstimateModal
        isOpen={showNewEstimateModal}
        onClose={() => setShowNewEstimateModal(false)}
        onSubmit={handleCreateEstimate}
        matters={matters}
        tenant={tenant}
        currentUser={currentUser}
      />

      {/* 3. New Invoice Modal */}
      {showNewInvoiceModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#161722] border border-[#262838] rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#262838] pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">Generate New Sales Invoice</h3>
                <p className="text-xs text-slate-400 mt-0.5">Post new fee billing to accounts receivable</p>
              </div>
              <button
                onClick={() => setShowNewInvoiceModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoiceSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Select Matter</label>
                <select
                  value={newMatterId}
                  onChange={(e) => {
                    setNewMatterId(e.target.value);
                    const selected = matters.find((m) => m.id === e.target.value);
                    if (selected) setNewClientName(selected.clientName);
                  }}
                  className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                >
                  {matters.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.matterNumber} - {m.title} ({m.clientName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Client Legal Entity</label>
                <input
                  type="text"
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder="e.g. Apex Health Holdings, Inc."
                  className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Professional Fees ($)</label>
                  <input
                    type="number"
                    value={newFeeAmount}
                    onChange={(e) => setNewFeeAmount(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-[#202230] text-white font-mono border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Disbursements ($)</label>
                  <input
                    type="number"
                    value={newDisbursements}
                    onChange={(e) => setNewDisbursements(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-[#202230] text-white font-mono border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Due Date</label>
                <input
                  type="date"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Invoice Notes / Billing Narrative</label>
                <textarea
                  rows={3}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="e.g. Trial preparation and research for Motion to Compel..."
                  className="w-full p-2.5 rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-[#262838]">
                <button
                  type="button"
                  onClick={() => setShowNewInvoiceModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#202230]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-semibold shadow-lg shadow-cyan-500/20"
                >
                  Issue Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. New Recurring Retainer Profile Modal */}
      <NewRecurringModal
        isOpen={showNewRecurringModal}
        onClose={() => setShowNewRecurringModal(false)}
        onSubmit={handleCreateRecurring}
        matters={matters}
        tenant={tenant}
        currentUser={currentUser}
      />

      {/* 5. New Credit Note Modal */}
      <NewCreditNoteModal
        isOpen={showNewCreditNoteModal}
        onClose={() => setShowNewCreditNoteModal(false)}
        onSubmit={handleCreateCreditNote}
        sales={sales}
        tenant={tenant}
        currentUser={currentUser}
      />

      {/* 6. Record Payment Modal */}
      <RecordPaymentModal
        isOpen={showPaymentModal}
        onClose={() => {
          setShowPaymentModal(false);
          setPaymentSelectedSale(null);
        }}
        onSubmit={handleCreatePaymentReceived}
        sales={sales}
        preselectedSale={paymentSelectedSale}
        tenant={tenant}
        currentUser={currentUser}
      />

      {/* 7. Generic Document Preview / Print Modal */}
      <DocumentPreviewModal
        isOpen={previewDoc.isOpen}
        onClose={() => setPreviewDoc({ isOpen: false, type: 'invoice', data: null })}
        documentType={previewDoc.type}
        data={previewDoc.data}
        tenant={tenant}
        currentUser={currentUser}
      />
    </div>
  );
};

export default SalesView;
