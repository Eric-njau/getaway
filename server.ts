import express, { type Request, type Response, type NextFunction } from 'express';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { initializeApp as initializeAdminApp, getApps as getAdminApps, getApp as getAdminApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth, type DecodedIdToken } from 'firebase-admin/auth';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';

interface FirebaseClientConfig {
  projectId?: string;
}

function loadFirebaseProjectId(): string | undefined {
  try {
    const raw = fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as FirebaseClientConfig;
    if (
      parsed.projectId &&
      parsed.projectId !== 'remixed-project-id' &&
      !parsed.projectId.includes('placeholder')
    ) {
      return parsed.projectId;
    }
  } catch {
    // Missing or unreadable config
  }
  return undefined;
}

const firebaseProjectId = loadFirebaseProjectId();
const adminApp = firebaseProjectId
  ? getAdminApps().length
    ? getAdminApp()
    : initializeAdminApp({ projectId: firebaseProjectId })
  : null;

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const PORT = Number(process.env.PORT) || 3000;

// Block direct HTTP access to sensitive workspace/config/rule/audit files
const BLOCKED_ROOT_PATHS =
  /^\/(\.env(?:\..*)?$|\.git(?:\/|$)|.*\.pem$|.*\.key$|server\.ts$|wrangler\.toml$|functions(?:\/|$)|firestore\.rules(?:\.test\.ts)?$|firebase-blueprint\.json$|security_spec\.md$|package\.json$|package-lock\.json$|bun\.lockb?$|tsconfig\.json$|eslint\.config\.mjs$|walkthrough\.md$)/i;

app.use((req: Request, res: Response, next: NextFunction) => {
  if (BLOCKED_ROOT_PATHS.test(req.path)) {
    return res.status(404).type('text/plain').send('Not Found');
  }
  return next();
});

// Baseline Security Headers (iframe-compatible for AI Studio preview)
app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');

  const isHttps = req.secure || req.get('x-forwarded-proto') === 'https';
  if (isHttps) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  if (req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  } else if (isProduction) {
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' https://apis.google.com https://www.gstatic.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob: https://*.googleusercontent.com",
        "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com wss://*.firebaseio.com",
        "frame-src 'self' blob: https://*.firebaseapp.com https://accounts.google.com https://appleid.apple.com",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'self' https://aistudio.google.com https://*.google.com",
      ].join('; ')
    );
  }

  return next();
});

// Strict CORS allowlist for API endpoints
function buildAllowedOrigins(): Set<string> {
  const origins = new Set<string>([
    `http://localhost:${PORT}`,
    `http://127.0.0.1:${PORT}`,
  ]);

  const candidates = [
    process.env.APP_URL,
    ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : []),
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

const allowedOrigins = buildAllowedOrigins();

function isAllowedApiOrigin(originHeader: string, req: Request): boolean {
  if (allowedOrigins.has(originHeader)) return true;
  const host = req.get('host');
  if (host) {
    if (originHeader === `https://${host}` || originHeader === `http://${host}`) {
      return true;
    }
  }
  return false;
}

app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  const origin = req.get('origin');
  res.setHeader('Vary', 'Origin');

  if (origin) {
    if (!isAllowedApiOrigin(origin, req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked by CORS policy.' });
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  return next();
});

// Tight JSON body limit on API routes
app.use('/api', express.json({ limit: '64kb' }));

// Authenticated request type
interface AuthenticatedRequest extends Request {
  authUser?: DecodedIdToken;
}

// Verify Firebase ID token on all /api/* routes
async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  if (!adminApp) {
    return res.status(503).json({ error: 'Authentication service is not configured.' });
  }

  const authHeader = req.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192) {
    return res.status(401).json({ error: 'Invalid authentication token.' });
  }

  try {
    const decoded = await getAdminAuth(adminApp).verifyIdToken(idToken);
    if (decoded.email && decoded.email_verified === false) {
      return res.status(403).json({ error: 'Verified email required to access API.' });
    }
    req.authUser = decoded;
    return next();
  } catch {
    return res.status(401).json({ error: 'Expired or invalid authentication token.' });
  }
}

// Per-user + per-IP sliding window rate limiter for /api/ai/chat
const apiRateStore = new Map<string, { count: number; resetAt: number }>();
const API_WINDOW_MS = 60_000;
const API_MAX_REQUESTS = 25;

function apiRateLimiter(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const key = req.authUser?.uid ? `uid:${req.authUser.uid}` : `ip:${req.ip || 'unknown'}`;
  const now = Date.now();
  const current = apiRateStore.get(key);

  if (!current || now >= current.resetAt) {
    apiRateStore.set(key, { count: 1, resetAt: now + API_WINDOW_MS });
    return next();
  }

  if (current.count >= API_MAX_REQUESTS) {
    const retryAfter = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retryAfter));
    return res.status(429).json({
      error: `Rate limit exceeded. Try again in ${retryAfter}s.`,
    });
  }

  current.count += 1;
  return next();
}

// Periodically prune expired rate limit entries
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of apiRateStore.entries()) {
    if (now >= entry.resetAt) {
      apiRateStore.delete(key);
    }
  }
}, 5 * 60_000).unref();

// Initialize server-side GoogleGenAI SDK strictly from process.env
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;

if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
  try {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  } catch {
    console.warn('[AI Service] Could not initialize server AI client.');
  }
}

function stripSalutations(text: string): string {
  return text
    .replace(/^(hello|hi|hey|greetings|good\s+(morning|afternoon|evening|day))[,!\.\s]*/i, '')
    .replace(/^(counsel|user|colleague|advocate|esteemed colleague)[,!\.\s]*/i, '')
    .replace(/^(hope this helps|hope you are doing well|how can i help you today\??)[,!\.\s]*/i, '')
    .trim();
}

// Authenticated AI Legal Assistant Endpoint
app.post(
  '/api/ai/chat',
  requireFirebaseAuth,
  apiRateLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as { message?: unknown; chatHistory?: unknown };
    if (typeof body?.message !== 'string') {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const message = body.message.trim();
    if (!message || message.length > 2000) {
      return res.status(400).json({ error: 'Message must be between 1 and 2000 characters.' });
    }

    if (!aiClient) {
      return res.status(503).json({ error: 'AI service is not configured on this server.' });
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

      const response = await aiClient.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: contents as any,
        config: {
          systemInstruction,
          temperature: 0.3,
        },
      });

      const rawText = response.text || '';
      const text = stripSalutations(rawText);
      if (!text) {
        return res.status(502).json({ error: 'No response generated.' });
      }
      return res.json({ text });
    } catch {
      return res.status(502).json({ error: 'AI generation failed. Please try again.' });
    }
  }
);

function escapeHtmlText(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getCommsGatewayStatus() {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const sendgridKey = process.env.SENDGRID_API_KEY?.trim();
  const brevoKey = process.env.BREVO_API_KEY?.trim();
  const mailFrom = process.env.MAIL_FROM_EMAIL?.trim();

  const emailProvider = resendKey
    ? 'resend'
    : sendgridKey && mailFrom
    ? 'sendgrid'
    : brevoKey && mailFrom
    ? 'brevo'
    : null;

  const waToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const twilioFrom = process.env.TWILIO_WHATSAPP_FROM?.trim();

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

const SIMPLE_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

app.get('/api/comms/status', requireFirebaseAuth, (_req: AuthenticatedRequest, res: Response) => {
  return res.json(getCommsGatewayStatus());
});

app.post(
  '/api/comms/email',
  requireFirebaseAuth,
  apiRateLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as {
      to?: unknown;
      toName?: unknown;
      subject?: unknown;
      body?: unknown;
      matterNumber?: unknown;
      privileged?: unknown;
      firmName?: unknown;
    };

    if (typeof body?.to !== 'string' || !SIMPLE_EMAIL_RE.test(body.to.trim()) || body.to.trim().length > 254) {
      return res.status(400).json({ error: 'Valid recipient email address is required.' });
    }
    if (typeof body?.subject !== 'string' || !body.subject.trim() || body.subject.trim().length > 300) {
      return res.status(400).json({ error: 'Subject must be between 1 and 300 characters.' });
    }
    if (typeof body?.body !== 'string' || !body.body.trim() || body.body.trim().length > 20000) {
      return res.status(400).json({ error: 'Message body must be between 1 and 20,000 characters.' });
    }

    const toEmail = body.to.trim();
    const toName = typeof body.toName === 'string' ? body.toName.trim().slice(0, 160) : '';
    const subject = body.subject.trim();
    const textBody = body.body.trim();
    const matterNumber =
      typeof body.matterNumber === 'string' ? body.matterNumber.trim().slice(0, 64) : '';
    const privileged = Boolean(body.privileged);
    const firmName =
      typeof body.firmName === 'string' && body.firmName.trim()
        ? body.firmName.trim().replace(/[\r\n<>]/g, '').slice(0, 100)
        : 'Vano-Law Legal Portal';
    const replyToEmail =
      req.authUser?.email && SIMPLE_EMAIL_RE.test(req.authUser.email) ? req.authUser.email : undefined;

    const fullText = [
      matterNumber ? `Matter Reference: #${matterNumber}` : null,
      textBody,
      privileged
        ? '\n---\nADVOCATE-CLIENT PRIVILEGED & CONFIDENTIAL: Intended strictly for the named recipient.'
        : null,
    ]
      .filter(Boolean)
      .join('\n\n');

    const fullHtml = `
      <div style="font-family: Arial, sans-serif; color: #1e293b; line-height: 1.6;">
        ${
          matterNumber
            ? `<p style="font-size: 12px; color: #0369a1; font-weight: bold;">Matter Reference: #${escapeHtmlText(matterNumber)}</p>`
            : ''
        }
        <div style="white-space: pre-wrap;">${escapeHtmlText(textBody)}</div>
        ${
          privileged
            ? '<hr style="margin: 20px 0; border: none; border-top: 1px solid #e2e8f0;" /><p style="font-size: 11px; color: #64748b;"><strong>ADVOCATE-CLIENT PRIVILEGED &amp; CONFIDENTIAL:</strong> Intended strictly for the named recipient.</p>'
            : ''
        }
      </div>
    `;

    const resendKey = process.env.RESEND_API_KEY?.trim();
    const sendgridKey = process.env.SENDGRID_API_KEY?.trim();
    const brevoKey = process.env.BREVO_API_KEY?.trim();
    const mailFrom = process.env.MAIL_FROM_EMAIL?.trim();

    if (resendKey) {
      const fromAddr = mailFrom ? `${firmName} <${mailFrom}>` : `${firmName} <onboarding@resend.dev>`;
      try {
        const providerRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromAddr,
            to: [toName ? `${toName.replace(/[\r\n<>]/g, '')} <${toEmail}>` : toEmail],
            subject,
            text: fullText,
            html: fullHtml,
            ...(replyToEmail ? { reply_to: replyToEmail } : {}),
          }),
        });
        const providerJson = (await providerRes.json().catch(() => ({}))) as {
          id?: string;
          message?: string;
        };
        if (!providerRes.ok) {
          return res.status(502).json({
            delivered: false,
            configured: true,
            provider: 'resend',
            error: providerJson.message || 'Resend rejected the outbound email request.',
          });
        }
        return res.json({
          delivered: true,
          configured: true,
          provider: 'resend',
          providerMessageId: providerJson.id || undefined,
        });
      } catch {
        return res.status(502).json({
          delivered: false,
          configured: true,
          provider: 'resend',
          error: 'Could not reach Resend email service.',
        });
      }
    }

    if (sendgridKey && mailFrom) {
      try {
        const providerRes = await fetch('https://api.sendgrid.com/v3/mail/send', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${sendgridKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            personalizations: [{ to: [{ email: toEmail, ...(toName ? { name: toName } : {}) }] }],
            from: { email: mailFrom, name: firmName },
            ...(replyToEmail ? { reply_to: { email: replyToEmail } } : {}),
            subject,
            content: [
              { type: 'text/plain', value: fullText },
              { type: 'text/html', value: fullHtml },
            ],
          }),
        });
        if (!providerRes.ok) {
          const errJson = (await providerRes.json().catch(() => ({}))) as {
            errors?: Array<{ message?: string }>;
          };
          return res.status(502).json({
            delivered: false,
            configured: true,
            provider: 'sendgrid',
            error:
              errJson.errors?.[0]?.message || 'SendGrid rejected the outbound email request.',
          });
        }
        return res.json({
          delivered: true,
          configured: true,
          provider: 'sendgrid',
          providerMessageId: providerRes.headers.get('x-message-id') || undefined,
        });
      } catch {
        return res.status(502).json({
          delivered: false,
          configured: true,
          provider: 'sendgrid',
          error: 'Could not reach SendGrid email service.',
        });
      }
    }

    if (brevoKey && mailFrom) {
      try {
        const providerRes = await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: {
            'api-key': brevoKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            sender: { email: mailFrom, name: firmName },
            to: [{ email: toEmail, ...(toName ? { name: toName } : {}) }],
            ...(replyToEmail ? { replyTo: { email: replyToEmail } } : {}),
            subject,
            textContent: fullText,
            htmlContent: fullHtml,
          }),
        });
        const providerJson = (await providerRes.json().catch(() => ({}))) as {
          messageId?: string;
          message?: string;
        };
        if (!providerRes.ok) {
          return res.status(502).json({
            delivered: false,
            configured: true,
            provider: 'brevo',
            error: providerJson.message || 'Brevo rejected the outbound email request.',
          });
        }
        return res.json({
          delivered: true,
          configured: true,
          provider: 'brevo',
          providerMessageId: providerJson.messageId || undefined,
        });
      } catch {
        return res.status(502).json({
          delivered: false,
          configured: true,
          provider: 'brevo',
          error: 'Could not reach Brevo email service.',
        });
      }
    }

    return res.status(503).json({
      delivered: false,
      configured: false,
      error:
        'Live email gateway is not configured on this server. Add RESEND_API_KEY (or SENDGRID_API_KEY / BREVO_API_KEY) and MAIL_FROM_EMAIL in server Secrets.',
    });
  }
);

app.post(
  '/api/comms/whatsapp',
  requireFirebaseAuth,
  apiRateLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as {
      toPhone?: unknown;
      message?: unknown;
    };

    if (typeof body?.toPhone !== 'string') {
      return res.status(400).json({ error: 'Recipient phone number is required.' });
    }
    const digits = body.toPhone.replace(/[^0-9]/g, '');
    if (digits.length < 7 || digits.length > 16) {
      return res.status(400).json({
        error: 'Enter a valid WhatsApp phone number with country code (e.g. +254712345678).',
      });
    }

    if (typeof body?.message !== 'string' || !body.message.trim() || body.message.trim().length > 4096) {
      return res.status(400).json({ error: 'WhatsApp message must be between 1 and 4096 characters.' });
    }

    const messageText = body.message.trim();
    const waToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
    const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
    const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim();
    const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim();
    const twilioFrom = process.env.TWILIO_WHATSAPP_FROM?.trim();

    if (waToken && waPhoneId) {
      try {
        const providerRes = await fetch(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(waPhoneId)}/messages`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${waToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              recipient_type: 'individual',
              to: digits,
              type: 'text',
              text: { preview_url: false, body: messageText },
            }),
          }
        );
        const providerJson = (await providerRes.json().catch(() => ({}))) as {
          messages?: Array<{ id?: string }>;
          error?: { message?: string };
        };
        if (!providerRes.ok) {
          return res.status(502).json({
            delivered: false,
            configured: true,
            provider: 'meta',
            error:
              providerJson.error?.message ||
              'Meta WhatsApp Cloud API rejected the outbound message.',
          });
        }
        return res.json({
          delivered: true,
          configured: true,
          provider: 'meta',
          providerMessageId: providerJson.messages?.[0]?.id || undefined,
        });
      } catch {
        return res.status(502).json({
          delivered: false,
          configured: true,
          provider: 'meta',
          error: 'Could not reach Meta WhatsApp Cloud API.',
        });
      }
    }

    if (twilioSid && twilioToken && twilioFrom) {
      try {
        const fromNormalized = twilioFrom.startsWith('whatsapp:')
          ? twilioFrom
          : `whatsapp:+${twilioFrom.replace(/[^0-9]/g, '')}`;
        const form = new URLSearchParams({
          To: `whatsapp:+${digits}`,
          From: fromNormalized,
          Body: messageText,
        });
        const providerRes = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(twilioSid)}/Messages.json`,
          {
            method: 'POST',
            headers: {
              Authorization: `Basic ${Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64')}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: form.toString(),
          }
        );
        const providerJson = (await providerRes.json().catch(() => ({}))) as {
          sid?: string;
          message?: string;
        };
        if (!providerRes.ok) {
          return res.status(502).json({
            delivered: false,
            configured: true,
            provider: 'twilio',
            error: providerJson.message || 'Twilio WhatsApp API rejected the message.',
          });
        }
        return res.json({
          delivered: true,
          configured: true,
          provider: 'twilio',
          providerMessageId: providerJson.sid || undefined,
        });
      } catch {
        return res.status(502).json({
          delivered: false,
          configured: true,
          provider: 'twilio',
          error: 'Could not reach Twilio WhatsApp API.',
        });
      }
    }

    return res.status(503).json({
      delivered: false,
      configured: false,
      error:
        'Live WhatsApp gateway is not configured on this server. Add WHATSAPP_ACCESS_TOKEN & WHATSAPP_PHONE_NUMBER_ID (Meta Cloud API) or TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN & TWILIO_WHATSAPP_FROM in server Secrets.',
    });
  }
);

// Reject unknown API routes with JSON 404 instead of SPA fallback
app.use('/api', (_req: Request, res: Response) => {
  return res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { dotfiles: 'ignore', index: false }));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    if (!isProduction) {
      console.info(`[Vano-Law Server] Running on http://0.0.0.0:${PORT}`);
    }
  });
}

startServer().catch(() => {
  console.error('[Vano-Law Server] Startup failure.');
  process.exit(1);
});
