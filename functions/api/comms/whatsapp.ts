import {
  type PagesCommsContext,
  handleCorsPreflight,
  jsonResponse,
  authenticateCommsRequest,
  MAX_COMMS_BODY_BYTES,
} from '../../_lib/edgeComms';

function encodeBasicAuth(username: string, password: string): string {
  const bytes = new TextEncoder().encode(`${username}:${password}`);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function onRequest(context: PagesCommsContext): Promise<Response> {
  const { request, env } = context;
  const cors = handleCorsPreflight(request, env);
  if (cors.response) return cors.response;

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, cors.corsOrigin);
  }

  const authResult = await authenticateCommsRequest(request, env, cors.corsOrigin, true);
  if (authResult.errorResponse) return authResult.errorResponse;

  const contentLengthHeader = Number(request.headers.get('content-length') || '0');
  if (Number.isFinite(contentLengthHeader) && contentLengthHeader > MAX_COMMS_BODY_BYTES) {
    return jsonResponse({ error: 'Request payload too large.' }, 413, cors.corsOrigin);
  }

  let bodyText = '';
  try {
    bodyText = await request.text();
  } catch {
    return jsonResponse({ error: 'Invalid request body.' }, 400, cors.corsOrigin);
  }

  if (new TextEncoder().encode(bodyText).byteLength > MAX_COMMS_BODY_BYTES) {
    return jsonResponse({ error: 'Request payload too large.' }, 413, cors.corsOrigin);
  }

  let body: {
    toPhone?: unknown;
    message?: unknown;
  };
  try {
    body = JSON.parse(bodyText) as typeof body;
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload.' }, 400, cors.corsOrigin);
  }

  if (typeof body?.toPhone !== 'string') {
    return jsonResponse({ error: 'Recipient phone number is required.' }, 400, cors.corsOrigin);
  }
  const digits = body.toPhone.replace(/[^0-9]/g, '');
  if (digits.length < 7 || digits.length > 16) {
    return jsonResponse(
      {
        error: 'Enter a valid WhatsApp phone number with country code (e.g. +254712345678).',
      },
      400,
      cors.corsOrigin
    );
  }

  if (
    typeof body?.message !== 'string' ||
    !body.message.trim() ||
    body.message.trim().length > 4096
  ) {
    return jsonResponse(
      { error: 'WhatsApp message must be between 1 and 4096 characters.' },
      400,
      cors.corsOrigin
    );
  }

  const messageText = body.message.trim();
  const waToken = env.WHATSAPP_ACCESS_TOKEN?.trim();
  const waPhoneId = env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const twilioSid = env.TWILIO_ACCOUNT_SID?.trim();
  const twilioToken = env.TWILIO_AUTH_TOKEN?.trim();
  const twilioFrom = env.TWILIO_WHATSAPP_FROM?.trim();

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
        return jsonResponse(
          {
            delivered: false,
            configured: true,
            provider: 'meta',
            error:
              providerJson.error?.message ||
              'Meta WhatsApp Cloud API rejected the outbound message.',
          },
          502,
          cors.corsOrigin
        );
      }
      return jsonResponse(
        {
          delivered: true,
          configured: true,
          provider: 'meta',
          providerMessageId: providerJson.messages?.[0]?.id || undefined,
        },
        200,
        cors.corsOrigin
      );
    } catch {
      return jsonResponse(
        {
          delivered: false,
          configured: true,
          provider: 'meta',
          error: 'Could not reach Meta WhatsApp Cloud API.',
        },
        502,
        cors.corsOrigin
      );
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
            Authorization: `Basic ${encodeBasicAuth(twilioSid, twilioToken)}`,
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
        return jsonResponse(
          {
            delivered: false,
            configured: true,
            provider: 'twilio',
            error: providerJson.message || 'Twilio WhatsApp API rejected the message.',
          },
          502,
          cors.corsOrigin
        );
      }
      return jsonResponse(
        {
          delivered: true,
          configured: true,
          provider: 'twilio',
          providerMessageId: providerJson.sid || undefined,
        },
        200,
        cors.corsOrigin
      );
    } catch {
      return jsonResponse(
        {
          delivered: false,
          configured: true,
          provider: 'twilio',
          error: 'Could not reach Twilio WhatsApp API.',
        },
        502,
        cors.corsOrigin
      );
    }
  }

  return jsonResponse(
    {
      delivered: false,
      configured: false,
      error:
        'Live WhatsApp gateway is not configured on this server. Add WHATSAPP_ACCESS_TOKEN & WHATSAPP_PHONE_NUMBER_ID (Meta Cloud API) or TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN & TWILIO_WHATSAPP_FROM in server Secrets.',
    },
    503,
    cors.corsOrigin
  );
}
