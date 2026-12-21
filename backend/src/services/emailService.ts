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
  <body style="margin:0;padding:0;background:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;-webkit-font-smoothing:antialiased;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;padding:48px 20px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;">
            <tr>
              <td style="padding:0 0 28px;border-bottom:1px solid #e5e7eb;">
                <span style="font-size:16px;font-weight:800;letter-spacing:0.06em;color:#0a0a0a;">SECURIQ.</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px 0 0;">
                <h1 style="margin:0 0 12px;font-size:24px;font-weight:600;letter-spacing:-0.025em;line-height:1.25;color:#111827;">
                  Your Securiq workspace is ready
                </h1>
                <p style="margin:0 0 28px;font-size:15px;line-height:1.6;color:#4b5563;">
                  Your 7-day <strong style="color:#111827;font-weight:600;">${safePlan}</strong> trial is active. Use the temporary credentials below to sign in and connect your AWS account with read-only access.
                </p>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;">
                  <tr>
                    <td style="padding:12px 16px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#6b7280;">App URL</td>
                    <td align="right" style="padding:12px 16px;border-bottom:1px solid #e5e7eb;font-size:13px;">
                      <a href="${safeLoginUrl}" style="color:#111827;text-decoration:underline;">${safeLoginUrl}</a>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:12px 16px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#6b7280;">Email</td>
                    <td align="right" style="padding:12px 16px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#111827;">${safeTo}</td>
                  </tr>
                  <tr>
                    <td style="padding:12px 16px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#6b7280;">Username</td>
                    <td align="right" style="padding:12px 16px;border-bottom:1px solid #e5e7eb;font-size:13px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#111827;">${safeUsername}</td>
                  </tr>
                  <tr>
                    <td style="padding:12px 16px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#6b7280;">One-Time Password</td>
                    <td align="right" style="padding:12px 16px;border-bottom:1px solid #e5e7eb;">
                      <code style="display:inline-block;padding:2px 8px;border-radius:5px;background:#ffffff;border:1px solid #d1d5db;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px;font-weight:600;color:#111827;">${safeTempPw}</code>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:12px 16px;font-size:13px;color:#6b7280;">Trial Ends</td>
                    <td align="right" style="padding:12px 16px;font-size:13px;color:#111827;">${expiryLabel}</td>
                  </tr>
                </table>

                <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:28px;">
                  <tr>
                    <td>
                      <a href="${safeLoginUrl}" style="display:inline-block;padding:12px 24px;background:#111827;color:#ffffff;text-decoration:none;font-size:14px;font-weight:500;border-radius:8px;">
                        Sign in to Securiq
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin:24px 0 0;font-size:13px;line-height:1.55;color:#6b7280;">
                  This one-time password expires in 24 hours. You will be asked to set your own password on first sign-in. If you didn&rsquo;t request this trial, you can ignore this email.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 0 0;margin-top:32px;border-top:1px solid #e5e7eb;font-size:12px;color:#9ca3af;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding-top:20px;">
                  <tr>
                    <td>Questions? Reply to <a href="mailto:${supportEmail}" style="color:#6b7280;text-decoration:underline;">${supportEmail}</a></td>
                    <td align="right"><a href="https://securiq.co" style="color:#9ca3af;text-decoration:none;">securiq.co</a></td>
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
