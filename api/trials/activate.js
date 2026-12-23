import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { setCorsHeaders } from '../_cors.js';
import { checkRateLimit } from '../_rateLimit.js';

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
                    <td align="right" style="padding:12px 16px;font-size:13px;color:#111827;">${trialDate}</td>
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
  setCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (checkRateLimit(req, res, { max: 10, windowMs: 60000 })) return;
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
