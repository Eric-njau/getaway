export interface CommsEnv {
  FIREBASE_PROJECT_ID?: string;
  ALLOWED_ORIGINS?: string;
  APP_URL?: string;
  RESEND_API_KEY?: string;
  SENDGRID_API_KEY?: string;
  BREVO_API_KEY?: string;
  MAIL_FROM_EMAIL?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  TWILIO_ACCOUNT_SID?: string;
  TWILIO_AUTH_TOKEN?: string;
  TWILIO_WHATSAPP_FROM?: string;
}

export interface PagesCommsContext<E = CommsEnv> {
  request: Request;
  env: E;
}

interface FirebaseJwtHeader {
  alg?: string;
  kid?: string;
}

interface FirebaseJwtPayload {
  aud?: string;
  iss?: string;
  sub?: string;
  exp?: number;
  iat?: number;
  auth_time?: number;
  email?: string;
  email_verified?: boolean;
}

interface GoogleJwk extends JsonWebKey {
  kid?: string;
}

export interface VerifiedEdgeUser {
  uid: string;
  email?: string;
  emailVerified?: boolean;
}

const DEFAULT_FIREBASE_PROJECT_ID = 'gen-lang-client-0676766480';
const FIREBASE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const API_WINDOW_MS = 60_000;
const API_MAX_REQUESTS = 25;
export const MAX_COMMS_BODY_BYTES = 64 * 1024;
export const SIMPLE_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let cachedJwks: { keys: GoogleJwk[]; expiresAt: number } | null = null;
const apiRateStore = new Map<string, { count: number; resetAt: number }>();

export function getSecurityHeaders(extra: Record<string, string> = {}): Headers {
  return new Headers({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'Cache-Control': 'no-store, no-cache, must-revalidate, private',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    Vary: 'Origin',
    ...extra,
  });
}

function buildAllowedOrigins(env: CommsEnv, request: Request): Set<string> {
  const origins = new Set<string>();
  try {
    origins.add(new URL(request.url).origin);
  } catch {
    // Ignore malformed request URL
  }

  const host = request.headers.get('host');
  if (host) {
    origins.add(`https://${host}`);
    origins.add(`http://${host}`);
  }

  const candidates = [
    env.APP_URL,
    ...(env.ALLOWED_ORIGINS ? env.ALLOWED_ORIGINS.split(',') : []),
  ];

  for (const raw of candidates) {
    const trimmed = raw?.trim();
    if (!trimmed || trimmed === 'MY_APP_URL') continue;
    try {
      origins.add(new URL(trimmed).origin);
    } catch {
      // Ignore invalid origin URLs
    }
  }
  return origins;
}

export function resolveCorsOrigin(
  request: Request,
  env: CommsEnv
): { allowed: boolean; origin: string | null } {
  const origin = request.headers.get('origin');
  if (!origin) return { allowed: true, origin: null };
  const allowedOrigins = buildAllowedOrigins(env, request);
  return {
    allowed: allowedOrigins.has(origin),
    origin,
  };
}

export function handleCorsPreflight(
  request: Request,
  env: CommsEnv
): { response?: Response; corsOrigin: string | null } {
  const cors = resolveCorsOrigin(request, env);
  if (!cors.allowed) {
    return {
      response: jsonResponse(
        { error: 'Cross-origin request blocked by CORS policy.' },
        403,
        null
      ),
      corsOrigin: null,
    };
  }

  if (request.method === 'OPTIONS') {
    const headers = getSecurityHeaders();
    if (cors.origin) {
      headers.set('Access-Control-Allow-Origin', cors.origin);
      headers.set('Access-Control-Allow-Credentials', 'true');
      headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
    return {
      response: new Response(null, { status: 204, headers }),
      corsOrigin: cors.origin,
    };
  }

  return { corsOrigin: cors.origin };
}

export function jsonResponse(
  body: unknown,
  status: number,
  corsOrigin: string | null,
  extraHeaders: Record<string, string> = {}
): Response {
  const headers = getSecurityHeaders(extraHeaders);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  if (corsOrigin) {
    headers.set('Access-Control-Allow-Origin', corsOrigin);
    headers.set('Access-Control-Allow-Credentials', 'true');
    headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function base64UrlToBytes(input: string): Uint8Array {
  let normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const mod = normalized.length % 4;
  if (mod > 0) {
    normalized += '='.repeat(4 - mod);
  }
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const bytes = base64UrlToBytes(segment);
  const text = new TextDecoder().decode(bytes);
  return JSON.parse(text) as T;
}

async function fetchGoogleJwks(forceRefresh = false): Promise<GoogleJwk[]> {
  const now = Date.now();
  if (!forceRefresh && cachedJwks && now < cachedJwks.expiresAt) {
    return cachedJwks.keys;
  }

  const res = await fetch(FIREBASE_JWKS_URL);
  if (!res.ok) {
    throw new Error('Unable to load authentication keys.');
  }

  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSeconds = maxAgeMatch
    ? Math.min(86_400, Math.max(60, Number(maxAgeMatch[1])))
    : 3600;

  const data = (await res.json()) as { keys?: GoogleJwk[] };
  if (!Array.isArray(data.keys) || data.keys.length === 0) {
    throw new Error('No signing keys returned.');
  }

  cachedJwks = {
    keys: data.keys,
    expiresAt: now + maxAgeSeconds * 1000,
  };
  return data.keys;
}

export async function verifyFirebaseIdToken(
  idToken: string,
  projectId: string
): Promise<VerifiedEdgeUser> {
  const parts = idToken.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid token format.');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson<FirebaseJwtHeader>(headerB64);
  const payload = decodeBase64UrlJson<FirebaseJwtPayload>(payloadB64);

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported token signature algorithm.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Token expired.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new Error('Invalid token issued-at claim.');
  }
  if (typeof payload.auth_time !== 'number' || payload.auth_time > nowSec + 300) {
    throw new Error('Invalid token auth_time claim.');
  }
  if (payload.aud !== projectId) {
    throw new Error('Token audience mismatch.');
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error('Token issuer mismatch.');
  }
  if (typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 128) {
    throw new Error('Invalid token subject.');
  }

  let keys = await fetchGoogleJwks(false);
  let matchingJwk = keys.find((k) => k.kid === header.kid);
  if (!matchingJwk) {
    keys = await fetchGoogleJwks(true);
    matchingJwk = keys.find((k) => k.kid === header.kid);
  }
  if (!matchingJwk) {
    throw new Error('Signing key not found.');
  }

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    matchingJwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );

  const signatureBytes = base64UrlToBytes(signatureB64);
  const signedData = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const isValid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    signatureBytes.buffer as ArrayBuffer,
    signedData
  );

  if (!isValid) {
    throw new Error('Invalid token signature.');
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : undefined,
    emailVerified: payload.email ? payload.email_verified !== false : true,
  };
}

export function checkRateLimit(uid: string, request: Request): number | null {
  const now = Date.now();
  if (apiRateStore.size > 500) {
    for (const [k, v] of apiRateStore.entries()) {
      if (now >= v.resetAt) apiRateStore.delete(k);
    }
  }

  const clientIp = request.headers.get('cf-connecting-ip') || 'unknown';
  const key = uid ? `uid:${uid}` : `ip:${clientIp}`;
  const current = apiRateStore.get(key);

  if (!current || now >= current.resetAt) {
    apiRateStore.set(key, { count: 1, resetAt: now + API_WINDOW_MS });
    return null;
  }

  if (current.count >= API_MAX_REQUESTS) {
    return Math.max(1, Math.ceil((current.resetAt - now) / 1000));
  }

  current.count += 1;
  return null;
}

export async function authenticateCommsRequest(
  request: Request,
  env: CommsEnv,
  corsOrigin: string | null,
  applyRateLimit = true
): Promise<{ user?: VerifiedEdgeUser; errorResponse?: Response }> {
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return {
      errorResponse: jsonResponse({ error: 'Authentication required.' }, 401, corsOrigin),
    };
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192) {
    return {
      errorResponse: jsonResponse({ error: 'Invalid authentication token.' }, 401, corsOrigin),
    };
  }

  const projectId = env.FIREBASE_PROJECT_ID?.trim() || DEFAULT_FIREBASE_PROJECT_ID;
  let verifiedUser: VerifiedEdgeUser;
  try {
    verifiedUser = await verifyFirebaseIdToken(idToken, projectId);
  } catch {
    return {
      errorResponse: jsonResponse(
        { error: 'Expired or invalid authentication token.' },
        401,
        corsOrigin
      ),
    };
  }

  if (verifiedUser.emailVerified === false) {
    return {
      errorResponse: jsonResponse(
        { error: 'Verified email required to access API.' },
        403,
        corsOrigin
      ),
    };
  }

  if (applyRateLimit) {
    const retryAfter = checkRateLimit(verifiedUser.uid, request);
    if (retryAfter !== null) {
      return {
        errorResponse: jsonResponse(
          { error: `Rate limit exceeded. Try again in ${retryAfter}s.` },
          429,
          corsOrigin,
          { 'Retry-After': String(retryAfter) }
        ),
      };
    }
  }

  return { user: verifiedUser };
}

export function escapeHtmlText(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getCommsGatewayStatus(env: CommsEnv) {
  const resendKey = env.RESEND_API_KEY?.trim();
  const sendgridKey = env.SENDGRID_API_KEY?.trim();
  const brevoKey = env.BREVO_API_KEY?.trim();
  const mailFrom = env.MAIL_FROM_EMAIL?.trim();

  const emailProvider = resendKey
    ? 'resend'
    : sendgridKey && mailFrom
    ? 'sendgrid'
    : brevoKey && mailFrom
    ? 'brevo'
    : null;

  const waToken = env.WHATSAPP_ACCESS_TOKEN?.trim();
  const waPhoneId = env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const twilioSid = env.TWILIO_ACCOUNT_SID?.trim();
  const twilioToken = env.TWILIO_AUTH_TOKEN?.trim();
  const twilioFrom = env.TWILIO_WHATSAPP_FROM?.trim();

  const whatsappProvider =
    waToken && waPhoneId
      ? 'meta'
      : twilioSid && twilioToken && twilioFrom
      ? 'twilio'
      : null;

  return {
    emailConfigured: Boolean(emailProvider),
    emailProvider,
    mailFromConfigured: Boolean(mailFrom),
    whatsappConfigured: Boolean(whatsappProvider),
    whatsappProvider,
  };
}
