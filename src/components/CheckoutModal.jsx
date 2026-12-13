import React, { useState } from "react";
import { X, ShieldCheck, Lock, AlertCircle, CheckCircle2, ArrowRight } from "lucide-react";
import {
  formatCurrencyAmount,
  getAuthoritativePlanPrice,
} from "../config/regionalPricing";

function loadRazorpayCheckoutScript() {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutModal({
  isOpen,
  onClose,
  planId,
  currency,
  interval,
  onFallbackEarlyAccess,
}) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | unconfigured | error | cancelled | success
  const [message, setMessage] = useState("");
  const [verifiedPayment, setVerifiedPayment] = useState(null);

  if (!isOpen) return null;

  const quote = getAuthoritativePlanPrice(planId, currency, interval);
  if (!quote) return null;

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setStatus("error");
      setMessage("Please enter your work email address for billing confirmation.");
      return;
    }

    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: quote.planId,
          currency: quote.currency,
          interval: quote.interval,
          customerEmail: email.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 503 && data?.code === "RAZORPAY_NOT_CONFIGURED") {
        setStatus("unconfigured");
        setMessage(
          data.error ||
            "Live Razorpay checkout is not active in this environment yet. Reserve this plan via Early Access."
        );
        return;
      }

      if (!res.ok || !data?.orderId || !data?.keyId) {
        setStatus("error");
        setMessage(data?.error || "Unable to initialize checkout. Please try again.");
        return;
      }

      const loaded = await loadRazorpayCheckoutScript();
      if (!loaded || !window.Razorpay) {
        setStatus("error");
        setMessage("Unable to load Razorpay Checkout script. Check your network or CSP settings.");
        return;
      }

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: "Securiq",
        description: `${quote.planName} Plan (${quote.interval})`,
        order_id: data.orderId,
        prefill: { email: email.trim() },
        theme: { color: "#0f172a" },
        modal: {
          ondismiss: () => {
            setStatus("cancelled");
            setMessage("Checkout was closed before payment completed. No charge was made.");
          },
        },
        handler: async (rzpResponse) => {
          try {
            const verifyRes = await fetch("/api/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: rzpResponse.razorpay_order_id,
                razorpay_payment_id: rzpResponse.razorpay_payment_id,
                razorpay_signature: rzpResponse.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json().catch(() => ({}));
            if (verifyRes.ok && verifyData?.verified) {
              setVerifiedPayment(verifyData);
              setStatus("success");
              setMessage("Payment signature verified on server.");
            } else {
              setStatus("error");
              setMessage(
                verifyData?.error ||
                  "Payment signature verification failed. Contact support if charged."
              );
            }
          } catch {
            setStatus("error");
            setMessage("Could not verify payment with server.");
          }
        },
      });

      rzp.on("payment.failed", (resp) => {
        setStatus("error");
        setMessage(resp?.error?.description || "Payment failed. Please try another payment method.");
      });

      rzp.open();
    } catch {
      setStatus("error");
      setMessage("Network error while contacting payment server.");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1200,
        background: "rgba(15, 23, 42, 0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "480px",
          background: "#ffffff",
          borderRadius: "16px",
          border: "1px solid rgba(15, 23, 42, 0.1)",
          padding: "28px",
          boxShadow: "0 24px 48px -12px rgba(15, 23, 42, 0.25)",
          position: "relative",
          color: "#0f172a",
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close checkout modal"
          style={{
            position: "absolute",
            top: "18px",
            right: "18px",
            background: "transparent",
            border: "none",
            cursor: "pointer",
            color: "#64748b",
            padding: "4px",
          }}
        >
          <X size={20} />
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
          <ShieldCheck size={20} color="#0f172a" />
          <h2 id="checkout-modal-title" style={{ margin: 0, fontSize: "1.25rem", fontWeight: 700 }}>
            Confirm {quote.planName} Plan
          </h2>
        </div>

        <p style={{ margin: "0 0 20px", fontSize: "0.9rem", color: "#475569" }}>
          Review your billing currency, interval, and total before proceeding to Razorpay Checkout.
        </p>

        <div
          style={{
            background: "#f8fafc",
            border: "1px solid rgba(15, 23, 42, 0.08)",
            borderRadius: "12px",
            padding: "16px",
            marginBottom: "18px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            fontSize: "0.9rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "#64748b" }}>Plan</span>
            <strong>{quote.planName}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "#64748b" }}>Billing Interval</span>
            <strong style={{ textTransform: "capitalize" }}>{quote.interval}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "#64748b" }}>Payment Currency</span>
            <strong>{quote.currency}</strong>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              borderTop: "1px solid rgba(15, 23, 42, 0.08)",
              paddingTop: "10px",
              marginTop: "4px",
              fontSize: "1rem",
            }}
          >
            <span>Total Payable</span>
            <strong>{formatCurrencyAmount(quote.totalPayable, quote.currency)}</strong>
          </div>
          <p style={{ margin: "4px 0 0", fontSize: "0.78rem", color: "#64748b", lineHeight: 1.45 }}>
            {quote.taxNote}. {quote.settlementNote}
          </p>
        </div>

        {status === "success" ? (
          <div
            style={{
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              borderRadius: "10px",
              padding: "14px",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#166534", fontWeight: 600 }}>
              <CheckCircle2 size={18} />
              <span>Payment Verified</span>
            </div>
            <p style={{ margin: 0, fontSize: "0.85rem", color: "#15803d" }}>
              Order {verifiedPayment?.orderId} / Payment {verifiedPayment?.paymentId} confirmed.
            </p>
          </div>
        ) : (
          <form onSubmit={handleCheckout} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div>
              <label
                htmlFor="checkout-email"
                style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, marginBottom: "6px" }}
              >
                Work Email
              </label>
              <input
                id="checkout-email"
                type="email"
                required
                placeholder="founder@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px solid rgba(15, 23, 42, 0.16)",
                  fontSize: "0.95rem",
                  boxSizing: "border-box",
                }}
              />
            </div>

            {status === "unconfigured" && (
              <div
                style={{
                  background: "#fffbeb",
                  border: "1px solid #fde68a",
                  borderRadius: "10px",
                  padding: "12px",
                  fontSize: "0.85rem",
                  color: "#92400e",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                  <AlertCircle size={17} style={{ flexShrink: 0, marginTop: "2px" }} />
                  <span>{message}</span>
                </div>
                {onFallbackEarlyAccess && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onFallbackEarlyAccess();
                    }}
                    style={{
                      alignSelf: "flex-start",
                      padding: "8px 14px",
                      borderRadius: "8px",
                      border: "none",
                      background: "#0f172a",
                      color: "#ffffff",
                      fontSize: "0.84rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <span>Join Early Access</span>
                    <ArrowRight size={14} />
                  </button>
                )}
              </div>
            )}

            {(status === "error" || status === "cancelled") && (
              <div
                style={{
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  borderRadius: "10px",
                  padding: "12px",
                  fontSize: "0.85rem",
                  color: "#991b1b",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "8px",
                }}
              >
                <AlertCircle size={17} style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>{message}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={status === "loading"}
              style={{
                width: "100%",
                padding: "12px 16px",
                borderRadius: "10px",
                border: "none",
                background: "#0f172a",
                color: "#ffffff",
                fontSize: "0.95rem",
                fontWeight: 600,
                cursor: status === "loading" ? "wait" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <Lock size={15} />
              <span>
                {status === "loading"
                  ? "Creating Secure Order..."
                  : `Pay ${formatCurrencyAmount(quote.totalPayable, quote.currency)} with Razorpay`}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
