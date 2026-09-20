import React from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  Building,
  CreditCard,
  Landmark,
  FileCheck,
  Printer,
  ShieldCheck
} from 'lucide-react';
import { FinancePaymentReceived } from '../../../types';

interface PaymentsReceivedTableProps {
  payments: FinancePaymentReceived[];
  onViewReceipt: (payment: FinancePaymentReceived) => void;
}

export const PaymentsReceivedTable: React.FC<PaymentsReceivedTableProps> = ({
  payments,
  onViewReceipt,
}) => {
  return (
    <div className="rounded-2xl bg-[#161722] border border-[#262838] overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="bg-[#1c1e2d] text-slate-400 font-semibold border-b border-[#262838]">
            <tr>
              <th className="py-3.5 px-4">Receipt #</th>
              <th className="py-3.5 px-4">Invoice Ref</th>
              <th className="py-3.5 px-4">Client & Matter</th>
              <th className="py-3.5 px-4">Payment Date</th>
              <th className="py-3.5 px-4">Method & Reference</th>
              <th className="py-3.5 px-4">Deposited Account</th>
              <th className="py-3.5 px-4 text-right">Amount Received</th>
              <th className="py-3.5 px-4 text-center">Status</th>
              <th className="py-3.5 px-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#262838]">
            {payments.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-slate-500">
                  No payment receipt records found matching criteria.
                </td>
              </tr>
            ) : (
              payments.map((payment) => (
                <tr key={payment.id} className="hover:bg-[#1a1c2a] transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                    {payment.receiptNumber}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-medium text-cyan-400">
                    {payment.invoiceNumber}
                  </td>
                  <td className="py-3.5 px-4 max-w-xs">
                    <div className="font-semibold text-white">{payment.clientName}</div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5" title={payment.matterTitle}>
                      {payment.matterTitle}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[11px] text-slate-300">
                    {payment.paymentDate}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center space-x-1.5">
                      <span className="font-semibold text-white">{payment.paymentMethod}</span>
                    </div>
                    <div className="text-[10px] font-mono text-cyan-400/80 truncate max-w-[160px] mt-0.5">
                      {payment.referenceNumber}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-400">
                    <div className="flex items-center space-x-1">
                      <Landmark className="w-3.5 h-3.5 text-slate-500" />
                      <span className="truncate max-w-[180px]">{payment.depositedToAccount}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400 text-sm">
                    +${payment.amount.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        payment.status === 'Reconciled'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : payment.status === 'Cleared'
                          ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}
                    >
                      {payment.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <div className="flex items-center justify-center space-x-1.5">
                      <button
                        onClick={() => onViewReceipt(payment)}
                        title="View Official Remittance Receipt"
                        className="p-1.5 rounded-lg bg-[#202230] text-slate-300 hover:text-white hover:bg-emerald-500/20 transition-all"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
