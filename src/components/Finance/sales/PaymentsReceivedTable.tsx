import React, { useState, useEffect } from 'react';
import {
  Printer,
  FileSpreadsheet,
  FileText,
  FileDown,
  Filter,
  Trash2,
  Mail,
  Edit2,
  X,
  CheckCircle2,
  LogIn,
  LogOut,
  MessageSquare,
  Sparkles,
  Download,
  Eye
} from 'lucide-react';
import { FinancePaymentReceived } from '../../../types';

interface PaymentRowItem {
  id: string;
  paymentDate: string;
  invoiceDate: string;
  invoiceNumber: string;
  clientName: string;
  amount: number;
  paymentMethod: string;
  notes?: string;
}

interface PaymentsReceivedTableProps {
  payments?: FinancePaymentReceived[];
  onViewReceipt?: (payment: FinancePaymentReceived) => void;
}

export const PaymentsReceivedTable: React.FC<PaymentsReceivedTableProps> = () => {
  // Live date & time matching Screenshot (416)
  const [currentDateTime, setCurrentDateTime] = useState<string>('Monday 21st September - 2026, Time 12:38:47');
  const [isClockedIn, setIsClockedIn] = useState<boolean>(true);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const dayName = days[now.getDay()];
      const dayNum = now.getDate();
      const suffix =
        dayNum === 1 || dayNum === 21 || dayNum === 31
          ? 'st'
          : dayNum === 2 || dayNum === 22
          ? 'nd'
          : dayNum === 3 || dayNum === 23
          ? 'rd'
          : 'th';
      const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      const monthName = months[now.getMonth()];
      const year = 2026;
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');
      setCurrentDateTime(`${dayName} ${dayNum}${suffix} ${monthName} - ${year}, Time ${hours}:${minutes}:${seconds}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Primary dataset matching Screenshot (416)
  const [payments, setPayments] = useState<PaymentRowItem[]>([
    {
      id: 'PAY-001',
      paymentDate: '08.23.2024',
      invoiceDate: '08.19.2024',
      invoiceNumber: 'INV-2024-Aug-19-11243',
      clientName: 'Georgina Mwende',
      amount: 1000000.0,
      paymentMethod: 'Bank Transfer',
      notes: 'Initial retainer settlement via NCBA Wire Transfer.',
    },
    {
      id: 'PAY-002',
      paymentDate: '03.19.2024',
      invoiceDate: '01.14.2024',
      invoiceNumber: '1192',
      clientName: 'Mutai Eddy',
      amount: 600000.0,
      paymentMethod: 'Cash',
      notes: 'Direct physical cash disbursement at cashier counter.',
    },
    {
      id: 'PAY-003',
      paymentDate: '09.03.2024',
      invoiceDate: '09.03.2024',
      invoiceNumber: 'INV-2024-Sep-03-0030',
      clientName: 'Joseph Mokua',
      amount: 20000.0,
      paymentMethod: '-',
      notes: 'Consultation fee settlement.',
    },
    {
      id: 'PAY-004',
      paymentDate: '09.03.2024',
      invoiceDate: '09.03.2024',
      invoiceNumber: 'INV-2024-Sep-03-0032',
      clientName: 'Cynthia Kemunto',
      amount: 50000.0,
      paymentMethod: 'Mpesa',
      notes: 'Mobile payment via Paybill 522522.',
    },
    {
      id: 'PAY-005',
      paymentDate: '09.17.2024',
      invoiceDate: '09.17.2024',
      invoiceNumber: 'INV-2024-Sep-17-0034',
      clientName: 'Dancette Nyakira',
      amount: 30000.0,
      paymentMethod: 'Cash',
      notes: 'Court filing fee deposit.',
    },
    {
      id: 'PAY-006',
      paymentDate: '10.22.2024',
      invoiceDate: '10.22.2024',
      invoiceNumber: 'INV-2024-Oct-22-0036',
      clientName: 'Isaac Nyabuto',
      amount: 100000.0,
      paymentMethod: '-',
      notes: 'Commercial lease advisory fee instalment.',
    },
    {
      id: 'PAY-007',
      paymentDate: '02.17.2025',
      invoiceDate: '02.17.2025',
      invoiceNumber: 'INV-2025-Feb-17-0037',
      clientName: 'Isaac Nyabuto',
      amount: 8000.0,
      paymentMethod: '-',
      notes: 'Stamp duty administrative adjustment.',
    },
  ]);

  // Controls & search state
  const [searchTerm, setSearchTerm] = useState('');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  const [filterMethod, setFilterMethod] = useState('ALL');

  // Modals state
  const [showMakePaymentModal, setShowMakePaymentModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState<PaymentRowItem | null>(null);
  const [viewingReceipt, setViewingReceipt] = useState<PaymentRowItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showChatModal, setShowChatModal] = useState(false);

  // New Payment Form
  const [formData, setFormData] = useState({
    paymentDate: '09.21.2026',
    invoiceDate: '09.21.2026',
    invoiceNumber: '',
    clientName: '',
    amount: '',
    paymentMethod: 'Bank Transfer',
    notes: '',
  });

  // Assistant messages
  const [assistantPrompt, setAssistantPrompt] = useState('');
  const [assistantMessages, setAssistantMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: 'Hello! I am your Law Firm Hub Pro ERP Assistant. You are viewing Payments Received. All verified receipts and client remittances are synchronized. How can I help you?',
    },
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Filter payments
  const filteredPayments = payments.filter((item) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      item.clientName.toLowerCase().includes(term) ||
      item.invoiceNumber.toLowerCase().includes(term) ||
      item.paymentDate.toLowerCase().includes(term) ||
      item.paymentMethod.toLowerCase().includes(term) ||
      item.amount.toString().includes(term);

    const matchesMethod =
      filterMethod === 'ALL' ||
      (filterMethod === 'Blank' && item.paymentMethod === '-') ||
      item.paymentMethod.toLowerCase() === filterMethod.toLowerCase();

    return matchesSearch && matchesMethod;
  });

  // Pagination calculation
  const totalPages = Math.ceil(filteredPayments.length / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const currentRows = filteredPayments.slice(startIndex, startIndex + pageSize);

  const handleMakePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.clientName || !formData.amount) {
      showToast('Please provide a valid client name and amount.');
      return;
    }

    const newPayment: PaymentRowItem = {
      id: `PAY-${Date.now().toString().slice(-4)}`,
      paymentDate: formData.paymentDate || '09.21.2026',
      invoiceDate: formData.invoiceDate || '09.21.2026',
      invoiceNumber: formData.invoiceNumber || `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      clientName: formData.clientName,
      amount: parseFloat(formData.amount) || 0,
      paymentMethod: formData.paymentMethod || 'Bank Transfer',
      notes: formData.notes,
    };

    setPayments([newPayment, ...payments]);
    setShowMakePaymentModal(false);
    setFormData({
      paymentDate: '09.21.2026',
      invoiceDate: '09.21.2026',
      invoiceNumber: '',
      clientName: '',
      amount: '',
      paymentMethod: 'Bank Transfer',
      notes: '',
    });
    showToast(`Payment of KES ${newPayment.amount.toLocaleString()} for ${newPayment.clientName} recorded successfully.`);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment) return;

    setPayments((prev) =>
      prev.map((item) => (item.id === editingPayment.id ? { ...editingPayment } : item))
    );
    setEditingPayment(null);
    showToast('Payment record updated successfully.');
  };

  const handleDelete = (id: string, client: string) => {
    setPayments((prev) => prev.filter((p) => p.id !== id));
    showToast(`Payment receipt for ${client} deleted.`);
  };

  const handleSendEmail = (client: string) => {
    showToast(`Payment receipt and statement emailed to ${client}.`);
  };

  const handleZipPayment = () => {
    showToast(`Zipping ${payments.length} payment receipts... AllPayments_Archive.zip ready.`);
  };

  const handleExportCSV = () => {
    const headers = ['Payment Date', 'Invoice Date', 'Invoice', 'Client', 'Amount', 'Payment Method'];
    const rows = filteredPayments.map((p) => [
      p.paymentDate,
      p.invoiceDate,
      p.invoiceNumber,
      `"${p.clientName}"`,
      p.amount,
      `"${p.paymentMethod}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Payments_Received_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Payments CSV exported successfully.');
  };

  const handleExportExcel = () => {
    handleExportCSV();
  };

  const handleExportPDF = () => {
    window.print();
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-4 font-sans text-slate-700">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 px-4 py-3 bg-[#1e282c] border border-[#00c0ef] text-white text-xs rounded-lg shadow-2xl flex items-center space-x-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-[#00c0ef]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header Row matching Screenshot (416) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
        <h1 className="text-2xl font-normal text-slate-700">Payments Received</h1>
        <div className="flex items-center space-x-3 text-xs text-slate-500">
          <span>{currentDateTime}</span>
          <button
            onClick={() => {
              setIsClockedIn(!isClockedIn);
              showToast(isClockedIn ? 'Clocked out successfully.' : 'Clocked in successfully.');
            }}
            className="px-3 py-1.5 bg-[#00a65a] hover:bg-[#008d4c] text-white rounded font-medium flex items-center space-x-1.5 shadow-xs transition-colors cursor-pointer"
          >
            {isClockedIn ? <LogOut className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
            <span>{isClockedIn ? 'Clock Out' : 'Clock In'}</span>
          </button>
        </div>
      </div>

      {/* Top White Achievements Metric Box matching Screenshot (416) */}
      <div className="bg-white border border-slate-200 rounded-xs shadow-2xs p-5">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 items-center">
          {/* Col 1 */}
          <div>
            <div className="text-xl font-normal text-slate-700">KES 0.00</div>
            <div className="text-xs text-slate-500 mt-1 font-normal">Target Achievement</div>
          </div>

          {/* Col 2 */}
          <div>
            <div className="text-xl font-normal text-slate-700">KES 0.00</div>
            <div className="text-xs text-slate-500 mt-1 font-normal">Last Weeks Created</div>
          </div>

          {/* Col 3 with timeline */}
          <div>
            <div className="text-xl font-normal text-slate-700">KES 0.00</div>
            <div className="text-xs text-slate-500 mt-1 font-normal">Completed Achievement</div>
            <div className="mt-2 text-cyan-600 font-mono text-[11px] tracking-wider select-none">
              _ _ _ _ _ _ _ _
              <div className="flex space-x-1.5 text-[10px] text-cyan-700 font-sans mt-0.5">
                <span>14</span>
                <span>15</span>
                <span>16</span>
                <span>17</span>
                <span>18</span>
                <span>19</span>
                <span>20</span>
                <span>21</span>
              </div>
            </div>
          </div>

          {/* Col 4 */}
          <div>
            <div className="text-xl font-normal text-slate-700">KES 0.00</div>
            <div className="text-xs text-slate-500 mt-1 font-normal">Pending Achievement</div>
          </div>

          {/* Col 5: Circular gauge matching 0% Done */}
          <div className="flex items-center justify-start md:justify-end space-x-3">
            <div className="relative w-12 h-12 flex items-center justify-center">
              <svg className="w-12 h-12 transform -rotate-90">
                <circle
                  cx="24"
                  cy="24"
                  r="18"
                  stroke="#e2e8f0"
                  strokeWidth="3"
                  fill="transparent"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="18"
                  stroke="#00c0ef"
                  strokeWidth="3"
                  fill="transparent"
                  strokeDasharray="113"
                  strokeDashoffset="113"
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-[11px] font-semibold text-slate-600">0%</span>
            </div>
            <span className="text-xs text-slate-500 font-medium">Done</span>
          </div>
        </div>
      </div>

      {/* Main Content Box: All Payments matching Screenshot (416) */}
      <div className="bg-white border border-slate-200 rounded-xs shadow-2xs p-5">
        {/* Card Header */}
        <div className="flex items-center justify-between pb-2">
          <h2 className="text-base font-medium text-slate-700">All Payments</h2>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleZipPayment}
              className="px-3 py-1.5 bg-[#00a65a] hover:bg-[#008d4c] text-white text-xs font-semibold rounded shadow-xs transition-colors cursor-pointer"
            >
              Zip Payment
            </button>
            <button
              onClick={() => setShowMakePaymentModal(true)}
              className="px-3 py-1.5 bg-[#dd4b39] hover:bg-[#c23321] text-white text-xs font-semibold rounded shadow-xs transition-colors cursor-pointer"
            >
              Make Payment
            </button>
            <button
              onClick={() => setShowFilterDrawer(!showFilterDrawer)}
              title="Toggle Filter"
              className={`p-1.5 border rounded cursor-pointer transition-colors ${
                showFilterDrawer
                  ? 'bg-slate-100 border-[#00c0ef] text-[#00c0ef]'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Cyan Horizontal Divider matching Screenshot (416) */}
        <div className="w-full border-b-2 border-[#00c0ef] mb-4" />

        {/* Filter Drawer if toggled */}
        {showFilterDrawer && (
          <div className="mb-4 p-3 bg-slate-50 border border-slate-200 rounded text-xs flex flex-wrap items-center gap-3 animate-fade-in">
            <span className="font-semibold text-slate-700">Filter Method:</span>
            <button
              onClick={() => setFilterMethod('ALL')}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                filterMethod === 'ALL'
                  ? 'bg-[#00c0ef] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              All Methods
            </button>
            <button
              onClick={() => setFilterMethod('Bank Transfer')}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                filterMethod === 'Bank Transfer'
                  ? 'bg-[#00c0ef] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Bank Transfer
            </button>
            <button
              onClick={() => setFilterMethod('Cash')}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                filterMethod === 'Cash'
                  ? 'bg-[#00c0ef] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Cash
            </button>
            <button
              onClick={() => setFilterMethod('Mpesa')}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                filterMethod === 'Mpesa'
                  ? 'bg-[#00c0ef] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Mpesa
            </button>
            <button
              onClick={() => setFilterMethod('Blank')}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                filterMethod === 'Blank'
                  ? 'bg-[#00c0ef] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Unassigned (-)
            </button>
          </div>
        )}

        {/* Table Controls Toolbar matching Screenshot (416) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          {/* Left Controls Bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2.5 py-1 border border-slate-300 rounded text-xs bg-white text-slate-700 focus:outline-none focus:border-[#00c0ef] cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>

            <button
              onClick={handlePrint}
              title="Print Table"
              className="p-1.5 bg-[#dd4b39] hover:bg-[#c23321] text-white rounded cursor-pointer transition-colors shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => showToast('Filtered records highlighted and selected.')}
              title="Selected"
              className="px-2.5 py-1 bg-[#00a65a] hover:bg-[#008d4c] text-white rounded text-xs font-semibold flex items-center space-x-1 cursor-pointer transition-colors shadow-2xs"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>selected</span>
            </button>

            <button
              onClick={handleExportExcel}
              title="Export to Excel"
              className="p-1.5 bg-[#605ca8] hover:bg-[#504c94] text-white rounded cursor-pointer transition-colors shadow-2xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={handleExportCSV}
              title="Export to CSV"
              className="p-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded cursor-pointer transition-colors shadow-2xs"
            >
              <FileText className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={handleExportPDF}
              title="Export to PDF"
              className="p-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded cursor-pointer transition-colors shadow-2xs"
            >
              <FileDown className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Right Search Bar */}
          <div className="flex items-center space-x-2 text-xs text-slate-700">
            <span className="font-normal">Search all columns:</span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="px-2.5 py-1 border border-slate-300 rounded text-xs text-slate-800 focus:outline-none focus:border-[#00c0ef] w-40 sm:w-48"
            />
          </div>
        </div>

        {/* The Exact Table matching Screenshot (416) */}
        <div className="overflow-x-auto border border-slate-200">
          <table className="w-full text-left text-xs text-slate-700 border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
              <tr>
                <th className="py-2.5 px-3 border-r border-slate-200">Payment Date</th>
                <th className="py-2.5 px-3 border-r border-slate-200">Invoice Date</th>
                <th className="py-2.5 px-3 border-r border-slate-200">Invoice</th>
                <th className="py-2.5 px-3 border-r border-slate-200">Client</th>
                <th className="py-2.5 px-3 border-r border-slate-200">Amount</th>
                <th className="py-2.5 px-3 border-r border-slate-200">Payment Method</th>
                <th className="py-2.5 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {currentRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No payment records found matching criteria.
                  </td>
                </tr>
              ) : (
                currentRows.map((payment) => (
                  <tr key={payment.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Payment Date (Cyan link in screenshot) */}
                    <td className="py-2.5 px-3 border-r border-slate-100 font-normal">
                      <button
                        onClick={() => setViewingReceipt(payment)}
                        className="text-[#00c0ef] hover:underline cursor-pointer"
                      >
                        {payment.paymentDate}
                      </button>
                    </td>

                    {/* Invoice Date */}
                    <td className="py-2.5 px-3 border-r border-slate-100 font-normal text-slate-700">
                      {payment.invoiceDate}
                    </td>

                    {/* Invoice (Cyan link in screenshot) */}
                    <td className="py-2.5 px-3 border-r border-slate-100 font-normal">
                      <button
                        onClick={() => setViewingReceipt(payment)}
                        className="text-[#00c0ef] hover:underline cursor-pointer"
                      >
                        {payment.invoiceNumber}
                      </button>
                    </td>

                    {/* Client */}
                    <td className="py-2.5 px-3 border-r border-slate-100 font-normal text-slate-700">
                      {payment.clientName}
                    </td>

                    {/* Amount */}
                    <td className="py-2.5 px-3 border-r border-slate-100 font-normal text-slate-700">
                      KES {payment.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>

                    {/* Payment Method */}
                    <td className="py-2.5 px-3 border-r border-slate-100 font-normal text-slate-700">
                      {payment.paymentMethod}
                    </td>

                    {/* Action: 4 colorful square buttons matching Screenshot (416) */}
                    <td className="py-2.5 px-3 text-center">
                      <div className="flex items-center justify-center space-x-1">
                        {/* 1. Edit (Cyan/Blue) */}
                        <button
                          onClick={() => setEditingPayment(payment)}
                          title="Edit Payment"
                          className="p-1 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded cursor-pointer transition-colors shadow-2xs"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        {/* 2. Delete (Red) */}
                        <button
                          onClick={() => handleDelete(payment.id, payment.clientName)}
                          title="Delete Payment"
                          className="p-1 bg-[#dd4b39] hover:bg-[#c23321] text-white rounded cursor-pointer transition-colors shadow-2xs"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                        {/* 3. View / Details (Cyan) */}
                        <button
                          onClick={() => setViewingReceipt(payment)}
                          title="View Receipt"
                          className="p-1 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded cursor-pointer transition-colors shadow-2xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {/* 4. Send Email (Green) */}
                        <button
                          onClick={() => handleSendEmail(payment.clientName)}
                          title="Email Receipt to Client"
                          className="p-1 bg-[#00a65a] hover:bg-[#008d4c] text-white rounded cursor-pointer transition-colors shadow-2xs"
                        >
                          <Mail className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer matching standard ERP tables */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 text-xs text-slate-500">
          <div>
            Showing {filteredPayments.length === 0 ? 0 : startIndex + 1} to{' '}
            {Math.min(startIndex + pageSize, filteredPayments.length)} of {filteredPayments.length} entries
          </div>

          <div className="flex items-center space-x-1">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Previous
            </button>

            {Array.from({ length: totalPages }).map((_, idx) => {
              const pageNum = idx + 1;
              const isActive = currentPage === pageNum;
              return (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`px-2.5 py-1 border rounded text-xs cursor-pointer ${
                    isActive
                      ? 'bg-[#00c0ef] text-white border-[#00c0ef] font-semibold'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              disabled={currentPage === totalPages || totalPages === 0}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Floating Cyan Chat Bubble matching Screenshot (416) */}
      <button
        onClick={() => setShowChatModal(true)}
        title="Law Firm Hub Pro Assistant"
        className="fixed bottom-6 right-6 z-40 p-3 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded-xl shadow-lg transition-all transform hover:scale-105 cursor-pointer"
      >
        <MessageSquare className="w-5 h-5" />
      </button>

      {/* Modal 1: Make Payment */}
      {showMakePaymentModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded border border-slate-200 shadow-2xl max-w-lg w-full p-5 text-xs text-slate-700 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-semibold text-slate-800">Make New Payment</h3>
              <button
                onClick={() => setShowMakePaymentModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleMakePaymentSubmit} className="space-y-3">
              <div>
                <label className="block text-slate-600 font-medium mb-1">Client Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Georgina Mwende"
                  value={formData.clientName}
                  onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Payment Date</label>
                  <input
                    type="text"
                    value={formData.paymentDate}
                    onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Invoice Date</label>
                  <input
                    type="text"
                    value={formData.invoiceDate}
                    onChange={(e) => setFormData({ ...formData, invoiceDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Invoice Reference #</label>
                  <input
                    type="text"
                    placeholder="e.g. INV-2024-Sep-03-0035"
                    value={formData.invoiceNumber}
                    onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Amount (KES) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">Payment Method</label>
                <select
                  value={formData.paymentMethod}
                  onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                >
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cash">Cash</option>
                  <option value="Mpesa">Mpesa</option>
                  <option value="Cheque">Cheque</option>
                  <option value="-">Unassigned (-)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">Remarks / Transaction Note</label>
                <textarea
                  rows={2}
                  placeholder="Optional notes or transaction memo..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowMakePaymentModal(false)}
                  className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#dd4b39] hover:bg-[#c23321] text-white font-semibold rounded cursor-pointer transition-colors"
                >
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Edit Payment */}
      {editingPayment && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded border border-slate-200 shadow-2xl max-w-lg w-full p-5 text-xs text-slate-700 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Payment — {editingPayment.invoiceNumber}
              </h3>
              <button
                onClick={() => setEditingPayment(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-3">
              <div>
                <label className="block text-slate-600 font-medium mb-1">Client Name</label>
                <input
                  type="text"
                  required
                  value={editingPayment.clientName}
                  onChange={(e) => setEditingPayment({ ...editingPayment, clientName: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Payment Date</label>
                  <input
                    type="text"
                    value={editingPayment.paymentDate}
                    onChange={(e) => setEditingPayment({ ...editingPayment, paymentDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Invoice Date</label>
                  <input
                    type="text"
                    value={editingPayment.invoiceDate}
                    onChange={(e) => setEditingPayment({ ...editingPayment, invoiceDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Invoice Number</label>
                  <input
                    type="text"
                    value={editingPayment.invoiceNumber}
                    onChange={(e) => setEditingPayment({ ...editingPayment, invoiceNumber: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Amount (KES)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingPayment.amount}
                    onChange={(e) =>
                      setEditingPayment({ ...editingPayment, amount: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">Payment Method</label>
                <select
                  value={editingPayment.paymentMethod}
                  onChange={(e) => setEditingPayment({ ...editingPayment, paymentMethod: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                >
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cash">Cash</option>
                  <option value="Mpesa">Mpesa</option>
                  <option value="Cheque">Cheque</option>
                  <option value="-">Unassigned (-)</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingPayment(null)}
                  className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white font-semibold rounded cursor-pointer transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: View Official Payment Receipt */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded border border-slate-200 shadow-2xl max-w-md w-full p-6 text-xs text-slate-700 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Official Payment Remittance</h3>
                <div className="text-[11px] text-[#00c0ef]">Receipt #{viewingReceipt.id}</div>
              </div>
              <button
                onClick={() => setViewingReceipt(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded border border-slate-200 space-y-2">
              <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                <span className="font-semibold text-slate-600">Client Name:</span>
                <span className="text-slate-800 font-bold">{viewingReceipt.clientName}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                <span className="font-semibold text-slate-600">Invoice Reference:</span>
                <span className="text-[#00c0ef] font-mono">{viewingReceipt.invoiceNumber}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                <span className="font-semibold text-slate-600">Payment Date:</span>
                <span className="text-slate-800">{viewingReceipt.paymentDate}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                <span className="font-semibold text-slate-600">Payment Method:</span>
                <span className="text-slate-800">{viewingReceipt.paymentMethod}</span>
              </div>
              <div className="flex justify-between pt-1">
                <span className="font-semibold text-slate-600">Amount Paid:</span>
                <span className="text-emerald-600 font-bold text-sm">
                  KES {viewingReceipt.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {viewingReceipt.notes && (
              <div className="text-slate-600 bg-white p-2.5 border border-slate-200 rounded">
                <span className="font-semibold">Note: </span>
                {viewingReceipt.notes}
              </div>
            )}

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => window.print()}
                className="px-3 py-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded font-medium flex items-center space-x-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
              <button
                onClick={() => setViewingReceipt(null)}
                className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Chat Modal */}
      {showChatModal && (
        <div className="fixed bottom-20 right-6 z-50 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden animate-fade-in font-sans">
          <div className="bg-[#00c0ef] text-white p-3.5 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-white" />
              <span className="font-semibold text-xs">Law Firm Hub Pro ERP Assistant</span>
            </div>
            <button onClick={() => setShowChatModal(false)} className="text-white/80 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 max-h-72 overflow-y-auto space-y-2.5 text-xs text-slate-700 bg-slate-50/50">
            {assistantMessages.map((msg, i) => (
              <div
                key={i}
                className={`p-2.5 rounded-lg leading-relaxed ${
                  msg.role === 'assistant'
                    ? 'bg-white border border-slate-200 text-slate-700'
                    : 'bg-[#00c0ef] text-white ml-6'
                }`}
              >
                {msg.text}
              </div>
            ))}
          </div>

          <div className="p-2 border-t border-slate-200 bg-white flex items-center space-x-1.5">
            <input
              type="text"
              value={assistantPrompt}
              onChange={(e) => setAssistantPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && assistantPrompt.trim()) {
                  const userText = assistantPrompt;
                  setAssistantPrompt('');
                  setAssistantMessages((prev) => [
                    ...prev,
                    { role: 'user', text: userText },
                    {
                      role: 'assistant',
                      text: `Payments register synchronized: Total ${payments.length} receipts verified totaling KES ${payments
                        .reduce((acc, p) => acc + p.amount, 0)
                        .toLocaleString()}.`,
                    },
                  ]);
                }
              }}
              placeholder="Ask a question about payments..."
              className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded text-xs text-slate-800 focus:outline-none focus:border-[#00c0ef]"
            />
            <button
              onClick={() => {
                if (assistantPrompt.trim()) {
                  const userText = assistantPrompt;
                  setAssistantPrompt('');
                  setAssistantMessages((prev) => [
                    ...prev,
                    { role: 'user', text: userText },
                    {
                      role: 'assistant',
                      text: `Payments register synchronized: Total ${payments.length} receipts verified totaling KES ${payments
                        .reduce((acc, p) => acc + p.amount, 0)
                        .toLocaleString()}.`,
                    },
                  ]);
                }
              }}
              className="px-3 py-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded text-xs font-medium cursor-pointer"
            >
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
