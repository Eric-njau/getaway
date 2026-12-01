import {
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  linkWithPopup,
} from 'firebase/auth';
import { auth } from '../firebase';
import { CRMMailboxMessage } from '../types';

export const GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.readonly',
] as const;

const gmailProvider = new GoogleAuthProvider();
for (const scope of GMAIL_SCOPES) {
  gmailProvider.addScope(scope);
}
gmailProvider.setCustomParameters({
  prompt: 'consent',
  include_granted_scopes: 'true',
});

// Strictly in-memory token cache (never stored in localStorage or sessionStorage)
let cachedGmailAccessToken: string | null = null;
let cachedGmailEmail: string | null = null;
const listeners = new Set<() => void>();

function notifyGmailStateChange() {
  listeners.forEach((fn) => fn());
}

onAuthStateChanged(auth, (user) => {
  if (!user) {
    cachedGmailAccessToken = null;
    cachedGmailEmail = null;
    notifyGmailStateChange();
  }
});

export function subscribeGmailConnection(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getGmailConnectionState(): {
  connected: boolean;
  email: string | null;
} {
  return {
    connected: Boolean(cachedGmailAccessToken),
    email: cachedGmailEmail,
  };
}

export function disconnectGmailSession(): void {
  cachedGmailAccessToken = null;
  cachedGmailEmail = null;
  notifyGmailStateChange();
}

export async function connectGmailAccount(): Promise<{
  accessToken: string;
  email: string | null;
}> {
  const currentUser = auth.currentUser;
  let result;

  if (currentUser) {
    const hasGoogleProvider = currentUser.providerData.some(
      (p) => p.providerId === 'google.com'
    );
    if (hasGoogleProvider) {
      try {
        result = await reauthenticateWithPopup(currentUser, gmailProvider);
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code || '';
        if (code === 'auth/user-mismatch') {
          throw new Error(
            `Please choose your signed-in Google account (${currentUser.email || 'matching account'}) in the Google popup.`
          );
        }
        throw err;
      }
    } else {
      try {
        result = await linkWithPopup(currentUser, gmailProvider);
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code || '';
        if (
          code === 'auth/credential-already-in-use' ||
          code === 'auth/email-already-in-use' ||
          code === 'auth/provider-already-linked'
        ) {
          result = await signInWithPopup(auth, gmailProvider);
        } else {
          throw err;
        }
      }
    }
  } else {
    result = await signInWithPopup(auth, gmailProvider);
  }

  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error(
      'Google did not return a Gmail access token. Please allow Gmail read & send permissions in the popup.'
    );
  }

  cachedGmailAccessToken = credential.accessToken;
  cachedGmailEmail = result.user.email || auth.currentUser?.email || null;
  notifyGmailStateChange();

  return {
    accessToken: cachedGmailAccessToken,
    email: cachedGmailEmail,
  };
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHeaderValue(raw: string): string {
  return raw.replace(/[\r\n]+/g, ' ').trim();
}

function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function encodeUtf8Base64Url(text: string): string {
  return encodeUtf8Base64(text)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function encodeMimeSubject(subject: string): string {
  const clean = sanitizeHeaderValue(subject);
  // Use RFC 2047 UTF-8 Base64 encoding so Unicode characters always send cleanly
  return `=?UTF-8?B?${encodeUtf8Base64(clean)}?=`;
}

export async function sendViaGmailApi(params: {
  toEmail: string;
  toName?: string;
  subject: string;
  body: string;
  matterNumber?: string;
  privileged?: boolean;
  firmName?: string;
}): Promise<{ messageId: string; threadId?: string }> {
  if (!cachedGmailAccessToken) {
    throw new Error('Connect your Gmail account first to send emails directly.');
  }

  const cleanToEmail = sanitizeHeaderValue(params.toEmail);
  const cleanToName = params.toName
    ? sanitizeHeaderValue(params.toName).replace(/[<>"]/g, '')
    : '';
  const toHeader = cleanToName ? `"${cleanToName}" <${cleanToEmail}>` : cleanToEmail;
  const fromEmail = cachedGmailEmail || auth.currentUser?.email || '';
  const cleanFirm = sanitizeHeaderValue(params.firmName || 'Vano-Law Legal Portal').replace(
    /[<>"]/g,
    ''
  );
  const fromHeader = fromEmail ? `"${cleanFirm}" <${fromEmail}>` : undefined;

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; color: #1e293b; line-height: 1.6;">
      ${
        params.matterNumber
          ? `<p style="font-size: 12px; color: #0369a1; font-weight: bold;">Matter Reference: #${escapeHtml(
              params.matterNumber
            )}</p>`
          : ''
      }
      <div style="white-space: pre-wrap;">${escapeHtml(params.body)}</div>
      ${
        params.privileged
          ? '<hr style="margin: 20px 0; border: none; border-top: 1px solid #e2e8f0;" /><p style="font-size: 11px; color: #64748b;"><strong>ADVOCATE-CLIENT PRIVILEGED &amp; CONFIDENTIAL:</strong> Intended strictly for the named recipient.</p>'
          : ''
      }
    </div>
  `.trim();

  const headers = [
    fromHeader ? `From: ${fromHeader}` : null,
    `To: ${toHeader}`,
    `Subject: ${encodeMimeSubject(params.subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset="UTF-8"',
  ]
    .filter(Boolean)
    .join('\r\n');

  const rawMime = `${headers}\r\n\r\n${htmlBody}`;
  const rawEncoded = encodeUtf8Base64Url(rawMime);

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cachedGmailAccessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: rawEncoded }),
  });

  if (res.status === 401) {
    disconnectGmailSession();
    throw new Error('Gmail session expired. Click "Sign in with Google" to reconnect Gmail.');
  }

  const data = (await res.json().catch(() => ({}))) as {
    id?: string;
    threadId?: string;
    error?: { message?: string };
  };

  if (!res.ok || !data.id) {
    throw new Error(data.error?.message || 'Gmail refused to send this message.');
  }

  return {
    messageId: data.id,
    threadId: data.threadId,
  };
}

interface GmailPart {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailPart[];
}

interface GmailMessageResource {
  id: string;
  labelIds?: string[];
  snippet?: string;
  internalDate?: string;
  payload?: {
    mimeType?: string;
    headers?: Array<{ name: string; value: string }>;
    body?: { data?: string };
    parts?: GmailPart[];
  };
}

function decodeBase64UrlUtf8(raw: string): string {
  let normalized = raw.replace(/-/g, '+').replace(/_/g, '/');
  const mod = normalized.length % 4;
  if (mod > 0) normalized += '='.repeat(4 - mod);
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function htmlToPlainText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractGmailBody(payload?: GmailMessageResource['payload']): string {
  if (!payload) return '';
  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeBase64UrlUtf8(payload.body.data).trim();
  }

  const stack: GmailPart[] = [...(payload.parts || [])];
  let htmlFallback = '';
  while (stack.length > 0) {
    const part = stack.shift()!;
    if (part.mimeType === 'text/plain' && part.body?.data) {
      return decodeBase64UrlUtf8(part.body.data).trim();
    }
    if (part.mimeType === 'text/html' && part.body?.data && !htmlFallback) {
      htmlFallback = htmlToPlainText(decodeBase64UrlUtf8(part.body.data));
    }
    if (part.parts?.length) {
      stack.push(...part.parts);
    }
  }

  if (payload.mimeType === 'text/html' && payload.body?.data) {
    return htmlToPlainText(decodeBase64UrlUtf8(payload.body.data));
  }
  return htmlFallback;
}

function parseAddressHeader(raw: string): { name: string; email: string } {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(?:"?([^"]*)"?\s*)?<([^>\s]+@[^>\s]+)>$/);
  if (match) {
    return {
      name: (match[1] || match[2]).trim(),
      email: match[2].trim(),
    };
  }
  return {
    name: trimmed || 'Unknown Sender',
    email: trimmed.includes('@') ? trimmed : '',
  };
}

export async function syncGmailInbox(
  tenantId: string,
  maxResults = 12
): Promise<CRMMailboxMessage[]> {
  if (!cachedGmailAccessToken) {
    throw new Error('Connect your Gmail account first to sync incoming emails.');
  }

  const listRes = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?labelIds=INBOX&maxResults=${maxResults}`,
    {
      headers: {
        Authorization: `Bearer ${cachedGmailAccessToken}`,
      },
    }
  );

  if (listRes.status === 401) {
    disconnectGmailSession();
    throw new Error('Gmail session expired. Click "Sign in with Google" to reconnect Gmail.');
  }

  if (!listRes.ok) {
    throw new Error('Could not read messages from Gmail Inbox.');
  }

  const listData = (await listRes.json()) as {
    messages?: Array<{ id: string }>;
  };
  const messageRefs = listData.messages || [];
  if (messageRefs.length === 0) return [];

  const details = await Promise.all(
    messageRefs.map(async (ref) => {
      const msgRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(
          ref.id
        )}?format=full`,
        {
          headers: {
            Authorization: `Bearer ${cachedGmailAccessToken!}`,
          },
        }
      );
      if (!msgRes.ok) return null;
      return (await msgRes.json()) as GmailMessageResource;
    })
  );

  const synced: CRMMailboxMessage[] = [];
  for (const item of details) {
    if (!item) continue;
    const headers = item.payload?.headers || [];
    const getHeader = (name: string) =>
      headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';

    const from = parseAddressHeader(getHeader('From'));
    const to = parseAddressHeader(
      getHeader('To') || cachedGmailEmail || auth.currentUser?.email || ''
    );
    const subject = getHeader('Subject').trim() || '(No Subject)';
    const body = extractGmailBody(item.payload) || item.snippet || '';
    const tsMs = Number(item.internalDate || Date.now());
    const timestamp = new Date(Number.isFinite(tsMs) ? tsMs : Date.now())
      .toISOString()
      .replace('T', ' ')
      .substring(0, 16);

    synced.push({
      id: `gmail_${item.id}`,
      tenantId,
      folder: 'inbox',
      sender: from,
      recipient: to,
      subject,
      body: body.slice(0, 15000),
      timestamp,
      clientEmail: from.email || undefined,
      isRead: !(item.labelIds || []).includes('UNREAD'),
      isStarred: (item.labelIds || []).includes('STARRED'),
      hasAttachments: false,
      privileged: false,
      deliveryStatus: 'Received',
      deliveryProvider: 'gmail',
      providerMessageId: item.id,
    });
  }

  return synced;
}
