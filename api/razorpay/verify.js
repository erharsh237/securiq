import { verifyCheckoutSignature } from "../_lib/razorpayUtils.js";

export default function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    return res.status(503).json({
      code: "RAZORPAY_NOT_CONFIGURED",
      error: "Razorpay merchant secret is not configured.",
    });
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

  const verified = verifyCheckoutSignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
    secret,
  });

  if (!verified) {
    return res.status(400).json({
      verified: false,
      error: "Invalid payment signature.",
    });
  }

  return res.status(200).json({
    verified: true,
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
  });
}
