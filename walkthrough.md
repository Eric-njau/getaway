# Security Summary

**Reviewed Files**: 28
**Issues Resolved**: 15

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Unauthenticated AI API Route | `server.ts` | 165 | `/api/ai/chat` accepted requests without checking a caller's identity token or enforcing per-user request quotas. | High | Fixed | Added `requireFirebaseAuth` (verifying Firebase ID tokens and email verification) and `apiRateLimiter` on `/api/ai/chat`, plus Bearer token attachment in `src/components/DashboardOverview.tsx`. |
| Permissive CORS & Missing Security Headers | `server.ts` | 64 | Responses lacked strict CORS origin allowlisting and security hardening headers (referrer policy, permissions policy, COOP, HSTS, and CSP). | High | Fixed | Restricted `/api` CORS to validated `ALLOWED_ORIGINS` / localhost origins and applied hardened headers while keeping `frame-ancestors` iframe embedding compatible. |
| Exposed Sensitive Files & Production Debug Artifacts | `server.ts`, `vite.config.ts` | 51, 16 | Hidden dotfiles, rules files, config files, and build sourcemaps could be probed or inspected in production bundles. | Medium | Fixed | Added `BLOCKED_ROOT_PATHS` 404 filter on the Express server, configured `server.fs.strict` deny rules in Vite, disabled `sourcemap`, and stripped `debugger` and debug logs in production builds. |
| Missing Exponential Login & Device Lockout | `src/services/loginRateLimiter.ts`, `src/components/TenantAuthView.tsx`, `src/components/Finance/FinanceLockScreen.tsx`, `src/components/Auth/AuthActionModal.tsx` | 41 | Portal, Finance Vault, and Password Recovery forms had insufficient or non-exponential brute-force throttling. | High | Fixed | Implemented persistent device lockout tracking: 3 failed attempts trigger a 60s lockout, attempts 4–9 double exponentially (`60s * 2^(n-3)`), and 10+ failed attempts lock the device for 12 hours. |
| Plaintext Fallback Password Comparison | `src/utils/passwordHash.ts`, `src/components/Finance/FinanceLockScreen.tsx` | 36 | Local sandbox authentication compared credential strings directly without cryptographic derivation. | Medium | Fixed | Added Web Crypto `PBKDF2-HMAC-SHA256` (120,000 iterations, random 16-byte salt, constant-time comparison) for local credential verification. |
| Stored/Reflected XSS in SmartDocs File Viewer & Downloader | `src/components/SmartDocs/FileManagerView.tsx` | 132 | Uploaded `.svg`/`.htm` files or unsafe data URLs could render active markup in preview frames or trigger unsafe MIME downloads. | High | Fixed | Forced `.svg`/`.htm` to plain-text mode, restricted image/PDF previews via strict base64 MIME regexes, rendered PDFs via ephemeral `Blob` URLs, and sanitized download filenames/MIME types. |
| Missing Per-Client Record Isolation | `firestore.rules`, `src/services/firestoreTenantService.ts`, `src/App.tsx`, `src/components/DashboardOverview.tsx`, `src/components/TopHeader.tsx` | 495 | Any active member of a tenant could list or view all tenant matters, trust records, operational records, or Finance Vault config regardless of `Client` role. | High | Fixed | Added `isFirmStaff(tenantId)` and `isScopedClientRecord` rules in `firestore.rules`, restricted `Client` queries to `ownerUid` or verified `clientEmail`, locked `financeConfig/auth` reads to firm staff, blocked client access to CRM/Finance/Settings/Backups in UI and rules, and scoped notifications and dashboard views by role. |
| PII & Stack Context Exposure in Error Logging | `src/firebase.ts`, `src/components/ErrorBoundary.tsx` | 75, 40 | Error reporting captured email/tenant fields and logged verbose context unconditionally in production. | Medium | Fixed | Stripped PII fields from `FirestoreErrorInfo` and gated verbose error details and `console.error` calls behind `import.meta.env.DEV`. |
| Unescaped SQL Backup Fields & Blocking Alert Dialogs | `src/components/BackupDatabaseView.tsx` | 143, 308 | SQL export strings only escaped selected columns and restore validation relied on native `alert()` dialogs. | Low | Fixed | Added `sqlEscape` across all exported SQL columns and replaced native `alert()` dialogs with inline validation feedback. |
| Unused Legacy Routes & Sample Files | `src/App.tsx`, `src/components/Navbar.tsx`, `src/components/CodeAndSchemaViewer.tsx`, `src/data/codeArtifacts.ts` | 217 | Unused developer viewer files and the `code` tab remained bundled in the client application. | Low | Fixed | Deleted the unused components and sample artifact files and removed the `code` route. |
| Outdated Vulnerable Dependencies | `package.json`, `bun.lock` | 12 | Transitive dependencies in `express`, `vite`, `@grpc/grpc-js`, `body-parser`, `qs`, and `source-map-js` had known advisories. | Medium | Fixed | Upgraded core packages and pinned secure transitive overrides; `bun audit` verified 0 vulnerabilities across 538 packages. |
| Missing Recovery Parameter Cleanup | `src/App.tsx` | 158 | One-time `oobCode` and `apiKey` query parameters remained in browser URL history after opening recovery links. | Medium | Fixed | Stripped `mode`, `oobCode`, `apiKey`, and related parameters immediately via `window.history.replaceState`. |
| Unvalidated API Key Handling & Environment Audit | `.env.example`, `server.ts` | 1, 250 | Required environment template verification to confirm no hardcoded secrets or API keys exist in client code. | Medium | Fixed | Confirmed Gemini API calls run exclusively through server-side `/api/ai/chat` reading `process.env.GEMINI_API_KEY`, and documented `ALLOWED_ORIGINS` in `.env.example`. |
| Firebase Blueprint Desynchronization | `firebase-blueprint.json` | 243 | Entity definitions needed the `clientEmail` field documented for schema alignment with `firestore.rules`. | Low | Fixed | Added `clientEmail` (`format: email`) to `Matter`, `TrustTransaction`, `TimeEntry`, and `TenantScopedRecord` schemas. |
| Console App Check & Browser API Key Restrictions | Firebase / Google Cloud Console | — | Firebase App Check and Google Cloud HTTP referrer restrictions are managed externally in the cloud console. | Medium | Needs Follow-Up | Enable Firebase App Check (`Configure App Check` in Firebase Console Authentication Settings) and restrict the public Firebase Web API key to your approved production origins in Google Cloud Console. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server.ts` | Server-side `GEMINI_API_KEY` is read exclusively from `process.env` in backend route handlers and never sent to the browser. |
| Database Rules & Schema Validation | `firestore.rules` | Default deny-all fallback, verified email checks, `hasOnly` field allowlists, timestamp immutability, staff-only `financeConfig/auth`, and per-client isolation on matters, trust transactions, time entries, and operational records. |
| Client & Admin Route Access | `src/App.tsx`, `src/components/Sidebar.tsx`, `src/components/Finance/FinanceSuite.tsx`, `src/components/CRMSuite.tsx` | Enforces route guards redirecting unauthorized roles to `dashboard`, hides staff/admin navigation for `Client` users, and restricts `client_access` / `scaling` to the platform owner. |
| XSS & File Handling | `src/components/SmartDocs/FileManagerView.tsx` | React JSX auto-escaping combined with strict base64 raster/PDF allowlists, ephemeral `Blob` URLs for PDF previews, `application/octet-stream` downloads for active formats, and sanitized filenames. |
| Dependency Security | `package.json`, `bun.lock` | `bun audit` completed with 0 vulnerabilities across 538 resolved packages. |

---

## PoC Verification

### 1. Unauthenticated / Unverified Requests to `/api/ai/chat`
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing API Authentication & Rate Limiting |
| Impact | High |
| Affected File | `server.ts:165` |
| Test Scenario | `POST /api/ai/chat` without an `Authorization: Bearer <token>` header or with an invalid/unverified token |

#### How It Was Fixed
Added `requireFirebaseAuth` and `apiRateLimiter` middleware directly before the `/api/ai/chat` handler in `server.ts`, verifying Firebase ID tokens via Firebase Admin Auth and enforcing email verification.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request arrives at `POST /api/ai/chat` in `server.ts:260` | Enters `requireFirebaseAuth` middleware (`server.ts:165`) |
| 2 | `authHeader` is missing, malformed, or `verifyIdToken` fails / `email_verified !== true` | Returns HTTP `401` or `403` JSON error immediately |
| 3 | Request never reaches Gemini API handler | **Handled Safely** |

---

### 2. Brute-Force Login & Password Recovery Attempts
#### Summary
| Field | Value |
|---|---|
| Issue Type | Insufficient Authentication Rate Limiting |
| Impact | High |
| Affected File | `src/services/loginRateLimiter.ts:41` |
| Test Scenario | Repeated failed sign-in or recovery attempts (3, 4, ..., 10 failures) on Portal, Finance Vault, or Recovery modal |

#### How It Was Fixed
Implemented `computeLockoutDurationMs` and persistent per-scope state (`portal`, `finance`, `recovery`) stored in `localStorage` and mirrored in memory, disabling submission buttons and SSO triggers during active lockouts.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Failed submission triggers `recordFailedLoginAttempt(scope)` (`src/services/loginRateLimiter.ts:161`) | Increments persistent `failedAttempts` counter |
| 2 | At 3 failures, `computeLockoutDurationMs(3)` sets `lockedUntil = now + 60_000`; at 4–9 failures, sets `60_000 * 2^(n-3)`; at 10+ failures, sets `isDeviceLocked12h = true` (`43,200,000 ms`) | Lockout state written to `localStorage` & `memoryState` |
| 3 | Subsequent submissions check `getLoginLockoutStatus(scope)` before calling Firebase Auth (`TenantAuthView.tsx`, `FinanceLockScreen.tsx`, `AuthActionModal.tsx`) | **Handled Safely** |

---

### 3. Cross-Client Data Access & Privilege Escalation
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Record-Level Authorization (`Client` Role Isolation) |
| Impact | High |
| Affected File | `firestore.rules:495` |
| Test Scenario | Authenticated user with `Client` role attempts `get` or `list` on another client's matter, `crmClient`/`financeTransaction` record, or `financeConfig/auth` |

#### How It Was Fixed
Added `isFirmStaff(tenantId)` and `isScopedClientRecord(resource.data)` in `firestore.rules`, restricted `Client` queries in `src/services/firestoreTenantService.ts` to `ownerUid` / verified `clientEmail`, locked `financeConfig/auth` reads to `isAdmin() || isFirmStaff(tenantId)`, and blocked `Client` users from `crmClient`, `crmLead`, `financeSale`, `financeTransaction`, and `backup` documents.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Client issues Firestore query for `/tenants/{tenantId}/matters` or `/tenants/{tenantId}/financeConfig/auth` | Evaluated by `firestore.rules` |
| 2 | `isAdmin()` and `isFirmStaff(tenantId)` evaluate to `false` for `role == 'Client'` | Falls back to `isScopedClientRecord` (`matters`/`records` only) or denies (`financeConfig/auth`) |
| 3 | Any document whose `ownerUid != request.auth.uid` and `clientEmail != callerEmailLower()`, or restricted `recordType` / `financeConfig`, is rejected by Firestore | **Handled Safely** |

---

### 4. Stored XSS via SVG / HTML Upload & Preview
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe File Preview & Download Content-Type |
| Impact | High |
| Affected File | `src/components/SmartDocs/FileManagerView.tsx:132` |
| Test Scenario | User uploads `payload.svg` or `malicious.html` containing `<script>alert(1)</script>` or `onload=...` |

#### How It Was Fixed
Forced `.svg`/`.htm` files into plain-text reading mode, validated preview data URLs with strict raster (`png|jpeg|jpg|webp|gif`) and PDF regexes, converted PDFs to ephemeral `Blob` URLs, sanitized download filenames, and converted non-raster downloads to `application/octet-stream` blobs.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | File upload enters `isTextReadableFile` (`FileManagerView.tsx:132`) | `.svg` / `.html` treated as plain text rather than renderable image/HTML |
| 2 | Preview checks `SAFE_RASTER_DATA_URL_RE` (`FileManagerView.tsx:137`) and `SAFE_PDF_DATA_URL_RE` (`FileManagerView.tsx:138`) | Rejects SVG or non-allowlisted `data:` URLs from rendering in `<img>` or `<iframe>` |
| 3 | Download passes through `handleDownloadItem` (`FileManagerView.tsx:553`), converting active extensions to `application/octet-stream` with sanitized filename | **Handled Safely** |

---

### 5. CORS Bypass, Exposed Dotfiles & Production Source Maps
#### Summary
| Field | Value |
|---|---|
| Issue Type | Permissive Cross-Origin Requests & Sensitive File Disclosure |
| Impact | Medium |
| Affected File | `server.ts:51`, `vite.config.ts:16` |
| Test Scenario | Cross-origin `POST /api/ai/chat` from `https://evil.example`, `GET /.env` / `GET /firestore.rules`, or fetching `.js.map` in production |

#### How It Was Fixed
Configured an explicit origin allowlist in `server.ts`, added `BLOCKED_ROOT_PATHS` returning `404` for dotfiles/rules/config/markdown, and set `sourcemap: false` and `esbuild.drop: ['debugger']` in `vite.config.ts`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `GET /.env` or `GET /firestore.rules` reaches Express middleware (`server.ts:55`) | Matches `BLOCKED_ROOT_PATHS` and returns HTTP `404` |
| 2 | Request from unapproved origin reaches `/api` CORS middleware (`server.ts:107`) | CORS error returned (`Origin not allowed`) |
| 3 | Production build (`npm run build`) runs with `vite.config.ts:16` (`sourcemap: false`) | **Handled Safely** |
