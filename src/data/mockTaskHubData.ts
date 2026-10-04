export type TaskHubStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Deferred'
  | 'Waiting For Someone'
  | 'Complete';

export interface TaskHubItem {
  id: string;
  name: string;
  category: string;
  tags: string[];
  dueDate: string;
  status: TaskHubStatus;
  isOverdue: boolean;
  assignedType: 'everyone' | 'lawyers';
  assignedAvatars?: string[];
  progress: number;
  matterName?: string;
  matterDocket?: string;
  description?: string;
  timeSpentMinutes?: number;
}

export const INITIAL_TASKS_DATA: TaskHubItem[] = [
  // 1. Exact tasks from Screenshot (398) & (399)
  {
    id: 'task-1',
    name: 'MATTERS COMING UP ON 16TH SEPTEMBER 2026',
    category: '-',
    tags: [],
    dueDate: '09.21.2026',
    status: 'Not Started',
    isOverdue: false,
    assignedType: 'lawyers',
    assignedAvatars: ['Adv. Kamau'],
    progress: 10,
    matterName: 'General Court Roll',
    matterDocket: 'CA/NAI/ROLL/2026',
    description: 'Compilation of all scheduled cause list fixtures and milestone hearing confirmations for the High Court.',
    timeSpentMinutes: 0
  },
  {
    id: 'task-2',
    name: 'Mention',
    category: 'Mentions',
    tags: [],
    dueDate: '05.13.2026',
    status: 'Not Started',
    isOverdue: true,
    assignedType: 'everyone',
    progress: 0,
    matterName: 'THE ESTATE OF THE LATE JOSIAH MULI WAMBUA',
    matterDocket: 'ELC/OS/089/2023',
    description: 'Pre-trial conference mention before the Deputy Registrar to confirm compliance with discovery orders.',
    timeSpentMinutes: 0
  },
  {
    id: 'task-3',
    name: 'Client Onboarding',
    category: '-',
    tags: [],
    dueDate: '05.06.2026',
    status: 'Waiting For Someone',
    isOverdue: true,
    assignedType: 'everyone',
    progress: 40,
    matterName: 'Kikuyu Escarpment Survey Injunction',
    matterDocket: 'ELC/NAI/991/2025',
    description: 'Awaiting certified copies of national identity and KRA PIN certificates from lead petitioner.',
    timeSpentMinutes: 45
  },
  {
    id: 'task-4',
    name: 'Case mention',
    category: '-',
    tags: [],
    dueDate: '01.21.2026',
    status: 'Deferred',
    isOverdue: true,
    assignedType: 'everyone',
    progress: 25,
    matterName: 'Athi River Industrial Zone Easement Suit',
    matterDocket: 'ELC/MACH/154/2024',
    description: 'Deferred pending appointment of substitute court surveyor by the County Land Registrar.',
    timeSpentMinutes: 20
  },
  {
    id: 'task-5',
    name: 'Mention',
    category: 'Mentions',
    tags: [],
    dueDate: '09.17.2025',
    status: 'Not Started',
    isOverdue: true,
    assignedType: 'everyone',
    progress: 0,
    matterName: 'Ann v Njoroge',
    matterDocket: 'ELC/210/2025',
    description: 'Virtual mention via Microsoft Teams link to take directions on valuation report.',
    timeSpentMinutes: 0
  },
  {
    id: 'task-6',
    name: 'Court hearing',
    category: '-',
    tags: [],
    dueDate: '08.29.2025',
    status: 'Not Started',
    isOverdue: true,
    assignedType: 'everyone',
    progress: 0,
    matterName: 'Joy V Denno',
    matterDocket: 'BPRT/789/2024',
    description: 'Formal hearing of tenant distress for rent application before Business Premises Rent Tribunal.',
    timeSpentMinutes: 0
  },
  {
    id: 'task-7',
    name: 'Case mention',
    category: '-',
    tags: [],
    dueDate: '03.20.2025',
    status: 'Not Started',
    isOverdue: true,
    assignedType: 'everyone',
    progress: 0,
    matterName: 'Okeyo vs Omwansa',
    matterDocket: 'SUCC/512/2024',
    description: 'Mention to confirm gazette notice publication and absence of caveator objections.',
    timeSpentMinutes: 0
  },
  {
    id: 'task-8',
    name: 'Judgement',
    category: '-',
    tags: [],
    dueDate: '02.21.2025',
    status: 'Not Started',
    isOverdue: true,
    assignedType: 'everyone',
    progress: 0,
    matterName: 'isaac vs max',
    matterDocket: 'COMM/114/2024',
    description: 'Delivery of summary judgment on admission of debt by Milimani Commercial Court.',
    timeSpentMinutes: 0
  },
  {
    id: 'task-9',
    name: 'Hearing by judge James Mueni',
    category: '-',
    tags: [],
    dueDate: '02.18.2025',
    status: 'Not Started',
    isOverdue: true,
    assignedType: 'everyone',
    progress: 0,
    matterName: 'Isaac vs Okeyo',
    matterDocket: 'ELC/MISC/034/2026',
    description: 'Hearing of chamber summons for temporary injunction restraining alienation of parcel.',
    timeSpentMinutes: 0
  },
  {
    id: 'task-10',
    name: 'File Submissions on Constitutional Petition',
    category: 'Pleadings',
    tags: ['Urgent'],
    dueDate: '09.22.2026',
    status: 'In Progress',
    isOverdue: false,
    assignedType: 'lawyers',
    assignedAvatars: ['Adv. Otieno'],
    progress: 65,
    matterName: 'Nakuru Highway Toll Concession',
    matterDocket: 'PET/NAK/015/2025',
    description: 'Finalizing written legal authorities on statutory public participation under Article 10 of Constitution.',
    timeSpentMinutes: 180
  },

  // Remaining tasks totaling 19 items (matching the top cards: 14 Not Started, 1 In Progress, 1 Deferred, 1 Waiting, 2 Complete)
  {
    id: 'task-11',
    name: 'Serve Interrogatories on Respondent Advocate',
    category: 'Discovery',
    tags: [],
    dueDate: '09.24.2026',
    status: 'Not Started',
    isOverdue: false,
    assignedType: 'everyone',
    progress: 0,
    matterName: 'Standard Chartered Bank Guarantee Suit',
    matterDocket: 'COMM/710/2026',
    description: 'Personal service of interrogatories to Hamilton Harrison & Mathews Advocates.',
    timeSpentMinutes: 0
  },
  {
    id: 'task-12',
    name: 'Requisition Registry File from Archives',
    category: 'Registry',
    tags: [],
    dueDate: '09.25.2026',
    status: 'Not Started',
    isOverdue: false,
    assignedType: 'everyone',
    progress: 0,
    matterName: 'Limuru Tea Plantations Title Rectification',
    matterDocket: 'ELC/KMB/312/2025',
    description: 'Formal search requisition at Kiambu Lands Registry for original deed plan.',
    timeSpentMinutes: 0
  },
  {
    id: 'task-13',
    name: 'Draft Witness Statement of Surveyor Kiprop',
    category: 'Pleadings',
    tags: [],
    dueDate: '09.28.2026',
    status: 'Not Started',
    isOverdue: false,
    assignedType: 'lawyers',
    assignedAvatars: ['Adv. Kiprop'],
    progress: 15,
    matterName: 'Geo-Masters Surveyors vs KeNHA',
    matterDocket: 'HCCC/COMM/412/2024',
    description: 'Detailed statement explaining GPS trigonometric beacon displacement measurements.',
    timeSpentMinutes: 30
  },
  {
    id: 'task-14',
    name: 'Deposit Security for Costs in Escrow',
    category: 'Finance',
    tags: ['Client Trust'],
    dueDate: '10.28.2026',
    status: 'Not Started',
    isOverdue: false,
    assignedType: 'everyone',
    progress: 0,
    matterName: 'Naivasha Basin Geothermal Concession',
    matterDocket: 'ARB/KEN/011/2025',
    description: 'Wire Ksh 350,000 tribunal security for costs from Client Trust Account.',
    timeSpentMinutes: 0
  },
  {
    id: 'task-15',
    name: 'Schedule Site Visit with County Surveyor',
    category: 'Inspection',
    tags: [],
    dueDate: '11.05.2026',
    status: 'Not Started',
    isOverdue: false,
    assignedType: 'everyone',
    progress: 0,
    matterName: 'Kiambu Road Residential Easement',
    matterDocket: 'ELC/KMB/177/2025',
    description: 'Coordinate physical visit with Kiambu County Physical Planning Department.',
    timeSpentMinutes: 0
  },
  {
    id: 'task-16',
    name: 'Draft Bill of Costs for Taxation',
    category: 'Billing',
    tags: [],
    dueDate: '11.12.2026',
    status: 'Not Started',
    isOverdue: false,
    assignedType: 'lawyers',
    assignedAvatars: ['Adv. Muthoni'],
    progress: 10,
    matterName: 'Telecommunications Mast Lease Dispute',
    matterDocket: 'COMM/451/2024',
    description: 'Party and party bill of costs under Schedule 6 of Advocates Remuneration Order.',
    timeSpentMinutes: 15
  },
  {
    id: 'task-17',
    name: 'Prepare Chronology of Title Documents',
    category: 'Discovery',
    tags: [],
    dueDate: '11.19.2026',
    status: 'Not Started',
    isOverdue: false,
    assignedType: 'everyone',
    progress: 0,
    matterName: 'Tatu City Commercial Plot Conveyance',
    matterDocket: 'ELC/RND/088/2025',
    description: 'Indexed bundle of transfers, land control board consents, and rates clearance certificates.',
    timeSpentMinutes: 0
  },
  {
    id: 'task-18',
    name: 'Obtain Certified Decree from Court Registry',
    category: 'Post-Trial',
    tags: [],
    dueDate: '08.15.2026',
    status: 'Complete',
    isOverdue: false,
    assignedType: 'lawyers',
    assignedAvatars: ['Adv. Kamau'],
    progress: 100,
    matterName: 'Malindi Marine Park Injunction',
    matterDocket: 'ELC/MLD/044/2024',
    description: 'Sealed and signed decree extracted and served upon National Environment Management Authority.',
    timeSpentMinutes: 60
  },
  {
    id: 'task-19',
    name: 'Lodge Caveat at Lands Office',
    category: 'Filings',
    tags: ['Protective'],
    dueDate: '08.20.2026',
    status: 'Complete',
    isOverdue: false,
    assignedType: 'everyone',
    progress: 100,
    matterName: 'Wanjiku vs Kariuki Succession',
    matterDocket: 'SUCC/671/2025',
    description: 'Registrar restriction successfully registered against Title No. KIAMBU/MUGUGA/1102.',
    timeSpentMinutes: 90
  }
];
