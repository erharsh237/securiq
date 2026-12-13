import { verifyWebhookSignature } from "../_lib/razorpayUtils.js";

const processedWebhookEventIds = new Set();

const SUPPORTED_EVENTS = new Set([
  "payment.captured",
  "payment.failed",
  "subscription.charged",
  "subscription.cancelled",
  "refund.created",
]);

export default function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    return res.status(503).json({
      code: "RAZORPAY_WEBHOOK_NOT_CONFIGURED",
      error: "Razorpay webhook secret is not configured.",
    });
  }

  const rawBody =
    typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
  const signature = req.headers["x-razorpay-signature"];
  const eventId = req.headers["x-razorpay-event-id"];

  const verification = verifyWebhookSignature({
    rawBody,
    signature,
    secret,
    eventId,
    processedIds: processedWebhookEventIds,
  });

  if (!verification.valid) {
    return res.status(400).json({ error: "Invalid webhook signature." });
  }

  if (verification.duplicate) {
    return res.status(200).json({ received: true, duplicate: true });
  }

  let parsed = {};
  try {
    parsed = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  } catch {
    return res.status(400).json({ error: "Malformed JSON payload." });
  }

  const eventName = parsed?.event || "unknown";
  const handled = SUPPORTED_EVENTS.has(eventName);

  return res.status(200).json({
    received: true,
    duplicate: false,
    event: eventName,
    handled,
  });
}
