import crypto from "node:crypto";
import {
  getAuthoritativePlanPrice,
  mapCountryToCurrency,
} from "../../src/config/regionalPricing.js";

/**
 * Resolve customer country and display currency from trusted edge headers.
 * Never treats IP geolocation as proof of tax residency or billing address.
 */
export function resolveGeoCurrency(headers = {}) {
  const normalized = {};
  for (const [k, v] of Object.entries(headers || {})) {
    if (typeof k === "string" && typeof v === "string") {
      normalized[k.toLowerCase()] = v.trim();
    }
  }

  const rawCountry =
    normalized["x-vercel-ip-country"] ||
    normalized["cf-ipcountry"] ||
    normalized["x-country-code"] ||
    "";

  const country = /^[A-Za-z]{2}$/.test(rawCountry)
    ? rawCountry.toUpperCase()
    : null;

  const currency = mapCountryToCurrency(country);

  return {
    country: country || "UNKNOWN",
    currency,
    source: country ? "edge-ip-header" : "fallback-default",
  };
}

/**
 * Build an authoritative Razorpay order payload on the server.
 * Ignores any client-supplied amount and resolves price strictly from REGIONAL_PRICING_CONFIG.
 */
export function buildAuthoritativeOrderPayload({
  planId,
  currency,
  interval = "monthly",
  customerEmail = "",
}) {
  const quote = getAuthoritativePlanPrice(planId, currency, interval);
  if (!quote) {
    return { ok: false, status: 400, error: "Invalid plan, currency, or billing interval." };
  }

  if (quote.amountMinorUnits <= 0) {
    return {
      ok: false,
      status: 400,
      error: "Free plan does not require payment order creation.",
    };
  }

  const receipt = `sq_${quote.planId}_${quote.currency}_${Date.now()}`.slice(0, 40);

  return {
    ok: true,
    quote,
    orderRequest: {
      amount: quote.amountMinorUnits,
      currency: quote.currency,
      receipt,
      notes: {
        planId: quote.planId,
        interval: quote.interval,
        displayCurrency: quote.currency,
        settlementCurrency: "INR",
        customerEmail: typeof customerEmail === "string" ? customerEmail.slice(0, 120) : "",
      },
    },
  };
}

/**
 * Constant-time HMAC-SHA256 verification for Razorpay Checkout payment signature.
 */
export function verifyCheckoutSignature({ orderId, paymentId, signature, secret }) {
  if (!orderId || !paymentId || !signature || !secret) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(String(signature), "utf8");

  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

/**
 * Constant-time HMAC-SHA256 verification for Razorpay webhook payload + idempotent event tracking.
 */
export function verifyWebhookSignature({
  rawBody,
  signature,
  secret,
  eventId,
  processedIds,
}) {
  if (!rawBody || !signature || !secret) {
    return { valid: false, duplicate: false };
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(String(signature), "utf8");

  if (expectedBuf.length !== actualBuf.length) {
    return { valid: false, duplicate: false };
  }

  const valid = crypto.timingSafeEqual(expectedBuf, actualBuf);
  if (!valid) {
    return { valid: false, duplicate: false };
  }

  if (eventId && processedIds instanceof Set) {
    if (processedIds.has(eventId)) {
      return { valid: true, duplicate: true };
    }
    processedIds.add(eventId);
  }

  return { valid: true, duplicate: false };
}

/**
 * Constant-time comparison for admin API keys.
 */
export function verifyAdminApiKey(providedKey, expectedKey) {
  if (!providedKey || !expectedKey) return false;
  const a = Buffer.from(String(providedKey), "utf8");
  const b = Buffer.from(String(expectedKey), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
