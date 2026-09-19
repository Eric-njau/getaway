import React from 'react';
import { 
  Scale, 
  ShieldCheck, 
  FolderKanban, 
  Clock, 
  Landmark, 
  FileText, 
  Sliders, 
  Code2, 
  Globe, 
  ExternalLink,
  ChevronDown,
  UserCheck
} from 'lucide-react';
import { Tenant, User, UserRole } from '../types';

interface NavbarProps {
  tenants: Tenant[];
  currentTenant: Tenant;
  onSelectTenant: (tenant: Tenant) => void;
  currentUser: User;
  onSelectUser: (user: User) => void;
  users: User[];
  currentTab: string;
  onSelectTab: (tab: string) => void;
  isAuthView: boolean;
  onToggleAuthView: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  tenants,
  currentTenant,
  onSelectTenant,
  currentUser,
  onSelectUser,
  users,
  currentTab,
  onSelectTab,
  isAuthView,
  onToggleAuthView,
}) => {
  const [tenantDropdownOpen, setTenantDropdownOpen] = React.useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = React.useState(false);

  const navItems = [
    { id: 'dashboard', label: 'Overview', icon: Scale },
    { id: 'matters', label: 'Matters & Dockets', icon: FolderKanban },
    { id: 'conflicts', label: 'Conflict Engine', icon: ShieldCheck },
    { id: 'billing', label: 'Time & LEDES', icon: Clock },
    { id: 'trust', label: 'IOLTA Trust', icon: Landmark },
    { id: 'documents', label: 'Doc Assembly', icon: FileText },
    { id: 'settings', label: 'Whitelabel', icon: Sliders },
    { id: 'code', label: 'Architecture & SQL', icon: Code2 },
  ];

  return (
    <header className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/80 text-slate-100 shadow-2xl transition-all">
      {/* Top Subdomain Simulation Bar */}
      <div className="bg-slate-950/95 px-4 py-1.5 border-b border-slate-800/60 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
        <div className="flex items-center space-x-2.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="font-mono text-[11px] text-slate-400 uppercase tracking-wider font-semibold">TENANT CONTEXT:</span>
          <div className="flex items-center space-x-1.5 bg-slate-900/90 border border-slate-700/70 rounded-md px-2.5 py-0.5 text-slate-200 font-mono text-[11px] shadow-sm">
            <Globe className="w-3 h-3 text-amber-400" />
            <span className="text-amber-400 font-semibold">{currentTenant.slug}</span>
            <span className="text-slate-500">.vanolaw.com</span>
            {currentTenant.customDomain && (
              <span className="text-slate-400 pl-2 border-l border-slate-700">
                CNAME: <span className="text-sky-300 font-medium">{currentTenant.customDomain}</span>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-3 text-[11px]">
          <span className="text-slate-400 hidden sm:inline">
            PostgreSQL RLS: <span className="font-mono text-emerald-400 font-medium">app.current_tenant_id = '{currentTenant.id.substring(0, 12)}...'</span>
          </span>
          <button
            onClick={onToggleAuthView}
            className={`flex items-center space-x-1.5 px-3 py-1 rounded-lg text-xs font-semibold tracking-wide transition-all shadow-sm ${
              isAuthView
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-amber-500/20'
                : 'bg-slate-800/90 text-amber-300 border border-amber-500/40 hover:bg-slate-800 hover:border-amber-400'
            }`}
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{isAuthView ? 'Return to Practice Dashboard' : 'Preview Branded Login Page'}</span>
          </button>
        </div>
      </div>

      {/* Main App Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Brand & Firm Switcher */}
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-3">
              <div 
                className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg border border-white/20 overflow-hidden ring-1 ring-white/10"
                style={{ backgroundColor: currentTenant.branding.primaryColor }}
              >
                <Scale className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-base tracking-tight text-white">{currentTenant.firmName}</span>
                  <span className="px-1.5 py-0.5 bg-slate-800/80 text-[10px] font-mono rounded text-amber-400/90 uppercase tracking-widest border border-slate-700/60 font-semibold">
                    VANO-LAW
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 flex items-center space-x-2 font-mono">
                  <span>{currentTenant.settings.stateJurisdiction.split('&')[0]}</span>
                  <span className="text-slate-600">•</span>
                  <span className="text-amber-400/80 font-medium">Bar #{currentTenant.settings.barRegistrationNumber}</span>
                </div>
              </div>
            </div>

            {/* Firm Switcher Dropdown */}
            <div className="relative">
              <button
                onClick={() => setTenantDropdownOpen(!tenantDropdownOpen)}
                className="px-2.5 py-1.5 text-xs bg-slate-900 hover:bg-slate-800 border border-slate-700/80 rounded-lg text-slate-200 flex items-center space-x-1.5 transition-all shadow-sm"
                title="Switch Tenant to test dynamic white-labeling & database RLS isolation"
              >
                <span className="text-slate-400 font-medium">Firm:</span>
                <span className="font-semibold text-amber-400">{currentTenant.slug}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${tenantDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {tenantDropdownOpen && (
                <div className="absolute left-0 mt-2 w-72 bg-slate-900 border border-slate-700/90 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 px-2.5 py-1.5 font-bold flex items-center justify-between">
                    <span>Multi-Tenant Context Switcher</span>
                    <span className="text-[9px] text-emerald-400 font-mono">RLS ACTIVE</span>
                  </div>
                  <div className="space-y-1 mt-1">
                    {tenants.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          onSelectTenant(t);
                          setTenantDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-center space-x-3 transition-all ${
                          t.id === currentTenant.id 
                            ? 'bg-slate-800 border border-amber-500/40 shadow-sm' 
                            : 'hover:bg-slate-800/60 border border-transparent'
                        }`}
                      >
                        <div 
                          className="w-3.5 h-8 rounded-md shadow-sm flex-shrink-0" 
                          style={{ backgroundColor: t.branding.primaryColor }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold text-white truncate">{t.firmName}</div>
                          <div className="text-[11px] text-amber-400 font-mono truncate">{t.slug}.vanolaw.com</div>
                        </div>
                        {t.id === currentTenant.id && (
                          <span className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0 shadow-sm shadow-emerald-400/50" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* User / Role Switcher */}
          <div className="flex items-center space-x-3">
            <div className="relative">
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center space-x-2 bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 rounded-xl px-3 py-1.5 text-xs transition-all shadow-sm"
              >
                <div className="w-6 h-6 rounded-lg bg-emerald-950/80 border border-emerald-700/60 text-emerald-400 flex items-center justify-center font-bold text-[10px]">
                  {currentUser.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div className="text-left hidden sm:block">
                  <div className="font-semibold text-slate-100 text-xs leading-tight">{currentUser.name}</div>
                  <div className="text-[10px] text-amber-400 font-medium leading-tight">{currentUser.role}</div>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${userDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {userDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-slate-900 border border-slate-700/90 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 px-2.5 py-1.5 font-bold flex items-center justify-between">
                    <span>Role-Based Access (RBAC)</span>
                    <span className="text-[9px] text-slate-500 font-mono">JWT CLAIMS</span>
                  </div>
                  <div className="space-y-1 mt-1">
                    {users.map((u) => (
                      <button
                        key={u.id}
                        onClick={() => {
                          onSelectUser(u);
                          setUserDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between transition-all ${
                          u.id === currentUser.id 
                            ? 'bg-slate-800 border border-slate-700 text-white' 
                            : 'hover:bg-slate-800/60 text-slate-300 border border-transparent'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-semibold text-white">{u.name}</div>
                          <div className="text-[11px] text-amber-400 font-medium">{u.role}</div>
                        </div>
                        {u.id === currentUser.id && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        {!isAuthView && (
          <nav className="flex space-x-1.5 overflow-x-auto pb-2 scrollbar-none border-t border-slate-800/70 pt-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-slate-800/90 text-amber-400 border border-amber-500/40 shadow-sm font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
};
