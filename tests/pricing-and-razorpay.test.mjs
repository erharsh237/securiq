import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

import {
  mapCountryToCurrency,
  getAuthoritativePlanPrice,
  formatCurrencyAmount,
} from "../src/config/regionalPricing.js";
import {
  resolveGeoCurrency,
  buildAuthoritativeOrderPayload,
  verifyCheckoutSignature,
  verifyWebhookSignature,
  verifyAdminApiKey,
} from "../api/_lib/razorpayUtils.js";

test("mapCountryToCurrency maps supported countries and falls back to USD", () => {
  assert.equal(mapCountryToCurrency("IN"), "INR");
  assert.equal(mapCountryToCurrency("in"), "INR");
  assert.equal(mapCountryToCurrency("US"), "USD");
  assert.equal(mapCountryToCurrency("GB"), "GBP");
  assert.equal(mapCountryToCurrency("DE"), "EUR");
  assert.equal(mapCountryToCurrency("FR"), "EUR");
  assert.equal(mapCountryToCurrency("CA"), "CAD");
  assert.equal(mapCountryToCurrency("AU"), "AUD");
  assert.equal(mapCountryToCurrency("AE"), "AED");
  assert.equal(mapCountryToCurrency("SG"), "SGD");
  assert.equal(mapCountryToCurrency("JP"), "USD");
  assert.equal(mapCountryToCurrency(null), "USD");
  assert.equal(mapCountryToCurrency(""), "USD");
});

test("resolveGeoCurrency reads edge headers and handles missing/VPN headers gracefully", () => {
  assert.deepEqual(resolveGeoCurrency({ "x-vercel-ip-country": "IN" }), {
    country: "IN",
    currency: "INR",
    source: "edge-ip-header",
  });

  assert.deepEqual(resolveGeoCurrency({ "CF-IPCountry": "gb" }), {
    country: "GB",
    currency: "GBP",
    source: "edge-ip-header",
  });

  assert.deepEqual(resolveGeoCurrency({}), {
    country: "UNKNOWN",
    currency: "USD",
    source: "fallback-default",
  });

  assert.deepEqual(resolveGeoCurrency({ "x-vercel-ip-country": "XX-INVALID" }), {
    country: "UNKNOWN",
    currency: "USD",
    source: "fallback-default",
  });
});

test("getAuthoritativePlanPrice computes independent regional pricing and annual savings", () => {
  const seedInrMonthly = getAuthoritativePlanPrice("seed", "INR", "monthly");
  assert.equal(seedInrMonthly.currency, "INR");
  assert.equal(seedInrMonthly.totalPayable, 12499);
  assert.equal(seedInrMonthly.amountMinorUnits, 1249900);

  const seedUsdAnnual = getAuthoritativePlanPrice("seed", "USD", "annual");
  assert.equal(seedUsdAnnual.currency, "USD");
  assert.equal(seedUsdAnnual.totalPayable, 1428);
  assert.equal(seedUsdAnnual.amountMinorUnits, 142800);
  assert.equal(seedUsdAnnual.annualSavings, 149 * 12 - 1428);
  assert.ok(seedUsdAnnual.savingsPct > 0);

  assert.equal(getAuthoritativePlanPrice("unknown", "USD", "monthly"), null);
  assert.equal(getAuthoritativePlanPrice("seed", "JPY", "monthly").currency, "USD");
  assert.equal(getAuthoritativePlanPrice("seed", "USD", "weekly").totalPayable, 149);
});

test("formatCurrencyAmount formats regional currencies cleanly", () => {
  assert.equal(formatCurrencyAmount(9999, "INR"), "₹9,999");
  assert.equal(formatCurrencyAmount(149, "USD"), "$149");
  assert.equal(formatCurrencyAmount(119, "GBP"), "£119");
});

test("buildAuthoritativeOrderPayload rejects free plan and builds server-authoritative amounts", () => {
  const freeRes = buildAuthoritativeOrderPayload({
    planId: "free",
    currency: "USD",
    interval: "monthly",
  });
  assert.equal(freeRes.ok, false);
  assert.equal(freeRes.status, 400);

  const seedRes = buildAuthoritativeOrderPayload({
    planId: "seed",
    currency: "EUR",
    interval: "monthly",
    customerEmail: "cto@example.com",
  });
  assert.equal(seedRes.ok, true);
  assert.equal(seedRes.orderRequest.currency, "EUR");
  assert.equal(seedRes.orderRequest.amount, 13900);
  assert.equal(seedRes.orderRequest.notes.settlementCurrency, "INR");
});

test("verifyCheckoutSignature validates HMAC-SHA256 and rejects tampered values", () => {
  const secret = "test_rzp_secret_123";
  const orderId = "order_Test123";
  const paymentId = "pay_Test456";
  const validSig = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  assert.equal(
    verifyCheckoutSignature({ orderId, paymentId, signature: validSig, secret }),
    true
  );
  assert.equal(
    verifyCheckoutSignature({
      orderId: "order_Tampered",
      paymentId,
      signature: validSig,
      secret,
    }),
    false
  );
  assert.equal(
    verifyCheckoutSignature({
      orderId,
      paymentId,
      signature: "0".repeat(validSig.length),
      secret,
    }),
    false
  );
});

test("verifyWebhookSignature validates payload HMAC and prevents duplicate event processing", () => {
  const secret = "whsec_test_999";
  const rawBody = JSON.stringify({ event: "payment.captured", payload: { id: "pay_1" } });
  const sig = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const processed = new Set();

  const first = verifyWebhookSignature({
    rawBody,
    signature: sig,
    secret,
    eventId: "evt_001",
    processedIds: processed,
  });
  assert.deepEqual(first, { valid: true, duplicate: false });

  const second = verifyWebhookSignature({
    rawBody,
    signature: sig,
    secret,
    eventId: "evt_001",
    processedIds: processed,
  });
  assert.deepEqual(second, { valid: true, duplicate: true });

  const invalid = verifyWebhookSignature({
    rawBody,
    signature: "bad_sig",
    secret,
    eventId: "evt_002",
    processedIds: processed,
  });
  assert.deepEqual(invalid, { valid: false, duplicate: false });
});

test("verifyAdminApiKey performs constant-time comparison", () => {
  assert.equal(verifyAdminApiKey("admin-secret-key", "admin-secret-key"), true);
  assert.equal(verifyAdminApiKey("wrong-secret-key", "admin-secret-key"), false);
  assert.equal(verifyAdminApiKey("", "admin-secret-key"), false);
});
