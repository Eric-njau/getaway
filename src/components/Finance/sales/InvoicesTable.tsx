import React from 'react';
import {
  FileText,
  Eye,
  CreditCard,
  Building,
  User,
  ExternalLink,
  Printer
} from 'lucide-react';
import { FinanceSale } from '../../../types';

interface InvoicesTableProps {
  sales: FinanceSale[];
  onViewInvoice: (sale: FinanceSale) => void;
  onOpenPaymentModal: (sale: FinanceSale) => void;
}

export const InvoicesTable: React.FC<InvoicesTableProps> = ({
  sales,
  onViewInvoice,
  onOpenPaymentModal,
}) => {
  return (
    <div className="rounded-2xl bg-[#161722] border border-[#262838] overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="bg-[#1c1e2d] text-slate-400 font-semibold border-b border-[#262838]">
            <tr>
              <th className="py-3.5 px-4">Invoice #</th>
              <th className="py-3.5 px-4">Client & Matter</th>
              <th className="py-3.5 px-4">Practice Area</th>
              <th className="py-3.5 px-4">Issue / Due Date</th>
              <th className="py-3.5 px-4 text-right">Fee & Disb.</th>
              <th className="py-3.5 px-4 text-right">Total Amount</th>
              <th className="py-3.5 px-4 text-right">Balance Due</th>
              <th className="py-3.5 px-4 text-center">Status</th>
              <th className="py-3.5 px-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#262838]">
            {sales.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-slate-500">
                  No invoice records found matching criteria.
                </td>
              </tr>
            ) : (
              sales.map((sale) => (
                <tr key={sale.id} className="hover:bg-[#1a1c2a] transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">
                    {sale.invoiceNumber}
                  </td>
                  <td className="py-3.5 px-4 max-w-xs">
                    <div className="font-semibold text-white">{sale.clientName}</div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5" title={sale.matterTitle}>
                      {sale.matterTitle} ({sale.matterNumber})
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Attny: {sale.responsibleAttorney}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded-md bg-[#202230] text-slate-300 border border-[#2d3044] text-[11px]">
                      {sale.practiceArea}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[11px]">
                    <div>{sale.issueDate}</div>
                    <div className="text-slate-500">Due: {sale.dueDate}</div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono">
                    <div>${sale.feeAmount.toLocaleString()}</div>
                    <div className="text-[10px] text-slate-500">+${sale.disbursements.toLocaleString()} disb.</div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-white text-sm">
                    ${sale.totalAmount.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold">
                    {sale.balanceDue === 0 ? (
                      <span className="text-slate-500">$0</span>
                    ) : (
                      <span className={sale.status === 'Overdue' ? 'text-rose-400' : 'text-amber-400'}>
                        ${sale.balanceDue.toLocaleString()}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        sale.status === 'Paid' || sale.status === 'Retainer Applied'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : sale.status === 'Partially Paid'
                          ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                          : sale.status === 'Overdue'
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}
                    >
                      {sale.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <div className="flex items-center justify-center space-x-1.5">
                      <button
                        onClick={() => onViewInvoice(sale)}
                        title="View Invoice Summary & Preview"
                        className="p-1.5 rounded-lg bg-[#202230] text-slate-300 hover:text-white hover:bg-cyan-500/20 transition-all"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      {sale.balanceDue > 0 && (
                        <button
                          onClick={() => onOpenPaymentModal(sale)}
                          title="Record Client Payment"
                          className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white transition-all font-semibold"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                        </button>
                      )}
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
