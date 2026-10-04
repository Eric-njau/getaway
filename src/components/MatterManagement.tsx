import React, { useState } from 'react';
import { 
  FolderKanban, 
  Search, 
  Plus, 
  ShieldCheck, 
  AlertTriangle, 
  Users, 
  Gavel, 
  FileText, 
  CheckCircle2,
  Scale,
  Landmark,
  Briefcase
} from 'lucide-react';
import { Matter, Tenant, User } from '../types';

interface MatterManagementProps {
  tenant: Tenant;
  matters: Matter[];
  currentUser: User;
  onSelectMatter: (matter: Matter) => void;
  selectedMatter: Matter | null;
  onOpenNewMatterModal: () => void;
  onClearConflict: (matterId: string) => void;
}

export const MatterManagement: React.FC<MatterManagementProps> = ({
  tenant,
  matters,
  currentUser,
  onSelectMatter,
  selectedMatter,
  onOpenNewMatterModal,
  onClearConflict,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPracticeArea, setSelectedPracticeArea] = useState<string>('ALL');

  const filteredMatters = matters.filter((m) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      m.matterNumber.toLowerCase().includes(q) ||
      m.title.toLowerCase().includes(q) ||
      m.clientName.toLowerCase().includes(q) ||
      m.practiceArea.toLowerCase().includes(q);
    const matchesArea = selectedPracticeArea === 'ALL' || m.practiceArea === selectedPracticeArea;
    return matchesSearch && matchesArea;
  });

  const activeMatter = selectedMatter || filteredMatters[0] || null;

  // Extract distinct practice areas
  const practiceAreas = ['ALL', ...Array.from(new Set(matters.map((m) => m.practiceArea)))];

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200/80 p-6 rounded-2xl shadow-xs">
        <div className="flex items-center space-x-3">
          <div 
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-xs"
            style={{ backgroundColor: tenant.branding.primaryColor || '#0038B8' }}
          >
            <FolderKanban className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Matters & Active Court Dockets
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Strict PostgreSQL RLS isolation: authenticated as <span className="text-slate-800 font-semibold">{currentUser.name}</span> for {tenant.firmName}.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search docket, client, title, opponent..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 w-64"
            />
          </div>

          {/* New Matter Button */}
          <button
            onClick={onOpenNewMatterModal}
            className="flex items-center space-x-2 px-4 py-2 text-white font-bold text-xs rounded-xl shadow-xs transition-all hover:opacity-95 active:scale-[0.99]"
            style={{ backgroundColor: tenant.branding.primaryColor || '#0038B8' }}
          >
            <Plus className="w-4 h-4" />
            <span>+ New Matter Intake</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Matter List (Left) and Matter Detail Dossier (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: List (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          {/* Practice Area Filter Pill Bar */}
          <div className="flex space-x-1.5 overflow-x-auto pb-1 text-xs scrollbar-none">
            {practiceAreas.map((area) => (
              <button
                key={area}
                onClick={() => setSelectedPracticeArea(area)}
                className={`px-3 py-1.5 rounded-xl whitespace-nowrap text-[11px] font-semibold transition-all ${
                  selectedPracticeArea === area
                    ? 'bg-blue-100 text-blue-900 border border-blue-200 shadow-xs'
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {area}
              </button>
            ))}
          </div>

          {filteredMatters.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-400 text-xs">
              No legal matters matching the selected criteria.
            </div>
          ) : (
            filteredMatters.map((matter) => {
              const isSelected = activeMatter?.id === matter.id;
              const opposingParty = matter.parties.find((p) => p.isAdverse)?.name;

              return (
                <div
                  key={matter.id}
                  onClick={() => onSelectMatter(matter)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white border-blue-600 shadow-md ring-2 ring-blue-600/10'
                      : 'bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                      {matter.matterNumber}
                    </span>
                    <span
                      className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold border ${
                        matter.conflictStatus === 'Cleared'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {matter.conflictStatus === 'Cleared' ? 'ETHICS CLEARED' : 'PENDING SIGN-OFF'}
                    </span>
                  </div>

                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 mt-2 line-clamp-2">
                    {matter.title}
                  </h3>

                  {opposingParty && (
                    <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                      v. {opposingParty}
                    </div>
                  )}

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="truncate max-w-[180px] font-medium text-slate-700">
                      {matter.clientName}
                    </span>
                    <span className="text-emerald-700 font-mono text-xs font-semibold">
                      Trust: ${matter.trustBalance.toLocaleString()}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column: Detailed Dossier (7 cols) */}
        {activeMatter ? (
          <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-7 shadow-xs space-y-5">
            {/* Header with Title */}
            <div className="border-b border-slate-100 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 font-bold border border-blue-100">
                    {activeMatter.matterNumber}
                  </span>
                  <span className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                    {activeMatter.practiceArea}
                  </span>
                </div>
                <span className="text-xs text-slate-400 font-mono">
                  Opened: {activeMatter.openedDate}
                </span>
              </div>

              <h2 className="text-lg font-bold text-slate-900 mt-3 font-sans">
                {activeMatter.title}
              </h2>
              <div className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                <div>
                  <span className="text-slate-400 font-medium">Client Entity:</span>{' '}
                  <span className="font-bold text-slate-900">{activeMatter.clientName}</span>
                </div>
                {activeMatter.clientIdNumber && (
                  <div>
                    <span className="text-slate-400">EIN:</span>{' '}
                    <span className="font-mono font-medium text-slate-700">{activeMatter.clientIdNumber}</span>
                  </div>
                )}
                {activeMatter.clientPhone && (
                  <div>
                    <span className="text-slate-400">Phone:</span>{' '}
                    <span className="text-slate-700">{activeMatter.clientPhone}</span>
                  </div>
                )}
              </div>

              {/* Status Alert Box */}
              <div className={`mt-3.5 p-3 rounded-xl border flex items-center justify-between text-xs ${
                activeMatter.conflictStatus === 'Cleared'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}>
                <div className="flex items-center space-x-2.5">
                  {activeMatter.conflictStatus === 'Cleared' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  )}
                  <div>
                    <span className="font-bold">Adversity & Ethics Clearance: {activeMatter.conflictStatus}</span>
                    {activeMatter.conflictClearedBy && (
                      <span className="text-[11px] text-slate-500 block mt-0.5">
                        Approved by {activeMatter.conflictClearedBy}
                      </span>
                    )}
                  </div>
                </div>

                {activeMatter.conflictStatus !== 'Cleared' && (
                  <button
                    onClick={() => onClearConflict(activeMatter.id)}
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg shadow-xs transition-all"
                  >
                    Partner Sign-Off
                  </button>
                )}
              </div>
            </div>

            {/* Financial Balances Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Client Trust Escrow</div>
                <div className="text-lg font-bold text-emerald-700 font-mono mt-0.5">
                  ${activeMatter.trustBalance.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">Segregated Escrow</div>
              </div>
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Operating Cash</div>
                <div className="text-lg font-bold text-slate-800 font-mono mt-0.5">
                  ${activeMatter.operatingBalance.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">Earned & Transferred</div>
              </div>
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Unbilled WIP</div>
                <div className="text-lg font-bold text-blue-800 font-mono mt-0.5">
                  ${activeMatter.unbilledWIP.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">6-Min LEDES Increments</div>
              </div>
            </div>

            {/* Parties & Adverse Entities */}
            <div>
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
                <Users className="w-3.5 h-3.5 text-blue-600" />
                <span>Parties, Adverse Respondents & Opposing Counsel</span>
              </h3>
              <div className="divide-y divide-slate-100 bg-slate-50 rounded-xl border border-slate-200/80 overflow-hidden">
                {activeMatter.parties.map((party) => (
                  <div key={party.id} className="p-2.5 px-3 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-slate-800">{party.name}</span>
                      {party.notes && (
                        <span className="text-[11px] text-slate-400 ml-2 italic">({party.notes})</span>
                      )}
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-[11px] text-slate-500">{party.role}</span>
                      {party.isAdverse && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          ADVERSE
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Court Milestones & Hearings */}
            <div>
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
                <Gavel className="w-3.5 h-3.5 text-blue-600" />
                <span>Court Milestones & Docket Schedule</span>
              </h3>
              <div className="space-y-2">
                {activeMatter.courtMilestones.map((ms) => (
                  <div key={ms.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-slate-800">{ms.title}</div>
                      {ms.judge && (
                        <div className="text-[11px] text-slate-400 mt-0.5">{ms.judge}</div>
                      )}
                    </div>
                    <div className="text-right font-mono text-slate-700 font-semibold">
                      {ms.date}
                      {ms.status === 'urgent' && (
                        <span className="block text-[10px] text-rose-600 font-bold uppercase">
                          Urgent Hearing
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Dynamic Legal Metadata (JSONB) */}
            <div>
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                <span>Firm-Specific Docket Metadata (JSONB)</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-xs">
                {Object.entries(activeMatter.customFields).map(([k, v]) => (
                  <div key={k} className="p-2 rounded-lg bg-white border border-slate-200/60">
                    <span className="text-slate-400 text-[10px] block font-mono">{k}:</span>
                    <span className="font-semibold text-slate-800 mt-0.5 block">{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400">
            Select an entry from the list to view its complete legal docket dossier.
          </div>
        )}
      </div>
    </div>
  );
};
