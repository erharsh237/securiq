import {
  REGIONAL_PRICING_CONFIG,
  SUPPORTED_CURRENCIES,
} from "../../src/config/regionalPricing.js";
import { verifyAdminApiKey } from "../_lib/razorpayUtils.js";

// In-memory runtime overrides + audit trail (authoritative persistence should use Supabase when connected)
const runtimePricingConfig = structuredClone(REGIONAL_PRICING_CONFIG);
const pricingAuditLog = [];

export default function handler(req, res) {
  const adminKey = process.env.ADMIN_API_KEY;
  const providedKey = req.headers["x-admin-api-key"];

  if (!adminKey || !verifyAdminApiKey(providedKey, adminKey)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  if (req.method === "GET") {
    return res.status(200).json({
      config: runtimePricingConfig,
      auditLog: pricingAuditLog.slice(-25),
    });
  }

  if (req.method === "PUT") {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const { planId, currency, monthly, annual, active, promoLabel } = body;

    if (!planId || !runtimePricingConfig[planId]) {
      return res.status(400).json({ error: "Unknown planId." });
    }

    if (currency && !SUPPORTED_CURRENCIES[currency]) {
      return res.status(400).json({ error: "Unsupported currency." });
    }

    const plan = runtimePricingConfig[planId];

    if (typeof active === "boolean") {
      plan.active = active;
    }

    if (typeof promoLabel === "string") {
      plan.promoLabel = promoLabel.slice(0, 60);
    }

    if (currency) {
      if (typeof monthly !== "number" || monthly < 0 || typeof annual !== "number" || annual < 0) {
        return res.status(400).json({ error: "Monthly and annual prices must be non-negative numbers." });
      }
      plan.prices[currency] = {
        ...(plan.prices[currency] || {}),
        monthly,
        annual,
      };
    }

    const entry = {
      timestamp: new Date().toISOString(),
      planId,
      currency: currency || null,
      monthly: currency ? monthly : null,
      annual: currency ? annual : null,
      active: plan.active,
    };
    pricingAuditLog.push(entry);

    return res.status(200).json({
      updated: true,
      entry,
      plan,
    });
  }

  res.setHeader("Allow", "GET, PUT");
  return res.status(405).json({ error: "Method not allowed" });
}
