import { buildAuthoritativeOrderPayload } from "../_lib/razorpayUtils.js";
import { setCorsHeaders } from "../_cors.js";
import { checkRateLimit } from "../_rateLimit.js";

export default async function handler(req, res) {
  setCorsHeaders(req, res);
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  if (checkRateLimit(req, res, { max: 20, windowMs: 60000 })) return;
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  let body = {};
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  } catch {
    return res.status(400).json({ error: "Malformed JSON request body." });
  }
  const { planId, currency, interval = "monthly", customerEmail = "" } = body;

  const built = buildAuthoritativeOrderPayload({
    planId,
    currency,
    interval,
    customerEmail,
  });

  if (!built.ok) {
    return res.status(built.status).json({ error: built.error });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return res.status(503).json({
      code: "RAZORPAY_NOT_CONFIGURED",
      error:
        "Razorpay live merchant credentials are not configured in this environment. Use Early Access to reserve your plan.",
      quote: built.quote,
    });
  }

  try {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(built.orderRequest),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        code: "RAZORPAY_ORDER_FAILED",
        error: data?.error?.description || "Failed to create Razorpay order.",
      });
    }

    return res.status(200).json({
      keyId,
      orderId: data.id,
      amount: data.amount,
      currency: data.currency,
      quote: built.quote,
    });
  } catch {
    return res.status(502).json({
      code: "RAZORPAY_NETWORK_ERROR",
      error: "Unable to reach Razorpay API.",
    });
  }
}
