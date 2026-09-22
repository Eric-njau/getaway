import React, { useState } from 'react';
import {
  LayoutDashboard,
  Briefcase,
  FileText,
  Users,
  DollarSign,
  Shield,
  BarChart3,
  Settings,
  Scale,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Search,
  Building2,
  Plus,
  Zap,
  FolderKanban,
  Clock,
  Landmark,
  ShieldCheck,
  Code2,
  CheckCircle2,
  Pin,
  ShoppingCart,
  ArrowRightLeft,
  Circle,
  TrendingUp,
  Banknote,
  Database,
  KeyRound,
} from 'lucide-react';
import { Tenant, User } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface SidebarProps {
  currentTenant: Tenant;
  currentUser: User;
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onToggleAuthView: () => void;
  tenants: Tenant[];
  onSelectTenant: (tenant: Tenant) => void;
  onOpenOnboardingModal?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface NavGrandchildItem {
  id: string;
  label: string;
  tab: string;
  icon?: React.FC<{ className?: string }>;
}

interface NavChildItem {
  id: string;
  label: string;
  tab?: string;
  icon?: React.FC<{ className?: string }>;
  hasSubmenu?: boolean;
  children?: NavGrandchildItem[];
}

interface NavSectionItem {
  id: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  tab?: string;
  hasSubmenu?: boolean;
  children?: NavChildItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTenant,
  currentUser,
  currentTab,
  onSelectTab,
  onToggleAuthView,
  tenants,
  onSelectTenant,
  onOpenOnboardingModal,
  isCollapsed = false,
  onToggleCollapse,
}) => {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [showTenantMenu, setShowTenantMenu] = useState(false);

  // Expanded submenus state - Finance and Sales open by default matching Screenshot 410
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({
    Case_Management: false,
    SmartDocs: false,
    CRM: false,
    Finance: true,
    'Finance-Sales': true,
    'Finance-Transactions': true,
    Reports: false,
    Settings: true,
    Law_Firm: false,
  });

  const toggleSubmenu = (key: string) => {
    setExpandedMenus((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Primary navigation structure matching Screenshot 410
  const navSections: NavSectionItem[] = [
    {
      id: 'dashboard',
      label: t('nav.dashboard', 'Dashboard'),
      icon: LayoutDashboard,
      tab: 'dashboard',
    },
    {
      id: 'Case_Management',
      label: t('nav.case_management', 'Case Management'),
      icon: Briefcase,
      hasSubmenu: true,
      children: [
        { id: 'cases', label: t('nav.cases', 'Cases'), tab: 'cases' },
        { id: 'tasks', label: t('nav.tasks', 'Tasks'), tab: 'tasks' },
        { id: 'calendar', label: t('nav.calendar', 'Calendar'), tab: 'calendar' },
        { id: 'matters', label: t('nav.matters', 'Matters'), tab: 'matters' },
        { id: 'conflicts', label: t('nav.conflicts', 'Conflict Check'), tab: 'conflicts' },
      ],
    },
    {
      id: 'SmartDocs',
      label: t('nav.smartdocs', 'SmartDocs'),
      icon: FileText,
      hasSubmenu: true,
      children: [
        { id: 'files', label: t('nav.file_manager', 'File Manager'), tab: 'documents-files' },
        { id: 'templates', label: t('nav.templates', 'Templates'), tab: 'documents-templates' },
      ],
    },
    {
      id: 'CRM',
      label: t('nav.crm', 'CRM'),
      icon: Users,
      hasSubmenu: true,
      children: [
        { id: 'clients', label: t('nav.clients', 'Client'), tab: 'crm-clients' },
        { id: 'leads', label: t('nav.leads', 'Leads'), tab: 'crm-leads' },
        { id: 'mailbox', label: t('nav.mailbox', 'Mailbox'), tab: 'crm-mailbox' },
      ],
    },
    {
      id: 'Finance',
      label: t('nav.finance', 'Finance'),
      icon: DollarSign,
      hasSubmenu: true,
      children: [
        {
          id: 'Sales',
          label: t('nav.sales', 'Sales'),
          icon: ShoppingCart,
          hasSubmenu: true,
          tab: 'finance-sales',
          children: [
            { id: 'quotations', label: t('nav.quotation', 'Quotation'), tab: 'finance-sales-quotations' },
            { id: 'estimates', label: t('nav.estimates', 'Estimates'), tab: 'finance-sales-estimates' },
            { id: 'invoices', label: t('nav.invoice', 'Invoice'), tab: 'finance-sales-invoices' },
            { id: 'recurring', label: t('nav.recurring', 'Recurring Invoice'), tab: 'finance-sales-recurring' },
            { id: 'credit_notes', label: t('nav.credit_notes', 'Credit Note'), tab: 'finance-sales-credit_notes' },
            { id: 'payments_received', label: t('nav.payments_received', 'Payments Received'), tab: 'finance-sales-payments_received' },
            { id: 'tax_rates', label: t('nav.tax_rates', 'Tax Rates'), tab: 'finance-sales-tax_rates' },
          ],
        },
        {
          id: 'Transactions',
          label: t('nav.transactions', 'Transactions'),
          icon: Building2,
          hasSubmenu: true,
          tab: 'finance-transactions',
          children: [
            { id: 'expense', label: t('nav.expense', 'Expense'), tab: 'finance-transactions-expense', icon: Circle },
            { id: 'deposit', label: t('nav.deposit', 'Deposit'), tab: 'finance-transactions-deposit', icon: Circle },
            { id: 'transfer', label: t('nav.transfer', 'Transfer'), tab: 'finance-transactions-transfer', icon: Circle },
            { id: 'report', label: t('nav.report', 'Transactions report'), tab: 'finance-transactions-report', icon: Circle },
            { id: 'pnl_general', label: t('nav.pnl_general', 'Profit & Loss General'), tab: 'finance-transactions-pnl_general', icon: BookOpen },
            { id: 'pnl_summary', label: t('nav.pnl_summary', 'Profit & Loss Summary'), tab: 'finance-transactions-pnl_summary', icon: BookOpen },
            { id: 'balance_sheet', label: t('nav.balance_sheet', 'Balance Sheet'), tab: 'finance-transactions-balance_sheet', icon: Circle },
            { id: 'bank_cash', label: t('nav.bank_cash', 'Bank & Cash'), tab: 'finance-transactions-bank_cash', icon: Banknote },
          ],
        },
        {
          id: 'books',
          label: t('nav.ledger', 'Ledger'),
          tab: 'finance-books',
          icon: BookOpen,
        },
      ],
    },
    {
      id: 'Reports',
      label: t('nav.reports', 'Reports'),
      icon: BarChart3,
      hasSubmenu: true,
      children: [
        { id: 'overview', label: t('nav.financial_overview', 'Financial Overview'), tab: 'dashboard' },
        { id: 'audit', label: t('nav.trust_audit', 'Trust Audit Logs'), tab: 'trust' },
        { id: 'ledes', label: t('nav.ledes_export', 'LEDES UTBMS Export'), tab: 'billing' },
      ],
    },
    {
      id: 'Settings',
      label: t('nav.settings', 'Settings'),
      icon: Settings,
      hasSubmenu: true,
      children: [
        { id: 'settings_backup', label: t('nav.backup_db', 'Back Up Database'), tab: 'settings-backup', icon: Database },
      ],
    },
    {
      id: 'user_guide',
      label: t('nav.user_guide', 'User Guide'),
      icon: BookOpen,
      tab: 'code',
    },
  ];

  // Filter items by search query
  const filteredSections = navSections
    .map((section) => {
      if (!searchQuery) return section;
      const q = searchQuery.toLowerCase();
      const matchLabel = section.label.toLowerCase().includes(q);
      if (matchLabel) return section;

      const filteredChildren = section.children?.filter((child) => {
        const matchChild = child.label.toLowerCase().includes(q);
        const matchGrandchild = child.children?.some((gc) =>
          gc.label.toLowerCase().includes(q)
        );
        return matchChild || matchGrandchild;
      });

      if (filteredChildren && filteredChildren.length > 0) {
        return { ...section, children: filteredChildren };
      }
      return null;
    })
    .filter(Boolean) as NavSectionItem[];

  return (
    <aside
      className={`h-screen flex flex-col transition-all duration-300 z-40 select-none ${
        isCollapsed ? 'w-20' : 'w-64'
      } bg-[#181924] text-slate-300 border-r border-[#262838]`}
    >
      {/* Brand Header (CityCloud / Firm Logo as in Screenshot 389) */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-[#262838] bg-[#14151F]">
        {!isCollapsed ? (
          <div className="flex items-center space-x-2.5 truncate">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center text-white font-bold text-sm shadow-md flex-shrink-0">
              <Scale className="w-4 h-4 text-white" />
            </div>
            <div className="truncate">
              <div className="font-extrabold text-white text-xs tracking-wider uppercase font-sans truncate">
                {currentTenant.firmName.includes('VANO') ? 'CITYCLOUD LAW' : currentTenant.firmName}
              </div>
              <div className="text-[10px] text-slate-400 font-mono flex items-center space-x-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>PRACTICE SUITE</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full flex justify-center">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center text-white font-bold text-sm shadow-md">
              <Scale className="w-4 h-4 text-white" />
            </div>
          </div>
        )}
      </div>

      {/* User Profile Card (Screenshot 389: Avatar, Admin, Online) */}
      {!isCollapsed && (
        <div className="px-4 py-3 border-b border-[#262838] bg-[#161722]/50">
          <div className="flex items-center space-x-3">
            <div className="relative flex-shrink-0">
              {currentUser.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.name}
                  className="w-10 h-10 rounded-full object-cover ring-2 ring-emerald-500/50"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-sm flex items-center justify-center ring-2 ring-emerald-500/50">
                  {currentUser.name.charAt(0)}
                </div>
              )}
              <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-[#181924]" />
            </div>
            <div className="truncate">
              <div className="text-sm font-bold text-white leading-tight truncate">
                Admin
              </div>
              <div className="text-xs text-emerald-400 flex items-center space-x-1 mt-0.5 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Online</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Search in Menu Input (Screenshot 389) */}
      {!isCollapsed && (
        <div className="px-3 pt-3 pb-2">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('nav.search_placeholder', 'Search in menu...')}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#202230] text-white placeholder-slate-400 rounded-md border border-[#2d3044] focus:outline-none focus:border-cyan-500 transition-colors"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" />
          </div>
        </div>
      )}

      {/* Navigation Menu List */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1 text-xs">
        {filteredSections.map((item) => {
          const Icon = item.icon;
          const isItemActive =
            currentTab === item.tab ||
            Boolean(
              item.children?.some(
                (c) =>
                  c.tab === currentTab ||
                  c.children?.some((gc) => gc.tab === currentTab)
              )
            );
          const isExpanded = expandedMenus[item.id];

          return (
            <div key={item.id} className="space-y-0.5">
              <button
                onClick={() => {
                  if (item.hasSubmenu) {
                    toggleSubmenu(item.id);
                  } else if (item.tab) {
                    onSelectTab(item.tab);
                  }
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md transition-all text-left group ${
                  isItemActive && !item.hasSubmenu
                    ? 'bg-cyan-600/20 text-cyan-400 font-semibold border-l-2 border-cyan-400'
                    : 'text-slate-300 hover:bg-[#202230] hover:text-white'
                }`}
              >
                <div className="flex items-center space-x-2.5 truncate">
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 transition-colors ${
                      isItemActive
                        ? 'text-cyan-400'
                        : 'text-slate-400 group-hover:text-cyan-400'
                    }`}
                  />
                  {!isCollapsed && (
                    <span className="truncate tracking-wide font-medium">{item.label}</span>
                  )}
                </div>

                {!isCollapsed && item.hasSubmenu && (
                  <div className="text-slate-400">
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-300 group-hover:text-cyan-400" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-200" />
                    )}
                  </div>
                )}
              </button>

              {/* Collapsible Submenu */}
              {!isCollapsed && item.hasSubmenu && isExpanded && item.children && (
                <div className="pl-4 pr-1 py-1 space-y-0.5 bg-[#14151F]/40 rounded-md">
                  {item.children.map((child) => {
                    const ChildIcon = child.icon;
                    const isChildActive =
                      currentTab === child.tab ||
                      Boolean(child.children?.some((gc) => gc.tab === currentTab)) ||
                      (child.id === 'Transactions' && currentTab.startsWith('finance-transactions')) ||
                      (child.id === 'Sales' && currentTab.startsWith('finance-sales')) ||
                      (child.id === 'books' && currentTab.startsWith('finance-books')) ||
                      Boolean(child.tab && currentTab.startsWith(child.tab));
                    const isChildExpanded =
                      expandedMenus[`${item.id}-${child.id}`] ??
                      (child.id === 'Sales' || child.id === 'Transactions' || child.id === 'books');

                    if (child.hasSubmenu && child.children) {
                      return (
                        <div key={child.id} className="space-y-0.5">
                          <button
                            onClick={() => {
                              toggleSubmenu(`${item.id}-${child.id}`);
                              if (child.tab) onSelectTab(child.tab);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md transition-all text-left text-[11px] group ${
                              isChildActive
                                ? 'text-cyan-400 font-semibold bg-cyan-950/30'
                                : 'text-slate-300 hover:text-white hover:bg-[#202230]'
                            }`}
                          >
                            <div className="flex items-center space-x-2 truncate">
                              {ChildIcon && (
                                <ChildIcon
                                  className={`w-3.5 h-3.5 flex-shrink-0 ${
                                    isChildActive
                                      ? 'text-cyan-400'
                                      : 'text-slate-400 group-hover:text-cyan-400'
                                  }`}
                                />
                              )}
                              <span className="truncate">{child.label}</span>
                            </div>
                            <div>
                              {isChildExpanded ? (
                                <ChevronDown className="w-3 h-3 text-slate-300 group-hover:text-cyan-400" />
                              ) : (
                                <ChevronRight className="w-3 h-3 text-slate-400 group-hover:text-slate-200" />
                              )}
                            </div>
                          </button>

                          {/* Level 3: Dropdown items (Quotation, Estimates, Invoice, etc. / Expense, Deposit, etc.) */}
                          {isChildExpanded && (
                            <div className="pl-4 pr-1 py-0.5 space-y-0.5 border-l border-[#262838] ml-2 my-0.5">
                              {child.children.map((gc) => {
                                const isGcActive = currentTab === gc.tab;
                                const GcIcon = gc.icon || Circle;
                                const isCircle = GcIcon === Circle;
                                return (
                                  <button
                                    key={gc.id}
                                    onClick={() => onSelectTab(gc.tab)}
                                    className={`w-full text-left py-1.5 px-2 rounded-md transition-all flex items-center space-x-2.5 text-[11px] group ${
                                      isGcActive
                                        ? 'text-cyan-400 font-semibold bg-cyan-950/40 border-l-2 border-cyan-400'
                                        : 'text-slate-400 hover:text-white hover:bg-[#202230]'
                                    }`}
                                  >
                                    <GcIcon
                                      className={`flex-shrink-0 transition-colors ${
                                        isCircle ? 'w-2.5 h-2.5 stroke-[2]' : 'w-3.5 h-3.5'
                                      } ${
                                        isGcActive
                                          ? 'text-cyan-400'
                                          : 'text-slate-500 group-hover:text-slate-300'
                                      }`}
                                    />
                                    <span className="truncate">{gc.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    }

                    // Direct Level 2 leaf item
                    return (
                      <button
                        key={child.id}
                        onClick={() => child.tab && onSelectTab(child.tab)}
                        className={`w-full text-left py-1.5 px-2.5 rounded-md transition-all flex items-center justify-between text-[11px] group ${
                          isChildActive
                            ? 'text-cyan-400 font-semibold bg-cyan-950/30 border-l-2 border-cyan-400'
                            : 'text-slate-400 hover:text-white hover:bg-[#202230]'
                        }`}
                      >
                        <div className="flex items-center space-x-2 truncate">
                          {ChildIcon ? (
                            <ChildIcon
                              className={`w-3.5 h-3.5 flex-shrink-0 ${
                                isChildActive
                                  ? 'text-cyan-400'
                                  : 'text-slate-500 group-hover:text-slate-300'
                              }`}
                            />
                          ) : (
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-500 group-hover:bg-slate-300" />
                          )}
                          <span className="truncate">{child.label}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Pinned List Section (Screenshot 389) */}
        {!isCollapsed && (
          <div className="pt-4 mt-3 border-t border-[#262838]">
            <div className="px-3 py-1 flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <span className="flex items-center space-x-1.5">
                <Pin className="w-3 h-3 text-cyan-400" />
                <span>PINNED LIST</span>
              </span>
              <span className="w-4 h-4 rounded-full bg-indigo-600/80 text-white text-[10px] flex items-center justify-center font-mono">
                1
              </span>
            </div>

            <div className="mt-1 px-1">
              <button
                onClick={() => onSelectTab('matters')}
                className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-md bg-[#202230]/70 hover:bg-[#26293a] text-left transition-colors group border border-[#2d3044]/60"
              >
                <div className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 font-bold flex items-center justify-center text-[11px] ring-1 ring-amber-500/40">
                  J
                </div>
                <div className="truncate">
                  <div className="text-white font-medium text-xs truncate group-hover:text-cyan-400 transition-colors">
                    Joy V Denno
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    Lead Litigation Contact
                  </div>
                </div>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Tenant Switcher & Onboard Button */}
      <div className="p-3 border-t border-[#262838] bg-[#14151F] space-y-2">
        {!isCollapsed ? (
          <>
            {/* Quick Tenant Switcher Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowTenantMenu(!showTenantMenu)}
                className="w-full flex items-center justify-between text-left p-2 rounded-md bg-[#202230] hover:bg-[#282a3d] text-xs text-white border border-[#2d3044] transition-colors"
              >
                <div className="flex items-center space-x-2 truncate">
                  <Building2 className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                  <span className="truncate font-medium">{currentTenant.firmName}</span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              </button>

              {showTenantMenu && (
                <div className="absolute bottom-full mb-2 left-0 w-full bg-[#1b1c29] text-white rounded-lg shadow-2xl p-1.5 border border-[#2d3044] z-50 text-xs space-y-1 animate-in fade-in">
                  <div className="text-[10px] font-bold text-slate-400 px-2 py-1 uppercase tracking-wider">
                    Select Law Firm (RLS Isolated)
                  </div>
                  {tenants.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => {
                        onSelectTenant(t);
                        setShowTenantMenu(false);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-md transition-colors flex items-center justify-between ${
                        t.id === currentTenant.id
                          ? 'bg-cyan-600 text-white font-bold'
                          : 'hover:bg-[#26293a] text-slate-300'
                      }`}
                    >
                      <span className="truncate">{t.firmName}</span>
                      {t.id === currentTenant.id && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                      )}
                    </button>
                  ))}

                  {onOpenOnboardingModal && (
                    <div className="pt-1.5 mt-1 border-t border-[#2d3044]">
                      <button
                        onClick={() => {
                          setShowTenantMenu(false);
                          onOpenOnboardingModal();
                        }}
                        className="w-full text-left px-2 py-1.5 rounded-md bg-cyan-600/20 hover:bg-cyan-600 text-cyan-300 hover:text-white transition-colors flex items-center space-x-1.5 font-bold"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Zero-Touch Onboard</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick Action Button for Scaling / Onboarding */}
            {onOpenOnboardingModal && (
              <button
                onClick={onOpenOnboardingModal}
                className="w-full py-1.5 px-2.5 rounded-md bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center justify-center space-x-1.5 shadow-sm transition-all"
              >
                <Zap className="w-3.5 h-3.5 text-amber-300" />
                <span>Provision New Tenant</span>
              </button>
            )}
          </>
        ) : (
          <div className="flex justify-center">
            <button
              onClick={() => onSelectTab('scaling')}
              className="p-2 rounded-md bg-[#202230] text-cyan-400 hover:bg-[#282a3d]"
              title="Scaling Engine"
            >
              <Zap className="w-4 h-4 text-amber-400" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
