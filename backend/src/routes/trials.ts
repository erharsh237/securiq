import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { getSupabaseAdmin, isSupabaseConfigured } from '../config/supabase';
import { sendWelcomeTrialEmail } from '../services/emailService';

const router = Router();

const activateSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid work email address.').max(180),
  plan: z.enum(['seed', 'scale']),
  source: z.enum(['hero', 'pricing']).default('hero'),
});

export function generateSystemUsername(email: string): string {
  const local = email
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 14) || 'user';
  const suffix = crypto.randomBytes(3).toString('hex');
  return `sq_${local}_${suffix}`;
}

export function generateTemporaryPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*';
  const pick = (chars: string) => chars[crypto.randomInt(chars.length)];
  const raw = [
    pick(upper),
    pick(lower),
    pick(digits),
    pick(symbols),
    ...Array.from({ length: 10 }, () => pick(upper + lower + digits + symbols)),
  ];
  // Fisher-Yates shuffle
  for (let i = raw.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [raw[i], raw[j]] = [raw[j], raw[i]];
  }
  return raw.join('');
}

export function hashTemporaryPassword(tempPassword: string): string {
  return crypto.createHash('sha256').update(tempPassword).digest('hex');
}

/**
 * POST /api/trials/activate
 * Centralized self-service 7-day trial activation endpoint (hero & pricing share this).
 * Never exposes temporary passwords in HTTP responses or logs.
 */
router.post('/activate', async (req: Request, res: Response) => {
  const parsed = activateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please provide a valid work email and plan.',
    });
  }

  if (!isSupabaseConfigured()) {
    return res.status(503).json({
      code: 'SUPABASE_NOT_CONFIGURED',
      error: 'DEV database/auth is not configured yet. Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env.',
    });
  }

  const { email, plan, source } = parsed.data;
  const admin = getSupabaseAdmin();

  try {
    // 1. Duplicate activation protection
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

    // 2. Provision user in Supabase Auth with forced password change on first login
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

    // 3. Record 7-day trial activation (no plaintext password stored)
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
      // Best-effort rollback so we don't leave orphaned Auth users
      await admin.auth.admin.deleteUser(userId).catch(() => undefined);
      return res.status(500).json({ error: 'Failed to record trial activation.' });
    }

    // 4. Send branded welcome email via Resend (never fakes delivery)
    const dashboardUrl = (
      process.env.DASHBOARD_URL ||
      (process.env.NODE_ENV === 'production' ? 'https://app.securiq.co' : 'http://localhost:5173')
    ).replace(/\/$/, '');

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
});

export default router;
