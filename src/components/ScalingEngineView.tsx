import React, { useState } from 'react';
import {
  Server,
  Database,
  Globe,
  Zap,
  ShieldCheck,
  Cpu,
  Layers,
  ArrowRight,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  Code2,
  Lock,
  Search,
  Activity,
  Radio,
  Sliders,
  Play,
  RotateCw,
  SlidersHorizontal,
  ChevronRight,
  Sparkles,
  Check,
  Plus
} from 'lucide-react';
import { Tenant, User, Matter, TrustTransaction, TenantTier } from '../types';
import { ScalingOrchestrator, EdgeSimulationResult } from '../services/scalingOrchestrator';

interface ScalingEngineViewProps {
  currentTenant: Tenant;
  tenants: Tenant[];
  onSelectTenant: (tenant: Tenant) => void;
  onOpenOnboardingModal: () => void;
}

export const ScalingEngineView: React.FC<ScalingEngineViewProps> = ({
  currentTenant,
  tenants,
  onSelectTenant,
  onOpenOnboardingModal,
}) => {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<'pooling' | 'edge' | 'hotswap' | 'fleet'>('pooling');

  // PgBouncer metrics state
  const metrics = ScalingOrchestrator.getPgBouncerMetrics();

  // RLS Query simulator state
  const [selectedRLSTenant, setSelectedRLSTenant] = useState<Tenant>(currentTenant);
  const [selectedRLSQuery, setSelectedRLSQuery] = useState<'SELECT_MATTERS' | 'SELECT_TRUST_LEDGER' | 'INSERT_MATTER'>('SELECT_MATTERS');
  const [isExecutingRLS, setIsExecutingRLS] = useState(false);
  const [rlsExecutionResult, setRlsExecutionResult] = useState<ReturnType<typeof ScalingOrchestrator.generateRLSTransactionPlan> | null>(
    ScalingOrchestrator.generateRLSTransactionPlan(currentTenant, 'SELECT_MATTERS')
  );

  // Edge simulator state
  const [simulatedUrl, setSimulatedUrl] = useState<string>(
    currentTenant.customDomain || `${currentTenant.slug}.vanolaw.com`
  );
  const [edgeResult, setEdgeResult] = useState<EdgeSimulationResult>(
    ScalingOrchestrator.simulateEdgeRouting(simulatedUrl, tenants)
  );

  // Hot-Swap DAO state
  const [hotSwapTenant, setHotSwapTenant] = useState<Tenant>(currentTenant);
  const [hotSwapRunning, setHotSwapRunning] = useState(false);
  const [hotSwapStepIndex, setHotSwapStepIndex] = useState(0);
  const [hotSwapLogs, setHotSwapLogs] = useState<string[]>([]);

  // Search in Fleet
  const [fleetSearch, setFleetSearch] = useState('');

  const handleRunRLSSimulation = () => {
    setIsExecutingRLS(true);
    setTimeout(() => {
      setRlsExecutionResult(ScalingOrchestrator.generateRLSTransactionPlan(selectedRLSTenant, selectedRLSQuery));
      setIsExecutingRLS(false);
    }, 280);
  };

  const handleTestEdgeRequest = (urlToTest?: string) => {
    const target = urlToTest || simulatedUrl;
    setEdgeResult(ScalingOrchestrator.simulateEdgeRouting(target, tenants));
  };

  const handleRunHotSwap = async () => {
    setHotSwapRunning(true);
    setHotSwapStepIndex(1);
    setHotSwapLogs([`[00:00:01] INITIATING HOT-SWAP FOR ${hotSwapTenant.firmName} (${hotSwapTenant.id})...`]);

    await new Promise((r) => setTimeout(r, 600));
    setHotSwapStepIndex(2);
    setHotSwapLogs((prev) => [
      ...prev,
      `[00:00:02] Container db-dedicated-${hotSwapTenant.slug} provisioned on us-east-1 (16GB RAM, 4 vCPUs).`,
      `[00:00:02] Logical replication slot vano_repl_${hotSwapTenant.slug} initiated from primary shared cluster.`,
    ]);

    await new Promise((r) => setTimeout(r, 800));
    setHotSwapStepIndex(3);
    setHotSwapLogs((prev) => [
      ...prev,
      `[00:00:03] WAL catch-up completed. Delta lag: 0 bytes. Target node in sync.`,
      `[00:00:03] ACQUIRING ATOMIC REDIS LOCK: lock:tenant:db_route:${hotSwapTenant.id}`,
    ]);

    await new Promise((r) => setTimeout(r, 700));
    setHotSwapStepIndex(4);
    setHotSwapLogs((prev) => [
      ...prev,
      `[00:00:04] EXECUTED: HSET tenant:db_route:${hotSwapTenant.id} host db-dedicated-${hotSwapTenant.slug}.vanolaw.internal`,
      `[00:00:04] Draining 12 in-flight queries from shared PgBouncer pool. 0 dropped connections.`,
      `[00:00:04] 100% of incoming tenant traffic seamlessly routed to dedicated PostgreSQL cluster!`,
    ]);

    setHotSwapRunning(false);
  };

  const filteredTenants = tenants.filter(
    (t) =>
      t.firmName.toLowerCase().includes(fleetSearch.toLowerCase()) ||
      t.slug.toLowerCase().includes(fleetSearch.toLowerCase()) ||
      (t.customDomain && t.customDomain.toLowerCase().includes(fleetSearch.toLowerCase()))
  );

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Top Banner Header */}
      <div className="bg-slate-900 rounded-3xl p-6 sm:p-8 text-white border border-slate-800 shadow-xl relative overflow-hidden">
        {/* Subtle geometric grid background */}
        <div className="absolute inset-0 bg-[radial-gradient(#1e3a8a_1px,transparent_1px)] [background-size:16px_16px] opacity-25 pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center space-x-2.5">
              <div className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-mono text-xs font-bold border border-blue-500/30 flex items-center space-x-1.5">
                <Radio className="w-3 h-3 text-blue-400 animate-pulse" />
                <span>INFRASTRUCTURE ENGINE v4.2</span>
              </div>
              <span className="text-xs text-slate-400 font-mono">
                PgBouncer + PostgreSQL RLS + Cloudflare Anycast Edge
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Automated Zero-Touch Multi-Tenant Scaling Engine
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Orchestrating high-concurrency connection pooling, dynamic Row-Level Security tenant isolation, hot-swappable enterprise DAO routing, and zero-touch custom domain provisioning across thousands of law firms.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={onOpenOnboardingModal}
              className="px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-900/30 transition-all flex items-center justify-center space-x-2 border border-blue-400/30"
            >
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Launch Zero-Touch Onboarding Wizard</span>
            </button>
          </div>
        </div>

        {/* Global Cluster Live KPI Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-800 text-xs">
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
            <div className="text-slate-400 font-medium text-[11px]">Total Pooled Conns</div>
            <div className="text-lg font-mono font-extrabold text-white mt-0.5">
              {metrics.activeClientConnections.toLocaleString()}
              <span className="text-[10px] text-emerald-400 font-normal ml-1">/ 96 server</span>
            </div>
            <div className="text-[10px] text-blue-400 font-mono mt-0.5">
              Ratio: {metrics.multiplexingRatio}
            </div>
          </div>

          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
            <div className="text-slate-400 font-medium text-[11px]">Cluster Query Rate</div>
            <div className="text-lg font-mono font-extrabold text-white mt-0.5">
              {metrics.queriesPerSecond.toLocaleString()} <span className="text-xs font-normal text-slate-400">QPS</span>
            </div>
            <div className="text-[10px] text-emerald-400 font-mono mt-0.5">
              Avg Wait: {metrics.averageWaitTimeMs}ms
            </div>
          </div>

          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
            <div className="text-slate-400 font-medium text-[11px]">Edge Latency (P99)</div>
            <div className="text-lg font-mono font-extrabold text-white mt-0.5">
              1.1 <span className="text-xs font-normal text-slate-400">ms</span>
            </div>
            <div className="text-[10px] text-indigo-300 font-mono mt-0.5">
              Redis Edge KV Lookup
            </div>
          </div>

          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
            <div className="text-slate-400 font-medium text-[11px]">RLS Isolation Status</div>
            <div className="text-lg font-mono font-extrabold text-emerald-400 mt-0.5 flex items-center space-x-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>100% Zero-Leak</span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono mt-0.5">
              SET LOCAL Transaction Binding
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="flex border-b border-slate-200 bg-white rounded-2xl p-1.5 shadow-xs overflow-x-auto">
        {[
          { id: 'pooling', label: 'Connection Pooling & RLS Isolation', icon: Database },
          { id: 'edge', label: 'Wildcard Edge & SSL Routing', icon: Globe },
          { id: 'hotswap', label: 'Hot-Swappable DAO & Redis Router', icon: Cpu },
          { id: 'fleet', label: 'Multi-Tenant Fleet Directory', icon: Layers },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Connection Pooling & RLS Isolation */}
      {activeTab === 'pooling' && (
        <div className="space-y-6">
          {/* PgBouncer Pool Overview */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                  <Database className="w-5 h-5 text-blue-600" />
                  <span>PgBouncer Connection Pooling Architecture</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Multiplexing thousands of active legal practice client sockets over a lean pool of PostgreSQL backend connections using TRANSACTION pooling mode.
                </p>
              </div>

              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                POOLING MODE: TRANSACTION
              </span>
            </div>

            {/* PgBouncer Pool Topology Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {metrics.pools.map((p, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 font-mono">{p.name}</span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-blue-100 text-blue-800 rounded">
                      Port {p.port}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-600 leading-snug">{p.description}</p>

                  <div className="pt-2 border-t border-slate-200/80 space-y-1.5 text-xs font-mono">
                    <div className="flex justify-between text-slate-600">
                      <span>Active Clients:</span>
                      <span className="font-bold text-slate-900">{p.activeClients} sockets</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Server Conns:</span>
                      <span className="font-bold text-emerald-700">{p.serverConns} backend (Idle: {p.idleConns})</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Query Throughput:</span>
                      <span className="font-bold text-blue-700">{p.qps.toLocaleString()} QPS ({p.avgQueryMs}ms)</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Dynamic PostgreSQL Row-Level Security (RLS) Simulator */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <span>Dynamic Row-Level Security (RLS) Transaction Binding</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Inspect how each transaction binds <code className="text-blue-600 font-mono">SET LOCAL app.current_tenant_id</code> to ensure mathematical isolation on the shared database instance.
                </p>
              </div>

              {/* Selector Controls */}
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={selectedRLSTenant.id}
                  onChange={(e) => {
                    const found = tenants.find((t) => t.id === e.target.value);
                    if (found) setSelectedRLSTenant(found);
                  }}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.firmName} ({t.id})
                    </option>
                  ))}
                </select>

                <select
                  value={selectedRLSQuery}
                  onChange={(e) => setSelectedRLSQuery(e.target.value as any)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                >
                  <option value="SELECT_MATTERS">SELECT Matters (Active Dockets)</option>
                  <option value="SELECT_TRUST_LEDGER">SELECT Client Trust Ledger (ABA 1.15)</option>
                  <option value="INSERT_MATTER">INSERT Matter (Constraint Validation)</option>
                </select>

                <button
                  onClick={handleRunRLSSimulation}
                  disabled={isExecutingRLS}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-xs"
                >
                  {isExecutingRLS ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  <span>Run Query Plan</span>
                </button>
              </div>
            </div>

            {/* Simulated Query & Kernel Output */}
            {rlsExecutionResult && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* SQL Code Artifact */}
                <div className="rounded-2xl bg-slate-950 p-4 border border-slate-800 text-slate-200 font-mono text-xs space-y-2 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-800 pb-2">
                    <span className="font-bold text-blue-400">SQL TRANSACTION BINDING</span>
                    <span>ENGINE: POSTGRESQL 15.2</span>
                  </div>
                  <pre className="overflow-x-auto whitespace-pre-wrap leading-relaxed text-blue-300">
                    {rlsExecutionResult.sql}
                  </pre>
                  <div className="pt-2 border-t border-slate-800/80 text-[10px] text-slate-400">
                    <span className="text-amber-400 font-bold">RLS POLICY:</span> {rlsExecutionResult.rlsPolicyTriggered}
                  </div>
                </div>

                {/* Kernel Output Execution Plan */}
                <div className="rounded-2xl bg-slate-900 p-4 border border-slate-800 text-emerald-400 font-mono text-xs space-y-2 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-800 pb-2">
                    <span className="font-bold text-emerald-400">POSTGRES KERNEL EXECUTION PLAN</span>
                    <span>EXPLAIN ANALYZE</span>
                  </div>
                  <pre className="overflow-x-auto whitespace-pre-wrap leading-relaxed text-emerald-300">
                    {rlsExecutionResult.executionKernelOutput}
                  </pre>
                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-emerald-400 font-bold">
                    <span>SECURITY PROOF:</span>
                    <span>ZERO DATA LEAKAGE CONFIRMED</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Wildcard Edge & SSL Routing */}
      {activeTab === 'edge' && (
        <div className="space-y-6">
          {/* Edge Request Inspector Simulator */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <Globe className="w-5 h-5 text-indigo-600" />
                <span>Wildcard Subdomain & Edge API Gateway Inspector</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Every request to <code className="font-mono text-blue-600">*.vanolaw.com</code> or whitelabel custom domains is intercepted by Edge API Middleware (Cloudflare Workers / Next.js Edge), resolved via Redis KV in &lt;1.2ms, and injected with verified tenant headers.
              </p>
            </div>

            {/* Interactive URL Request Bar */}
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center gap-2">
              <div className="relative flex-1 w-full">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                  https://
                </span>
                <input
                  type="text"
                  value={simulatedUrl}
                  onChange={(e) => setSimulatedUrl(e.target.value)}
                  className="w-full pl-20 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  placeholder="e.g. vanolaw.vanolaw.com or portal.apexsterling.com"
                />
              </div>

              <button
                onClick={() => handleTestEdgeRequest()}
                className="w-full sm:w-auto px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center space-x-1.5"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Inspect Edge Handshake</span>
              </button>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500 font-semibold text-[11px]">Quick Edge Tests:</span>
              {tenants.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    const host = t.customDomain || `${t.slug}.vanolaw.com`;
                    setSimulatedUrl(host);
                    handleTestEdgeRequest(host);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-[11px] transition-colors"
                >
                  {t.slug}.vanolaw.com
                </button>
              ))}
            </div>

            {/* Edge Inspection Result Card */}
            <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 text-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-2">
                <div className="flex items-center space-x-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${edgeResult.isMatched ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
                  <span className="text-xs font-bold font-mono text-white">
                    EDGE_STATUS: {edgeResult.isMatched ? '200 OK (MATCHED)' : '404 NOT_FOUND'}
                  </span>
                </div>
                <div className="flex items-center space-x-3 text-[11px] font-mono text-slate-400">
                  <span>Edge POP: <span className="text-blue-400">{edgeResult.edgePop}</span></span>
                  <span>Redis Lookup: <span className="text-emerald-400">{edgeResult.redisLookupTimeMs} ms</span></span>
                  <span>TLS: <span className="text-indigo-400">{edgeResult.tlsVersion}</span></span>
                </div>
              </div>

              {/* Injected HTTP Headers Table */}
              <div>
                <div className="text-[11px] font-mono font-bold text-slate-400 mb-2">
                  EDGE INJECTED CONTEXT HEADERS (Sent to Origin Application):
                </div>
                <div className="bg-slate-900 rounded-xl p-3 border border-slate-800/80 font-mono text-xs space-y-1.5 overflow-x-auto">
                  {Object.entries(edgeResult.headersInjected).map(([k, v]) => (
                    <div key={k} className="flex items-start space-x-3">
                      <span className="text-blue-400 w-48 flex-shrink-0 font-bold">{k}:</span>
                      <span className="text-emerald-300 break-all">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Resolved Database Route */}
              <div className="pt-2 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400">Target DAO Routing:</span>
                <span className="font-bold text-amber-400">{edgeResult.databaseRoute}</span>
              </div>
            </div>
          </div>

          {/* Automated CNAME & SSL Registry Table */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Custom Domain CNAME & Universal SSL Registry
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Automated issuance and renewal of TLS 1.3 certificates via Cloudflare Custom Hostname API.
                </p>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full border border-blue-200">
                AUTO-RENEW: ENABLED
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold bg-slate-50">
                    <th className="py-2.5 px-3 rounded-l-xl">Firm & Subdomain</th>
                    <th className="py-2.5 px-3">Custom CNAME Domain</th>
                    <th className="py-2.5 px-3">CNAME Target</th>
                    <th className="py-2.5 px-3">SSL Certificate</th>
                    <th className="py-2.5 px-3 rounded-r-xl">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {tenants.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-3 font-bold text-slate-900 font-sans">
                        <div>{t.firmName}</div>
                        <div className="text-[11px] font-mono text-blue-600">{t.slug}.vanolaw.com</div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-800">
                        {t.customDomain || <span className="text-slate-400 font-normal">None (Wildcard only)</span>}
                      </td>
                      <td className="py-3 px-3 text-slate-600">edge.vanolaw.com</td>
                      <td className="py-3 px-3">
                        <span className="text-emerald-700 font-semibold">
                          {t.domainRouting?.sslProvider || 'Cloudflare Universal SSL'}
                        </span>
                        <div className="text-[10px] text-slate-400">TLS 1.3 (SNI Verified)</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>ACTIVE</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Hot-Swappable DAO & Redis Router */}
      {activeTab === 'hotswap' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <Cpu className="w-5 h-5 text-amber-600" />
                <span>Hot-Swappable DAO Architecture & Redis Dynamic Connection Router</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Enterprise tenants can be hot-swapped from the shared multi-tenant database to a dedicated PostgreSQL instance in real-time by atomically updating their connection pointer in Redis, with zero dropped transactions.
              </p>
            </div>

            {/* Interactive Hot-Swap Execution Unit */}
            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Select Target Tenant for Live Migration / Hot-Swap:
                  </label>
                  <select
                    value={hotSwapTenant.id}
                    onChange={(e) => {
                      const t = tenants.find((x) => x.id === e.target.value);
                      if (t) setHotSwapTenant(t);
                    }}
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  >
                    {tenants.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.firmName} — Current Mode: {t.databaseRouting?.mode || 'shared_pool'}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={handleRunHotSwap}
                  disabled={hotSwapRunning}
                  className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md flex items-center space-x-2"
                >
                  {hotSwapRunning ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Zap className="w-4 h-4 text-white" />
                  )}
                  <span>
                    {hotSwapRunning ? 'Executing Zero-Downtime Swap...' : 'Execute Hot-Swap Migration'}
                  </span>
                </button>
              </div>

              {/* Progress Steps of Hot-Swap */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 text-xs">
                {[
                  { step: 1, label: '1. Provision Container', detail: 'Spin up isolated PG 15.2 node' },
                  { step: 2, label: '2. WAL Replication', detail: 'Catch up logical delta slot' },
                  { step: 3, label: '3. Atomic Redis Pointer', detail: 'HSET tenant:db_route pointer' },
                  { step: 4, label: '4. Drain Connections', detail: '0 dropped client queries' },
                ].map((s) => (
                  <div
                    key={s.step}
                    className={`p-3 rounded-xl border font-mono ${
                      hotSwapStepIndex >= s.step
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-bold'
                        : 'bg-white border-slate-200 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center space-x-1.5">
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] ${
                        hotSwapStepIndex >= s.step ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'
                      }`}>
                        {hotSwapStepIndex > s.step ? '✓' : s.step}
                      </div>
                      <span className="text-[11px]">{s.label}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1 font-sans">{s.detail}</div>
                  </div>
                ))}
              </div>

              {/* Live Migration Terminal */}
              <div className="rounded-2xl bg-slate-950 p-4 border border-slate-800 text-amber-400 font-mono text-[11px] max-h-40 overflow-y-auto space-y-1">
                <div className="text-slate-500 border-b border-slate-800 pb-1 flex justify-between">
                  <span>REDIS_DAO_HOTSWAP_ENGINE :: LOGS</span>
                  <span>ATOMIC TRANSACTION POINTER</span>
                </div>
                {hotSwapLogs.length === 0 ? (
                  <div className="text-slate-600">Ready to simulate live zero-downtime database hot-swap.</div>
                ) : (
                  hotSwapLogs.map((log, i) => <div key={i}>{log}</div>)
                )}
              </div>
            </div>

            {/* Redis DAO Lookup Blueprint */}
            <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-slate-300 font-mono text-xs space-y-2">
              <div className="text-slate-400 text-[11px] font-bold">
                DATA ACCESS LAYER (DAO) REDIS KEY STRUCTURE:
              </div>
              <pre className="text-blue-300 text-[11px] overflow-x-auto whitespace-pre-wrap">
{`// Key: tenant:db_route:{tenant_id}
{
  "tenant_id": "${hotSwapTenant.id}",
  "mode": "${hotSwapTenant.databaseRouting?.mode || 'dedicated_instance'}",
  "host": "${hotSwapTenant.databaseRouting?.poolerHost || 'db-dedicated-vanolaw.internal'}",
  "pool_size": 64,
  "transaction_level_rls": ${hotSwapTenant.databaseRouting?.isDedicated ? 'false' : 'true'},
  "dedicated_container": "${hotSwapTenant.databaseRouting?.dedicatedClusterId || 'cluster-node-dedicated-01'}"
}`}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Multi-Tenant Fleet Directory */}
      {activeTab === 'fleet' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                  <Layers className="w-5 h-5 text-blue-600" />
                  <span>Onboarded Law Firm Fleet Directory</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live status, database routing tier, and active context switching for all onboarded law practices.
                </p>
              </div>

              {/* Search & Actions */}
              <div className="flex items-center space-x-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={fleetSearch}
                    onChange={(e) => setFleetSearch(e.target.value)}
                    placeholder="Filter law firms..."
                    className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 w-48"
                  />
                </div>

                <button
                  onClick={onOpenOnboardingModal}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Onboard Firm</span>
                </button>
              </div>
            </div>

            {/* Fleet Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {filteredTenants.map((t) => {
                const isSelected = currentTenant.id === t.id;
                const isDedicated = t.databaseRouting?.isDedicated;

                return (
                  <div
                    key={t.id}
                    className={`p-5 rounded-2xl border transition-all ${
                      isSelected
                        ? 'bg-blue-50/70 border-blue-600 ring-2 ring-blue-600/20 shadow-md'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-xs"
                          style={{ backgroundColor: t.branding.primaryColor }}
                        >
                          {t.firmName.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">{t.firmName}</h4>
                          <span className="text-xs font-mono text-blue-600">
                            {t.slug}.vanolaw.com
                          </span>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase ${
                          t.tier === 'enterprise'
                            ? 'bg-purple-100 text-purple-800 border border-purple-200'
                            : 'bg-blue-100 text-blue-800 border border-blue-200'
                        }`}
                      >
                        {t.tier || 'standard'}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] font-mono pt-3 border-t border-slate-100">
                      <div>
                        <span className="text-slate-400 block">Database Mode:</span>
                        <span className="font-semibold text-slate-800">
                          {isDedicated ? 'Dedicated Node' : 'Shared PgBouncer Pool'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Throughput:</span>
                        <span className="font-semibold text-emerald-700">
                          {t.databaseRouting?.qps || 380} QPS ({t.databaseRouting?.activeClients || 95} clients)
                        </span>
                      </div>
                      <div className="col-span-2">
                        <span className="text-slate-400 block">Custom Domain:</span>
                        <span className="font-semibold text-indigo-700">
                          {t.customDomain || 'None (Wildcard Only)'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between pt-2">
                      <span className="text-[10px] text-slate-400">
                        Jurisdiction: {t.settings.stateJurisdiction.substring(0, 28)}...
                      </span>

                      {isSelected ? (
                        <span className="text-xs font-bold text-blue-700 flex items-center space-x-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>Active Context</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => onSelectTenant(t)}
                          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-blue-700 text-white text-xs font-bold transition-colors flex items-center space-x-1"
                        >
                          <span>Switch Context</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
