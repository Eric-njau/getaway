import React, { useState } from 'react';
import {
  MessageSquare,
  Sparkles,
  X,
  CheckCircle2,
} from 'lucide-react';
import { FinanceCreditNote } from '../../../types';

interface CreditNotesTableProps {
  creditNotes?: FinanceCreditNote[];
  onViewCreditNote?: (cn: FinanceCreditNote) => void;
  onApplyCreditNote?: (cn: FinanceCreditNote) => void;
}

export const CreditNotesTable: React.FC<CreditNotesTableProps> = () => {
  // Navigation active tab
  const [activeTab, setActiveTab] = useState<string>('User Details');

  // User Profile details matching Screenshot (415)
  const [userData, setUserData] = useState({
    empId: '',
    username: 'info@citycloudtech.com',
    fullName: 'Admin',
    joiningDate: '',
    dateOfBirth: '',
    fathersName: '',
    mothersName: '',
    gender: '',
    maratialStatus: '', // exact spelling in ERP
    email: 'info@citycloudtech.com',
    phone: '+254700000000',
    mobile: '0712360143',
    skypeId: '',
    presentAddress: '',
    currentPassword: '',
  });

  // Modals state
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Edit form state
  const [editForm, setEditForm] = useState({ ...userData });

  // Password reset state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Assistant messages
  const [assistantPrompt, setAssistantPrompt] = useState('');
  const [assistantMessages, setAssistantMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: 'Hello! I am your Law Firm Hub Pro ERP Assistant. You are currently viewing the User Details & Administrator profile under Finance & Sales. How can I assist you?',
    },
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleUpdateSave = (e: React.FormEvent) => {
    e.preventDefault();
    setUserData({ ...editForm });
    setShowUpdateModal(false);
    showToast('User details updated successfully.');
  };

  const handlePasswordResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword !== confirmPassword) {
      showToast('New passwords do not match or are empty.');
      return;
    }
    setShowResetPasswordModal(false);
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    showToast('Password has been reset successfully.');
  };

  const tabList = [
    'User Details',
    'Bank',
    'Documents Details',
    'Salary Details',
    'Timecard Details',
    'Leave Details',
    'Provident Fund',
    'Overtime Details',
    'Tasks',
    'Cases',
    'Bugs',
    'User',
    'notifications',
    'Activities',
  ];

  return (
    <div className="space-y-4 font-sans text-slate-700">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 px-4 py-3 bg-[#1e282c] border border-[#00c0ef] text-white text-xs rounded-lg shadow-2xl flex items-center space-x-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-[#00c0ef]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Black / Dark Metric Header Bar matching Screenshot (415) */}
      <div className="grid grid-cols-2 md:grid-cols-4 bg-[#1a2226] text-white border border-[#222d32] rounded-xs overflow-hidden shadow-xs">
        <div className="py-2.5 px-4 text-center border-r border-[#2c3b41]/60">
          <div className="text-xs font-normal text-slate-200 tracking-wide">Cases Hours</div>
          <div className="text-sm font-semibold text-slate-100 mt-0.5">0:00 hrs</div>
        </div>

        <div className="py-2.5 px-4 text-center border-r border-[#2c3b41]/60">
          <div className="text-xs font-normal text-slate-200 tracking-wide">Tasks Hours</div>
          <div className="text-sm font-semibold text-slate-100 mt-0.5">0:00 hrs</div>
        </div>

        <div className="py-2.5 px-4 text-center border-r border-[#2c3b41]/60">
          <div className="text-xs font-normal text-slate-200 tracking-wide">This month Working Hours</div>
          <div className="text-sm font-semibold text-slate-100 mt-0.5">0:00 hrs</div>
        </div>

        <div className="py-2.5 px-4 text-center">
          <div className="text-xs font-normal text-slate-200 tracking-wide">Working Hours</div>
          <div className="text-sm font-semibold text-slate-100 mt-0.5">0:00 hrs</div>
        </div>
      </div>

      {/* Main Two-Column Layout matching Screenshot (415) */}
      <div className="flex flex-col md:flex-row gap-5 items-start">
        {/* Left Column: Vertical Tab Navigation Box */}
        <div className="w-full md:w-56 shrink-0 bg-white border border-slate-200 rounded-xs shadow-2xs overflow-hidden">
          <div className="divide-y divide-slate-100">
            {tabList.map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`w-full text-left px-4 py-2.5 text-xs transition-colors block select-none ${
                    isActive
                      ? 'bg-[#00c0ef] text-white font-semibold'
                      : 'text-slate-700 hover:bg-slate-50 font-normal'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Content Card */}
        <div className="flex-1 w-full bg-white border border-slate-200 rounded-xs shadow-2xs p-6">
          {/* Tab 1: User Details (Exact 1:1 replica of Screenshot 415) */}
          {activeTab === 'User Details' && (
            <div>
              {/* Header: Admin on Left, Update link on Right */}
              <div className="flex items-center justify-between pb-2">
                <h2 className="text-base font-medium text-slate-700">Admin</h2>
                <button
                  onClick={() => {
                    setEditForm({ ...userData });
                    setShowUpdateModal(true);
                  }}
                  className="text-xs text-[#007bff] hover:underline cursor-pointer font-normal"
                >
                  Update
                </button>
              </div>

              {/* Cyan horizontal divider line */}
              <div className="w-full border-b-2 border-[#00c0ef] mb-8" />

              {/* Two-Column Details Grid matching Screenshot (415) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-4 text-xs">
                {/* Left Column */}
                <div className="space-y-4">
                  <div className="grid grid-cols-[140px_1fr] items-center">
                    <span className="text-right font-medium text-slate-700 pr-3">EMP ID :</span>
                    <span className="text-slate-700">{userData.empId || ''}</span>
                  </div>

                  <div className="grid grid-cols-[140px_1fr] items-center">
                    <span className="text-right font-medium text-slate-700 pr-3">Username :</span>
                    <span className="text-slate-700">{userData.username}</span>
                  </div>

                  <div className="grid grid-cols-[140px_1fr] items-center">
                    <span className="text-right font-medium text-slate-700 pr-3">Joining Date:</span>
                    <span className="text-slate-700">{userData.joiningDate || ''}</span>
                  </div>

                  <div className="grid grid-cols-[140px_1fr] items-center">
                    <span className="text-right font-medium text-slate-700 pr-3">Date Of Birth:</span>
                    <span className="text-slate-700">{userData.dateOfBirth || ''}</span>
                  </div>

                  <div className="grid grid-cols-[140px_1fr] items-center">
                    <span className="text-right font-medium text-slate-700 pr-3">Fathers Name:</span>
                    <span className="text-slate-700">{userData.fathersName || ''}</span>
                  </div>

                  <div className="grid grid-cols-[140px_1fr] items-center">
                    <span className="text-right font-medium text-slate-700 pr-3">Email :</span>
                    <span className="text-slate-700">{userData.email}</span>
                  </div>

                  <div className="grid grid-cols-[140px_1fr] items-center">
                    <span className="text-right font-medium text-slate-700 pr-3">Mobile :</span>
                    <span className="text-slate-700">{userData.mobile}</span>
                  </div>

                  <div className="grid grid-cols-[140px_1fr] items-center">
                    <span className="text-right font-medium text-slate-700 pr-3">Current password:</span>
                    <span className="text-slate-700">{userData.currentPassword || ''}</span>
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-4">
                  <div className="grid grid-cols-[140px_1fr] items-center">
                    <span className="text-right font-medium text-slate-700 pr-3">Full Name :</span>
                    <span className="text-slate-700">{userData.fullName}</span>
                  </div>

                  <div className="grid grid-cols-[140px_1fr] items-center">
                    <span className="text-right font-medium text-slate-700 pr-3">Password :</span>
                    <button
                      onClick={() => setShowResetPasswordModal(true)}
                      className="text-[#007bff] hover:underline cursor-pointer text-left"
                    >
                      Reset Password
                    </button>
                  </div>

                  <div className="grid grid-cols-[140px_1fr] items-center">
                    <span className="text-right font-medium text-slate-700 pr-3">Gender:</span>
                    <span className="text-slate-700">{userData.gender || ''}</span>
                  </div>

                  <div className="grid grid-cols-[140px_1fr] items-center">
                    <span className="text-right font-medium text-slate-700 pr-3">Maratial Status:</span>
                    <span className="text-slate-700">{userData.maratialStatus || ''}</span>
                  </div>

                  <div className="grid grid-cols-[140px_1fr] items-center">
                    <span className="text-right font-medium text-slate-700 pr-3">Mothers Name:</span>
                    <span className="text-slate-700">{userData.mothersName || ''}</span>
                  </div>

                  <div className="grid grid-cols-[140px_1fr] items-center">
                    <span className="text-right font-medium text-slate-700 pr-3">Phone :</span>
                    <span className="text-slate-700">{userData.phone}</span>
                  </div>

                  <div className="grid grid-cols-[140px_1fr] items-center">
                    <span className="text-right font-medium text-slate-700 pr-3">Skype id :</span>
                    <span className="text-slate-700">{userData.skypeId || ''}</span>
                  </div>

                  <div className="grid grid-cols-[140px_1fr] items-center">
                    <span className="text-right font-medium text-slate-700 pr-3">Present Address :</span>
                    <span className="text-slate-700">{userData.presentAddress || ''}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Bank */}
          {activeTab === 'Bank' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b-2 border-[#00c0ef]">
                <h2 className="text-base font-medium text-slate-700">Bank Information</h2>
                <button
                  onClick={() => showToast('Bank details updated.')}
                  className="text-xs text-[#007bff] hover:underline"
                >
                  Update
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-3">
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="font-medium text-slate-600">Bank Name:</span>
                    <span className="text-slate-800 font-semibold">NCBA Bank Kenya PLC</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="font-medium text-slate-600">Account Name:</span>
                    <span className="text-slate-800">Alexander Vano & Partners Advocates</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="font-medium text-slate-600">Account Number:</span>
                    <span className="text-slate-800 font-mono">1004928192</span>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="font-medium text-slate-600">Branch:</span>
                    <span className="text-slate-800">Upper Hill Branch, Nairobi</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="font-medium text-slate-600">SWIFT / BIC Code:</span>
                    <span className="text-slate-800 font-mono">CBAFKENX</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="font-medium text-slate-600">Currency:</span>
                    <span className="text-slate-800">KES / USD Multi-Currency</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Documents Details */}
          {activeTab === 'Documents Details' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b-2 border-[#00c0ef]">
                <h2 className="text-base font-medium text-slate-700">Documents Details</h2>
                <button
                  onClick={() => showToast('Document upload dialog ready.')}
                  className="text-xs text-[#007bff] hover:underline"
                >
                  Upload New Document
                </button>
              </div>
              <table className="w-full text-left text-xs border border-slate-200">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-2.5">Document Title</th>
                    <th className="p-2.5">Type</th>
                    <th className="p-2.5">Uploaded Date</th>
                    <th className="p-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="p-2.5 font-medium text-slate-800">Practicing Certificate 2026</td>
                    <td className="p-2.5 text-slate-500">PDF Document</td>
                    <td className="p-2.5 text-slate-500">2026-01-05</td>
                    <td className="p-2.5">
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-semibold">
                        Verified
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-medium text-slate-800">Law Society of Kenya Membership</td>
                    <td className="p-2.5 text-slate-500">PDF Document</td>
                    <td className="p-2.5 text-slate-500">2026-01-10</td>
                    <td className="p-2.5">
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-semibold">
                        Verified
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Tab 4: Salary Details */}
          {activeTab === 'Salary Details' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b-2 border-[#00c0ef]">
                <h2 className="text-base font-medium text-slate-700">Salary & Compensation</h2>
                <button
                  onClick={() => showToast('Compensation updated.')}
                  className="text-xs text-[#007bff] hover:underline"
                >
                  Edit Package
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                  <div className="text-slate-500">Monthly Base Partner Draw</div>
                  <div className="text-lg font-bold text-slate-800 mt-1">KES 450,000.00</div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                  <div className="text-slate-500">Discretionary Profit Share</div>
                  <div className="text-lg font-bold text-emerald-600 mt-1">Tier 1 Senior Equity</div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 5: Timecard Details */}
          {activeTab === 'Timecard Details' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b-2 border-[#00c0ef]">
                <h2 className="text-base font-medium text-slate-700">Timecard Details</h2>
                <span className="text-xs text-slate-500">Total Tracked: 168.5 hrs this month</span>
              </div>
              <div className="text-xs text-slate-600 bg-slate-50 p-4 border border-slate-200 rounded text-center">
                All timecards synchronized with Law Firm Hub Pro billing log.
              </div>
            </div>
          )}

          {/* Tab 6: Leave Details */}
          {activeTab === 'Leave Details' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b-2 border-[#00c0ef]">
                <h2 className="text-base font-medium text-slate-700">Leave Balance & Requests</h2>
                <button
                  onClick={() => showToast('New leave request submitted.')}
                  className="text-xs text-[#007bff] hover:underline"
                >
                  Apply for Leave
                </button>
              </div>
              <div className="grid grid-cols-3 gap-3 text-xs text-center">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                  <div className="text-slate-500">Annual Leave</div>
                  <div className="text-base font-bold text-slate-800 mt-1">18 Days Available</div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                  <div className="text-slate-500">Sick Leave</div>
                  <div className="text-base font-bold text-slate-800 mt-1">10 Days Available</div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                  <div className="text-slate-500">Compassionate</div>
                  <div className="text-base font-bold text-slate-800 mt-1">5 Days Available</div>
                </div>
              </div>
            </div>
          )}

          {/* Other Tabs fallback */}
          {!['User Details', 'Bank', 'Documents Details', 'Salary Details', 'Timecard Details', 'Leave Details'].includes(activeTab) && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b-2 border-[#00c0ef]">
                <h2 className="text-base font-medium text-slate-700 capitalize">{activeTab}</h2>
                <button
                  onClick={() => showToast(`${activeTab} record updated.`)}
                  className="text-xs text-[#007bff] hover:underline"
                >
                  Update
                </button>
              </div>
              <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded">
                No active pending items found under {activeTab} for administrator profile.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer matching Screenshot (415) */}
      <div className="flex flex-col sm:flex-row items-center justify-between pt-6 text-xs text-slate-500 border-t border-slate-200">
        <div>
          © <span className="text-[#007bff] hover:underline cursor-pointer">Law Firm Hub Pro ERP</span>. All rights reserved.
        </div>
        <div className="mt-1 sm:mt-0 font-normal">
          Version 6.0.4
        </div>
      </div>

      {/* Floating Cyan Chat Bubble matching Screenshot (415) */}
      <button
        onClick={() => setShowChatModal(true)}
        title="Law Firm Hub Pro Assistant"
        className="fixed bottom-6 right-6 z-40 p-3 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded-xl shadow-lg transition-all transform hover:scale-105"
      >
        <MessageSquare className="w-5 h-5" />
      </button>

      {/* Update User Details Modal */}
      {showUpdateModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded border border-slate-200 shadow-2xl max-w-2xl w-full p-5 text-xs text-slate-700 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-semibold text-slate-800">Update User Profile — Admin</h3>
              <button
                onClick={() => setShowUpdateModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Full Name</label>
                  <input
                    type="text"
                    value={editForm.fullName}
                    onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">Username</label>
                  <input
                    type="text"
                    value={editForm.username}
                    onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">EMP ID</label>
                  <input
                    type="text"
                    placeholder="e.g. EMP-001"
                    value={editForm.empId}
                    onChange={(e) => setEditForm({ ...editForm, empId: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">Email</label>
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">Phone</label>
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">Mobile</label>
                  <input
                    type="text"
                    value={editForm.mobile}
                    onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">Joining Date</label>
                  <input
                    type="date"
                    value={editForm.joiningDate}
                    onChange={(e) => setEditForm({ ...editForm, joiningDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">Date Of Birth</label>
                  <input
                    type="date"
                    value={editForm.dateOfBirth}
                    onChange={(e) => setEditForm({ ...editForm, dateOfBirth: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">Gender</label>
                  <select
                    value={editForm.gender}
                    onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">Maratial Status</label>
                  <select
                    value={editForm.maratialStatus}
                    onChange={(e) => setEditForm({ ...editForm, maratialStatus: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  >
                    <option value="">Select Maratial Status</option>
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Divorced">Divorced</option>
                    <option value="Widowed">Widowed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">Fathers Name</label>
                  <input
                    type="text"
                    value={editForm.fathersName}
                    onChange={(e) => setEditForm({ ...editForm, fathersName: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">Mothers Name</label>
                  <input
                    type="text"
                    value={editForm.mothersName}
                    onChange={(e) => setEditForm({ ...editForm, mothersName: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">Skype ID</label>
                  <input
                    type="text"
                    value={editForm.skypeId}
                    onChange={(e) => setEditForm({ ...editForm, skypeId: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">Present Address</label>
                  <input
                    type="text"
                    value={editForm.presentAddress}
                    onChange={(e) => setEditForm({ ...editForm, presentAddress: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowUpdateModal(false)}
                  className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white font-semibold rounded"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {showResetPasswordModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded border border-slate-200 shadow-2xl max-w-md w-full p-5 text-xs text-slate-700 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-semibold text-slate-800">Reset Password — {userData.fullName}</h3>
              <button
                onClick={() => setShowResetPasswordModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePasswordResetSubmit} className="space-y-3">
              <div>
                <label className="block text-slate-600 font-medium mb-1">Current Password</label>
                <input
                  type="password"
                  required
                  placeholder="Enter current password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">New Password</label>
                <input
                  type="password"
                  required
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#00c0ef]"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowResetPasswordModal(false)}
                  className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#00a65a] hover:bg-[#008d4c] text-white font-semibold rounded"
                >
                  Confirm Reset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Chat Modal */}
      {showChatModal && (
        <div className="fixed bottom-20 right-6 z-50 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden animate-fade-in font-sans">
          <div className="bg-[#00c0ef] text-white p-3.5 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-white" />
              <span className="font-semibold text-xs">Law Firm Hub Pro ERP Assistant</span>
            </div>
            <button
              onClick={() => setShowChatModal(false)}
              className="text-white/80 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 max-h-72 overflow-y-auto space-y-2.5 text-xs text-slate-700 bg-slate-50/50">
            {assistantMessages.map((msg, i) => (
              <div
                key={i}
                className={`p-2.5 rounded-lg leading-relaxed ${
                  msg.role === 'assistant'
                    ? 'bg-white border border-slate-200 text-slate-700'
                    : 'bg-[#00c0ef] text-white ml-6'
                }`}
              >
                {msg.text}
              </div>
            ))}
          </div>

          <div className="p-2 border-t border-slate-200 bg-white flex items-center space-x-1.5">
            <input
              type="text"
              value={assistantPrompt}
              onChange={(e) => setAssistantPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && assistantPrompt.trim()) {
                  const userText = assistantPrompt;
                  setAssistantPrompt('');
                  setAssistantMessages((prev) => [
                    ...prev,
                    { role: 'user', text: userText },
                    {
                      role: 'assistant',
                      text: `Administrator profile is fully synchronized for ${userData.fullName} (${userData.email}).`,
                    },
                  ]);
                }
              }}
              placeholder="Ask a question..."
              className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded text-xs text-slate-800 focus:outline-none focus:border-[#00c0ef]"
            />
            <button
              onClick={() => {
                if (assistantPrompt.trim()) {
                  const userText = assistantPrompt;
                  setAssistantPrompt('');
                  setAssistantMessages((prev) => [
                    ...prev,
                    { role: 'user', text: userText },
                    {
                      role: 'assistant',
                      text: `Administrator profile is fully synchronized for ${userData.fullName} (${userData.email}).`,
                    },
                  ]);
                }
              }}
              className="px-3 py-1.5 bg-[#00c0ef] hover:bg-[#00a7d0] text-white rounded text-xs font-medium"
            >
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
