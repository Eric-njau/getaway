import { SmartDocFile, DocumentTemplate, AICoCounselMessage } from '../types';

export const MOCK_SMART_DOC_FILES: SmartDocFile[] = [
  {
    id: 'file_ret_lucy_01',
    tenantId: 'ten_vano_law',
    title: 'Executed Client Retainer & Client Trust Deposit Agreement',
    fileName: '2025-FAM-0205_Executed_Retainer_Trust.docx',
    matterId: 'mat_lucy_james',
    matterNumber: '2025-FAM-0205',
    clientName: 'Lucy Wanjiku',
    category: 'Retainers & Escrow',
    fileType: 'docx',
    sizeBytes: 48200,
    currentVersion: 'v1.1',
    lastModified: '2026-09-17 16:20',
    author: 'Alexander Vano, Esq.',
    accessLevel: 'Privileged',
    s3Key: 'ten_vano_law/vault/retainers/2025-FAM-0205_Retainer_v1.1.docx',
    sha256Hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    tags: ['Client Trust', 'Rule 1.15', 'Custody', 'Executed'],
    isStarred: true,
    content: `LEGAL SERVICES ENGAGEMENT & CLIENT TRUST ESCROW AGREEMENT

THIS AGREEMENT is made between VANO-LAW LLP ("Counsel") and Lucy Wanjiku ("Client") regarding legal matter #2025-FAM-0205 (Lucy vs James Custody).

1. SCOPE OF REPRESENTATION:
Counsel agrees to provide legal representation, litigation advocacy, and advisory services concerning child custody, maintenance, and visitation rights in the High Court of Kenya at Nairobi.

2. CLIENT TRUST ACCOUNTING & INITIAL RETAINER:
Client deposited an initial unearned retainer of KES 450,000 into Counsel's designated Client Trust Escrow Account (held at Stanbic Bank Kenya, Account #9102-3918-01).
Pursuant to State Bar & Law Society Rules:
(a) All retainer funds remain client property until earned by billable legal services.
(b) Counsel bills in standard 6-minute increments (0.10 hr).
(c) Zero Commingling: No operational firm funds shall ever be commingled with Client escrow balances.
(d) Earned fee disbursements shall be transferred to Counsel's operating account only upon issuance of an itemized billing invoice.

Dated: January 15, 2025
Counsel: Alexander Vano, Lead Partner
Client: Lucy Wanjiku`,
  },
  {
    id: 'file_plead_nova_01',
    tenantId: 'ten_vano_law',
    title: 'Plaint & Chamber Summons for Injunction (Land Dispute)',
    fileName: '2025-ELC-0482_Chamber_Summons_Injunction.pdf',
    matterId: 'mat_nova3_land',
    matterNumber: '2025-ELC-0482',
    clientName: 'NOVA3 Commercial Holdings Ltd',
    category: 'Pleadings & Motions',
    fileType: 'pdf',
    sizeBytes: 124500,
    currentVersion: 'v2.0',
    lastModified: '2026-09-18 09:45',
    author: 'Faith Odhiambo, Adv.',
    accessLevel: 'Public Filing',
    s3Key: 'ten_vano_law/vault/pleadings/2025-ELC-0482_Injunction_v2.0.pdf',
    sha256Hash: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    tags: ['ELC', 'Injunction', 'Land Grab', 'Urgent'],
    isStarred: true,
    content: `REPUBLIC OF KENYA
IN THE ENVIRONMENT AND LAND COURT AT NAIROBI
ELC SUIT NO. 482 OF 2025

NOVA3 COMMERCIAL HOLDINGS LTD .......................... APPLICANT/PLAINTIFF
-VERSUS-
1. KIPCHUMBA HOLDINGS CO. LTD
2. CHIEF LAND REGISTRAR .............................. DEFENDANTS/RESPONDENTS

CHAMBER SUMMONS (UNDER CERTIFICATE OF URGENCY)
LET ALL PARTIES CONCERNED attend the Judge in Chambers on the 24th day of September 2026 at 9:00 a.m. for hearing of an Application by the Plaintiff for ORDERS:
1. THAT this Application be certified as extremely urgent and heard ex-parte in the first instance.
2. THAT an interlocutory order of injunction be and is hereby issued restraining the 1st Defendant from fencing, excavating, leasing, or alienating Title No. NAIROBI/BLOCK 104/892 pending inter-partes hearing.`,
  },
  {
    id: 'file_contract_apex_01',
    tenantId: 'ten_apex_sterling',
    title: 'Mutual Non-Disclosure & IP Protection Covenant',
    fileName: 'CR-2026-88_Mutual_NDA_Covenant.docx',
    matterId: 'mat_apex_01',
    matterNumber: 'CR-2026-88',
    clientName: 'Meridian Capital Partners',
    category: 'Contracts & Agreements',
    fileType: 'docx',
    sizeBytes: 34100,
    currentVersion: 'v1.3',
    lastModified: '2026-09-16 14:12',
    author: 'Eleanor Vance, Esq.',
    accessLevel: 'Confidential',
    s3Key: 'ten_apex_sterling/vault/agreements/CR-2026-88_NDA_v1.3.docx',
    sha256Hash: '5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8',
    tags: ['M&A', 'NDA', 'Trade Secret', 'Delaware'],
    isStarred: false,
    content: `MUTUAL CONFIDENTIALITY, TRADE SECRET & NON-CIRCUMVENTION AGREEMENT

THIS MUTUAL NONDISCLOSURE AGREEMENT is entered into between Meridian Capital Partners ("Disclosing Party") and Sterling Equity Consortium ("Receiving Party").

1. PURPOSE:
The Parties desire to examine potential proprietary merger and institutional asset acquisition opportunities regarding portfolio holdings in Docket CR-2026-88.

2. STANDARD OF CARE & PERMITTED DISCLOSURES:
Recipient shall protect Disclosing Party's Confidential Information with the same degree of care it uses for its own confidential data, but no less than reasonable standard of commercial care.

3. TERM AND SURVIVAL:
Obligations of confidentiality shall survive for five (5) years from disclosure, provided that Trade Secrets shall remain protected in perpetuity under the Defend Trade Secrets Act (DTSA) and applicable state statutes.

4. INDEMNIFICATION & EQUITABLE RELIEF:
Breach shall cause irreparable harm for which monetary damages alone are inadequate. Disclosing Party shall be entitled to immediate preliminary injunctive relief without bond requirement.`,
  },
  {
    id: 'file_disc_tech_01',
    tenantId: 'ten_vano_law',
    title: 'First Set of Interrogatories & Requests for Production of Documents',
    fileName: '2025-COM-0114_First_Interrogatories.docx',
    matterId: 'mat_tech_01',
    matterNumber: '2025-COM-0114',
    clientName: 'Safarilink Aviation Ltd',
    category: 'Discovery & Evidence',
    fileType: 'docx',
    sizeBytes: 67300,
    currentVersion: 'v1.0',
    lastModified: '2026-09-15 11:30',
    author: 'Marcus Aurelius Vance',
    accessLevel: 'Privileged',
    s3Key: 'ten_vano_law/vault/discovery/2025-COM-0114_Interrogatories_v1.0.docx',
    sha256Hash: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
    tags: ['Discovery', 'Interrogatories', 'Aviation', 'Commercial'],
    isStarred: false,
    content: `IN THE HIGH COURT OF KENYA AT NAIROBI
COMMERCIAL & ADMIRALTY DIVISION
CIVIL SUIT NO. 114 OF 2025

SAFARILINK AVIATION LTD .................................... PLAINTIFF
-VERSUS-
AERO-ENGINE LEASING CORP ................................. DEFENDANT

PLAINTIFF'S FIRST SET OF INTERROGATORIES
Pursuant to Order 10 of the Civil Procedure Rules, Plaintiff propounds the following Interrogatories to Defendant to be answered fully under oath within twenty-one (21) days:

INTERROGATORY NO. 1:
Identify each engineer or certified maintenance technician who inspected CFM56 engine serial #8921 between May 1, 2024, and November 15, 2024.

INTERROGATORY NO. 2:
State the exact telemetry log timestamps indicating oil pressure drops prior to unscheduled engine shutdown on Flight SL-204.`,
  },
  {
    id: 'file_inv_ledes_01',
    tenantId: 'ten_vano_law',
    title: 'Certified LEDES 1995B Electronic Billing File & Fee Summary',
    fileName: 'INV-2026-09-LEDES1995B.txt',
    matterId: 'mat_lucy_james',
    matterNumber: '2025-FAM-0205',
    clientName: 'Lucy Wanjiku',
    category: 'Invoices & Billing',
    fileType: 'txt',
    sizeBytes: 15800,
    currentVersion: 'v1.0',
    lastModified: '2026-09-17 18:00',
    author: 'Billing Admin Desk',
    accessLevel: 'Confidential',
    s3Key: 'ten_vano_law/vault/billing/INV-2026-09-LEDES.txt',
    sha256Hash: 'ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d',
    tags: ['LEDES', 'UTBMS', 'Invoice', 'Trust Transfer'],
    isStarred: false,
    content: `INVOICE_DATE[]20260917[]INVOICE_NUMBER[]INV-2026-0091[]CLIENT_ID[]CLI-LUCY-01[]LAW_FIRM_MATTER_ID[]2025-FAM-0205
LINE_ITEM_NUMBER[]EXP/FEE[]LINE_ITEM_DATE[]LINE_ITEM_TASK_CODE[]LINE_ITEM_ACTIVITY_CODE[]LINE_ITEM_DESCRIPTION[]LINE_ITEM_UNITS[]LINE_ITEM_ADJUSTMENT_AMOUNT[]LINE_ITEM_TOTAL[]LINE_ITEM_RATE[]TIMEKEEPER_ID
1[]F[]20260914[]L110[]A103[]Drafted notice of motion and affidavit of urgency in support of interim maintenance[]2.4[]0.00[]840.00[]350.00[]AV01
2[]F[]20260915[]L120[]A105[]Court appearance before Justice M. Ngugi on mention of custody report[]1.5[]0.00[]525.00[]350.00[]AV01
3[]E[]20260916[]E101[]A100[]High Court e-filing statutory stamp fees[]1.0[]0.00[]85.00[]85.00[]CLERK01`,
  },
  {
    id: 'file_order_court_01',
    tenantId: 'ten_vano_law',
    title: 'Formal Court Ruling & Injunction Order on Status Quo',
    fileName: '2025-ELC-0482_Ruling_Status_Quo.pdf',
    matterId: 'mat_nova3_land',
    matterNumber: '2025-ELC-0482',
    clientName: 'NOVA3 Commercial Holdings Ltd',
    category: 'Court Orders & Judgments',
    fileType: 'pdf',
    sizeBytes: 89400,
    currentVersion: 'v1.0',
    lastModified: '2026-09-12 15:30',
    author: 'Registrar of the Court',
    accessLevel: 'Public Filing',
    s3Key: 'ten_vano_law/vault/orders/2025-ELC-0482_Ruling_Order.pdf',
    sha256Hash: '872f604904f7242d1276006a096b20a5add894f7940b76e73e3a1497cb06233b',
    tags: ['Ruling', 'Injunction', 'Status Quo', 'ELC'],
    isStarred: true,
    content: `IN THE ENVIRONMENT AND LAND COURT AT NAIROBI
BEFORE HON. JUSTICE M. CHERONO
DATE: 12TH SEPTEMBER 2026
ELC CASE NO. 482 OF 2025

RULING ON INTERIM RELIEF:
Upon reading the Certificate of Urgency and Supporting Affidavit of NOVA3 Commercial Holdings Ltd:
IT IS HEREBY ORDERED:
1. THAT the status quo ante existing as of September 1, 2026, over Land Parcel NAIROBI/BLOCK 104/892 be preserved until inter-partes hearing.
2. THAT the 1st Defendant, its servants, contractors, and agents are hereby restrained from felling trees or erecting boundary walls.
3. Penality for Disobedience: Notice under Order 40 Rule 3—breach shall attract committal to civil jail for up to six (6) months.`,
  },
  {
    id: 'file_memo_ethic_01',
    tenantId: 'ten_vano_law',
    title: 'Internal Legal Memorandum: Lateral Hire Conflict Screen & Ethical Wall',
    fileName: 'MEMO_Ethical_Screen_Lateral_Hire.docx',
    matterId: 'mat_lucy_james',
    matterNumber: '2025-FAM-0205',
    clientName: 'Lucy Wanjiku',
    category: 'Internal Memos',
    fileType: 'docx',
    sizeBytes: 29000,
    currentVersion: 'v1.0',
    lastModified: '2026-09-08 10:15',
    author: 'Alexander Vano, Esq.',
    accessLevel: 'Sealed',
    s3Key: 'ten_vano_law/vault/memos/MEMO_Ethical_Screen_Lateral.docx',
    sha256Hash: 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3',
    tags: ['Ethical Wall', 'Model Rule 1.10', 'Conflict', 'Confidential'],
    isStarred: false,
    content: `CONFIDENTIAL ATTORNEY-CLIENT PRIVILEGE
INTERNAL MEMORANDUM & ETHICAL WALL DIRECTIVE

TO: All Partners, Associates, Paralegals, and Litigation Support Personnel
FROM: Compliance & Ethics Committee (Alexander Vano, Lead Partner)
DATE: September 8, 2026
RE: Mandatory Ethical Wall Isolation — Associate Counsel Sarah Jenkins

Pursuant to ABA Model Rules 1.7, 1.9, and 1.10 and Law Society Regulations:
1. Associate Sarah Jenkins recently joined from opposing firm Hamilton & Ross.
2. An unbreachable Ethical Wall is hereby erected. Sarah Jenkins shall not access electronic files, physical dockets, billing records, or strategy discussions related to Matter 2025-FAM-0205 or adverse parties.
3. Violation constitutes cause for immediate disciplinary sanction.`,
  },
];

export const SMART_DOC_TEMPLATES: DocumentTemplate[] = [
  {
    id: 'tmpl_retainer',
    name: 'Comprehensive Retainer Agreement & Client Trust Escrow Terms',
    category: 'Engagement',
    description: 'Mandatory client engagement agreement with Rule 1.15 zero-commingling trust escrow clauses, six-minute billing increments, and fee arbitration provisions.',
    placeholders: ['FIRM_NAME', 'CLIENT_NAME', 'MATTER_NUMBER', 'RETAINER_AMOUNT', 'BAR_REGISTRATION', 'JURISDICTION', 'TRUST_BANK', 'PARTNER_NAME', 'EXECUTION_DATE'],
    complexity: 'Comprehensive',
    estMinutes: 8,
    tags: ['Client Trust', 'Rule 1.15', 'Client Intake', 'Escrow'],
    lastUpdated: '2026-09-17',
    sampleContent: `LEGAL SERVICES ENGAGEMENT & CLIENT TRUST ESCROW AGREEMENT

THIS AGREEMENT is entered into on {{EXECUTION_DATE}} by and between {{FIRM_NAME}} ("Counsel"), duly registered under {{BAR_REGISTRATION}} in {{JURISDICTION}}, and {{CLIENT_NAME}} ("Client") regarding legal matter #{{MATTER_NUMBER}}.

1. SCOPE OF ENGAGEMENT:
Counsel agrees to provide professional legal counsel, representation, advocacy, and strategic advisory services concerning Matter #{{MATTER_NUMBER}}.

2. CLIENT TRUST ACCOUNTING & INITIAL RETAINER DEPOSIT:
Client agrees to deposit an initial unearned escrow retainer of \${{RETAINER_AMOUNT}} into Counsel's designated Client Trust Escrow Account at {{TRUST_BANK}}.
Pursuant to State Bar Professional Conduct Rule 1.15:
(a) Unearned Retainer Protection: All escrow funds remain Client property until earned through legitimate billable services.
(b) Zero-Commingling Mandate: No operational, administrative, or personal firm funds shall ever be commingled with Client trust balances.
(c) Six-Minute Billing Increment: Services are computed in increments of one-tenth (0.10) of an hour.
(d) Prior Invoice Requirement: Funds shall be transferred to Counsel's operating account solely upon dispatch of an itemized invoice detailing services rendered.

3. CLIENT RESPONSIBILITIES & COOPERATION:
Client agrees to disclose all facts truthfully and promptly provide documents requested by Counsel.

4. MANDATORY FEE DISPUTE ARBITRATION:
Any disputes regarding fees shall be resolved through binding arbitration under the rules of the {{JURISDICTION}} State Bar Fee Dispute Resolution Program.

IN WITNESS WHEREOF, the parties execute this Agreement:

COUNSEL: {{FIRM_NAME}}
By: {{PARTNER_NAME}}, Lead Counsel

CLIENT: {{CLIENT_NAME}}
Authorized Signatory`,
  },
  {
    id: 'tmpl_appearance',
    name: 'Notice of Appearance & Designation of Lead Counsel',
    category: 'Litigation',
    description: 'Formal court pleading notifying presiding judge and opposing counsel of legal appearance and service address.',
    placeholders: ['FIRM_NAME', 'CLIENT_NAME', 'MATTER_NUMBER', 'JURISDICTION', 'PARTNER_NAME', 'BAR_REGISTRATION', 'EXECUTION_DATE', 'COURT_NAME'],
    complexity: 'Standard',
    estMinutes: 4,
    tags: ['Litigation', 'Pleading', 'Court Filing', 'Counsel of Record'],
    lastUpdated: '2026-09-18',
    sampleContent: `IN THE {{COURT_NAME}}
IN AND FOR {{JURISDICTION}}

CIVIL DOCKET NO. {{MATTER_NUMBER}}

{{CLIENT_NAME}},
    Plaintiff / Petitioner,
v.
NAMED ADVERSE DEFENDANTS,
    Defendants / Respondents.

NOTICE OF APPEARANCE OF COUNSEL OF RECORD

TO THE HONORABLE COURT AND ALL COUNSEL OF RECORD:

PLEASE TAKE NOTICE that {{PARTNER_NAME}} of {{FIRM_NAME}} (Bar Registration No. {{BAR_REGISTRATION}}) hereby enters an official appearance as Counsel of Record for {{CLIENT_NAME}} in the above-captioned matter.

Pursuant to local court rules, all future motions, notices, orders, interrogatories, discovery requests, and electronic judicial notices shall be served upon:

    {{PARTNER_NAME}}, Esq.
    {{FIRM_NAME}}
    Department of Commercial & Civil Litigation
    Jurisdiction: {{JURISDICTION}}
    Official Service Portal: secure-service@vanolaw.com

Dated this {{EXECUTION_DATE}}.

Respectfully submitted,
{{PARTNER_NAME}}, Esq.
Counsel for {{CLIENT_NAME}}`,
  },
  {
    id: 'tmpl_motion_injunction',
    name: 'Notice of Motion & Chamber Summons for Interlocutory Injunction',
    category: 'Litigation',
    description: 'Urgent injunction application under certificate of urgency with supporting affidavit outline to preserve status quo.',
    placeholders: ['COURT_NAME', 'JURISDICTION', 'MATTER_NUMBER', 'CLIENT_NAME', 'ADVERSE_PARTY', 'PARTNER_NAME', 'EXECUTION_DATE'],
    complexity: 'Advanced',
    estMinutes: 12,
    tags: ['Injunction', 'Certificate of Urgency', 'Status Quo', 'Litigation'],
    lastUpdated: '2026-09-16',
    sampleContent: `IN THE {{COURT_NAME}}
AT {{JURISDICTION}}
CASE NO. {{MATTER_NUMBER}}

{{CLIENT_NAME}} ................................................. APPLICANT
-VERSUS-
{{ADVERSE_PARTY}} ............................................. RESPONDENT

CHAMBER SUMMONS (UNDER CERTIFICATE OF URGENCY)
LET ALL PARTIES CONCERNED attend the Judge in Chambers on a date to be designated by the Registry for hearing of an Application by Counsel for {{CLIENT_NAME}} for ORDERS:

1. THAT this application be certified as extremely urgent and heard ex-parte in the first instance.
2. THAT an interlocutory order of injunction be and is hereby issued restraining the Respondent, its agents, assignees, or contractors from disposing of, transferring, encumbering, or trespassing upon the subject matter of Docket #{{MATTER_NUMBER}} pending inter-partes determination.
3. THAT the costs of this application abide the cause.

WHICH APPLICATION is supported by the Affidavit of {{CLIENT_NAME}} and the following GROUNDS:
(a) The Applicant has demonstrated a prima facie case with high probability of success at trial.
(b) The Applicant will suffer irreparable injury incapable of being compensated by monetary damages if the injunction is withheld.
(c) The balance of convenience decisively tilts in favor of preserving the status quo.

Dated: {{EXECUTION_DATE}}
Drawn & Filed by: {{PARTNER_NAME}}, Advocate for Applicant`,
  },
  {
    id: 'tmpl_nda_mutual',
    name: 'Bilateral Non-Disclosure & Proprietary IP Covenant',
    category: 'Corporate',
    description: 'Enforceable bilateral NDA with strict non-circumvention, perpetual trade secret duration, and immediate injunctive relief clauses.',
    placeholders: ['FIRM_NAME', 'CLIENT_NAME', 'ADVERSE_PARTY', 'JURISDICTION', 'EXECUTION_DATE'],
    complexity: 'Standard',
    estMinutes: 6,
    tags: ['NDA', 'Trade Secrets', 'Confidentiality', 'Corporate'],
    lastUpdated: '2026-09-15',
    sampleContent: `MUTUAL CONFIDENTIALITY AND NON-DISCLOSURE AGREEMENT

THIS AGREEMENT is made effective as of {{EXECUTION_DATE}}, by and between {{CLIENT_NAME}} and {{ADVERSE_PARTY}} (each a "Party" and collectively the "Parties").

1. PURPOSE:
The Parties intend to disclose to each other proprietary financial, commercial, and technical information to evaluate potential transactional collaboration.

2. CONFIDENTIAL INFORMATION:
"Confidential Information" includes all written, oral, graphic, or digital data disclosed by either Party, including software source code, financial projections, customer rosters, and trade secrets.

3. EXCLUSIONS FROM CONFIDENTIALITY:
Information is not confidential if:
(a) already publicly known without breach of this Agreement;
(b) rightfully received from a third party without restriction;
(c) independently developed without reference to Disclosing Party's information.

4. REMEDIES & INJUNCTIVE RELIEF:
Each Party acknowledges that monetary damages are inadequate to compensate for breach. The non-breaching Party shall be entitled to seek immediate injunctive relief in {{JURISDICTION}} without necessity of posting bond.

IN WITNESS WHEREOF, the Parties execute this Mutual NDA:
For {{CLIENT_NAME}}: __________________________
For {{ADVERSE_PARTY}}: __________________________`,
  },
  {
    id: 'tmpl_conflict_waiver',
    name: 'Formal Conflict of Interest Waiver & Ethical Wall Certificate',
    category: 'Ethics & Compliance',
    description: 'Model Rule 1.7 / 1.9 waiver certificate documenting informed consent and institutional screening measures.',
    placeholders: ['FIRM_NAME', 'CLIENT_NAME', 'MATTER_NUMBER', 'PARTNER_NAME', 'JURISDICTION', 'EXECUTION_DATE'],
    complexity: 'Advanced',
    estMinutes: 7,
    tags: ['Model Rule 1.7', 'Ethical Wall', 'Ethics', 'Conflict Clearance'],
    lastUpdated: '2026-09-12',
    sampleContent: `CERTIFICATE OF ETHICAL WALL & CONFLICT CLEARANCE

MATTER DOCKET: {{MATTER_NUMBER}}
FIRM: {{FIRM_NAME}}
JURISDICTION: {{JURISDICTION}}

Pursuant to ABA Model Rules 1.7, 1.9, and 1.10 of the Rules of Professional Conduct:

1. Prior to commencing representation of {{CLIENT_NAME}} regarding Matter #{{MATTER_NUMBER}}, Counsel conducted an automated multi-tenant fuzzy search across all active and historical client databases.
2. Informed Written Consent: Client {{CLIENT_NAME}} was advised in writing of potential positional adversity and has voluntarily executed this informed consent waiver.
3. Institutional Ethical Wall Screen:
   - Screened personnel are prohibited from discussing confidential strategy regarding this matter.
   - Electronic permissions in the DMS are restricted with cryptographic access tokens.
   - Screened attorneys shall receive no direct financial apportionment from fees derived from this matter.

Certified and sealed on {{EXECUTION_DATE}}:
By: {{PARTNER_NAME}}, Managing Partner & Ethics Counsel
{{FIRM_NAME}}`,
  },
  {
    id: 'tmpl_settlement_release',
    name: 'Global Settlement Agreement & Mutual General Release',
    category: 'Settlement',
    description: 'Final dispute resolution agreement with mutual covenants not to sue, confidentiality obligations, and dismissal with prejudice.',
    placeholders: ['CLIENT_NAME', 'ADVERSE_PARTY', 'MATTER_NUMBER', 'SETTLEMENT_AMOUNT', 'JURISDICTION', 'EXECUTION_DATE'],
    complexity: 'Comprehensive',
    estMinutes: 10,
    tags: ['Settlement', 'General Release', 'Dismissal', 'Dispute Resolution'],
    lastUpdated: '2026-09-14',
    sampleContent: `FULL AND FINAL SETTLEMENT AGREEMENT & MUTUAL RELEASE

THIS SETTLEMENT AGREEMENT is entered into on {{EXECUTION_DATE}} by {{CLIENT_NAME}} and {{ADVERSE_PARTY}} to compromise and terminate all claims in Matter #{{MATTER_NUMBER}}.

1. SETTLEMENT CONSIDERATION:
In consideration of the mutual covenants herein, {{ADVERSE_PARTY}} agrees to pay the sum of \${{SETTLEMENT_AMOUNT}} into the designated escrow account within seven (7) business days.

2. MUTUAL GENERAL RELEASE:
Upon receipt of cleared funds, each party releases and discharges the other from all claims, demands, liabilities, and causes of action arising out of or related to Matter #{{MATTER_NUMBER}}.

3. DISMISSAL WITH PREJUDICE:
Counsel for both parties shall promptly execute and file a Stipulation of Dismissal With Prejudice, each party bearing its own attorney's fees and costs.

4. GOVERNING LAW:
This Agreement shall be construed and governed in accordance with the laws of {{JURISDICTION}}.

Agreed and executed:
{{CLIENT_NAME}}: __________________________
{{ADVERSE_PARTY}}: __________________________`,
  },
  {
    id: 'tmpl_power_attorney',
    name: 'General Durable Power of Attorney & Healthcare Proxy',
    category: 'Family & Estate',
    description: 'Statutory durable power of attorney appointing attorney-in-fact for financial, legal, and fiduciary administration.',
    placeholders: ['CLIENT_NAME', 'ATTORNEY_IN_FACT', 'JURISDICTION', 'EXECUTION_DATE'],
    complexity: 'Standard',
    estMinutes: 5,
    tags: ['Estate', 'Power of Attorney', 'Fiduciary', 'Durable'],
    lastUpdated: '2026-09-10',
    sampleContent: `GENERAL DURABLE POWER OF ATTORNEY

STATE/JURISDICTION: {{JURISDICTION}}

KNOW ALL PERSONS BY THESE PRESENTS that I, {{CLIENT_NAME}}, hereby appoint {{ATTORNEY_IN_FACT}} as my true and lawful Attorney-in-Fact ("Agent").

1. POWERS GRANTED:
My Agent shall have full authority to act in my name, place, and stead regarding:
(a) Banking and trust transactions;
(b) Real and personal property transactions;
(c) Legal, judicial, and tax representation before courts and revenue authorities;
(d) Business operations and contracts.

2. DURABILITY PROVISION:
This Power of Attorney is durable and shall not be affected by my subsequent disability, incapacity, or mental incompetence.

Executed under seal on {{EXECUTION_DATE}}:
Principal: {{CLIENT_NAME}}
Witness: __________________________`,
  },
];

export const DEFAULT_AI_PROMPTS = [
  {
    label: 'Risk & Redline Audit',
    icon: 'ShieldAlert',
    category: 'risk',
    prompt: 'Analyze this document for high-risk legal exposures: unreciprocal indemnities, vague termination clauses, uncapped damages, and jurisdictional traps.',
  },
  {
    label: 'Client Trust & Rule 1.15 Compliance',
    icon: 'Scale',
    category: 'compliance',
    prompt: 'Check whether this document strictly conforms to ABA Model Rule 1.15 and state bar standards on zero-commingling, retainer accounting, and refundability.',
  },
  {
    label: 'Draft Pro-Client Alternative Clause',
    icon: 'FileCode',
    category: 'drafting',
    prompt: 'Draft a balanced, pro-client limitation of liability clause capped at 12 months of paid fees with reciprocal consequential damage disclaimers.',
  },
  {
    label: 'Executive Plain-English Brief',
    icon: 'Sparkles',
    category: 'summary',
    prompt: 'Translate this legal document into an executive summary for the client: key obligations, payment triggers, deadlines, and potential liabilities.',
  },
  {
    label: 'Cross-Examination Questions',
    icon: 'Crosshair',
    category: 'discovery',
    prompt: 'Generate 5 razor-sharp cross-examination questions testing the factual inconsistencies and chain-of-custody gaps in this pleading/affidavit.',
  },
];

export const INITIAL_AI_MESSAGES: AICoCounselMessage[] = [
  {
    id: 'msg_01',
    role: 'assistant',
    timestamp: '10:30 AM',
    text: `Greetings Counselor. I am your **SmartDoc Legal AI Co-Counsel**. I have indexed your firm's document vault, current active case matters, and State Bar / ABA Model Rules.

How can I assist you with this document? You can select a pre-built legal audit or ask me to draft, redline, or evaluate specific clauses.`,
    category: 'summary',
  },
];
