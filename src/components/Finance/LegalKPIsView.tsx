import React, { useState } from 'react';
import {
  TrendingUp,
  Award,
  Clock,
  DollarSign,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Download,
  Printer,
  Scale,
  Users,
  PieChart as PieChartIcon,
  BarChart3,
  Calendar,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Tenant, User as AppUser, LegalKPIData } from '../../types';
import { MOCK_LEGAL_KPIS } from '../../data/mockFinanceData';

interface LegalKPIsViewProps {
  tenant: Tenant;
  currentUser: AppUser;
}

export const LegalKPIsView: React.FC<LegalKPIsViewProps> = ({
  tenant,
  currentUser,
}) => {
  const [kpiData] = useState<LegalKPIData>(MOCK_LEGAL_KPIS);
  const [selectedPeriod, setSelectedPeriod] = useState<'YTD' | 'Q3' | 'ALL'>('YTD');

  const COLORS = ['#0284c7', '#10b981', '#f59e0b', '#8b5cf6'];

  return (
    <div className="space-y-6">
      {/* 6 Executive Legal KPI Scorecards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* KPI 1: Billing Realization */}
        <div className="p-4 rounded-2xl bg-[#161722] border border-[#262838] shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Billing Realization Rate</span>
            <Award className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="flex items-baseline space-x-2 mt-2">
            <span className="text-3xl font-bold text-cyan-400 font-mono">
              {kpiData.billingRealizationRate}%
            </span>
            <span className="text-[11px] text-slate-400">Target: 92.0%</span>
          </div>
          <div className="w-full bg-[#202230] h-1.5 rounded-full mt-3 overflow-hidden">
            <div
              className="bg-cyan-400 h-full rounded-full transition-all"
              style={{ width: `${kpiData.billingRealizationRate}%` }}
            />
          </div>
          <div className="text-[11px] text-emerald-400 flex items-center space-x-1 mt-2 font-medium">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>+3.8% above industry benchmark</span>
          </div>
        </div>

        {/* KPI 2: Collection Realization */}
        <div className="p-4 rounded-2xl bg-[#161722] border border-[#262838] shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Collection Realization Rate</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline space-x-2 mt-2">
            <span className="text-3xl font-bold text-emerald-400 font-mono">
              {kpiData.collectionRealizationRate}%
            </span>
            <span className="text-[11px] text-slate-400">Target: 95.0%</span>
          </div>
          <div className="w-full bg-[#202230] h-1.5 rounded-full mt-3 overflow-hidden">
            <div
              className="bg-emerald-400 h-full rounded-full transition-all"
              style={{ width: `${kpiData.collectionRealizationRate}%` }}
            />
          </div>
          <div className="text-[11px] text-slate-400 mt-2">
            Average debtor collection: <span className="text-white font-medium">28 days</span>
          </div>
        </div>

        {/* KPI 3: Average Revenue Per Lawyer (ARPL) */}
        <div className="p-4 rounded-2xl bg-[#161722] border border-[#262838] shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Avg. Revenue Per Lawyer (ARPL)</span>
            <Users className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-bold text-white font-mono mt-2">
            ${kpiData.averageRevenuePerLawyer.toLocaleString()}
          </div>
          <div className="text-[11px] text-emerald-400 flex items-center space-x-1 mt-2 font-medium">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Top quartile AmLaw tier performance</span>
          </div>
        </div>

        {/* KPI 4: Total Lockup Period */}
        <div className="p-4 rounded-2xl bg-[#161722] border border-[#262838] shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Lockup Days (WIP + Debtors)</span>
            <Clock className="w-4 h-4 text-purple-400" />
          </div>
          <div className="flex items-baseline space-x-2 mt-2">
            <span className="text-3xl font-bold text-purple-400 font-mono">
              {kpiData.totalLockupDays} Days
            </span>
            <span className="text-[11px] text-slate-400">(WIP: 24d + Debtor: 28d)</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-2">
            Velocity to converted cash: <span className="text-white font-medium">Accelerating</span>
          </div>
        </div>

        {/* KPI 5: Operating Margin */}
        <div className="p-4 rounded-2xl bg-[#161722] border border-[#262838] shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Chambers Operating Margin</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-bold text-emerald-400 font-mono mt-2">
            {kpiData.operatingMarginPercent}%
          </div>
          <div className="text-[11px] text-slate-400 mt-2">
            After direct matter disbursements & AI infrastructure
          </div>
        </div>

        {/* KPI 6: Trust Account Compliance Score */}
        <div className="p-4 rounded-2xl bg-[#161722] border border-[#262838] shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Client Trust Ethics Compliance Score</span>
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="flex items-baseline space-x-2 mt-2">
            <span className="text-3xl font-bold text-cyan-400 font-mono">
              {kpiData.trustComplianceScore}%
            </span>
            <span className="text-[11px] text-emerald-400 font-semibold">COMPLIANT</span>
          </div>
          <div className="text-[11px] text-emerald-400 mt-2 flex items-center space-x-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Zero overdrafts, zero commingling detected</span>
          </div>
        </div>
      </div>

      {/* Visual Analytics Grid: Billing vs Collection Trend & Practice Area Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart 1: Monthly Billing vs Collection vs WIP (2 Cols) */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-[#161722] border border-[#262838] shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#262838] pb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <BarChart3 className="w-4 h-4 text-cyan-400" />
                <span>Monthly Billed Fees vs Collected Cash vs WIP</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Rolling 6-month law firm realization trajectory
              </p>
            </div>
            <div className="flex items-center space-x-1 bg-[#202230] p-1 rounded-xl border border-[#2d3044] text-[11px]">
              <button
                onClick={() => setSelectedPeriod('YTD')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  selectedPeriod === 'YTD' ? 'bg-cyan-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                YTD
              </button>
              <button
                onClick={() => setSelectedPeriod('Q3')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  selectedPeriod === 'Q3' ? 'bg-cyan-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Q3
              </button>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={kpiData.monthlyTrends} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <XAxis dataKey="month" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  tickFormatter={(val) => `$${val / 1000}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161722',
                    borderColor: '#262838',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#fff',
                  }}
                  formatter={(value: any) => [`$${Number(value).toLocaleString()}`, '']}
                />
                <Legend
                  wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                />
                <Bar dataKey="billed" name="Billed Fees" fill="#0284c7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="collected" name="Collected Cash" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="wip" name="Unbilled WIP" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Practice Area Revenue Breakdown (1 Col) */}
        <div className="p-5 rounded-2xl bg-[#161722] border border-[#262838] shadow-sm space-y-4">
          <div className="border-b border-[#262838] pb-3">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <PieChartIcon className="w-4 h-4 text-emerald-400" />
              <span>Revenue by Practice Area</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Contribution to firm top line</p>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={kpiData.practiceAreaBreakdown}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="revenue"
                >
                  {kpiData.practiceAreaBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161722',
                    borderColor: '#262838',
                    borderRadius: '12px',
                    fontSize: '11px',
                    color: '#fff',
                  }}
                  formatter={(value: any) => [`$${Number(value).toLocaleString()}`, 'Revenue']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 text-xs">
            {kpiData.practiceAreaBreakdown.map((pa, idx) => (
              <div key={idx} className="flex items-center justify-between text-slate-300">
                <div className="flex items-center space-x-2 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: pa.color }}
                  />
                  <span className="truncate">{pa.practiceArea}</span>
                </div>
                <div className="font-mono font-semibold text-white">
                  {pa.percentage}% (${(pa.revenue / 1000).toFixed(0)}k)
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Attorney Productivity & Realization Scorecard */}
      <div className="p-5 rounded-2xl bg-[#161722] border border-[#262838] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#262838] pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Users className="w-4 h-4 text-cyan-400" />
              <span>Attorney Billable Hours & Realization Scorecard</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Individual fee-earner target tracking and collection effectiveness
            </p>
          </div>

          <button
            onClick={() => {
              const csv = 'Attorney,Target Hours,Logged Hours,Billable Amount,Collected Amount,Realization\n' +
                kpiData.attorneyScorecard.map(a => `"${a.name}",${a.targetHours},${a.loggedHours},${a.billableAmount},${a.collectedAmount},${a.realizationRate}%`).join('\n');
              const blob = new Blob([csv], { type: 'text/csv' });
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `attorney_kpi_scorecard_${new Date().toISOString().split('T')[0]}.csv`;
              a.click();
            }}
            className="px-3 py-1.5 rounded-xl bg-[#202230] text-slate-300 hover:text-white border border-[#2d3044] text-xs font-semibold flex items-center space-x-1.5 self-start sm:self-auto"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Scorecard</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-[#1c1e2d] text-slate-400 font-semibold border-b border-[#262838]">
              <tr>
                <th className="py-3 px-4">Fee Earner / Advocate</th>
                <th className="py-3 px-4 text-center">Annual Target</th>
                <th className="py-3 px-4 text-center">Logged Hours</th>
                <th className="py-3 px-4 text-center">Target Progress</th>
                <th className="py-3 px-4 text-right">Billable Amount</th>
                <th className="py-3 px-4 text-right">Collected Amount</th>
                <th className="py-3 px-4 text-center">Realization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262838]">
              {kpiData.attorneyScorecard.map((attorney, idx) => {
                const progressPct = Math.min(
                  100,
                  Math.round((attorney.loggedHours / attorney.targetHours) * 100)
                );
                return (
                  <tr key={idx} className="hover:bg-[#1a1c2a] transition-colors">
                    <td className="py-3 px-4 font-semibold text-white">
                      {attorney.name}
                    </td>
                    <td className="py-3 px-4 text-center font-mono">
                      {attorney.targetHours} hrs
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-white">
                      {attorney.loggedHours} hrs
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center space-x-2">
                        <div className="w-20 bg-[#202230] h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              progressPct >= 100 ? 'bg-emerald-400' : 'bg-cyan-400'
                            }`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-slate-400">
                          {progressPct}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-200">
                      ${attorney.billableAmount.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400">
                      ${attorney.collectedAmount.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                        {attorney.realizationRate}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
