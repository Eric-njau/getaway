import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Search, 
  AlertTriangle, 
  CheckCircle2, 
  Building, 
  UserX, 
  HelpCircle, 
  FileBadge, 
  Scale, 
  ChevronRight,
  Filter
} from 'lucide-react';
import { Tenant, Matter, ConflictCheckItem, User } from '../types';
import { ConflictEngine } from '../services/conflictEngine';

interface ConflictSearchEngineProps {
  tenant: Tenant;
  matters: Matter[];
  currentUser: User;
  onClearConflict: (matterId: string, partnerNotes: string) => void;
}

export const ConflictSearchEngine: React.FC<ConflictSearchEngineProps> = ({
  tenant,
  matters,
  currentUser,
  onClearConflict,
}) => {
  const [query, setQuery] = useState('Quantix');
  const [results, setResults] = useState<ConflictCheckItem[]>(() =>
    ConflictEngine.runConflictCheck('Quantix', matters)
  );
  const [selectedResult, setSelectedResult] = useState<ConflictCheckItem | null>(null);
  const [partnerNotes, setPartnerNotes] = useState('Ethical screen implemented between M&A team and Litigation team. Formal client conflict waiver executed.');
  const [clearedNotice, setClearedNotice] = useState<string | null>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    const res = ConflictEngine.runConflictCheck(query, matters);
    setResults(res);
    setSelectedResult(res[0] || null);
    setClearedNotice(null);
  };

  const handlePartnerClear = (matterNumber: string) => {
    const targetMatter = matters.find((m) => m.matterNumber === matterNumber);
    if (!targetMatter) return;

    onClearConflict(targetMatter.id, partnerNotes);
    setClearedNotice(`Conflict for Matter #${matterNumber} officially CLEARED by Partner ${currentUser.name}. Matter intake unlocked.`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900/80 border border-slate-800/90 p-6 sm:p-7 rounded-3xl shadow-xl backdrop-blur-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-2xl bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-md bg-purple-500/10 text-purple-300 text-[11px] font-mono mb-1 border border-purple-500/20 font-semibold">
                <span>ABA MODEL RULES 1.7 & 1.9 COMPLIANCE ENGINE</span>
              </div>
              <h2 className="text-xl font-bold text-white font-serif tracking-tight">
                Conflict of Interest Fuzzy Search & Clearance
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 max-w-2xl">
                Fuzzy full-text scan indexing existing clients, adverse parties, corporate subsidiaries, 
                opposing counsel, and expert witnesses across all historical matters in <span className="text-slate-200 font-semibold">{tenant.firmName}</span>.
              </p>
            </div>
          </div>

          <div className="text-xs text-slate-400 font-mono bg-slate-950/90 p-3 rounded-2xl border border-slate-800 shadow-inner">
            <div>Scope: <span className="text-amber-400 font-bold">{tenant.slug}</span></div>
            <div>Indexed Parties: <span className="text-emerald-400 font-bold">{matters.flatMap(m => m.parties).length + matters.length}</span> entities</div>
          </div>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="mt-5 flex gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search potential client, adverse company, witness, or subsidiary (e.g. Quantix, Altus, AeroTurbine, Keystone)..."
              className="w-full pl-11 pr-4 py-3 bg-slate-950/90 border border-slate-700/80 rounded-2xl text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 shadow-inner"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm rounded-2xl shadow-lg shadow-amber-500/20 transition-all flex items-center space-x-2 hover:scale-[1.02] active:scale-[0.98]"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Execute Search</span>
          </button>
        </form>

        {/* Quick Suggestion Pills */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Test Fuzzy Queries:</span>
          {['Quantix', 'Altus FinTech', 'Helios Global', 'Keystone Syndicate', 'Synapse Optics', 'HyperFlow'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setQuery(sample);
                const res = ConflictEngine.runConflictCheck(sample, matters);
                setResults(res);
                setSelectedResult(res[0] || null);
                setClearedNotice(null);
              }}
              className="px-2.5 py-1 bg-slate-950/90 hover:bg-slate-800 text-slate-300 rounded-xl border border-slate-800 text-[11px] transition-all hover:border-slate-700 shadow-sm"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      {clearedNotice && (
        <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-800 text-emerald-200 text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{clearedNotice}</span>
        </div>
      )}

      {/* Results Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Results List (6 cols) */}
        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span className="font-semibold text-slate-300">
              Matched Entities ({results.length})
            </span>
            <span>Sorted by Fuzzy Similarity</span>
          </div>

          {results.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-xs space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
              <div className="font-bold text-white text-sm">NO DIRECT CONFLICT FOUND</div>
              <p className="text-slate-400 max-w-sm mx-auto">
                No matching active clients, adverse parties, or corporate affiliates found for query "{query}".
              </p>
            </div>
          ) : (
            results.map((res) => {
              const isSelected = selectedResult?.id === res.id;
              return (
                <div
                  key={res.id}
                  onClick={() => setSelectedResult(res)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-slate-800 border-amber-500/50 shadow-md ring-1 ring-amber-500/30'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-sm">{res.matchName}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase border ${
                        res.riskLevel === 'HIGH'
                          ? 'bg-rose-950/80 text-rose-300 border-rose-800'
                          : 'bg-amber-950/80 text-amber-300 border-amber-800'
                      }`}
                    >
                      {res.riskLevel} CONFLICT RISK
                    </span>
                  </div>

                  <div className="mt-2 text-xs text-slate-400">
                    <div>Role: <span className="text-slate-200 font-medium">{res.matchType}</span> in Matter #{res.matterNumber}</div>
                    <div className="text-[11px] text-slate-500 italic mt-0.5">{res.matterTitle}</div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px] border-t border-slate-800/80 pt-2">
                    <span className="text-slate-400">Similarity Match:</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-24 bg-slate-950 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full ${res.similarityScore > 80 ? 'bg-rose-500' : 'bg-amber-500'}`}
                          style={{ width: `${res.similarityScore}%` }}
                        />
                      </div>
                      <span className="font-mono font-bold text-amber-300">{res.similarityScore}%</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Conflict Analysis & Partner Clearance Dossier (6 cols) */}
        <div className="lg:col-span-6">
          {selectedResult ? (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
              <div className="border-b border-slate-800 pb-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-amber-400 font-bold">
                    CONFLICT DOSSIER: {selectedResult.matchName}
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase border ${
                    selectedResult.riskLevel === 'HIGH'
                      ? 'bg-rose-950 text-rose-300 border-rose-800'
                      : 'bg-amber-950 text-amber-300 border-amber-800'
                  }`}>
                    {selectedResult.riskLevel} ALERT
                  </span>
                </div>
                <h3 className="text-base font-bold text-white mt-2 font-serif">
                  {selectedResult.matchName}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Matter #{selectedResult.matterNumber}: {selectedResult.matterTitle}
                </p>
              </div>

              {/* Analysis Explanation */}
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-2">
                <div className="font-bold text-slate-200 flex items-center space-x-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  <span>Rule Assessment & Adversity Invariant</span>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  {selectedResult.details}
                </p>
                <div className="pt-2 text-[11px] text-slate-400 border-t border-slate-800/80">
                  Under ABA Model Rule 1.7(a), a concurrent conflict of interest exists if the representation of one client will be directly adverse to another client. Representation cannot proceed without signed partner clearance.
                </div>
              </div>

              {/* Partner Clearance Workflow */}
              <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center space-x-1.5">
                    <FileBadge className="w-4 h-4 text-emerald-400" />
                    <span>Partner Conflict Clearance Sign-Off</span>
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    Authorized Role: Partner Only
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">
                    Conflict Clearance Reason / Ethical Wall / Waiver Details
                  </label>
                  <textarea
                    rows={3}
                    value={partnerNotes}
                    onChange={(e) => setPartnerNotes(e.target.value)}
                    className="w-full p-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="text-[11px] text-slate-400">
                    Signing as: <span className="text-white font-semibold">{currentUser.name}</span> ({currentUser.role})
                  </div>
                  <button
                    onClick={() => handlePartnerClear(selectedResult.matterNumber)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow transition-colors flex items-center space-x-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Authorize & Mark Cleared</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 text-xs">
              Select an entity from search results to inspect conflict rationale and execute clearance sign-off.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
