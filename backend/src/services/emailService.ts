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

export function buildWelcomeEmailHtml(payload: WelcomeEmailPayload): string {
  const expiryLabel = new Date(payload.trialEndsAtIso).toUTCString();
  const supportEmail = process.env.SUPPORT_EMAIL || 'support@securiq.co';
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Welcome to Securiq</title>
  </head>
  <body style="margin:0;padding:0;background:#090d16;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#e2e8f0;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:36px 16px;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#111827;border:1px solid #1f2937;border-radius:14px;overflow:hidden;">
            <tr>
              <td style="padding:28px 32px 16px;">
                <div style="font-size:18px;font-weight:800;letter-spacing:0.06em;color:#ffffff;">SECURIQ<span style="color:#f97316;">.</span></div>
                <h1 style="margin:18px 0 8px;font-size:22px;line-height:1.3;color:#ffffff;">Welcome to Securiq &mdash; Your 7-Day Free Trial Is Activated</h1>
                <p style="margin:0;font-size:14px;line-height:1.6;color:#94a3b8;">
                  Your Securiq trial has been successfully activated. Your account is ready. Use the credentials below to access your dashboard and complete your initial setup.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 24px;">
                <table width="100%" cellpadding="0" cellspacing="0" style="background:#0b1120;border:1px solid #1e293b;border-radius:10px;padding:16px 18px;">
                  <tr><td style="padding:5px 0;font-size:13px;color:#94a3b8;">Selected Plan</td><td align="right" style="padding:5px 0;font-size:13px;font-weight:700;color:#ffffff;">${payload.planName} (7-Day Free Trial)</td></tr>
                  <tr><td style="padding:5px 0;font-size:13px;color:#94a3b8;">Trial Expires</td><td align="right" style="padding:5px 0;font-size:13px;color:#e2e8f0;">${expiryLabel}</td></tr>
                  <tr><td style="padding:5px 0;font-size:13px;color:#94a3b8;">Registered Email</td><td align="right" style="padding:5px 0;font-size:13px;color:#e2e8f0;">${payload.to}</td></tr>
                  <tr><td style="padding:5px 0;font-size:13px;color:#94a3b8;">Username</td><td align="right" style="padding:5px 0;font-size:13px;font-family:monospace;color:#f8fafc;">${payload.username}</td></tr>
                  <tr><td style="padding:5px 0;font-size:13px;color:#94a3b8;">One-Time Password</td><td align="right" style="padding:5px 0;font-size:13px;font-family:monospace;font-weight:700;color:#fb923c;">${payload.tempPassword}</td></tr>
                </table>
                <p style="margin:14px 0 18px;font-size:12px;line-height:1.5;color:#94a3b8;">
                  For your security, this one-time password expires in 24 hours and must be changed immediately on your first sign-in.
                </p>
                <a href="${payload.dashboardUrl}/login" style="display:inline-block;padding:12px 24px;background:#f97316;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;border-radius:8px;">
                  Sign In to Dashboard
                </a>
                <p style="margin:22px 0 0;font-size:12px;color:#64748b;">
                  Need help? Contact <a href="mailto:${supportEmail}" style="color:#94a3b8;">${supportEmail}</a>.
                </p>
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
        subject: 'Welcome to Securiq — Your 7-Day Free Trial Is Activated',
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
