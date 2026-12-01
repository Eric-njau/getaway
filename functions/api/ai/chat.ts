interface Env {
  GEMINI_API_KEY?: string;
  FIREBASE_PROJECT_ID?: string;
  ALLOWED_ORIGINS?: string;
  APP_URL?: string;
}

interface PagesContext<E = Env> {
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

const DEFAULT_FIREBASE_PROJECT_ID = 'gen-lang-client-0676766480';
const FIREBASE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const API_WINDOW_MS = 60_000;
const API_MAX_REQUESTS = 25;
const MAX_BODY_BYTES = 64 * 1024;

let cachedJwks: { keys: GoogleJwk[]; expiresAt: number } | null = null;
const apiRateStore = new Map<string, { count: number; resetAt: number }>();

function getSecurityHeaders(extra: Record<string, string> = {}): Headers {
  const headers = new Headers({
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
  return headers;
}

function buildAllowedOrigins(env: Env, request: Request): Set<string> {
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

function resolveCorsOrigin(request: Request, env: Env): { allowed: boolean; origin: string | null } {
  const origin = request.headers.get('origin');
  if (!origin) return { allowed: true, origin: null };
  const allowedOrigins = buildAllowedOrigins(env, request);
  return {
    allowed: allowedOrigins.has(origin),
    origin,
  };
}

function jsonResponse(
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
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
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
  const maxAgeSeconds = maxAgeMatch ? Math.min(86_400, Math.max(60, Number(maxAgeMatch[1]))) : 3600;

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

async function verifyFirebaseIdToken(
  idToken: string,
  projectId: string
): Promise<{ uid: string; emailVerified?: boolean }> {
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
    emailVerified: payload.email ? payload.email_verified !== false : true,
  };
}

function checkRateLimit(uid: string, request: Request): number | null {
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

function stripSalutations(text: string): string {
  return text
    .replace(/^(hello|hi|hey|greetings|good\s+(morning|afternoon|evening|day))[,!\.\s]*/i, '')
    .replace(/^(counsel|user|colleague|advocate|esteemed colleague)[,!\.\s]*/i, '')
    .replace(/^(hope this helps|hope you are doing well|how can i help you today\??)[,!\.\s]*/i, '')
    .trim();
}

export async function onRequest(context: PagesContext): Promise<Response> {
  const { request, env } = context;
  const cors = resolveCorsOrigin(request, env);

  if (!cors.allowed) {
    return jsonResponse({ error: 'Cross-origin request blocked by CORS policy.' }, 403, null);
  }

  if (request.method === 'OPTIONS') {
    const headers = getSecurityHeaders();
    if (cors.origin) {
      headers.set('Access-Control-Allow-Origin', cors.origin);
      headers.set('Access-Control-Allow-Credentials', 'true');
      headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
      headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
    return new Response(null, { status: 204, headers });
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, cors.origin);
  }

  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Authentication required.' }, 401, cors.origin);
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192) {
    return jsonResponse({ error: 'Invalid authentication token.' }, 401, cors.origin);
  }

  const projectId = env.FIREBASE_PROJECT_ID?.trim() || DEFAULT_FIREBASE_PROJECT_ID;
  let verifiedUser: { uid: string; emailVerified?: boolean };
  try {
    verifiedUser = await verifyFirebaseIdToken(idToken, projectId);
  } catch {
    return jsonResponse({ error: 'Expired or invalid authentication token.' }, 401, cors.origin);
  }

  if (verifiedUser.emailVerified === false) {
    return jsonResponse({ error: 'Verified email required to access API.' }, 403, cors.origin);
  }

  const retryAfter = checkRateLimit(verifiedUser.uid, request);
  if (retryAfter !== null) {
    return jsonResponse(
      { error: `Rate limit exceeded. Try again in ${retryAfter}s.` },
      429,
      cors.origin,
      { 'Retry-After': String(retryAfter) }
    );
  }

  const contentLengthHeader = Number(request.headers.get('content-length') || '0');
  if (Number.isFinite(contentLengthHeader) && contentLengthHeader > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'Request payload too large.' }, 413, cors.origin);
  }

  let bodyText = '';
  try {
    bodyText = await request.text();
  } catch {
    return jsonResponse({ error: 'Invalid request body.' }, 400, cors.origin);
  }

  if (new TextEncoder().encode(bodyText).byteLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'Request payload too large.' }, 413, cors.origin);
  }

  let body: { message?: unknown; chatHistory?: unknown };
  try {
    body = JSON.parse(bodyText) as { message?: unknown; chatHistory?: unknown };
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload.' }, 400, cors.origin);
  }

  if (typeof body?.message !== 'string') {
    return jsonResponse({ error: 'Message is required.' }, 400, cors.origin);
  }

  const message = body.message.trim();
  if (!message || message.length > 2000) {
    return jsonResponse(
      { error: 'Message must be between 1 and 2000 characters.' },
      400,
      cors.origin
    );
  }

  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return jsonResponse({ error: 'AI service is not configured on this server.' }, 503, cors.origin);
  }

  try {
    const systemInstruction = `You are a direct, precise AI assistant for Vano-Techies LLP.

CRITICAL RULES:
1. NO SALUTATIONS: NEVER use greetings or opening pleasantries (e.g. do NOT say "Hello", "Hi", "Greetings", "Good morning", "Counsel", etc.). Start directly with the answer immediately.
2. ANSWER DIRECTLY: Answer the user's question completely, accurately, and definitively on the first attempt. Never tell the user to ask again, never ask clarifying questions unless essential, and do not stall. Give the actual answer right away.
3. CONCISE & OBJECTIVE: Provide clear, factual, and informative responses without filler.`;

    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

    if (Array.isArray(body.chatHistory)) {
      for (const item of body.chatHistory.slice(-8)) {
        if (
          item &&
          typeof item === 'object' &&
          'text' in item &&
          typeof (item as { text: unknown }).text === 'string'
        ) {
          const historyText = (item as { text: string }).text.trim().slice(0, 2000);
          if (!historyText) continue;
          const sender = (item as { sender?: unknown }).sender;
          contents.push({
            role: sender === 'user' ? 'user' : 'model',
            parts: [{ text: historyText }],
          });
        }
      }
    }

    contents.push({
      role: 'user',
      parts: [{ text: message }],
    });

    const geminiRes = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemInstruction }],
          },
          contents,
          generationConfig: {
            temperature: 0.3,
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      return jsonResponse(
        { error: 'AI generation failed. Please try again.' },
        502,
        cors.origin
      );
    }

    const geminiData = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const rawText =
      geminiData.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('') || '';
    const text = stripSalutations(rawText);
    if (!text) {
      return jsonResponse({ error: 'No response generated.' }, 502, cors.origin);
    }

    return jsonResponse({ text }, 200, cors.origin);
  } catch {
    return jsonResponse({ error: 'AI generation failed. Please try again.' }, 502, cors.origin);
  }
}
