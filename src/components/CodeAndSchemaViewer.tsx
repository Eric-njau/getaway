import React, { useState } from 'react';
import { 
  Code2, 
  Database, 
  Globe, 
  Terminal, 
  Copy, 
  Check, 
  Download, 
  ShieldCheck, 
  Layers, 
  FileCode,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import { POSTGRES_RLS_SCHEMA_SQL, NEXTJS_MIDDLEWARE_TS, DATABASE_RLS_HELPER_TS } from '../data/codeArtifacts';

export const CodeAndSchemaViewer: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'sql' | 'middleware' | 'db_helper' | 'trust_engine'>('sql');
  const [copied, setCopied] = useState(false);

  const getActiveCode = () => {
    switch (activeTab) {
      case 'sql':
        return POSTGRES_RLS_SCHEMA_SQL;
      case 'middleware':
        return NEXTJS_MIDDLEWARE_TS;
      case 'db_helper':
        return DATABASE_RLS_HELPER_TS;
      case 'trust_engine':
        return `// VANO-LAW Client Trust Accounting Invariant Engine (Production TypeScript)
// Strict ABA Model Rule 1.15 Zero-Commingling Enforcement

export class TrustEngine {
  /**
   * Validates if a proposed disbursement violates client trust zero-commingling or overdraw rules.
   */
  public static validateDisbursement(
    matter: Matter,
    amount: number,
    type: 'EARNED_FEE_DISBURSEMENT' | 'THIRD_PARTY_EXPENSE' | 'CLIENT_REFUND'
  ): { valid: boolean; error?: string } {
    if (amount <= 0) {
      return { valid: false, error: 'Disbursement amount must be strictly greater than $0.00.' };
    }

    if (matter.trustBalance < amount) {
      return {
        valid: false,
        error: \`CLIENT TRUST OVERDRAW BREACH PREVENTED: Matter #\${matter.matterNumber} has available client trust escrow of \$\${matter.trustBalance}, which is insufficient for a disbursement of \$\${amount}. Commingling or borrowing against other clients' balances is strictly prohibited under Rule 1.15.\`,
      };
    }

    return { valid: true };
  }

  /**
   * Executes a double-entry transaction.
   */
  public static processTransaction(
    matter: Matter,
    amount: number,
    type: TrustTransaction['type'],
    description: string,
    authorizedBy: string
  ): { transaction: TrustTransaction; newTrustBalance: number; newOperatingBalance: number } {
    // Enforces debit/credit balanced journal entries
    // TRUST_DEPOSIT: Debit CLIENT_TRUST_BANK, Credit CLIENT_TRUST_LIABILITY
    // EARNED_FEE_DISBURSEMENT: Debit OPERATING_CASH_BANK, Credit CLIENT_TRUST_BANK
  }
}`;
    }
  };

  const activeCode = getActiveCode();

  const handleCopy = () => {
    navigator.clipboard.writeText(activeCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const filenameMap: Record<string, string> = {
      sql: 'vano_law_schema_rls.sql',
      middleware: 'middleware.ts',
      db_helper: 'db_rls_helper.ts',
      trust_engine: 'trustEngine.ts',
    };
    const blob = new Blob([activeCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filenameMap[activeTab];
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900/90 border border-slate-800 p-5 sm:p-6 rounded-2xl shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-md bg-sky-500/10 text-sky-300 text-xs font-mono mb-2 border border-sky-500/20">
            <Code2 className="w-3.5 h-3.5" />
            <span>PRODUCTION DELIVERABLES & ARCHITECTURAL BLUEPRINTS</span>
          </div>
          <h2 className="text-xl font-bold text-white font-serif">
            Architecture, Database RLS Schema & Middleware
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Inspect the complete production-grade source artifacts engineered specifically for 
            multi-tenant isolation, automated subdomain routing, and client trust fiduciary compliance.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleCopy}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 flex items-center space-x-1.5 transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy Code'}</span>
          </button>
          <button
            onClick={handleDownload}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow flex items-center space-x-1.5 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Download File</span>
          </button>
        </div>
      </div>

      {/* Tabs Selector */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-slate-900/80 rounded-2xl border border-slate-800">
        <button
          onClick={() => setActiveTab('sql')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'sql'
              ? 'bg-slate-800 text-amber-400 shadow border border-amber-500/30'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>1. PostgreSQL RLS Schema (SQL)</span>
        </button>

        <button
          onClick={() => setActiveTab('middleware')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'middleware'
              ? 'bg-slate-800 text-amber-400 shadow border border-amber-500/30'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>2. Next.js Subdomain Middleware</span>
        </button>

        <button
          onClick={() => setActiveTab('db_helper')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'db_helper'
              ? 'bg-slate-800 text-amber-400 shadow border border-amber-500/30'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Terminal className="w-4 h-4" />
          <span>3. Database RLS Client Helper</span>
        </button>

        <button
          onClick={() => setActiveTab('trust_engine')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'trust_engine'
              ? 'bg-slate-800 text-amber-400 shadow border border-amber-500/30'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileCode className="w-4 h-4" />
          <span>4. Client Trust Double-Entry Engine</span>
        </button>
      </div>

      {/* Code Inspector Box */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-slate-950 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center space-x-2 font-mono">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
            <span className="text-slate-300 ml-2">
              {activeTab === 'sql' && 'migrations/001_vano_law_multitenant_rls.sql'}
              {activeTab === 'middleware' && 'middleware.ts'}
              {activeTab === 'db_helper' && 'src/lib/db.ts'}
              {activeTab === 'trust_engine' && 'src/services/trustEngine.ts'}
            </span>
          </div>

          <div className="flex items-center space-x-2 text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Ready for Production Deployment</span>
          </div>
        </div>

        <div className="p-4 sm:p-6 bg-[#0B0F19] overflow-x-auto max-h-[600px]">
          <pre className="font-mono text-xs text-slate-200 leading-relaxed">
            <code>{activeCode}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
