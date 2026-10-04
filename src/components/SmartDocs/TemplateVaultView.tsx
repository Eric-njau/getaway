import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  FileText, 
  Folder, 
  Upload, 
  Search, 
  Download, 
  Check, 
  X, 
  Clock, 
  Info, 
  ChevronDown, 
  ChevronUp, 
  Edit3, 
  Save, 
  Eye, 
  Copy, 
  ExternalLink,
  Plus,
  Trash2,
  FileCode,
  ShieldCheck,
  CheckCircle2,
  FileCheck
} from 'lucide-react';
import { DocumentTemplate, Tenant, User, SmartDocFile } from '../../types';

interface TemplateVaultViewProps {
  tenant: Tenant;
  currentUser: User;
  templates: DocumentTemplate[];
  onAddTemplate: (newTemplate: DocumentTemplate) => void;
}

export const TemplateVaultView: React.FC<TemplateVaultViewProps> = ({
  tenant,
  currentUser,
  templates,
  onAddTemplate,
}) => {
  // Dropdown open states matching Screenshot (402, 403, 404)
  const [isTemplateDropdownOpen, setIsTemplateDropdownOpen] = useState(false);
  const [isEditedDocDropdownOpen, setIsEditedDocDropdownOpen] = useState(false);

  // Search filter states inside dropdowns
  const [templateSearchQuery, setTemplateSearchQuery] = useState('');
  const [editedDocSearchQuery, setEditedDocSearchQuery] = useState('');

  // Selected values
  const [selectedTemplateName, setSelectedTemplateName] = useState<string>('');
  const [selectedEditedDocName, setSelectedEditedDocName] = useState<string>('');

  // Modals state
  const [showGeneratedDocsModal, setShowGeneratedDocsModal] = useState(false);
  const [showUploadTemplateModal, setShowUploadTemplateModal] = useState(false);
  const [showTooltip, setShowTooltip] = useState<'template' | 'edited' | null>(null);

  // Time and Clock In state
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [clockInTime, setClockInTime] = useState<string | null>(null);
  const [currentDateTime, setCurrentDateTime] = useState<string>('Saturday 19th September - 2026, Time 16:39:54');

  // Active Template editing state
  const [isEditingTemplate, setIsEditingTemplate] = useState(false);
  const [templateEditorContent, setTemplateEditorContent] = useState<string>('');
  const [copiedVariable, setCopiedVariable] = useState<string | null>(null);
  const [saveSuccessNotification, setSaveSuccessNotification] = useState(false);

  // New Template Upload Form state
  const [uploadName, setUploadName] = useState('');
  const [uploadCategory, setUploadCategory] = useState<DocumentTemplate['category']>('Litigation');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadContent, setUploadContent] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');

  const templateDropdownRef = useRef<HTMLDivElement>(null);
  const editedDocDropdownRef = useRef<HTMLDivElement>(null);

  // Live timer update
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      // Format to match screenshot: "Saturday 19th September - 2026, Time 16:39:54"
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      
      const dayName = days[now.getDay()];
      const dayNum = now.getDate();
      const suffix = (dayNum === 1 || dayNum === 21 || dayNum === 31) ? 'st' 
        : (dayNum === 2 || dayNum === 22) ? 'nd' 
        : (dayNum === 3 || dayNum === 23) ? 'rd' : 'th';
      const monthName = months[now.getMonth()];
      const year = now.getFullYear();
      const timeStr = now.toTimeString().split(' ')[0];

      setCurrentDateTime(`${dayName} ${dayNum}${suffix} ${monthName} - ${year}, Time ${timeStr}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (templateDropdownRef.current && !templateDropdownRef.current.contains(event.target as Node)) {
        setIsTemplateDropdownOpen(false);
      }
      if (editedDocDropdownRef.current && !editedDocDropdownRef.current.contains(event.target as Node)) {
        setIsEditedDocDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Pre-configured options matching Screenshot 403 & 404
  const masterTemplateOptions = useMemo(() => {
    // 1_Clean_word_document.docx and Court attendance form.docx are explicit from screenshot
    const standardOptions = [
      {
        fileName: '1_Clean_word_document.docx',
        displayName: '1_Clean_word_document.docx',
        title: 'Master Clean Legal Document',
        category: 'Corporate' as const,
        description: 'Standard standardized legal document template with header, recitals, and operational terms.',
        placeholders: ['FIRM_NAME', 'CLIENT_NAME', 'MATTER_NUMBER', 'JURISDICTION', 'EXECUTION_DATE', 'PRINCIPAL_SUM'],
        content: `LEGAL INSTRUMENT & FORMAL RECORD
======================================================
FIRM: {{FIRM_NAME}}
CLIENT: {{CLIENT_NAME}}
DOCKET / MATTER NO: {{MATTER_NUMBER}}
JURISDICTION: {{JURISDICTION}}
DATE: {{EXECUTION_DATE}}

1. PREAMBLE & JURISDICTIONAL RECITALS
This instrument is entered into within the sovereign jurisdiction of {{JURISDICTION}} by and between {{CLIENT_NAME}} ("Client") and the authorized legal representatives of {{FIRM_NAME}}.

2. OPERATIVE PROVISIONS
(a) The parties acknowledge compliance with all governing statutory disclosure mandates and ethical standards.
(b) Any payments, fees, or consideration amounting to {{PRINCIPAL_SUM}} shall be handled under strict fiduciary escrow protocols.

3. EXECUTION & ATTESTATION
IN WITNESS WHEREOF, the duly authorized representatives have executed this document on the date above written.

____________________________________
FOR COUNSEL: {{FIRM_NAME}}

____________________________________
FOR CLIENT: {{CLIENT_NAME}}`,
      },
      {
        fileName: 'Court attendance form.docx',
        displayName: 'Court attendance form.docx',
        title: 'Court Attendance & Hearing Record',
        category: 'Litigation' as const,
        description: 'Official High Court advocate appearance log, judicial coram record, and case adjournment tracker.',
        placeholders: ['COURT_NAME', 'JURISDICTION', 'CASE_NUMBER', 'PLAINTIFF_NAME', 'DEFENDANT_NAME', 'HEARING_DATE', 'JUDGE_NAME', 'ADVOCATE_NAME', 'BAR_NUMBER', 'HEARING_PURPOSE', 'COURT_DIRECTIONS', 'NEXT_DATE'],
        content: `IN THE {{COURT_NAME}}
IN AND FOR {{JURISDICTION}}

CIVIL / COMMERCIAL CAUSE LIST NO: {{CASE_NUMBER}}

BETWEEN:
{{PLAINTIFF_NAME}} ................................................................. PLAINTIFF
- VERSUS -
{{DEFENDANT_NAME}} ............................................................. DEFENDANT

ADVOCATE COURT ATTENDANCE RECORD
======================================================
1. DATE OF ATTENDANCE: {{HEARING_DATE}}
2. PRESIDING JUDGE / CORAM: Hon. Justice {{JUDGE_NAME}}
3. ATTENDING COUNSEL FOR RECORD: {{ADVOCATE_NAME}}, Esq. (Bar Registration No: {{BAR_NUMBER}})
4. OPPOSING COUNSEL OF RECORD: [Opposing Counsel]
5. NATURE & PURPOSE OF PROCEEDING: {{HEARING_PURPOSE}}

SUMMARY OF COURT PROCEEDINGS & ARGUMENTS:
Counsel appeared virtually / physically before the Honorable Court. Arguments were heard on the preliminary objections and compliance with Pre-Trial Order directions.

RECORD OF JUDICIAL ORDERS & DIRECTIONS:
{{COURT_DIRECTIONS}}

NEXT ADJOURNMENT / HEARING DATE:
{{NEXT_DATE}} at 09:00 AM for Further Mention / Hearing.

DATED: {{HEARING_DATE}}
FILED BY:
{{ADVOCATE_NAME}}, Advocate for the Record
{{FIRM_NAME}}`,
      },
    ];

    // Include other templates from the system
    const mappedTemplates = templates.map(t => ({
      fileName: `${t.name.replace(/[^a-zA-Z0-9_-]/g, '_')}.docx`,
      displayName: `${t.name}.docx`,
      title: t.name,
      category: t.category,
      description: t.description,
      placeholders: t.placeholders,
      content: t.sampleContent,
    }));

    return [...standardOptions, ...mappedTemplates];
  }, [templates]);

  // Edited document options matching Screenshot 404
  const editedDocOptions = useMemo(() => {
    return [
      {
        fileName: 'Court attendance form.docx',
        title: 'Court Attendance Record (Customized for Lucy Wanjiku Hearing)',
        lastSaved: '2026-09-18 14:15',
        author: currentUser.name,
        size: '28.4 KB',
        content: `IN THE HIGH COURT OF KENYA AT NAIROBI
FAMILY DIVISION - MILIMANI LAW COURTS

CIVIL / CAUSE NO: 2025-FAM-0205

BETWEEN:
Lucy Wanjiku ................................................................. APPLICANT
- VERSUS -
James Mwangi ............................................................. RESPONDENT

ADVOCATE COURT ATTENDANCE RECORD
======================================================
1. DATE OF ATTENDANCE: September 18, 2026
2. PRESIDING JUDGE: Hon. Lady Justice Martha Koome / Coram B
3. ATTENDING COUNSEL: Alexander Vano, Lead Advocate (Bar No: P105/9281/18)
4. NATURE OF PROCEEDING: Chamber Summons for Interim Custody & Maintenance

RECORD OF JUDICIAL ORDERS:
The Court directs the Children's Department to file a social welfare report within 21 days. Interim orders of legal custody extended.

NEXT ADJOURNMENT DATE:
October 12, 2026 at 09:30 AM for mention to confirm compliance.`,
      },
      {
        fileName: '2025-FAM-0205_Executed_Retainer_Trust.docx',
        title: 'Client Retainer Agreement (Lucy Wanjiku - Trust Verified)',
        lastSaved: '2026-09-17 16:20',
        author: 'Alexander Vano, Esq.',
        size: '48.2 KB',
        content: `LEGAL SERVICES ENGAGEMENT & CLIENT TRUST ESCROW AGREEMENT
Matter: #2025-FAM-0205 (Lucy vs James Custody)
Escrow Account: Stanbic Bank Kenya (Account #9102-3918-01)
Initial Retainer Sum: KES 450,000`,
      },
      {
        fileName: '2025-ELC-0482_Chamber_Summons_Injunction.docx',
        title: 'Chamber Summons for Injunction (NOVA3 Commercial Holdings)',
        lastSaved: '2026-09-18 09:45',
        author: 'Faith Odhiambo, Adv.',
        size: '52.1 KB',
        content: `IN THE ENVIRONMENT AND LAND COURT AT NAIROBI
ELC SUIT NO. 2025-ELC-0482
PLAINTIFF: NOVA3 Commercial Holdings Ltd
DEFENDANT: Urban Development Consortium`,
      }
    ];
  }, [currentUser.name]);

  // Generated documents list for the "View Generated Documents" button
  const generatedDocsList = useMemo(() => {
    return [
      {
        id: 'gen_01',
        title: 'Court Attendance Record - High Court Milimani',
        fileName: 'Court_attendance_form_Milimani_Hearing.docx',
        templateUsed: 'Court attendance form.docx',
        generatedDate: '2026-09-18 14:15',
        matterNumber: '2025-FAM-0205',
        clientName: 'Lucy Wanjiku',
        size: '28.4 KB',
        author: currentUser.name,
      },
      {
        id: 'gen_02',
        title: 'Notice of Appearance of Counsel of Record',
        fileName: '2025-ELC-0482_Notice_of_Appearance.docx',
        templateUsed: '1_Clean_word_document.docx',
        generatedDate: '2026-09-17 11:30',
        matterNumber: '2025-ELC-0482',
        clientName: 'NOVA3 Commercial Holdings Ltd',
        size: '34.2 KB',
        author: 'Faith Odhiambo, Adv.',
      },
      {
        id: 'gen_03',
        title: 'Standard Non-Disclosure & Confidentiality Instrument',
        fileName: 'Boeing_Dry_Lease_NDA_Executed.docx',
        templateUsed: '1_Clean_word_document.docx',
        generatedDate: '2026-09-16 16:45',
        matterNumber: '2025-CORP-0119',
        clientName: 'Global Aero Lessor Corp.',
        size: '41.0 KB',
        author: currentUser.name,
      }
    ];
  }, [currentUser.name]);

  // Filtered dropdown lists based on search
  const filteredTemplates = useMemo(() => {
    if (!templateSearchQuery.trim()) return masterTemplateOptions;
    const q = templateSearchQuery.toLowerCase().trim();
    return masterTemplateOptions.filter(t => 
      t.fileName.toLowerCase().includes(q) || 
      t.title.toLowerCase().includes(q)
    );
  }, [masterTemplateOptions, templateSearchQuery]);

  const filteredEditedDocs = useMemo(() => {
    if (!editedDocSearchQuery.trim()) return editedDocOptions;
    const q = editedDocSearchQuery.toLowerCase().trim();
    return editedDocOptions.filter(d => 
      d.fileName.toLowerCase().includes(q) || 
      d.title.toLowerCase().includes(q)
    );
  }, [editedDocOptions, editedDocSearchQuery]);

  // Currently selected template object
  const activeTemplateObj = useMemo(() => {
    if (!selectedTemplateName) return null;
    return masterTemplateOptions.find(t => t.fileName === selectedTemplateName || t.displayName === selectedTemplateName) || null;
  }, [selectedTemplateName, masterTemplateOptions]);

  // Currently selected edited doc object
  const activeEditedDocObj = useMemo(() => {
    if (!selectedEditedDocName) return null;
    return editedDocOptions.find(d => d.fileName === selectedEditedDocName) || null;
  }, [selectedEditedDocName, editedDocOptions]);

  // Sync editor content when selection changes
  useEffect(() => {
    if (activeTemplateObj) {
      setTemplateEditorContent(activeTemplateObj.content);
      setIsEditingTemplate(false);
    } else if (activeEditedDocObj) {
      setTemplateEditorContent(activeEditedDocObj.content);
      setIsEditingTemplate(false);
    }
  }, [activeTemplateObj, activeEditedDocObj]);

  const handleSelectTemplate = (fileName: string) => {
    setSelectedTemplateName(fileName);
    setSelectedEditedDocName('');
    setIsTemplateDropdownOpen(false);
    setTemplateSearchQuery('');
  };

  const handleSelectEditedDoc = (fileName: string) => {
    setSelectedEditedDocName(fileName);
    setSelectedTemplateName('');
    setIsEditedDocDropdownOpen(false);
    setEditedDocSearchQuery('');
  };

  const handleClockInToggle = () => {
    if (!isClockedIn) {
      setIsClockedIn(true);
      const timeStr = new Date().toLocaleTimeString();
      setClockInTime(timeStr);
    } else {
      setIsClockedIn(false);
      setClockInTime(null);
    }
  };

  const handleCopyVariable = (varName: string) => {
    navigator.clipboard.writeText(`{{${varName}}}`);
    setCopiedVariable(varName);
    setTimeout(() => setCopiedVariable(null), 2000);
  };

  const handleSaveEditorContent = () => {
    setSaveSuccessNotification(true);
    setIsEditingTemplate(false);
    setTimeout(() => setSaveSuccessNotification(false), 3000);
  };

  const handleDownloadActiveFile = () => {
    const filename = selectedTemplateName || selectedEditedDocName || 'document.docx';
    const textContent = templateEditorContent || (activeTemplateObj?.content || activeEditedDocObj?.content || '');
    const blob = new Blob([textContent], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadName.trim()) return;

    // Detect variables like {{NAME}}
    const detected = Array.from(uploadContent.matchAll(/\{\{([A-Z0-9_]+)\}\}/g)).map(m => m[1]);
    const uniqueVars = Array.from(new Set(detected));

    const newDocTemplate: DocumentTemplate = {
      id: `tmpl_${Date.now()}`,
      name: uploadName.trim(),
      category: uploadCategory,
      description: uploadDescription || `Master ${uploadCategory} legal template`,
      placeholders: uniqueVars.length > 0 ? uniqueVars : ['FIRM_NAME', 'CLIENT_NAME', 'DATE', 'JURISDICTION'],
      complexity: 'Standard',
      estMinutes: 8,
      tags: ['Uploaded', uploadCategory],
      lastUpdated: new Date().toISOString().slice(0, 10),
      sampleContent: uploadContent || `MASTER TEMPLATE: ${uploadName}\nJurisdiction: ${tenant.settings.stateJurisdiction}\nAuthor: ${currentUser.name}`,
    };

    onAddTemplate(newDocTemplate);
    setSelectedTemplateName(`${newDocTemplate.name.replace(/[^a-zA-Z0-9_-]/g, '_')}.docx`);
    setShowUploadTemplateModal(false);
    setUploadName('');
    setUploadDescription('');
    setUploadContent('');
  };

  return (
    <div className="space-y-6">
      {/* Top Header Bar matching Screenshot (402) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-normal text-slate-700 tracking-tight">
            Templates
          </h1>
        </div>

        <div className="flex items-center space-x-3 text-xs">
          <span className="text-slate-600 font-normal">
            {currentDateTime}
          </span>

          <button
            onClick={handleClockInToggle}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded font-semibold text-white transition-all shadow-sm ${
              isClockedIn
                ? 'bg-amber-600 hover:bg-amber-700 ring-2 ring-amber-400/40'
                : 'bg-[#22c55e] hover:bg-[#16a34a]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{isClockedIn ? `Clocked In (${clockInTime})` : 'Clock In'}</span>
          </button>
        </div>
      </div>

      {/* Main Form Card matching Screenshot 402, 403, 404 */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 shadow-sm space-y-6">
        {/* Row 1: Template * */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start relative">
          <div className="md:col-span-3 flex items-center space-x-1.5 text-xs text-slate-700 font-medium pt-2">
            <span>Template</span>
            <span className="text-red-500 font-bold">*</span>
            <div className="relative inline-block">
              <button
                type="button"
                onMouseEnter={() => setShowTooltip('template')}
                onMouseLeave={() => setShowTooltip(null)}
                className="text-[#0288D1] hover:text-[#01579B] transition-colors focus:outline-none"
              >
                <Info className="w-3.5 h-3.5 fill-[#0288D1] text-white" />
              </button>
              {showTooltip === 'template' && (
                <div className="absolute left-6 top-0 z-50 bg-slate-900 text-white text-[11px] p-2 rounded shadow-lg w-56">
                  Select a standardized master template to edit, parameterize, or assemble.
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-9 relative" ref={templateDropdownRef}>
            {/* Custom Select Box */}
            <div
              onClick={() => {
                setIsTemplateDropdownOpen(!isTemplateDropdownOpen);
                setIsEditedDocDropdownOpen(false);
              }}
              className={`w-full bg-white border rounded px-3 py-2 text-xs flex items-center justify-between cursor-pointer transition-colors ${
                isTemplateDropdownOpen ? 'border-[#3b82f6] ring-1 ring-[#3b82f6]' : 'border-slate-300 hover:border-slate-400'
              }`}
            >
              <span className={selectedTemplateName ? 'text-slate-900 font-medium' : 'text-slate-500'}>
                {selectedTemplateName || '-- Select Template to Edit --'}
              </span>
              {isTemplateDropdownOpen ? (
                <ChevronUp className="w-4 h-4 text-slate-500 flex-shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500 flex-shrink-0" />
              )}
            </div>

            {/* Dropdown Menu (Screenshot 403) */}
            {isTemplateDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-300 rounded shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                {/* Search Box inside Dropdown */}
                <div className="p-2 border-b border-slate-200 bg-white">
                  <div className="relative">
                    <input
                      type="text"
                      autoFocus
                      placeholder=""
                      value={templateSearchQuery}
                      onChange={(e) => setTemplateSearchQuery(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#3b82f6]"
                    />
                  </div>
                </div>

                {/* Options List */}
                <div className="max-h-60 overflow-y-auto text-xs py-1">
                  {/* Default Placeholder Option */}
                  <div
                    onClick={() => handleSelectTemplate('')}
                    className={`px-3 py-2 cursor-pointer transition-colors ${
                      !selectedTemplateName
                        ? 'bg-[#3b82f6] text-white font-medium'
                        : 'hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    -- Select Template to Edit --
                  </div>

                  {filteredTemplates.map((tmpl, idx) => {
                    const isSelected = selectedTemplateName === tmpl.fileName;
                    return (
                      <div
                        key={idx}
                        onClick={() => handleSelectTemplate(tmpl.fileName)}
                        className={`px-3 py-2 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#3b82f6] text-white font-medium'
                            : 'hover:bg-slate-100 text-slate-800'
                        }`}
                      >
                        {tmpl.fileName}
                      </div>
                    );
                  })}

                  {filteredTemplates.length === 0 && (
                    <div className="px-3 py-2 text-slate-400 text-center">
                      No matching templates found
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Row 2: Edited Document (Optional) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start relative">
          <div className="md:col-span-3 flex items-center space-x-1.5 text-xs text-slate-700 font-medium pt-2">
            <span>Edited Document (Optional)</span>
            <div className="relative inline-block">
              <button
                type="button"
                onMouseEnter={() => setShowTooltip('edited')}
                onMouseLeave={() => setShowTooltip(null)}
                className="text-[#0288D1] hover:text-[#01579B] transition-colors focus:outline-none"
              >
                <Info className="w-3.5 h-3.5 fill-[#0288D1] text-white" />
              </button>
              {showTooltip === 'edited' && (
                <div className="absolute left-6 top-0 z-50 bg-slate-900 text-white text-[11px] p-2 rounded shadow-lg w-56">
                  Select a previously customized or drafted matter document to re-edit.
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-9 relative" ref={editedDocDropdownRef}>
            {/* Custom Select Box */}
            <div
              onClick={() => {
                setIsEditedDocDropdownOpen(!isEditedDocDropdownOpen);
                setIsTemplateDropdownOpen(false);
              }}
              className={`w-full bg-white border rounded px-3 py-2 text-xs flex items-center justify-between cursor-pointer transition-colors ${
                isEditedDocDropdownOpen ? 'border-[#3b82f6] ring-1 ring-[#3b82f6]' : 'border-slate-300 hover:border-slate-400'
              }`}
            >
              <span className={selectedEditedDocName ? 'text-slate-900 font-medium' : 'text-slate-500'}>
                {selectedEditedDocName || '-- Select Edited Document --'}
              </span>
              {isEditedDocDropdownOpen ? (
                <ChevronUp className="w-4 h-4 text-slate-500 flex-shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500 flex-shrink-0" />
              )}
            </div>

            {/* Dropdown Menu (Screenshot 404) */}
            {isEditedDocDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-300 rounded shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                {/* Search Box inside Dropdown */}
                <div className="p-2 border-b border-slate-200 bg-white">
                  <div className="relative">
                    <input
                      type="text"
                      autoFocus
                      placeholder=""
                      value={editedDocSearchQuery}
                      onChange={(e) => setEditedDocSearchQuery(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#3b82f6]"
                    />
                  </div>
                </div>

                {/* Options List */}
                <div className="max-h-60 overflow-y-auto text-xs py-1">
                  {/* Default Placeholder Option */}
                  <div
                    onClick={() => handleSelectEditedDoc('')}
                    className={`px-3 py-2 cursor-pointer transition-colors ${
                      !selectedEditedDocName
                        ? 'bg-[#3b82f6] text-white font-medium'
                        : 'hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    -- Select Edited Document --
                  </div>

                  {filteredEditedDocs.map((doc, idx) => {
                    const isSelected = selectedEditedDocName === doc.fileName;
                    return (
                      <div
                        key={idx}
                        onClick={() => handleSelectEditedDoc(doc.fileName)}
                        className={`px-3 py-2 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#3b82f6] text-white font-medium'
                            : 'hover:bg-slate-100 text-slate-800'
                        }`}
                      >
                        {doc.fileName}
                      </div>
                    );
                  })}

                  {filteredEditedDocs.length === 0 && (
                    <div className="px-3 py-2 text-slate-400 text-center">
                      No matching edited documents found
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Row 3: Action Buttons matching Screenshot 402 */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2">
          <div className="hidden md:block md:col-span-3" />
          <div className="md:col-span-9 flex flex-wrap items-center gap-3">
            {/* View Generated Documents Button */}
            <button
              onClick={() => setShowGeneratedDocsModal(true)}
              className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded text-xs font-medium flex items-center space-x-2 transition-all shadow-sm"
            >
              <Folder className="w-4 h-4 text-slate-600" />
              <span>View Generated Documents</span>
            </button>

            {/* Upload New Template Button */}
            <button
              onClick={() => setShowUploadTemplateModal(true)}
              className="bg-[#1976D2] hover:bg-[#1565C0] text-white px-4 py-2 rounded text-xs font-semibold flex items-center space-x-2 transition-all shadow"
            >
              <Upload className="w-4 h-4 text-white" />
              <span>Upload New Template</span>
            </button>
          </div>
        </div>
      </div>

      {/* Save Notification */}
      {saveSuccessNotification && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 px-4 py-2.5 rounded-lg text-xs font-medium flex items-center justify-between shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Changes successfully saved to legal master template vault.</span>
          </div>
          <button onClick={() => setSaveSuccessNotification(false)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Selected Template / Document Workspace & Interactive Editor */}
      {(activeTemplateObj || activeEditedDocObj) && (
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden animate-in fade-in slide-in-from-top-4 duration-200">
          {/* Workspace Action Toolbar */}
          <div className="bg-slate-50 border-b border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center space-x-2.5">
              <FileCheck className="w-4 h-4 text-[#1976D2]" />
              <span className="font-semibold text-xs text-slate-800">
                {activeTemplateObj?.fileName || activeEditedDocObj?.fileName}
              </span>
              <span className="bg-blue-100 text-blue-800 text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase">
                {activeTemplateObj ? 'Master DOCX' : 'Edited Version'}
              </span>
            </div>

            {/* Interactive Operations */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setIsEditingTemplate(!isEditingTemplate)}
                className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center space-x-1.5 border transition-all ${
                  isEditingTemplate
                    ? 'bg-amber-100 border-amber-300 text-amber-900'
                    : 'bg-white border-slate-300 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{isEditingTemplate ? 'Preview Mode' : 'Edit Template'}</span>
              </button>

              {isEditingTemplate && (
                <button
                  onClick={handleSaveEditorContent}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold flex items-center space-x-1.5 shadow"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              )}

              <button
                onClick={handleDownloadActiveFile}
                title="Download .docx"
                className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded text-xs font-medium flex items-center space-x-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5 text-slate-600" />
                <span>Download .docx</span>
              </button>
            </div>
          </div>

          {/* Placeholders Bar */}
          {activeTemplateObj?.placeholders && activeTemplateObj.placeholders.length > 0 && (
            <div className="bg-slate-100/70 border-b border-slate-200 px-5 py-2.5 flex items-center space-x-2 overflow-x-auto text-[11px]">
              <span className="text-slate-500 font-medium whitespace-nowrap">Detected Variables:</span>
              <div className="flex items-center space-x-1.5">
                {activeTemplateObj.placeholders.map((ph, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleCopyVariable(ph)}
                    title={`Click to copy {{${ph}}}`}
                    className="bg-white hover:bg-blue-50 hover:text-blue-700 border border-slate-300 px-2 py-0.5 rounded font-mono text-[10px] text-slate-700 flex items-center space-x-1 transition-colors"
                  >
                    <span>{`{{${ph}}}`}</span>
                    {copiedVariable === ph ? (
                      <Check className="w-2.5 h-2.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-2.5 h-2.5 text-slate-400" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Editor / Legal Paper Body */}
          <div className="p-6">
            {isEditingTemplate ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Edit raw template body (supports standard clauses and &#123;&#123;VARIABLES&#125;&#125;)</span>
                  <span className="font-mono text-[11px]">{templateEditorContent.length} chars</span>
                </div>
                <textarea
                  rows={16}
                  value={templateEditorContent}
                  onChange={(e) => setTemplateEditorContent(e.target.value)}
                  className="w-full p-4 border border-slate-300 rounded-lg font-mono text-xs leading-relaxed focus:outline-none focus:border-[#3b82f6] shadow-inner bg-slate-50/50"
                />
              </div>
            ) : (
              <div className="max-w-4xl mx-auto bg-white border border-slate-300 rounded shadow p-8 font-serif text-slate-900 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap select-text">
                {templateEditorContent}
              </div>
            )}
          </div>
        </div>
      )}

      {/* View Generated Documents Modal */}
      {showGeneratedDocsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="bg-[#1976D2] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <Folder className="w-5 h-5 text-white" />
                <h3 className="font-bold text-sm">Generated Documents Archive</h3>
              </div>
              <button 
                onClick={() => setShowGeneratedDocsModal(false)}
                className="p-1 hover:bg-white/20 rounded transition-colors"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="text-xs text-slate-600">
                Documents compiled and populated from master templates for active firm matters:
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">Document Title</th>
                      <th className="py-2.5 px-3">Template Used</th>
                      <th className="py-2.5 px-3">Matter / Client</th>
                      <th className="py-2.5 px-3">Generated Date</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {generatedDocsList.map((doc) => (
                      <tr key={doc.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-slate-800">{doc.title}</div>
                          <div className="text-[10px] font-mono text-slate-400">{doc.fileName}</div>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 font-mono text-[11px]">
                          {doc.templateUsed}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="text-slate-800">{doc.clientName}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{doc.matterNumber}</div>
                        </td>
                        <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">
                          {doc.generatedDate}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="flex items-center justify-end space-x-1.5">
                            <button
                              onClick={() => {
                                setSelectedEditedDocName(doc.fileName);
                                setShowGeneratedDocsModal(false);
                              }}
                              title="Load in Templates Workspace"
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-medium"
                            >
                              Load
                            </button>
                            <button
                              onClick={() => {
                                const blob = new Blob([`Generated content for ${doc.fileName}`], { type: 'text/plain' });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = doc.fileName;
                                a.click();
                                URL.revokeObjectURL(url);
                              }}
                              title="Download"
                              className="p-1 hover:bg-slate-100 text-slate-600 rounded"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-50 border-t border-slate-200 px-5 py-3 flex justify-end">
              <button
                onClick={() => setShowGeneratedDocsModal(false)}
                className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold text-xs rounded"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload New Template Modal */}
      {showUploadTemplateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-[#1976D2] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <Upload className="w-5 h-5 text-white" />
                <h3 className="font-bold text-sm">Upload New Template</h3>
              </div>
              <button 
                onClick={() => setShowUploadTemplateModal(false)}
                className="p-1 hover:bg-white/20 rounded transition-colors"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Template Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Commercial Lease Master Agreement.docx"
                  value={uploadName}
                  onChange={(e) => setUploadName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#1976D2]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Practice Category</label>
                  <select
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#1976D2]"
                  >
                    <option value="Litigation">Litigation</option>
                    <option value="Engagement">Engagement</option>
                    <option value="Corporate">Corporate</option>
                    <option value="Settlement">Settlement</option>
                    <option value="Ethics & Compliance">Ethics & Compliance</option>
                    <option value="Family & Estate">Family & Estate</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Source Format</label>
                  <input
                    type="text"
                    disabled
                    value="Microsoft Word (.docx)"
                    className="w-full px-3 py-2 border border-slate-200 bg-slate-50 text-slate-500 rounded text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Brief Description</label>
                <input
                  type="text"
                  placeholder="e.g., Standard court form with appearance details and judicial coram"
                  value={uploadDescription}
                  onChange={(e) => setUploadDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs focus:outline-none focus:border-[#1976D2]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Template Document Text & Placeholders
                </label>
                <textarea
                  rows={5}
                  placeholder="Paste legal text here with {{VARIABLES}} such as {{CLIENT_NAME}}, {{COURT_NAME}}, {{DATE}}..."
                  value={uploadContent}
                  onChange={(e) => setUploadContent(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded text-xs font-mono focus:outline-none focus:border-[#1976D2]"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowUploadTemplateModal(false)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#1976D2] hover:bg-[#1565C0] text-white text-xs font-bold rounded shadow"
                >
                  Save & Register Template
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
