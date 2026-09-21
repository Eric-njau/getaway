import React, { useState } from 'react';
import {
  FileText,
  Printer,
  LogIn,
  CheckCircle2
} from 'lucide-react';
import { Tenant, User as AppUser, Matter } from '../../../types';

interface AccountBalanceItem {
  id: string;
  name: string;
  balance: number;
}

interface BalanceSheetTableProps {
  tenant?: Tenant;
  currentUser?: AppUser;
  matters?: Matter[];
}

export const BalanceSheetTable: React.FC<BalanceSheetTableProps> = () => {
  // Toast Notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Authentic Bank & Treasury Accounts matching Screenshot (431)
  const accounts: AccountBalanceItem[] = [
    {
      id: 'acc-1',
      name: 'Main account',
      balance: 18737345.20
    },
    {
      id: 'acc-2',
      name: 'ABSA',
      balance: -9479450.00
    },
    {
      id: 'acc-3',
      name: 'Gulf African Bank',
      balance: -478770.00
    }
  ];

  // Total balance: exactly KES 8,779,125.20 as shown in Screenshot (431)
  const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);

  // Helper to format currency exactly as in Screenshot (431): "KES 18,737,345.20" / "KES -9,479,450.00"
  const formatKES = (val: number): string => {
    const formattedNum = val.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return `KES ${formattedNum}`;
  };

  const handleExportPDF = () => {
    window.print();
    showToast('Preparing Balance Sheet for PDF...');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-4 text-slate-800">
      {/* Toast message notification */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 bg-[#00a65a] text-white px-4 py-2.5 rounded-lg shadow-lg flex items-center space-x-2 text-xs font-semibold animate-fade-in">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER BAR matching Screenshot (431) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <div>
          <h2 className="text-xl font-normal text-slate-700">Balance Sheet</h2>
        </div>
        <div className="flex items-center space-x-3 text-xs text-slate-500">
          <span className="hidden md:inline">Monday 21st September - 2026, Time 13:39:34</span>
          <button
            onClick={() => showToast('Clocked in successfully')}
            className="bg-[#00a65a] hover:bg-[#008d4c] text-white text-xs font-semibold px-3 py-1.5 rounded flex items-center space-x-1.5 shadow-xs transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Clock In</span>
          </button>
        </div>
      </div>

      {/* MAIN BALANCE SHEET CARD matching Screenshot (431) */}
      <div className="bg-white border border-gray-200 shadow-sm rounded-none">
        {/* Card Header */}
        <div className="px-4 py-3 flex items-center justify-between border-b border-gray-200">
          <h3 className="text-sm font-semibold text-gray-800">Balance Sheet</h3>
          <div className="flex items-center space-x-1.5">
            {/* Green PDF button */}
            <button
              onClick={handleExportPDF}
              className="bg-[#00a65a] hover:bg-[#008d4c] text-white text-xs font-semibold px-3 py-1 rounded flex items-center space-x-1 shadow-xs transition-colors"
            >
              <FileText className="w-3.5 h-3.5 mr-0.5" />
              <span>PDF</span>
            </button>
            {/* Red Print button */}
            <button
              onClick={handlePrint}
              className="bg-[#dd4b39] hover:bg-[#c23321] text-white text-xs font-semibold px-3 py-1 rounded flex items-center space-x-1 shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5 mr-0.5" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Cyan horizontal separator line matching Screenshot (431) */}
        <div className="h-0.5 bg-[#00c0ef] w-full" />

        {/* Accounts Table */}
        <div className="p-4 sm:p-6 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-gray-200 text-gray-700">
                <th className="py-2.5 px-3 font-semibold w-1/2">Accounts</th>
                <th className="py-2.5 px-3 font-semibold w-1/2">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {accounts.map((acc) => (
                <tr key={acc.id} className="hover:bg-gray-50/70 transition-colors">
                  <td className="py-3 px-3 text-gray-700 font-normal">{acc.name}</td>
                  <td className="py-3 px-3 text-gray-700 font-normal font-sans">
                    {formatKES(acc.balance)}
                  </td>
                </tr>
              ))}
              {/* Total Row */}
              <tr className="border-t border-gray-200 font-medium">
                <td className="py-3 px-3 text-right text-gray-800 font-semibold pr-6">
                  Total:
                </td>
                <td className="py-3 px-3 text-gray-800 font-semibold font-sans">
                  {formatKES(totalBalance)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
