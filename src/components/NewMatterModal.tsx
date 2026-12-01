import React, { useState } from 'react';
import { 
  FolderPlus, 
  X, 
  Landmark,
  FileText
} from 'lucide-react';
import { Tenant, Matter, User } from '../types';

interface NewMatterModalProps {
  tenant: Tenant;
  currentUser: User;
  existingMatters: Matter[];
  isOpen: boolean;
  onClose: () => void;
  onSaveMatter: (matter: Matter) => void;
}

export const NewMatterModal: React.FC<NewMatterModalProps> = ({
  tenant,
  currentUser,
  existingMatters,
  isOpen,
  onClose,
  onSaveMatter,
}) => {
  const currentYear = new Date().getFullYear();
  const [matterNumber, setMatterNumber] = useState(
    `${currentYear}-CV-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [title, setTitle] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState(
    currentUser.role === 'Client' ? currentUser.email || '' : ''
  );
  const [clientIdNumber, setClientIdNumber] = useState('EIN-84-991024');
  const [clientPhone, setClientPhone] = useState('(212) 555-0199');
  const [practiceArea, setPracticeArea] = useState<string>('Commercial Litigation');
  const [opposingParty, setOpposingParty] = useState('');
  const [presidingCourt, setPresidingCourt] = useState('U.S. District Court, S.D.N.Y.');
  const [initialRetainer, setInitialRetainer] = useState('50000');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !clientName) return;

    const newMatter: Matter = {
      id: `mat_${Date.now()}`,
      tenantId: tenant.id,
      matterNumber,
      lrNumber: matterNumber,
      auditState: 'APPROVED',
      clientIdNumber,
      clientPhone,
      title,
      practiceArea,
      clientId: `cli_${Date.now()}`,
      clientName,
      clientEmail: clientEmail.trim().toLowerCase() || undefined,
      status: 'Active',
      conflictStatus: 'Cleared',
      conflictClearedBy: `${currentUser.name} (${currentUser.role})`,
      conflictClearedAt: new Date().toISOString(),
      assignedCounsel: [{ id: currentUser.id, name: currentUser.name, role: currentUser.role }],
      parties: [
        { id: `pty_${Date.now()}_1`, name: clientName, role: 'Client', isAdverse: false },
        ...(opposingParty
          ? [
              {
                id: `pty_${Date.now()}_2`,
                name: opposingParty,
                role: 'Defendant' as const,
                isAdverse: true,
                notes: 'Primary Adverse Respondent',
              },
            ]
          : []),
      ],
      courtMilestones: [
        {
          id: `ms_${Date.now()}`,
          title: 'Rule 16 Initial Case Management Conference',
          date: new Date(Date.now() + 28 * 86400000).toISOString().split('T')[0],
          status: 'pending',
          judge: presidingCourt,
        },
      ],
      openedDate: new Date().toISOString().split('T')[0],
      trustBalance: parseFloat(initialRetainer) || 0,
      operatingBalance: 0,
      unbilledWIP: 0,
      customFields: {
        court_docket_no: matterNumber,
        presiding_judge: presidingCourt,
        discovery_cutoff: new Date(Date.now() + 180 * 86400000).toISOString().split('T')[0],
      },
    };

    onSaveMatter(newMatter);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl p-6 sm:p-7 space-y-4 border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2.5">
            <div 
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-xs"
              style={{ backgroundColor: tenant.branding.primaryColor || '#0038B8' }}
            >
              <FolderPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                New Legal Matter Intake & Docket Provisioning
              </h3>
              <p className="text-xs text-slate-400">Scoped to {tenant.firmName}</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 mb-1 font-semibold">
                Matter Docket Number
              </label>
              <input
                type="text"
                required
                value={matterNumber}
                onChange={(e) => setMatterNumber(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-slate-700 mb-1 font-semibold">
                Practice Area
              </label>
              <select
                value={practiceArea}
                onChange={(e) => setPracticeArea(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Commercial Litigation">Commercial Litigation</option>
                <option value="Corporate & M&A">Corporate & M&A</option>
                <option value="Patent & IP">Patent & IP</option>
                <option value="Securities & Regulatory Defense">Securities & Regulatory Defense</option>
                <option value="Employment Law">Employment Law</option>
                <option value="Estate Planning & Tax">Estate Planning & Tax</option>
                <option value="Appellate Practice">Appellate Practice</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-700 mb-1 font-semibold">
              Matter Caption / Case Title
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Apex Health Holdings v. Synthetix Biosystems Corp"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 mb-1 font-semibold">Client Legal Entity Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Apex Health Holdings, Inc."
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-slate-700 mb-1 font-semibold">
                Primary Adverse Entity / Opponent
              </label>
              <input
                type="text"
                placeholder="e.g. Synthetix Biosystems Corp"
                value={opposingParty}
                onChange={(e) => setOpposingParty(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 mb-1 font-semibold">Client EIN & Contact</label>
              <div className="flex space-x-1.5">
                <input
                  type="text"
                  placeholder="EIN Number"
                  value={clientIdNumber}
                  onChange={(e) => setClientIdNumber(e.target.value)}
                  className="w-1/2 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs"
                />
                <input
                  type="text"
                  placeholder="Phone"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  className="w-1/2 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-700 mb-1 font-semibold">Presiding Court / Venue</label>
              <input
                type="text"
                value={presidingCourt}
                onChange={(e) => setPresidingCourt(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 mb-1 font-semibold">
                Client Portal Email (Isolates Client View)
              </label>
              <input
                type="email"
                placeholder="client@company.com (optional)"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                disabled={currentUser.role === 'Client'}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs disabled:opacity-70"
              />
            </div>

            <div>
              <label className="block text-slate-700 mb-1 font-semibold">
                Initial Client Trust Retainer Deposit ($ USD)
              </label>
              <input
                type="number"
                value={initialRetainer}
                onChange={(e) => setInitialRetainer(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono font-bold"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-white font-bold rounded-xl shadow-md transition-all hover:opacity-95"
              style={{ backgroundColor: tenant.branding.primaryColor || '#0038B8' }}
            >
              Provision Docket & Retainer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
