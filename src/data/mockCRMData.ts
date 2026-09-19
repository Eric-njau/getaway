import { CRMClient, CRMMailboxMessage, CRMCampaign, CRMLead } from '../types';

export const MOCK_CRM_CLIENTS: CRMClient[] = [
  {
    id: 'cli_01',
    tenantId: 'lex-vanguard-01',
    name: 'Lucy Wanjiku',
    entityType: 'Individual',
    email: 'lucy.wanjiku@ke-holdings.co.ke',
    phone: '+254 722 890 142',
    address: 'Riverside Drive, Villa 14B, Nairobi, Kenya',
    taxId: 'A009182390P',
    category: 'Family Law',
    status: 'Active',
    kycStatus: 'Verified',
    assignedPartner: 'Alexander Vano, Esq.',
    portalAccess: true,
    totalMatters: 2,
    trustBalance: 450000,
    totalBilled: 1250000,
    outstandingBalance: 0,
    joinedDate: '2024-03-12',
    notes: 'Primary petitioner in Milimani Family Division custody and maintenance proceedings. Responsive and prompt on retainer replenishment.',
  },
  {
    id: 'cli_02',
    tenantId: 'lex-vanguard-01',
    name: 'NOVA3 Commercial Holdings Ltd',
    entityType: 'Corporate',
    email: 'legal@nova3group.com',
    phone: '+254 20 449 8100',
    address: 'Delta Corner Towers, 11th Floor, Westlands, Nairobi',
    taxId: 'P051289381X',
    category: 'Real Estate',
    status: 'Active',
    kycStatus: 'Verified',
    assignedPartner: 'Faith Odhiambo, Adv.',
    portalAccess: true,
    totalMatters: 4,
    trustBalance: 2400000,
    totalBilled: 8900000,
    outstandingBalance: 320000,
    joinedDate: '2023-08-20',
    notes: 'Major commercial real estate developer. Active interlocutory injunction before Environment & Land Court.',
  },
  {
    id: 'cli_03',
    tenantId: 'lex-vanguard-01',
    name: 'Global Aero Lessor Corp.',
    entityType: 'Corporate',
    email: 'contracts@globalaerolessors.aero',
    phone: '+1 212 908 4400',
    address: '680 Fifth Avenue, 24th Floor, New York, NY 10019',
    taxId: 'US-EIN-13-894129',
    category: 'Corporate',
    status: 'VIP',
    kycStatus: 'Verified',
    assignedPartner: 'Alexander Vano, Esq.',
    portalAccess: true,
    totalMatters: 3,
    trustBalance: 5800000,
    totalBilled: 14200000,
    outstandingBalance: 0,
    joinedDate: '2022-11-15',
    notes: 'Cross-border aviation leasing and Cape Town Convention cross-collateralization matters.',
  },
  {
    id: 'cli_04',
    tenantId: 'lex-vanguard-01',
    name: 'Minara Homes Development Consortium',
    entityType: 'Corporate',
    email: 'directors@minarahomes.co.ke',
    phone: '+254 711 304 901',
    address: 'Kilimani Business Park, Block C, Nairobi',
    taxId: 'P059918231K',
    category: 'Real Estate',
    status: 'Active',
    kycStatus: 'Verified',
    assignedPartner: 'Faith Odhiambo, Adv.',
    portalAccess: false,
    totalMatters: 1,
    trustBalance: 1200000,
    totalBilled: 3400000,
    outstandingBalance: 180000,
    joinedDate: '2025-01-10',
    notes: 'Title transfer, sectional properties registration, and conveyancing deeds of assignment.',
  },
  {
    id: 'cli_05',
    tenantId: 'lex-vanguard-01',
    name: 'Dr. Kipchoge Mutai',
    entityType: 'Individual',
    email: 'k.mutai@healthresearch.or.ke',
    phone: '+254 733 901 882',
    address: 'Karen Plains Estate, House No. 8, Nairobi',
    taxId: 'A004128930M',
    category: 'Intellectual Property',
    status: 'Prospect',
    kycStatus: 'Pending Verification',
    assignedPartner: 'Alexander Vano, Esq.',
    portalAccess: false,
    totalMatters: 0,
    trustBalance: 0,
    totalBilled: 0,
    outstandingBalance: 0,
    joinedDate: '2026-08-30',
    notes: 'Biomedical patent filing and tech licensing consultation pending conflict clearance.',
  },
  {
    id: 'cli_06',
    tenantId: 'lex-vanguard-01',
    name: 'Stanbic Bank Kenya (Corporate Trust Unit)',
    entityType: 'Financial Institution',
    email: 'trustops@stanbic.com',
    phone: '+254 20 326 8000',
    address: 'Stanbic Centre, Chiromo Road, Westlands, Nairobi',
    taxId: 'P000609381L',
    category: 'Corporate',
    status: 'VIP',
    kycStatus: 'Verified',
    assignedPartner: 'Faith Odhiambo, Adv.',
    portalAccess: true,
    totalMatters: 6,
    trustBalance: 18500000,
    totalBilled: 32000000,
    outstandingBalance: 0,
    joinedDate: '2021-04-01',
    notes: 'Fiduciary escrow agent and institutional debt restructuring trustee advisory.',
  }
];

export const MOCK_CRM_MAILBOX: CRMMailboxMessage[] = [
  {
    id: 'mail_01',
    tenantId: 'lex-vanguard-01',
    folder: 'inbox',
    sender: { name: 'Lucy Wanjiku', email: 'lucy.wanjiku@ke-holdings.co.ke' },
    recipient: { name: 'Alexander Vano, Esq.', email: 'a.vano@lexvanguard.com' },
    subject: 'RE: Hearing Adjournment & Social Welfare Report Status (#2025-FAM-0205)',
    body: `Dear Counsel Vano,

Thank you for attending Court yesterday on my behalf before Lady Justice Koome. 

I have received the Court Attendance Form copy and note the 21-day order for the Children's Department welfare officer. I have already contacted the Milimani welfare registry and scheduled their home visit for Wednesday next week.

Please find attached the updated school assessment transcripts and residential utility receipts you requested for our bundle of documents.

Kind regards,
Lucy Wanjiku`,
    timestamp: '2026-09-19 14:22',
    matterNumber: '2025-FAM-0205',
    matterTitle: 'Lucy Wanjiku vs James Mwangi (Custody & Maintenance)',
    clientName: 'Lucy Wanjiku',
    isRead: false,
    isStarred: true,
    hasAttachments: true,
    attachmentNames: ['School_Assessment_Report_2026.pdf', 'Residential_Utility_Records.pdf'],
    privileged: true,
  },
  {
    id: 'mail_02',
    tenantId: 'lex-vanguard-01',
    folder: 'inbox',
    sender: { name: 'Registrar, Environment & Land Court', email: 'elc.registry@judiciary.go.ke' },
    recipient: { name: 'Faith Odhiambo, Adv.', email: 'f.odhiambo@lexvanguard.com' },
    subject: 'NOTICE: Virtual Hearing Link & Cause List for 2025-ELC-0482',
    body: `ATTENTION: COUNSEL FOR PARTIES

IN THE ENVIRONMENT AND LAND COURT AT NAIROBI
ELC SUIT NO. 2025-ELC-0482
NOVA3 COMMERCIAL HOLDINGS LTD -VS- URBAN DEVELOPMENT CONSORTIUM

Please take notice that the Chamber Summons for Interlocutory Injunction listed for mention on 25th September 2026 will proceed virtually via Microsoft Teams at 09:30 AM.

Meeting ID: 391 029 481 00
Passcode: ELC2026

Both parties are directed to ensure joint pre-trial conference forms are e-filed 48 hours prior.

Deputy Registrar, ELC Milimani.`,
    timestamp: '2026-09-19 11:05',
    matterNumber: '2025-ELC-0482',
    matterTitle: 'NOVA3 Commercial Holdings vs Urban Development Consortium',
    clientName: 'NOVA3 Commercial Holdings Ltd',
    isRead: true,
    isStarred: true,
    hasAttachments: false,
    privileged: false,
  },
  {
    id: 'mail_03',
    tenantId: 'lex-vanguard-01',
    folder: 'inbox',
    sender: { name: 'Michael O’Connor (VP Legal, Global Aero)', email: 'm.oconnor@globalaerolessors.aero' },
    recipient: { name: 'Alexander Vano, Esq.', email: 'a.vano@lexvanguard.com' },
    subject: 'Cape Town Convention Registration Verification - Boeing 737 Dry Lease',
    body: `Alex,

Our Dublin finance team has finalized the Cape Town Convention International Registry filings for Airframe Serial #41289. 

Could you please cross-check the prospective international interest priority with the Kenya Civil Aviation Authority (KCAA) mortgage registry and issue the standard legal opinion letter by Tuesday?

Best regards,
Michael O'Connor
VP Legal & Fleet Transactions`,
    timestamp: '2026-09-18 18:40',
    matterNumber: '2025-CORP-0119',
    matterTitle: 'Global Aero Lessor Corp - Boeing 737 Dry Lease',
    clientName: 'Global Aero Lessor Corp.',
    isRead: true,
    isStarred: false,
    hasAttachments: true,
    attachmentNames: ['IR_Priority_Search_Certificate_41289.pdf'],
    privileged: true,
  },
  {
    id: 'mail_04',
    tenantId: 'lex-vanguard-01',
    folder: 'sent',
    sender: { name: 'Alexander Vano, Esq.', email: 'a.vano@lexvanguard.com' },
    recipient: { name: 'Lucy Wanjiku', email: 'lucy.wanjiku@ke-holdings.co.ke' },
    subject: 'Court Attendance Record & Ruling Directions (#2025-FAM-0205)',
    body: `Dear Lucy,

Please find attached the formal Court Attendance Form detailing today's proceedings before Lady Justice Koome. 

The Court was satisfied with our submissions and has granted interim protective orders pending the comprehensive social welfare assessment. Please review paragraphs 3 and 4 regarding maintenance remittance timelines.

We remain at your service.

Alexander Vano, Lead Advocate
LexVanguard Law Group`,
    timestamp: '2026-09-18 15:30',
    matterNumber: '2025-FAM-0205',
    matterTitle: 'Lucy Wanjiku vs James Mwangi (Custody & Maintenance)',
    clientName: 'Lucy Wanjiku',
    isRead: true,
    isStarred: false,
    hasAttachments: true,
    attachmentNames: ['Court_attendance_form_Milimani.docx'],
    privileged: true,
  },
  {
    id: 'mail_05',
    tenantId: 'lex-vanguard-01',
    folder: 'drafts',
    sender: { name: 'Faith Odhiambo, Adv.', email: 'f.odhiambo@lexvanguard.com' },
    recipient: { name: 'Stanbic Trust Operations', email: 'trustops@stanbic.com' },
    subject: 'DRAFT: Q3 2026 IOLTA Reconciliation & Audit Attestation',
    body: `Dear Stanbic Trust Operations Team,

Pursuant to the Law Society of Kenya Advocates Trust Account Rules and statutory audit mandates, please find our draft quarterly escrow confirmation statement for your certification...`,
    timestamp: '2026-09-19 09:12',
    matterNumber: 'IOLTA-AUDIT',
    matterTitle: 'Institutional Escrow & Trust Audit',
    clientName: 'Stanbic Bank Kenya',
    isRead: true,
    isStarred: false,
    hasAttachments: false,
    privileged: true,
  }
];

export const MOCK_CRM_CAMPAIGNS: CRMCampaign[] = [
  {
    id: 'cmp_01',
    tenantId: 'lex-vanguard-01',
    title: 'Q4 2026 Tax Law & Statutory Finance Act Alert',
    subject: 'Client Briefing: Key Compliance Changes in the 2026 Finance Act',
    audience: 'Corporate Retainers',
    status: 'Completed',
    createdDate: '2026-09-01',
    sentCount: 248,
    deliveredRate: 99.6,
    openRate: 72.4,
    clickRate: 31.8,
    leadsGenerated: 14,
    category: 'Legal Alert',
    content: `Dear Valued Corporate Client,

The 2026 Finance Act has introduced substantial changes to withholding tax brackets, digital service asset declarations, and transfer pricing audit thresholds. 

LexVanguard's Tax & Regulatory Advisory Practice has prepared this comprehensive advisory brief summarizing the operational impacts on cross-border transactions and employee statutory deductions.

Key Highlights:
1. Revised Capital Gains Tax filing timelines (shortened to 15 days post-execution)
2. Enhanced tax credit claims for verified R&D investments
3. Mandatory electronic invoicing integration with statutory clearing engines

To schedule an executive tax impact assessment with our senior partners, please contact our corporate desk.`,
  },
  {
    id: 'cmp_02',
    tenantId: 'lex-vanguard-01',
    title: 'Commercial Land & Sectional Properties Act Seminar',
    subject: 'Invitation: Navigating the Sectional Properties Regulations 2026',
    audience: 'Real Estate Leads',
    status: 'Active',
    createdDate: '2026-09-12',
    scheduledDate: '2026-09-24',
    sentCount: 180,
    deliveredRate: 98.9,
    openRate: 64.5,
    clickRate: 28.0,
    leadsGenerated: 9,
    category: 'Seminar & Event',
    content: `Dear Real Estate Executive,

Join our Real Estate & Infrastructure Practice for an exclusive hybrid roundtable discussing title conversions under the Sectional Properties Act.

Date: Thursday, September 24, 2026
Venue: Radisson Blu Upper Hill & Virtual Broadcast
Key Speakers: Faith Odhiambo, Adv. & National Land Commission Representatives

Topics:
- Conversion of long-term sub-leases into sectional titles
- Resolving communal service charge dispute mechanisms
- Expedited title registration at the ArdhiSasa digital lands portal`,
  },
  {
    id: 'cmp_03',
    tenantId: 'lex-vanguard-01',
    title: 'Annual Estate Planning & Family Wealth Trust Brief',
    subject: 'Protecting Generational Legacies: Family Trust Structures in 2026',
    audience: 'All Active Clients',
    status: 'Scheduled',
    createdDate: '2026-09-15',
    scheduledDate: '2026-10-01',
    sentCount: 520,
    deliveredRate: 0,
    openRate: 0,
    clickRate: 0,
    leadsGenerated: 0,
    category: 'Quarterly Brief',
    content: `Dear Client,

Preserving your wealth requires proactive governance frameworks. Our Private Wealth practice is proud to release our Autumn 2026 Estate & Succession Guide.

Learn about irrevocable family trust options, offshore asset structures, and living trust protections.`,
  },
  {
    id: 'cmp_04',
    tenantId: 'lex-vanguard-01',
    title: 'Cybersecurity & Data Protection Compliance Audit Notice',
    subject: 'Urgent Notice: Mandatory ODPC Annual Registration Audits',
    audience: 'Corporate Retainers',
    status: 'Draft',
    createdDate: '2026-09-18',
    sentCount: 0,
    deliveredRate: 0,
    openRate: 0,
    clickRate: 0,
    leadsGenerated: 0,
    category: 'Compliance Notice',
    content: `Notice to all corporate data controllers regarding upcoming statutory filings under the Data Protection Act...`,
  }
];

export const MOCK_CRM_LEADS: CRMLead[] = [
  {
    id: 'lead_01',
    tenantId: 'lex-vanguard-01',
    name: 'Sarah Kimani',
    company: 'Fintech Solutions Africa Ltd',
    email: 's.kimani@fintechsolutions.africa',
    phone: '+254 700 128 940',
    practiceArea: 'Corporate & Venture Capital',
    estimatedValue: 1800000,
    source: 'Website Inquiry',
    intakeDate: '2026-09-18',
    status: 'Conflict Check',
    score: 'Hot',
    assignedTo: 'Alexander Vano, Esq.',
    notes: 'Series A term sheet review ($4.5M round from international VC). Needs legal due diligence and subscription agreement drafted.',
    conflictCheckStatus: 'Passed',
  },
  {
    id: 'lead_02',
    tenantId: 'lex-vanguard-01',
    name: 'David Ochieng',
    company: 'Apex Logistics Hub Ltd',
    email: 'd.ochieng@apexlogistics.co.ke',
    phone: '+254 722 401 920',
    practiceArea: 'Commercial Litigation',
    estimatedValue: 3200000,
    source: 'Referral',
    intakeDate: '2026-09-17',
    status: 'Consultation Scheduled',
    score: 'Hot',
    assignedTo: 'Faith Odhiambo, Adv.',
    notes: 'High-value breach of freight forwarding contract dispute with cross-border shipping line. Consultation set for Monday.',
    conflictCheckStatus: 'Passed',
  },
  {
    id: 'lead_03',
    tenantId: 'lex-vanguard-01',
    name: 'Beatrice Ndwiga',
    company: 'Ndwiga Family Estate',
    email: 'b.ndwiga@gmail.com',
    phone: '+254 733 819 004',
    practiceArea: 'Probate & Estate Administration',
    estimatedValue: 850000,
    source: 'Walk-in',
    intakeDate: '2026-09-19',
    status: 'New Inquiry',
    score: 'Warm',
    assignedTo: 'Alexander Vano, Esq.',
    notes: 'Grant of letters of administration intestate petition in Machakos High Court. 12-acre parcel distribution.',
    conflictCheckStatus: 'Not Run',
  },
  {
    id: 'lead_04',
    tenantId: 'lex-vanguard-01',
    name: 'Greenfield Solar Power Project',
    company: 'Greenfield Energy Consortium',
    email: 'tenders@greenfieldsolar.energy',
    phone: '+254 20 519 2200',
    practiceArea: 'Energy & Infrastructure',
    estimatedValue: 6500000,
    source: 'LinkedIn',
    intakeDate: '2026-09-14',
    status: 'Proposal Sent',
    score: 'Hot',
    assignedTo: 'Faith Odhiambo, Adv.',
    notes: 'Power Purchase Agreement (PPA) with national utility and land lease negotiations for 40MW solar plant.',
    conflictCheckStatus: 'Passed',
  },
  {
    id: 'lead_05',
    tenantId: 'lex-vanguard-01',
    name: 'Kariuki & Sons Wholesalers',
    company: 'Kariuki Wholesalers Ltd',
    email: 'info@kariukiwholesalers.co.ke',
    phone: '+254 712 998 123',
    practiceArea: 'Commercial Debt Recovery',
    estimatedValue: 450000,
    source: 'Google Ads',
    intakeDate: '2026-09-10',
    status: 'Retained',
    score: 'Warm',
    assignedTo: 'Alexander Vano, Esq.',
    notes: 'Demand letters issued. Retainer fee paid and escrow deposit verified.',
    conflictCheckStatus: 'Passed',
  },
  {
    id: 'lead_06',
    tenantId: 'lex-vanguard-01',
    name: 'Apex Mining Kenya Corp',
    company: 'Apex Mining International',
    email: 'legal@apexmining.com',
    phone: '+254 788 112 009',
    practiceArea: 'Mining & Environmental Law',
    estimatedValue: 4000000,
    source: 'Referral',
    intakeDate: '2026-09-08',
    status: 'Disqualified',
    score: 'Cold',
    assignedTo: 'Faith Odhiambo, Adv.',
    notes: 'Direct conflict of interest with existing client NOVA3 Commercial Holdings. Declined engagement.',
    conflictCheckStatus: 'Flagged',
  }
];
