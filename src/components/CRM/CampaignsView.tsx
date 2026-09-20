import React, { useState, useMemo } from 'react';
import {
  Megaphone,
  Plus,
  Search,
  Filter,
  Users,
  Send,
  Calendar,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  TrendingUp,
  FileText,
  Eye,
  BarChart3,
  X,
  Sparkles
} from 'lucide-react';
import { CRMCampaign, Tenant, User as AppUser } from '../../types';

interface CampaignsViewProps {
  campaigns: CRMCampaign[];
  onAddCampaign: (campaign: CRMCampaign) => void;
  tenant: Tenant;
  currentUser: AppUser;
}

export const CampaignsView: React.FC<CampaignsViewProps> = ({
  campaigns,
  onAddCampaign,
  tenant,
  currentUser,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [selectedCampaignForModal, setSelectedCampaignForModal] = useState<CRMCampaign | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // New Campaign Form State
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newCategory, setNewCategory] = useState<CRMCampaign['category']>('Legal Alert');
  const [newAudience, setNewAudience] = useState<CRMCampaign['audience']>('Corporate Retainers');
  const [newStatus, setNewStatus] = useState<CRMCampaign['status']>('Active');
  const [newContent, setNewContent] = useState('');

  // Aggregate Metrics
  const totalCampaigns = campaigns.length;
  const activeCampaigns = campaigns.filter(c => c.status === 'Active' || c.status === 'Completed').length;
  const totalSent = campaigns.reduce((acc, c) => acc + c.sentCount, 0);
  const totalLeadsGenerated = campaigns.reduce((acc, c) => acc + c.leadsGenerated, 0);
  const avgOpenRate = campaigns.filter(c => c.sentCount > 0).length > 0
    ? (campaigns.filter(c => c.sentCount > 0).reduce((acc, c) => acc + c.openRate, 0) / campaigns.filter(c => c.sentCount > 0).length).toFixed(1)
    : '0.0';

  // Filtered campaigns
  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        c.title.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.audience.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
      const matchesCategory = categoryFilter === 'ALL' || c.category === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [campaigns, searchQuery, statusFilter, categoryFilter]);

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSubject.trim() || !newContent.trim()) return;

    const newCamp: CRMCampaign = {
      id: `cmp_${Date.now()}`,
      tenantId: tenant.id,
      title: newTitle.trim(),
      subject: newSubject.trim(),
      audience: newAudience,
      status: newStatus,
      createdDate: new Date().toISOString().split('T')[0],
      sentCount: newStatus === 'Active' ? 140 : 0,
      deliveredRate: newStatus === 'Active' ? 99.2 : 0,
      openRate: newStatus === 'Active' ? 62.5 : 0,
      clickRate: newStatus === 'Active' ? 24.8 : 0,
      leadsGenerated: newStatus === 'Active' ? 4 : 0,
      category: newCategory,
      content: newContent.trim(),
    };

    onAddCampaign(newCamp);
    setShowCreateModal(false);

    // Reset Form
    setNewTitle('');
    setNewSubject('');
    setNewContent('');
  };

  return (
    <div className="space-y-6">
      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#14151F] border border-[#262838] text-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Active Campaigns</span>
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center text-cyan-400">
              <Megaphone className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono text-white">{activeCampaigns}</div>
            <div className="text-[11px] text-slate-400 mt-1">{totalCampaigns} total campaigns created</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#14151F] border border-[#262838] text-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Total Dispatches</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400">
              <Send className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono text-blue-400">{totalSent.toLocaleString()}</div>
            <div className="text-[11px] text-slate-400 mt-1">Delivered to corporate & private clients</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#14151F] border border-[#262838] text-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Average Open Rate</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono text-emerald-400">{avgOpenRate}%</div>
            <div className="text-[11px] text-slate-400 mt-1">2.4x higher than industry average</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#14151F] border border-[#262838] text-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Inquiries Generated</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono text-amber-400">{totalLeadsGenerated}</div>
            <div className="text-[11px] text-slate-400 mt-1">Direct retainer & consultation leads</div>
          </div>
        </div>
      </div>

      {/* Filter and Create Bar */}
      <div className="p-4 rounded-2xl bg-[#14151F] border border-[#262838] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search campaigns by title, audience, subject..."
              className="w-full pl-9 pr-4 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Categories</option>
            <option value="Legal Alert">Legal Alert</option>
            <option value="Quarterly Brief">Quarterly Brief</option>
            <option value="Compliance Notice">Compliance Notice</option>
            <option value="Seminar & Event">Seminar & Event</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Draft">Draft</option>
          </select>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center space-x-1.5 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-semibold rounded-xl shadow-md transition-all active:scale-[0.98] self-start md:self-auto flex-shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Legal Campaign</span>
        </button>
      </div>

      {/* Campaigns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredCampaigns.map((camp) => (
          <div
            key={camp.id}
            className="p-5 rounded-2xl bg-[#14151F] border border-[#262838] hover:border-[#35384e] transition-all text-white space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-950/60 text-cyan-400 border border-cyan-800/60 text-[10px] font-semibold">
                  {camp.category}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                    camp.status === 'Active'
                      ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/60'
                      : camp.status === 'Completed'
                      ? 'bg-blue-950/60 text-blue-400 border border-blue-800/60'
                      : camp.status === 'Scheduled'
                      ? 'bg-amber-950/60 text-amber-400 border border-amber-800/60'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {camp.status}
                </span>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white leading-snug">{camp.title}</h4>
                <p className="text-xs text-slate-400 mt-1 line-clamp-1">{camp.subject}</p>
              </div>

              <div className="flex items-center space-x-2 text-[11px] text-slate-400">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                <span>Audience: <strong className="text-slate-200">{camp.audience}</strong></span>
              </div>
            </div>

            {/* Performance KPIs */}
            {camp.sentCount > 0 ? (
              <div className="p-3 bg-[#1a1c29] rounded-xl border border-[#262838] space-y-2">
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Sent</span>
                    <span className="font-mono font-bold text-white">{camp.sentCount}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Delivered</span>
                    <span className="font-mono font-bold text-blue-400">{camp.deliveredRate}%</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Open Rate</span>
                    <span className="font-mono font-bold text-emerald-400">{camp.openRate}%</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Inquiries</span>
                    <span className="font-mono font-bold text-amber-400">{camp.leadsGenerated}</span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-[#262838] h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-cyan-500 to-emerald-400 h-full rounded-full"
                    style={{ width: `${camp.openRate}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="p-3 bg-[#1a1c29] rounded-xl border border-[#262838] text-center text-xs text-slate-400">
                <span>Scheduled for broadcast: {camp.scheduledDate || 'Pending dispatch'}</span>
              </div>
            )}

            {/* Footer Action */}
            <div className="pt-2 border-t border-[#262838] flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-mono">Created {camp.createdDate}</span>
              <button
                onClick={() => setSelectedCampaignForModal(camp)}
                className="flex items-center space-x-1 text-xs text-cyan-400 hover:text-cyan-300 font-semibold transition-colors"
              >
                <span>View Legal Advisory</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}

        {filteredCampaigns.length === 0 && (
          <div className="col-span-2 p-12 text-center text-slate-400 bg-[#14151F] rounded-2xl border border-[#262838]">
            <Megaphone className="w-8 h-8 mx-auto mb-2 opacity-50 text-slate-400" />
            <p className="text-sm font-semibold text-slate-300">No campaigns found</p>
            <p className="text-xs text-slate-400 mt-1">Adjust your filters or launch a new legal campaign.</p>
          </div>
        )}
      </div>

      {/* Campaign Detail / Advisory Brief Modal */}
      {selectedCampaignForModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#14151F] rounded-3xl max-w-2xl w-full border border-[#262838] text-white shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between border-b border-[#262838] pb-3">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-950/60 text-cyan-400 border border-cyan-800/60 text-[10px] font-semibold">
                  {selectedCampaignForModal.category}
                </span>
                <h3 className="text-base font-bold text-white mt-1.5">{selectedCampaignForModal.title}</h3>
                <p className="text-xs text-slate-400">Subject: {selectedCampaignForModal.subject}</p>
              </div>
              <button
                onClick={() => setSelectedCampaignForModal(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-[#202230]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-[#1a1c29] rounded-xl border border-[#262838] text-xs flex items-center justify-between">
              <div>
                <span className="text-slate-400">Target Segment: </span>
                <strong className="text-white">{selectedCampaignForModal.audience}</strong>
              </div>
              <div className="text-slate-400 font-mono">
                Status: <strong className="text-emerald-400">{selectedCampaignForModal.status}</strong>
              </div>
            </div>

            <div className="p-4 bg-[#161723] rounded-xl border border-[#262838] text-xs text-slate-200 whitespace-pre-wrap leading-relaxed max-h-[280px] overflow-y-auto">
              {selectedCampaignForModal.content}
            </div>

            <div className="flex justify-end pt-2 border-t border-[#262838]">
              <button
                onClick={() => setSelectedCampaignForModal(null)}
                className="px-5 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-bold rounded-xl shadow"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Campaign Builder Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#14151F] rounded-3xl max-w-xl w-full border border-[#262838] text-white shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-[#262838] pb-3">
              <div>
                <h3 className="text-base font-bold text-white">New Legal Campaign</h3>
                <p className="text-xs text-slate-400">Create legal updates, statutory alerts, or seminar notices</p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-[#202230]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Campaign Title *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Q4 2026 Tax Law & Statutory Finance Act Alert"
                  className="w-full px-3 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Legal Alert">Legal Alert</option>
                    <option value="Quarterly Brief">Quarterly Brief</option>
                    <option value="Compliance Notice">Compliance Notice</option>
                    <option value="Seminar & Event">Seminar & Event</option>
                    <option value="Firm Announcement">Firm Announcement</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Target Client Segment</label>
                  <select
                    value={newAudience}
                    onChange={(e) => setNewAudience(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Corporate Retainers">Corporate Retainers</option>
                    <option value="All Active Clients">All Active Clients</option>
                    <option value="Litigation Clients">Litigation Clients</option>
                    <option value="Real Estate Leads">Real Estate Leads</option>
                    <option value="Past Inactive Clients">Past Inactive Clients</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Email Subject Line *</label>
                <input
                  type="text"
                  required
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="e.g. Client Briefing: Key Compliance Changes in the 2026 Finance Act"
                  className="w-full px-3 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Status</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as any)}
                  className="w-full px-3 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="Active">Broadcast Now (Active)</option>
                  <option value="Scheduled">Schedule for Later</option>
                  <option value="Draft">Save as Draft</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Legal Advisory Body / Content *</label>
                <textarea
                  rows={5}
                  required
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="Draft the client advisory bulletin, statutory references, and partner contact instructions..."
                  className="w-full px-3 py-2 bg-[#202230] border border-[#2d3044] rounded-xl text-white focus:outline-none focus:border-cyan-500 leading-relaxed font-sans"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-[#262838]">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-[#202230] hover:bg-[#282a3c] text-slate-300 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold rounded-xl shadow"
                >
                  Publish Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
