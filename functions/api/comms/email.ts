import {
  type PagesCommsContext,
  handleCorsPreflight,
  jsonResponse,
  authenticateCommsRequest,
  escapeHtmlText,
  MAX_COMMS_BODY_BYTES,
  SIMPLE_EMAIL_RE,
} from '../../_lib/edgeComms';

export async function onRequest(context: PagesCommsContext): Promise<Response> {
  const { request, env } = context;
  const cors = handleCorsPreflight(request, env);
  if (cors.response) return cors.response;

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, cors.corsOrigin);
  }

  const authResult = await authenticateCommsRequest(request, env, cors.corsOrigin, true);
  if (authResult.errorResponse) return authResult.errorResponse;
  const authUser = authResult.user!;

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
    to?: unknown;
    toName?: unknown;
    subject?: unknown;
    body?: unknown;
    matterNumber?: unknown;
    privileged?: unknown;
    firmName?: unknown;
  };
  try {
    body = JSON.parse(bodyText) as typeof body;
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload.' }, 400, cors.corsOrigin);
  }

  if (
    typeof body?.to !== 'string' ||
    !SIMPLE_EMAIL_RE.test(body.to.trim()) ||
    body.to.trim().length > 254
  ) {
    return jsonResponse(
      { error: 'Valid recipient email address is required.' },
      400,
      cors.corsOrigin
    );
  }
  if (
    typeof body?.subject !== 'string' ||
    !body.subject.trim() ||
    body.subject.trim().length > 300
  ) {
    return jsonResponse(
      { error: 'Subject must be between 1 and 300 characters.' },
      400,
      cors.corsOrigin
    );
  }
  if (
    typeof body?.body !== 'string' ||
    !body.body.trim() ||
    body.body.trim().length > 20000
  ) {
    return jsonResponse(
      { error: 'Message body must be between 1 and 20,000 characters.' },
      400,
      cors.corsOrigin
    );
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
    authUser.email && SIMPLE_EMAIL_RE.test(authUser.email) ? authUser.email : undefined;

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

  const resendKey = env.RESEND_API_KEY?.trim();
  const sendgridKey = env.SENDGRID_API_KEY?.trim();
  const brevoKey = env.BREVO_API_KEY?.trim();
  const mailFrom = env.MAIL_FROM_EMAIL?.trim();

  if (resendKey) {
    const fromAddr = mailFrom
      ? `${firmName} <${mailFrom}>`
      : `${firmName} <onboarding@resend.dev>`;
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
        return jsonResponse(
          {
            delivered: false,
            configured: true,
            provider: 'resend',
            error: providerJson.message || 'Resend rejected the outbound email request.',
          },
          502,
          cors.corsOrigin
        );
      }
      return jsonResponse(
        {
          delivered: true,
          configured: true,
          provider: 'resend',
          providerMessageId: providerJson.id || undefined,
        },
        200,
        cors.corsOrigin
      );
    } catch {
      return jsonResponse(
        {
          delivered: false,
          configured: true,
          provider: 'resend',
          error: 'Could not reach Resend email service.',
        },
        502,
        cors.corsOrigin
      );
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
        return jsonResponse(
          {
            delivered: false,
            configured: true,
            provider: 'sendgrid',
            error:
              errJson.errors?.[0]?.message || 'SendGrid rejected the outbound email request.',
          },
          502,
          cors.corsOrigin
        );
      }
      return jsonResponse(
        {
          delivered: true,
          configured: true,
          provider: 'sendgrid',
          providerMessageId: providerRes.headers.get('x-message-id') || undefined,
        },
        200,
        cors.corsOrigin
      );
    } catch {
      return jsonResponse(
        {
          delivered: false,
          configured: true,
          provider: 'sendgrid',
          error: 'Could not reach SendGrid email service.',
        },
        502,
        cors.corsOrigin
      );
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
        return jsonResponse(
          {
            delivered: false,
            configured: true,
            provider: 'brevo',
            error: providerJson.message || 'Brevo rejected the outbound email request.',
          },
          502,
          cors.corsOrigin
        );
      }
      return jsonResponse(
        {
          delivered: true,
          configured: true,
          provider: 'brevo',
          providerMessageId: providerJson.messageId || undefined,
        },
        200,
        cors.corsOrigin
      );
    } catch {
      return jsonResponse(
        {
          delivered: false,
          configured: true,
          provider: 'brevo',
          error: 'Could not reach Brevo email service.',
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
        'Live email gateway is not configured on this server. Add RESEND_API_KEY (or SENDGRID_API_KEY / BREVO_API_KEY) and MAIL_FROM_EMAIL in server Secrets.',
    },
    503,
    cors.corsOrigin
  );
}
