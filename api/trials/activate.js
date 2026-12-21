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

  const loginUrl = `${dashboardUrl}/login`;
  const trialDate = new Date(trialEndsAtIso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a; line-height: 1.55;">
      <h2 style="margin: 0 0 12px; font-size: 22px;">Your Securiq ${escapeHtml(planName)} 7-Day Trial is Ready</h2>
      <p style="margin: 0 0 16px; color: #334155;">Use the temporary credentials below to sign in to the Securiq dashboard. You will be asked to set your own password on first login.</p>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin: 0 0 20px;">
        <p style="margin: 0 0 8px;"><strong>App URL:</strong> <a href="${escapeHtml(loginUrl)}">${escapeHtml(loginUrl)}</a></p>
        <p style="margin: 0 0 8px;"><strong>Registered Email:</strong> ${escapeHtml(to)}</p>
        <p style="margin: 0 0 8px;"><strong>Username:</strong> ${escapeHtml(username)}</p>
        <p style="margin: 0 0 8px;"><strong>Temporary Password:</strong> <code style="background:#e2e8f0;padding:2px 6px;border-radius:4px;">${escapeHtml(tempPassword)}</code></p>
        <p style="margin: 0;"><strong>Trial Ends:</strong> ${escapeHtml(trialDate)}</p>
      </div>
      <p style="margin: 0 0 12px;">
        <a href="${escapeHtml(loginUrl)}" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600;">Sign in to Securiq</a>
      </p>
      <p style="margin: 16px 0 0; font-size: 12px; color: #64748b;">This temporary password expires in 24 hours. If you did not request this trial, you can ignore this email.</p>
    </div>
  `;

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
        subject: `Your Securiq ${planName} 7-day trial credentials`,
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
