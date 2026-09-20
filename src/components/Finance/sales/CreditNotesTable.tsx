import React from 'react';
import {
  FileMinus,
  Eye,
  CheckCircle2,
  Clock,
  ArrowDownRight,
  ShieldCheck,
  Building
} from 'lucide-react';
import { FinanceCreditNote } from '../../../types';

interface CreditNotesTableProps {
  creditNotes: FinanceCreditNote[];
  onViewCreditNote: (cn: FinanceCreditNote) => void;
  onApplyCreditNote: (cn: FinanceCreditNote) => void;
}

export const CreditNotesTable: React.FC<CreditNotesTableProps> = ({
  creditNotes,
  onViewCreditNote,
  onApplyCreditNote,
}) => {
  return (
    <div className="rounded-2xl bg-[#161722] border border-[#262838] overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="bg-[#1c1e2d] text-slate-400 font-semibold border-b border-[#262838]">
            <tr>
              <th className="py-3.5 px-4">Credit Note #</th>
              <th className="py-3.5 px-4">Orig. Invoice Ref</th>
              <th className="py-3.5 px-4">Client & Matter</th>
              <th className="py-3.5 px-4">Issue Date</th>
              <th className="py-3.5 px-4">Adjustment Reason</th>
              <th className="py-3.5 px-4">Approved By</th>
              <th className="py-3.5 px-4 text-right">Credit Amount</th>
              <th className="py-3.5 px-4 text-center">Status</th>
              <th className="py-3.5 px-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#262838]">
            {creditNotes.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-slate-500">
                  No credit notes or fee adjustment memos found matching criteria.
                </td>
              </tr>
            ) : (
              creditNotes.map((cn) => (
                <tr key={cn.id} className="hover:bg-[#1a1c2a] transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-rose-400">
                    {cn.creditNoteNumber}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-medium text-cyan-400">
                    {cn.originalInvoiceNumber}
                  </td>
                  <td className="py-3.5 px-4 max-w-xs">
                    <div className="font-semibold text-white">{cn.clientName}</div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5" title={cn.matterTitle}>
                      {cn.matterTitle}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[11px] text-slate-300">
                    {cn.issueDate}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-md bg-[#202230] text-amber-300 border border-[#2d3044] text-[11px] font-medium">
                      {cn.reason}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-400">
                    <div className="flex items-center space-x-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{cn.approvedBy}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-400 text-sm">
                    -${cn.creditAmount.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        cn.status === 'Applied'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : cn.status === 'Refunded'
                          ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}
                    >
                      {cn.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <div className="flex items-center justify-center space-x-1.5">
                      <button
                        onClick={() => onViewCreditNote(cn)}
                        title="View Credit Note Memo"
                        className="p-1.5 rounded-lg bg-[#202230] text-slate-300 hover:text-white hover:bg-cyan-500/20 transition-all"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>

                      {cn.status === 'Draft' && (
                        <button
                          onClick={() => onApplyCreditNote(cn)}
                          title="Apply Credit to Outstanding Invoice"
                          className="px-2 py-1 rounded-lg bg-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white text-[10px] font-semibold transition-all flex items-center space-x-1"
                        >
                          <span>Apply Credit</span>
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
