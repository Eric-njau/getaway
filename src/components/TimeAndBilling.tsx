import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  Play, 
  Square, 
  RotateCcw, 
  DollarSign, 
  FileText, 
  Download, 
  Copy, 
  Check, 
  Plus, 
  Layers, 
  FileCheck,
  Calendar,
  Tag
} from 'lucide-react';
import { Tenant, Matter, TimeEntry, User, Invoice } from '../types';
import { UTBMS_ACTIVITIES, UTBMS_TASKS } from '../data/mockTimeEntries';
import { LEDESGenerator } from '../services/ledesGenerator';

interface TimeAndBillingProps {
  tenant: Tenant;
  currentUser: User;
  matters: Matter[];
  timeEntries: TimeEntry[];
  onAddTimeEntry: (entry: TimeEntry) => void;
}

export const TimeAndBilling: React.FC<TimeAndBillingProps> = ({
  tenant,
  currentUser,
  matters,
  timeEntries,
  onAddTimeEntry,
}) => {
  // Live Timer State
  const [timerRunning, setTimerRunning] = useState(false);
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [selectedMatterId, setSelectedMatterId] = useState(matters[0]?.id || '');
  const [activityCode, setActivityCode] = useState('A103');
  const [taskCode, setTaskCode] = useState('L110');
  const [timerDescription, setTimerDescription] = useState('');

  // Invoice & LEDES Modal State
  const [showLedesModal, setShowLedesModal] = useState(false);
  const [ledesOutput, setLedesOutput] = useState('');
  const [copied, setCopied] = useState(false);

  // Timer interval hook
  useEffect(() => {
    let interval: any = null;
    if (timerRunning) {
      interval = setInterval(() => {
        setSecondsElapsed((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerRunning]);

  // Round seconds into 6-minute increments (0.10 hr blocks)
  // Standard legal billing rule: Any work fraction up to 6 min rounds up to 0.1 hr.
  const calculateBillableHours = (seconds: number): number => {
    if (seconds <= 0) return 0.1; // minimum 0.1 hr
    const minutes = Math.ceil(seconds / 60);
    const sixMinBlocks = Math.max(1, Math.ceil(minutes / 6));
    return Number((sixMinBlocks * 0.1).toFixed(2));
  };

  const currentMinutes = Math.floor(secondsElapsed / 60);
  const currentRemainingSecs = secondsElapsed % 60;
  const currentRoundedHours = calculateBillableHours(secondsElapsed);
  const currentRate =
    (currentUser.role in tenant.settings.defaultHourlyRates
      ? (tenant.settings.defaultHourlyRates as Record<string, number>)[currentUser.role]
      : 600) || 600;
  const currentEstimatedAmount = Number((currentRoundedHours * currentRate).toFixed(2));

  const handleStopAndSaveTimer = () => {
    setTimerRunning(false);

    const targetMatter = matters.find((m) => m.id === selectedMatterId) || matters[0];
    const newEntry: TimeEntry = {
      id: `time_${Date.now()}`,
      tenantId: tenant.id,
      matterId: targetMatter.id,
      matterNumber: targetMatter.matterNumber,
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      date: new Date().toISOString().split('T')[0],
      durationMinutes: Math.max(1, Math.ceil(secondsElapsed / 60)),
      billableHours: currentRoundedHours,
      hourlyRate: currentRate,
      amount: currentEstimatedAmount,
      activityCode,
      taskCode,
      description: timerDescription.trim() || `Legal services rendered under ${activityCode}/${taskCode}`,
      status: 'unbilled',
    };

    onAddTimeEntry(newEntry);
    setSecondsElapsed(0);
    setTimerDescription('');
  };

  const handleGenerateLEDES = () => {
    const targetMatter = matters.find((m) => m.id === selectedMatterId) || matters[0];
    const unbilledForMatter = timeEntries.filter(
      (t) => t.matterId === targetMatter.id && t.status === 'unbilled'
    );

    const totalFees = unbilledForMatter.reduce((acc, t) => acc + t.amount, 0);
    const mockInvoice: Invoice = {
      id: `INV-${Date.now().toString().slice(-4)}`,
      tenantId: tenant.id,
      invoiceNumber: `INV-${targetMatter.matterNumber}-${new Date().getFullYear()}-01`,
      matterId: targetMatter.id,
      matterNumber: targetMatter.matterNumber,
      clientName: targetMatter.clientName,
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      totalFees,
      totalExpenses: 0,
      totalAmount: totalFees,
      status: 'issued',
      lineItems: unbilledForMatter,
    };

    const ledes1995 = LEDESGenerator.generateLEDES1995(mockInvoice, unbilledForMatter, tenant);
    setLedesOutput(ledes1995);
    setShowLedesModal(true);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(ledesOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadLedesFile = () => {
    const blob = new Blob([ledesOutput], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `LEDES1995_${tenant.slug}_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900/80 border border-slate-800/90 p-5 sm:p-6 rounded-3xl shadow-xl backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shadow-sm">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-md bg-amber-500/10 text-amber-300 text-[11px] font-mono mb-1 border border-amber-500/20 font-semibold">
              <span>6-MIN (0.10 HR) AUTO-ROUNDING • UTBMS LEDES 1995B</span>
            </div>
            <h2 className="text-xl font-bold text-white font-serif tracking-tight">
              Time Tracking & Electronic Billing
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Compliant legal billing engine for <span className="text-slate-200 font-semibold">{tenant.firmName}</span>. Standard 1/10th hour automatic rounding.
            </p>
          </div>
        </div>

        <button
          onClick={handleGenerateLEDES}
          className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-amber-500/20 flex items-center space-x-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <FileText className="w-4 h-4" />
          <span>Generate LEDES 1995 Invoice</span>
        </button>
      </div>

      {/* Multi-Timer Active Deck */}
      <div className="bg-slate-900/80 border border-slate-800/90 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 backdrop-blur-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-5 border-b border-slate-800/80">
          <div className="flex flex-wrap items-center gap-4">
            <div className="text-3xl sm:text-4xl font-mono font-extrabold text-amber-300 tracking-wider bg-slate-950/90 px-5 py-2.5 rounded-2xl border border-slate-800 shadow-inner">
              {String(currentMinutes).padStart(2, '0')}:{String(currentRemainingSecs).padStart(2, '0')}
            </div>

            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Billable Increment</div>
              <div className="text-xl font-extrabold text-white font-mono mt-0.5">
                {currentRoundedHours} hr <span className="text-slate-400 text-xs font-normal">(${(currentRoundedHours * 60).toFixed(0)}m applied)</span>
              </div>
            </div>

            <div className="hidden sm:block pl-5 border-l border-slate-800/80">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Rate ({currentUser.role})</div>
              <div className="text-xl font-extrabold text-emerald-400 font-mono mt-0.5">
                ${currentRate}/hr <span className="text-slate-400 text-xs font-normal">(${currentEstimatedAmount.toFixed(2)} accrued)</span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2.5">
            {!timerRunning ? (
              <button
                onClick={() => setTimerRunning(true)}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-emerald-900/30 flex items-center space-x-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start Timer</span>
              </button>
            ) : (
              <button
                onClick={() => setTimerRunning(false)}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-rose-900/30 flex items-center space-x-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>Pause Timer</span>
              </button>
            )}

            <button
              onClick={handleStopAndSaveTimer}
              disabled={secondsElapsed === 0}
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-amber-500/20 flex items-center space-x-1.5 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <FileCheck className="w-4 h-4" />
              <span>Log Entry</span>
            </button>

            <button
              onClick={() => {
                setTimerRunning(false);
                setSecondsElapsed(0);
              }}
              className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 rounded-xl border border-slate-700/80 transition-colors shadow"
              title="Reset Timer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Timer Classification Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Matter Docket
            </label>
            <select
              value={selectedMatterId}
              onChange={(e) => setSelectedMatterId(e.target.value)}
              className="w-full bg-slate-950/90 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/50 shadow-inner"
            >
              {matters.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.matterNumber} — {m.clientName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              UTBMS Activity Code
            </label>
            <select
              value={activityCode}
              onChange={(e) => setActivityCode(e.target.value)}
              className="w-full bg-slate-950/90 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/50 shadow-inner"
            >
              {UTBMS_ACTIVITIES.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.code} — {a.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              UTBMS Task Code
            </label>
            <select
              value={taskCode}
              onChange={(e) => setTaskCode(e.target.value)}
              className="w-full bg-slate-950/90 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/50 shadow-inner"
            >
              {UTBMS_TASKS.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.code} — {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Contemporaneous Narrative Description (for LEDES audit)
          </label>
          <input
            type="text"
            value={timerDescription}
            onChange={(e) => setTimerDescription(e.target.value)}
            placeholder="e.g. Conducted legal research on patent claim construction doctrine of equivalents..."
            className="w-full px-3.5 py-2.5 bg-slate-950/90 border border-slate-700/80 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 shadow-inner"
          />
        </div>
      </div>

      {/* Time Entries Table */}
      <div className="bg-slate-900/80 border border-slate-800/90 rounded-3xl p-6 shadow-2xl overflow-hidden backdrop-blur-md">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800/80">
          <h3 className="text-sm font-bold text-white flex items-center space-x-2">
            <Layers className="w-4 h-4 text-amber-400" />
            <span>Time Entries & Unbilled WIP ({timeEntries.length})</span>
          </h3>
          <span className="text-xs font-mono text-emerald-400 font-bold bg-emerald-950/50 px-3 py-1 rounded-full border border-emerald-800/50">
            Total WIP: ${timeEntries.reduce((a, b) => a + b.amount, 0).toLocaleString()}
          </span>
        </div>

        <div className="overflow-x-auto mt-2">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] text-slate-400 uppercase tracking-wider bg-slate-950 border-b border-slate-800">
              <tr>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Matter</th>
                <th className="py-3 px-3">Timekeeper</th>
                <th className="py-3 px-3">UTBMS</th>
                <th className="py-3 px-3">Description</th>
                <th className="py-3 px-3 text-right">Hours</th>
                <th className="py-3 px-3 text-right">Rate</th>
                <th className="py-3 px-3 text-right">Amount</th>
                <th className="py-3 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 font-mono">
              {timeEntries.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-3 text-slate-300">{entry.date}</td>
                  <td className="py-3 px-3 text-amber-300 font-semibold">{entry.matterNumber}</td>
                  <td className="py-3 px-3 font-sans text-slate-200">
                    <div>{entry.userName}</div>
                    <div className="text-[10px] text-slate-400">{entry.userRole}</div>
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-[10px] text-sky-400">
                      {entry.activityCode}/{entry.taskCode}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-sans text-slate-300 max-w-xs truncate">
                    {entry.description}
                  </td>
                  <td className="py-3 px-3 text-right text-slate-200">{entry.billableHours.toFixed(2)}h</td>
                  <td className="py-3 px-3 text-right text-slate-400">${entry.hourlyRate}</td>
                  <td className="py-3 px-3 text-right text-emerald-400 font-bold">${entry.amount.toFixed(2)}</td>
                  <td className="py-3 px-3 text-center font-sans">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-950/80 text-amber-300 border border-amber-800">
                      {entry.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* LEDES 1995 Modal Inspector */}
      {showLedesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-3xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                  <FileText className="w-5 h-5 text-amber-400" />
                  <span>LEDES 1995 Electronic Invoice Export</span>
                </h3>
                <p className="text-xs text-slate-400">
                  UTBMS Standard pipe-delimited legal electronic data exchange format.
                </p>
              </div>
              <button
                onClick={() => setShowLedesModal(false)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded bg-slate-800"
              >
                Close
              </button>
            </div>

            <div className="relative">
              <pre className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-emerald-400 text-xs font-mono overflow-x-auto max-h-72 whitespace-pre leading-relaxed">
                {ledesOutput}
              </pre>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                onClick={copyToClipboard}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 flex items-center space-x-1.5 transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied' : 'Copy LEDES Text'}</span>
              </button>
              <button
                onClick={downloadLedesFile}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl shadow flex items-center space-x-1.5 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download .txt File</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
