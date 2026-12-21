import React, { useState } from "react";
import { Lock, Globe, Loader2 } from "lucide-react";
import "./PricingPage.css";
import {
  CURRENCY_LIST,
  REGIONAL_PRICING_CONFIG,
  formatCurrencyAmount,
  getAuthoritativePlanPrice,
} from "../config/regionalPricing";
import { useRegionalCurrency } from "../hooks/useRegionalCurrency";
import CheckoutModal from "../components/CheckoutModal";
import TrialActivatedModal from "../components/TrialActivatedModal";
import { Pricing } from "@/components/ui/pricing";

export default function PricingPage({ onOpenModal, onNavigate, embedded = false }) {
  const { currency, selectCurrency, detectedCountry, isManual } = useRegionalCurrency();
  const [isMonthly, setIsMonthly] = useState(true);
  const [checkoutPlanId, setCheckoutPlanId] = useState(null);
  const [activeCardPlan, setActiveCardPlan] = useState(null);
  const [cardEmail, setCardEmail] = useState("");
  const [cardSubmitting, setCardSubmitting] = useState(false);
  const [cardError, setCardError] = useState("");
  const [activatedModal, setActivatedModal] = useState({ open: false, planName: "Seed", message: "" });

  const isDev =
    import.meta.env.DEV ||
    import.meta.env.VITE_TESTING_MODE === "true" ||
    (typeof window !== "undefined" && window.location.hostname === "testing-98349829348.securiq.co");
  const apiBase = (
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    (typeof window !== "undefined" && window.location.hostname === "testing-98349829348.securiq.co"
      ? "https://api-testing-98349829348.securiq.co"
      : "http://localhost:6002")
  ).replace(/\/$/, "");

  const interval = isMonthly ? "monthly" : "annual";

  const seedMonthly = getAuthoritativePlanPrice("seed", currency, "monthly");
  const seedAnnual = getAuthoritativePlanPrice("seed", currency, "annual");
  const scaleMonthly = getAuthoritativePlanPrice("scale", currency, "monthly");
  const scaleAnnual = getAuthoritativePlanPrice("scale", currency, "annual");

  const seedDisplay = isMonthly ? seedMonthly : seedAnnual;
  const scaleDisplay = isMonthly ? scaleMonthly : scaleAnnual;

  const plans = [
    {
      id: "seed",
      name: REGIONAL_PRICING_CONFIG.seed.name.toUpperCase(),
      price: String(seedMonthly?.displayPerMonth ?? 149),
      yearlyPrice: String(seedAnnual?.displayPerMonth ?? 119),
      annualTotal: seedAnnual
        ? formatCurrencyAmount(seedAnnual.totalPayable, seedAnnual.currency)
        : undefined,
      annualSavingsText: seedAnnual
        ? `Save ${formatCurrencyAmount(seedAnnual.annualSavings, seedAnnual.currency)}`
        : undefined,
      period: "month",
      features: REGIONAL_PRICING_CONFIG.seed.features,
      description: REGIONAL_PRICING_CONFIG.seed.tagline,
      buttonText: isDev ? "Start 7 Days Free Trial" : "Get early access",
      href: "/pricing",
      isPopular: false,
    },
    {
      id: "scale",
      name: REGIONAL_PRICING_CONFIG.scale.name.toUpperCase(),
      price: String(scaleMonthly?.displayPerMonth ?? 399),
      yearlyPrice: String(scaleAnnual?.displayPerMonth ?? 319),
      annualTotal: scaleAnnual
        ? formatCurrencyAmount(scaleAnnual.totalPayable, scaleAnnual.currency)
        : undefined,
      annualSavingsText: scaleAnnual
        ? `Save ${formatCurrencyAmount(scaleAnnual.annualSavings, scaleAnnual.currency)}`
        : undefined,
      period: "month",
      features: REGIONAL_PRICING_CONFIG.scale.features,
      description: REGIONAL_PRICING_CONFIG.scale.tagline,
      buttonText: isDev ? "Start 7 Days Free Trial" : "Get early access",
      href: "/pricing",
      isPopular: true,
    },
  ];

  const handleCardSubmit = async (e, planId) => {
    e.preventDefault();
    const normalizedEmail = cardEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setCardError("Please enter a valid work email address.");
      return;
    }
    if (cardSubmitting) return;
    setCardSubmitting(true);
    setCardError("");
    try {
      const resp = await fetch(`${apiBase}/api/trials/activate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, plan: planId, source: "pricing" }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setCardError(data.error || "Could not activate your trial. Please try again.");
        return;
      }
      setActivatedModal({
        open: true,
        planName: data.planName || (planId === "scale" ? "Scale" : "Seed"),
        message: data.message,
      });
      setCardEmail("");
      setActiveCardPlan(null);
    } catch {
      setCardError("Network error: could not reach the Securiq backend.");
    } finally {
      setCardSubmitting(false);
    }
  };

  const handleSelectPlan = (plan) => {
    if (isDev) {
      setActiveCardPlan(plan.id || "seed");
      setCardError("");
      return;
    }
    if (onOpenModal) {
      onOpenModal(plan.id || "seed");
    }
  };

  const renderPlanAction = isDev
    ? (plan) => {
        const isExpanded = activeCardPlan === plan.id;
        if (!isExpanded) {
          return (
            <button
              type="button"
              onClick={() => handleSelectPlan(plan)}
              className={`w-full rounded-lg border px-4 py-2.5 text-base font-semibold transition cursor-pointer ${
                plan.isPopular
                  ? "border-slate-900 bg-slate-900 text-white hover:bg-slate-800 dark:border-white dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
                  : "border-slate-300 bg-white text-slate-900 hover:bg-slate-900 hover:text-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              {plan.buttonText}
            </button>
          );
        }
        return (
          <form onSubmit={(e) => handleCardSubmit(e, plan.id)} className="flex flex-col gap-2 text-left">
            <input
              type="email"
              value={cardEmail}
              onChange={(e) => setCardEmail(e.target.value)}
              placeholder="Enter your work email"
              required
              autoFocus
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400"
            />
            {cardError && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{cardError}</p>}
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={cardSubmitting}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
              >
                {cardSubmitting ? <Loader2 size={14} className="animate-spin" /> : null}
                <span>{cardSubmitting ? "Activating..." : "Activate Trial"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveCardPlan(null);
                  setCardError("");
                }}
                className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
            </div>
          </form>
        );
      }
    : undefined;

  return (
    <div
      className="pricing-page-wrapper"
      id="pricing"
      style={
        embedded
          ? { minHeight: "auto", paddingTop: "72px", paddingBottom: "72px" }
          : undefined
      }
    >
      <Pricing
        plans={plans}
        title="AWS CSPM Pricing"
        description={
          "SOC 2 & CIS v7.1.0 readiness for seed startups without $10k+/yr contracts.\nConnect read-only via CloudFormation in under 3 minutes."
        }
        currencyCode={currency}
        isMonthly={isMonthly}
        onIntervalChange={setIsMonthly}
        onSelectPlan={handleSelectPlan}
        renderPlanAction={renderPlanAction}
        savingsPct={seedAnnual?.savingsPct ?? 20}
        controlsRight={
          <div className="currency-selector-wrap">
            <Globe size={15} className="currency-globe-icon" aria-hidden="true" />
            <label htmlFor="pricing-currency-select" className="currency-label">
              Currency:
            </label>
            <select
              id="pricing-currency-select"
              className="currency-select"
              value={currency}
              onChange={(e) => selectCurrency(e.target.value)}
              aria-label="Select billing currency"
            >
              {CURRENCY_LIST.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.code} {item.symbol} — {item.name}
                </option>
              ))}
            </select>
            {!isManual && detectedCountry && detectedCountry !== "UNKNOWN" && (
              <span
                className="currency-detected-note"
                title="Detected from IP region; change anytime"
              >
                Auto ({detectedCountry})
              </span>
            )}
          </div>
        }
      />

      <div className="pricing-page-container" style={{ marginTop: "8px" }}>
        {/* Tax & Settlement Transparency */}
        <div className="pricing-announcement-box">
          <p className="announcement-text">
            <Lock size={16} className="lock-icon" />
            <span>
              {seedDisplay?.taxNote}. {seedDisplay?.settlementNote}
            </span>
          </p>
        </div>

        {!embedded && (
          <div
            style={{
              width: "100%",
              maxWidth: "1040px",
              marginTop: "56px",
              display: "flex",
              flexDirection: "column",
              gap: "20px",
            }}
          >
            <h2
              style={{
                fontSize: "1.5rem",
                fontWeight: 700,
                color: "#0f172a",
                margin: 0,
                textAlign: "center",
              }}
            >
              Plan Comparison ({currency})
            </h2>
            <div
              style={{
                width: "100%",
                overflowX: "auto",
                background: "#ffffff",
                border: "1px solid rgba(15, 23, 42, 0.08)",
                borderRadius: "16px",
              }}
            >
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  textAlign: "left",
                  fontSize: "0.9rem",
                }}
              >
                <thead>
                  <tr
                    style={{
                      background: "#f8fafc",
                      borderBottom: "1px solid rgba(15, 23, 42, 0.08)",
                    }}
                  >
                    <th style={{ padding: "14px 18px", color: "#475569" }}>Feature</th>
                    <th style={{ padding: "14px 18px", color: "#0f172a" }}>
                      Seed ({formatCurrencyAmount(seedDisplay?.displayPerMonth || 0, currency)}/mo)
                    </th>
                    <th style={{ padding: "14px 18px", color: "#0f172a" }}>
                      Scale ({formatCurrencyAmount(scaleDisplay?.displayPerMonth || 0, currency)}/mo)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["AWS accounts", "3", "5"],
                    ["Manual scans", "Yes", "Yes"],
                    ["Automated scans", "No", "Yes"],
                    ["Automatic threat detection", "No", "Yes"],
                    ["Security findings", "Yes", "Yes"],
                    ["Security score", "Yes", "Yes"],
                    ["Assessment history", "Yes", "Yes"],
                    ["Slack notifications", "No", "Yes"],
                    ["Email security alerts", "No", "Yes"],
                    ["In-app notifications", "Basic product notifications", "Security event notifications"],
                    ["API key management", "No", "Yes"],
                    ["REST API (/api/v1)", "No", "Yes"],
                    ["Webhooks", "No", "Yes"],
                    ["Free trial", "7 days", "7 days"],
                  ].map((row) => (
                    <tr
                      key={row[0]}
                      style={{ borderBottom: "1px solid rgba(15, 23, 42, 0.06)" }}
                    >
                      <td style={{ padding: "12px 18px", fontWeight: 600, color: "#0f172a" }}>
                        {row[0]}
                      </td>
                      <td style={{ padding: "12px 18px", color: "#475569" }}>{row[1]}</td>
                      <td style={{ padding: "12px 18px", color: "#0f172a", fontWeight: 500 }}>{row[2]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <CheckoutModal
        isOpen={Boolean(checkoutPlanId)}
        onClose={() => setCheckoutPlanId(null)}
        planId={checkoutPlanId}
        currency={currency}
        interval={interval}
        onFallbackEarlyAccess={onOpenModal}
      />

      <TrialActivatedModal
        isOpen={activatedModal.open}
        onClose={() => setActivatedModal((s) => ({ ...s, open: false }))}
        planName={activatedModal.planName}
        message={activatedModal.message}
      />
    </div>
  );
}
