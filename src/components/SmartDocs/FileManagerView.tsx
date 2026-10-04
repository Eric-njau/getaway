import React, { useState, useMemo } from 'react';
import { 
  ArrowLeft, 
  ArrowRight, 
  ArrowUp, 
  FolderPlus, 
  FilePlus, 
  Upload, 
  Download, 
  Eye, 
  Copy, 
  Clipboard, 
  Trash2, 
  CopyPlus, 
  Edit3, 
  Archive, 
  FolderArchive, 
  List, 
  Grid, 
  Info, 
  Search, 
  X, 
  ChevronRight, 
  ChevronDown, 
  Check, 
  HardDrive,
  FileText,
  Lock,
  Clock
} from 'lucide-react';
import { SmartDocFile, Tenant, Matter, User } from '../../types';

interface FileManagerViewProps {
  tenant: Tenant;
  currentUser: User;
  matters: Matter[];
  files: SmartDocFile[];
  onUploadFile: (newFile: SmartDocFile) => void;
  onDeleteFile: (fileId: string) => void;
}

interface VirtualItem {
  id: string;
  name: string;
  type: 'folder' | 'file';
  parentPath: string; // 'filemanager' or 'filemanager/subfolder'
  sizeBytes?: number;
  lastModified?: string;
  fileType?: string; // 'txt' | 'docx' | 'pdf' | 'xlsx'
  content?: string;
  smartDocFile?: SmartDocFile;
}

// Custom Blue Folder SVG matching elFinder screenshot
const BlueFolderIcon: React.FC<{ className?: string }> = ({ className = "w-16 h-14" }) => (
  <svg viewBox="0 0 72 58" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    {/* Folder back & tab */}
    <path 
      d="M4 8C4 5.79086 5.79086 4 8 4H26.5C28.2 4 29.8 4.9 30.7 6.3L34 11H64C66.2091 11 68 12.7909 68 15V50C68 52.2091 66.2091 54 64 54H8C5.79086 54 4 52.2091 4 50V8Z" 
      fill="#1565C0" 
    />
    {/* Folder front flap */}
    <path 
      d="M4 17C4 14.7909 5.79086 13 8 13H64C66.2091 13 68 14.7909 68 17V50C68 52.2091 66.2091 54 64 54H8C5.79086 54 4 52.2091 4 50V17Z" 
      fill="#1976D2" 
    />
    {/* Subtle highlight sheen */}
    <path d="M5 14H67V16.5H5V14Z" fill="#42A5F5" opacity="0.6" />
  </svg>
);

// Custom File Icon matching elFinder screenshot with badge
const DocumentFileIcon: React.FC<{ ext?: string; className?: string }> = ({ ext = 'txt', className = "w-14 h-16" }) => {
  const isTxt = ext.toLowerCase() === 'txt';
  const isPdf = ext.toLowerCase() === 'pdf';
  const isDocx = ext.toLowerCase() === 'docx' || ext.toLowerCase() === 'doc';
  const isXlsx = ext.toLowerCase() === 'xlsx' || ext.toLowerCase() === 'xls';

  return (
    <div className={`relative flex flex-col items-center justify-center ${className}`}>
      <svg viewBox="0 0 54 68" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-sm">
        {/* Document paper */}
        <path d="M4 4C4 1.79086 5.79086 0 8 0H38L52 14V64C52 66.2091 50.2091 68 48 68H8C5.79086 68 4 66.2091 4 64V4Z" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
        {/* Top fold */}
        <path d="M38 0V14H52" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
        {/* Text lines */}
        <line x1="10" y1="24" x2="42" y2="24" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
        <line x1="10" y1="32" x2="42" y2="32" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
        <line x1="10" y1="40" x2="34" y2="40" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
        <line x1="10" y1="48" x2="38" y2="48" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {/* File type pill */}
      <span className={`absolute bottom-1.5 text-[8px] font-mono font-bold text-white px-1.5 py-0.2 rounded shadow ${
        isPdf ? 'bg-rose-500' : isDocx ? 'bg-blue-600' : isXlsx ? 'bg-emerald-600' : 'bg-[#1976D2]'
      } uppercase`}>
        {ext}
      </span>
    </div>
  );
};

export const FileManagerView: React.FC<FileManagerViewProps> = ({
  tenant,
  currentUser,
  matters,
  files,
  onUploadFile,
  onDeleteFile,
}) => {
  // Navigation history & path
  const [currentPath, setCurrentPath] = useState<string>('filemanager');
  const [history, setHistory] = useState<string[]>(['filemanager']);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  // Selected item
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  // Search query
  const [searchQuery, setSearchQuery] = useState('');

  // View mode (grid vs list)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Modals state
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadFileType, setUploadFileType] = useState<'docx' | 'pdf' | 'txt' | 'xlsx'>('docx');
  const [uploadContent, setUploadContent] = useState('');
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewItem, setPreviewItem] = useState<VirtualItem | null>(null);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [showInfoModal, setShowInfoModal] = useState(false);

  // Initial Virtual Directory Hierarchy (matches screenshot exactly)
  const [customItems, setCustomItems] = useState<VirtualItem[]>([
    { id: 'f_aircraft', name: 'aircraft leasing and finacing', type: 'folder', parentPath: 'filemanager' },
    { id: 'f_charles', name: 'charles_rubia', type: 'folder', parentPath: 'filemanager' },
    { id: 'f_dancette', name: 'dancette_njuguna', type: 'folder', parentPath: 'filemanager' },
    { id: 'f_docs', name: 'documents', type: 'folder', parentPath: 'filemanager' },
    { id: 'f_freddy', name: 'freddy', type: 'folder', parentPath: 'filemanager' },
    { id: 'f_isaac', name: 'isaac', type: 'folder', parentPath: 'filemanager' },
    { id: 'f_isaac_nyabuto', name: 'isaac_nyabuto', type: 'folder', parentPath: 'filemanager' },
    { id: 'f_joseph', name: 'joseph_mokua', type: 'folder', parentPath: 'filemanager' },
    { id: 'f_loryne', name: 'loryne', type: 'folder', parentPath: 'filemanager' },
    { id: 'f_minara', name: 'minara_homes_limited', type: 'folder', parentPath: 'filemanager' },
    { id: 'f_rodol', name: 'rodol_homes_limited', type: 'folder', parentPath: 'filemanager' },
    { id: 'f_secretary', name: 'secretary_kezoinnovationltd_...', type: 'folder', parentPath: 'filemanager' },
    { id: 'f_templates', name: 'Templates', type: 'folder', parentPath: 'filemanager' },
    { id: 'f_test', name: 'test', type: 'folder', parentPath: 'filemanager' },
    // Root file from screenshot
    {
      id: 'file_cred',
      name: 'mycredentials.txt',
      type: 'file',
      parentPath: 'filemanager',
      fileType: 'txt',
      sizeBytes: 1024,
      lastModified: '2026-09-19 16:32',
      content: `CITYCLOUD LEGAL ENTERPRISE CREDENTIALS & S3 VAULT REGISTRATION\n=======================================================\nTenant ID: ${tenant.id}\nFirm Name: ${tenant.firmName}\nS3 Vault Prefix: ${tenant.settings.s3VaultPrefix}\nKMS Key ARN: arn:aws:kms:us-east-1:199649616336:key/lawfirm-s3-vault-aes256\nClient Trust Escrow Repository: ${tenant.settings.trustBankName}\nAuthorized Managing Partner: ${currentUser.name}\nState Bar Licensure: ${tenant.settings.barRegistrationNumber}\n\n[Security Clearance Level: Privileged & Strictly Confidential]`,
    },
    // Subfolder contents
    {
      id: 'file_aircraft_lease',
      name: 'Boeing_737_Dry_Lease_Agreement.docx',
      type: 'file',
      parentPath: 'filemanager/aircraft leasing and finacing',
      fileType: 'docx',
      sizeBytes: 48500,
      lastModified: '2026-09-18 11:20',
      content: `AIRCRAFT DRY LEASE AGREEMENT\nBetween Global Aero Lessor Corp. & Trans-Continental Airways Ltd.\nConcerning Boeing 737-800 Serial No. MSN-41029.\nJurisdiction: ${tenant.settings.stateJurisdiction}.\nEscrow Account: ${tenant.settings.trustBankName}.`,
    },
    {
      id: 'file_minara_deed',
      name: 'Deed_of_Assignment_Minara_Plots.pdf',
      type: 'file',
      parentPath: 'filemanager/minara_homes_limited',
      fileType: 'pdf',
      sizeBytes: 31200,
      lastModified: '2026-09-17 14:15',
      content: `DEED OF CONVEYANCE AND ASSIGNMENT OF LEASEHOLD INTEREST\nGrantor: Minara Homes Limited\nGrantee: Commercial Escrow Custodian\nLand Registration Docket: LR/209/18442`,
    },
    {
      id: 'file_rodol_settlement',
      name: 'Settlement_Escrow_Agreement.docx',
      type: 'file',
      parentPath: 'filemanager/rodol_homes_limited',
      fileType: 'docx',
      sizeBytes: 24800,
      lastModified: '2026-09-16 09:40',
      content: `COMPREHENSIVE SETTLEMENT AND CLIENT TRUST MUTUAL RELEASE AGREEMENT\nRodol Homes Limited v. Urban Development Authority.\nTotal Escrow Sum: $750,000 held under Rule 1.15 compliance.`,
    }
  ]);

  // Combine virtual items with any SmartDocFiles passed in
  const allVirtualItems: VirtualItem[] = useMemo(() => {
    const dynamicFiles: VirtualItem[] = files.map((f) => ({
      id: f.id,
      name: f.fileName,
      type: 'file',
      parentPath: f.category === 'Contracts & Agreements' ? 'filemanager/aircraft leasing and finacing'
        : f.category === 'Pleadings & Motions' ? 'filemanager/documents'
        : f.category === 'Retainers & Escrow' ? 'filemanager/charles_rubia'
        : 'filemanager/documents',
      sizeBytes: f.sizeBytes,
      lastModified: f.lastModified,
      fileType: f.fileType,
      content: f.content,
      smartDocFile: f,
    }));

    return [...customItems, ...dynamicFiles];
  }, [customItems, files]);

  // Items in current path
  const currentItems = useMemo(() => {
    let list = allVirtualItems.filter(item => item.parentPath === currentPath);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = allVirtualItems.filter(item => item.name.toLowerCase().includes(q));
    }
    // Sort: Folders first, then files
    return list.sort((a, b) => {
      if (a.type === b.type) return a.name.localeCompare(b.name);
      return a.type === 'folder' ? -1 : 1;
    });
  }, [allVirtualItems, currentPath, searchQuery]);

  // Tree nodes for the left sidebar (under 'filemanager')
  const rootFolders = useMemo(() => {
    return allVirtualItems.filter(item => item.type === 'folder' && item.parentPath === 'filemanager');
  }, [allVirtualItems]);

  const selectedItem = useMemo(() => {
    return allVirtualItems.find(i => i.id === selectedItemId) || null;
  }, [allVirtualItems, selectedItemId]);

  // Navigation handlers
  const navigateTo = (newPath: string) => {
    if (newPath === currentPath) return;
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newPath);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    setCurrentPath(newPath);
    setSelectedItemId(null);
  };

  const handleBack = () => {
    if (historyIndex > 0) {
      const newIdx = historyIndex - 1;
      setHistoryIndex(newIdx);
      setCurrentPath(history[newIdx]);
      setSelectedItemId(null);
    }
  };

  const handleForward = () => {
    if (historyIndex < history.length - 1) {
      const newIdx = historyIndex + 1;
      setHistoryIndex(newIdx);
      setCurrentPath(history[newIdx]);
      setSelectedItemId(null);
    }
  };

  const handleUp = () => {
    if (currentPath === 'filemanager') return;
    const segments = currentPath.split('/');
    segments.pop();
    const parent = segments.join('/') || 'filemanager';
    navigateTo(parent);
  };

  const handleItemDoubleClick = (item: VirtualItem) => {
    if (item.type === 'folder') {
      const target = `${item.parentPath}/${item.name}`;
      navigateTo(target);
    } else {
      setPreviewItem(item);
      setShowPreviewModal(true);
    }
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;

    const folderItem: VirtualItem = {
      id: `f_${Date.now()}`,
      name: newFolderName.trim().toLowerCase().replace(/\s+/g, '_'),
      type: 'folder',
      parentPath: currentPath,
    };

    setCustomItems(prev => [...prev, folderItem]);
    setNewFolderName('');
    setShowNewFolderModal(false);
    setSelectedItemId(folderItem.id);
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim()) return;

    const cleanName = uploadTitle.trim().replace(/\s+/g, '_') + `.${uploadFileType}`;
    const linkedMatter = matters[0];

    const newSmartDoc: SmartDocFile = {
      id: `doc_${Date.now()}`,
      tenantId: tenant.id,
      title: uploadTitle.trim(),
      fileName: cleanName,
      matterId: linkedMatter.id,
      matterNumber: linkedMatter.matterNumber,
      clientName: linkedMatter.clientName,
      category: 'Contracts & Agreements',
      fileType: uploadFileType,
      sizeBytes: uploadContent.length > 0 ? uploadContent.length * 2 : 24000,
      currentVersion: 'v1.0',
      lastModified: new Date().toISOString().replace('T', ' ').slice(0, 16),
      author: currentUser.name,
      accessLevel: 'Privileged',
      s3Key: `${tenant.settings.s3VaultPrefix}${currentPath}/${cleanName}`,
      sha256Hash: Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join(''),
      tags: ['Uploaded', 'Vault'],
      content: uploadContent || `LEGAL DOCUMENT: ${uploadTitle}\nAuthor: ${currentUser.name}\nPath: ${currentPath}/${cleanName}\nJurisdiction: ${tenant.settings.stateJurisdiction}`,
    };

    onUploadFile(newSmartDoc);

    const fileItem: VirtualItem = {
      id: newSmartDoc.id,
      name: cleanName,
      type: 'file',
      parentPath: currentPath,
      fileType: uploadFileType,
      sizeBytes: newSmartDoc.sizeBytes,
      lastModified: newSmartDoc.lastModified,
      content: newSmartDoc.content,
      smartDocFile: newSmartDoc,
    };

    setCustomItems(prev => [...prev, fileItem]);
    setUploadTitle('');
    setUploadContent('');
    setShowUploadModal(false);
    setSelectedItemId(fileItem.id);
  };

  const handleDeleteSelectedItem = () => {
    if (!selectedItem) return;
    if (confirm(`Are you sure you want to delete "${selectedItem.name}"?`)) {
      if (selectedItem.smartDocFile) {
        onDeleteFile(selectedItem.smartDocFile.id);
      }
      setCustomItems(prev => prev.filter(i => i.id !== selectedItem.id));
      setSelectedItemId(null);
    }
  };

  const handleDownloadSelectedItem = () => {
    if (!selectedItem) return;
    if (selectedItem.type === 'file') {
      const blob = new Blob([selectedItem.content || `Content for ${selectedItem.name}`], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = selectedItem.name;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      alert(`Preparing ZIP archive for directory "${selectedItem.name}" from S3 bucket...`);
    }
  };

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !renameValue.trim()) return;

    setCustomItems(prev => prev.map(i => {
      if (i.id === selectedItem.id) {
        return { ...i, name: renameValue.trim() };
      }
      return i;
    }));
    setShowRenameModal(false);
  };

  // Convert virtual item to SmartDocFile for AI/Generator
  const getSmartDocFromFile = (item: VirtualItem): SmartDocFile => {
    if (item.smartDocFile) return item.smartDocFile;
    return {
      id: item.id,
      tenantId: tenant.id,
      title: item.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' '),
      fileName: item.name,
      matterId: matters[0]?.id || 'gen',
      matterNumber: matters[0]?.matterNumber || 'LEGAL-VAULT',
      clientName: matters[0]?.clientName || 'Vault Client',
      category: 'Contracts & Agreements',
      fileType: (item.fileType as any) || 'docx',
      sizeBytes: item.sizeBytes || 24000,
      currentVersion: 'v1.0',
      lastModified: item.lastModified || '2026-09-19 16:30',
      author: currentUser.name,
      accessLevel: 'Privileged',
      s3Key: `${tenant.settings.s3VaultPrefix}${item.parentPath}/${item.name}`,
      sha256Hash: '9a8b7c6d5e4f3a2b1c0d',
      tags: ['S3', 'Vault'],
      content: item.content || `Content of ${item.name}`,
    };
  };

  return (
    <div className="space-y-4">
      {/* Outer Card Window Header matching Screenshot */}
      <div className="bg-white rounded-t-xl border border-slate-200 border-b-0 px-4 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center space-x-2">
          <span className="text-sm font-bold text-slate-800 tracking-tight">
            File Manager
          </span>
          <span className="text-xs text-slate-400 font-mono">
            / {currentPath.replace(/^filemanager/, 'root')}
          </span>
        </div>

        <div className="flex items-center space-x-2 text-xs text-slate-500">
          <span className="font-mono text-[11px] bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
            {currentItems.length} items
          </span>
        </div>
      </div>

      {/* Main File Manager Frame (The elFinder Window) */}
      <div className="bg-white border border-slate-300 rounded-b-xl shadow-md overflow-hidden flex flex-col min-h-[620px]">
        {/* Bright Royal Blue Toolbar Ribbon (Exact match to Screenshot 401) */}
        <div className="bg-[#1976D2] text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-inner select-none">
          {/* Left Button Group: Navigation & Operations */}
          <div className="flex items-center space-x-1 sm:space-x-1.5 flex-wrap">
            {/* Back Button */}
            <button
              onClick={handleBack}
              disabled={historyIndex === 0}
              title="Back"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-white" />
            </button>

            {/* Forward Button */}
            <button
              onClick={handleForward}
              disabled={historyIndex >= history.length - 1}
              title="Forward"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <ArrowRight className="w-4 h-4 text-white" />
            </button>

            {/* Up Button */}
            <button
              onClick={handleUp}
              disabled={currentPath === 'filemanager'}
              title="Up directory"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <ArrowUp className="w-4 h-4 text-white" />
            </button>

            <span className="w-px h-5 bg-white/30 mx-0.5" />

            {/* New Folder */}
            <button
              onClick={() => setShowNewFolderModal(true)}
              title="New folder"
              className="p-1.5 rounded hover:bg-white/20 transition-colors"
            >
              <FolderPlus className="w-4 h-4 text-white" />
            </button>

            {/* New File / Upload */}
            <button
              onClick={() => setShowUploadModal(true)}
              title="New text file"
              className="p-1.5 rounded hover:bg-white/20 transition-colors"
            >
              <FilePlus className="w-4 h-4 text-white" />
            </button>

            {/* Upload File */}
            <button
              onClick={() => setShowUploadModal(true)}
              title="Upload files"
              className="p-1.5 rounded hover:bg-white/20 transition-colors"
            >
              <Upload className="w-4 h-4 text-white" />
            </button>

            <span className="w-px h-5 bg-white/30 mx-0.5" />

            {/* Download */}
            <button
              onClick={handleDownloadSelectedItem}
              disabled={!selectedItem}
              title="Download selected"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <Download className="w-4 h-4 text-white" />
            </button>

            {/* View / Preview */}
            <button
              onClick={() => {
                if (selectedItem) {
                  setPreviewItem(selectedItem);
                  setShowPreviewModal(true);
                }
              }}
              disabled={!selectedItem}
              title="Preview / View"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <Eye className="w-4 h-4 text-white" />
            </button>

            {/* Copy */}
            <button
              onClick={() => {
                if (selectedItem) alert(`Copied "${selectedItem.name}" to clipboard.`);
              }}
              disabled={!selectedItem}
              title="Copy"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <Copy className="w-4 h-4 text-white" />
            </button>

            {/* Clipboard / Paste */}
            <button
              title="Paste"
              onClick={() => alert('Clipboard items pasted into current folder.')}
              className="p-1.5 rounded hover:bg-white/20 transition-colors"
            >
              <Clipboard className="w-4 h-4 text-white" />
            </button>

            {/* Delete */}
            <button
              onClick={handleDeleteSelectedItem}
              disabled={!selectedItem}
              title="Delete"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <Trash2 className="w-4 h-4 text-white" />
            </button>

            {/* Duplicate */}
            <button
              onClick={() => {
                if (!selectedItem) return;
                const dup: VirtualItem = {
                  ...selectedItem,
                  id: `dup_${Date.now()}`,
                  name: selectedItem.type === 'folder' ? `${selectedItem.name}_copy` : `copy_${selectedItem.name}`,
                };
                setCustomItems(prev => [...prev, dup]);
              }}
              disabled={!selectedItem}
              title="Duplicate"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <CopyPlus className="w-4 h-4 text-white" />
            </button>

            {/* Rename */}
            <button
              onClick={() => {
                if (selectedItem) {
                  setRenameValue(selectedItem.name);
                  setShowRenameModal(true);
                }
              }}
              disabled={!selectedItem}
              title="Rename"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <Edit3 className="w-4 h-4 text-white" />
            </button>

            {/* Archive / Zip */}
            <button
              onClick={() => alert(`Archived items into ${currentPath.split('/').pop() || 'vault'}.zip`)}
              title="Create archive"
              className="p-1.5 rounded hover:bg-white/20 transition-colors"
            >
              <Archive className="w-4 h-4 text-white" />
            </button>

            {/* Extract */}
            <button
              onClick={() => alert('Extracted archive contents into current directory.')}
              title="Extract archive"
              className="p-1.5 rounded hover:bg-white/20 transition-colors"
            >
              <FolderArchive className="w-4 h-4 text-white" />
            </button>

            <span className="w-px h-5 bg-white/30 mx-0.5" />

            {/* List / Grid Toggle */}
            <button
              onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              title={viewMode === 'grid' ? "Switch to List View" : "Switch to Grid View"}
              className="p-1.5 rounded hover:bg-white/20 transition-colors"
            >
              {viewMode === 'grid' ? <List className="w-4 h-4 text-white" /> : <Grid className="w-4 h-4 text-white" />}
            </button>

            {/* Info / Properties */}
            <button
              onClick={() => {
                if (selectedItem) setShowInfoModal(true);
                else alert(`Folder: ${currentPath}\nTotal items: ${currentItems.length}`);
              }}
              title="Get info"
              className="p-1.5 rounded hover:bg-white/20 transition-colors"
            >
              <Info className="w-4 h-4 text-white" />
            </button>
          </div>

          {/* Right Search Input Box */}
          <div className="flex items-center space-x-1 bg-white/10 hover:bg-white/20 focus-within:bg-white focus-within:text-slate-900 rounded px-2 py-1 transition-colors text-white">
            <Search className="w-3.5 h-3.5 opacity-80" />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent text-xs placeholder-white/70 focus:placeholder-slate-400 focus:text-slate-900 focus:outline-none w-28 sm:w-36 transition-all"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="p-0.5 hover:opacity-80">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Split View Container: Left Folder Tree (240px) + Right Grid / Content Pane */}
        <div className="flex-1 flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-slate-200 min-h-[500px]">
          {/* Left Folder Tree Pane (Exact representation of Screenshot 401 left column) */}
          <div className="w-full md:w-64 bg-[#F8FAFC] p-2 overflow-y-auto select-none flex-shrink-0 text-xs text-slate-700">
            {/* Root 'filemanager' item with bright blue selection */}
            <div
              onClick={() => navigateTo('filemanager')}
              className={`flex items-center space-x-2 px-2.5 py-1.5 rounded cursor-pointer font-semibold ${
                currentPath === 'filemanager'
                  ? 'bg-[#1976D2] text-white'
                  : 'hover:bg-slate-200/80 text-slate-800'
              }`}
            >
              <ChevronDown className="w-3.5 h-3.5 opacity-80 flex-shrink-0" />
              <div className="w-4 h-4 text-inherit flex items-center justify-center">
                <HardDrive className="w-3.5 h-3.5" />
              </div>
              <span className="truncate">filemanager</span>
            </div>

            {/* Nested Folder Tree Items from Screenshot 401 */}
            <div className="pl-5 mt-1 space-y-0.5">
              {rootFolders.map((folder) => {
                const folderPath = `filemanager/${folder.name}`;
                const isActive = currentPath === folderPath;

                return (
                  <div
                    key={folder.id}
                    onClick={() => navigateTo(folderPath)}
                    className={`flex items-center space-x-2 px-2 py-1.5 rounded cursor-pointer transition-colors group ${
                      isActive
                        ? 'bg-[#1976D2] text-white font-medium'
                        : 'hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    <ChevronRight className={`w-3 h-3 text-slate-400 group-hover:text-slate-600 ${isActive ? 'text-white' : ''}`} />
                    <div className="w-3.5 h-3.5 flex items-center justify-center">
                      <svg viewBox="0 0 20 20" fill="currentColor" className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-[#1976D2]'}`}>
                        <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                      </svg>
                    </div>
                    <span className="truncate">{folder.name}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Main Files Canvas Pane (Exact representation of Screenshot 401 grid) */}
          <div 
            className="flex-1 bg-white p-5 overflow-y-auto"
            onClick={() => setSelectedItemId(null)}
          >
            {currentItems.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-400 space-y-2">
                <BlueFolderIcon className="w-16 h-14 opacity-30" />
                <span className="text-xs font-medium">This folder is empty</span>
                <span className="text-[11px] text-slate-400">Use the toolbar above to upload or create files</span>
              </div>
            ) : viewMode === 'grid' ? (
              /* Grid View of Large Folders & Files (matching Screenshot 401) */
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-y-6 gap-x-4">
                {currentItems.map((item) => {
                  const isSelected = selectedItemId === item.id;

                  return (
                    <div
                      key={item.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedItemId(item.id);
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        handleItemDoubleClick(item);
                      }}
                      className={`flex flex-col items-center p-2.5 rounded-lg cursor-pointer transition-all text-center select-none group ${
                        isSelected
                          ? 'bg-[#E3F2FD] ring-2 ring-[#1976D2] shadow-sm'
                          : 'hover:bg-slate-100/80'
                      }`}
                    >
                      {/* Icon */}
                      <div className="flex items-center justify-center h-16 w-16 mb-1.5 flex-shrink-0">
                        {item.type === 'folder' ? (
                          <BlueFolderIcon className="w-16 h-14 drop-shadow-sm group-hover:scale-105 transition-transform" />
                        ) : (
                          <DocumentFileIcon ext={item.fileType || 'txt'} className="w-14 h-16 group-hover:scale-105 transition-transform" />
                        )}
                      </div>

                      {/* Name Label underneath */}
                      <span 
                        className={`text-xs text-slate-800 break-words leading-tight max-w-[110px] line-clamp-2 px-1 rounded ${
                          isSelected ? 'font-semibold text-[#0D47A1]' : ''
                        }`}
                        title={item.name}
                      >
                        {item.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* List / Table View */
              <div className="overflow-x-auto text-xs">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">Name</th>
                      <th className="py-2.5 px-3">Kind</th>
                      <th className="py-2.5 px-3">Size</th>
                      <th className="py-2.5 px-3">Modified</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {currentItems.map((item) => {
                      const isSelected = selectedItemId === item.id;
                      return (
                        <tr
                          key={item.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedItemId(item.id);
                          }}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            handleItemDoubleClick(item);
                          }}
                          className={`cursor-pointer ${
                            isSelected ? 'bg-blue-50 text-blue-900 font-medium' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-2.5 px-3 flex items-center space-x-2">
                            {item.type === 'folder' ? (
                              <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-[#1976D2] flex-shrink-0">
                                <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                              </svg>
                            ) : (
                              <FileText className="w-4 h-4 text-slate-500 flex-shrink-0" />
                            )}
                            <span className="truncate max-w-xs">{item.name}</span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-500">
                            {item.type === 'folder' ? 'Folder' : (item.fileType?.toUpperCase() || 'Document')}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                            {item.sizeBytes ? `${(item.sizeBytes / 1024).toFixed(1)} KB` : '—'}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                            {item.lastModified || '2026-09-19'}
                          </td>
                          <td className="py-2.5 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end space-x-1.5">
                              <button
                                title="View / Preview"
                                onClick={() => {
                                  setPreviewItem(item);
                                  setShowPreviewModal(true);
                                }}
                                className="p-1 hover:bg-slate-200 text-slate-600 rounded"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Status Bar matching elFinder */}
        <div className="bg-slate-100 border-t border-slate-200 px-4 py-1.5 text-[11px] text-slate-600 flex items-center justify-between font-mono select-none">
          <div className="flex items-center space-x-3">
            <span>
              {currentItems.length} items ({currentItems.filter(i => i.type === 'file').length} files, {currentItems.filter(i => i.type === 'folder').length} folders)
            </span>
            {selectedItem && (
              <span className="text-[#1976D2] font-semibold">
                Selected: {selectedItem.name} {selectedItem.sizeBytes ? `(${(selectedItem.sizeBytes / 1024).toFixed(1)} KB)` : ''}
              </span>
            )}
          </div>

          <div className="flex items-center space-x-4 text-slate-500">
            <span>S3 Vault: AES-256-KMS Encrypted</span>
            <span>Free space: 47.8 GB</span>
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      {showPreviewModal && previewItem && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-[#1976D2] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <FileText className="w-5 h-5" />
                <h3 className="font-bold text-sm truncate">{previewItem.name}</h3>
              </div>
              <button onClick={() => setShowPreviewModal(false)} className="p-1 hover:bg-white/20 rounded">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                <div>
                  <div className="text-slate-400 font-semibold uppercase text-[10px]">Location</div>
                  <div className="text-slate-800 font-mono truncate">{previewItem.parentPath}</div>
                </div>
                <div>
                  <div className="text-slate-400 font-semibold uppercase text-[10px]">Size</div>
                  <div className="text-slate-800 font-mono">
                    {previewItem.sizeBytes ? `${(previewItem.sizeBytes / 1024).toFixed(1)} KB` : 'Folder'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 font-semibold uppercase text-[10px]">Modified</div>
                  <div className="text-slate-800 font-mono">{previewItem.lastModified || '2026-09-19'}</div>
                </div>
                <div>
                  <div className="text-slate-400 font-semibold uppercase text-[10px]">Security</div>
                  <div className="text-emerald-600 font-semibold">S3 Privileged</div>
                </div>
              </div>

              {previewItem.type === 'file' ? (
                <div className="bg-slate-900 text-slate-100 p-4 rounded-xl font-mono text-xs leading-relaxed max-h-72 overflow-y-auto whitespace-pre-wrap">
                  {previewItem.content || `[Binary or Encrypted Document: ${previewItem.name} - AES-256 Storage Engine]`}
                </div>
              ) : (
                <div className="p-8 text-center text-slate-500 text-xs">
                  This is a directory container: {previewItem.name}
                </div>
              )}

              {previewItem.type === 'file' && (
                <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                  <div className="text-xs text-slate-500 font-mono">
                    Encoding: UTF-8 | MIME: {previewItem.fileType || 'plain/text'}
                  </div>

                  <button
                    onClick={() => {
                      const blob = new Blob([previewItem.content || 'Content'], { type: 'text/plain;charset=utf-8' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = previewItem.name;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="px-4 py-2 bg-[#1976D2] hover:bg-[#1565C0] text-white font-semibold text-xs rounded-lg flex items-center space-x-1.5 shadow"
                  >
                    <Download className="w-3.5 h-3.5 text-white" />
                    <span>Download File</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* New Folder Modal */}
      {showNewFolderModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center space-x-2 text-slate-800 font-bold text-sm">
              <FolderPlus className="w-4 h-4 text-[#1976D2]" />
              <span>Create New Folder</span>
            </div>

            <form onSubmit={handleCreateFolder} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Folder Name</label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="e.g., litigation_exhibits"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-[#1976D2]"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewFolderModal(false)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#1976D2] hover:bg-[#1565C0] text-white text-xs font-bold rounded-lg shadow"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload File Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center space-x-2 text-slate-800 font-bold text-sm">
              <Upload className="w-4 h-4 text-[#1976D2]" />
              <span>Upload Document to {currentPath.replace(/^filemanager/, 'root')}</span>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Document Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Notice_of_Appearance_Defense"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-[#1976D2]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">File Format</label>
                <select
                  value={uploadFileType}
                  onChange={(e) => setUploadFileType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-[#1976D2]"
                >
                  <option value="docx">Microsoft Word (.docx)</option>
                  <option value="pdf">Adobe Acrobat PDF (.pdf)</option>
                  <option value="txt">Plain Text Document (.txt)</option>
                  <option value="xlsx">Excel Spreadsheet (.xlsx)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Content / Document Body (Optional)</label>
                <textarea
                  rows={4}
                  placeholder="Paste legal text here for indexing and AI co-counsel review..."
                  value={uploadContent}
                  onChange={(e) => setUploadContent(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:border-[#1976D2]"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#1976D2] hover:bg-[#1565C0] text-white text-xs font-bold rounded-lg shadow"
                >
                  Upload to Vault
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rename Modal */}
      {showRenameModal && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center space-x-2 text-slate-800 font-bold text-sm">
              <Edit3 className="w-4 h-4 text-[#1976D2]" />
              <span>Rename Item</span>
            </div>

            <form onSubmit={handleRenameSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">New Name</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-[#1976D2]"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRenameModal(false)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#1976D2] hover:bg-[#1565C0] text-white text-xs font-bold rounded-lg shadow"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Item Properties / Info Modal */}
      {showInfoModal && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div className="flex items-center space-x-2 text-slate-800 font-bold text-sm">
                <Info className="w-4 h-4 text-[#1976D2]" />
                <span>Properties: {selectedItem.name}</span>
              </div>
              <button onClick={() => setShowInfoModal(false)} className="p-1 hover:bg-slate-100 rounded">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-700">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Type:</span>
                <span className="font-semibold">{selectedItem.type === 'folder' ? 'Directory Folder' : 'Document File'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Path:</span>
                <span className="font-mono">{selectedItem.parentPath}/{selectedItem.name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Size:</span>
                <span className="font-mono">{selectedItem.sizeBytes ? `${(selectedItem.sizeBytes / 1024).toFixed(1)} KB` : '4.0 KB'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Encryption:</span>
                <span className="text-emerald-600 font-semibold">AWS S3-KMS AES-256</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Permissions:</span>
                <span className="font-mono">0755 (Privileged Legal Access)</span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowInfoModal(false)}
                className="px-4 py-1.5 bg-[#1976D2] text-white text-xs font-semibold rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
