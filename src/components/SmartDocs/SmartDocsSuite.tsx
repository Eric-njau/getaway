import React, { useState, useEffect, Suspense, lazy } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  SmartDocFile,
  DocumentTemplate,
  SmartDocsSubTab,
  Tenant,
  Matter,
  User,
} from '../../types';
import { SMART_DOC_TEMPLATES } from '../../data/mockSmartDocsData';
import { LoadingOrbFallback } from '../LoadingOrbFallback';
import {
  subscribeTenantRecords,
  saveTenantRecord,
  saveSmartDocWithChunks,
  loadSmartDocChunks,
  deleteSmartDocWithChunks,
} from '../../services/firestoreTenantService';

const FileManagerView = lazy(() =>
  import('./FileManagerView').then((m) => ({ default: m.FileManagerView }))
);
const TemplateVaultView = lazy(() =>
  import('./TemplateVaultView').then((m) => ({ default: m.TemplateVaultView }))
);

interface SmartDocsSuiteProps {
  tenant: Tenant;
  currentUser: User;
  matters: Matter[];
  initialSubTab?: SmartDocsSubTab;
  onSubTabChange?: (tab: SmartDocsSubTab) => void;
  isCloudMode?: boolean;
  ownerUid?: string;
  isPlatformOwner?: boolean;
}

export const SmartDocsSuite: React.FC<SmartDocsSuiteProps> = ({
  tenant,
  currentUser,
  matters,
  initialSubTab = 'files',
  isCloudMode = false,
  ownerUid,
  isPlatformOwner = false,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<SmartDocsSubTab>(initialSubTab);
  const [files, setFiles] = useState<SmartDocFile[]>([]);
  const [templates, setTemplates] = useState<DocumentTemplate[]>(SMART_DOC_TEMPLATES);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastVariant, setToastVariant] = useState<'info' | 'error'>('info');

  // Sync external initialSubTab if it changes
  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // Subscribe to isolated per-tenant documents & folders in Firestore
  useEffect(() => {
    if (!isCloudMode) {
      setFiles([]);
      return;
    }
    const unsub = subscribeTenantRecords<SmartDocFile>(
      tenant.id,
      'smartDoc',
      (items) => {
        setFiles(items);
      },
      {
        role: currentUser.role,
        uid: ownerUid,
        email: currentUser.email,
        isPlatformOwner,
      }
    );
    return () => unsub();
  }, [isCloudMode, tenant.id, currentUser.role, currentUser.email, ownerUid, isPlatformOwner]);

  const showToast = (msg: string, variant: 'info' | 'error' = 'info') => {
    setToastVariant(variant);
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const resolveDocClientEmail = (docItem: SmartDocFile): string | undefined => {
    if (docItem.clientEmail) return docItem.clientEmail;
    if (docItem.matterId && docItem.matterId !== 'general') {
      const linked = matters.find((m) => m.id === docItem.matterId);
      if (linked?.clientEmail) return linked.clientEmail;
    }
    if (currentUser.role === 'Client' && currentUser.email) return currentUser.email;
    return undefined;
  };

  const handleSaveToFileManager = async (newItem: SmartDocFile): Promise<void> => {
    const clientEmail = resolveDocClientEmail(newItem);
    const scoped: SmartDocFile = {
      ...newItem,
      tenantId: tenant.id,
      ...(clientEmail ? { clientEmail } : {}),
    };

    if (isCloudMode && ownerUid) {
      try {
        const savedManifest = await saveSmartDocWithChunks(
          tenant.id,
          ownerUid,
          scoped,
          clientEmail
        );
        setFiles((prev) => [savedManifest, ...prev.filter((f) => f.id !== savedManifest.id)]);
        showToast(
          savedManifest.itemType === 'folder'
            ? `Folder "${savedManifest.fileName}" synced to Cloud Vault (all devices).`
            : `Synced "${savedManifest.fileName}" to Cloud Vault (available on all devices).`
        );
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : `Failed to sync "${scoped.fileName}" to Cloud Vault.`;
        showToast(message, 'error');
        throw new Error(message);
      }
      return;
    }

    setFiles((prev) => [scoped, ...prev.filter((f) => f.id !== scoped.id)]);
    showToast(
      scoped.itemType === 'folder'
        ? `Folder "${scoped.fileName}" created.`
        : `File "${scoped.fileName}" added to ${tenant.firmName} File Manager.`
    );
  };

  const handleUpdateFileItem = async (
    updatedItem: SmartDocFile,
    extraUpdates: SmartDocFile[] = []
  ): Promise<void> => {
    const allUpdates = [updatedItem, ...extraUpdates].map((item) => {
      const clientEmail = resolveDocClientEmail(item);
      return {
        ...item,
        tenantId: tenant.id,
        ...(clientEmail ? { clientEmail } : {}),
      };
    });
    const updateMap = new Map(allUpdates.map((item) => [item.id, item]));

    if (isCloudMode && ownerUid) {
      try {
        await Promise.all(
          allUpdates.map((item) =>
            saveTenantRecord(tenant.id, ownerUid, 'smartDoc', item, item.clientEmail)
          )
        );
        setFiles((prev) => prev.map((f) => updateMap.get(f.id) || f));
        showToast(`Synced update for "${updatedItem.fileName}" across all devices.`);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : `Failed to update "${updatedItem.fileName}".`;
        showToast(message, 'error');
        throw new Error(message);
      }
      return;
    }

    setFiles((prev) => prev.map((f) => updateMap.get(f.id) || f));
    showToast(`Updated "${updatedItem.fileName}".`);
  };

  const handleDeleteFiles = async (fileIds: string[], label?: string): Promise<void> => {
    const idSet = new Set(fileIds);
    const targets = files.filter((f) => idSet.has(f.id));

    if (isCloudMode) {
      try {
        await Promise.all(
          fileIds.map((id) => {
            const match = targets.find((t) => t.id === id);
            return deleteSmartDocWithChunks(tenant.id, id, match?.chunkIds);
          })
        );
        setFiles((prev) => prev.filter((f) => !idSet.has(f.id)));
        showToast(
          label
            ? `Removed "${label}" from Cloud Vault (all devices).`
            : 'Removed from Cloud Vault.'
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Could not delete item from Cloud Vault.';
        showToast(message, 'error');
      }
      return;
    }

    setFiles((prev) => prev.filter((f) => !idSet.has(f.id)));
    showToast(label ? `Removed "${label}" from File Manager.` : 'Removed from File Manager.');
  };

  const handleResolveFileContent = async (file: SmartDocFile): Promise<SmartDocFile> => {
    if (!isCloudMode || !file.isChunked) return file;
    return loadSmartDocChunks(tenant.id, file);
  };

  const handleAddTemplate = (newTemplate: DocumentTemplate) => {
    setTemplates((prev) => [newTemplate, ...prev]);
    showToast(`Created new standardized template "${newTemplate.name}"!`);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 bg-[#151722] px-4 py-3 rounded-2xl shadow-2xl flex items-center space-x-3 text-xs animate-in fade-in slide-in-from-bottom-5 duration-200 border ${
            toastVariant === 'error'
              ? 'border-rose-500/60 text-rose-300'
              : 'border-cyan-500/40 text-cyan-300'
          }`}
        >
          <CheckCircle2
            className={`w-4 h-4 flex-shrink-0 ${
              toastVariant === 'error' ? 'text-rose-400' : 'text-cyan-400'
            }`}
          />
          <span className="font-medium">{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="p-1 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Render Active Sub-Module */}
      <Suspense
        fallback={
          <LoadingOrbFallback
            message={
              activeSubTab === 'files'
                ? 'Loading Cloud File Manager & Vault...'
                : 'Loading Legal Templates Vault...'
            }
            submessage="Preparing your firm workspace"
            state={activeSubTab === 'files' ? 'searching' : 'composing'}
            size={64}
          />
        }
      >
        {activeSubTab === 'files' && (
          <FileManagerView
            tenant={tenant}
            currentUser={currentUser}
            matters={matters}
            files={files}
            isCloudMode={isCloudMode}
            onUploadFile={handleSaveToFileManager}
            onUpdateFile={handleUpdateFileItem}
            onDeleteFiles={handleDeleteFiles}
            onResolveFileContent={handleResolveFileContent}
            onNotify={(msg) => showToast(msg, 'info')}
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
      </Suspense>
    </div>
  );
};
export default SmartDocsSuite;
