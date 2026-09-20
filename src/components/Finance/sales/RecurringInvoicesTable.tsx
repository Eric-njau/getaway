import React from 'react';
import {
  Repeat,
  Play,
  Pause,
  Eye,
  CheckCircle2,
  Clock,
  Mail,
  CreditCard,
  Building,
  Calendar,
  Zap
} from 'lucide-react';
import { FinanceRecurringInvoice } from '../../../types';

interface RecurringInvoicesTableProps {
  recurringProfiles: FinanceRecurringInvoice[];
  onViewProfile: (profile: FinanceRecurringInvoice) => void;
  onRunCycleNow: (profile: FinanceRecurringInvoice) => void;
  onToggleStatus: (profileId: string) => void;
}

export const RecurringInvoicesTable: React.FC<RecurringInvoicesTableProps> = ({
  recurringProfiles,
  onViewProfile,
  onRunCycleNow,
  onToggleStatus,
}) => {
  return (
    <div className="rounded-2xl bg-[#161722] border border-[#262838] overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="bg-[#1c1e2d] text-slate-400 font-semibold border-b border-[#262838]">
            <tr>
              <th className="py-3.5 px-4">Profile #</th>
              <th className="py-3.5 px-4">Retainer Profile & Client</th>
              <th className="py-3.5 px-4">Frequency</th>
              <th className="py-3.5 px-4">Billing Schedule</th>
              <th className="py-3.5 px-4">Cycles</th>
              <th className="py-3.5 px-4">Payment Method</th>
              <th className="py-3.5 px-4 text-right">Recurring Fee</th>
              <th className="py-3.5 px-4 text-center">Status</th>
              <th className="py-3.5 px-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#262838]">
            {recurringProfiles.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-slate-500">
                  No recurring invoice retainer profiles found matching criteria.
                </td>
              </tr>
            ) : (
              recurringProfiles.map((profile) => (
                <tr key={profile.id} className="hover:bg-[#1a1c2a] transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">
                    {profile.profileNumber}
                  </td>
                  <td className="py-3.5 px-4 max-w-xs">
                    <div className="font-semibold text-white">{profile.profileName}</div>
                    <div className="text-[11px] text-cyan-400/90 font-medium truncate mt-0.5">
                      {profile.clientName}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate mt-0.5">
                      {profile.matterTitle}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-md bg-[#202230] text-cyan-300 border border-[#2d3044] font-semibold text-[11px]">
                      {profile.frequency}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[11px]">
                    <div className="text-white flex items-center space-x-1">
                      <Clock className="w-3 h-3 text-cyan-400" />
                      <span>Next: {profile.nextRunDate}</span>
                    </div>
                    {profile.lastRunDate && (
                      <div className="text-slate-500 text-[10px] mt-0.5">
                        Last: {profile.lastRunDate}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono">
                    <div className="text-white font-semibold">
                      {profile.completedCycles} {profile.totalCycles ? `/ ${profile.totalCycles}` : 'Cycles'}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {profile.totalCycles ? `${profile.totalCycles - profile.completedCycles} remaining` : 'Ongoing Retainer'}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="text-slate-300 font-medium">{profile.paymentMethod}</div>
                    {profile.autoSendEmail && (
                      <div className="text-[10px] text-emerald-400 flex items-center space-x-1 mt-0.5">
                        <Mail className="w-3 h-3 inline" />
                        <span>Auto-email client</span>
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-white text-sm">
                    ${profile.totalAmount.toLocaleString()}
                    <div className="text-[10px] text-slate-500 font-normal">
                      ${profile.feeAmount.toLocaleString()} + ${profile.disbursements.toLocaleString()}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        profile.status === 'Active'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : profile.status === 'Paused'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${profile.status === 'Active' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                      {profile.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <div className="flex items-center justify-center space-x-1.5">
                      <button
                        onClick={() => onViewProfile(profile)}
                        title="View Retainer Schedule"
                        className="p-1.5 rounded-lg bg-[#202230] text-slate-300 hover:text-white hover:bg-cyan-500/20 transition-all"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>

                      {profile.status === 'Active' && (
                        <button
                          onClick={() => onRunCycleNow(profile)}
                          title="Run / Bill Cycle Now (Generate Invoice)"
                          className="px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white text-[10px] font-semibold transition-all flex items-center space-x-1"
                        >
                          <Zap className="w-3 h-3" />
                          <span>Bill Now</span>
                        </button>
                      )}

                      <button
                        onClick={() => onToggleStatus(profile.id)}
                        title={profile.status === 'Active' ? 'Pause Retainer' : 'Resume Retainer'}
                        className="p-1.5 rounded-lg bg-[#202230] text-slate-300 hover:text-white hover:bg-[#282b3d] transition-all"
                      >
                        {profile.status === 'Active' ? (
                          <Pause className="w-3.5 h-3.5 text-amber-400" />
                        ) : (
                          <Play className="w-3.5 h-3.5 text-emerald-400" />
                        )}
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
