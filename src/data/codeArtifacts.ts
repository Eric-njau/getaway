export const POSTGRES_RLS_SCHEMA_SQL = `-- ==============================================================================
-- VANO-LAW MULTI-TENANT POSTGRESQL SCHEMA WITH ROW-LEVEL SECURITY (RLS)
-- Target: PostgreSQL 14+ / Supabase / AWS RDS Aurora PostgreSQL
-- ==============================================================================

-- 1. Enable Required Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "fuzzystrmatch";

-- 2. Master Tenant Registry
CREATE TABLE IF NOT EXISTS tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    firm_name VARCHAR(255) NOT NULL,
    slug VARCHAR(64) UNIQUE NOT NULL,
    custom_domain VARCHAR(255) UNIQUE,
    status VARCHAR(32) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'provisioning', 'suspended')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tenant Branding & Whitelabel Configurations
CREATE TABLE IF NOT EXISTS tenant_branding (
    tenant_id UUID PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
    logo_url TEXT,
    favicon_url TEXT,
    primary_color VARCHAR(16) NOT NULL DEFAULT '#0F2744',
    secondary_color VARCHAR(16) NOT NULL DEFAULT '#1E3A8A',
    accent_color VARCHAR(16) NOT NULL DEFAULT '#D97706',
    custom_css TEXT,
    letterhead_url TEXT,
    welcome_message TEXT DEFAULT 'Secure Client & Counsel Portal',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tenant Bar & Regulatory Settings
CREATE TABLE IF NOT EXISTS tenant_settings (
    tenant_id UUID PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
    bar_registration_number VARCHAR(128) NOT NULL,
    state_jurisdiction VARCHAR(255) NOT NULL,
    federal_tax_id VARCHAR(64) NOT NULL,
    trust_account_number VARCHAR(64) NOT NULL,
    trust_bank_name VARCHAR(255) NOT NULL,
    operating_account_number VARCHAR(64) NOT NULL,
    operating_bank_name VARCHAR(255) NOT NULL,
    s3_vault_prefix VARCHAR(512) NOT NULL,
    time_increment_minutes SMALLINT NOT NULL DEFAULT 6,
    custom_fields_schema JSONB DEFAULT '[]'::jsonb
);

-- 5. Multi-Tenant User Accounts & Role-Based Access Control
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL CHECK (role IN ('Partner', 'Associate', 'Paralegal', 'Billing Admin', 'Client')),
    bar_number VARCHAR(64),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_tenant_user_email UNIQUE (tenant_id, email)
);

-- 6. Clients & Corporate Entities
CREATE TABLE IF NOT EXISTS clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    entity_type VARCHAR(64) DEFAULT 'Corporation',
    contact_email VARCHAR(255),
    phone VARCHAR(64),
    billing_address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Matters & Case Dockets (Core Legal Workspaces)
CREATE TABLE IF NOT EXISTS matters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    matter_number VARCHAR(64) NOT NULL,
    title VARCHAR(512) NOT NULL,
    practice_area VARCHAR(128) NOT NULL,
    client_id UUID NOT NULL REFERENCES clients(id),
    status VARCHAR(32) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Pending Conflict Clearance', 'Closed', 'Settled')),
    conflict_status VARCHAR(32) NOT NULL DEFAULT 'Pending Review' CHECK (conflict_status IN ('Cleared', 'Pending Review', 'Flagged Conflict')),
    conflict_cleared_by UUID REFERENCES users(id),
    conflict_cleared_at TIMESTAMPTZ,
    trust_balance NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (trust_balance >= 0.00), -- Invariant: Zero Overdraw
    operating_balance NUMERIC(14,2) NOT NULL DEFAULT 0.00,
    unbilled_wip NUMERIC(14,2) NOT NULL DEFAULT 0.00,
    custom_metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_tenant_matter_number UNIQUE (tenant_id, matter_number)
);

-- 8. Parties & Conflict Entities (Adverse Parties, Witnesses, Subsidiaries)
CREATE TABLE IF NOT EXISTS matter_parties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    matter_id UUID NOT NULL REFERENCES matters(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(64) NOT NULL CHECK (role IN ('Plaintiff', 'Defendant', 'Opposing Counsel', 'Witness', 'Subsidiary', 'Corporate Affiliate', 'Client')),
    is_adverse BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Double-Entry Client Trust & Operating Ledgers
CREATE TABLE IF NOT EXISTS trust_ledgers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    matter_id UUID NOT NULL REFERENCES matters(id) ON DELETE RESTRICT,
    amount NUMERIC(14,2) NOT NULL CHECK (amount > 0.00),
    type VARCHAR(32) NOT NULL CHECK (type IN ('TRUST_DEPOSIT', 'EARNED_FEE_DISBURSEMENT', 'THIRD_PARTY_EXPENSE', 'CLIENT_REFUND')),
    debit_account VARCHAR(64) NOT NULL CHECK (debit_account IN ('CLIENT_TRUST_BANK', 'OPERATING_CASH_BANK', 'ACCOUNTS_RECEIVABLE')),
    credit_account VARCHAR(64) NOT NULL CHECK (credit_account IN ('CLIENT_TRUST_LIABILITY', 'LEGAL_FEE_INCOME', 'CLIENT_TRUST_BANK')),
    reference_number VARCHAR(128) NOT NULL,
    description TEXT NOT NULL,
    authorized_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Time Tracking & LEDES Billing Entries
CREATE TABLE IF NOT EXISTS time_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    matter_id UUID NOT NULL REFERENCES matters(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES users(id),
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    billable_hours NUMERIC(6,2) NOT NULL, -- Rounded to 0.10 hr (6 min increment)
    hourly_rate NUMERIC(10,2) NOT NULL,
    amount NUMERIC(12,2) NOT NULL,
    activity_code VARCHAR(16) NOT NULL, -- UTBMS A101-A111
    task_code VARCHAR(16) NOT NULL,     -- UTBMS L110-L540
    description TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'unbilled' CHECK (status IN ('unbilled', 'invoiced', 'paid')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Immutable Audit Ledger
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id),
    action VARCHAR(64) NOT NULL,
    resource_type VARCHAR(64) NOT NULL,
    resource_id VARCHAR(128) NOT NULL,
    ip_address VARCHAR(45) NOT NULL,
    details JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES & ENFORCEMENT
-- ==============================================================================

-- Enable and FORCE RLS on every tenant-bound table
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE users FORCE ROW LEVEL SECURITY;

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients FORCE ROW LEVEL SECURITY;

ALTER TABLE matters ENABLE ROW LEVEL SECURITY;
ALTER TABLE matters FORCE ROW LEVEL SECURITY;

ALTER TABLE matter_parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE matter_parties FORCE ROW LEVEL SECURITY;

ALTER TABLE trust_ledgers ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust_ledgers FORCE ROW LEVEL SECURITY;

ALTER TABLE time_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_entries FORCE ROW LEVEL SECURITY;

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;

-- Dynamic RLS Policies: Verifies session setting matches tenant_id
CREATE POLICY tenant_isolation_users ON users
    AS RESTRICTIVE
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);

CREATE POLICY tenant_isolation_clients ON clients
    AS RESTRICTIVE
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);

CREATE POLICY tenant_isolation_matters ON matters
    AS RESTRICTIVE
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);

CREATE POLICY tenant_isolation_parties ON matter_parties
    AS RESTRICTIVE
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);

CREATE POLICY tenant_isolation_trust ON trust_ledgers
    AS RESTRICTIVE
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);

CREATE POLICY tenant_isolation_time ON time_entries
    AS RESTRICTIVE
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);

CREATE POLICY tenant_isolation_audit ON audit_logs
    AS RESTRICTIVE
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);

-- ==============================================================================
-- PERFORMANCE INDEXES (TENANT-SCOPED)
-- ==============================================================================
CREATE INDEX idx_users_tenant_email ON users(tenant_id, email);
CREATE INDEX idx_matters_tenant_status ON matters(tenant_id, status);
CREATE INDEX idx_matter_parties_search ON matter_parties(tenant_id, name varchar_pattern_ops);
CREATE INDEX idx_trust_tenant_matter ON trust_ledgers(tenant_id, matter_id, created_at DESC);
CREATE INDEX idx_time_tenant_matter_status ON time_entries(tenant_id, matter_id, status);
CREATE INDEX idx_audit_tenant_time ON audit_logs(tenant_id, created_at DESC);
`;

export const NEXTJS_MIDDLEWARE_TS = `import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

// VANO-LAW Enterprise Subdomain & Custom CNAME Routing Middleware
const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'vanolaw.com';
const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'secret');

export async function middleware(req: NextRequest) {
  const url = req.nextUrl;
  const hostname = req.headers.get('host') || '';

  // 1. Extract Subdomain or Custom Domain
  let tenantSlug = '';

  // Check if it's a subdomain (e.g. apexlaw.vanolaw.com)
  if (hostname.endsWith(ROOT_DOMAIN)) {
    const parts = hostname.replace('.' + ROOT_DOMAIN, '').split('.');
    tenantSlug = parts[0] !== 'www' ? parts[0] : '';
  } else {
    // Custom CNAME (e.g. portal.smithlaw.com) - query edge cache or Redis
    tenantSlug = await resolveCustomDomainToSlug(hostname);
  }

  // 2. Landing / Public marketing routes for the root domain
  if (!tenantSlug) {
    return NextResponse.next();
  }

  // 3. Authenticated Tenant Context Validation
  const token = req.cookies.get('vano_auth_token')?.value;

  // Static assets & branded login/signup bypass token check
  if (
    url.pathname.startsWith('/login') ||
    url.pathname.startsWith('/signup') ||
    url.pathname.startsWith('/api/tenant/branding') ||
    url.pathname.startsWith('/_next')
  ) {
    const response = NextResponse.rewrite(
      new URL(\`/\${tenantSlug}\${url.pathname}\`, req.url)
    );
    response.headers.set('x-tenant-slug', tenantSlug);
    return response;
  }

  // 4. Guard Protected Routes: Validate JWT Claims
  if (!token) {
    return NextResponse.redirect(new URL('/login', req.url));
  }

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);

    // CRITICAL SECURITY CHECK: Enforce token tenant matches subdomain tenant
    if (payload.tenant_slug !== tenantSlug) {
      console.error(
        \`[403 FORBIDDEN] Cross-Tenant Token Tampering Attempt! Token: \${payload.tenant_slug}, Host: \${tenantSlug}\`
      );
      return new NextResponse('Access Denied: Cross-Tenant Access Prohibited.', { status: 403 });
    }

    // 5. Rewrite request and inject verified headers for downstream Route Handlers
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set('x-tenant-id', payload.tenant_id as string);
    requestHeaders.set('x-tenant-slug', tenantSlug);
    requestHeaders.set('x-user-id', payload.sub as string);
    requestHeaders.set('x-user-role', payload.role as string);

    return NextResponse.rewrite(
      new URL(\`/\${tenantSlug}\${url.pathname}\`, req.url),
      { request: { headers: requestHeaders } }
    );
  } catch (err) {
    return NextResponse.redirect(new URL('/login?error=session_expired', req.url));
  }
}

async function resolveCustomDomainToSlug(domain: string): Promise<string> {
  // In production, queries Redis tenant cache (e.g. redis.get(\`cname:\${domain}\`))
  return domain.includes('apex') ? 'apexlaw' : 'vanguard-ip';
}

export const config = {
  matcher: ['/((?!api/health|_next/static|_next/image|favicon.ico).*)'],
};
`;

export const DATABASE_RLS_HELPER_TS = `import { Pool, PoolClient } from 'pg';

/**
 * VANO-LAW Database RLS Execution Wrapper
 * Ensures every single query executes inside an isolated transaction
 * with 'SET LOCAL app.current_tenant_id' explicitly enforced.
 */
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
});

export async function withTenantContext<T>(
  tenantId: string,
  callback: (client: PoolClient) => Promise<T>
): Promise<T> {
  if (!tenantId || typeof tenantId !== 'string') {
    throw new Error('[RLS VIOLATION] tenantId is required for all database queries');
  }

  const client = await pool.connect();

  try {
    // 1. Begin isolated transaction
    await client.query('BEGIN');

    // 2. Inject RLS context into the PostgreSQL transaction session
    // 'SET LOCAL' ensures the configuration parameter is scoped ONLY to this transaction!
    await client.query('SELECT set_config($1, $2, true)', [
      'app.current_tenant_id',
      tenantId,
    ]);

    // 3. Execute business query in caller scope
    const result = await callback(client);

    // 4. Commit transaction
    await client.query('COMMIT');
    return result;
  } catch (error) {
    // Rollback guarantees no tainted state leaks
    await client.query('ROLLBACK');
    throw error;
  } finally {
    // Release client back to the pool cleanly
    client.release();
  }
}
`;
