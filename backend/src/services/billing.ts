import crypto from 'node:crypto';
import type { PlanTier } from '../middleware/auth';

export type SupportedCurrency = 'INR' | 'USD';
export type BillingInterval = 'monthly' | 'annual';

export interface BillingQuote {
  planId: Exclude<PlanTier, 'free'>;
  currency: SupportedCurrency;
  interval: BillingInterval;
  amountMajor: number;
  amountMinor: number;
}

const AUTHORITATIVE_PRICES: Record<
  Exclude<PlanTier, 'free'>,
  Record<SupportedCurrency, { monthly: number; annual: number }>
> = {
  seed: {
    INR: { monthly: 12499, annual: 119988 },
    USD: { monthly: 149, annual: 1428 },
  },
  scale: {
    INR: { monthly: 32999, annual: 316788 },
    USD: { monthly: 399, annual: 3828 },
  },
};

export function getAuthoritativeBillingQuote(params: {
  planId: string;
  currency?: string;
  interval?: string;
}): BillingQuote | null {
  const planId = params.planId as Exclude<PlanTier, 'free'>;
  if (planId !== 'seed' && planId !== 'scale') {
    return null;
  }

  const currency: SupportedCurrency = params.currency === 'INR' ? 'INR' : 'USD';
  const interval: BillingInterval = params.interval === 'annual' ? 'annual' : 'monthly';
  const amountMajor = AUTHORITATIVE_PRICES[planId][currency][interval];

  return {
    planId,
    currency,
    interval,
    amountMajor,
    amountMinor: amountMajor * 100,
  };
}

export function verifyRazorpayCheckoutSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  secret: string;
}): boolean {
  if (!params.orderId || !params.paymentId || !params.signature || !params.secret) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', params.secret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(params.signature, 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  secret: string;
  eventId?: string;
  processedIds?: Set<string>;
}): { valid: boolean; duplicate: boolean } {
  if (!params.rawBody || !params.signature || !params.secret) {
    return { valid: false, duplicate: false };
  }

  const expected = crypto
    .createHmac('sha256', params.secret)
    .update(params.rawBody)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(params.signature, 'utf8');
  if (expectedBuf.length !== actualBuf.length) {
    return { valid: false, duplicate: false };
  }

  const valid = crypto.timingSafeEqual(expectedBuf, actualBuf);
  if (!valid) {
    return { valid: false, duplicate: false };
  }

  if (params.eventId && params.processedIds) {
    if (params.processedIds.has(params.eventId)) {
      return { valid: true, duplicate: true };
    }
    params.processedIds.add(params.eventId);
  }

  return { valid: true, duplicate: false };
}

export function calculateInvoiceTotals(params: {
  amountMajor: number;
  currency: SupportedCurrency;
  country?: string;
}): {
  amountMajor: number;
  taxRatePercent: number;
  taxMajor: number;
  totalMajor: number;
} {
  const base = Math.max(0, Number(params.amountMajor) || 0);
  const isIndia =
    params.currency === 'INR' ||
    (params.country || '').trim().toLowerCase() === 'india' ||
    (params.country || '').trim().toUpperCase() === 'IN';
  const taxRatePercent = isIndia ? 18 : 0;
  const taxMajor = Math.round(base * (taxRatePercent / 100) * 100) / 100;
  const totalMajor = Math.round((base + taxMajor) * 100) / 100;
  return {
    amountMajor: base,
    taxRatePercent,
    taxMajor,
    totalMajor,
  };
}

export function formatInvoiceNumber(date: Date = new Date(), suffix?: string): string {
  const ym = `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
  const rand = (suffix || crypto.randomBytes(3).toString('hex')).toUpperCase().slice(0, 6);
  return `SQ-${ym}-${rand}`;
}

export function evaluateCancellationRefundEligibility(params: {
  subscriptionStatus: string;
  billingInterval: BillingInterval;
  purchasedAt: string | Date | null;
  now?: Date;
}): {
  refundEligible: boolean;
  windowDays: number;
  refundSlaDays: number;
  terminatedImmediately: boolean;
  reason: string;
} {
  const now = params.now || new Date();
  const windowDays = params.billingInterval === 'annual' ? 45 : 7;

  if (params.subscriptionStatus === 'trialing') {
    return {
      refundEligible: false,
      windowDays,
      refundSlaDays: 3,
      terminatedImmediately: true,
      reason: 'Free trial cancelled with no charge.',
    };
  }

  if (!params.purchasedAt) {
    return {
      refundEligible: false,
      windowDays,
      refundSlaDays: 3,
      terminatedImmediately: false,
      reason: 'No paid purchase record found; auto-renewal disabled.',
    };
  }

  const purchasedMs = new Date(params.purchasedAt).getTime();
  if (!Number.isFinite(purchasedMs) || purchasedMs > now.getTime()) {
    return {
      refundEligible: false,
      windowDays,
      refundSlaDays: 3,
      terminatedImmediately: false,
      reason: 'Invalid purchase timestamp; auto-renewal disabled.',
    };
  }

  const elapsedMs = now.getTime() - purchasedMs;
  const withinWindow = elapsedMs <= windowDays * 24 * 60 * 60 * 1000;

  if (withinWindow) {
    return {
      refundEligible: true,
      windowDays,
      refundSlaDays: 3,
      terminatedImmediately: true,
      reason: `Cancelled within ${windowDays}-day ${params.billingInterval} refund window. Plan terminated immediately; refund will be issued within 3 days.`,
    };
  }

  return {
    refundEligible: false,
    windowDays,
    refundSlaDays: 3,
    terminatedImmediately: false,
    reason: `Cancelled after the ${windowDays}-day ${params.billingInterval} refund window. Auto-renewal disabled; no partial-period refund applies.`,
  };
}
