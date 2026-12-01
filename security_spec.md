# Security Specification & Red Team Invariants (vano-erp)

## 1. Critical Security Invariants
1. **Default Deny**: All Firestore paths are denied by default (`match /{document=**} { allow read, write: if false; }`).
2. **Strict Multi-Tenant Isolation**: Every law firm workspace lives under `/tenants/{tenantId}` with subcollections (`matters`, `trustTransactions`, `timeEntries`, `records`, `members`). A signed-in user may only read, list, create, update, or delete records inside a `tenantId` if `isAdmin()` or `isTenantMember(tenantId)` evaluates to true.
3. **Immutable Ownership & Tenant Scope**: `tenantId`, `ownerUid`, `id`, and `createdAt` cannot be modified after creation (`update`). Cross-tenant movement of matters, ledgers, or time entries is strictly forbidden.
4. **Immutable Trust Ledger**: Client trust accounting records (`/tenants/{tenantId}/trustTransactions/{txId}`) are append-only (`allow update, delete: if false` for non-admins; only `isAdmin()` can remediate if required).
5. **PII Isolation (Split Collection)**: `/users/{uid}` stores only non-PII operational mapping (`uid`, `displayName`, `tenantId`, `role`). Email addresses and sensitive PII are stored exclusively under `/users/{uid}/private/profile`, readable and writable only by `isOwner(uid)` or `isAdmin()`.
6. **Verified Admin Bootstrap**: `isAdmin()` verifies `request.auth != null` AND either existence in `/admins/{uid}` or `request.auth.token.email == 'ericw9836@gmail.com' && request.auth.token.email_verified == true`. Unverified email claims are rejected.
7. **Query Trust**: `allow list` on `/tenants` enforces `isAdmin() || (isAuthenticated() && (resource.data.ownerUid == request.auth.uid || request.auth.uid in resource.data.memberUids))` without `get()`/`exists()` inside `resource.data`-dependent rules. Subcollection `list` rules bind `resource.data.tenantId == tenantId`.
8. **Server-Enforced Timestamps & Schema Validation**: All writes enforce `request.time` for `createdAt`/`updatedAt`, exact key allowlisting via `hasAll` and `hasOnly`, and strict string lengths, numeric lower bounds (`>= 0`), and regex patterns synchronized with `firebase-blueprint.json`.

## 2. Hostile Test Payloads ("Dirty Dozen")
1. **Unauthenticated Read/Write**: Anonymous caller attempts `get(/tenants/ten_a/matters/mat_1)` -> MUST DENY.
2. **Cross-Tenant Read**: Authenticated user belonging to `ten_a` attempts `get(/tenants/ten_b/matters/mat_2)` or `list(/tenants/ten_b/matters)` -> MUST DENY.
3. **Cross-Tenant Tenant-List Injection**: Authenticated user in `ten_a` runs `list(/tenants)` without filtering or tries to read `ten_b` -> MUST DENY (unless `ownerUid` or in `memberUids`).
4. **Cross-Tenant Shadow Move (Update)**: User in `ten_a` updates `/tenants/ten_a/matters/mat_1` trying to change `tenantId` to `ten_b` or `ownerUid` to another user -> MUST DENY.
5. **Client Role / User Tenant Hijack**: User A updates `/users/userA` setting `tenantId: "ten_b"` where User A is NOT a member of `ten_b` -> MUST DENY.
6. **Unverified Admin Email Spoof**: Caller sets unverified custom/provider email `ericw9836@gmail.com` with `email_verified: false` -> `isAdmin()` MUST return false -> MUST DENY.
7. **PII Harvesting**: Authenticated user B attempts `get(/users/userA/private/profile)` -> MUST DENY.
8. **Shadow Extra Fields**: Caller creates `/tenants/ten_a/matters/mat_1` with undeclared key `isAdminOverride: true` -> `hasOnly` MUST DENY.
9. **Oversized String DoS**: Caller creates a matter with `title` exceeding 200 characters -> MUST DENY.
10. **Negative Financial Balance Tampering**: Caller creates a matter or trust transaction with `trustBalance: -5000` or `amount: -100` -> MUST DENY.
11. **Trust Ledger Tampering**: Tenant member attempts `update` or `delete` on `/tenants/ten_a/trustTransactions/tx_1` -> MUST DENY.
12. **Client-Backdated Timestamp**: Caller creates a record with `createdAt` set to a past timestamp instead of `request.time` -> MUST DENY.
