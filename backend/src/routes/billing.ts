import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { recordAuditLog } from '../audit/auditLogger';
import { getPlanEntitlements } from '../billing/entitlements';
import { getSupabaseAdmin } from '../config/supabase';
import { requireAuth, requireOrgAdmin, type AuthenticatedRequest, type PlanTier } from '../middleware/auth';
import {
  calculateInvoiceTotals,
  evaluateCancellationRefundEligibility,
  formatInvoiceNumber,
  getAuthoritativeBillingQuote,
  verifyRazorpayCheckoutSignature,
  verifyRazorpayWebhookSignature,
} from '../services/billing';

const router = Router();
const processedWebhookEvents = new Set<string>();
const inMemoryOrderIdempotency = new Map<string, { createdAt: number; payload: unknown }>();

const createOrderSchema = z.object({
  planId: z.enum(['seed', 'scale']),
  currency: z.enum(['INR', 'USD']).default('INR'),
  interval: z.enum(['monthly', 'annual']).default('monthly'),
});

const verifySchema = z.object({
  planId: z.enum(['seed', 'scale']),
  interval: z.enum(['monthly', 'annual']).default('monthly'),
  currency: z.enum(['INR', 'USD']).default('INR'),
  razorpay_order_id: z.string().min(4),
  razorpay_payment_id: z.string().min(4),
  razorpay_signature: z.string().min(10),
});

const billingProfileSchema = z.object({
  billingName: z.string().trim().max(120).default(''),
  companyName: z.string().trim().max(120).default(''),
  billingEmail: z.string().trim().email('Valid billing email required').or(z.literal('')).default(''),
  addressLine1: z.string().trim().max(200).default(''),
  city: z.string().trim().max(80).default(''),
  state: z.string().trim().max(80).default(''),
  postalCode: z.string().trim().max(20).default(''),
  country: z.string().trim().max(80).default('India'),
  gstin: z
    .string()
    .trim()
    .max(20)
    .regex(/^([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1})?$/, 'Invalid Indian GSTIN format')
    .default(''),
});

const paymentMethodSchema = z.object({
  provider: z.enum(['razorpay']).default('razorpay'),
  providerMethodId: z.string().trim().max(120).optional(),
  methodType: z.enum(['card', 'upi', 'netbanking']).default('card'),
  brand: z.string().trim().min(1).max(40),
  last4: z.string().trim().regex(/^\d{4}$/, 'Only the last 4 digits may be stored'),
  expMonth: z.number().int().min(1).max(12).optional(),
  expYear: z.number().int().min(2025).max(2050).optional(),
  isDefault: z.boolean().default(true),
});

function escapeHtml(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

router.get('/plans', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  return res.json({
    currentPlan: req.auth!.planTier,
    trialStatus: req.auth!.trialStatus,
    trialEndsAt: req.auth!.trialEndsAt,
    subscriptionStatus: req.auth!.subscriptionStatus,
    plans: [
      { id: 'seed', name: 'Seed', trialDays: 7, maxAwsAccounts: 3, INR: { monthly: 12499, annual: 119988 }, USD: { monthly: 149, annual: 1428 } },
      { id: 'scale', name: 'Scale', trialDays: 7, maxAwsAccounts: 5, INR: { monthly: 32999, annual: 316788 }, USD: { monthly: 399, annual: 3828 } },
    ],
  });
});

/**
 * GET /api/billing/overview
 * Authoritative subscription overview, real usage counts, billing profile, masked payment methods, and invoices.
 */
router.get('/overview', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const orgId = req.auth!.orgId;

  const { data: orgRow } = await admin
    .from('organizations')
    .select('id, name, plan_tier, trial_started_at, trial_ends_at, trial_status, subscription_status, billing_interval, auto_renew, next_billing_at, cancel_at_period_end, cancelled_at')
    .eq('id', orgId)
    .single();

  const [awsRes, scanRes, apiKeyRes, notifRes, profileRes, methodsRes, invoicesRes] = await Promise.all([
    admin.from('aws_accounts').select('id, monitoring_status, status').eq('org_id', orgId).neq('status', 'disconnected'),
    admin.from('scan_runs').select('id, trigger_type').eq('org_id', orgId),
    admin.from('api_keys').select('id, revoked_at').eq('org_id', orgId),
    admin.from('notifications').select('id', { count: 'exact', head: true }).eq('org_id', orgId),
    admin.from('billing_profiles').select('*').eq('org_id', orgId).maybeSingle(),
    admin.from('billing_payment_methods').select('id, provider, method_type, brand, last4, exp_month, exp_year, is_default, created_at').eq('org_id', orgId).order('created_at', { ascending: false }),
    admin.from('billing_invoices').select('*').eq('org_id', orgId).order('issued_at', { ascending: false }).limit(50),
  ]);

  const entitlements = getPlanEntitlements(req.auth!.planTier);
  const billingInterval = orgRow?.billing_interval === 'annual' ? 'annual' : 'monthly';
  const quote = getAuthoritativeBillingQuote({
    planId: req.auth!.planTier,
    currency: 'INR',
    interval: billingInterval,
  });

  const awsAccounts = awsRes.data || [];
  const scans = scanRes.data || [];
  const activeApiKeys = (apiKeyRes.data || []).filter((k) => !k.revoked_at).length;

  return res.json({
    subscription: {
      orgId,
      orgName: req.auth!.orgName,
      role: req.auth!.role,
      planTier: req.auth!.planTier,
      subscriptionStatus: req.auth!.subscriptionStatus,
      trialStatus: req.auth!.trialStatus,
      trialStartedAt: req.auth!.trialStartedAt,
      trialEndsAt: req.auth!.trialEndsAt,
      hasActiveAccess: req.auth!.hasActiveAccess,
      billingInterval,
      currency: 'INR',
      currentPriceMajor: quote?.amountMajor ?? 12499,
      nextBillingAt: orgRow?.next_billing_at ?? req.auth!.trialEndsAt ?? null,
      nextPaymentAmountMajor:
        req.auth!.subscriptionStatus === 'cancelled' || orgRow?.cancel_at_period_end
          ? 0
          : quote?.amountMajor ?? 12499,
      autoRenew: orgRow?.auto_renew ?? true,
      cancelAtPeriodEnd: Boolean(orgRow?.cancel_at_period_end),
      cancelledAt: orgRow?.cancelled_at ?? null,
      entitlements,
    },
    usage: {
      awsAccountsUsed: awsAccounts.length,
      awsAccountsLimit: entitlements.maxAwsAccounts,
      manualScansExecuted: scans.filter((s) => s.trigger_type === 'manual').length,
      automatedScansExecuted: scans.filter((s) => s.trigger_type !== 'manual').length,
      monitoringStatus:
        req.auth!.planTier !== 'scale'
          ? 'Unavailable on Seed'
          : awsAccounts.some((a) => a.monitoring_status === 'active')
            ? 'Active (EventBridge + Reconciliation)'
            : 'Reconciliation Only',
      activeApiKeys,
      apiAccessEnabled: entitlements.apiAccess,
      notificationsSent: notifRes.count ?? 0,
    },
    billingProfile: profileRes.data || null,
    paymentMethods: methodsRes.data || [],
    invoices: invoicesRes.data || [],
  });
});

router.put('/profile', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = billingProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid billing profile.' });
  }

  const admin = getSupabaseAdmin();
  const payload = {
    org_id: req.auth!.orgId,
    billing_name: parsed.data.billingName,
    company_name: parsed.data.companyName,
    billing_email: parsed.data.billingEmail,
    address_line1: parsed.data.addressLine1,
    city: parsed.data.city,
    state: parsed.data.state,
    postal_code: parsed.data.postalCode,
    country: parsed.data.country,
    gstin: parsed.data.gstin.toUpperCase(),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await admin
    .from('billing_profiles')
    .upsert(payload, { onConflict: 'org_id' })
    .select('*')
    .single();

  if (error) {
    return res.status(500).json({ error: 'Failed to save billing details.' });
  }

  await recordAuditLog({
    orgId: req.auth!.orgId,
    actorUserId: req.auth!.userId,
    action: 'billing.profile_updated',
    resourceType: 'billing_profile',
    resourceId: req.auth!.orgId,
  });

  return res.json({ billingProfile: data });
});

router.post('/payment-methods', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = paymentMethodSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid payment method metadata.' });
  }

  const admin = getSupabaseAdmin();
  if (parsed.data.isDefault) {
    await admin
      .from('billing_payment_methods')
      .update({ is_default: false })
      .eq('org_id', req.auth!.orgId);
  }

  const { data, error } = await admin
    .from('billing_payment_methods')
    .insert({
      org_id: req.auth!.orgId,
      provider: parsed.data.provider,
      provider_method_id: parsed.data.providerMethodId || null,
      method_type: parsed.data.methodType,
      brand: parsed.data.brand,
      last4: parsed.data.last4,
      exp_month: parsed.data.expMonth ?? null,
      exp_year: parsed.data.expYear ?? null,
      is_default: parsed.data.isDefault,
    })
    .select('id, provider, method_type, brand, last4, exp_month, exp_year, is_default, created_at')
    .single();

  if (error || !data) {
    return res.status(500).json({ error: 'Failed to save payment method.' });
  }

  await recordAuditLog({
    orgId: req.auth!.orgId,
    actorUserId: req.auth!.userId,
    action: 'billing.payment_method_added',
    resourceType: 'billing_payment_method',
    resourceId: data.id,
    metadata: { brand: parsed.data.brand, last4: parsed.data.last4 },
  });

  return res.status(201).json({ paymentMethod: data });
});

router.patch('/payment-methods/:id/default', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const methodId = String(req.params.id || '');
  const admin = getSupabaseAdmin();

  const { data: target } = await admin
    .from('billing_payment_methods')
    .select('id')
    .eq('id', methodId)
    .eq('org_id', req.auth!.orgId)
    .single();

  if (!target) {
    return res.status(404).json({ error: 'Payment method not found.' });
  }

  await admin.from('billing_payment_methods').update({ is_default: false }).eq('org_id', req.auth!.orgId);
  await admin.from('billing_payment_methods').update({ is_default: true }).eq('id', methodId).eq('org_id', req.auth!.orgId);

  return res.json({ ok: true });
});

router.delete('/payment-methods/:id', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const methodId = String(req.params.id || '');
  const admin = getSupabaseAdmin();

  const { error } = await admin
    .from('billing_payment_methods')
    .delete()
    .eq('id', methodId)
    .eq('org_id', req.auth!.orgId);

  if (error) {
    return res.status(500).json({ error: 'Failed to remove payment method.' });
  }

  await recordAuditLog({
    orgId: req.auth!.orgId,
    actorUserId: req.auth!.userId,
    action: 'billing.payment_method_removed',
    resourceType: 'billing_payment_method',
    resourceId: methodId,
  });

  return res.json({ ok: true });
});

router.get('/invoices/:id/receipt', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const invoiceId = String(req.params.id || '');
  const admin = getSupabaseAdmin();

  const { data: inv, error } = await admin
    .from('billing_invoices')
    .select('*')
    .eq('id', invoiceId)
    .eq('org_id', req.auth!.orgId)
    .single();

  if (error || !inv) {
    return res.status(404).json({ error: 'Invoice not found in your organization.' });
  }

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Securiq Invoice ${escapeHtml(String(inv.invoice_number))}</title></head>
<body style="font-family:Inter,system-ui,sans-serif;max-width:680px;margin:40px auto;color:#0f172a;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
  <h1 style="margin:0 0 8px;">SECURIQ — Tax Invoice / Receipt</h1>
  <p style="color:#475569;margin:0 0 24px;">Invoice #${escapeHtml(String(inv.invoice_number))} · Issued ${escapeHtml(new Date(inv.issued_at).toUTCString())}</p>
  <table style="width:100%;border-collapse:collapse;">
    <tr><td style="padding:8px 0;border-bottom:1px solid #e2e8f0;">Organization</td><td style="text-align:right;padding:8px 0;border-bottom:1px solid #e2e8f0;">${escapeHtml(req.auth!.orgName)}</td></tr>
    <tr><td style="padding:8px 0;border-bottom:1px solid #e2e8f0;">Plan</td><td style="text-align:right;padding:8px 0;border-bottom:1px solid #e2e8f0;">${escapeHtml(String(inv.plan_tier).toUpperCase())} (${escapeHtml(String(inv.billing_interval))})</td></tr>
    <tr><td style="padding:8px 0;border-bottom:1px solid #e2e8f0;">Subtotal</td><td style="text-align:right;padding:8px 0;border-bottom:1px solid #e2e8f0;">${escapeHtml(String(inv.currency))} ${escapeHtml(String(inv.amount_major))}</td></tr>
    <tr><td style="padding:8px 0;border-bottom:1px solid #e2e8f0;">Taxes (GST)</td><td style="text-align:right;padding:8px 0;border-bottom:1px solid #e2e8f0;">${escapeHtml(String(inv.currency))} ${escapeHtml(String(inv.tax_major))}</td></tr>
    <tr><td style="padding:12px 0;font-weight:700;">Total</td><td style="text-align:right;padding:12px 0;font-weight:700;">${escapeHtml(String(inv.currency))} ${escapeHtml(String(inv.total_major))}</td></tr>
    <tr><td style="padding:8px 0;">Status</td><td style="text-align:right;padding:8px 0;">${escapeHtml(String(inv.status).toUpperCase())}</td></tr>
  </table>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${String(inv.invoice_number)}.html"`);
  return res.send(html);
});

router.post('/cancel', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  const now = new Date();
  const nowIso = now.toISOString();

  const [orgRes, latestPaidInvRes] = await Promise.all([
    admin.from('organizations').select('billing_interval, subscription_status, auto_renew').eq('id', req.auth!.orgId).single(),
    admin
      .from('billing_invoices')
      .select('id, total_major, razorpay_payment_id, issued_at, billing_interval')
      .eq('org_id', req.auth!.orgId)
      .eq('status', 'paid')
      .order('issued_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (orgRes.data?.subscription_status === 'cancelled' && orgRes.data?.auto_renew === false) {
    return res.json({
      ok: true,
      duplicate: true,
      cancelledAt: nowIso,
      refundEligible: false,
      refundStatus: 'not_applicable',
      refundSlaDays: 3,
      terminatedImmediately: true,
      message: 'Subscription is already cancelled.',
    });
  }

  const billingInterval =
    (latestPaidInvRes.data?.billing_interval || orgRes.data?.billing_interval) === 'annual' ? 'annual' : 'monthly';
  const decision = evaluateCancellationRefundEligibility({
    subscriptionStatus: req.auth!.subscriptionStatus,
    billingInterval,
    purchasedAt: latestPaidInvRes.data?.issued_at ?? null,
    now,
  });

  const { error } = await admin
    .from('organizations')
    .update({
      auto_renew: false,
      cancel_at_period_end: !decision.terminatedImmediately,
      cancelled_at: nowIso,
      subscription_status: decision.terminatedImmediately ? 'cancelled' : req.auth!.subscriptionStatus,
      trial_status: req.auth!.subscriptionStatus === 'trialing' ? 'cancelled' : req.auth!.trialStatus,
      updated_at: nowIso,
    })
    .eq('id', req.auth!.orgId);

  if (error) {
    return res.status(500).json({ error: 'Failed to cancel subscription.' });
  }

  let refundStatus: 'not_applicable' | 'refund_initiated' | 'refund_scheduled_manual' = 'not_applicable';
  if (decision.refundEligible && latestPaidInvRes.data) {
    refundStatus = 'refund_scheduled_manual';
    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    const paymentId = latestPaidInvRes.data.razorpay_payment_id;
    if (keyId && keySecret && !keyId.includes('xxxx') && paymentId) {
      try {
        const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const rfResp = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/refund`, {
          method: 'POST',
          headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ notes: { orgId: req.auth!.orgId, reason: 'policy_window_cancellation' } }),
          signal: AbortSignal.timeout(8000),
        });
        if (rfResp.ok) {
          refundStatus = 'refund_initiated';
        }
      } catch {
        // Recorded for 3-day SLA processing
      }
    }

    await admin
      .from('billing_invoices')
      .update({
        status: 'refunded',
        refund_amount_major: latestPaidInvRes.data.total_major,
      })
      .eq('id', latestPaidInvRes.data.id)
      .eq('org_id', req.auth!.orgId);
  }

  await recordAuditLog({
    orgId: req.auth!.orgId,
    actorUserId: req.auth!.userId,
    action: 'billing.subscription_cancelled',
    resourceType: 'organization',
    resourceId: req.auth!.orgId,
    metadata: {
      billingInterval,
      refundEligible: decision.refundEligible,
      refundStatus,
      terminatedImmediately: decision.terminatedImmediately,
    },
  });

  return res.json({
    ok: true,
    cancelledAt: nowIso,
    refundEligible: decision.refundEligible,
    refundStatus,
    refundSlaDays: decision.refundSlaDays,
    terminatedImmediately: decision.terminatedImmediately,
    message: decision.reason,
  });
});

router.post('/reactivate', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const admin = getSupabaseAdmin();
  if (req.auth!.trialStatus === 'expired' && req.auth!.subscriptionStatus !== 'active') {
    return res.status(403).json({
      code: 'TRIAL_EXPIRED',
      error: 'Expired trials cannot be reactivated without completing subscription payment.',
    });
  }

  const { error } = await admin
    .from('organizations')
    .update({
      auto_renew: true,
      cancel_at_period_end: false,
      cancelled_at: null,
      subscription_status: req.auth!.trialStatus === 'converted' ? 'active' : 'trialing',
      updated_at: new Date().toISOString(),
    })
    .eq('id', req.auth!.orgId);

  if (error) {
    return res.status(500).json({ error: 'Failed to reactivate subscription.' });
  }

  await recordAuditLog({
    orgId: req.auth!.orgId,
    actorUserId: req.auth!.userId,
    action: 'billing.subscription_reactivated',
    resourceType: 'organization',
    resourceId: req.auth!.orgId,
  });

  return res.json({ ok: true });
});

router.post('/downgrade', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  if (req.auth!.planTier === 'seed') {
    return res.status(400).json({ error: 'Organization is already on Seed.' });
  }

  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('organizations')
    .update({
      plan_tier: 'seed',
      updated_at: new Date().toISOString(),
    })
    .eq('id', req.auth!.orgId);

  if (error) {
    return res.status(500).json({ error: 'Failed to downgrade plan.' });
  }

  await recordAuditLog({
    orgId: req.auth!.orgId,
    actorUserId: req.auth!.userId,
    action: 'billing.plan_downgraded',
    resourceType: 'organization',
    resourceId: req.auth!.orgId,
    metadata: { from: 'scale', to: 'seed' },
  });

  return res.json({ ok: true, planTier: 'seed' });
});

router.post('/create-order', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid billing order request.' });
  }

  const quote = getAuthoritativeBillingQuote(parsed.data);
  if (!quote) {
    return res.status(400).json({ error: 'Invalid plan selected.' });
  }

  const rawIdemKey = typeof req.headers['idempotency-key'] === 'string' ? req.headers['idempotency-key'].trim() : '';
  const scopedKey = rawIdemKey ? `${req.auth!.orgId}:create-order:${rawIdemKey}` : '';
  if (scopedKey) {
    const cached = inMemoryOrderIdempotency.get(scopedKey);
    if (cached && Date.now() - cached.createdAt < 10 * 60 * 1000) {
      return res.json(cached.payload);
    }
    const admin = getSupabaseAdmin();
    try {
      const { data: dbCached } = await admin
        .from('billing_idempotency_keys')
        .select('response_body')
        .eq('org_id', req.auth!.orgId)
        .eq('action', 'create-order')
        .eq('idempotency_key', rawIdemKey)
        .maybeSingle();
      if (dbCached?.response_body) {
        return res.json(dbCached.response_body);
      }
    } catch {
      // Safe fallback if migration 013 not yet applied
    }
  }

  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  if (!keyId || !keySecret || keyId.includes('xxxx')) {
    return res.status(503).json({
      code: 'RAZORPAY_NOT_CONFIGURED',
      error: 'Razorpay credentials are not configured in backend/.env.',
      quote,
    });
  }

  try {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const resp = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: quote.amountMinor,
        currency: quote.currency,
        receipt: `sq_${req.auth!.orgId.slice(0, 8)}_${Date.now()}`.slice(0, 40),
        notes: {
          orgId: req.auth!.orgId,
          planId: quote.planId,
          interval: quote.interval,
        },
      }),
    });

    const data = (await resp.json()) as { id?: string; amount?: number; currency?: string; error?: { description?: string } };
    if (!resp.ok || !data.id) {
      return res.status(resp.status).json({
        error: data?.error?.description || 'Failed to create Razorpay order.',
      });
    }

    const resultPayload = {
      keyId,
      orderId: data.id,
      amount: data.amount,
      currency: data.currency,
      quote,
    };

    if (scopedKey) {
      inMemoryOrderIdempotency.set(scopedKey, { createdAt: Date.now(), payload: resultPayload });
      const admin = getSupabaseAdmin();
      try {
        await admin.from('billing_idempotency_keys').upsert(
          {
            idempotency_key: rawIdemKey,
            org_id: req.auth!.orgId,
            action: 'create-order',
            response_body: resultPayload,
          },
          { onConflict: 'org_id,action,idempotency_key' }
        );
      } catch {
        // Safe fallback if migration 013 not yet applied
      }
    }

    return res.json(resultPayload);
  } catch {
    return res.status(502).json({ error: 'Unable to reach Razorpay API.' });
  }
});

router.post('/verify', requireAuth, requireOrgAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = verifySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid payment verification payload.' });
  }

  const secret = process.env.RAZORPAY_KEY_SECRET || '';
  if (!secret || secret.includes('your_razorpay_secret')) {
    return res.status(503).json({
      code: 'RAZORPAY_NOT_CONFIGURED',
      error: 'Razorpay secret is not configured.',
    });
  }

  const valid = verifyRazorpayCheckoutSignature({
    orderId: parsed.data.razorpay_order_id,
    paymentId: parsed.data.razorpay_payment_id,
    signature: parsed.data.razorpay_signature,
    secret,
  });

  if (!valid) {
    return res.status(400).json({ verified: false, error: 'Invalid payment signature.' });
  }

  const keyId = process.env.RAZORPAY_KEY_ID || '';
  if (keyId && !keyId.includes('xxxx')) {
    try {
      const auth = Buffer.from(`${keyId}:${secret}`).toString('base64');
      const orderResp = await fetch(
        `https://api.razorpay.com/v1/orders/${encodeURIComponent(parsed.data.razorpay_order_id)}`,
        {
          headers: { Authorization: `Basic ${auth}` },
          signal: AbortSignal.timeout(8000),
        }
      );
      if (!orderResp.ok) {
        return res.status(502).json({ error: 'Unable to verify order details with Razorpay.' });
      }
      const orderData = (await orderResp.json()) as {
        status?: string;
        notes?: { orgId?: string; planId?: string };
      };
      if (
        orderData.notes?.orgId !== req.auth!.orgId ||
        orderData.notes?.planId !== parsed.data.planId
      ) {
        return res.status(403).json({
          verified: false,
          error: 'Order organization or plan does not match the verified Razorpay order.',
        });
      }
    } catch {
      return res.status(502).json({ error: 'Failed to confirm order metadata with Razorpay.' });
    }
  }

  const admin = getSupabaseAdmin();
  const now = new Date();

  // Idempotency guard: if this razorpay_payment_id was already verified & invoiced, return immediately
  const { data: existingInv } = await admin
    .from('billing_invoices')
    .select('id, plan_tier')
    .eq('razorpay_payment_id', parsed.data.razorpay_payment_id)
    .maybeSingle();

  if (existingInv) {
    return res.json({
      verified: true,
      duplicate: true,
      planTier: existingInv.plan_tier,
    });
  }

  const nextBillingAt = new Date(
    now.getTime() + (parsed.data.interval === 'annual' ? 365 : 30) * 24 * 60 * 60 * 1000
  ).toISOString();

  const { error } = await admin
    .from('organizations')
    .update({
      plan_tier: parsed.data.planId as PlanTier,
      trial_status: 'converted',
      subscription_status: 'active',
      billing_interval: parsed.data.interval,
      auto_renew: true,
      cancel_at_period_end: false,
      cancelled_at: null,
      next_billing_at: nextBillingAt,
      updated_at: now.toISOString(),
    })
    .eq('id', req.auth!.orgId);

  if (error) {
    return res.status(500).json({ error: 'Payment verified, but failed to update plan tier.' });
  }

  const quote = getAuthoritativeBillingQuote({
    planId: parsed.data.planId,
    currency: parsed.data.currency,
    interval: parsed.data.interval,
  });
  if (quote) {
    const totals = calculateInvoiceTotals({
      amountMajor: quote.amountMajor,
      currency: quote.currency,
    });
    await admin.from('billing_invoices').insert({
      invoice_number: formatInvoiceNumber(now),
      org_id: req.auth!.orgId,
      plan_tier: quote.planId,
      billing_interval: quote.interval,
      currency: quote.currency,
      amount_major: totals.amountMajor,
      tax_major: totals.taxMajor,
      total_major: totals.totalMajor,
      status: 'paid',
      razorpay_order_id: parsed.data.razorpay_order_id,
      razorpay_payment_id: parsed.data.razorpay_payment_id,
      issued_at: now.toISOString(),
    });
  }

  await recordAuditLog({
    orgId: req.auth!.orgId,
    actorUserId: req.auth!.userId,
    action: 'billing.plan_activated',
    resourceType: 'organization',
    resourceId: req.auth!.orgId,
    metadata: {
      planTier: parsed.data.planId,
      orderId: parsed.data.razorpay_order_id,
      paymentId: parsed.data.razorpay_payment_id,
    },
  });

  return res.json({
    verified: true,
    planTier: parsed.data.planId,
    nextBillingAt,
  });
});

router.post('/webhook', async (req: Request, res: Response) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
  if (!secret || secret.includes('your_razorpay_webhook_secret')) {
    return res.status(503).json({
      code: 'RAZORPAY_WEBHOOK_NOT_CONFIGURED',
      error: 'Razorpay webhook secret is not configured.',
    });
  }

  const rawBody =
    (req as Request & { rawBody?: string }).rawBody || JSON.stringify(req.body || {});
  const signature = String(req.headers['x-razorpay-signature'] || '');
  const eventId = req.headers['x-razorpay-event-id']
    ? String(req.headers['x-razorpay-event-id'])
    : undefined;

  const verification = verifyRazorpayWebhookSignature({
    rawBody,
    signature,
    secret,
    eventId,
    processedIds: processedWebhookEvents,
  });

  if (!verification.valid) {
    return res.status(400).json({ error: 'Invalid webhook signature.' });
  }
  if (verification.duplicate) {
    return res.json({ received: true, duplicate: true });
  }

  const eventName = String(req.body?.event || '');
  const paymentEntity = req.body?.payload?.payment?.entity || {};
  const notes = paymentEntity?.notes || req.body?.payload?.subscription?.entity?.notes || {};
  const orgId = typeof notes.orgId === 'string' ? notes.orgId : null;
  const planId = notes.planId === 'seed' || notes.planId === 'scale' ? notes.planId : null;
  const interval = notes.interval === 'annual' ? 'annual' : 'monthly';

  const admin = getSupabaseAdmin();

  if (eventId) {
    try {
      const { error: dedupErr } = await admin.from('payment_webhook_events').insert({
        provider: 'razorpay',
        event_id: eventId,
        event_type: eventName || 'unknown',
        org_id: orgId,
        status: 'processed',
        payload_summary: { planId, event: eventName },
      });
      if (dedupErr && dedupErr.code === '23505') {
        return res.json({ received: true, duplicate: true });
      }
    } catch {
      // Fallback to in-memory processedWebhookEvents already checked above
    }
  }

  const now = new Date();
  if (orgId && (eventName === 'payment.captured' || eventName === 'subscription.charged') && planId) {
    const nextBillingAt = new Date(
      now.getTime() + (interval === 'annual' ? 365 : 30) * 24 * 60 * 60 * 1000
    ).toISOString();
    await admin
      .from('organizations')
      .update({
        plan_tier: planId,
        trial_status: 'converted',
        subscription_status: 'active',
        billing_interval: interval,
        auto_renew: true,
        cancel_at_period_end: false,
        next_billing_at: nextBillingAt,
        updated_at: now.toISOString(),
      })
      .eq('id', orgId);

    const quote = getAuthoritativeBillingQuote({ planId, currency: 'INR', interval });
    if (quote) {
      const paymentId = paymentEntity?.id ? String(paymentEntity.id) : null;
      const { data: existingInv } = paymentId
        ? await admin.from('billing_invoices').select('id').eq('razorpay_payment_id', paymentId).maybeSingle()
        : { data: null };
      if (!existingInv) {
        const totals = calculateInvoiceTotals({ amountMajor: quote.amountMajor, currency: 'INR' });
        await admin.from('billing_invoices').insert({
          invoice_number: formatInvoiceNumber(now),
          org_id: orgId,
          plan_tier: planId,
          billing_interval: interval,
          currency: 'INR',
          amount_major: totals.amountMajor,
          tax_major: totals.taxMajor,
          total_major: totals.totalMajor,
          status: 'paid',
          razorpay_order_id: paymentEntity?.order_id || null,
          razorpay_payment_id: paymentId,
          issued_at: now.toISOString(),
        });
      }
    }

    await recordAuditLog({
      orgId,
      action: `billing.${eventName}`,
      resourceType: 'organization',
      resourceId: orgId,
      metadata: { planId, eventId },
    });
  } else if (orgId && (eventName === 'payment.failed' || eventName === 'subscription.halted')) {
    await admin
      .from('organizations')
      .update({
        subscription_status: 'past_due',
        updated_at: now.toISOString(),
      })
      .eq('id', orgId);

    const quote = getAuthoritativeBillingQuote({ planId: planId || 'seed', currency: 'INR', interval });
    if (quote) {
      const totals = calculateInvoiceTotals({ amountMajor: quote.amountMajor, currency: 'INR' });
      await admin.from('billing_invoices').insert({
        invoice_number: formatInvoiceNumber(now),
        org_id: orgId,
        plan_tier: quote.planId,
        billing_interval: interval,
        currency: 'INR',
        amount_major: totals.amountMajor,
        tax_major: totals.taxMajor,
        total_major: totals.totalMajor,
        status: 'failed',
        razorpay_order_id: paymentEntity?.order_id || null,
        razorpay_payment_id: paymentEntity?.id || null,
        failure_reason: paymentEntity?.error_description || 'Payment failed',
        issued_at: now.toISOString(),
      });
    }

    await recordAuditLog({
      orgId,
      action: `billing.${eventName}`,
      resourceType: 'organization',
      resourceId: orgId,
      metadata: { eventId },
    });
  } else if (orgId && (eventName === 'subscription.cancelled' || eventName === 'refund.created')) {
    await admin
      .from('organizations')
      .update({
        subscription_status: 'cancelled',
        trial_status: 'cancelled',
        auto_renew: false,
        cancelled_at: now.toISOString(),
        trust_page_enabled: false,
        updated_at: now.toISOString(),
      })
      .eq('id', orgId);

    await recordAuditLog({
      orgId,
      action: `billing.${eventName}`,
      resourceType: 'organization',
      resourceId: orgId,
      metadata: { eventId },
    });
  }

  return res.json({ received: true, event: eventName });
});

export default router;
