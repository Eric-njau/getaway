export type UserRole = 'Partner' | 'Associate' | 'Paralegal' | 'Billing Admin' | 'Client' | 'Admin';

export interface TenantBranding {
  logoUrl: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  customCss?: string;
  letterheadUrl: string;
  welcomeMessage: string;
  faviconUrl?: string;
}

export interface TenantSettings {
  barRegistrationNumber: string;
  stateJurisdiction: string;
  federalTaxId: string;
  ioltaAccountNumber: string;
  ioltaBankName: string;
  operatingAccountNumber: string;
  operatingBankName: string;
  s3VaultPrefix: string;
  timeIncrementMinutes: number; // default 6 minutes (0.10 hr)
  defaultHourlyRates: {
    Partner: number;
    Associate: number;
    Paralegal: number;
    'Billing Admin': number;
  };
  customFieldsConfig: Array<{
    key: string;
    label: string;
    type: 'text' | 'date' | 'select' | 'number';
    options?: string[];
  }>;
}

export type TenantTier = 'starter' | 'professional' | 'enterprise';
export type DatabaseRoutingMode = 'shared_pool' | 'dedicated_instance';

export interface DatabaseRoutingConfig {
  mode: DatabaseRoutingMode;
  poolerHost: string;
  databaseName: string;
  connectionPoolSize: number;
  activeClients: number;
  poolMultiplexRatio: string;
  pgBouncerMode: 'transaction' | 'session';
  connectionString: string;
  isDedicated: boolean;
  allocatedMemory: string;
  qps: number;
  region: string;
  dedicatedClusterId?: string;
  lastMigrationAt?: string;
  isHotSwappable: boolean;
}

export interface DomainRoutingConfig {
  subdomain: string;
  wildcardHost: string;
  customDomain?: string;
  cnameTarget: string;
  cnameStatus: 'verified' | 'pending' | 'propagating';
  sslStatus: 'active' | 'provisioning' | 'pending_dns' | 'expired';
  sslProvider: 'Cloudflare Edge SSL' | "Let's Encrypt Universal" | 'Vercel Edge API';
  sslExpiresAt?: string;
  dnsVerificationTxt: string;
  edgePop: string;
  tlsVersion: string;
  latencyMs: number;
}

export interface Tenant {
  id: string;
  firmName: string;
  slug: string;
  customDomain?: string;
  status: 'active' | 'provisioning' | 'suspended';
  tier?: TenantTier;
  branding: TenantBranding;
  settings: TenantSettings;
  createdAt: string;
  databaseRouting?: DatabaseRoutingConfig;
  domainRouting?: DomainRoutingConfig;
}

export interface User {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  role: UserRole;
  isActive?: boolean;
  avatarUrl?: string;
  barNumber?: string;
  rate?: number;
  mfaEnabled?: boolean;
  lastLogin?: string;
}

export interface Party {
  id: string;
  name: string;
  role: 'Plaintiff' | 'Defendant' | 'Opposing Counsel' | 'Witness' | 'Subsidiary' | 'Corporate Affiliate' | 'Client' | 'Other';
  isAdverse: boolean;
  notes?: string;
  contactEmail?: string;
}

export interface CourtMilestone {
  id: string;
  title: string;
  date: string;
  status: 'pending' | 'completed' | 'urgent';
  judge?: string;
  courtroom?: string;
}

export interface Matter {
  id: string;
  tenantId: string;
  matterNumber: string;
  lrNumber?: string;
  acreage?: string;
  auditState?: 'EDITED' | 'APPROVED' | 'PENDING' | 'FLAGGED';
  clientIdNumber?: string;
  clientPhone?: string;
  surveyPlanUrl?: string;
  title: string;
  practiceArea: string;
  clientId: string;
  clientName: string;
  status: 'Active' | 'Pending Conflict Clearance' | 'Closed' | 'Settled';
  assignedCounsel: Array<{ id: string; name: string; role: UserRole }>;
  parties: Party[];
  courtMilestones: CourtMilestone[];
  conflictStatus: 'Cleared' | 'Pending Review' | 'Flagged Conflict';
  conflictClearedBy?: string;
  conflictClearedAt?: string;
  openedDate: string;
  customFields: Record<string, any>;
  trustBalance: number;
  operatingBalance: number;
  unbilledWIP: number;
}

export interface ConflictCheckItem {
  id: string;
  searchedTerm: string;
  matchName: string;
  matchType: 'Client' | 'Adverse Party' | 'Witness' | 'Subsidiary' | 'Former Opponent';
  matterNumber: string;
  matterTitle: string;
  similarityScore: number; // 0 - 100%
  riskLevel: 'HIGH' | 'MEDIUM' | 'LOW';
  details: string;
}

export interface TimeEntry {
  id: string;
  tenantId: string;
  matterId: string;
  matterNumber: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  date: string;
  durationMinutes: number; // Raw seconds converted to 6-minute increment
  billableHours: number; // e.g. 0.3 for 18 min
  hourlyRate: number;
  amount: number;
  activityCode: string; // e.g., A103 (Draft/Revise)
  taskCode: string; // e.g., L110 (Fact Investigation)
  description: string;
  status: 'unbilled' | 'invoiced' | 'paid';
  invoiceId?: string;
}

export interface Invoice {
  id: string;
  tenantId: string;
  invoiceNumber: string;
  matterId: string;
  matterNumber: string;
  clientName: string;
  issueDate: string;
  dueDate: string;
  totalFees: number;
  totalExpenses: number;
  totalAmount: number;
  status: 'draft' | 'issued' | 'paid_from_trust' | 'paid_direct';
  lineItems: TimeEntry[];
  ledes1995Raw?: string;
}

export interface TrustTransaction {
  id: string;
  tenantId: string;
  matterId: string;
  matterNumber: string;
  clientName: string;
  date: string;
  amount: number;
  type: 'TRUST_DEPOSIT' | 'EARNED_FEE_DISBURSEMENT' | 'THIRD_PARTY_EXPENSE' | 'CLIENT_REFUND';
  debitAccount: 'IOLTA_TRUST_BANK' | 'OPERATING_CASH_BANK' | 'ACCOUNTS_RECEIVABLE';
  creditAccount: 'CLIENT_TRUST_LIABILITY' | 'LEGAL_FEE_INCOME' | 'IOLTA_TRUST_BANK';
  description: string;
  referenceNumber: string;
  authorizedBy: string;
  invoiceId?: string;
}

export interface CaseTask {
  id: string;
  tenantId: string;
  matterId: string;
  matterNumber?: string;
  matterTitle: string;
  title: string;
  description?: string;
  assignedTo: string;
  dueDate: string;
  priority: 'Urgent' | 'High' | 'Medium' | 'Low';
  status: 'Pending' | 'In Progress' | 'Under Review' | 'Completed';
  category: 'Court Filing' | 'Discovery' | 'Client Meeting' | 'Document Prep' | 'Hearing Prep' | 'Billing';
}

export interface CalendarEvent {
  id: string;
  tenantId: string;
  matterId?: string;
  matterNumber?: string;
  matterTitle?: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  duration?: string;
  location: string;
  judge?: string;
  courtroom?: string;
  type: 'Hearing' | 'Mention' | 'Trial' | 'Mediation' | 'Filing Deadline' | 'Client Conference' | 'Deposition' | 'Task Deadline' | 'Task Milestone';
  attendees: string[];
  notes?: string;
  isUrgent?: boolean;
  isTask?: boolean;
  taskId?: string;
  taskStatus?: string;
  taskCategory?: string;
  taskPriority?: string;
  taskOverdue?: boolean;
  taskProgress?: number;
}

export interface DocumentVersion {
  version: string;
  uploadedAt: string;
  uploadedBy: string;
  fileSize: string;
  notes: string;
  s3Key: string;
}

export interface LegalDocument {
  id: string;
  tenantId: string;
  matterId: string;
  title: string;
  type: 'Pleading' | 'Agreement' | 'Deposition' | 'Discovery' | 'Correspondence';
  currentVersion: string;
  versions: DocumentVersion[];
  s3Prefix: string;
}

export interface DocumentTemplate {
  id: string;
  name: string;
  category: 'Engagement' | 'Litigation' | 'Trust Accounting' | 'Settlement' | 'Corporate' | 'Ethics & Compliance' | 'Family & Estate';
  description: string;
  placeholders: string[];
  sampleContent: string;
  complexity?: 'Standard' | 'Advanced' | 'Comprehensive';
  estMinutes?: number;
  tags?: string[];
  lastUpdated?: string;
}

export interface SmartDocFile {
  id: string;
  tenantId: string;
  title: string;
  fileName: string;
  matterId: string;
  matterNumber: string;
  clientName: string;
  category: 'Pleadings & Motions' | 'Contracts & Agreements' | 'Discovery & Evidence' | 'Retainers & Escrow' | 'Invoices & Billing' | 'Court Orders & Judgments' | 'Internal Memos';
  fileType: 'pdf' | 'docx' | 'txt' | 'scan' | 'xlsx';
  sizeBytes: number;
  currentVersion: string;
  lastModified: string;
  author: string;
  accessLevel: 'Confidential' | 'Privileged' | 'Sealed' | 'Public Filing';
  s3Key: string;
  sha256Hash: string;
  content: string;
  tags: string[];
  isStarred?: boolean;
}

export interface AICoCounselMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  timestamp: string;
  text: string;
  riskLevel?: 'HIGH RISK' | 'ADVISORY' | 'COMPLIANT';
  citations?: string[];
  suggestedClause?: string;
  category?: 'risk' | 'drafting' | 'compliance' | 'summary' | 'discovery';
}

export type SmartDocsSubTab = 'files' | 'templates';

export interface AuditLog {
  id: string;
  tenantId: string;
  userId: string;
  userName: string;
  action: 'RLS_QUERY_EXECUTE' | 'TRUST_TRANSFER' | 'CONFLICT_CLEARED' | 'LEDES_EXPORT' | 'DOCUMENT_VERSION_APPEND' | 'TENANT_BRANDING_UPDATE' | 'LOGIN_AUTHENTICATED';
  resourceType: 'Matter' | 'TrustLedger' | 'Conflict' | 'Invoice' | 'Tenant' | 'Document';
  resourceId: string;
  ipAddress: string;
  timestamp: string;
  details: string;
}

// CRM Suite Types
export type CRMSubTab = 'clients' | 'mailbox' | 'campaigns' | 'leads';

export interface CRMClient {
  id: string;
  tenantId: string;
  name: string;
  entityType: 'Individual' | 'Corporate' | 'Financial Institution' | 'Government Agency' | 'Non-Profit';
  email: string;
  phone: string;
  address: string;
  taxId: string;
  category: 'Corporate' | 'Litigation' | 'Family Law' | 'Real Estate' | 'Intellectual Property';
  status: 'Active' | 'Inactive' | 'Prospect' | 'VIP';
  kycStatus: 'Verified' | 'Pending Verification' | 'High Risk';
  assignedPartner: string;
  portalAccess: boolean;
  totalMatters: number;
  trustBalance: number;
  totalBilled: number;
  outstandingBalance: number;
  joinedDate: string;
  notes?: string;
}

export interface CRMMailboxMessage {
  id: string;
  tenantId: string;
  folder: 'inbox' | 'sent' | 'drafts' | 'starred' | 'archive' | 'trash';
  sender: { name: string; email: string };
  recipient: { name: string; email: string };
  subject: string;
  body: string;
  timestamp: string;
  matterNumber?: string;
  matterTitle?: string;
  clientName?: string;
  isRead: boolean;
  isStarred: boolean;
  hasAttachments: boolean;
  attachmentNames?: string[];
  privileged: boolean;
}

export interface CRMCampaign {
  id: string;
  tenantId: string;
  title: string;
  subject: string;
  audience: 'All Active Clients' | 'Corporate Retainers' | 'Litigation Clients' | 'Real Estate Leads' | 'Past Inactive Clients';
  status: 'Active' | 'Scheduled' | 'Completed' | 'Draft';
  createdDate: string;
  scheduledDate?: string;
  sentCount: number;
  deliveredRate: number;
  openRate: number;
  clickRate: number;
  leadsGenerated: number;
  category: 'Legal Alert' | 'Quarterly Brief' | 'Compliance Notice' | 'Seminar & Event' | 'Firm Announcement';
  content: string;
}

export interface CRMLead {
  id: string;
  tenantId: string;
  name: string;
  company?: string;
  email: string;
  phone: string;
  practiceArea: string;
  estimatedValue: number;
  source: 'Referral' | 'Website Inquiry' | 'LinkedIn' | 'Walk-in' | 'Google Ads' | 'Bar Association';
  intakeDate: string;
  status: 'New Inquiry' | 'Conflict Check' | 'Consultation Scheduled' | 'Proposal Sent' | 'Retained' | 'Disqualified';
  score: 'Hot' | 'Warm' | 'Cold';
  assignedTo: string;
  notes: string;
  conflictCheckStatus: 'Not Run' | 'Passed' | 'Flagged';
}

