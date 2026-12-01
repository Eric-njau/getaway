import React, { useState, useEffect } from 'react';
import {
  Menu,
  Search,
  Plus,
  Globe,
  Bell,
  Maximize2,
  Minimize2,
  ChevronDown,
  Building2,
  Check,
  UserCheck,
  LogOut,
  ExternalLink,
  ShieldCheck,
  FileText
} from 'lucide-react';
import { Tenant, User } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface TopHeaderProps {
  currentTenant: Tenant;
  currentUser: User;
  tenants: Tenant[];
  onSelectTenant: (tenant: Tenant) => void;
  onToggleSidebar?: () => void;
  onOpenNewMatter?: () => void;
  onToggleAuthView: () => void;
  onSignOut?: () => void;
  onOpenSearch?: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  currentTenant,
  currentUser,
  tenants,
  onSelectTenant,
  onToggleSidebar,
  onOpenNewMatter,
  onToggleAuthView,
  onSignOut,
  onOpenSearch,
}) => {
  const { language, setLanguage, t, supportedLanguages, currentLanguageInfo } = useLanguage();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTenantDropdown, setShowTenantDropdown] = useState(false);
  const [showLangDropdown, setShowLangDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  const isClientRole = currentUser.role === 'Client';

  const notifications = isClientRole
    ? [
        {
          id: 1,
          title: 'Client Portal Security Active',
          desc: 'Your workspace is strictly isolated to your authorized matters and documents.',
          time: 'Active',
          urgent: false,
        },
      ]
    : [
        {
          id: 1,
          title: 'Court Milestone Review',
          desc: `Active docket monitoring enabled for ${currentTenant.firmName}.`,
          time: 'Live',
          urgent: false,
        },
        {
          id: 2,
          title: 'Trust Ledger Synced',
          desc: 'Double-entry client trust balances verified.',
          time: 'Synced',
          urgent: false,
        },
      ];

  return (
    <header
      className="h-14 px-4 sm:px-6 flex items-center justify-between text-white shadow-md z-30 select-none transition-colors duration-200"
      style={{
        backgroundColor: currentTenant.branding.primaryColor || '#0284c7',
      }}
    >
      {/* Left: Hamburger & Firm Name */}
      <div className="flex items-center space-x-4">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="p-1.5 rounded-lg hover:bg-white/15 active:bg-white/20 transition-colors"
            title="Toggle Sidebar"
          >
            <Menu className="w-5 h-5 text-white" />
          </button>
        )}

        {/* Firm Brand Name / Dropdown (Only show switcher when multiple tenants accessible) */}
        <div className="relative">
          {tenants.length > 1 ? (
            <button
              onClick={() => setShowTenantDropdown(!showTenantDropdown)}
              className="flex items-center space-x-2 px-2.5 py-1 rounded-lg hover:bg-white/15 transition-colors text-left"
            >
              <span className="font-bold text-sm tracking-wide text-white drop-shadow-xs">
                {currentTenant.firmName}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-white/80" />
            </button>
          ) : (
            <div className="flex items-center space-x-2 px-2.5 py-1 text-left">
              <span className="font-bold text-sm tracking-wide text-white drop-shadow-xs">
                {currentTenant.firmName}
              </span>
            </div>
          )}

          {showTenantDropdown && tenants.length > 1 && (
            <div className="absolute top-full left-0 mt-1.5 w-64 bg-slate-900 text-white rounded-xl shadow-2xl p-2 border border-slate-700 z-50 text-xs animate-in fade-in zoom-in-95">
              <div className="text-[10px] font-bold text-slate-400 px-2.5 py-1 uppercase tracking-wider">
                {t('header.switch_firm', 'Switch Active Law Firm')}
              </div>
              <div className="space-y-1 mt-1 max-h-56 overflow-y-auto">
                {tenants.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      onSelectTenant(t);
                      setShowTenantDropdown(false);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors flex items-center justify-between ${
                      t.id === currentTenant.id
                        ? 'bg-blue-600 text-white font-bold'
                        : 'hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="truncate">{t.firmName}</span>
                    {t.id === currentTenant.id && (
                      <Check className="w-3.5 h-3.5 text-white" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Controls: Search, Plus, Languages, Notifications, User, Fullscreen */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        {/* Search Icon */}
        <button
          onClick={onOpenSearch}
          className="p-2 rounded-lg hover:bg-white/15 transition-colors text-white"
          title={t('header.search', 'Global Search')}
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Plus Quick Action Icon */}
        {onOpenNewMatter && (
          <button
            onClick={onOpenNewMatter}
            className="p-2 rounded-lg hover:bg-white/15 transition-colors text-white"
            title={t('header.new_matter', 'Create New Matter Docket')}
          >
            <Plus className="w-4 h-4" />
          </button>
        )}

        {/* Languages Selector */}
        <div className="relative">
          <button
            onClick={() => setShowLangDropdown(!showLangDropdown)}
            className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg hover:bg-white/15 transition-colors text-xs font-medium text-white"
            title={t('header.languages', 'Languages')}
          >
            <span className="text-sm leading-none">{currentLanguageInfo.flag}</span>
            <span className="hidden md:inline font-semibold">{currentLanguageInfo.nativeName}</span>
            <ChevronDown className="w-3 h-3 text-white/80" />
          </button>

          {showLangDropdown && (
            <div className="absolute right-0 top-full mt-1.5 w-44 bg-slate-900 text-white rounded-xl shadow-2xl p-1.5 border border-slate-700 z-50 text-xs animate-in fade-in">
              <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800 mb-1">
                {t('header.languages', 'Languages')}
              </div>
              {supportedLanguages.map((langInfo) => (
                <button
                  key={langInfo.name}
                  onClick={() => {
                    setLanguage(langInfo.name);
                    setShowLangDropdown(false);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between transition-colors ${
                    language === langInfo.name
                      ? 'bg-blue-600 text-white font-bold'
                      : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-sm leading-none">{langInfo.flag}</span>
                    <span>{langInfo.nativeName}</span>
                  </div>
                  {language === langInfo.name && <Check className="w-3.5 h-3.5" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notification Bell with Red Badge */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-lg hover:bg-white/15 transition-colors relative text-white"
            title={t('header.notifications', 'Law Firm Notifications')}
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white animate-pulse" />
          </button>

          {showNotifications && (
            <div className="absolute right-0 top-full mt-1.5 w-80 bg-white text-slate-900 rounded-2xl shadow-2xl p-3 border border-slate-200 z-50 text-xs animate-in fade-in">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="font-bold text-slate-900 text-xs">{t('header.notifications', 'Law Firm Notifications')}</span>
                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold text-[10px]">
                  {notifications.length} {t('header.unread', 'Unread')}
                </span>
              </div>
              <div className="divide-y divide-slate-100 mt-1 max-h-64 overflow-y-auto">
                {notifications.map((n) => (
                  <div key={n.id} className="py-2.5 hover:bg-slate-50 px-1 rounded-lg transition-colors">
                    <div className="flex items-start justify-between">
                      <span className="font-bold text-slate-800 text-xs">{n.title}</span>
                      <span className="text-[10px] text-slate-400">{n.time}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{n.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Pill ("Admin" + Blank Photo + Dropdown) */}
        <div className="relative">
          <button
            onClick={() => setShowUserDropdown(!showUserDropdown)}
            className="flex items-center space-x-2 pl-1.5 pr-2 py-1 rounded-full hover:bg-white/15 transition-colors"
          >
            {/* Blank photo circle */}
            <div className="w-7 h-7 rounded-full bg-white/20 ring-1 ring-white/40 flex-shrink-0" />
            <span className="text-xs font-bold text-white hidden sm:inline">
              {currentUser.role === 'Admin' ? t('header.admin', 'Admin') : currentUser.role}
            </span>
            <ChevronDown className="w-3 h-3 text-white/80" />
          </button>

          {showUserDropdown && (
            <div className="absolute right-0 top-full mt-1.5 w-60 bg-white text-slate-900 rounded-2xl shadow-2xl p-2.5 border border-slate-200 z-50 text-xs animate-in fade-in">
              <div className="px-2 py-2 border-b border-slate-100">
                <div className="font-bold text-slate-900 text-sm">{currentUser.name}</div>
                <div className="text-[11px] text-slate-500 font-mono">{currentUser.email}</div>
                <div className="mt-1 inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 font-bold text-[10px]">
                  <ShieldCheck className="w-3 h-3" />
                  <span>{t('header.role', 'Role')}: {currentUser.role}</span>
                </div>
              </div>

              <div className="py-1 space-y-1">
                <button
                  onClick={() => {
                    setShowUserDropdown(false);
                    onToggleAuthView();
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 flex items-center space-x-2 text-slate-700 font-medium"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
                  <span>{t('header.client_portal', 'Branded Client Login Portal')}</span>
                </button>
                <button
                  onClick={() => {
                    setShowUserDropdown(false);
                    if (onSignOut) {
                      onSignOut();
                    } else {
                      onToggleAuthView();
                    }
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-rose-50 text-rose-600 flex items-center space-x-2 font-medium"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-600" />
                  <span>{t('header.sign_out', 'Sign Out')}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Fullscreen Toggle Icon */}
        <button
          onClick={toggleFullscreen}
          className="p-2 rounded-lg hover:bg-white/15 transition-colors text-white"
          title={isFullscreen ? t('header.fullscreen_exit', 'Exit Fullscreen') : t('header.fullscreen_enter', 'Enter Fullscreen')}
        >
          {isFullscreen ? (
            <Minimize2 className="w-4 h-4" />
          ) : (
            <Maximize2 className="w-4 h-4" />
          )}
        </button>
      </div>
    </header>
  );
};
