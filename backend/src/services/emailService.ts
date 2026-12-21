/**
 * Transactional welcome email service via Resend REST API.
 * Never fakes delivery and never logs temporary passwords.
 */
export interface WelcomeEmailPayload {
  to: string;
  planName: 'Seed' | 'Scale';
  username: string;
  tempPassword: string;
  trialEndsAtIso: string;
  dashboardUrl: string;
}

export interface EmailDeliveryResult {
  status: 'sent' | 'failed' | 'pending_config';
  providerId?: string;
  error?: string;
}

export function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildWelcomeEmailHtml(payload: WelcomeEmailPayload): string {
  const expiryLabel = escapeHtml(
    new Date(payload.trialEndsAtIso).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  );
  const supportEmail = escapeHtml(process.env.SUPPORT_EMAIL || 'hello@securiq.co');
  const safePlan = escapeHtml(payload.planName);
  const safeTo = escapeHtml(payload.to);
  const safeUsername = escapeHtml(payload.username);
  const safeTempPw = escapeHtml(payload.tempPassword);
  const safeLoginUrl = escapeHtml(`${payload.dashboardUrl.replace(/\/$/, '')}/login`);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Welcome to Securiq</title>
  </head>
  <body style="margin:0;padding:0;background:#060b16;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#e2e8f0;-webkit-font-smoothing:antialiased;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#060b16;padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#0c1425;border:1px solid #1e293b;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="height:3px;background:linear-gradient(90deg,#2563eb,#60a5fa);font-size:0;line-height:0;">&nbsp;</td>
            </tr>
            <tr>
              <td style="padding:32px 32px 20px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="font-size:18px;font-weight:800;letter-spacing:0.08em;color:#ffffff;">
                      SECURIQ<span style="color:#3b82f6;">.</span>
                    </td>
                    <td align="right">
                      <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#172554;border:1px solid #1d4ed8;font-size:11px;font-weight:600;color:#93c5fd;letter-spacing:0.03em;">
                        ${safePlan} &middot; 7-Day Trial
                      </span>
                    </td>
                  </tr>
                </table>
                <h1 style="margin:26px 0 10px;font-size:24px;font-weight:700;letter-spacing:-0.02em;line-height:1.25;color:#f8fafc;">
                  Your Securiq workspace is ready
                </h1>
                <p style="margin:0;font-size:14px;line-height:1.6;color:#94a3b8;">
                  Your 7-day <strong style="color:#e2e8f0;">${safePlan}</strong> trial is active. Use the credentials below to sign in and connect your AWS account with read-only access.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:4px 32px 28px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#070d1a;border:1px solid #1e293b;border-radius:12px;">
                  <tr>
                    <td style="padding:12px 18px;border-bottom:1px solid #162033;font-size:13px;color:#94a3b8;">App URL</td>
                    <td align="right" style="padding:12px 18px;border-bottom:1px solid #162033;font-size:13px;">
                      <a href="${safeLoginUrl}" style="color:#60a5fa;text-decoration:none;font-weight:500;">${safeLoginUrl}</a>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:12px 18px;border-bottom:1px solid #162033;font-size:13px;color:#94a3b8;">Email</td>
                    <td align="right" style="padding:12px 18px;border-bottom:1px solid #162033;font-size:13px;color:#f1f5f9;">${safeTo}</td>
                  </tr>
                  <tr>
                    <td style="padding:12px 18px;border-bottom:1px solid #162033;font-size:13px;color:#94a3b8;">Username</td>
                    <td align="right" style="padding:12px 18px;border-bottom:1px solid #162033;font-size:13px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#f1f5f9;">${safeUsername}</td>
                  </tr>
                  <tr>
                    <td style="padding:12px 18px;border-bottom:1px solid #162033;font-size:13px;color:#94a3b8;">One-Time Password</td>
                    <td align="right" style="padding:12px 18px;border-bottom:1px solid #162033;">
                      <code style="display:inline-block;padding:3px 8px;border-radius:6px;background:#0f172a;border:1px solid #334155;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px;font-weight:700;color:#60a5fa;letter-spacing:0.02em;">${safeTempPw}</code>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:12px 18px;font-size:13px;color:#94a3b8;">Trial Ends</td>
                    <td align="right" style="padding:12px 18px;font-size:13px;color:#f1f5f9;">${expiryLabel}</td>
                  </tr>
                </table>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:24px;">
                  <tr>
                    <td align="left">
                      <a href="${safeLoginUrl}" style="display:inline-block;padding:13px 26px;background:#2563eb;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;border-radius:999px;">
                        Sign in to Securiq &rarr;
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin:20px 0 0;font-size:12px;line-height:1.55;color:#64748b;">
                  For your security, this one-time password expires in <strong style="color:#94a3b8;">24 hours</strong> and you will be prompted to set your own password on first sign-in. If you did not request this trial, you can safely ignore this email.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px;background:#070d1a;border-top:1px solid #1e293b;font-size:12px;color:#64748b;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td>Need help? <a href="mailto:${supportEmail}" style="color:#94a3b8;text-decoration:none;">${supportEmail}</a></td>
                    <td align="right"><a href="https://securiq.co" style="color:#64748b;text-decoration:none;">securiq.co</a></td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function sendWelcomeTrialEmail(
  payload: WelcomeEmailPayload
): Promise<EmailDeliveryResult> {
  const apiKey = process.env.RESEND_API_KEY || '';
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'Securiq <onboarding@securiq.co>';
  const replyTo = process.env.REPLY_TO_EMAIL || process.env.ONBOARDING_REPLY_TO || 'hello@securiq.co';

  if (!apiKey || apiKey.includes('your_resend')) {
    return {
      status: 'pending_config',
      error: 'RESEND_API_KEY is not configured in backend environment.',
    };
  }

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        from: fromEmail,
        to: [payload.to],
        reply_to: replyTo,
        subject: `Welcome to Securiq — Your ${payload.planName} 7-Day Free Trial Is Ready`,
        html: buildWelcomeEmailHtml(payload),
      }),
    });

    const data = (await resp.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!resp.ok) {
      return {
        status: 'failed',
        error: data?.message || `Resend returned HTTP ${resp.status}`,
      };
    }

    return {
      status: 'sent',
      providerId: data.id,
    };
  } catch (err) {
    return {
      status: 'failed',
      error: err instanceof Error ? err.message : 'Email delivery timeout.',
    };
  }
}

/**
 * Backwards-compatible wrapper used by accountProvisioning.ts for paid post-checkout onboarding.
 */
export async function sendPaidOnboardingEmail(params: {
  toEmail: string;
  tempPassword: string;
  planTier: 'seed' | 'scale';
  appLoginUrl: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const result = await sendWelcomeTrialEmail({
    to: params.toEmail,
    planName: params.planTier === 'scale' ? 'Scale' : 'Seed',
    username: params.toEmail.split('@')[0],
    tempPassword: params.tempPassword,
    trialEndsAtIso: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    dashboardUrl: params.appLoginUrl.replace(/\/login\/?$/, ''),
  });
  return {
    sent: result.status === 'sent',
    reason: result.error,
  };
}
