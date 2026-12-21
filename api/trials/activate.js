import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

function getSupabaseEnv() {
  const rawUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const url = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return { url, serviceKey };
}

function generateSystemUsername(email) {
  const local =
    email
      .split('@')[0]
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 14) || 'user';
  const suffix = crypto.randomBytes(3).toString('hex');
  return `sq_${local}_${suffix}`;
}

function generateTemporaryPassword() {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*';
  const pick = (chars) => chars[crypto.randomInt(chars.length)];
  const raw = [
    pick(upper),
    pick(lower),
    pick(digits),
    pick(symbols),
    ...Array.from({ length: 10 }, () => pick(upper + lower + digits + symbols)),
  ];
  for (let i = raw.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [raw[i], raw[j]] = [raw[j], raw[i]];
  }
  return raw.join('');
}

function hashTemporaryPassword(tempPassword) {
  return crypto.createHash('sha256').update(tempPassword).digest('hex');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendWelcomeTrialEmail({ to, planName, username, tempPassword, trialEndsAtIso, dashboardUrl }) {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const from = (process.env.RESEND_FROM_EMAIL || process.env.EMAIL_FROM || 'Securiq <onboarding@securiq.co>').trim();
  const replyTo = (process.env.REPLY_TO_EMAIL || process.env.ONBOARDING_REPLY_TO || 'hello@securiq.co').trim();

  if (!apiKey) {
    return { status: 'pending', error: 'RESEND_API_KEY is not configured.' };
  }

  const safeLoginUrl = escapeHtml(`${dashboardUrl.replace(/\/$/, '')}/login`);
  const supportEmail = escapeHtml((process.env.SUPPORT_EMAIL || replyTo || 'hello@securiq.co').trim());
  const safePlan = escapeHtml(planName);
  const safeTo = escapeHtml(to);
  const safeUsername = escapeHtml(username);
  const safeTempPw = escapeHtml(tempPassword);
  const trialDate = escapeHtml(
    new Date(trialEndsAtIso).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  );

  const html = `<!doctype html>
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
                    <td align="right" style="padding:12px 18px;font-size:13px;color:#f1f5f9;">${trialDate}</td>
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

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: replyTo,
        subject: `Welcome to Securiq — Your ${planName} 7-Day Free Trial Is Ready`,
        html,
      }),
    });

    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      return { status: 'failed', error: `Resend HTTP ${resp.status}: ${text.slice(0, 200)}` };
    }
    return { status: 'sent', error: null };
  } catch (err) {
    return { status: 'failed', error: err?.message || 'Failed to reach Resend API.' };
  }
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
  }

  const email = String(body?.email || '').trim().toLowerCase();
  const plan = String(body?.plan || '').trim().toLowerCase();
  const source = body?.source === 'pricing' ? 'pricing' : 'hero';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 180) {
    return res.status(400).json({ error: 'Please enter a valid work email address.' });
  }
  if (plan !== 'seed' && plan !== 'scale') {
    return res.status(400).json({ error: 'Please select either Seed or Scale.' });
  }

  const { url, serviceKey } = getSupabaseEnv();
  if (!url || !serviceKey) {
    return res.status(503).json({
      code: 'SUPABASE_NOT_CONFIGURED',
      error: 'Trial backend is not configured yet. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel Environment Variables.',
    });
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    const { data: existingActivation } = await admin
      .from('trial_activations')
      .select('id, email_delivery_status, plan_tier')
      .eq('email', email)
      .maybeSingle();

    if (existingActivation) {
      return res.status(409).json({
        code: 'ACCOUNT_EXISTS',
        error: 'An account or trial request already exists for this email. Please sign in or use Forgot Password.',
      });
    }

    const username = generateSystemUsername(email);
    const tempPassword = generateTemporaryPassword();
    const tempPasswordHash = hashTemporaryPassword(tempPassword);
    const now = new Date();
    const trialEndsAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const tempExpiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const { data: createdUserData, error: createUserError } = await admin.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: {
        username,
        selected_plan: plan,
        activation_source: source,
        must_change_password: true,
        onboarding_step: 1,
        onboarding_completed: false,
      },
    });

    if (createUserError || !createdUserData?.user) {
      const msg = (createUserError?.message || '').toLowerCase();
      if (msg.includes('already') || msg.includes('exists') || msg.includes('registered')) {
        return res.status(409).json({
          code: 'ACCOUNT_EXISTS',
          error: 'An account already exists for this email. Please sign in or use Forgot Password.',
        });
      }
      return res.status(500).json({ error: 'Unable to provision trial account right now.' });
    }

    const userId = createdUserData.user.id;

    const { data: activationRow, error: activationErr } = await admin
      .from('trial_activations')
      .insert({
        user_id: userId,
        email,
        username,
        plan_tier: plan,
        source,
        trial_started_at: now.toISOString(),
        trial_ends_at: trialEndsAt.toISOString(),
        trial_status: 'active',
        temp_password_hash: tempPasswordHash,
        temp_password_expires_at: tempExpiresAt.toISOString(),
        email_delivery_status: 'pending',
      })
      .select('id')
      .single();

    if (activationErr) {
      await admin.auth.admin.deleteUser(userId).catch(() => undefined);
      return res.status(500).json({ error: 'Failed to record trial activation.' });
    }

    const dashboardUrl = (process.env.DASHBOARD_URL || 'https://app.securiq.co').replace(/\/$/, '');
    const emailResult = await sendWelcomeTrialEmail({
      to: email,
      planName: plan === 'scale' ? 'Scale' : 'Seed',
      username,
      tempPassword,
      trialEndsAtIso: trialEndsAt.toISOString(),
      dashboardUrl,
    });

    await admin
      .from('trial_activations')
      .update({
        email_delivery_status: emailResult.status,
        email_error: emailResult.error || null,
      })
      .eq('id', activationRow.id);

    return res.status(201).json({
      activated: true,
      plan,
      planName: plan === 'scale' ? 'Scale' : 'Seed',
      trialDays: 7,
      trialStartedAt: now.toISOString(),
      trialEndsAt: trialEndsAt.toISOString(),
      emailDeliveryStatus: emailResult.status,
      message:
        emailResult.status === 'sent'
          ? 'Your 7-day trial is activated! Please check your email for your login credentials.'
          : 'Your 7-day trial account was created, but welcome email delivery is pending Resend configuration.',
    });
  } catch {
    return res.status(500).json({ error: 'Unexpected error during trial activation.' });
  }
}
