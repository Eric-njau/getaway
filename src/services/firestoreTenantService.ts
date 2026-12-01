import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  deleteDoc,
  Unsubscribe,
} from 'firebase/firestore';
import {
  applyActionCode,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  verifyPasswordResetCode,
  type ActionCodeSettings,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth, db, getFinanceAuth, handleFirestoreError, OperationType } from '../firebase';
import {
  Matter,
  SmartDocFile,
  Tenant,
  TimeEntry,
  TrustTransaction,
  User,
  UserRole,
} from '../types';


const ID_REGEX = /^[a-zA-Z0-9_-]{3,80}$/;
const TENANT_ID_REGEX = /^[a-zA-Z0-9_-]{3,64}$/;
const SLUG_REGEX = /^[a-z0-9-]{2,64}$/;

export interface TenantAccessScope {
  role?: UserRole;
  uid?: string;
  email?: string;
  isPlatformOwner?: boolean;
}

function normalizeOptionalEmail(email?: string): string | undefined {
  if (!email) return undefined;
  const clean = email.trim().toLowerCase().slice(0, 254);
  return /^[^@\s/]+@[^@\s/]+\.[^@\s/]+$/.test(clean) ? clean : undefined;
}

function isClientOnlyScope(accessScope?: TenantAccessScope): boolean {
  return Boolean(accessScope && accessScope.role === 'Client' && !accessScope.isPlatformOwner);
}

export type AuthProviderOption = 'google' | 'apple' | 'email';
export type SubscriptionStatus = 'paid' | 'trial' | 'past_due' | 'suspended';

export interface AuthorizedClientRecord {
  email: string;
  displayName: string;
  firmName: string;
  assignedTenantId: string;
  assignedPortalSlug: string;
  role: UserRole;
  subscriptionStatus: SubscriptionStatus;
  status: 'active' | 'revoked';
  allowedProviders: AuthProviderOption[];
  invitedByUid: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PortalDirectoryEntry {
  slug: string;
  tenantId: string;
  firmName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  customDomain?: string;
  allowedProviders: AuthProviderOption[];
  status: Tenant['status'];
  updatedAt: string;
}


export function sanitizeSlug(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned.length >= 2 ? cleaned : `firm-${Date.now().toString(36)}`;
}

export function sanitizeId(input: string, maxLen = 80): string {
  const cleaned = input.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, maxLen);
  return cleaned.length >= 3 ? cleaned : `id_${Date.now()}`;
}

export function resolvePortalSlugFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const querySlug = params.get('portal')?.trim().toLowerCase();
  if (querySlug && SLUG_REGEX.test(querySlug)) {
    return querySlug;
  }

  const host = window.location.hostname.toLowerCase();
  if (
    host !== 'localhost' &&
    !host.endsWith('.run.app') &&
    !host.endsWith('.web.app') &&
    !host.endsWith('.firebaseapp.com')
  ) {
    const parts = host.split('.');
    if (parts.length >= 3 && parts[0] !== 'www' && SLUG_REGEX.test(parts[0])) {
      return parts[0];
    }
  }
  return null;
}

export function buildPortalUrl(slug: string): string {
  if (typeof window === 'undefined') return `/?portal=${slug}`;
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set('portal', slug);
  return url.toString();
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export function isValidTenantInput(firmName: string, slug: string): void {
  if (firmName.trim().length < 2 || firmName.trim().length > 140) {
    throw new Error('Firm name must be between 2 and 140 characters.');
  }
  if (!SLUG_REGEX.test(slug)) {
    throw new Error('Firm slug must be 2-64 lowercase alphanumeric or hyphen characters.');
  }
}

function mapTenantDoc(docId: string, d: Record<string, any>): Tenant {
  return {
    id: String(d.id || docId),
    firmName: String(d.firmName || 'Law Firm'),
    slug: String(d.slug || 'firm'),
    customDomain: d.customDomain ? String(d.customDomain) : undefined,
    status: (d.status as Tenant['status']) || 'active',
    tier: (d.tier as Tenant['tier']) || 'professional',
    branding: d.branding || {
      logoUrl: '',
      primaryColor: '#0038B8',
      secondaryColor: '#0A256B',
      accentColor: '#D97706',
      letterheadUrl: '',
      welcomeMessage: '',
    },
    settings: d.settings || {
      barRegistrationNumber: '',
      stateJurisdiction: '',
      federalTaxId: '',
      trustAccountNumber: '****-****-0001',
      trustBankName: 'Client Trust Bank',
      operatingAccountNumber: '****-****-0002',
      operatingBankName: 'Operating Bank',
      s3VaultPrefix: `s3://vanolaw-vault/${docId}/`,
      timeIncrementMinutes: 6,
      defaultHourlyRates: {
        Partner: 500,
        Associate: 325,
        Paralegal: 165,
        'Billing Admin': 125,
      },
      customFieldsConfig: [],
    },
    createdAt:
      typeof d.createdAt === 'string'
        ? d.createdAt
        : d.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
  };
}

export async function fetchPortalDirectoryEntry(
  slug: string
): Promise<PortalDirectoryEntry | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!SLUG_REGEX.test(cleanSlug)) return null;
  try {
    const snap = await getDoc(doc(db, 'portalDirectory', cleanSlug));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      slug: String(d.slug || cleanSlug),
      tenantId: String(d.tenantId || ''),
      firmName: String(d.firmName || 'Law Firm'),
      primaryColor: String(d.primaryColor || '#0038B8'),
      secondaryColor: String(d.secondaryColor || '#0A256B'),
      accentColor: String(d.accentColor || '#D97706'),
      customDomain: d.customDomain ? String(d.customDomain) : undefined,
      allowedProviders: Array.isArray(d.allowedProviders)
        ? (d.allowedProviders as AuthProviderOption[])
        : ['google', 'apple', 'email'],
      status: (d.status as Tenant['status']) || 'active',
      updatedAt:
        typeof d.updatedAt === 'string'
          ? d.updatedAt
          : d.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
    };
  } catch (err) {
    if (import.meta.env.DEV) {
      console.warn('Could not fetch portal directory entry:', err);
    }
    return null;
  }
}

export async function fetchCallerAuthorizedClient(
  email: string
): Promise<AuthorizedClientRecord | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !normalized.includes('@')) return null;
  try {
    const snap = await getDoc(doc(db, 'authorizedClients', normalized));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      email: String(d.email || normalized),
      displayName: String(d.displayName || normalized),
      firmName: String(d.firmName || ''),
      assignedTenantId: String(d.assignedTenantId || ''),
      assignedPortalSlug: String(d.assignedPortalSlug || ''),
      role: (d.role as UserRole) || 'Admin',
      subscriptionStatus: (d.subscriptionStatus as SubscriptionStatus) || 'paid',
      status: d.status === 'revoked' ? 'revoked' : 'active',
      allowedProviders: Array.isArray(d.allowedProviders)
        ? (d.allowedProviders as AuthProviderOption[])
        : ['google', 'apple', 'email'],
      invitedByUid: String(d.invitedByUid || ''),
      notes: d.notes ? String(d.notes) : undefined,
      createdAt:
        typeof d.createdAt === 'string'
          ? d.createdAt
          : d.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      updatedAt:
        typeof d.updatedAt === 'string'
          ? d.updatedAt
          : d.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
    };
  } catch (err) {
    // Non-authorized users or permission denials should return null cleanly
    if (import.meta.env.DEV) {
      console.warn('Authorized client check returned no active grant:', err);
    }
    return null;
  }
}

export interface UserTenantResolution {
  isOwner: boolean;
  tenants: Tenant[];
  profile: { tenantId: string; role: UserRole; displayName: string } | null;
  authorizedClient: AuthorizedClientRecord | null;
  accessState:
    | 'authorized'
    | 'email_unverified'
    | 'unauthorized_or_unpaid'
    | 'portal_mismatch'
    | 'tenant_suspended'
    | 'needs_owner_workspace';
  accessReason?: string;
}

/**
 * Resolves whether the signed-in user is the platform owner without storing
 * any owner email inside frontend code. Membership is verified strictly
 * server-side via Firestore Security Rules on `/admins/{uid}`.
 */
async function resolvePlatformOwnerAdmin(firebaseUser: FirebaseUser): Promise<{
  isOwner: boolean;
  authorizedClient: AuthorizedClientRecord | null;
}> {
  const uid = firebaseUser.uid;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    if (adminSnap.exists()) {
      return { isOwner: true, authorizedClient: null };
    }
  } catch {
    // Non-admin or read error — continue to verified checks below
  }

  if (!firebaseUser.email || !firebaseUser.emailVerified) {
    return { isOwner: false, authorizedClient: null };
  }

  // If the caller already has a client grant, treat them as a client without
  // attempting an admin bootstrap write.
  const existingClientGrant = await fetchCallerAuthorizedClient(firebaseUser.email);
  if (existingClientGrant) {
    return { isOwner: false, authorizedClient: existingClientGrant };
  }

  // Quietly attempt one-time `/admins/{uid}` bootstrap; Firestore rules only
  // permit this write for the verified platform owner account.
  try {
    await setDoc(doc(db, 'admins', uid), {
      uid,
      role: 'super_admin',
      createdAt: serverTimestamp(),
    });
    return { isOwner: true, authorizedClient: null };
  } catch {
    return { isOwner: false, authorizedClient: null };
  }
}

export async function fetchUserTenants(
  firebaseUser: FirebaseUser,
  requestedPortalSlug?: string | null
): Promise<UserTenantResolution> {
  const uid = firebaseUser.uid;
  const { isOwner, authorizedClient: preloadedClient } =
    await resolvePlatformOwnerAdmin(firebaseUser);

  if (isOwner) {
    let profile: { tenantId: string; role: UserRole; displayName: string } | null = null;
    try {
      const userSnap = await getDoc(doc(db, 'users', uid));
      if (userSnap.exists()) {
        const data = userSnap.data();
        profile = {
          tenantId: String(data.tenantId || ''),
          role: (data.role as UserRole) || 'Admin',
          displayName: String(data.displayName || firebaseUser.displayName || 'Platform Owner'),
        };
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${uid}`);
    }

    const loadedTenants: Tenant[] = [];
    try {
      const snap = await getDocs(query(collection(db, 'tenants')));
      snap.forEach((docSnap) => {
        loadedTenants.push(mapTenantDoc(docSnap.id, docSnap.data()));
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'tenants');
    }

    return {
      isOwner: true,
      tenants: loadedTenants,
      profile,
      authorizedClient: null,
      accessState: loadedTenants.length === 0 ? 'needs_owner_workspace' : 'authorized',
    };
  }

  // Require verified email before evaluating allowlist (matches Firestore rules)
  if (!firebaseUser.email || !firebaseUser.emailVerified) {
    return {
      isOwner: false,
      tenants: [],
      profile: null,
      authorizedClient: null,
      accessState: 'email_unverified',
      accessReason: 'Please verify your email address before signing into your firm portal.',
    };
  }

  // Check Platform Owner Allowlist for paying/authorized client email
  const authorizedClient =
    preloadedClient ?? (await fetchCallerAuthorizedClient(firebaseUser.email));
  if (!authorizedClient) {
    return {
      isOwner: false,
      tenants: [],
      profile: null,
      authorizedClient: null,
      accessState: 'unauthorized_or_unpaid',
      accessReason: `The account ${firebaseUser.email} is not authorized on an active paid subscription. Contact the platform administrator to provision your portal access.`,
    };
  }

  if (
    authorizedClient.status !== 'active' ||
    !['paid', 'trial'].includes(authorizedClient.subscriptionStatus)
  ) {
    return {
      isOwner: false,
      tenants: [],
      profile: null,
      authorizedClient,
      accessState: 'unauthorized_or_unpaid',
      accessReason: `Subscription status for ${firebaseUser.email} is currently "${authorizedClient.subscriptionStatus}" (${authorizedClient.status}). Please renew or contact billing support.`,
    };
  }

  // Enforce unique portal isolation if user opened a specific ?portal=<slug>
  if (
    requestedPortalSlug &&
    requestedPortalSlug.toLowerCase() !== authorizedClient.assignedPortalSlug.toLowerCase()
  ) {
    return {
      isOwner: false,
      tenants: [],
      profile: null,
      authorizedClient,
      accessState: 'portal_mismatch',
      accessReason: `${firebaseUser.email} is authorized for portal "${authorizedClient.firmName}" (?portal=${authorizedClient.assignedPortalSlug}), not "${requestedPortalSlug}".`,
    };
  }

  const assignedTenantId = authorizedClient.assignedTenantId;

  // Claim membership on first sign-in or verify existing membership inside their assigned tenant
  try {
    const memberRef = doc(db, 'tenants', assignedTenantId, 'members', uid);
    const memberSnap = await getDoc(memberRef);
    const displayName = (
      firebaseUser.displayName ||
      authorizedClient.displayName ||
      firebaseUser.email.split('@')[0]
    ).slice(0, 120);

    if (!memberSnap.exists()) {
      await setDoc(memberRef, {
        uid,
        tenantId: assignedTenantId,
        displayName,
        role: authorizedClient.role,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      await setDoc(userRef, {
        uid,
        displayName,
        tenantId: assignedTenantId,
        role: authorizedClient.role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const privateRef = doc(db, 'users', uid, 'private', 'profile');
    const privateSnap = await getDoc(privateRef);
    if (!privateSnap.exists()) {
      await setDoc(privateRef, {
        uid,
        email: firebaseUser.email.toLowerCase().slice(0, 254),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    console.warn('Error claiming tenant membership:', err);
    return {
      isOwner: false,
      tenants: [],
      profile: null,
      authorizedClient,
      accessState: 'tenant_suspended',
      accessReason: 'Could not activate your firm portal membership. Your workspace may be suspended.',
    };
  }

  // Fetch strictly their single assigned tenant document
  try {
    const tenantSnap = await getDoc(doc(db, 'tenants', assignedTenantId));
    if (!tenantSnap.exists()) {
      return {
        isOwner: false,
        tenants: [],
        profile: null,
        authorizedClient,
        accessState: 'tenant_suspended',
        accessReason: 'Assigned firm workspace could not be found.',
      };
    }

    const assignedTenant = mapTenantDoc(tenantSnap.id, tenantSnap.data());
    if (assignedTenant.status !== 'active') {
      return {
        isOwner: false,
        tenants: [],
        profile: null,
        authorizedClient,
        accessState: 'tenant_suspended',
        accessReason: `${assignedTenant.firmName} portal is currently ${assignedTenant.status}.`,
      };
    }

    return {
      isOwner: false,
      tenants: [assignedTenant],
      profile: {
        tenantId: assignedTenant.id,
        role: authorizedClient.role,
        displayName:
          firebaseUser.displayName || authorizedClient.displayName || firebaseUser.email,
      },
      authorizedClient,
      accessState: 'authorized',
    };
  } catch (err) {
    console.warn('Error loading assigned tenant:', err);
    return {
      isOwner: false,
      tenants: [],
      profile: null,
      authorizedClient,
      accessState: 'tenant_suspended',
      accessReason: 'Access to this firm workspace is currently restricted.',
    };
  }
}

export async function provisionIsolatedTenantWorkspace(params: {
  firebaseUser: FirebaseUser;
  firmName: string;
  slug?: string;
  strictSlug?: boolean;
  setAsOwnerActiveTenant?: boolean;
  tier?: Tenant['tier'];
  barRegistrationNumber?: string;
  stateJurisdiction?: string;
  customDomain?: string;
  primaryColor?: string;
  accentColor?: string;
  allowedProviders?: AuthProviderOption[];
  seedInitialMatter?: Matter;
  seedInitialTransaction?: TrustTransaction;
}): Promise<{ tenant: Tenant; appUser: User }> {
  const {
    firebaseUser,
    firmName,
    slug: rawSlug,
    strictSlug = false,
    setAsOwnerActiveTenant = true,
    tier = 'professional',
    barRegistrationNumber = 'BAR-REG-PENDING',
    stateJurisdiction = 'General Jurisdiction',
    customDomain,
    primaryColor = '#0038B8',
    accentColor = '#D97706',
    allowedProviders = ['google', 'apple', 'email'],
    seedInitialMatter,
    seedInitialTransaction,
  } = params;

  const cleanFirmName = firmName.trim().slice(0, 140);
  let cleanSlug = sanitizeSlug(rawSlug || cleanFirmName);
  isValidTenantInput(cleanFirmName, cleanSlug);

  // Ensure portalDirectory slug does not collide with another tenant
  try {
    const existingPortal = await getDoc(doc(db, 'portalDirectory', cleanSlug));
    if (existingPortal.exists()) {
      if (strictSlug) {
        throw new Error(
          `Portal slug "${cleanSlug}" is already in use by another firm. Please choose a different slug.`
        );
      }
      cleanSlug = sanitizeSlug(`${cleanSlug}-${Date.now().toString(36).slice(-4)}`);
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('already in use')) {
      throw err;
    }
  }

  const tenantId = sanitizeId(`ten_${cleanSlug}_${Date.now().toString(36)}`, 64);
  if (!TENANT_ID_REGEX.test(tenantId)) {
    throw new Error('Generated tenant ID failed validation.');
  }

  const uid = firebaseUser.uid;
  const displayName = (
    firebaseUser.displayName ||
    firebaseUser.email?.split('@')[0] ||
    'Managing Partner'
  ).slice(0, 120);
  const email = (firebaseUser.email || `${uid}@vanolaw.com`).slice(0, 254);

  const tenantDoc: Record<string, unknown> = {
    id: tenantId,
    firmName: cleanFirmName,
    slug: cleanSlug,
    status: 'active',
    tier,
    ownerUid: uid,
    memberUids: [uid],
    branding: {
      logoUrl: '',
      primaryColor,
      secondaryColor: '#0A256B',
      accentColor,
      letterheadUrl: '',
      welcomeMessage: `${cleanFirmName}: Isolated Legal Practice Portal.`,
    },
    settings: {
      barRegistrationNumber: barRegistrationNumber.slice(0, 80),
      stateJurisdiction: stateJurisdiction.slice(0, 160),
      federalTaxId: '00-0000000',
      trustAccountNumber: '****-****-1001',
      trustBankName: 'Client Trust Escrow Bank',
      operatingAccountNumber: '****-****-2001',
      operatingBankName: 'Firm Operating Bank',
      s3VaultPrefix: `s3://vanolaw-vault/${tenantId}/`,
      timeIncrementMinutes: 6,
      defaultHourlyRates: {
        Partner: 650,
        Associate: 395,
        Paralegal: 185,
        'Billing Admin': 135,
      },
      customFieldsConfig: [
        { key: 'court_docket_no', label: 'Court Docket Number', type: 'text' },
        { key: 'presiding_judge', label: 'Presiding Judge', type: 'text' },
      ],
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (customDomain && customDomain.trim().length > 0) {
    tenantDoc.customDomain = customDomain.trim().slice(0, 160);
  }

  // Step 1: Create Tenant workspace (Admin-only per rules)
  try {
    await setDoc(doc(db, 'tenants', tenantId), stripUndefinedDeep(tenantDoc));
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `tenants/${tenantId}`);
  }

  // Check existing user/private docs so immutable createdAt is never overwritten
  let userDocExists = false;
  let privateDocExists = false;
  try {
    const [uSnap, pSnap] = await Promise.all([
      getDoc(doc(db, 'users', uid)),
      getDoc(doc(db, 'users', uid, 'private', 'profile')),
    ]);
    userDocExists = uSnap.exists();
    privateDocExists = pSnap.exists();
  } catch {
    // proceed with safe creation defaults
  }

  // Step 2: Register non-PII Portal Directory entry, Tenant Member, and User Profile
  try {
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'portalDirectory', cleanSlug),
      stripUndefinedDeep({
        slug: cleanSlug,
        tenantId,
        firmName: cleanFirmName,
        primaryColor,
        secondaryColor: '#0A256B',
        accentColor,
        customDomain: customDomain?.trim() ? customDomain.trim().slice(0, 160) : undefined,
        allowedProviders,
        status: 'active',
        updatedAt: serverTimestamp(),
      })
    );

    batch.set(doc(db, 'tenants', tenantId, 'members', uid), {
      uid,
      tenantId,
      displayName,
      role: 'Admin',
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (!userDocExists) {
      batch.set(doc(db, 'users', uid), {
        uid,
        displayName,
        tenantId,
        role: 'Admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (setAsOwnerActiveTenant) {
      batch.update(doc(db, 'users', uid), {
        displayName,
        tenantId,
        role: 'Admin',
        updatedAt: serverTimestamp(),
      });
    }

    if (!privateDocExists) {
      batch.set(doc(db, 'users', uid, 'private', 'profile'), {
        uid,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (seedInitialMatter) {
      const mId = sanitizeId(seedInitialMatter.id || `mat_${Date.now()}`, 80);
      batch.set(
        doc(db, 'tenants', tenantId, 'matters', mId),
        stripUndefinedDeep({
          ...seedInitialMatter,
          id: mId,
          tenantId,
          ownerUid: uid,
          title: seedInitialMatter.title.slice(0, 200),
          clientName: seedInitialMatter.clientName.slice(0, 160),
          trustBalance: Math.max(0, Number(seedInitialMatter.trustBalance) || 0),
          operatingBalance: Math.max(0, Number(seedInitialMatter.operatingBalance) || 0),
          unbilledWIP: Math.max(0, Number(seedInitialMatter.unbilledWIP) || 0),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }

    if (seedInitialTransaction) {
      const txId = sanitizeId(seedInitialTransaction.id || `tx_${Date.now()}`, 80);
      batch.set(
        doc(db, 'tenants', tenantId, 'trustTransactions', txId),
        stripUndefinedDeep({
          ...seedInitialTransaction,
          id: txId,
          tenantId,
          ownerUid: uid,
          amount: Math.max(0, Number(seedInitialTransaction.amount) || 0),
          description: seedInitialTransaction.description.slice(0, 500),
          createdAt: serverTimestamp(),
        })
      );
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `tenants/${tenantId}/members/${uid}`);
  }

  const createdTenant: Tenant = {
    id: tenantId,
    firmName: cleanFirmName,
    slug: cleanSlug,
    customDomain: tenantDoc.customDomain as string | undefined,
    status: 'active',
    tier,
    branding: tenantDoc.branding as Tenant['branding'],
    settings: tenantDoc.settings as Tenant['settings'],
    createdAt: new Date().toISOString(),
  };

  const appUser: User = {
    id: uid,
    tenantId,
    name: displayName,
    email,
    role: 'Admin',
    isActive: true,
    rate: 650,
  };

  return { tenant: createdTenant, appUser };
}

export async function authorizeClientAndProvisionPortal(params: {
  ownerUser: FirebaseUser;
  clientEmail: string;
  clientDisplayName: string;
  role: UserRole;
  subscriptionStatus: SubscriptionStatus;
  allowedProviders: AuthProviderOption[];
  notes?: string;
  existingTenant?: Tenant;
  newPortal?: {
    firmName: string;
    slug: string;
    tier: Tenant['tier'];
    primaryColor: string;
    accentColor: string;
    customDomain?: string;
  };
}): Promise<{ clientRecord: AuthorizedClientRecord; tenant: Tenant }> {
  const {
    ownerUser,
    clientEmail,
    clientDisplayName,
    role,
    subscriptionStatus,
    allowedProviders,
    notes,
    existingTenant,
    newPortal,
  } = params;

  const cleanEmail = clientEmail.trim().toLowerCase();
  if (!/^[^@\s/]+@[^@\s/]+\.[^@\s/]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid client email address.');
  }

  let targetTenant: Tenant;
  if (existingTenant) {
    targetTenant = existingTenant;
    // Ensure portalDirectory entry exists for existing tenant
    await setDoc(
      doc(db, 'portalDirectory', existingTenant.slug),
      stripUndefinedDeep({
        slug: existingTenant.slug,
        tenantId: existingTenant.id,
        firmName: existingTenant.firmName,
        primaryColor: existingTenant.branding.primaryColor || '#0038B8',
        secondaryColor: existingTenant.branding.secondaryColor || '#0A256B',
        accentColor: existingTenant.branding.accentColor || '#D97706',
        customDomain: existingTenant.customDomain || undefined,
        allowedProviders: allowedProviders.length > 0 ? allowedProviders : ['google', 'apple', 'email'],
        status: existingTenant.status || 'active',
        updatedAt: serverTimestamp(),
      })
    );
  } else if (newPortal) {
    const provisioned = await provisionIsolatedTenantWorkspace({
      firebaseUser: ownerUser,
      firmName: newPortal.firmName,
      slug: newPortal.slug,
      strictSlug: true,
      setAsOwnerActiveTenant: false,
      tier: newPortal.tier,
      primaryColor: newPortal.primaryColor,
      accentColor: newPortal.accentColor,
      customDomain: newPortal.customDomain,
      allowedProviders: allowedProviders.length > 0 ? allowedProviders : ['google', 'apple', 'email'],
    });
    targetTenant = provisioned.tenant;
  } else {
    throw new Error('Select an existing firm portal or provide details for a new firm portal.');
  }

  const providersToUse: AuthProviderOption[] =
    allowedProviders.length > 0 ? allowedProviders : ['google', 'apple', 'email'];
  const cleanDisplayName =
    clientDisplayName.trim().slice(0, 120) || cleanEmail.split('@')[0];
  const cleanNotes = notes?.trim() ? notes.trim().slice(0, 300) : undefined;

  const clientRef = doc(db, 'authorizedClients', cleanEmail);
  try {
    const existingClientSnap = await getDoc(clientRef);
    if (existingClientSnap.exists()) {
      await updateDoc(
        clientRef,
        stripUndefinedDeep({
          displayName: cleanDisplayName,
          firmName: targetTenant.firmName.slice(0, 140),
          assignedTenantId: targetTenant.id,
          assignedPortalSlug: targetTenant.slug,
          role,
          subscriptionStatus,
          status: 'active',
          allowedProviders: providersToUse,
          notes: cleanNotes,
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await setDoc(
        clientRef,
        stripUndefinedDeep({
          email: cleanEmail,
          displayName: cleanDisplayName,
          firmName: targetTenant.firmName.slice(0, 140),
          assignedTenantId: targetTenant.id,
          assignedPortalSlug: targetTenant.slug,
          role,
          subscriptionStatus,
          status: 'active',
          allowedProviders: providersToUse,
          invitedByUid: ownerUser.uid,
          notes: cleanNotes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `authorizedClients/${cleanEmail}`);
  }

  const clientRecord: AuthorizedClientRecord = {
    email: cleanEmail,
    displayName: cleanDisplayName,
    firmName: targetTenant.firmName,
    assignedTenantId: targetTenant.id,
    assignedPortalSlug: targetTenant.slug,
    role,
    subscriptionStatus,
    status: 'active',
    allowedProviders: providersToUse,
    invitedByUid: ownerUser.uid,
    notes: cleanNotes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return { clientRecord, tenant: targetTenant };
}

export function subscribeAllAuthorizedClients(
  onData: (clients: AuthorizedClientRecord[]) => void
): Unsubscribe {
  const path = 'authorizedClients';
  return onSnapshot(
    query(collection(db, 'authorizedClients')),
    (snap) => {
      const list: AuthorizedClientRecord[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        list.push({
          email: String(d.email || docSnap.id),
          displayName: String(d.displayName || docSnap.id),
          firmName: String(d.firmName || ''),
          assignedTenantId: String(d.assignedTenantId || ''),
          assignedPortalSlug: String(d.assignedPortalSlug || ''),
          role: (d.role as UserRole) || 'Admin',
          subscriptionStatus: (d.subscriptionStatus as SubscriptionStatus) || 'paid',
          status: d.status === 'revoked' ? 'revoked' : 'active',
          allowedProviders: Array.isArray(d.allowedProviders)
            ? (d.allowedProviders as AuthProviderOption[])
            : ['google', 'apple', 'email'],
          invitedByUid: String(d.invitedByUid || ''),
          notes: d.notes ? String(d.notes) : undefined,
          createdAt:
            typeof d.createdAt === 'string'
              ? d.createdAt
              : d.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          updatedAt:
            typeof d.updatedAt === 'string'
              ? d.updatedAt
              : d.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
        });
      });
      list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function updateAuthorizedClientAccess(
  email: string,
  updates: Partial<Pick<AuthorizedClientRecord, 'status' | 'subscriptionStatus' | 'role' | 'allowedProviders' | 'notes'>>
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  const path = `authorizedClients/${cleanEmail}`;
  try {
    await updateDoc(
      doc(db, 'authorizedClients', cleanEmail),
      stripUndefinedDeep({
        ...updates,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function removeAuthorizedClient(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  const path = `authorizedClients/${cleanEmail}`;
  try {
    await deleteDoc(doc(db, 'authorizedClients', cleanEmail));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function updateTenantPortalStatus(
  tenant: Tenant,
  newStatus: Tenant['status']
): Promise<void> {
  const path = `tenants/${tenant.id}`;
  try {
    const portalRef = doc(db, 'portalDirectory', tenant.slug);
    const portalSnap = await getDoc(portalRef);
    const batch = writeBatch(db);
    batch.update(doc(db, 'tenants', tenant.id), {
      status: newStatus,
      updatedAt: serverTimestamp(),
    });
    if (portalSnap.exists()) {
      batch.update(portalRef, {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(
        portalRef,
        stripUndefinedDeep({
          slug: tenant.slug,
          tenantId: tenant.id,
          firmName: tenant.firmName,
          primaryColor: tenant.branding.primaryColor || '#0038B8',
          secondaryColor: tenant.branding.secondaryColor || '#0A256B',
          accentColor: tenant.branding.accentColor || '#D97706',
          customDomain: tenant.customDomain || undefined,
          status: newStatus,
          updatedAt: serverTimestamp(),
        })
      );
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function switchActiveUserTenant(
  uid: string,
  displayName: string,
  tenantId: string,
  role: UserRole = 'Admin'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      tenantId,
      displayName: displayName.slice(0, 120),
      role,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

function mapMatterSnapshotDoc(tenantId: string, docId: string, d: Record<string, any>): Matter {
  return {
    id: String(d.id || docId),
    tenantId: String(d.tenantId || tenantId),
    matterNumber: String(d.matterNumber || ''),
    lrNumber: d.lrNumber ? String(d.lrNumber) : undefined,
    acreage: d.acreage ? String(d.acreage) : undefined,
    surveyPlanUrl: d.surveyPlanUrl ? String(d.surveyPlanUrl) : undefined,
    auditState: d.auditState,
    clientIdNumber: d.clientIdNumber ? String(d.clientIdNumber) : undefined,
    clientPhone: d.clientPhone ? String(d.clientPhone) : undefined,
    clientEmail: d.clientEmail ? String(d.clientEmail) : undefined,
    title: String(d.title || ''),
    practiceArea: String(d.practiceArea || 'General Practice'),
    clientId: String(d.clientId || ''),
    clientName: String(d.clientName || ''),
    status: d.status || 'Active',
    assignedCounsel: Array.isArray(d.assignedCounsel) ? d.assignedCounsel : [],
    parties: Array.isArray(d.parties) ? d.parties : [],
    courtMilestones: Array.isArray(d.courtMilestones) ? d.courtMilestones : [],
    conflictStatus: d.conflictStatus || 'Cleared',
    conflictClearedBy: d.conflictClearedBy ? String(d.conflictClearedBy) : undefined,
    conflictClearedAt: d.conflictClearedAt ? String(d.conflictClearedAt) : undefined,
    openedDate: String(d.openedDate || new Date().toISOString().split('T')[0]),
    customFields: d.customFields || {},
    trustBalance: Number(d.trustBalance) || 0,
    operatingBalance: Number(d.operatingBalance) || 0,
    unbilledWIP: Number(d.unbilledWIP) || 0,
  };
}

export function subscribeTenantMatters(
  tenantId: string,
  onData: (matters: Matter[]) => void,
  accessScope?: TenantAccessScope
): Unsubscribe {
  const path = `tenants/${tenantId}/matters`;
  const colRef = collection(db, 'tenants', tenantId, 'matters');

  if (isClientOnlyScope(accessScope)) {
    const uid = accessScope?.uid || '';
    const email = normalizeOptionalEmail(accessScope?.email);
    const ownedMap = new Map<string, Matter>();
    const emailMap = new Map<string, Matter>();

    const emitMerged = () => {
      const merged = new Map<string, Matter>([...ownedMap, ...emailMap]);
      const list = Array.from(merged.values());
      list.sort((a, b) => b.openedDate.localeCompare(a.openedDate));
      onData(list);
    };

    const unsubs: Unsubscribe[] = [];
    if (uid) {
      const qOwner = query(colRef, where('tenantId', '==', tenantId), where('ownerUid', '==', uid));
      unsubs.push(
        onSnapshot(
          qOwner,
          (snap) => {
            ownedMap.clear();
            snap.forEach((docSnap) => {
              const item = mapMatterSnapshotDoc(tenantId, docSnap.id, docSnap.data());
              ownedMap.set(item.id, item);
            });
            emitMerged();
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, path);
          }
        )
      );
    }

    if (email) {
      const qEmail = query(colRef, where('tenantId', '==', tenantId), where('clientEmail', '==', email));
      unsubs.push(
        onSnapshot(
          qEmail,
          (snap) => {
            emailMap.clear();
            snap.forEach((docSnap) => {
              const item = mapMatterSnapshotDoc(tenantId, docSnap.id, docSnap.data());
              emailMap.set(item.id, item);
            });
            emitMerged();
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, path);
          }
        )
      );
    }

    if (unsubs.length === 0) {
      onData([]);
      return () => undefined;
    }
    return () => {
      unsubs.forEach((u) => u());
    };
  }

  const q = query(colRef);
  return onSnapshot(
    q,
    (snap) => {
      const list: Matter[] = [];
      snap.forEach((docSnap) => {
        list.push(mapMatterSnapshotDoc(tenantId, docSnap.id, docSnap.data()));
      });
      list.sort((a, b) => b.openedDate.localeCompare(a.openedDate));
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

function mapTrustTxSnapshotDoc(tenantId: string, docId: string, d: Record<string, any>): TrustTransaction {
  return {
    id: String(d.id || docId),
    tenantId: String(d.tenantId || tenantId),
    matterId: String(d.matterId || ''),
    matterNumber: String(d.matterNumber || ''),
    clientName: String(d.clientName || ''),
    clientEmail: d.clientEmail ? String(d.clientEmail) : undefined,
    date: String(d.date || ''),
    amount: Number(d.amount) || 0,
    type: d.type,
    debitAccount: d.debitAccount,
    creditAccount: d.creditAccount,
    description: String(d.description || ''),
    referenceNumber: String(d.referenceNumber || ''),
    authorizedBy: String(d.authorizedBy || ''),
    invoiceId: d.invoiceId ? String(d.invoiceId) : undefined,
  };
}

export function subscribeTenantTrustTransactions(
  tenantId: string,
  onData: (txs: TrustTransaction[]) => void,
  accessScope?: TenantAccessScope
): Unsubscribe {
  const path = `tenants/${tenantId}/trustTransactions`;
  const colRef = collection(db, 'tenants', tenantId, 'trustTransactions');

  if (isClientOnlyScope(accessScope)) {
    const uid = accessScope?.uid || '';
    const email = normalizeOptionalEmail(accessScope?.email);
    const ownedMap = new Map<string, TrustTransaction>();
    const emailMap = new Map<string, TrustTransaction>();

    const emitMerged = () => {
      const merged = new Map<string, TrustTransaction>([...ownedMap, ...emailMap]);
      const list = Array.from(merged.values());
      list.sort((a, b) => b.date.localeCompare(a.date));
      onData(list);
    };

    const unsubs: Unsubscribe[] = [];
    if (uid) {
      unsubs.push(
        onSnapshot(
          query(colRef, where('tenantId', '==', tenantId), where('ownerUid', '==', uid)),
          (snap) => {
            ownedMap.clear();
            snap.forEach((docSnap) => {
              const item = mapTrustTxSnapshotDoc(tenantId, docSnap.id, docSnap.data());
              ownedMap.set(item.id, item);
            });
            emitMerged();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, path)
        )
      );
    }
    if (email) {
      unsubs.push(
        onSnapshot(
          query(colRef, where('tenantId', '==', tenantId), where('clientEmail', '==', email)),
          (snap) => {
            emailMap.clear();
            snap.forEach((docSnap) => {
              const item = mapTrustTxSnapshotDoc(tenantId, docSnap.id, docSnap.data());
              emailMap.set(item.id, item);
            });
            emitMerged();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, path)
        )
      );
    }
    if (unsubs.length === 0) {
      onData([]);
      return () => undefined;
    }
    return () => unsubs.forEach((u) => u());
  }

  const q = query(colRef);
  return onSnapshot(
    q,
    (snap) => {
      const list: TrustTransaction[] = [];
      snap.forEach((docSnap) => {
        list.push(mapTrustTxSnapshotDoc(tenantId, docSnap.id, docSnap.data()));
      });
      list.sort((a, b) => b.date.localeCompare(a.date));
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

function mapTimeEntrySnapshotDoc(tenantId: string, docId: string, d: Record<string, any>): TimeEntry {
  return {
    id: String(d.id || docId),
    tenantId: String(d.tenantId || tenantId),
    matterId: String(d.matterId || ''),
    matterNumber: String(d.matterNumber || ''),
    userId: String(d.userId || ''),
    userName: String(d.userName || ''),
    userRole: d.userRole || 'Partner',
    date: String(d.date || ''),
    durationMinutes: Number(d.durationMinutes) || 0,
    billableHours: Number(d.billableHours) || 0,
    hourlyRate: Number(d.hourlyRate) || 0,
    amount: Number(d.amount) || 0,
    activityCode: String(d.activityCode || 'A103'),
    taskCode: String(d.taskCode || 'L110'),
    description: String(d.description || ''),
    status: d.status || 'unbilled',
    invoiceId: d.invoiceId ? String(d.invoiceId) : undefined,
    clientEmail: d.clientEmail ? String(d.clientEmail) : undefined,
  };
}

export function subscribeTenantTimeEntries(
  tenantId: string,
  onData: (entries: TimeEntry[]) => void,
  accessScope?: TenantAccessScope
): Unsubscribe {
  const path = `tenants/${tenantId}/timeEntries`;
  const colRef = collection(db, 'tenants', tenantId, 'timeEntries');

  if (isClientOnlyScope(accessScope)) {
    const uid = accessScope?.uid || '';
    const email = normalizeOptionalEmail(accessScope?.email);
    const ownedMap = new Map<string, TimeEntry>();
    const emailMap = new Map<string, TimeEntry>();

    const emitMerged = () => {
      const merged = new Map<string, TimeEntry>([...ownedMap, ...emailMap]);
      const list = Array.from(merged.values());
      list.sort((a, b) => b.date.localeCompare(a.date));
      onData(list);
    };

    const unsubs: Unsubscribe[] = [];
    if (uid) {
      unsubs.push(
        onSnapshot(
          query(colRef, where('tenantId', '==', tenantId), where('ownerUid', '==', uid)),
          (snap) => {
            ownedMap.clear();
            snap.forEach((docSnap) => {
              const item = mapTimeEntrySnapshotDoc(tenantId, docSnap.id, docSnap.data());
              ownedMap.set(item.id, item);
            });
            emitMerged();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, path)
        )
      );
    }
    if (email) {
      unsubs.push(
        onSnapshot(
          query(colRef, where('tenantId', '==', tenantId), where('clientEmail', '==', email)),
          (snap) => {
            emailMap.clear();
            snap.forEach((docSnap) => {
              const item = mapTimeEntrySnapshotDoc(tenantId, docSnap.id, docSnap.data());
              emailMap.set(item.id, item);
            });
            emitMerged();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, path)
        )
      );
    }
    if (unsubs.length === 0) {
      onData([]);
      return () => undefined;
    }
    return () => unsubs.forEach((u) => u());
  }

  const q = query(colRef);
  return onSnapshot(
    q,
    (snap) => {
      const list: TimeEntry[] = [];
      snap.forEach((docSnap) => {
        list.push(mapTimeEntrySnapshotDoc(tenantId, docSnap.id, docSnap.data()));
      });
      list.sort((a, b) => b.date.localeCompare(a.date));
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export type TenantRecordType =
  | 'caseTask'
  | 'calendarEvent'
  | 'crmClient'
  | 'crmLead'
  | 'crmMailbox'
  | 'crmWhatsapp'
  | 'financeSale'
  | 'financeTransaction'
  | 'smartDoc'
  | 'smartDocChunk'
  | 'backup';

export function subscribeTenantRecords<T = Record<string, unknown>>(
  tenantId: string,
  recordType: TenantRecordType,
  onData: (items: T[]) => void,
  accessScope?: TenantAccessScope
): Unsubscribe {
  const path = `tenants/${tenantId}/records`;
  const colRef = collection(db, 'tenants', tenantId, 'records');

  if (isClientOnlyScope(accessScope)) {
    const uid = accessScope?.uid || '';
    const email = normalizeOptionalEmail(accessScope?.email);
    const ownedMap = new Map<string, T>();
    const emailMap = new Map<string, T>();

    const emitMerged = () => {
      const merged = new Map<string, T>([...ownedMap, ...emailMap]);
      onData(Array.from(merged.values()));
    };

    const unsubs: Unsubscribe[] = [];
    if (uid) {
      unsubs.push(
        onSnapshot(
          query(
            colRef,
            where('tenantId', '==', tenantId),
            where('recordType', '==', recordType),
            where('ownerUid', '==', uid)
          ),
          (snap) => {
            ownedMap.clear();
            snap.forEach((docSnap) => {
              const d = docSnap.data();
              if (d.payload && typeof d.payload === 'object') {
                ownedMap.set(docSnap.id, d.payload as T);
              }
            });
            emitMerged();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, path)
        )
      );
    }
    if (email) {
      unsubs.push(
        onSnapshot(
          query(
            colRef,
            where('tenantId', '==', tenantId),
            where('recordType', '==', recordType),
            where('clientEmail', '==', email)
          ),
          (snap) => {
            emailMap.clear();
            snap.forEach((docSnap) => {
              const d = docSnap.data();
              if (d.payload && typeof d.payload === 'object') {
                emailMap.set(docSnap.id, d.payload as T);
              }
            });
            emitMerged();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, path)
        )
      );
    }
    if (unsubs.length === 0) {
      onData([]);
      return () => undefined;
    }
    return () => unsubs.forEach((u) => u());
  }

  const q = query(colRef, where('recordType', '==', recordType));
  return onSnapshot(
    q,
    (snap) => {
      const items: T[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (d.payload && typeof d.payload === 'object') {
          items.push(d.payload as T);
        }
      });
      onData(items);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function saveTenantRecord<T extends { id: string; clientEmail?: string }>(
  tenantId: string,
  ownerUid: string,
  recordType: TenantRecordType,
  item: T,
  clientEmail?: string
): Promise<void> {
  const id = sanitizeId(item.id, 80);
  const path = `tenants/${tenantId}/records/${id}`;
  const docRef = doc(db, 'tenants', tenantId, 'records', id);
  const normalizedClientEmail = normalizeOptionalEmail(clientEmail || item.clientEmail);
  try {
    const existing = await getDoc(docRef);
    if (existing.exists()) {
      await updateDoc(
        docRef,
        stripUndefinedDeep({
          ...(normalizedClientEmail ? { clientEmail: normalizedClientEmail } : {}),
          payload: { ...item, id, tenantId },
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await setDoc(
        docRef,
        stripUndefinedDeep({
          id,
          tenantId,
          ownerUid,
          ...(normalizedClientEmail ? { clientEmail: normalizedClientEmail } : {}),
          recordType,
          payload: { ...item, id, tenantId },
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteTenantRecord(
  tenantId: string,
  recordId: string
): Promise<void> {
  const id = sanitizeId(recordId, 80);
  const path = `tenants/${tenantId}/records/${id}`;
  try {
    await deleteDoc(doc(db, 'tenants', tenantId, 'records', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

const SINGLE_DOC_PAYLOAD_MAX_CHARS = 350_000;
const CHUNK_SIZE_CHARS = 400_000;
const CHUNKS_PER_BATCH = 5;

export async function saveSmartDocWithChunks(
  tenantId: string,
  ownerUid: string,
  docItem: SmartDocFile,
  clientEmail?: string
): Promise<SmartDocFile> {
  const id = sanitizeId(docItem.id, 80);
  const normalizedClientEmail = normalizeOptionalEmail(clientEmail || docItem.clientEmail);
  const rawDataUrl = docItem.dataUrl || '';
  const rawContent = docItem.content || '';

  if (rawDataUrl.length + rawContent.length <= SINGLE_DOC_PAYLOAD_MAX_CHARS) {
    const cleanDoc: SmartDocFile = {
      ...docItem,
      id,
      tenantId,
      isChunked: false,
      chunkCount: undefined,
      chunkIds: undefined,
      chunkTarget: undefined,
      ...(normalizedClientEmail ? { clientEmail: normalizedClientEmail } : {}),
    };
    await saveTenantRecord(tenantId, ownerUid, 'smartDoc', cleanDoc, normalizedClientEmail);
    return cleanDoc;
  }

  const chunkTarget: 'dataUrl' | 'content' =
    rawDataUrl.length >= rawContent.length ? 'dataUrl' : 'content';
  const sourcePayload = chunkTarget === 'dataUrl' ? rawDataUrl : rawContent;
  const chunks: string[] = [];
  for (let offset = 0; offset < sourcePayload.length; offset += CHUNK_SIZE_CHARS) {
    chunks.push(sourcePayload.slice(offset, offset + CHUNK_SIZE_CHARS));
  }

  const baseId = id.slice(0, 64);
  const chunkIds = chunks.map((_, idx) => sanitizeId(`${baseId}_chk_${idx}`, 80));

  try {
    for (let i = 0; i < chunks.length; i += CHUNKS_PER_BATCH) {
      const batch = writeBatch(db);
      const slice = chunks.slice(i, i + CHUNKS_PER_BATCH);
      slice.forEach((chunkData, offsetIdx) => {
        const chunkIndex = i + offsetIdx;
        const chunkId = chunkIds[chunkIndex];
        batch.set(
          doc(db, 'tenants', tenantId, 'records', chunkId),
          stripUndefinedDeep({
            id: chunkId,
            tenantId,
            ownerUid,
            ...(normalizedClientEmail ? { clientEmail: normalizedClientEmail } : {}),
            recordType: 'smartDocChunk',
            payload: {
              id: chunkId,
              parentId: id,
              chunkIndex,
              chunkData,
            },
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      });
      await batch.commit();
    }

    const manifestDoc: SmartDocFile = {
      ...docItem,
      id,
      tenantId,
      dataUrl: chunkTarget === 'dataUrl' ? undefined : docItem.dataUrl,
      content: chunkTarget === 'content' ? `[Cloud Chunked Document: ${docItem.fileName}]` : rawContent.slice(0, 4000),
      isChunked: true,
      chunkCount: chunkIds.length,
      chunkIds,
      chunkTarget,
      ...(normalizedClientEmail ? { clientEmail: normalizedClientEmail } : {}),
    };

    await saveTenantRecord(tenantId, ownerUid, 'smartDoc', manifestDoc, normalizedClientEmail);
    return manifestDoc;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `tenants/${tenantId}/records/${id}`);
  }
}

export async function loadSmartDocChunks(
  tenantId: string,
  docItem: SmartDocFile
): Promise<SmartDocFile> {
  if (!docItem.isChunked || !docItem.chunkIds || docItem.chunkIds.length === 0) {
    return docItem;
  }
  const path = `tenants/${tenantId}/records/${docItem.id}`;
  try {
    const chunkSnaps = await Promise.all(
      docItem.chunkIds.map((chunkId) =>
        getDoc(doc(db, 'tenants', tenantId, 'records', sanitizeId(chunkId, 80)))
      )
    );
    const parts: string[] = [];
    for (const snap of chunkSnaps) {
      if (!snap.exists()) {
        throw new Error('One or more cloud file segments could not be found.');
      }
      const payload = snap.data()?.payload as { chunkData?: unknown } | undefined;
      if (typeof payload?.chunkData !== 'string') {
        throw new Error('Corrupted cloud file segment.');
      }
      parts.push(payload.chunkData);
    }
    const reassembled = parts.join('');
    if (docItem.chunkTarget === 'content') {
      return { ...docItem, content: reassembled };
    }
    return { ...docItem, dataUrl: reassembled };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function deleteSmartDocWithChunks(
  tenantId: string,
  docId: string,
  chunkIds?: string[]
): Promise<void> {
  const id = sanitizeId(docId, 80);
  const path = `tenants/${tenantId}/records/${id}`;
  try {
    const allIds = [...(chunkIds || []).map((c) => sanitizeId(c, 80)), id];
    for (let i = 0; i < allIds.length; i += 20) {
      const batch = writeBatch(db);
      allIds.slice(i, i + 20).forEach((targetId) => {
        batch.delete(doc(db, 'tenants', tenantId, 'records', targetId));
      });
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createMatterInFirestore(
  tenantId: string,
  ownerUid: string,
  matter: Matter,
  initialTx?: TrustTransaction
): Promise<void> {
  const id = sanitizeId(matter.id, 80);
  if (!ID_REGEX.test(id)) {
    throw new Error('Invalid matter ID.');
  }
  const normalizedClientEmail = normalizeOptionalEmail(matter.clientEmail);
  const path = `tenants/${tenantId}/matters/${id}`;
  try {
    const batch = writeBatch(db);
    const cleanMatter = stripUndefinedDeep({
      ...matter,
      id,
      tenantId,
      ownerUid,
      ...(normalizedClientEmail ? { clientEmail: normalizedClientEmail } : { clientEmail: undefined }),
      matterNumber: matter.matterNumber.trim().slice(0, 64),
      title: matter.title.trim().slice(0, 200),
      practiceArea: matter.practiceArea.trim().slice(0, 120),
      clientId: matter.clientId.trim().slice(0, 80),
      clientName: matter.clientName.trim().slice(0, 160),
      trustBalance: Math.max(0, Number(matter.trustBalance) || 0),
      operatingBalance: Math.max(0, Number(matter.operatingBalance) || 0),
      unbilledWIP: Math.max(0, Number(matter.unbilledWIP) || 0),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'tenants', tenantId, 'matters', id), cleanMatter);

    if (initialTx) {
      const txId = sanitizeId(initialTx.id, 80);
      batch.set(
        doc(db, 'tenants', tenantId, 'trustTransactions', txId),
        stripUndefinedDeep({
          ...initialTx,
          id: txId,
          tenantId,
          ownerUid,
          ...(normalizedClientEmail ? { clientEmail: normalizedClientEmail } : { clientEmail: undefined }),
          matterId: id,
          amount: Math.max(0, Number(initialTx.amount) || 0),
          description: initialTx.description.slice(0, 500),
          createdAt: serverTimestamp(),
        })
      );
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateMatterInFirestore(
  tenantId: string,
  matterId: string,
  updates: Partial<Matter>
): Promise<void> {
  const path = `tenants/${tenantId}/matters/${matterId}`;
  try {
    await updateDoc(
      doc(db, 'tenants', tenantId, 'matters', matterId),
      stripUndefinedDeep({
        ...updates,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function recordTrustTransactionInFirestore(
  tenantId: string,
  ownerUid: string,
  tx: TrustTransaction,
  newTrustBalance: number,
  newOperatingBalance: number
): Promise<void> {
  const txId = sanitizeId(tx.id, 80);
  const normalizedClientEmail = normalizeOptionalEmail(tx.clientEmail);
  const path = `tenants/${tenantId}/trustTransactions/${txId}`;
  try {
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'tenants', tenantId, 'trustTransactions', txId),
      stripUndefinedDeep({
        ...tx,
        id: txId,
        tenantId,
        ownerUid,
        ...(normalizedClientEmail ? { clientEmail: normalizedClientEmail } : { clientEmail: undefined }),
        amount: Math.max(0, Number(tx.amount) || 0),
        description: tx.description.slice(0, 500),
        createdAt: serverTimestamp(),
      })
    );
    batch.update(doc(db, 'tenants', tenantId, 'matters', tx.matterId), {
      trustBalance: Math.max(0, Number(newTrustBalance) || 0),
      operatingBalance: Math.max(0, Number(newOperatingBalance) || 0),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function createTimeEntryInFirestore(
  tenantId: string,
  ownerUid: string,
  entry: TimeEntry,
  newUnbilledWIP: number
): Promise<void> {
  const entryId = sanitizeId(entry.id, 80);
  const normalizedClientEmail = normalizeOptionalEmail(entry.clientEmail);
  const path = `tenants/${tenantId}/timeEntries/${entryId}`;
  try {
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'tenants', tenantId, 'timeEntries', entryId),
      stripUndefinedDeep({
        ...entry,
        id: entryId,
        tenantId,
        ownerUid,
        ...(normalizedClientEmail ? { clientEmail: normalizedClientEmail } : { clientEmail: undefined }),
        durationMinutes: Math.max(0, Number(entry.durationMinutes) || 0),
        billableHours: Math.max(0, Number(entry.billableHours) || 0),
        hourlyRate: Math.max(0, Number(entry.hourlyRate) || 0),
        amount: Math.max(0, Number(entry.amount) || 0),
        description: entry.description.slice(0, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    batch.update(doc(db, 'tenants', tenantId, 'matters', entry.matterId), {
      unbilledWIP: Math.max(0, Number(newUnbilledWIP) || 0),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateTenantInFirestore(
  tenantId: string,
  updates: Partial<Tenant>
): Promise<void> {
  const path = `tenants/${tenantId}`;
  try {
    await updateDoc(
      doc(db, 'tenants', tenantId),
      stripUndefinedDeep({
        ...updates,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export interface FinanceAuthConfig {
  tenantId: string;
  financeUid: string;
  financeEmail: string;
  officerName: string;
  updatedByUid: string;
  createdAt: string;
  updatedAt: string;
}

function mapFinanceAuthError(err: unknown, fallback: string): string {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message : fallback;
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Incorrect Finance email or password.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many failed Finance login attempts. Please wait a few minutes and try again.';
  }
  if (code === 'auth/admin-restricted-operation') {
    return 'Creating a new Finance account is blocked while "Enable create (sign-up)" is unchecked in Firebase Console → Authentication → Settings → User actions. Either re-enable it or create the Finance user first in Authentication → Users.';
  }
  if (code === 'auth/weak-password') {
    return 'Finance password must be at least 8 characters long.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid Finance email address.';
  }
  if (code === 'auth/expired-action-code') {
    return 'This recovery link or code has expired. Please request a new password reset email.';
  }
  if (code === 'auth/invalid-action-code') {
    return 'This recovery link or code is invalid or has already been used.';
  }
  return msg;
}

export async function fetchTenantFinanceAuthConfig(
  tenantId: string
): Promise<FinanceAuthConfig | null> {
  const path = `tenants/${tenantId}/financeConfig/auth`;
  try {
    const snap = await getDoc(doc(db, 'tenants', tenantId, 'financeConfig', 'auth'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      tenantId: String(d.tenantId || tenantId),
      financeUid: String(d.financeUid || ''),
      financeEmail: String(d.financeEmail || ''),
      officerName: String(d.officerName || 'Finance Controller'),
      updatedByUid: String(d.updatedByUid || ''),
      createdAt:
        typeof d.createdAt === 'string'
          ? d.createdAt
          : d.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      updatedAt:
        typeof d.updatedAt === 'string'
          ? d.updatedAt
          : d.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
    };
  } catch (err) {
    console.warn(`Could not read ${path}:`, err);
    return null;
  }
}

export async function provisionSeparateFinanceAccount(params: {
  tenantId: string;
  ownerUid: string;
  portalEmail: string;
  financeEmail: string;
  financePassword: string;
  officerName: string;
}): Promise<FinanceAuthConfig> {
  const { tenantId, ownerUid, portalEmail, financeEmail, financePassword, officerName } = params;
  const cleanFinanceEmail = financeEmail.trim().toLowerCase();
  const cleanPortalEmail = portalEmail.trim().toLowerCase();
  const cleanOfficerName = officerName.trim().slice(0, 120) || 'Finance Controller';

  if (!/^[^@\s/]+@[^@\s/]+\.[^@\s/]+$/.test(cleanFinanceEmail)) {
    throw new Error('Please enter a valid dedicated Finance email address.');
  }
  if (cleanPortalEmail && cleanFinanceEmail === cleanPortalEmail) {
    throw new Error(
      'Your Finance login email must be different from your main portal login email.'
    );
  }
  if (financePassword.length < 8) {
    throw new Error('Finance password must be at least 8 characters long.');
  }

  const financeAuth = await getFinanceAuth();
  let financeUid = '';

  try {
    try {
      const cred = await createUserWithEmailAndPassword(
        financeAuth,
        cleanFinanceEmail,
        financePassword
      );
      financeUid = cred.user.uid;
    } catch (createErr: unknown) {
      const code = (createErr as { code?: string })?.code || '';
      if (code === 'auth/email-already-in-use') {
        const existingCred = await signInWithEmailAndPassword(
          financeAuth,
          cleanFinanceEmail,
          financePassword
        );
        financeUid = existingCred.user.uid;
      } else {
        throw new Error(mapFinanceAuthError(createErr, 'Could not configure Finance account.'));
      }
    }
  } finally {
    await signOut(financeAuth).catch(() => undefined);
  }

  const configRef = doc(db, 'tenants', tenantId, 'financeConfig', 'auth');
  const path = `tenants/${tenantId}/financeConfig/auth`;
  try {
    const existingSnap = await getDoc(configRef);
    if (existingSnap.exists()) {
      await updateDoc(configRef, {
        financeUid,
        financeEmail: cleanFinanceEmail,
        officerName: cleanOfficerName,
        updatedByUid: ownerUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(configRef, {
        tenantId,
        financeUid,
        financeEmail: cleanFinanceEmail,
        officerName: cleanOfficerName,
        updatedByUid: ownerUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }

  return {
    tenantId,
    financeUid,
    financeEmail: cleanFinanceEmail,
    officerName: cleanOfficerName,
    updatedByUid: ownerUid,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function verifySeparateFinanceLogin(params: {
  tenantId: string;
  email: string;
  password: string;
}): Promise<{ email: string; name: string; role: string }> {
  const cleanEmail = params.email.trim().toLowerCase();
  if (!cleanEmail || !params.password) {
    throw new Error('Enter your dedicated Finance email and password.');
  }

  const config = await fetchTenantFinanceAuthConfig(params.tenantId);
  if (!config) {
    throw new Error('Separate Finance login has not been configured for this firm yet.');
  }
  if (cleanEmail !== config.financeEmail.toLowerCase()) {
    throw new Error('Incorrect Finance email or password.');
  }

  const financeAuth = await getFinanceAuth();
  try {
    const cred = await signInWithEmailAndPassword(financeAuth, cleanEmail, params.password);
    if (
      cred.user.uid !== config.financeUid ||
      cred.user.email?.toLowerCase() !== config.financeEmail.toLowerCase()
    ) {
      throw new Error('This account does not match the authorized Finance Vault credential.');
    }
    return {
      email: config.financeEmail,
      name: config.officerName,
      role: 'Billing Admin',
    };
  } catch (err: unknown) {
    throw new Error(mapFinanceAuthError(err, 'Finance verification failed.'));
  } finally {
    await signOut(financeAuth).catch(() => undefined);
  }
}

export interface ParsedRecoveryParams {
  mode: string;
  oobCode: string;
  vault?: 'finance' | 'portal';
  portal?: string;
}

/**
 * Safely extracts Firebase Auth action parameters (`mode`, `oobCode`, `vault`, `portal`)
 * from a pasted recovery link URL or raw oobCode without navigating or executing URLs.
 */
export function extractFirebaseRecoveryParams(rawInput: string): ParsedRecoveryParams | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      let oobCode = parsed.searchParams.get('oobCode')?.trim() || '';
      let mode = parsed.searchParams.get('mode')?.trim() || '';
      let vaultParam = parsed.searchParams.get('vault')?.trim() || '';
      let portal = parsed.searchParams.get('portal')?.trim() || undefined;

      const continueUrlRaw = parsed.searchParams.get('continueUrl');
      if (continueUrlRaw && (!oobCode || !vaultParam || !portal)) {
        try {
          const inner = new URL(continueUrlRaw);
          oobCode = oobCode || inner.searchParams.get('oobCode')?.trim() || '';
          mode = mode || inner.searchParams.get('mode')?.trim() || '';
          vaultParam = vaultParam || inner.searchParams.get('vault')?.trim() || '';
          portal = portal || inner.searchParams.get('portal')?.trim() || undefined;
        } catch {
          // Ignore malformed nested continueUrl
        }
      }

      if (!oobCode) return null;
      return {
        mode: mode || 'resetPassword',
        oobCode,
        vault: vaultParam === 'finance' ? 'finance' : vaultParam === 'portal' ? 'portal' : undefined,
        portal,
      };
    } catch {
      return null;
    }
  }

  // Raw oobCode pasted directly (no whitespace, reasonable length)
  if (/^[A-Za-z0-9_-]{16,512}$/.test(trimmed)) {
    return {
      mode: 'resetPassword',
      oobCode: trimmed,
    };
  }

  return null;
}

export function buildAppRecoveryRedirectUrl(options?: {
  portalSlug?: string | null;
  vault?: 'finance' | 'portal';
}): string | null {
  if (typeof window === 'undefined') return null;
  const origin = window.location.origin;
  if (!/^https?:\/\//i.test(origin)) return null;

  const url = new URL('/', origin);
  if (options?.portalSlug) {
    url.searchParams.set('portal', options.portalSlug);
  }
  if (options?.vault) {
    url.searchParams.set('vault', options.vault);
  }
  if (options?.vault === 'finance') {
    url.searchParams.set('tab', 'finance');
  }
  return url.toString();
}

export interface PasswordResetDispatchResult {
  email: string;
  usedAppRedirect: boolean;
  continueUrl: string | null;
}

const RESET_COOLDOWN_MS = 60_000;

export function getRecoverySendRemainingSeconds(scope: 'portal' | 'finance'): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.sessionStorage.getItem(`vano_reset_cooldown_${scope}`);
    const until = raw ? Number(raw) : 0;
    if (!Number.isFinite(until) || until <= Date.now()) return 0;
    return Math.ceil((until - Date.now()) / 1000);
  } catch {
    return 0;
  }
}

export function markRecoverySendCooldown(scope: 'portal' | 'finance'): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      `vano_reset_cooldown_${scope}`,
      String(Date.now() + RESET_COOLDOWN_MS)
    );
  } catch {
    // Ignore storage unavailability
  }
}

export async function sendFinancePasswordReset(params: {
  tenantId: string;
  financeEmail: string;
  portalEmail?: string;
  portalSlug?: string | null;
  canManageFinanceAuth: boolean;
}): Promise<PasswordResetDispatchResult> {
  if (!params.canManageFinanceAuth) {
    throw new Error('Only a firm administrator can recover or reset Finance Vault credentials.');
  }

  const waitSecs = getRecoverySendRemainingSeconds('finance');
  if (waitSecs > 0) {
    throw new Error(`Please wait ${waitSecs}s before requesting another recovery link.`);
  }

  const cleanEmail = params.financeEmail.trim().toLowerCase();
  const cleanPortalEmail = (params.portalEmail || '').trim().toLowerCase();

  if (!/^[^@\s/]+@[^@\s/]+\.[^@\s/]+$/.test(cleanEmail)) {
    throw new Error('Enter a valid Finance email address first.');
  }
  if (cleanPortalEmail && cleanEmail === cleanPortalEmail) {
    throw new Error(
      `Use your dedicated Finance email, not your main portal email (${params.portalEmail}).`
    );
  }

  const config = await fetchTenantFinanceAuthConfig(params.tenantId);
  markRecoverySendCooldown('finance');

  // Uniform non-enumerating response: if unconfigured or email does not match,
  // do not dispatch a reset email for another address and do not disclose mismatch.
  if (!config || cleanEmail !== config.financeEmail.toLowerCase()) {
    return { email: cleanEmail, usedAppRedirect: true, continueUrl: null };
  }

  const financeAuth = await getFinanceAuth();
  const continueUrl = buildAppRecoveryRedirectUrl({
    portalSlug: params.portalSlug,
    vault: 'finance',
  });

  if (continueUrl) {
    const actionCodeSettings: ActionCodeSettings = {
      url: continueUrl,
      handleCodeInApp: true,
    };
    try {
      await sendPasswordResetEmail(financeAuth, cleanEmail, actionCodeSettings);
      return { email: cleanEmail, usedAppRedirect: true, continueUrl };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/user-not-found') {
        return { email: cleanEmail, usedAppRedirect: true, continueUrl: null };
      }
      if (
        code !== 'auth/unauthorized-continue-uri' &&
        code !== 'auth/invalid-continue-uri' &&
        code !== 'auth/missing-continue-uri'
      ) {
        throw new Error(mapFinanceAuthError(err, 'Could not send Finance password reset email.'));
      }
      // Fall through to standard Firebase hosted recovery link if domain is not allowlisted yet
    }
  }

  try {
    await sendPasswordResetEmail(financeAuth, cleanEmail);
    return { email: cleanEmail, usedAppRedirect: false, continueUrl: null };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/user-not-found') {
      return { email: cleanEmail, usedAppRedirect: false, continueUrl: null };
    }
    throw new Error(mapFinanceAuthError(err, 'Could not send Finance password reset email.'));
  }
}

export async function verifyFinanceRecoveryCode(params: {
  oobCode: string;
  tenantId: string;
  portalEmail?: string;
}): Promise<string> {
  const cleanCode = params.oobCode.trim();
  if (!cleanCode) {
    throw new Error('Enter or paste a valid recovery link or code.');
  }
  if (!params.tenantId) {
    throw new Error('An active firm workspace is required to verify Finance Vault recovery.');
  }

  const config = await fetchTenantFinanceAuthConfig(params.tenantId);
  if (!config) {
    throw new Error('Finance Vault login has not been configured for this firm yet.');
  }

  const financeAuth = await getFinanceAuth();
  try {
    const resolvedEmail = (await verifyPasswordResetCode(financeAuth, cleanCode)).toLowerCase();
    const cleanPortalEmail = (params.portalEmail || '').trim().toLowerCase();
    if (cleanPortalEmail && resolvedEmail === cleanPortalEmail) {
      throw new Error('Portal account recovery links cannot be used in Finance Vault.');
    }
    if (resolvedEmail !== config.financeEmail.toLowerCase()) {
      throw new Error('This recovery link does not belong to this firm’s Finance Vault account.');
    }
    return resolvedEmail;
  } catch (err: unknown) {
    throw new Error(mapFinanceAuthError(err, 'Recovery link or code is invalid or expired.'));
  }
}

export async function confirmFinancePasswordReset(params: {
  oobCode: string;
  newPassword: string;
  tenantId: string;
  portalEmail?: string;
}): Promise<string> {
  const cleanCode = params.oobCode.trim();
  if (!cleanCode) {
    throw new Error('Recovery code is missing.');
  }
  if (!params.tenantId) {
    throw new Error('An active firm workspace is required to reset Finance Vault password.');
  }
  if (params.newPassword.length < 8) {
    throw new Error('New Finance password must be at least 8 characters long.');
  }

  const config = await fetchTenantFinanceAuthConfig(params.tenantId);
  if (!config) {
    throw new Error('Finance Vault login has not been configured for this firm yet.');
  }

  const financeAuth = await getFinanceAuth();
  try {
    const targetEmail = (await verifyPasswordResetCode(financeAuth, cleanCode)).toLowerCase();
    const cleanPortalEmail = (params.portalEmail || '').trim().toLowerCase();
    if (cleanPortalEmail && targetEmail === cleanPortalEmail) {
      throw new Error('Portal account recovery links cannot be used in Finance Vault.');
    }
    if (targetEmail !== config.financeEmail.toLowerCase()) {
      throw new Error('This recovery link does not belong to this firm’s Finance Vault account.');
    }
    await confirmPasswordReset(financeAuth, cleanCode, params.newPassword);
    return targetEmail;
  } catch (err: unknown) {
    throw new Error(mapFinanceAuthError(err, 'Could not reset Finance password.'));
  }
}

export async function verifyPortalRecoveryCode(
  oobCode: string,
  options?: { tenantId?: string }
): Promise<string> {
  const cleanCode = oobCode.trim();
  if (!cleanCode) {
    throw new Error('Recovery code is missing.');
  }
  try {
    const resolvedEmail = (await verifyPasswordResetCode(auth, cleanCode)).toLowerCase();
    if (options?.tenantId) {
      const financeConfig = await fetchTenantFinanceAuthConfig(options.tenantId);
      if (financeConfig && resolvedEmail === financeConfig.financeEmail.toLowerCase()) {
        throw new Error(
          'This recovery link belongs to Finance Vault. Use the Finance Vault recovery flow as a firm administrator.'
        );
      }
    }
    return resolvedEmail;
  } catch (err: unknown) {
    throw new Error(mapFinanceAuthError(err, 'Recovery link or code is invalid or expired.'));
  }
}

export async function confirmPortalPasswordReset(
  oobCode: string,
  newPassword: string,
  options?: { tenantId?: string }
): Promise<string> {
  const cleanCode = oobCode.trim();
  if (!cleanCode) {
    throw new Error('Recovery code is missing.');
  }
  if (newPassword.length < 8) {
    throw new Error('New password must be at least 8 characters long.');
  }
  try {
    const email = (await verifyPasswordResetCode(auth, cleanCode)).toLowerCase();
    if (options?.tenantId) {
      const financeConfig = await fetchTenantFinanceAuthConfig(options.tenantId);
      if (financeConfig && email === financeConfig.financeEmail.toLowerCase()) {
        throw new Error(
          'This recovery link belongs to Finance Vault. Use the Finance Vault recovery flow as a firm administrator.'
        );
      }
    }
    await confirmPasswordReset(auth, cleanCode, newPassword);
    return email;
  } catch (err: unknown) {
    throw new Error(mapFinanceAuthError(err, 'Could not reset account password.'));
  }
}

export async function applyPortalEmailVerification(oobCode: string): Promise<void> {
  const cleanCode = oobCode.trim();
  if (!cleanCode) {
    throw new Error('Verification code is missing.');
  }
  try {
    await applyActionCode(auth, cleanCode);
  } catch (err: unknown) {
    throw new Error(mapFinanceAuthError(err, 'Verification link is invalid or expired.'));
  }
}
