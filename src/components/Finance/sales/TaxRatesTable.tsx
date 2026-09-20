import React, { useState } from 'react';
import {
  Percent,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Edit2,
  Trash2,
  Star,
  ShieldCheck,
  Building,
  Info,
  Sliders,
  FileCheck,
  Receipt
} from 'lucide-react';
import { FinanceTaxRate, Tenant, User as AppUser } from '../../../types';

interface TaxRatesTableProps {
  taxRates: FinanceTaxRate[];
  onAddTaxRate: (rate: FinanceTaxRate) => void;
  onUpdateTaxRate: (rate: FinanceTaxRate) => void;
  onDeleteTaxRate: (id: string) => void;
  tenant: Tenant;
  currentUser: AppUser;
}

export const TaxRatesTable: React.FC<TaxRatesTableProps> = ({
  taxRates,
  onAddTaxRate,
  onUpdateTaxRate,
  onDeleteTaxRate,
  tenant,
  currentUser,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingRate, setEditingRate] = useState<FinanceTaxRate | null>(null);

  // Form states for Add/Edit
  const [formData, setFormData] = useState<{
    name: string;
    code: string;
    rate: string;
    type: 'Exclusive' | 'Inclusive' | 'Exempt';
    description: string;
    isDefault: boolean;
    appliesTo: 'Services' | 'Disbursements' | 'All';
  }>({
    name: '',
    code: '',
    rate: '16',
    type: 'Exclusive',
    description: '',
    isDefault: false,
    appliesTo: 'Services',
  });

  const filteredRates = taxRates.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === 'ALL' || item.type === typeFilter;
    const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
    return matchesSearch && matchesType && matchesStatus;
  });

  const handleOpenAdd = () => {
    setEditingRate(null);
    setFormData({
      name: '',
      code: '',
      rate: '16',
      type: 'Exclusive',
      description: '',
      isDefault: false,
      appliesTo: 'Services',
    });
    setShowAddModal(true);
  };

  const handleOpenEdit = (rate: FinanceTaxRate) => {
    setEditingRate(rate);
    setFormData({
      name: rate.name,
      code: rate.code,
      rate: rate.rate.toString(),
      type: rate.type,
      description: rate.description,
      isDefault: rate.isDefault,
      appliesTo: rate.appliesTo,
    });
    setShowAddModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.code.trim()) return;

    if (editingRate) {
      const updated: FinanceTaxRate = {
        ...editingRate,
        name: formData.name,
        code: formData.code,
        rate: parseFloat(formData.rate) || 0,
        type: formData.type,
        description: formData.description,
        isDefault: formData.isDefault,
        appliesTo: formData.appliesTo,
      };
      onUpdateTaxRate(updated);
    } else {
      const newRate: FinanceTaxRate = {
        id: `tax_${Date.now()}`,
        tenantId: tenant.id,
        name: formData.name,
        code: formData.code.toUpperCase(),
        rate: parseFloat(formData.rate) || 0,
        type: formData.type,
        description: formData.description,
        isDefault: formData.isDefault,
        status: 'Active',
        appliesTo: formData.appliesTo,
      };
      onAddTaxRate(newRate);
    }
    setShowAddModal(false);
  };

  const toggleDefault = (rate: FinanceTaxRate) => {
    const updated: FinanceTaxRate = {
      ...rate,
      isDefault: !rate.isDefault,
    };
    onUpdateTaxRate(updated);
  };

  const toggleStatus = (rate: FinanceTaxRate) => {
    const updated: FinanceTaxRate = {
      ...rate,
      status: rate.status === 'Active' ? 'Inactive' : 'Active',
    };
    onUpdateTaxRate(updated);
  };

  const defaultRate = taxRates.find((r) => r.isDefault && r.status === 'Active');
  const activeCount = taxRates.filter((r) => r.status === 'Active').length;

  return (
    <div className="space-y-6">
      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#161722] border border-[#262838] p-4 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 font-medium">Default Invoice Rate</span>
            <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white mt-2 font-mono">
            {defaultRate ? `${defaultRate.rate}%` : 'None'}
          </div>
          <div className="text-[11px] text-cyan-400 mt-1 flex items-center space-x-1 truncate">
            <span>{defaultRate ? defaultRate.name : 'Set a default standard rate'}</span>
          </div>
        </div>

        <div className="bg-[#161722] border border-[#262838] p-4 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 font-medium">Active Rates Configured</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-emerald-400 mt-2 font-mono">
            {activeCount} Rates
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Across {taxRates.length} total jurisdiction entries
          </div>
        </div>

        <div className="bg-[#161722] border border-[#262838] p-4 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 font-medium">Withholding Deductions</span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-amber-300 mt-2 font-mono">
            5.0% - 10.0%
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Client source withholding deduction support
          </div>
        </div>

        <div className="bg-[#161722] border border-[#262838] p-4 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 font-medium">Disbursement Exemption</span>
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-purple-300 mt-2 font-mono">
            0% Zero-Rated
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Registry & statutory lodging pass-through
          </div>
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="bg-[#161722] border border-[#262838] p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-1 items-center space-x-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tax rate name, code, or description..."
              className="w-full pl-9 pr-4 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 transition-colors"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Computation Types</option>
            <option value="Exclusive">Exclusive (Added to subtotal)</option>
            <option value="Inclusive">Inclusive (Included in fee)</option>
            <option value="Exempt">Exempt / Zero-Rated</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active Only</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-xs rounded-xl flex items-center space-x-2 shadow-md transition-all flex-shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Tax Rate</span>
        </button>
      </div>

      {/* Tax Rates Table */}
      <div className="bg-[#161722] border border-[#262838] rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-[#14151F] text-slate-400 uppercase font-mono text-[10px] tracking-wider border-b border-[#262838]">
              <tr>
                <th className="py-3 px-4">Tax Name & Code</th>
                <th className="py-3 px-4">Rate (%)</th>
                <th className="py-3 px-4">Computation</th>
                <th className="py-3 px-4">Applies To</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Default</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262838]">
              {filteredRates.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                    No tax rates match your criteria.
                  </td>
                </tr>
              ) : (
                filteredRates.map((rate) => (
                  <tr key={rate.id} className="hover:bg-[#1a1c2b]/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white flex items-center space-x-2">
                        <span>{rate.name}</span>
                        {rate.isDefault && (
                          <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-mono font-bold">
                            DEFAULT
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center space-x-2 mt-0.5">
                        <span className="font-mono text-cyan-400">{rate.code}</span>
                        <span>•</span>
                        <span className="truncate max-w-xs">{rate.description}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono font-bold text-white text-sm">
                      {rate.rate.toFixed(1)}%
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          rate.type === 'Exclusive'
                            ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                            : rate.type === 'Inclusive'
                            ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        }`}
                      >
                        {rate.type}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-slate-300">
                      {rate.appliesTo === 'Services' && 'Legal Services Only'}
                      {rate.appliesTo === 'Disbursements' && 'Disbursements Only'}
                      {rate.appliesTo === 'All' && 'All Matter Billings'}
                    </td>

                    <td className="py-3.5 px-4">
                      <button
                        onClick={() => toggleStatus(rate)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center space-x-1 transition-all ${
                          rate.status === 'Active'
                            ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30'
                            : 'bg-slate-700/40 text-slate-400 hover:bg-slate-700/60'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            rate.status === 'Active' ? 'bg-emerald-400' : 'bg-slate-500'
                          }`}
                        />
                        <span>{rate.status}</span>
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => toggleDefault(rate)}
                        title={rate.isDefault ? 'Current default rate' : 'Click to set as default'}
                        className={`p-1.5 rounded-lg transition-colors ${
                          rate.isDefault
                            ? 'text-amber-400 hover:text-amber-300'
                            : 'text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${rate.isDefault ? 'fill-amber-400' : ''}`} />
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleOpenEdit(rate)}
                          className="p-1.5 rounded-lg bg-[#202230] hover:bg-[#282a3d] text-slate-300 hover:text-cyan-400 transition-colors"
                          title="Edit Tax Rate"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteTaxRate(rate.id)}
                          className="p-1.5 rounded-lg bg-[#202230] hover:bg-rose-900/30 text-slate-300 hover:text-rose-400 transition-colors"
                          title="Delete Tax Rate"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-[#181924] border border-[#262838] w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#262838] flex items-center justify-between bg-[#14151F]">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                  <Percent className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {editingRate ? 'Edit Tax Rate' : 'Add New Statutory Tax Rate'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Configure rate percentage, basis, and automatic calculation on invoices
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    Tax Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Value Added Tax (VAT)"
                    className="w-full px-3 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    Tax Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="e.g., VAT-16"
                    className="w-full px-3 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    Rate Percentage (%) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    required
                    value={formData.rate}
                    onChange={(e) => setFormData({ ...formData, rate: e.target.value })}
                    className="w-full px-3 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    Computation Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        type: e.target.value as 'Exclusive' | 'Inclusive' | 'Exempt',
                      })
                    }
                    className="w-full px-3 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-xs text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Exclusive">Exclusive (Added on top)</option>
                    <option value="Inclusive">Inclusive (Deducted from fee)</option>
                    <option value="Exempt">Zero-Rated / Exempt</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  Applies To
                </label>
                <select
                  value={formData.appliesTo}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      appliesTo: e.target.value as 'Services' | 'Disbursements' | 'All',
                    })
                  }
                  className="w-full px-3 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-xs text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="Services">Legal Counsel Fees Only</option>
                  <option value="Disbursements">Disbursements & Court Lodging Only</option>
                  <option value="All">All Invoiced Items</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  Statutory Description & Notes
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="e.g., Section 5(1) Value Added Tax Act statutory levy on advocate fees."
                  className="w-full px-3 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-xs text-white focus:outline-none focus:border-cyan-500 resize-none"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="isDefault"
                  checked={formData.isDefault}
                  onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
                  className="w-4 h-4 rounded text-cyan-600 bg-[#202230] border-[#2d3044] focus:ring-0"
                />
                <label htmlFor="isDefault" className="text-xs text-slate-300 cursor-pointer">
                  Set as default tax rate applied automatically to all new sales invoices
                </label>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-[#262838]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-[#202230] hover:bg-[#282a3d] text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-xl text-xs font-semibold shadow-md"
                >
                  {editingRate ? 'Save Changes' : 'Create Tax Rate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
