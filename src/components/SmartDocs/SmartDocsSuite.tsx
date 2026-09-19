import React, { useState, useEffect } from 'react';
import { 
  Folder, 
  FileText, 
  BookOpen, 
  ShieldCheck, 
  CheckCircle2, 
  X,
} from 'lucide-react';
import { SmartDocFile, DocumentTemplate, SmartDocsSubTab, Tenant, Matter, User } from '../../types';
import { MOCK_SMART_DOC_FILES, SMART_DOC_TEMPLATES } from '../../data/mockSmartDocsData';
import { FileManagerView } from './FileManagerView';
import { TemplateVaultView } from './TemplateVaultView';

interface SmartDocsSuiteProps {
  tenant: Tenant;
  currentUser: User;
  matters: Matter[];
  initialSubTab?: SmartDocsSubTab;
  onSubTabChange?: (tab: SmartDocsSubTab) => void;
}

export const SmartDocsSuite: React.FC<SmartDocsSuiteProps> = ({
  tenant,
  currentUser,
  matters,
  initialSubTab = 'files',
  onSubTabChange,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<SmartDocsSubTab>(initialSubTab);
  const [files, setFiles] = useState<SmartDocFile[]>(MOCK_SMART_DOC_FILES);
  const [templates, setTemplates] = useState<DocumentTemplate[]>(SMART_DOC_TEMPLATES);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync external initialSubTab if it changes
  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const handleTabChange = (tab: SmartDocsSubTab) => {
    setActiveSubTab(tab);
    if (onSubTabChange) onSubTabChange(tab);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSaveToFileManager = (newFile: SmartDocFile) => {
    setFiles((prev) => [newFile, ...prev]);
    showToast(`Document "${newFile.fileName}" saved to File Manager & S3 vault!`);
  };

  const handleDeleteFile = (fileId: string) => {
    setFiles((prev) => prev.filter(f => f.id !== fileId));
    showToast('Document archived from active File Manager.');
  };

  const handleAddTemplate = (newTemplate: DocumentTemplate) => {
    setTemplates((prev) => [newTemplate, ...prev]);
    showToast(`Created new standardized template "${newTemplate.name}"!`);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#151722] border border-cyan-500/40 text-cyan-300 px-4 py-3 rounded-2xl shadow-2xl flex items-center space-x-3 text-xs animate-in fade-in slide-in-from-bottom-5 duration-200">
          <CheckCircle2 className="w-4 h-4 text-cyan-400 flex-shrink-0" />
          <span className="font-medium">{toastMessage}</span>
          <button 
            onClick={() => setToastMessage(null)}
            className="p-1 hover:bg-cyan-500/20 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top SmartDocs Suite Navigation Tabs */}
      <div className="bg-[#14151F] border border-[#262838] p-3 rounded-2xl shadow-xl flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex items-center space-x-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          <button
            onClick={() => handleTabChange('files')}
            className={`px-4 py-2.5 rounded-xl font-semibold text-xs flex items-center space-x-2 transition-all whitespace-nowrap ${
              activeSubTab === 'files'
                ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#1C1D2B]'
            }`}
          >
            <Folder className={`w-4 h-4 ${activeSubTab === 'files' ? 'text-cyan-400' : 'text-slate-500'}`} />
            <span>File Manager</span>
            <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
              activeSubTab === 'files' ? 'bg-cyan-500/30 text-cyan-200' : 'bg-[#181926] text-slate-500'
            }`}>
              {files.length}
            </span>
          </button>

          <button
            onClick={() => handleTabChange('templates')}
            className={`px-4 py-2.5 rounded-xl font-semibold text-xs flex items-center space-x-2 transition-all whitespace-nowrap ${
              activeSubTab === 'templates'
                ? 'bg-gradient-to-r from-amber-500/20 to-amber-600/20 text-amber-300 border border-amber-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#1C1D2B]'
            }`}
          >
            <BookOpen className={`w-4 h-4 ${activeSubTab === 'templates' ? 'text-amber-400' : 'text-slate-500'}`} />
            <span>Templates</span>
            <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
              activeSubTab === 'templates' ? 'bg-amber-500/30 text-amber-200' : 'bg-[#181926] text-slate-500'
            }`}>
              {templates.length}
            </span>
          </button>
        </div>

        {/* Right Quick Status Indicator */}
        <div className="flex items-center space-x-2 text-[11px] font-mono text-slate-400 px-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span className="hidden sm:inline">Tenant S3 Prefix:</span>
          <span className="text-cyan-400 truncate max-w-[140px] font-bold">
            {tenant.settings.s3VaultPrefix}
          </span>
        </div>
      </div>

      {/* Render Active Sub-Module */}
      {activeSubTab === 'files' && (
        <FileManagerView
          tenant={tenant}
          currentUser={currentUser}
          matters={matters}
          files={files}
          onUploadFile={handleSaveToFileManager}
          onDeleteFile={handleDeleteFile}
        />
      )}

      {activeSubTab === 'templates' && (
        <TemplateVaultView
          tenant={tenant}
          currentUser={currentUser}
          templates={templates}
          onAddTemplate={handleAddTemplate}
        />
      )}
    </div>
  );
};
export default SmartDocsSuite;
