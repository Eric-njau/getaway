import React, { useState, useEffect } from 'react';
import {
  Clock,
  Play,
  Square,
  RotateCcw,
  DollarSign,
  FileCheck,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  Download,
  Plus,
  Search,
  Filter,
  X
} from 'lucide-react';
import { WorkInProgressItem, Tenant, User as AppUser, Matter, FinanceSale } from '../../types';
import { MOCK_WIP_RECORDS } from '../../data/mockFinanceData';
import { UTBMS_ACTIVITIES, UTBMS_TASKS } from '../../data/mockTimeEntries';

interface WorkInProgressViewProps {
  tenant: Tenant;
  currentUser: AppUser;
  matters: Matter[];
  onConvertWipToSale?: (sale: FinanceSale) => void;
}

export const WorkInProgressView: React.FC<WorkInProgressViewProps> = ({
  tenant,
  currentUser,
  matters,
  onConvertWipToSale,
}) => {
  const [wipItems, setWipItems] = useState<WorkInProgressItem[]>(MOCK_WIP_RECORDS);
  const [searchQuery, setSearchQuery] = useState('');
  const [agingFilter, setAgingFilter] = useState<string>('ALL');

  // Live Timer State
  const [timerRunning, setTimerRunning] = useState(false);
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [selectedMatterId, setSelectedMatterId] = useState(matters[0]?.id || '');
  const [activityCode, setActivityCode] = useState('A103');
  const [taskCode, setTaskCode] = useState('L110');
  const [timerNarrative, setTimerNarrative] = useState('');

  // Convert WIP Modal
  const [convertingWip, setConvertingWip] = useState<WorkInProgressItem | null>(null);

  useEffect(() => {
    let interval: any = null;
    if (timerRunning) {
      interval = setInterval(() => {
        setSecondsElapsed((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerRunning]);

  // Calculations
  const totalWipAmount = wipItems.reduce((acc, w) => acc + w.totalWip, 0);
  const totalUnbilledHours = wipItems.reduce((acc, w) => acc + w.unbilledHours, 0);
  const unbilledDisbursements = wipItems.reduce((acc, w) => acc + w.unbilledDisbursements, 0);
  const agingOver60Count = wipItems.filter((w) => w.agingDays > 60).length;

  const filteredWip = wipItems.filter((item) => {
    const matchesSearch =
      item.matterTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.matterNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.responsibleAttorney.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesAging =
      agingFilter === 'ALL' || item.agingBucket === agingFilter;

    return matchesSearch && matchesAging;
  });

  const handleStopAndLogTimer = () => {
    if (secondsElapsed < 10) {
      setTimerRunning(false);
      setSecondsElapsed(0);
      return;
    }

    const hours = parseFloat((secondsElapsed / 3600).toFixed(2));
    const targetMatter = matters.find((m) => m.id === selectedMatterId);
    const rate = currentUser.rate || 650;
    const amount = hours * rate;

    // Append to existing matter WIP or create new
    setWipItems((prev) => {
      const existing = prev.find((w) => w.matterNumber === targetMatter?.matterNumber);
      if (existing) {
        return prev.map((w) =>
          w.id === existing.id
            ? {
                ...w,
                unbilledHours: w.unbilledHours + hours,
                unbilledAmount: w.unbilledAmount + amount,
                totalWip: w.totalWip + amount,
              }
            : w
        );
      } else {
        const newItem: WorkInProgressItem = {
          id: `wip_${Date.now()}`,
          tenantId: tenant.id,
          matterNumber: targetMatter?.matterNumber || '2026-GEN-001',
          matterTitle: targetMatter?.title || 'General Retainer Matter',
          clientName: targetMatter?.clientName || 'Retained Corporate Client',
          responsibleAttorney: currentUser.name,
          practiceArea: targetMatter?.practiceArea || 'Commercial Litigation',
          unbilledHours: hours,
          hourlyRate: rate,
          unbilledAmount: amount,
          unbilledDisbursements: 0,
          totalWip: amount,
          oldestUnbilledDate: new Date().toISOString().split('T')[0],
          agingDays: 1,
          agingBucket: '0-30 Days',
          status: 'Ready to Bill',
        };
        return [newItem, ...prev];
      }
    });

    setTimerRunning(false);
    setSecondsElapsed(0);
    setTimerNarrative('');
  };

  const handleConfirmConvert = () => {
    if (!convertingWip) return;

    if (onConvertWipToSale) {
      const newSale: FinanceSale = {
        id: `sale_${Date.now()}`,
        tenantId: tenant.id,
        invoiceNumber: `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        clientName: convertingWip.clientName,
        matterNumber: convertingWip.matterNumber,
        matterTitle: convertingWip.matterTitle,
        practiceArea: convertingWip.practiceArea,
        issueDate: new Date().toISOString().split('T')[0],
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        feeAmount: convertingWip.unbilledAmount,
        disbursements: convertingWip.unbilledDisbursements,
        taxAmount: 0,
        totalAmount: convertingWip.totalWip,
        paidAmount: 0,
        balanceDue: convertingWip.totalWip,
        status: 'Pending',
        responsibleAttorney: convertingWip.responsibleAttorney,
        notes: `Converted from unbilled WIP inventory (${convertingWip.unbilledHours} billable advocate hours).`,
      };
      onConvertWipToSale(newSale);
    }

    // Remove from WIP
    setWipItems((prev) => prev.filter((w) => w.id !== convertingWip.id));
    setConvertingWip(null);
  };

  const formatTimerDisplay = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s
      .toString()
      .padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* 4 WIP Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#161722] border border-[#262838]">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Total Unbilled WIP Value</span>
            <DollarSign className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-cyan-400 font-mono mt-2">
            ${totalWipAmount.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Billable fees: <span className="text-white font-medium">${(totalWipAmount - unbilledDisbursements).toLocaleString()}</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#161722] border border-[#262838]">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Unbilled Billable Hours</span>
            <Clock className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono mt-2">
            {totalUnbilledHours.toFixed(1)} hrs
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Avg blended rate: <span className="text-emerald-400 font-medium">$560 / hr</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#161722] border border-[#262838]">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Direct Disbursements WIP</span>
            <Layers className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400 font-mono mt-2">
            ${unbilledDisbursements.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Filing fees & court transcripts
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#161722] border border-[#262838]">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Aging WIP &gt; 60 Days</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-rose-400 font-mono mt-2">
            {agingOver60Count} Matters
          </div>
          <div className="text-[11px] text-rose-400/90 mt-1">
            Action required: Send interim invoice
          </div>
        </div>
      </div>

      {/* Live Billable Time Engine Tracker */}
      <div className="p-5 rounded-2xl bg-[#161722] border border-[#262838] shadow-sm">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center font-mono font-bold text-lg shadow-md transition-all ${
                timerRunning
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40 animate-pulse'
                  : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
              }`}
            >
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                Real-Time Billable Time Engine
              </div>
              <div className="text-2xl font-mono font-bold text-white tracking-widest mt-0.5">
                {formatTimerDisplay(secondsElapsed)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 flex-1 max-w-2xl">
            <div className="flex-1 min-w-[200px]">
              <select
                value={selectedMatterId}
                onChange={(e) => setSelectedMatterId(e.target.value)}
                disabled={timerRunning}
                className="w-full p-2.5 text-xs rounded-xl bg-[#202230] text-white border border-[#2d3044] focus:outline-none focus:border-cyan-500"
              >
                {matters.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.matterNumber} - {m.title} ({m.clientName})
                  </option>
                ))}
              </select>
            </div>

            <div className="w-28">
              <select
                value={taskCode}
                onChange={(e) => setTaskCode(e.target.value)}
                disabled={timerRunning}
                className="w-full p-2.5 text-xs rounded-xl bg-[#202230] text-white border border-[#2d3044] font-mono"
              >
                {UTBMS_TASKS.slice(0, 6).map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.code} - {t.name.slice(0, 15)}...
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center space-x-2">
              {!timerRunning ? (
                <button
                  onClick={() => setTimerRunning(true)}
                  className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white text-xs font-semibold shadow-lg shadow-cyan-500/20 flex items-center space-x-2"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>Start Live Timer</span>
                </button>
              ) : (
                <button
                  onClick={handleStopAndLogTimer}
                  className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold shadow-lg shadow-rose-500/20 flex items-center space-x-2 animate-pulse"
                >
                  <Square className="w-4 h-4 fill-white" />
                  <span>Stop & Post to WIP</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="p-4 rounded-2xl bg-[#161722] border border-[#262838] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <input
              type="text"
              placeholder="Search matter, client, or attorney..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-[#202230] text-white placeholder-slate-400 rounded-xl border border-[#2d3044] focus:outline-none focus:border-cyan-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3 pointer-events-none" />
          </div>

          <select
            value={agingFilter}
            onChange={(e) => setAgingFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#202230] text-slate-200 rounded-xl border border-[#2d3044] focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Aging Windows</option>
            <option value="0-30 Days">0-30 Days (Current)</option>
            <option value="31-60 Days">31-60 Days</option>
            <option value="61-90 Days">61-90 Days</option>
            <option value="90+ Days">90+ Days (Critical)</option>
          </select>
        </div>

        <button
          onClick={() => {
            const csv = 'Matter,Client,Attorney,Hours,Rate,Fee WIP,Disb WIP,Total WIP,Aging\n' +
              filteredWip.map(w => `"${w.matterNumber}","${w.clientName}","${w.responsibleAttorney}",${w.unbilledHours},${w.hourlyRate},${w.unbilledAmount},${w.unbilledDisbursements},${w.totalWip},"${w.agingBucket}"`).join('\n');
            const blob = new Blob([csv], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `wip_inventory_report_${new Date().toISOString().split('T')[0]}.csv`;
            a.click();
          }}
          className="px-3 py-2 text-xs font-semibold text-slate-300 bg-[#202230] hover:text-white hover:bg-[#282b3d] rounded-xl border border-[#2d3044] transition-all flex items-center space-x-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export WIP Ledger</span>
        </button>
      </div>

      {/* WIP Table */}
      <div className="rounded-2xl bg-[#161722] border border-[#262838] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-[#1c1e2d] text-slate-400 font-semibold border-b border-[#262838]">
              <tr>
                <th className="py-3.5 px-4">Matter #</th>
                <th className="py-3.5 px-4">Client & Case</th>
                <th className="py-3.5 px-4">Lead Attorney</th>
                <th className="py-3.5 px-4 text-right">Unbilled Hours</th>
                <th className="py-3.5 px-4 text-right">Hourly Rate</th>
                <th className="py-3.5 px-4 text-right">Legal Fee WIP</th>
                <th className="py-3.5 px-4 text-right">Total WIP Value</th>
                <th className="py-3.5 px-4 text-center">Aging Days</th>
                <th className="py-3.5 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262838]">
              {filteredWip.map((w) => (
                <tr key={w.id} className="hover:bg-[#1a1c2a] transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">
                    {w.matterNumber}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-white">{w.clientName}</div>
                    <div className="text-[11px] text-slate-400 truncate max-w-xs">{w.matterTitle}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-300 font-medium">
                    {w.responsibleAttorney}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-white">
                    {w.unbilledHours} hrs
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-slate-400">
                    ${w.hourlyRate}/hr
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-slate-300">
                    ${w.unbilledAmount.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-cyan-400 text-sm">
                    ${w.totalWip.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        w.agingDays <= 30
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : w.agingDays <= 60
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {w.agingDays}d ({w.agingBucket})
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <button
                      onClick={() => setConvertingWip(w)}
                      className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500 text-cyan-400 hover:text-white font-semibold transition-all flex items-center space-x-1 mx-auto text-[11px]"
                    >
                      <FileCheck className="w-3.5 h-3.5" />
                      <span>Convert to Invoice</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Convert to Invoice Modal */}
      {convertingWip && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#161722] border border-[#262838] rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#262838] pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">Convert WIP to Final Invoice</h3>
                <p className="text-xs text-slate-400 mt-0.5">{convertingWip.matterNumber}</p>
              </div>
              <button
                onClick={() => setConvertingWip(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#202230] space-y-2 text-xs font-mono">
              <div className="flex justify-between text-slate-300">
                <span>Client:</span>
                <span className="font-bold text-white">{convertingWip.clientName}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Billable Hours:</span>
                <span>{convertingWip.unbilledHours} hrs @ ${convertingWip.hourlyRate}/hr</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Fee Amount:</span>
                <span>${convertingWip.unbilledAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Disbursements:</span>
                <span>+${convertingWip.unbilledDisbursements.toLocaleString()}</span>
              </div>
              <div className="border-t border-[#2d3044] pt-2 flex justify-between font-bold text-cyan-400 text-sm">
                <span>Invoice Total:</span>
                <span>${convertingWip.totalWip.toLocaleString()}</span>
              </div>
            </div>

            <p className="text-xs text-slate-400">
              Generating this invoice will deduct this balance from unbilled WIP inventory and post it to Accounts Receivable under Sales.
            </p>

            <div className="flex justify-end space-x-2 pt-2 border-t border-[#262838]">
              <button
                onClick={() => setConvertingWip(null)}
                className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#202230] text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmConvert}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-semibold text-xs shadow-lg shadow-cyan-500/20 flex items-center space-x-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Confirm & Generate Invoice</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
