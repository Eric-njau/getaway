import { TimeEntry, Invoice } from '../types';

export const UTBMS_ACTIVITIES = [
  { code: 'A101', name: 'Plan and prepare for' },
  { code: 'A102', name: 'Research' },
  { code: 'A103', name: 'Draft/revise' },
  { code: 'A104', name: 'Review/analyze' },
  { code: 'A105', name: 'Communicate (in firm)' },
  { code: 'A106', name: 'Communicate (with client)' },
  { code: 'A107', name: 'Communicate (with other outside counsel)' },
  { code: 'A108', name: 'Attend hearing / court proceeding' },
  { code: 'A109', name: 'Participate in deposition' },
];

export const UTBMS_TASKS = [
  { code: 'L110', name: 'Fact Investigation / Development' },
  { code: 'L120', name: 'Analysis / Legal Strategy' },
  { code: 'L210', name: 'Pleadings & Motions to Dismiss' },
  { code: 'L220', name: 'Preliminary Injunctions & Provisional Remedies' },
  { code: 'L310', name: 'Written Discovery & Document Requests' },
  { code: 'L330', name: 'Oral Depositions' },
  { code: 'L410', name: 'Expert Witness Discovery & Reports' },
  { code: 'L510', name: 'Trial Preparation & Exhibit Assembly' },
  { code: 'M100', name: 'Merger Structuring & Due Diligence' },
];

export const MOCK_TIME_ENTRIES: TimeEntry[] = [
  // ==========================================
  // VANO-LAW LLP Time Entries
  // ==========================================
  {
    id: 'time_vano_01',
    tenantId: 'ten_vano_law',
    matterId: 'mat_vano_001',
    matterNumber: '2026-CV-4912',
    userId: 'usr_vano_admin',
    userName: 'Alexander Vano, Esq.',
    userRole: 'Admin',
    date: '2026-09-17',
    durationMinutes: 120, // 2.0 hrs
    billableHours: 2.0,
    hourlyRate: 750,
    amount: 1500,
    activityCode: 'A103',
    taskCode: 'L210',
    description: 'Drafting affirmative defenses and opposition to Defendant Synthetix motion to dismiss under Rule 12(b)(6).',
    status: 'unbilled',
  },
  {
    id: 'time_vano_02',
    tenantId: 'ten_vano_law',
    matterId: 'mat_vano_001',
    matterNumber: '2026-CV-4912',
    userId: 'usr_vano_partner_lit',
    userName: 'Elena Rostova, Esq.',
    userRole: 'Partner',
    date: '2026-09-16',
    durationMinutes: 96, // 1.6 hrs
    billableHours: 1.6,
    hourlyRate: 685,
    amount: 1096,
    activityCode: 'A106',
    taskCode: 'L120',
    description: 'Client strategy conference with General Counsel of Apex Health Holdings regarding litigation hold & discovery custodians.',
    status: 'unbilled',
  },
  {
    id: 'time_vano_03',
    tenantId: 'ten_vano_law',
    matterId: 'mat_vano_002',
    matterNumber: '2026-MA-8810',
    userId: 'usr_vano_assoc',
    userName: 'Marcus Chen, Esq.',
    userRole: 'Associate',
    date: '2026-09-17',
    durationMinutes: 180, // 3.0 hrs
    billableHours: 3.0,
    hourlyRate: 420,
    amount: 1260,
    activityCode: 'A104',
    taskCode: 'M100',
    description: 'Due diligence review of NeuralGrid patent assignments, key founder employment covenants, and open-source licensing liabilities.',
    status: 'unbilled',
  },
  {
    id: 'time_vano_04',
    tenantId: 'ten_vano_law',
    matterId: 'mat_vano_003',
    matterNumber: '2026-IP-1104',
    userId: 'usr_vano_paralegal',
    userName: 'Sarah Jenkins',
    userRole: 'Paralegal',
    date: '2026-09-17',
    durationMinutes: 150, // 2.5 hrs
    billableHours: 2.5,
    hourlyRate: 195,
    amount: 487.5,
    activityCode: 'A101',
    taskCode: 'L410',
    description: 'Assemble Markman tutorial joint appendix, claim charts, and electronic exhibit binders for court submission.',
    status: 'unbilled',
  },

  // Apex Entries
  {
    id: 'time_apex_01',
    tenantId: 'ten_apex_9812a',
    matterId: 'mat_apex_001',
    matterNumber: '2026-LIT-0194',
    userId: 'usr_apex_part_1',
    userName: 'Eleanor Sterling, Esq.',
    userRole: 'Partner',
    date: '2026-09-15',
    durationMinutes: 96,
    billableHours: 1.6,
    hourlyRate: 650,
    amount: 1040,
    activityCode: 'A103',
    taskCode: 'L210',
    description: 'Draft verified complaint for breach of commercial lease covenants.',
    status: 'unbilled',
  },
];

export const MOCK_INVOICES: Invoice[] = [
  {
    id: 'INV-2026-0012',
    tenantId: 'ten_vano_law',
    invoiceNumber: 'INV-2026-0012',
    matterId: 'mat_vano_001',
    matterNumber: '2026-CV-4912',
    clientName: 'Apex Health Holdings, Inc.',
    issueDate: '2026-08-31',
    dueDate: '2026-09-30',
    totalFees: 38500,
    totalExpenses: 2150,
    totalAmount: 40650,
    status: 'paid_from_trust',
    lineItems: [],
  },
];
