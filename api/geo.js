import { resolveGeoCurrency } from "./_lib/razorpayUtils.js";

export default function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const geo = resolveGeoCurrency(req.headers);
  res.setHeader("Cache-Control", "no-store, max-age=0");
  return res.status(200).json(geo);
}
