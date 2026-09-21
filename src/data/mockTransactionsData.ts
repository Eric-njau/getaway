export interface FirmExpense {
  id: string;
  referenceNumber: string;
  date: string;
  payee: string;
  category: 'Chambers Lease & Rent' | 'Court & Registry Fees' | 'Legal Tech & Subscriptions' | 'Expert Retainers' | 'Bar Dues & Insurance' | 'Office & Utilities' | 'Travel & Deposition';
  account: string;
  amount: number;
  taxDeductible: boolean;
  status: 'Approved' | 'Pending' | 'Paid';
  notes: string;
  authorizedBy: string;
}

export interface FirmDeposit {
  id: string;
  referenceNumber: string;
  date: string;
  depositor: string;
  matterNumber?: string;
  matterTitle?: string;
  account: string;
  paymentMethod: 'Wire Transfer' | 'ACH Direct' | 'Certified Cheque' | 'Credit Card' | 'RTGS';
  amount: number;
  type: 'Trust Retainer' | 'Earned Fee Settlement' | 'Escrow Holding' | 'Capital Injection';
  status: 'Cleared' | 'Processing' | 'Pending Verification';
  authorizedBy: string;
  notes: string;
}

export interface FirmTransfer {
  id: string;
  referenceNumber: string;
  date: string;
  fromAccount: string;
  toAccount: string;
  amount: number;
  type: 'IOLTA Earned Fee Drawdown' | 'Disbursement Reimbursement' | 'Escrow Stakeholder Release' | 'Inter-Account Liquidity' | 'Client Settlement Payout';
  matterNumber?: string;
  authorizedBy: string;
  status: 'Completed' | 'Scheduled' | 'Pending Audit';
  complianceCheck: boolean;
  notes: string;
}

export interface FirmBankAccount {
  id: string;
  name: string;
  accountNumber: string;
  bankName: string;
  type: 'Operating' | 'IOLTA Trust' | 'Escrow' | 'Cash / Vault';
  balance: number;
  currency: string;
  lastReconciled: string;
  status: 'Active' | 'Synced' | 'Action Needed';
  glCode: string;
  description: string;
}

export const INITIAL_EXPENSES: FirmExpense[] = [
  {
    id: 'exp-001',
    referenceNumber: 'EXP-2026-0412',
    date: '2026-09-18',
    payee: 'Apex Financial Tower Chambers Ltd',
    category: 'Chambers Lease & Rent',
    account: 'JPMorgan Chase Operating Checking (#4892)',
    amount: 18500,
    taxDeductible: true,
    status: 'Paid',
    notes: 'Monthly executive chambers lease & boardroom maintenance.',
    authorizedBy: 'Alexander Vano, Esq.',
  },
  {
    id: 'exp-002',
    referenceNumber: 'EXP-2026-0413',
    date: '2026-09-17',
    payee: 'Supreme Court & High Court Milimani Registry',
    category: 'Court & Registry Fees',
    account: 'JPMorgan Chase Operating Checking (#4892)',
    amount: 4250,
    taxDeductible: true,
    status: 'Paid',
    notes: 'Statutory filing and registry lodgement for Commercial Div Case #0142.',
    authorizedBy: 'Faith Odhiambo, Adv.',
  },
  {
    id: 'exp-003',
    referenceNumber: 'EXP-2026-0414',
    date: '2026-09-15',
    payee: 'Thomson Reuters Westlaw & LexisNexis',
    category: 'Legal Tech & Subscriptions',
    account: 'JPMorgan Chase Operating Checking (#4892)',
    amount: 6800,
    taxDeductible: true,
    status: 'Paid',
    notes: 'Global case law search database subscription & AI citecheck licenses.',
    authorizedBy: 'Alexander Vano, Esq.',
  },
  {
    id: 'exp-004',
    referenceNumber: 'EXP-2026-0415',
    date: '2026-09-14',
    payee: 'Dr. Marcus Vance, Forensic Economic Analytics',
    category: 'Expert Retainers',
    account: 'JPMorgan Chase Operating Checking (#4892)',
    amount: 12000,
    taxDeductible: true,
    status: 'Approved',
    notes: 'Expert witness opinion report & valuation model for patent arbitration.',
    authorizedBy: 'Alexander Vano, Esq.',
  },
  {
    id: 'exp-005',
    referenceNumber: 'EXP-2026-0416',
    date: '2026-09-11',
    payee: 'Law Society & Bar Council Regulatory Board',
    category: 'Bar Dues & Insurance',
    account: 'JPMorgan Chase Operating Checking (#4892)',
    amount: 3500,
    taxDeductible: true,
    status: 'Paid',
    notes: 'Annual practicing license renewal and legal education accreditation.',
    authorizedBy: 'Faith Odhiambo, Adv.',
  },
  {
    id: 'exp-006',
    referenceNumber: 'EXP-2026-0417',
    date: '2026-09-08',
    payee: 'Amazon Web Services & Cloudflare Enterprise',
    category: 'Legal Tech & Subscriptions',
    account: 'JPMorgan Chase Operating Checking (#4892)',
    amount: 1850,
    taxDeductible: true,
    status: 'Paid',
    notes: 'HIPAA & ISO-27001 zero-knowledge encrypted cloud matter storage.',
    authorizedBy: 'IT Director Marcus',
  },
  {
    id: 'exp-007',
    referenceNumber: 'EXP-2026-0418',
    date: '2026-09-05',
    payee: 'Nairobi Courier Dispatch & Process Servers Ltd',
    category: 'Court & Registry Fees',
    account: 'JPMorgan Chase Operating Checking (#4892)',
    amount: 920,
    taxDeductible: true,
    status: 'Paid',
    notes: 'Same-day urgent affidavit of service delivery to defense counsels.',
    authorizedBy: 'Alexander Vano, Esq.',
  },
  {
    id: 'exp-008',
    referenceNumber: 'EXP-2026-0419',
    date: '2026-09-02',
    payee: 'Lloyds Underwriters Legal Indemnity Syndicate',
    category: 'Bar Dues & Insurance',
    account: 'JPMorgan Chase Operating Checking (#4892)',
    amount: 14500,
    taxDeductible: true,
    status: 'Paid',
    notes: 'Q3 Professional indemnity coverage ($25M liability ceiling).',
    authorizedBy: 'Alexander Vano, Esq.',
  },
];

export const INITIAL_DEPOSITS: FirmDeposit[] = [
  {
    id: 'dep-001',
    referenceNumber: 'DEP-2026-0891',
    date: '2026-09-19',
    depositor: 'Apex Global Holdings Corp',
    matterNumber: '2026-CORP-0142',
    matterTitle: 'Regulatory Compliance & Statutory Advisory',
    account: 'Citibank IOLTA Client Trust Account (#1190)',
    paymentMethod: 'Wire Transfer',
    amount: 45000,
    type: 'Trust Retainer',
    status: 'Cleared',
    authorizedBy: 'Alexander Vano, Esq.',
    notes: 'Secured retainer advance for antitrust merger defense.',
  },
  {
    id: 'dep-002',
    referenceNumber: 'DEP-2026-0892',
    date: '2026-09-18',
    depositor: 'Meridian Logistics & Maritime Ltd',
    matterNumber: '2026-LIT-0088',
    matterTitle: 'Admiralty Cargo Salvage Arbitration',
    account: 'Standard Chartered Escrow Holding (#7721)',
    paymentMethod: 'RTGS',
    amount: 180000,
    type: 'Escrow Holding',
    status: 'Cleared',
    authorizedBy: 'Faith Odhiambo, Adv.',
    notes: 'Arbitration dispute settlement funds held in escrow pending award.',
  },
  {
    id: 'dep-003',
    referenceNumber: 'DEP-2026-0893',
    date: '2026-09-15',
    depositor: 'Lucy Waithera',
    matterNumber: '2026-CORP-0142',
    matterTitle: 'Corporate Governance Review',
    account: 'Citibank IOLTA Client Trust Account (#1190)',
    paymentMethod: 'Wire Transfer',
    amount: 25000,
    type: 'Trust Retainer',
    status: 'Cleared',
    authorizedBy: 'Faith Odhiambo, Adv.',
    notes: 'Additional retainer allocation for subsidiary registration filings.',
  },
  {
    id: 'dep-004',
    referenceNumber: 'DEP-2026-0894',
    date: '2026-09-12',
    depositor: 'Isaac Nyabuto',
    matterNumber: '2026-PROP-0091',
    matterTitle: 'Land Conveyancing & Title Registration',
    account: 'JPMorgan Chase Operating Checking (#4892)',
    paymentMethod: 'Certified Cheque',
    amount: 58000,
    type: 'Earned Fee Settlement',
    status: 'Cleared',
    authorizedBy: 'Alexander Vano, Esq.',
    notes: 'Full invoice settlement for conveyancing closing services.',
  },
  {
    id: 'dep-005',
    referenceNumber: 'DEP-2026-0895',
    date: '2026-09-08',
    depositor: 'BioGenetics Therapeutics Inc',
    matterNumber: '2026-IP-0031',
    matterTitle: 'Patent Filing & USPTO Prosecution',
    account: 'Citibank IOLTA Client Trust Account (#1190)',
    paymentMethod: 'Wire Transfer',
    amount: 75000,
    type: 'Trust Retainer',
    status: 'Cleared',
    authorizedBy: 'Alexander Vano, Esq.',
    notes: 'Comprehensive cross-border patent prosecution initial retainer.',
  },
  {
    id: 'dep-006',
    referenceNumber: 'DEP-2026-0896',
    date: '2026-09-01',
    depositor: 'Managing Partner Alexander Vano, Esq.',
    account: 'JPMorgan Chase Operating Checking (#4892)',
    paymentMethod: 'ACH Direct',
    amount: 50000,
    type: 'Capital Injection',
    status: 'Cleared',
    authorizedBy: 'Senior Partnership Committee',
    notes: 'Partner equity contribution for international office expansion.',
  },
];

export const INITIAL_TRANSFERS: FirmTransfer[] = [
  {
    id: 'trf-001',
    referenceNumber: 'TRF-2026-0301',
    date: '2026-09-18',
    fromAccount: 'Citibank IOLTA Client Trust Account (#1190)',
    toAccount: 'JPMorgan Chase Operating Checking (#4892)',
    amount: 35000,
    type: 'IOLTA Earned Fee Drawdown',
    matterNumber: '2026-CORP-0142',
    authorizedBy: 'Alexander Vano, Esq.',
    status: 'Completed',
    complianceCheck: true,
    notes: 'Drawdown of earned fees following approved client invoice #INV-0042.',
  },
  {
    id: 'trf-002',
    referenceNumber: 'TRF-2026-0302',
    date: '2026-09-15',
    fromAccount: 'Citibank IOLTA Client Trust Account (#1190)',
    toAccount: 'JPMorgan Chase Operating Checking (#4892)',
    amount: 4250,
    type: 'Disbursement Reimbursement',
    matterNumber: '2026-CORP-0142',
    authorizedBy: 'Faith Odhiambo, Adv.',
    status: 'Completed',
    complianceCheck: true,
    notes: 'Direct reimbursement of advanced Supreme Court registry filing fees.',
  },
  {
    id: 'trf-003',
    referenceNumber: 'TRF-2026-0303',
    date: '2026-09-12',
    fromAccount: 'JPMorgan Chase Operating Checking (#4892)',
    toAccount: 'Standard Chartered Escrow Holding (#7721)',
    amount: 20000,
    type: 'Inter-Account Liquidity',
    authorizedBy: 'Alexander Vano, Esq.',
    status: 'Completed',
    complianceCheck: true,
    notes: 'Firm operational security deposit for escrow platform reserve.',
  },
  {
    id: 'trf-004',
    referenceNumber: 'TRF-2026-0304',
    date: '2026-09-08',
    fromAccount: 'Standard Chartered Escrow Holding (#7721)',
    toAccount: 'JPMorgan Chase Operating Checking (#4892)',
    amount: 15000,
    type: 'Escrow Stakeholder Release',
    matterNumber: '2026-LIT-0088',
    authorizedBy: 'Faith Odhiambo, Adv.',
    status: 'Completed',
    complianceCheck: true,
    notes: 'Approved arbitrator compensation release from escrow deposit.',
  },
];

export const INITIAL_BANK_ACCOUNTS: FirmBankAccount[] = [
  {
    id: 'bank-001',
    name: 'JPMorgan Chase Commercial Operating',
    accountNumber: '**** 4892',
    bankName: 'JPMorgan Chase Bank, N.A.',
    type: 'Operating',
    balance: 480250,
    currency: 'USD',
    lastReconciled: '2026-09-20 18:30',
    status: 'Synced',
    glCode: '1010 - Operating Cash',
    description: 'Primary firm operational account for payroll, disbursements, and supplier invoices.',
  },
  {
    id: 'bank-002',
    name: 'Citibank IOLTA Client Trust Account',
    accountNumber: '**** 1190',
    bankName: 'Citibank Corporate Banking',
    type: 'IOLTA Trust',
    balance: 1240000,
    currency: 'USD',
    lastReconciled: '2026-09-21 09:15',
    status: 'Synced',
    glCode: '1020 - Client Trust Funds',
    description: 'Strictly segregated statutory interest-bearing trust ledger for client retainers.',
  },
  {
    id: 'bank-003',
    name: 'Standard Chartered Escrow Holding',
    accountNumber: '**** 7721',
    bankName: 'Standard Chartered Commercial Bank',
    type: 'Escrow',
    balance: 650000,
    currency: 'USD',
    lastReconciled: '2026-09-20 14:00',
    status: 'Synced',
    glCode: '1030 - Escrow Holdings',
    description: 'Third-party stakeholder accounts for commercial closings and arbitration deposits.',
  },
  {
    id: 'bank-004',
    name: 'Cashier Vault & Petty Cash Ledger',
    accountNumber: '**** 0012',
    bankName: 'In-House Physical Treasury Vault',
    type: 'Cash / Vault',
    balance: 109750,
    currency: 'USD',
    lastReconciled: '2026-09-21 11:00',
    status: 'Active',
    glCode: '1040 - Petty Cash & Cashier',
    description: 'Secured on-site vault funds for court process runners, stamps, and emergency out-of-pocket costs.',
  },
];
