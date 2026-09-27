import React, { useState, useEffect } from 'react';
import { 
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
