import React, { useState } from 'react';
import { 
  Sliders, 
  Palette, 
  FileBadge, 
  Building2, 
  Save, 
  Check, 
  Plus, 
  Trash2, 
  Globe, 
  ShieldCheck, 
  Sparkles,
  Lock
} from 'lucide-react';
import { Tenant } from '../types';

interface FirmBrandingSettingsProps {
  tenant: Tenant;
  onUpdateTenant: (updated: Tenant) => void;
}

export const FirmBrandingSettings: React.FC<FirmBrandingSettingsProps> = ({
  tenant,
  onUpdateTenant,
}) => {
  const [primaryColor, setPrimaryColor] = useState(tenant.branding.primaryColor);
  const [secondaryColor, setSecondaryColor] = useState(tenant.branding.secondaryColor);
  const [accentColor, setAccentColor] = useState(tenant.branding.accentColor);
  const [welcomeMessage, setWelcomeMessage] = useState(tenant.branding.welcomeMessage);
  const [barRegNumber, setBarRegNumber] = useState(tenant.settings.barRegistrationNumber);
  const [stateJurisdiction, setStateJurisdiction] = useState(tenant.settings.stateJurisdiction);
  const [taxId, setTaxId] = useState(tenant.settings.federalTaxId);
  const [customFields, setCustomFields] = useState(tenant.settings.customFieldsConfig);
  const [newFieldKey, setNewFieldKey] = useState('');
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<'text' | 'number' | 'select' | 'date'>('text');
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();

    const updatedTenant: Tenant = {
      ...tenant,
      branding: {
        ...tenant.branding,
        primaryColor,
        secondaryColor,
        accentColor,
        welcomeMessage,
      },
      settings: {
        ...tenant.settings,
        barRegistrationNumber: barRegNumber,
        stateJurisdiction,
        federalTaxId: taxId,
        customFieldsConfig: customFields,
      },
    };

    // Apply live CSS variables to the document root immediately
    document.documentElement.style.setProperty('--tenant-primary-color', primaryColor);
    document.documentElement.style.setProperty('--tenant-accent-color', accentColor);
    document.documentElement.style.setProperty('--tenant-secondary-color', secondaryColor);

    onUpdateTenant(updatedTenant);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleAddCustomField = () => {
    if (!newFieldKey.trim() || !newFieldLabel.trim()) return;
    const cleanKey = newFieldKey.toLowerCase().replace(/[^a-z0-9_]/g, '_');
    setCustomFields([
      ...customFields,
      { key: cleanKey, label: newFieldLabel.trim(), type: newFieldType },
    ]);
    setNewFieldKey('');
    setNewFieldLabel('');
  };

  const handleRemoveCustomField = (key: string) => {
    setCustomFields(customFields.filter((f) => f.key !== key));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900/80 border border-slate-800/90 p-5 sm:p-6 rounded-3xl shadow-xl backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shadow-sm">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-md bg-amber-500/10 text-amber-300 text-[11px] font-mono mb-1 border border-amber-500/20 font-semibold">
              <span>WHITELABELING ENGINE & DYNAMIC CSS INJECTION</span>
            </div>
            <h2 className="text-xl font-bold text-white font-serif tracking-tight">
              Firm Whitelabeling & Regulatory Settings
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 max-w-2xl">
              Configure custom firm branding, hex palettes, state bar registrations, and dynamic schema JSONB fields 
              for <span className="text-slate-200 font-semibold">{tenant.firmName}</span>.
            </p>
          </div>
        </div>

        <button
          onClick={handleSaveSettings}
          className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-amber-500/20 flex items-center space-x-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          {savedNotice ? <Check className="w-4 h-4 text-slate-950" /> : <Save className="w-4 h-4" />}
          <span>{savedNotice ? 'Saved to Database!' : 'Save & Inject Theme'}</span>
        </button>
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Branding & Visual Theme */}
          <div className="bg-slate-900/80 border border-slate-800/90 rounded-3xl p-6 shadow-2xl space-y-5 backdrop-blur-md">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2 pb-3 border-b border-slate-800/80">
              <Palette className="w-4 h-4 text-amber-400" />
              <span>Brand Palettes & Dynamic CSS Variables</span>
            </h3>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Primary Color
                </label>
                <div className="flex items-center space-x-2 bg-slate-950 p-2 rounded-xl border border-slate-800">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-7 h-7 rounded border-0 cursor-pointer bg-transparent"
                  />
                  <input
                    type="text"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-full bg-transparent font-mono text-xs text-slate-200 uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Secondary Color
                </label>
                <div className="flex items-center space-x-2 bg-slate-950 p-2 rounded-xl border border-slate-800">
                  <input
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="w-7 h-7 rounded border-0 cursor-pointer bg-transparent"
                  />
                  <input
                    type="text"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="w-full bg-transparent font-mono text-xs text-slate-200 uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Accent Color
                </label>
                <div className="flex items-center space-x-2 bg-slate-950 p-2 rounded-xl border border-slate-800">
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-7 h-7 rounded border-0 cursor-pointer bg-transparent"
                  />
                  <input
                    type="text"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-full bg-transparent font-mono text-xs text-slate-200 uppercase"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Portal Welcome Message (Shown on branded login page)
              </label>
              <textarea
                rows={2}
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            {/* Live Palette Visualizer */}
            <div className="p-4 rounded-xl border border-slate-800 space-y-2 text-xs" style={{ backgroundColor: '#090d16' }}>
              <div className="text-slate-400 font-semibold">Live CSS Token Preview:</div>
              <div className="flex items-center space-x-3">
                <div 
                  className="px-4 py-2 rounded-xl text-white font-bold text-xs shadow-md"
                  style={{ backgroundColor: primaryColor }}
                >
                  Primary Brand Surface
                </div>
                <div 
                  className="px-4 py-2 rounded-xl text-slate-950 font-bold text-xs shadow-md"
                  style={{ backgroundColor: accentColor }}
                >
                  Accent Interactive
                </div>
              </div>
              <div className="font-mono text-[11px] text-slate-400 mt-2">
                --tenant-primary-color: {primaryColor}; --tenant-accent-color: {accentColor};
              </div>
            </div>
          </div>

          {/* Right: Bar & Tax Registration */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2 pb-3 border-b border-slate-800">
              <FileBadge className="w-4 h-4 text-amber-400" />
              <span>Bar Regulatory & Fiduciary Registration</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">State Bar Registration Number</label>
                <input
                  type="text"
                  value={barRegNumber}
                  onChange={(e) => setBarRegNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Primary State Jurisdiction & Court Admission</label>
                <input
                  type="text"
                  value={stateJurisdiction}
                  onChange={(e) => setStateJurisdiction(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-100"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Federal Employer Tax ID (EIN)</label>
                <input
                  type="text"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 font-mono"
                />
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <div className="text-[11px] text-slate-400">AWS S3 Tenant-Isolated Storage Prefix</div>
                <div className="font-mono text-amber-300 text-xs truncate">
                  {tenant.settings.s3VaultPrefix}
                </div>
                <div className="text-[10px] text-slate-500">
                  Strict IAM policy rejects any presigned URL request missing tenant signature.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Custom JSONB Fields Manager */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Dynamic Schema Extensibility (JSONB Custom Fields)</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Add firm-specific matter & client attributes without running database migrations.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {customFields.map((field) => (
              <div
                key={field.key}
                className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-bold text-white">{field.label}</div>
                  <div className="font-mono text-[11px] text-amber-400/90">{field.key} ({field.type})</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveCustomField(field.key)}
                  className="text-slate-500 hover:text-rose-400 p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Add Field Inline Bar */}
          <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center gap-2 text-xs">
            <input
              type="text"
              placeholder="Field Key (e.g. sec_cik)"
              value={newFieldKey}
              onChange={(e) => setNewFieldKey(e.target.value)}
              className="px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 w-44 font-mono text-[11px]"
            />
            <input
              type="text"
              placeholder="Display Label (e.g. SEC CIK)"
              value={newFieldLabel}
              onChange={(e) => setNewFieldLabel(e.target.value)}
              className="px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 w-48 text-[11px]"
            />
            <select
              value={newFieldType}
              onChange={(e) => setNewFieldType(e.target.value as any)}
              className="px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 text-[11px]"
            >
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="date">Date</option>
              <option value="select">Dropdown Select</option>
            </select>
            <button
              type="button"
              onClick={handleAddCustomField}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold rounded-xl border border-slate-700 flex items-center space-x-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Custom Field</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
