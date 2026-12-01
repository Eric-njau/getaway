import React, { useState, useMemo, useRef, useEffect } from 'react';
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
  List,
  Grid,
  Info,
  Search,
  X,
  ChevronRight,
  ChevronDown,
  HardDrive,
  FileText,
  Image as ImageIcon,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Cloud,
} from 'lucide-react';
import { SmartDocFile, Tenant, Matter, User } from '../../types';

interface FileManagerViewProps {
  tenant: Tenant;
  currentUser: User;
  matters: Matter[];
  files: SmartDocFile[];
  isCloudMode?: boolean;
  onUploadFile: (newFile: SmartDocFile) => void | Promise<void>;
  onUpdateFile: (updatedFile: SmartDocFile, extraUpdates?: SmartDocFile[]) => void | Promise<void>;
  onDeleteFiles: (fileIds: string[], label?: string) => void | Promise<void>;
  onResolveFileContent?: (file: SmartDocFile) => Promise<SmartDocFile>;
  onNotify?: (msg: string) => void;
}

interface VirtualItem {
  id: string;
  name: string;
  type: 'folder' | 'file';
  parentPath: string;
  sizeBytes?: number;
  lastModified?: string;
  fileType?: string;
  content?: string;
  dataUrl?: string;
  mimeType?: string;
  smartDocFile: SmartDocFile;
}

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB per file (automatically chunked across Firestore)

const BlueFolderIcon: React.FC<{ className?: string }> = ({ className = 'w-16 h-14' }) => (
  <svg viewBox="0 0 72 58" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <path
      d="M4 8C4 5.79086 5.79086 4 8 4H26.5C28.2 4 29.8 4.9 30.7 6.3L34 11H64C66.2091 11 68 12.7909 68 15V50C68 52.2091 66.2091 54 64 54H8C5.79086 54 4 52.2091 4 50V8Z"
      fill="#1565C0"
    />
    <path
      d="M4 17C4 14.7909 5.79086 13 8 13H64C66.2091 13 68 14.7909 68 17V50C68 52.2091 66.2091 54 64 54H8C5.79086 54 4 52.2091 4 50V17Z"
      fill="#1976D2"
    />
    <path d="M5 14H67V16.5H5V14Z" fill="#42A5F5" opacity="0.6" />
  </svg>
);

const DocumentFileIcon: React.FC<{ ext?: string; className?: string }> = ({
  ext = 'txt',
  className = 'w-14 h-16',
}) => {
  const lower = ext.toLowerCase();
  const isPdf = lower === 'pdf';
  const isDocx = lower === 'docx' || lower === 'doc';
  const isXlsx = lower === 'xlsx' || lower === 'xls' || lower === 'csv';
  const isImage = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(lower);

  return (
    <div className={`relative flex flex-col items-center justify-center ${className}`}>
      <svg
        viewBox="0 0 54 68"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-sm"
      >
        <path
          d="M4 4C4 1.79086 5.79086 0 8 0H38L52 14V64C52 66.2091 50.2091 68 48 68H8C5.79086 68 4 66.2091 4 64V4Z"
          fill="#FFFFFF"
          stroke="#94A3B8"
          strokeWidth="1.5"
        />
        <path d="M38 0V14H52" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
        <line x1="10" y1="24" x2="42" y2="24" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
        <line x1="10" y1="32" x2="42" y2="32" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
        <line x1="10" y1="40" x2="34" y2="40" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
        <line x1="10" y1="48" x2="38" y2="48" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span
        className={`absolute bottom-1.5 text-[8px] font-mono font-bold text-white px-1.5 py-0.2 rounded shadow ${
          isPdf
            ? 'bg-rose-500'
            : isDocx
            ? 'bg-blue-600'
            : isXlsx
            ? 'bg-emerald-600'
            : isImage
            ? 'bg-purple-600'
            : 'bg-[#1976D2]'
        } uppercase`}
      >
        {ext.slice(0, 5)}
      </span>
    </div>
  );
};

function makeRecordId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

function getFileExtension(name: string): string {
  const idx = name.lastIndexOf('.');
  if (idx <= 0 || idx === name.length - 1) return 'txt';
  return name.slice(idx + 1).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || 'txt';
}

function isTextReadableFile(file: File, ext: string): boolean {
  if (file.type.startsWith('text/') || file.type === 'image/svg+xml') return true;
  return ['txt', 'md', 'csv', 'json', 'xml', 'html', 'htm', 'svg', 'log', 'rtf'].includes(ext);
}

const SAFE_RASTER_DATA_URL_RE = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_PDF_DATA_URL_RE = /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/i;

function sanitizeDownloadFilename(rawName: string): string {
  const cleaned = rawName.replace(/[/\\?%*:|"<>]/g, '_').replace(/^\.+/, '').trim();
  return cleaned.slice(0, 120) || 'document';
}

function dataUrlToSafeBlob(dataUrl: string, fallbackMime = 'application/octet-stream'): Blob | null {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx <= 5 || !dataUrl.startsWith('data:')) return null;
  const header = dataUrl.slice(5, commaIdx);
  const body = dataUrl.slice(commaIdx + 1);
  const rawMime = (header.split(';')[0] || fallbackMime).toLowerCase();
  const isBase64 = /;base64$/i.test(header);

  // Never serve active web documents (HTML/SVG/XML/JS) with active MIME types
  const safeMime =
    rawMime.includes('svg') || rawMime.includes('html') || rawMime.includes('javascript')
      ? 'application/octet-stream'
      : rawMime || fallbackMime;

  try {
    if (isBase64) {
      const binaryStr = window.atob(body);
      const bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i += 1) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
      return new Blob([bytes], { type: safeMime });
    }
    return new Blob([decodeURIComponent(body)], { type: safeMime });
  } catch {
    return null;
  }
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const FileManagerView: React.FC<FileManagerViewProps> = ({
  tenant,
  currentUser,
  matters,
  files,
  isCloudMode = false,
  onUploadFile,
  onUpdateFile,
  onDeleteFiles,
  onResolveFileContent,
  onNotify,
}) => {
  const [currentPath, setCurrentPath] = useState<string>('filemanager');
  const [history, setHistory] = useState<string[]>(['filemanager']);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [clipboardItem, setClipboardItem] = useState<VirtualItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  useEffect(() => {
    setCurrentPath('filemanager');
    setHistory(['filemanager']);
    setHistoryIndex(0);
    setSelectedItemId(null);
    setClipboardItem(null);
    setSearchQuery('');
  }, [tenant.id]);

  // Modals
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const [showNewFileModal, setShowNewFileModal] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [newFileFormat, setNewFileFormat] = useState<'docx' | 'pdf' | 'txt' | 'xlsx'>('txt');
  const [newFileContent, setNewFileContent] = useState('');
  const [selectedMatterId, setSelectedMatterId] = useState<string>('');

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewItem, setPreviewItem] = useState<VirtualItem | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [downloadingItemId, setDownloadingItemId] = useState<string | null>(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    if (
      !showPreviewModal ||
      !previewItem?.dataUrl ||
      previewItem.mimeType !== 'application/pdf' ||
      !SAFE_PDF_DATA_URL_RE.test(previewItem.dataUrl)
    ) {
      setPdfBlobUrl(null);
      return;
    }
    const blob = dataUrlToSafeBlob(previewItem.dataUrl, 'application/pdf');
    if (!blob) {
      setPdfBlobUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(blob);
    setPdfBlobUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [showPreviewModal, previewItem]);

  const [showRenameModal, setShowRenameModal] = useState(false);
  const [renameValue, setRenameValue] = useState('');

  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Map persisted tenant SmartDocFiles (files & folders) to VirtualItems
  const allVirtualItems: VirtualItem[] = useMemo(() => {
    return files.map((f) => ({
      id: f.id,
      name: f.fileName || f.title,
      type: f.itemType === 'folder' || f.fileType === 'folder' ? 'folder' : 'file',
      parentPath: f.folderPath || 'filemanager',
      sizeBytes: f.sizeBytes,
      lastModified: f.lastModified,
      fileType: f.fileType,
      content: f.content,
      dataUrl: f.dataUrl,
      mimeType: f.mimeType,
      smartDocFile: f,
    }));
  }, [files]);

  const currentItems = useMemo(() => {
    let list = allVirtualItems.filter((item) => item.parentPath === currentPath);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = allVirtualItems.filter((item) => item.name.toLowerCase().includes(q));
    }
    return [...list].sort((a, b) => {
      if (a.type === b.type) return a.name.localeCompare(b.name);
      return a.type === 'folder' ? -1 : 1;
    });
  }, [allVirtualItems, currentPath, searchQuery]);

  const rootFolders = useMemo(() => {
    return allVirtualItems
      .filter((item) => item.type === 'folder' && item.parentPath === 'filemanager')
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [allVirtualItems]);

  const selectedItem = useMemo(() => {
    return allVirtualItems.find((i) => i.id === selectedItemId) || null;
  }, [allVirtualItems, selectedItemId]);

  const totalStorageBytes = useMemo(() => {
    return allVirtualItems.reduce(
      (sum, item) => sum + (item.type === 'file' ? item.sizeBytes || 0 : 0),
      0
    );
  }, [allVirtualItems]);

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
    navigateTo(segments.join('/') || 'filemanager');
  };

  const resolveVirtualItem = async (item: VirtualItem): Promise<VirtualItem> => {
    if (item.type !== 'file' || !item.smartDocFile.isChunked || !onResolveFileContent) {
      return item;
    }
    const needsDataUrl = item.smartDocFile.chunkTarget !== 'content' && !item.dataUrl;
    const needsContent =
      item.smartDocFile.chunkTarget === 'content' &&
      (!item.content || item.content.startsWith('[Cloud Chunked Document:'));
    if (!needsDataUrl && !needsContent) {
      return item;
    }
    const resolvedDoc = await onResolveFileContent(item.smartDocFile);
    return {
      ...item,
      content: resolvedDoc.content,
      dataUrl: resolvedDoc.dataUrl,
      smartDocFile: resolvedDoc,
    };
  };

  const openPreviewModal = async (item: VirtualItem) => {
    setPreviewItem(item);
    setPreviewError(null);
    setShowPreviewModal(true);

    if (item.type === 'file' && item.smartDocFile.isChunked && onResolveFileContent) {
      setIsLoadingPreview(true);
      try {
        const resolved = await resolveVirtualItem(item);
        setPreviewItem(resolved);
      } catch (err) {
        setPreviewError(
          err instanceof Error ? err.message : 'Unable to load cloud document segments.'
        );
      } finally {
        setIsLoadingPreview(false);
      }
    }
  };

  const handleItemDoubleClick = (item: VirtualItem) => {
    if (item.type === 'folder') {
      navigateTo(`${item.parentPath}/${item.name}`);
    } else {
      void openPreviewModal(item);
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanFolder = newFolderName
      .trim()
      .replace(/[\\/]+/g, '-')
      .slice(0, 80);
    if (!cleanFolder) return;

    const alreadyExists = allVirtualItems.some(
      (item) =>
        item.type === 'folder' &&
        item.parentPath === currentPath &&
        item.name.toLowerCase() === cleanFolder.toLowerCase()
    );
    if (alreadyExists) {
      onNotify?.(`Folder "${cleanFolder}" already exists here.`);
      return;
    }

    const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const folderDoc: SmartDocFile = {
      id: makeRecordId('fld'),
      tenantId: tenant.id,
      title: cleanFolder,
      fileName: cleanFolder,
      matterId: 'general',
      matterNumber: 'VAULT',
      clientName: tenant.firmName,
      category: 'Internal Memos',
      fileType: 'folder',
      itemType: 'folder',
      folderPath: currentPath,
      sizeBytes: 0,
      currentVersion: 'v1.0',
      lastModified: nowStr,
      author: currentUser.name,
      accessLevel: 'Privileged',
      s3Key: `${tenant.settings.s3VaultPrefix}${currentPath}/${cleanFolder}/`,
      sha256Hash: 'folder',
      tags: ['Folder'],
      content: '',
    };

    try {
      await onUploadFile(folderDoc);
      setNewFolderName('');
      setShowNewFolderModal(false);
      setSelectedItemId(folderDoc.id);
    } catch {
      // Error toast is already surfaced by parent cloud handler
    }
  };

  const processLocalFiles = async (incomingFiles: File[], matterIdChoice?: string) => {
    if (incomingFiles.length === 0) return;
    setUploadError(null);
    setIsUploading(true);

    const linkedMatter = matterIdChoice
      ? matters.find((m) => m.id === matterIdChoice) || null
      : null;
    const errors: string[] = [];

    try {
      for (const file of incomingFiles) {
        if (file.size > MAX_UPLOAD_BYTES) {
          errors.push(
            `"${file.name}" (${formatBytes(file.size)}) exceeds the 10 MB per-file vault limit.`
          );
          continue;
        }

        const ext = getFileExtension(file.name);
        const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);
        let textContent = '';
        let dataUrl: string | undefined;

        if (isTextReadableFile(file, ext)) {
          textContent = await file.text();
        } else {
          dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
            reader.readAsDataURL(file);
          });
          textContent = `[Binary File: ${file.name} (${file.type || ext.toUpperCase()}, ${formatBytes(file.size)})]`;
        }

        const newDoc: SmartDocFile = {
          id: makeRecordId('doc'),
          tenantId: tenant.id,
          title: file.name.replace(/\.[^/.]+$/, ''),
          fileName: file.name,
          matterId: linkedMatter?.id || 'general',
          matterNumber: linkedMatter?.matterNumber || 'GENERAL',
          clientName: linkedMatter?.clientName || tenant.firmName,
          category: 'Contracts & Agreements',
          fileType: ext,
          itemType: 'file',
          folderPath: currentPath,
          mimeType: file.type || 'application/octet-stream',
          dataUrl,
          sizeBytes: file.size,
          currentVersion: 'v1.0',
          lastModified: nowStr,
          author: currentUser.name,
          accessLevel: 'Privileged',
          s3Key: `${tenant.settings.s3VaultPrefix}${currentPath}/${file.name}`,
          sha256Hash: `${file.size}_${Date.now().toString(16)}`,
          tags: ['Uploaded'],
          content: textContent,
        };

        await onUploadFile(newDoc);
        setSelectedItemId(newDoc.id);
      }

      if (errors.length > 0) {
        const msg = errors.join(' ');
        setUploadError(msg);
        if (!showUploadModal) {
          onNotify?.(msg);
        }
      } else {
        setQueuedFiles([]);
        setShowUploadModal(false);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to upload selected files.';
      setUploadError(msg);
      if (!showUploadModal) {
        onNotify?.(msg);
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleUploadFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (queuedFiles.length === 0) {
      setUploadError('Choose at least one file from your device first.');
      return;
    }
    await processLocalFiles(queuedFiles, selectedMatterId);
  };

  const handleCreateTextFileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFileName.trim()) return;

    const baseName = newFileName.trim().replace(/\s+/g, '_');
    const finalName = baseName.includes('.') ? baseName : `${baseName}.${newFileFormat}`;
    const ext = getFileExtension(finalName);
    const linkedMatter = selectedMatterId
      ? matters.find((m) => m.id === selectedMatterId) || null
      : null;
    const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);

    const newSmartDoc: SmartDocFile = {
      id: makeRecordId('doc'),
      tenantId: tenant.id,
      title: newFileName.trim(),
      fileName: finalName,
      matterId: linkedMatter?.id || 'general',
      matterNumber: linkedMatter?.matterNumber || 'GENERAL',
      clientName: linkedMatter?.clientName || tenant.firmName,
      category: 'Internal Memos',
      fileType: ext,
      itemType: 'file',
      folderPath: currentPath,
      mimeType: 'text/plain;charset=utf-8',
      sizeBytes: Math.max(12, new Blob([newFileContent]).size),
      currentVersion: 'v1.0',
      lastModified: nowStr,
      author: currentUser.name,
      accessLevel: 'Privileged',
      s3Key: `${tenant.settings.s3VaultPrefix}${currentPath}/${finalName}`,
      sha256Hash: `txt_${Date.now().toString(16)}`,
      tags: ['Created'],
      content: newFileContent || '',
    };

    try {
      await onUploadFile(newSmartDoc);
      setNewFileName('');
      setNewFileContent('');
      setShowNewFileModal(false);
      setSelectedItemId(newSmartDoc.id);
    } catch {
      // Error toast is surfaced by parent handler
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedItem) return;

    try {
      if (selectedItem.type === 'folder') {
        const folderFullPath = `${selectedItem.parentPath}/${selectedItem.name}`;
        const childIds = allVirtualItems
          .filter(
            (item) =>
              item.parentPath === folderFullPath ||
              item.parentPath.startsWith(`${folderFullPath}/`)
          )
          .map((item) => item.id);
        await onDeleteFiles([selectedItem.id, ...childIds], selectedItem.name);
      } else {
        await onDeleteFiles([selectedItem.id], selectedItem.name);
      }

      setSelectedItemId(null);
      setShowDeleteConfirmModal(false);
    } catch {
      // Error toast is surfaced by parent handler
    }
  };

  const handleDownloadItem = async (item: VirtualItem) => {
    if (item.type === 'folder') {
      onNotify?.(`Open folder "${item.name}" to download individual files.`);
      return;
    }

    setDownloadingItemId(item.id);
    try {
      const resolvedItem = await resolveVirtualItem(item);
      const safeFileName = sanitizeDownloadFilename(resolvedItem.name);
      const a = document.createElement('a');
      if (resolvedItem.dataUrl) {
        const safeBlob = dataUrlToSafeBlob(
          resolvedItem.dataUrl,
          resolvedItem.mimeType || 'application/octet-stream'
        );
        if (!safeBlob) {
          onNotify?.('Unable to download this file safely.');
          return;
        }
        const blobUrl = URL.createObjectURL(safeBlob);
        a.href = blobUrl;
        a.download = safeFileName;
        a.rel = 'noopener noreferrer';
        a.click();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
        return;
      }

      const safeTextMime =
        resolvedItem.mimeType &&
        !resolvedItem.mimeType.includes('html') &&
        !resolvedItem.mimeType.includes('svg')
          ? resolvedItem.mimeType
          : 'text/plain;charset=utf-8';
      const blob = new Blob([resolvedItem.content || ''], { type: safeTextMime });
      const url = URL.createObjectURL(blob);
      a.href = url;
      a.download = safeFileName;
      a.rel = 'noopener noreferrer';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : `Failed to download "${item.name}" from Cloud Vault.`
      );
    } finally {
      setDownloadingItemId(null);
    }
  };

  const handlePasteClipboardItem = async () => {
    if (!clipboardItem) {
      onNotify?.('Select a file and click Copy first.');
      return;
    }
    if (clipboardItem.type === 'folder') {
      onNotify?.('Copy/paste is supported for files.');
      return;
    }
    try {
      const resolvedSource = await resolveVirtualItem(clipboardItem);
      const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);
      const copyName =
        resolvedSource.parentPath === currentPath
          ? `copy_${resolvedSource.name}`
          : resolvedSource.name;
      const copied: SmartDocFile = {
        ...resolvedSource.smartDocFile,
        id: makeRecordId('doc'),
        fileName: copyName,
        folderPath: currentPath,
        lastModified: nowStr,
        isChunked: false,
        chunkCount: undefined,
        chunkIds: undefined,
        chunkTarget: undefined,
      };
      await onUploadFile(copied);
      setSelectedItemId(copied.id);
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Failed to paste file copy.');
    }
  };

  const handleDuplicateSelected = async () => {
    if (!selectedItem || selectedItem.type === 'folder') return;
    try {
      const resolvedSource = await resolveVirtualItem(selectedItem);
      const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);
      const dup: SmartDocFile = {
        ...resolvedSource.smartDocFile,
        id: makeRecordId('doc'),
        fileName: `copy_${resolvedSource.name}`,
        folderPath: currentPath,
        lastModified: nowStr,
        isChunked: false,
        chunkCount: undefined,
        chunkIds: undefined,
        chunkTarget: undefined,
      };
      await onUploadFile(dup);
      setSelectedItemId(dup.id);
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Failed to duplicate file.');
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !renameValue.trim()) return;
    const nextName = renameValue.trim().replace(/[\\/]+/g, '-');
    const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);

    const updatedMain: SmartDocFile = {
      ...selectedItem.smartDocFile,
      fileName: nextName,
      title: nextName.replace(/\.[^/.]+$/, ''),
      lastModified: nowStr,
    };

    try {
      if (selectedItem.type === 'folder') {
        const oldPrefix = `${selectedItem.parentPath}/${selectedItem.name}`;
        const newPrefix = `${selectedItem.parentPath}/${nextName}`;
        const childUpdates: SmartDocFile[] = allVirtualItems
          .filter(
            (item) =>
              item.parentPath === oldPrefix || item.parentPath.startsWith(`${oldPrefix}/`)
          )
          .map((item) => ({
            ...item.smartDocFile,
            folderPath: newPrefix + item.parentPath.slice(oldPrefix.length),
            lastModified: nowStr,
          }));
        await onUpdateFile(updatedMain, childUpdates);
      } else {
        await onUpdateFile(updatedMain);
      }

      setShowRenameModal(false);
    } catch {
      // Error toast is surfaced by parent handler
    }
  };

  const handleDropOnCanvas = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const dropped = Array.from(e.dataTransfer.files || []);
    if (dropped.length > 0) {
      void processLocalFiles(dropped);
    }
  };

  const pathSegments = currentPath.split('/');

  return (
    <div className="space-y-4">
      {/* Hidden native multi-file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          const picked = Array.from(e.target.files || []);
          if (picked.length > 0) {
            setQueuedFiles(picked);
            setUploadError(null);
            setShowUploadModal(true);
          }
          e.target.value = '';
        }}
      />

      {/* Header with clickable Breadcrumbs */}
      <div className="bg-white rounded-t-xl border border-slate-200 border-b-0 px-4 py-3 flex flex-wrap items-center justify-between gap-2 shadow-sm">
        <div className="flex items-center flex-wrap gap-1.5 text-xs">
          <span className="text-sm font-bold text-slate-800 tracking-tight mr-2">
            File Manager
          </span>
          {pathSegments.map((seg, idx) => {
            const targetPath = pathSegments.slice(0, idx + 1).join('/');
            const label = idx === 0 ? 'root' : seg;
            return (
              <React.Fragment key={targetPath}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                <button
                  type="button"
                  onClick={() => navigateTo(targetPath)}
                  className={`font-mono px-1.5 py-0.5 rounded transition-colors ${
                    idx === pathSegments.length - 1
                      ? 'text-[#1976D2] font-semibold bg-blue-50'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        <div className="flex items-center space-x-2 text-xs text-slate-500">
          {isCloudMode ? (
            <span className="font-mono text-[11px] bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded border border-emerald-200 flex items-center space-x-1">
              <Cloud className="w-3 h-3" />
              <span>Cloud Sync Active</span>
            </span>
          ) : (
            <span className="font-mono text-[11px] bg-amber-50 text-amber-700 px-2.5 py-0.5 rounded border border-amber-200">
              Local Session
            </span>
          )}
          <span className="font-mono text-[11px] bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
            {currentItems.length} {currentItems.length === 1 ? 'item' : 'items'}
          </span>
        </div>
      </div>

      {/* Main File Manager Frame */}
      <div className="bg-white border border-slate-300 rounded-b-xl shadow-md overflow-hidden flex flex-col min-h-[600px]">
        {/* Toolbar Ribbon */}
        <div className="bg-[#1976D2] text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-inner select-none">
          <div className="flex items-center space-x-1 sm:space-x-1.5 flex-wrap">
            <button
              onClick={handleBack}
              disabled={historyIndex === 0}
              title="Back"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-white" />
            </button>
            <button
              onClick={handleForward}
              disabled={historyIndex >= history.length - 1}
              title="Forward"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <ArrowRight className="w-4 h-4 text-white" />
            </button>
            <button
              onClick={handleUp}
              disabled={currentPath === 'filemanager'}
              title="Up directory"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <ArrowUp className="w-4 h-4 text-white" />
            </button>

            <span className="w-px h-5 bg-white/30 mx-0.5" />

            <button
              onClick={() => setShowNewFolderModal(true)}
              title="New folder"
              className="p-1.5 rounded hover:bg-white/20 transition-colors flex items-center space-x-1 text-xs font-medium"
            >
              <FolderPlus className="w-4 h-4 text-white" />
              <span className="hidden sm:inline">Folder</span>
            </button>

            <button
              onClick={() => setShowNewFileModal(true)}
              title="Create text/note file"
              className="p-1.5 rounded hover:bg-white/20 transition-colors flex items-center space-x-1 text-xs font-medium"
            >
              <FilePlus className="w-4 h-4 text-white" />
              <span className="hidden sm:inline">New File</span>
            </button>

            <button
              onClick={() => {
                setQueuedFiles([]);
                setUploadError(null);
                setShowUploadModal(true);
              }}
              title="Upload files from device"
              className="px-2.5 py-1 rounded bg-white text-[#1565C0] hover:bg-blue-50 transition-colors flex items-center space-x-1.5 text-xs font-bold shadow-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Files</span>
            </button>

            <span className="w-px h-5 bg-white/30 mx-0.5" />

            <button
              onClick={() => selectedItem && void handleDownloadItem(selectedItem)}
              disabled={
                !selectedItem ||
                selectedItem.type === 'folder' ||
                downloadingItemId === selectedItem?.id
              }
              title="Download selected"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              {downloadingItemId === selectedItem?.id ? (
                <Loader2 className="w-4 h-4 text-white animate-spin" />
              ) : (
                <Download className="w-4 h-4 text-white" />
              )}
            </button>

            <button
              onClick={() => {
                if (selectedItem) {
                  void openPreviewModal(selectedItem);
                }
              }}
              disabled={!selectedItem}
              title="Preview / View"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <Eye className="w-4 h-4 text-white" />
            </button>

            <button
              onClick={() => {
                if (selectedItem && selectedItem.type === 'file') {
                  setClipboardItem(selectedItem);
                  onNotify?.(`Copied "${selectedItem.name}" to File Manager clipboard.`);
                }
              }}
              disabled={!selectedItem || selectedItem.type === 'folder'}
              title="Copy"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <Copy className="w-4 h-4 text-white" />
            </button>

            <button
              title={clipboardItem ? `Paste "${clipboardItem.name}"` : 'Paste'}
              onClick={() => void handlePasteClipboardItem()}
              disabled={!clipboardItem}
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <Clipboard className="w-4 h-4 text-white" />
            </button>

            <button
              onClick={() => selectedItem && setShowDeleteConfirmModal(true)}
              disabled={!selectedItem}
              title="Delete"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <Trash2 className="w-4 h-4 text-white" />
            </button>

            <button
              onClick={() => void handleDuplicateSelected()}
              disabled={!selectedItem || selectedItem.type === 'folder'}
              title="Duplicate"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <CopyPlus className="w-4 h-4 text-white" />
            </button>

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

            <span className="w-px h-5 bg-white/30 mx-0.5" />

            <button
              onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              title={viewMode === 'grid' ? 'Switch to List View' : 'Switch to Grid View'}
              className="p-1.5 rounded hover:bg-white/20 transition-colors"
            >
              {viewMode === 'grid' ? (
                <List className="w-4 h-4 text-white" />
              ) : (
                <Grid className="w-4 h-4 text-white" />
              )}
            </button>

            <button
              onClick={() => selectedItem && setShowInfoModal(true)}
              disabled={!selectedItem}
              title="Properties"
              className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              <Info className="w-4 h-4 text-white" />
            </button>
          </div>

          <div className="flex items-center space-x-1 bg-white/10 hover:bg-white/20 focus-within:bg-white focus-within:text-slate-900 rounded px-2 py-1 transition-colors text-white">
            <Search className="w-3.5 h-3.5 opacity-80" />
            <input
              type="text"
              placeholder="Search files..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent text-xs placeholder-white/70 focus:placeholder-slate-400 focus:text-slate-900 focus:outline-none w-28 sm:w-40 transition-all"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="p-0.5 hover:opacity-80">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Split View Container */}
        <div className="flex-1 flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-slate-200 min-h-[500px]">
          {/* Left Folder Tree Pane */}
          <div className="w-full md:w-64 bg-[#F8FAFC] p-2 overflow-y-auto select-none flex-shrink-0 text-xs text-slate-700">
            <div
              onClick={() => navigateTo('filemanager')}
              className={`flex items-center space-x-2 px-2.5 py-1.5 rounded cursor-pointer font-semibold ${
                currentPath === 'filemanager'
                  ? 'bg-[#1976D2] text-white'
                  : 'hover:bg-slate-200/80 text-slate-800'
              }`}
            >
              <ChevronDown className="w-3.5 h-3.5 opacity-80 flex-shrink-0" />
              <HardDrive className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{tenant.slug || 'filemanager'}</span>
            </div>

            <div className="pl-5 mt-1 space-y-0.5">
              {rootFolders.length === 0 ? (
                <div className="px-2 py-2 text-[11px] text-slate-400 italic">
                  No folders yet
                </div>
              ) : (
                rootFolders.map((folder) => {
                  const folderPath = `filemanager/${folder.name}`;
                  const isActive =
                    currentPath === folderPath || currentPath.startsWith(`${folderPath}/`);

                  return (
                    <div
                      key={folder.id}
                      onClick={() => navigateTo(folderPath)}
                      className={`flex items-center space-x-2 px-2 py-1.5 rounded cursor-pointer transition-colors group ${
                        currentPath === folderPath
                          ? 'bg-[#1976D2] text-white font-medium'
                          : isActive
                          ? 'bg-blue-50 text-[#1565C0] font-medium'
                          : 'hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      <ChevronRight
                        className={`w-3 h-3 ${
                          currentPath === folderPath ? 'text-white' : 'text-slate-400'
                        }`}
                      />
                      <svg
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className={`w-3.5 h-3.5 flex-shrink-0 ${
                          currentPath === folderPath ? 'text-white' : 'text-[#1976D2]'
                        }`}
                      >
                        <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                      </svg>
                      <span className="truncate">{folder.name}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Main Files Canvas Pane (Supports Drag & Drop Upload) */}
          <div
            className={`flex-1 p-5 overflow-y-auto transition-colors relative ${
              isDraggingOver ? 'bg-blue-50/70 ring-2 ring-inset ring-[#1976D2]' : 'bg-white'
            }`}
            onClick={() => setSelectedItemId(null)}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingOver(true);
            }}
            onDragLeave={() => setIsDraggingOver(false)}
            onDrop={handleDropOnCanvas}
          >
            {currentItems.length === 0 ? (
              <div className="h-full min-h-[380px] flex flex-col items-center justify-center text-center border-2 border-dashed border-slate-200 rounded-2xl p-8 space-y-4">
                <BlueFolderIcon className="w-16 h-14 opacity-40" />
                <div className="space-y-1">
                  <div className="text-sm font-bold text-slate-700">
                    {searchQuery.trim()
                      ? `No files matching "${searchQuery}"`
                      : 'Your File Manager is clean and ready'}
                  </div>
                  <p className="text-xs text-slate-500 max-w-md">
                    Drag and drop files here, upload documents from your computer, or create folders to organize your firm&apos;s records.
                  </p>
                </div>

                {!searchQuery.trim() && (
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                      className="px-4 py-2 bg-[#1976D2] hover:bg-[#1565C0] text-white text-xs font-bold rounded-lg shadow flex items-center space-x-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Choose Files from Computer</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowNewFolderModal(true);
                      }}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 flex items-center space-x-1.5"
                    >
                      <FolderPlus className="w-3.5 h-3.5 text-[#1976D2]" />
                      <span>New Folder</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowNewFileModal(true);
                      }}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 flex items-center space-x-1.5"
                    >
                      <FilePlus className="w-3.5 h-3.5 text-slate-600" />
                      <span>Create Note / Text File</span>
                    </button>
                  </div>
                )}
              </div>
            ) : viewMode === 'grid' ? (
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
                      <div className="flex items-center justify-center h-16 w-16 mb-1.5 flex-shrink-0">
                        {item.type === 'folder' ? (
                          <BlueFolderIcon className="w-16 h-14 drop-shadow-sm group-hover:scale-105 transition-transform" />
                        ) : (
                          <DocumentFileIcon
                            ext={item.fileType || 'txt'}
                            className="w-14 h-16 group-hover:scale-105 transition-transform"
                          />
                        )}
                      </div>

                      <span
                        className={`text-xs text-slate-800 break-words leading-tight max-w-[115px] line-clamp-2 px-1 rounded ${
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
                              <svg
                                viewBox="0 0 20 20"
                                fill="currentColor"
                                className="w-4 h-4 text-[#1976D2] flex-shrink-0"
                              >
                                <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                              </svg>
                            ) : (
                              <FileText className="w-4 h-4 text-slate-500 flex-shrink-0" />
                            )}
                            <span className="truncate max-w-xs">{item.name}</span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-500">
                            {item.type === 'folder'
                              ? 'Folder'
                              : item.fileType?.toUpperCase() || 'Document'}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                            {item.type === 'folder' ? '—' : formatBytes(item.sizeBytes)}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                            {item.lastModified || '—'}
                          </td>
                          <td
                            className="py-2.5 px-3 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-end space-x-1">
                              <button
                                title="Preview / View"
                                onClick={() => void openPreviewModal(item)}
                                className="p-1 hover:bg-slate-200 text-slate-600 rounded"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {item.type === 'file' && (
                                <button
                                  title="Download"
                                  disabled={downloadingItemId === item.id}
                                  onClick={() => void handleDownloadItem(item)}
                                  className="p-1 hover:bg-slate-200 text-slate-600 rounded disabled:opacity-40"
                                >
                                  {downloadingItemId === item.id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Download className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}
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

        {/* Bottom Status Bar */}
        <div className="bg-slate-100 border-t border-slate-200 px-4 py-1.5 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2 font-mono select-none">
          <div className="flex items-center space-x-3">
            <span>
              {currentItems.length} items ({currentItems.filter((i) => i.type === 'file').length}{' '}
              files, {currentItems.filter((i) => i.type === 'folder').length} folders)
            </span>
            {selectedItem && (
              <span className="text-[#1976D2] font-semibold">
                Selected: {selectedItem.name}{' '}
                {selectedItem.type === 'file' && selectedItem.sizeBytes
                  ? `(${formatBytes(selectedItem.sizeBytes)})`
                  : ''}
              </span>
            )}
          </div>

          <div className="flex items-center space-x-4 text-slate-500">
            <span className={isCloudMode ? 'text-emerald-700 font-semibold' : 'text-amber-700'}>
              {isCloudMode ? 'Cross-Device Sync: Active' : 'Local Session'}
            </span>
            <span>Firm Vault: {tenant.firmName}</span>
            <span>Used: {formatBytes(totalStorageBytes)}</span>
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      {showPreviewModal && previewItem && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-[#1976D2] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                {previewItem.mimeType?.startsWith('image/') ? (
                  <ImageIcon className="w-5 h-5" />
                ) : (
                  <FileText className="w-5 h-5" />
                )}
                <h3 className="font-bold text-sm truncate">{previewItem.name}</h3>
              </div>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="p-1 hover:bg-white/20 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                <div>
                  <div className="text-slate-400 font-semibold uppercase text-[10px]">Location</div>
                  <div className="text-slate-800 font-mono truncate">
                    {previewItem.parentPath.replace(/^filemanager/, 'root')}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 font-semibold uppercase text-[10px]">Size</div>
                  <div className="text-slate-800 font-mono">
                    {previewItem.type === 'folder' ? 'Folder' : formatBytes(previewItem.sizeBytes)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 font-semibold uppercase text-[10px]">Modified</div>
                  <div className="text-slate-800 font-mono">{previewItem.lastModified || '—'}</div>
                </div>
                <div>
                  <div className="text-slate-400 font-semibold uppercase text-[10px]">Owner</div>
                  <div className="text-slate-800 font-semibold truncate">
                    {previewItem.smartDocFile.author}
                  </div>
                </div>
              </div>

              {previewItem.type === 'folder' ? (
                <div className="p-8 text-center text-slate-500 text-xs">
                  Directory folder: {previewItem.name}
                </div>
              ) : isLoadingPreview ? (
                <div className="p-10 flex flex-col items-center justify-center space-y-2 text-slate-500 text-xs bg-slate-50 border border-slate-200 rounded-xl">
                  <Loader2 className="w-6 h-6 text-[#1976D2] animate-spin" />
                  <span>Loading file segments from Cloud Vault...</span>
                </div>
              ) : previewError ? (
                <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  <span>{previewError}</span>
                </div>
              ) : previewItem.dataUrl &&
                previewItem.mimeType?.startsWith('image/') &&
                SAFE_RASTER_DATA_URL_RE.test(previewItem.dataUrl) ? (
                <div className="flex justify-center bg-slate-100 rounded-xl p-4 border border-slate-200">
                  <img
                    src={previewItem.dataUrl}
                    alt={previewItem.name}
                    className="max-h-96 object-contain rounded"
                  />
                </div>
              ) : previewItem.dataUrl && previewItem.mimeType === 'application/pdf' && pdfBlobUrl ? (
                <iframe
                  title={previewItem.name}
                  src={pdfBlobUrl}
                  referrerPolicy="no-referrer"
                  className="w-full h-96 rounded-xl border border-slate-200"
                />
              ) : previewItem.dataUrl || previewItem.smartDocFile.isChunked ? (
                <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-center space-y-2 text-xs text-slate-600">
                  <FileText className="w-8 h-8 text-[#1976D2] mx-auto" />
                  <p className="font-semibold text-slate-800">{previewItem.name}</p>
                  <p>Click Download File below to open this document locally.</p>
                </div>
              ) : (
                <div className="bg-slate-900 text-slate-100 p-4 rounded-xl font-mono text-xs leading-relaxed max-h-80 overflow-y-auto whitespace-pre-wrap">
                  {previewItem.content || '(Empty file)'}
                </div>
              )}

              {previewItem.type === 'file' && (
                <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                  <div className="text-xs text-slate-500 font-mono">
                    Format: {previewItem.fileType?.toUpperCase() || 'FILE'}
                  </div>

                  <button
                    disabled={isLoadingPreview || downloadingItemId === previewItem.id}
                    onClick={() => void handleDownloadItem(previewItem)}
                    className="px-4 py-2 bg-[#1976D2] hover:bg-[#1565C0] disabled:opacity-50 text-white font-semibold text-xs rounded-lg flex items-center space-x-1.5 shadow"
                  >
                    {downloadingItemId === previewItem.id ? (
                      <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5 text-white" />
                    )}
                    <span>
                      {downloadingItemId === previewItem.id ? 'Downloading...' : 'Download File'}
                    </span>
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

            <form onSubmit={(e) => void handleCreateFolder(e)} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Folder Name
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="e.g., Client Agreements"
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
                  Create Folder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload Real Files Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-slate-800 font-bold text-sm">
                <Upload className="w-4 h-4 text-[#1976D2]" />
                <span>
                  Upload Files to {currentPath.replace(/^filemanager/, 'root')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleUploadFormSubmit(e)} className="space-y-4">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-[#1976D2] hover:bg-blue-50/40 rounded-xl p-6 text-center cursor-pointer transition-colors space-y-2"
              >
                <Upload className="w-7 h-7 text-[#1976D2] mx-auto" />
                <div className="text-xs font-semibold text-slate-800">
                  Click to select files from your computer
                </div>
                <div className="text-[11px] text-slate-500">
                  PDF, Word, Excel, Images, CSV, or Text (up to 10 MB per file — synced across all devices)
                </div>
              </div>

              {queuedFiles.length > 0 && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5 max-h-36 overflow-y-auto">
                  <div className="text-[11px] font-bold text-slate-600">
                    Selected ({queuedFiles.length})
                  </div>
                  {queuedFiles.map((qf, idx) => (
                    <div
                      key={`${qf.name}-${idx}`}
                      className="flex items-center justify-between text-xs text-slate-700"
                    >
                      <span className="truncate font-medium flex items-center space-x-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                        <span className="truncate">{qf.name}</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 ml-2 flex-shrink-0">
                        {formatBytes(qf.size)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {matters.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Link to Matter (Optional)
                  </label>
                  <select
                    value={selectedMatterId}
                    onChange={(e) => setSelectedMatterId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-[#1976D2]"
                  >
                    <option value="">General Firm Vault</option>
                    {matters.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.matterNumber} — {m.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {uploadError && (
                <div className="flex items-start space-x-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg p-3 text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  <span>{uploadError}</span>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading || queuedFiles.length === 0}
                  className="px-4 py-1.5 bg-[#1976D2] hover:bg-[#1565C0] disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow flex items-center space-x-1.5"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <span>Upload to Vault</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create New Text/Note File Modal */}
      {showNewFileModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center space-x-2 text-slate-800 font-bold text-sm">
              <FilePlus className="w-4 h-4 text-[#1976D2]" />
              <span>Create File in {currentPath.replace(/^filemanager/, 'root')}</span>
            </div>

            <form onSubmit={(e) => void handleCreateTextFileSubmit(e)} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  File Name
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="e.g., Case_Summary_Notes"
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-[#1976D2]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Format</label>
                <select
                  value={newFileFormat}
                  onChange={(e) =>
                    setNewFileFormat(e.target.value as 'docx' | 'pdf' | 'txt' | 'xlsx')
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-[#1976D2]"
                >
                  <option value="txt">Plain Text (.txt)</option>
                  <option value="docx">Word Document (.docx)</option>
                  <option value="pdf">PDF Notes (.pdf)</option>
                  <option value="xlsx">Spreadsheet Notes (.xlsx)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Document Text
                </label>
                <textarea
                  rows={5}
                  placeholder="Write or paste document contents..."
                  value={newFileContent}
                  onChange={(e) => setNewFileContent(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:border-[#1976D2]"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewFileModal(false)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#1976D2] hover:bg-[#1565C0] text-white text-xs font-bold rounded-lg shadow"
                >
                  Save File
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
              <span>Rename {selectedItem.type === 'folder' ? 'Folder' : 'File'}</span>
            </div>

            <form onSubmit={(e) => void handleRenameSubmit(e)} className="space-y-3">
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

      {/* Delete Confirmation Modal */}
      {showDeleteConfirmModal && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center space-x-2 text-rose-700 font-bold text-sm">
              <Trash2 className="w-4 h-4" />
              <span>Delete {selectedItem.type === 'folder' ? 'Folder' : 'File'}?</span>
            </div>
            <p className="text-xs text-slate-600">
              {selectedItem.type === 'folder'
                ? `Delete folder "${selectedItem.name}" and any files inside it from ${tenant.firmName}?`
                : `Permanently delete "${selectedItem.name}" from ${tenant.firmName}?`}
            </p>
            <div className="flex justify-end space-x-2 pt-1">
              <button
                type="button"
                onClick={() => setShowDeleteConfirmModal(false)}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow"
              >
                Delete
              </button>
            </div>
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
                <span className="truncate">Properties: {selectedItem.name}</span>
              </div>
              <button
                onClick={() => setShowInfoModal(false)}
                className="p-1 hover:bg-slate-100 rounded"
              >
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-700">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Type:</span>
                <span className="font-semibold">
                  {selectedItem.type === 'folder' ? 'Directory Folder' : 'Document File'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Path:</span>
                <span className="font-mono truncate max-w-[230px]">
                  {selectedItem.parentPath.replace(/^filemanager/, 'root')}/{selectedItem.name}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Size:</span>
                <span className="font-mono">
                  {selectedItem.type === 'folder' ? '—' : formatBytes(selectedItem.sizeBytes)}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Added By:</span>
                <span className="font-medium">{selectedItem.smartDocFile.author}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Modified:</span>
                <span className="font-mono">{selectedItem.lastModified || '—'}</span>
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
